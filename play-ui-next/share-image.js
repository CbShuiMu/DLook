// "Share image" buttons on DLsite product, wishlist and cart pages. A click looks the
// work up on dlook.site, draws the share card (share-card.js) and copies the PNG to
// the clipboard; where the page cannot write images to the clipboard it saves the PNG.
const DLookShareImage = (() => {
  // Image icon built with DOM calls instead of an HTML string.
  function shareIcon() {
    const ns = 'http://www.w3.org/2000/svg';
    const make = (name, attributes) => {
      const node = document.createElementNS(ns, name);
      for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
      return node;
    };
    const svg = make('svg', {
      viewBox: '0 0 24 24', width: '16', height: '16', fill: 'none', stroke: 'currentColor', 'stroke-width': '2',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
    });
    svg.append(
      make('rect', { x: '3', y: '3', width: '18', height: '18', rx: '2' }),
      make('circle', { cx: '9', cy: '9', r: '2' }),
      make('path', { d: 'M21 15l-5-5L5 21' }),
    );
    return svg;
  }
  const visible = node => node.getClientRects().length > 0;
  const own = '.dlook-share-slot, .dlook-share-thumb, .dlook-share-cart, .dlook-share-role, .dlook-share-toast';

  function loadImage(src, cors) {
    return new Promise(resolve => {
      if (!src) return resolve(null);
      const image = new Image();
      if (cors) image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = src;
    });
  }

  let logo;
  function shareLogo() {
    // A same-origin blob keeps the canvas exportable.
    logo ??= DLookPlatform.shareLogoMarkup()
      .then(markup => loadImage(URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }))))
      .catch(() => null);
    return logo;
  }

  function coverUrl(value) {
    try {
      const url = new URL(value, 'https://dlook.site/');
      return url.protocol === 'https:' && (url.hostname === 'dlook.site' || /(^|\.)dlsite\.jp$/.test(url.hostname)) ? url.href : null;
    } catch { return null; }
  }

  function qrLink(item) {
    try {
      const url = new URL(item.url);
      if (url.protocol === 'https:' && ['dlaf.jp', 'www.dlsite.com'].includes(url.hostname)) return url.href;
    } catch { /* fall through */ }
    return 'https://www.dlsite.com/home/work/=/product_id/' + item.id + '.html';
  }

  // DLsite's own work API (same origin on these pages) has what DLook's lookup lacks:
  // genre tags in the page language, full creator lists, and a translation's original work.
  const LOCALES = { 'zh-CN': 'zh_CN', ja: 'ja_JP', en: 'en_US', ko: 'ko_KR', th: 'th_TH' };
  async function dlsiteWork(id, language) {
    const floor = (location.pathname.split('/')[1] || 'home').replace(/-touch$/, '');
    const url = new URL(`/${floor}/api/=/product.json`, location.origin);
    url.search = new URLSearchParams({ workno: id, locale: LOCALES[language] || 'en_US' });
    const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('DLsite work lookup failed');
    const data = await response.json();
    const work = Array.isArray(data) ? data.find(entry => entry?.workno === id) : null;
    if (!work) throw new Error('DLsite work missing');
    return work;
  }

  const ROLES = { voice_by: 'voice', scenario_by: 'scenario', illust_by: 'illust', music_by: 'music' };
  async function enrich(item, id, language) {
    let work;
    try { work = await dlsiteWork(id, language); } catch { return item; }
    const extra = { ...item };
    const genres = (work.genres || []).map(genre => genre?.name).filter(name => typeof name === 'string' && name);
    if (genres.length) extra.genres = genres;
    if (!Object.keys(item.creators || {}).length && work.creaters && typeof work.creaters === 'object') {
      const creators = {};
      for (const [key, role] of Object.entries(ROLES)) {
        const names = (work.creaters[key] || []).map(person => person?.name).filter(Boolean);
        if (names.length) creators[role] = names;
      }
      if (Object.keys(creators).length) extra.creators = creators;
    }
    // A community translation is sold under the translator's name; show the original circle.
    const info = work.translation_info;
    const original = typeof info?.original_workno === 'string' && info.original_workno !== id && /^(?:RJ|BJ|VJ)\d{6,10}$/.test(info.original_workno)
      ? info.original_workno : null;
    if (original && !info.is_original) {
      try {
        const source = await dlsiteWork(original, language);
        if (source.maker_name) {
          extra.circle = { id: source.maker_id ?? null, name: source.maker_name };
          if (work.maker_name && work.maker_name !== source.maker_name) extra.translator = work.maker_name;
        }
      } catch { /* keep the circle DLook gave */ }
    }
    return extra;
  }

  async function makeImage(id, language) {
    const found = await DLookPlatform.lookupWork(id);
    if (!found?.found) throw new Error('not found');
    const item = await enrich(found, id, language);
    // Covers may come from dlook.site, which sends no CORS headers: the platform downloads
    // them outside the page so the canvas stays exportable.
    const source = coverUrl(item.imageUrl);
    const [mark, cover] = await Promise.all([
      shareLogo(),
      source ? DLookPlatform.loadCover(source).then(url => loadImage(url)).catch(() => null) : null,
    ]);
    const canvas = DLookShareCard.render(item, { cover, logo: mark, qrText: qrLink(item), language });
    return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('blob')), 'image/png'));
  }

  function saveFile(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.hidden = true;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  let toast, toastTimer;
  function notify(text, state) {
    toast ??= Object.assign(document.createElement('div'), { className: 'dlook-share-toast' });
    toast.setAttribute('role', 'status');
    toast.dataset.state = state;
    toast.textContent = text;
    if (!toast.isConnected) document.body.append(toast);
    clearTimeout(toastTimer);
    if (state !== 'working') toastTimer = setTimeout(() => toast.remove(), 2200);
  }

  function create({ cartPage, wishlistPage, touchPage, cartRows, wishlistRows, cartItemId, productId, detailProductId }) {
    let language = 'zh-CN';
    let copy = null;
    let busy = false;

    async function share(id, button) {
      if (busy || !id || !copy) return;
      busy = true;
      button.dataset.state = 'working';
      notify(copy.shareImageWorking, 'working');
      const blob = makeImage(id, language);
      let state;
      try {
        // Hand the clipboard the pending image so the click still counts as the user gesture.
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        state = 'copied';
      } catch {
        try { saveFile(await blob, id + '-dlook.png'); state = 'saved'; } catch { state = 'failed'; }
      }
      busy = false;
      button.dataset.state = state;
      setTimeout(() => { if (button.dataset.state === state) delete button.dataset.state; }, 2000);
      notify(copy[{ copied: 'shareImageCopied', saved: 'shareImageSaved', failed: 'shareImageFailed' }[state]], state);
    }

    // text: show the label; icon: an image icon in place of the DLook logo.
    function button(tag, className, id, { text = true, icon = !text } = {}) {
      const node = document.createElement(tag);
      node.className = className;
      if (tag === 'button') node.type = 'button';
      node.dataset.dlookShare = id;
      // Same look as the other DLook buttons: the logo before the label, or an icon alone.
      if (icon) node.append(shareIcon());
      else node.append(DLookPlatform.createLogo());
      const label = document.createElement('span');
      label.className = 'dlook-share-label';
      node.append(label);
      if (!text) label.hidden = true;
      node.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        share(node.dataset.dlookShare, node);
      });
      return node;
    }

    function label(node) {
      const text = copy.shareImage;
      const span = node.querySelector('.dlook-share-label');
      if (span.textContent !== text) span.textContent = text;
      if (node.title !== text) node.title = text;
      if (node.getAttribute('aria-label') !== text) node.setAttribute('aria-label', text);
      if (node.lang !== language) node.lang = language;
    }

    // Keeps one button per place: reuses it while its work is the same, otherwise rebuilds it.
    function place(host, selector, id, build, insert) {
      let node = host.querySelector(selector);
      if (node && node.querySelector('[data-dlook-share]')?.dataset.dlookShare !== id && node.dataset.dlookShare !== id) {
        node.remove();
        node = null;
      }
      if (!node) { node = build(); insert(node); }
      label(node.matches('[data-dlook-share]') ? node : node.querySelector('[data-dlook-share]'));
    }

    function detail() {
      const id = detailProductId();
      if (!id) return;
      if (touchPage) {
        // Bottom purchase bar: [buy / cart] [share image] [favorite].
        const bar = Array.from(document.querySelectorAll('.c-purchaseBottomBar')).find(visible);
        const favorite = bar && Array.from(bar.children).find(child => child.querySelector('.btn_favorite'));
        if (!favorite) return;
        place(bar, ':scope > .dlook-share-slot', id, () => {
          const slot = document.createElement('div');
          slot.className = 'grid dlook-share-slot dlook-share-bar';
          slot.append(button('button', 'dlook-share-image dlook-share-icon', id, { text: false }));
          return slot;
        }, slot => favorite.before(slot));
        // Always just before the favorite: [buy / cart] or [cart / DLook view cart], then [share image] [favorite].
        const slot = bar.querySelector(':scope > .dlook-share-slot');
        if (slot.nextElementSibling !== favorite) favorite.before(slot);
        // Share the favorite's flex order so the two stay side by side whatever order it gets.
        const order = getComputedStyle(favorite).order;
        if (slot.style.order !== order) slot.style.order = order;
        return;
      }
      // Title row: [share] [share image].
      const native = Array.from(document.querySelectorAll('.headline__action button.icon_share_outline')).find(visible);
      const wrap = native?.parentElement;
      if (!wrap?.parentElement) return;
      place(wrap.parentElement, ':scope > .dlook-share-slot', id, () => {
        const slot = document.createElement('div');
        slot.className = 'dlook-share-slot';
        slot.append(button('button', 'dlook-share-image', id));
        return slot;
      }, slot => { if (wrap.nextElementSibling !== slot) wrap.after(slot); });
    }

    function wishlist() {
      for (const row of document.querySelectorAll(wishlistRows)) {
        const link = row.querySelector('.work_name a[href*="/product_id/"], a[href*="/work/"][href*="/product_id/"]');
        const id = productId(link?.pathname || '');
        // Phone and computer lists name the cover box differently; the "⋮" menu and the cover
        // link both sit directly in it.
        const thumb = row.querySelector('dt.work_thumb, dt.n_work_thumb, .n_work_thumb, .work_thumb, .search_img') ||
          row.querySelector('.operations')?.parentElement ||
          // No :has() here: older Safari throws on it.
          Array.from(row.querySelectorAll('a')).find(a => a.querySelector(':scope > img, :scope > picture'))?.parentElement;
        if (!id || !thumb) continue;
        thumb.classList.add('dlook-share-host');
        place(thumb, ':scope > .dlook-share-thumb', id,
          () => button('button', 'dlook-share-thumb dlook-share-icon', id, { text: false }),
          node => thumb.append(node));
      }
    }

    function cart() {
      for (const row of document.querySelectorAll(cartRows)) {
        const id = cartItemId(row);
        if (!id) continue;
        // Phone: a task row of small links [later] [share image] [delete].
        const tasks = row.querySelector('ul.cart_item_task');
        if (tasks) {
          const remove = tasks.querySelector(':scope > li.del') || tasks.lastElementChild;
          place(tasks, ':scope > .dlook-share-role', id, () => {
            const item = document.createElement('li');
            item.className = 'cart_item_role dlook-share-role';
            item.append(button('button', 'dlook-share-cart dlook-share-small', id, { icon: true }));
            return item;
          }, item => { if (remove && item.nextElementSibling !== remove) remove.before(item); else if (!remove) tasks.append(item); });
          continue;
        }
        // Computer: a column [later] [share image] [delete].
        const settings = row.querySelector('.work_setting');
        if (!settings) continue;
        const list = settings.querySelector(':scope > ul.work_setting_list');
        place(settings, ':scope > .dlook-share-cart', id,
          () => button('button', 'dlook-share-cart dlook-share-plain', id, { icon: true }),
          node => { if (list) { if (node.nextElementSibling !== list) list.before(node); } else settings.append(node); });
      }
    }

    // An optional extra: a page layout it does not expect must never break the price cards.
    function mount() {
      if (!copy) return;
      try {
        if (cartPage) cart();
        else if (wishlistPage) wishlist();
        else detail();
      } catch (error) {
        console.warn('DLook share image:', error);
      }
    }

    // The page re-renders its rows and bars on its own; put the buttons back when it does.
    let queued = false;
    new MutationObserver(records => {
      if (queued || !copy) return;
      if (records.every(record => [...record.addedNodes, ...record.removedNodes]
        .every(node => node.nodeType !== Node.ELEMENT_NODE || node.matches(own)))) return;
      queued = true;
      setTimeout(() => { queued = false; mount(); }, 150);
    }).observe(document.body, { childList: true, subtree: true });

    return {
      update(nextLanguage, messages) {
        language = nextLanguage;
        copy = messages;
        mount();
      },
    };
  }

  return { create, selector: own };
})();
