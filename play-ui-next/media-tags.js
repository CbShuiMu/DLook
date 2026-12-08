const DLookMediaTags = (() => {
  // Circles announce bundled subtitle (VTT) and script (TXT) files in the work description.
  // The whole "work content" block (player notes included) and the legacy description layout.
  const descriptions = '.c-productInfo:not(.c-productReview):has(> .c-productInfo__inner), .c-productInfo__inner .c-productContent__text, [itemprop="description"], .work_parts_container';
  // The spec table's file format row can list VTT. A TXT format there means a text work, not a script.
  const formats = '.c-productInfo__value';
  const vtt = /(?<![a-z0-9])vtt(?![a-z0-9])/i;
  const txt = /(?<![a-z0-9])txt(?![a-z0-9])/i;
  // The description ends before the review section; the rest of the page is not needed.
  const pageEnd = 'id="work_review"';
  const storageKey = 'dlookMediaTags5';
  // Tags only apply to voice/ASMR works. The work type links to /work_type/<code>.
  const workType = 'a[href*="/work_type/"]';
  const audioType = 'a[href*="/work_type/SOU"]';
  const ttl = 3 * 24 * 60 * 60 * 1000;
  const maxEntries = 2000;
  const concurrency = 2;
  const known = new Map();
  const queue = [];
  const listeners = new Set();
  let active = 0;
  let stored;
  let saveTimer;
  const storage = globalThis.chrome?.storage?.local;

  // DLsite's fixed note under the sample player ("subtitles (VTT) and script (TXT) for DLsite
  // Play are included"). The page script renders it for works with `is_display_notice`, so it
  // is not in the HTML other pages fetch; it is read as that notice, so the work page and lists
  // tag the work the same way.
  const noticeNote = '.c-chobitPlayer__text';

  function detect(root) {
    const read = selector => Array.from(root.querySelectorAll(selector), node => node.textContent).join('\n').normalize('NFKC');
    const notes = Array.from(root.querySelectorAll(noticeNote), node => node.textContent.normalize('NFKC'))
      .filter(note => vtt.test(note) || txt.test(note));
    let text = read(descriptions);
    for (const note of notes) text = text.split(note).join('\n');
    // audio is null when the page shows no work type at all.
    const audio = root.querySelector(audioType) ? true : root.querySelector(workType) ? false : null;
    return { subtitles: vtt.test(text) || vtt.test(read(formats)), script: txt.test(text), notice: notes.length > 0, audio };
  }

  function loadStored() {
    stored ??= (async () => {
      try {
        const saved = (await storage?.get(storageKey))?.[storageKey];
        const now = Date.now();
        for (const [id, [flags, time]] of Object.entries(saved || {})) {
          if (now - time < ttl && known.get(id) === undefined) known.set(id, {
            subtitles: Boolean(flags & 1), script: Boolean(flags & 2), audio: flags & 8 ? null : Boolean(flags & 4),
            notice: Boolean(flags & 16), time,
          });
        }
      } catch {
        // Lookups still work without the persistent cache.
      }
    })();
    return stored;
  }

  function save() {
    if (!storage) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const entries = Array.from(known).filter(([, value]) => value?.time)
        .sort((a, b) => b[1].time - a[1].time).slice(0, maxEntries);
      const data = Object.fromEntries(entries.map(([id, value]) =>
        [id, [(value.subtitles ? 1 : 0) | (value.script ? 2 : 0) | (value.audio ? 4 : 0) | (value.audio === null ? 8 : 0) | (value.notice ? 16 : 0), value.time]]));
      storage.set({ [storageKey]: data }).catch(() => {});
    }, 500);
  }

  // The product API's `is_display_notice` goes with DLsite's note that VTT subtitles and TXT
  // scripts are bundled, and marks both tags as present. The description is still read for
  // VTT / TXT as well. The API also gives the work type, which saves reading pages of works
  // that are not voice works.
  async function fetchProduct(id, floor) {
    const url = new URL(`/${floor}/api/=/product.json`, location.origin);
    url.searchParams.set('workno', id);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal });
      if (!response.ok) return null;
      const data = await response.json();
      const work = Array.isArray(data) ? data.find(item => item?.workno === id) : null;
      if (!work) return null;
      return { notice: work.is_display_notice === true, audio: typeof work.work_type === 'string' ? work.work_type === 'SOU' : null };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchPage(id) {
    const floor = location.pathname.split('/')[1].replace(/-touch$/, '');
    const product = await fetchProduct(id, floor);
    if (product?.audio === false) return { subtitles: false, script: false, audio: false };
    const notice = Boolean(product?.notice);
    try {
      const page = await fetchHtml(id, floor);
      return { ...page, notice: notice || page.notice, audio: page.audio ?? product?.audio ?? null };
    } catch (error) {
      // The page could not be read: the notice alone still gives the tags.
      if (notice) return { subtitles: false, script: false, notice, audio: product.audio ?? true };
      throw error;
    }
  }

  async function fetchHtml(id, floor) {
    const url = new URL(`/${floor}/work/=/product_id/${id}.html`, location.origin);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal });
      if (!response.ok || new URL(response.url).origin !== url.origin) throw new Error('Work page unavailable');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let html = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        html += decoder.decode(value, { stream: true });
        const end = html.indexOf(pageEnd);
        if (end >= 0) {
          html = html.slice(0, end);
          void reader.cancel().catch(() => {});
          break;
        }
      }
      // Parse in an inert document; only text is read from it.
      return detect(new DOMParser().parseFromString(html, 'text/html'));
    } finally {
      clearTimeout(timer);
    }
  }

  function pump() {
    while (active < concurrency && queue.length) {
      const id = queue.shift();
      active++;
      fetchPage(id).then(flags => {
        known.set(id, { ...flags, time: Date.now() });
        save();
      }, () => {
        // Leave the work without tags; a later page visit can try again.
        known.set(id, null);
      }).finally(() => {
        active--;
        for (const listener of listeners) listener();
        pump();
      });
    }
  }

  // Returns the flags once known, undefined while loading and null on failure.
  function get(id, onChange) {
    listeners.add(onChange);
    if (known.has(id)) return known.get(id);
    known.set(id, undefined);
    void loadStored().then(() => {
      if (known.get(id) === undefined) {
        queue.push(id);
        pump();
      } else {
        onChange();
      }
    });
    return undefined;
  }

  // Both tags are shown once the result is known. Green ✓: the description names the file or
  // DLsite's notice says VTT subtitles and a TXT script are bundled. Red ×: neither.
  function labels(flags, copy) {
    if (!flags || flags.audio === false) return [];
    const tag = (found, text) => found || flags.notice ? { text: `${text} ✓`, found: true } : { text: `${text} ×`, found: false };
    return [tag(flags.subtitles, copy.subtitles), tag(flags.script, copy.script)];
  }

  // Product pages: the visible text decides alone only when it already shows both formats
  // or the original page could not be read; otherwise wait for the original description.
  function merge(visible, original) {
    if (visible.audio === false) return null;
    if (original === undefined && !(visible.subtitles && visible.script)) return undefined;
    return {
      subtitles: visible.subtitles || Boolean(original?.subtitles), script: visible.script || Boolean(original?.script),
      notice: Boolean(visible.notice || original?.notice), audio: visible.audio ?? original?.audio ?? null,
    };
  }

  return { detect, get, merge, labels };
})();
