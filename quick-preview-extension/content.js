(() => {
  if (window.__dlookQuickPreview) return;
  window.__dlookQuickPreview = true;
  const { findIds, idFromLink, safeLink, safeImage, formatYen, siteKey } = globalThis.DLookQP;
  const { resolve, translator, EDITION_NAMES, EDITION_LANG_TAGS } = globalThis.DLookQPI18n;
  let language = resolve('auto', chrome.i18n.getUILanguage());
  let t = translator(language);

  const MARK = 'dlook-qp-id';
  const MAX_MARKS = 3000;
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'SVG', 'CANVAS', 'IFRAME', 'TEMPLATE']);
  const results = new Map();     // id -> item | Promise
  let marks = 0;
  let active = false;

  // ---------- settings ----------
  async function readActive() {
    const { enabled = true, disabledSites = [], language: mode = 'auto' } = await chrome.storage.sync.get(['enabled', 'disabledSites', 'language']);
    setLanguage(mode);
    return enabled && !disabledSites.includes(siteKey(location.hostname));
  }

  function setLanguage(mode) {
    language = resolve(mode, chrome.i18n.getUILanguage());
    t = translator(language);
    box.lang = language;
  }

  // ---------- data ----------
  function request(ids) {
    const wanted = [...new Set(ids)].filter(id => !results.has(id));
    // The service worker answers at most 200 ids per message.
    for (let i = 0; i < wanted.length; i += 100) requestChunk(wanted.slice(i, i + 100));
  }

  function requestChunk(wanted) {
    let sent;
    try {
      sent = chrome.runtime.sendMessage({ type: 'lookup', ids: wanted });
    } catch {
      // Extension was reloaded or updated: this old content script can no longer talk to it.
      sent = Promise.resolve({ items: Object.fromEntries(wanted.map(id => [id, { id, error: 'network' }])) });
    }
    const promise = sent.then(response => {
      for (const id of wanted) {
        const item = response?.items?.[id];
        // Errors are not kept: the next hover asks again.
        if (item && !item.error) results.set(id, item); else results.delete(id);
        if (item?.error && card.id === id) renderState(item.error === 'rate' ? t('cardRate') : t('cardError'));
      }
      return response?.items || {};
    }).catch(() => { for (const id of wanted) results.delete(id); return {}; });
    for (const id of wanted) results.set(id, promise.then(items => items[id]));
  }

  async function itemFor(id) {
    if (!results.has(id)) request([id]);
    return await results.get(id);
  }

  // ---------- scanning ----------
  const visible = new Set();
  let visibleTimer = 0;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const id = entry.target.dataset.dlookId;
      if (id && !results.has(id)) visible.add(id);
    }
    clearTimeout(visibleTimer);
    visibleTimer = setTimeout(() => { const ids = [...visible]; visible.clear(); if (ids.length) request(ids); }, 300);
  }, { rootMargin: '200px' });

  function editable(node) {
    const element = node.nodeType === 1 ? node : node.parentElement;
    return Boolean(element?.closest('[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"]'));
  }

  function markLink(link) {
    if (link.dataset.dlookId || marks >= MAX_MARKS) return;
    const id = idFromLink(link.href);
    if (!id) return;
    link.dataset.dlookId = id;
    marks++;
    observer.observe(link);
  }

  function wrapText(node) {
    const found = findIds(node.nodeValue);
    if (!found.length) return;
    const parent = node.parentNode;
    const fragment = document.createDocumentFragment();
    let cursor = 0;
    for (const { id, index, length } of found) {
      if (marks >= MAX_MARKS) break;
      if (index > cursor) fragment.append(node.nodeValue.slice(cursor, index));
      const span = document.createElement('span');
      span.className = MARK;
      span.dataset.dlookId = id;
      span.textContent = node.nodeValue.slice(index, index + length);
      fragment.append(span);
      observer.observe(span);
      marks++;
      cursor = index + length;
    }
    if (cursor === 0) return;
    if (cursor < node.nodeValue.length) fragment.append(node.nodeValue.slice(cursor));
    parent.replaceChild(fragment, node);
  }

  function scan(root) {
    if (!active || marks >= MAX_MARKS || !root) return;
    if (root.nodeType === 3) { if (!editable(root) && root.parentElement && !SKIP.has(root.parentElement.tagName) && !root.parentElement.closest('.' + MARK)) wrapText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && (SKIP.has(root.tagName) || root.closest?.('.' + MARK) || root === host || editable(root))) return;
    if (root.querySelectorAll) {
      if (root.tagName === 'A') markLink(root);
      for (const link of root.querySelectorAll('a[href*="dlsite.com"]')) markLink(link);
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || SKIP.has(parent.tagName) || parent.classList.contains(MARK) || parent.isContentEditable) return NodeFilter.FILTER_REJECT;
        return /(?:RJ|BJ|VJ)\d{6}/i.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) { if (marks >= MAX_MARKS) break; wrapText(node); }
  }

  let pending = new Set();
  let scanQueued = false;
  const mutations = new MutationObserver(records => {
    for (const record of records) {
      if (host.contains(record.target)) continue;
      if (record.type === 'characterData') pending.add(record.target);
      for (const node of record.addedNodes) if (node !== host) pending.add(node);
    }
    if (!scanQueued && pending.size) {
      scanQueued = true;
      setTimeout(() => {
        scanQueued = false;
        const nodes = pending; pending = new Set();
        for (const node of nodes) if (node.isConnected) scan(node);
      }, 400);
    }
  });

  // ---------- card ----------
  const host = document.createElement('dlook-quick-preview');
  host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;top:0;left:0;display:none;';
  const shadow = host.attachShadow({ mode: 'closed' });
  // Constructed sheets are not subject to the host page's style-src CSP.
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(globalThis.DLookQPCardStyle || '');
  shadow.adoptedStyleSheets = [sheet];
  const box = document.createElement('div');
  box.className = 'card';
  box.setAttribute('role', 'dialog');
  shadow.append(box);
  const card = { id: null, anchor: null, showTimer: 0, hideTimer: 0 };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function place(anchor) {
    const rect = anchor.getBoundingClientRect();
    const width = Math.min(340, window.innerWidth - 16);
    host.style.display = 'block';
    box.style.width = width + 'px';
    const height = box.offsetHeight || 220;
    let left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    let top = rect.bottom + 6;
    if (top + height > window.innerHeight - 8) {
      if (rect.top - height - 6 > 8) top = rect.top - height - 6;
      else top = window.innerHeight - height - 8;   // tall card: keep it fully on screen
    }
    host.style.left = left + 'px';
    host.style.top = Math.max(8, top) + 'px';
  }

  const LOGO = chrome.runtime.getURL('dlook-logo.svg');
  function header(id) {
    const head = el('div', 'head');
    const brand = el('a', 'brand');
    brand.href = 'https://dlook.site/';
    brand.target = '_blank';
    brand.rel = 'noopener noreferrer';
    brand.title = 'DLook';
    for (const [className, src] of [['logo light', LOGO], ['logo dark', LOGO + '#on-dark']]) {
      const img = el('img', className);
      img.src = src;
      img.alt = className === 'logo light' ? 'DLook' : '';
      brand.append(img);
    }
    head.append(brand);
    if (id) head.append(el('span', 'code', id));
    return head;
  }

  function renderState(text) {
    box.replaceChildren(header(card.id), el('div', 'state', text));
    if (card.anchor) place(card.anchor);
  }

  const AGE = { 1: 'ageGeneral', general: 'ageGeneral', 2: 'ageR15', r15: 'ageR15', 3: 'ageAdult', adult: 'ageAdult' };
  const ROLES = [['voice', 'roleVoice'], ['scenario', 'roleScenario'], ['illust', 'roleIllust'], ['music', 'roleMusic'], ['created', 'roleCreated']];

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const COPY_ICON = [['rect', { x: 9, y: 9, width: 12, height: 12, rx: 2 }],
    ['path', { d: 'M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1' }]];
  const CHECK_ICON = [['path', { d: 'M5 12l5 5L20 7' }]];

  function icon(shapes) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: 14, height: 14, fill: 'none', stroke: 'currentColor',
      'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
    for (const [tag, attrs] of shapes) {
      const node = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      svg.append(node);
    }
    return svg;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Non-secure pages have no async clipboard; fall back to a hidden textarea.
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;top:-1000px;opacity:0';
      document.documentElement.append(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      area.remove();
      return ok;
    }
  }

  function copyButton(url) {
    const button = el('button', 'button copy');
    button.type = 'button';
    const render = (shapes, label) => button.replaceChildren(icon(shapes), el('span', '', label));
    render(COPY_ICON, t('copyLink'));
    let timer = 0;
    button.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      const ok = await copyText(url);
      render(ok ? CHECK_ICON : COPY_ICON, t(ok ? 'copied' : 'copyFailed'));
      button.classList.toggle('done', ok);
      clearTimeout(timer);
      timer = setTimeout(() => { render(COPY_ICON, t('copyLink')); button.classList.remove('done'); }, 1600);
    });
    return button;
  }

  // ---------- share image ----------
  const IMAGE_ICON = [['rect', { x: 3, y: 3, width: 18, height: 18, rx: 2 }], ['circle', { cx: 9, cy: 9, r: 2 }],
    ['path', { d: 'M21 15l-5-5L5 21' }]];

  function loadImage(src) {
    return new Promise(resolve => {
      if (!src) return resolve(null);
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = src;
    });
  }

  let logoImage;
  async function shareLogo() {
    // Read the packaged SVG as text so the canvas treats it as same-origin.
    logoImage ??= fetch(LOGO).then(response => response.text())
      .then(text => loadImage(URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }))))
      .catch(() => null);
    return logoImage;
  }

  async function shareImage(item, target) {
    const image = safeImage(item.imageUrl);
    const [logo, cover] = await Promise.all([
      shareLogo(),
      image ? chrome.runtime.sendMessage({ type: 'cover', url: image }).then(reply => loadImage(reply?.dataUrl)).catch(() => null) : null,
    ]);
    const canvas = globalThis.DLookShareCard.render(item, { cover, logo, qrText: target, language });
    return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('blob')), 'image/png'));
  }

  function saveFile(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.style.display = 'none';
    document.documentElement.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function imageShareButton(item, target) {
    const button = el('button', 'button share');
    button.type = 'button';
    const render = (shapes, label) => button.replaceChildren(icon(shapes), el('span', '', label));
    render(IMAGE_ICON, t('imageShare'));
    let timer = 0;
    button.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (button.disabled) return;
      button.disabled = true;
      clearTimeout(timer);
      render(IMAGE_ICON, t('imageWorking'));
      const blob = shareImage(item, target);
      let state;
      try {
        // Hand the clipboard a pending blob so the click still counts as the user gesture.
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        state = 'imageCopied';
      } catch {
        // No async clipboard here (plain http, or blocked by the page): save the PNG instead.
        try { saveFile(await blob, item.id + '-dlook.png'); state = 'imageSaved'; } catch { state = 'imageFailed'; }
      }
      render(state === 'imageFailed' ? IMAGE_ICON : CHECK_ICON, t(state));
      button.classList.toggle('done', state !== 'imageFailed');
      button.disabled = false;
      timer = setTimeout(() => { render(IMAGE_ICON, t('imageShare')); button.classList.remove('done'); }, 2000);
    });
    return button;
  }

  function link(text, href, className) {
    const a = el('a', className, text);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer sponsored';
    return a;
  }

  function render(item) {
    if (!item.found) return renderState(t('cardNotFound', item.id));
    const body = el('div', 'body');
    const image = safeImage(item.imageUrl);
    const target = safeLink(item.url);
    if (image) {
      const img = el('img', 'cover');
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.loading = 'eager';
      img.src = image;
      img.addEventListener('error', () => { img.parentElement?.remove(); if (card.anchor) place(card.anchor); }, { once: true });
      img.addEventListener('load', () => { if (card.anchor) place(card.anchor); }, { once: true });
      body.append(target ? Object.assign(link('', target, 'cover-link'), { tabIndex: -1 }) : el('div', 'cover-link'));
      body.lastChild.append(img);
    }
    const info = el('div', 'info');
    const title = String(item.title || item.id);
    info.append(target ? link(title, target, 'title') : el('div', 'title', title));
    const people = [];
    if (item.circle?.name) people.push([t('labelCircle'), item.circle.name]);
    if (item.translator?.name) people.push([t('labelTranslator'), item.translator.name]);
    const authorNames = (item.authors || []).map(author => author?.name).filter(Boolean);
    if (authorNames.length && authorNames.join() !== item.circle?.name) people.push([t('labelAuthor'), authorNames.join(' / ')]);
    for (const [role, key] of ROLES) {
      const names = item.creators?.[role];
      if (Array.isArray(names) && names.length) people.push([t(key), names.slice(0, 6).join(' / ') + (names.length > 6 ? ' …' : '')]);
    }
    for (const [label, value] of people) {
      const row = el('div', 'row');
      row.append(el('span', 'label', label), el('span', 'value', value));
      info.append(row);
    }
    const tags = el('div', 'tags');
    for (const value of [item.categoryName, item.floor?.name, item.releaseDate, AGE[item.ageCategory] ? t(AGE[item.ageCategory]) : null])
      if (value) tags.append(el('span', 'tag' + (AGE[item.ageCategory] === 'ageAdult' && value === t('ageAdult') ? ' adult' : ''), String(value)));
    info.append(tags);
    body.append(info);

    // Price card: same three states as the DLook price-low badge on DLsite.
    //   record  – current price is above the recorded low (blue)
    //   low     – current price equals the record low (gold)
    //   new-low – this campaign set the record and is still running (dark)
    const p = item.price || {};
    const price = el('div', 'price');
    const shown = Number.isFinite(p.current) ? p.current : Number.isFinite(p.original) ? p.original : null;
    // Only a discounted price can be a historical low; a never-discounted work's
    // recorded low is simply its list price.
    const discounted = p.discountPercent > 0 && Number.isFinite(p.original) && p.current < p.original;
    const atLow = Number.isFinite(p.current) && discounted &&
      (p.isHistoricalLow || (Number.isFinite(p.historicalLow) && p.current <= p.historicalLow));
    const newLow = atLow && Boolean(p.newLowUntil) && Date.parse(p.newLowUntil) > Date.now();
    price.dataset.state = shown === null ? 'empty' : newLow ? 'new-low' : atLow ? 'low' : 'record';
    const when = value => {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : date.toLocaleString(language, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    };
    if (shown === null) {
      price.append(el('span', 'price-note', item.onSale === false ? t('notOnSale') : t('priceUnknown')));
    } else {
      const main = el('div', 'price-main');
      const amount = el('div', 'price-amount');
      amount.append(el('strong', 'price-now', shown === 0 ? t('priceFree') : formatYen(shown)));
      if (p.discountPercent > 0 && Number.isFinite(p.original) && p.original > shown) {
        amount.append(el('s', 'price-was', formatYen(p.original)), el('b', 'price-off', t('offLabel', String(Math.round(p.discountPercent)))));
      }
      main.append(amount);
      if (atLow) main.append(el('span', 'price-tag', newLow ? t('tagNewLow') : t('tagLow')));
      price.append(main);
      const sub = el('div', 'price-sub');
      if (!atLow && Number.isFinite(p.historicalLow) && p.historicalLow < shown) {
        sub.append(el('span', 'price-record', t('recordedLow', formatYen(p.historicalLow)) + (p.historicalLowOff > 0 ? ' · ' + t('offLabel', String(Math.round(p.historicalLowOff))) : '')));
      }
      const end = p.discountPercent > 0 && p.saleEnd ? when(p.saleEnd) : null;
      if (end) sub.append(el('span', 'price-end', t('saleEnds', end)));
      if (sub.childNodes.length) price.append(sub);
    }

    const stats = el('div', 'stats');
    if (Number.isFinite(item.rating?.stars)) stats.append(el('span', null, `★ ${item.rating.stars.toFixed(2)}${item.rating.count > 0 ? ` (${item.rating.count})` : ''}`));
    if (Number.isFinite(item.salesCount)) stats.append(el('span', null, t('sales', item.salesCount.toLocaleString(language))));

    // Other language editions: one chip per language, named in that language.
    const editions = el('div', 'editions');
    const byLanguage = new Map();
    for (const edition of Array.isArray(item.editions) ? item.editions : []) {
      if (!EDITION_NAMES[edition?.language] || edition.language === item.editionLanguage) continue;
      const previous = byLanguage.get(edition.language);
      if (!previous || (!previous.officialTranslation && edition.officialTranslation)) byLanguage.set(edition.language, edition);
    }
    if (byLanguage.size) {
      for (const edition of byLanguage.values()) {
        const href = safeLink(edition.url);
        const chip = href ? link(EDITION_NAMES[edition.language], href, 'edition') : el('span', 'edition', EDITION_NAMES[edition.language]);
        chip.lang = EDITION_LANG_TAGS[edition.language] || '';
        chip.title = edition.id;
        editions.append(chip);
      }
    }

    // Two rows of equal halves: [open DLsite | share image] / [copy link | price history].
    const actions = el('div', 'actions');
    if (target) actions.append(link(t('openDLsite'), target, 'button primary'), imageShareButton(item, target), copyButton(target));
    actions.append(link(t('priceHistory'), 'https://dlook.site/products/' + encodeURIComponent(item.id), 'button trend'));

    box.replaceChildren(header(item.id), actions, price, ...(stats.childNodes.length ? [stats] : []), ...(editions.childNodes.length ? [editions] : []), body);
    if (card.anchor) place(card.anchor);
  }

  async function show(anchor) {
    const id = anchor.dataset.dlookId;
    card.id = id;
    card.anchor = anchor;
    const known = results.get(id);
    if (known && !(known instanceof Promise)) return render(known);
    renderState(t('cardLoading', id));
    const item = await itemFor(id);
    if (card.id !== id) return;
    if (item?.error) renderState(item.error === 'rate' ? t('cardRate') : t('cardError'));
    else if (item) render(item); else renderState(t('cardError'));
  }

  function hide() {
    clearTimeout(card.showTimer);
    host.style.display = 'none';
    card.id = null;
    card.anchor = null;
  }

  function scheduleHide() {
    clearTimeout(card.hideTimer);
    card.hideTimer = setTimeout(hide, 250);
  }

  document.addEventListener('mouseover', event => {
    if (!active) return;
    if (event.composedPath().includes(host)) { clearTimeout(card.hideTimer); return; }
    const anchor = event.target.closest?.('[data-dlook-id]');
    if (!anchor) { if (card.id || card.showTimer) { clearTimeout(card.showTimer); card.showTimer = 0; scheduleHide(); } return; }
    clearTimeout(card.hideTimer);
    if (card.anchor === anchor) return;
    clearTimeout(card.showTimer);
    if (!results.has(anchor.dataset.dlookId)) request([anchor.dataset.dlookId]);
    card.showTimer = setTimeout(() => { card.showTimer = 0; show(anchor); }, 300);
  }, true);
  host.addEventListener('mouseleave', scheduleHide);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); }, true);
  window.addEventListener('scroll', () => { if (card.id) hide(); }, { passive: true, capture: true });
  window.addEventListener('blur', hide);

  // ---------- start ----------
  async function apply() {
    const next = await readActive();
    if (next === active) return;
    active = next;
    if (active) {
      if (!host.isConnected) document.documentElement.append(host);
      scan(document.body);
      mutations.observe(document.body, { childList: true, subtree: true, characterData: true });
    } else {
      hide();
      mutations.disconnect();
    }
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    if (changes.language) { setLanguage(changes.language.newValue); hide(); }
    if (changes.enabled || changes.disabledSites) apply();
  });
  if (document.body) apply();
})();
