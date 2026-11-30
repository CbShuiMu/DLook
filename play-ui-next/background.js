// Keep only yen quotes in memory. Each tab still reads its own live price and currency.
const recent = new Map();
const pending = new Map();
const validAmount = value => Number.isFinite(value) && value >= 0;

async function fetchPrices(ids) {
  const url = new URL('https://dlook.site/api/price-lows');
  url.searchParams.set('ids', ids.join(','));
  const response = await fetch(url, {
    credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error('Price lookup failed');
  const data = await response.json();
  if (data.currency !== 'JPY' || !Array.isArray(data.items)) throw new Error('Invalid price response');
  const wanted = new Set(ids);
  const items = new Map();
  for (const item of data.items) {
    if (!wanted.has(item?.id) || !(item.historicalLowPrice === null || validAmount(item.historicalLowPrice)) ||
        !(item.off === null || (validAmount(item.off) && item.off <= 100))) continue;
    items.set(item.id, item);
    if (!recent.has(item.id) && recent.size >= 512) recent.delete(recent.keys().next().value);
    const ttl = item.historicalLowPrice === null ? 10000 : 60000;
    const expires = Math.min(Date.now() + ttl, Number.isSafeInteger(item.newLowUntil) ? item.newLowUntil : Infinity);
    recent.set(item.id, { item, expires });
  }
  return items;
}

async function lookup(ids) {
  const found = new Map();
  const batches = new Set();
  const missing = [];
  const now = Date.now();
  for (const id of ids) {
    const hit = recent.get(id);
    if (hit && hit.expires > now) found.set(id, hit.item);
    else if (pending.has(id)) batches.add(pending.get(id));
    else missing.push(id);
  }
  if (missing.length) {
    const batch = fetchPrices(missing).finally(() => {
      for (const id of missing) pending.delete(id);
    });
    for (const id of missing) pending.set(id, batch);
    batches.add(batch);
  }
  // If one batch fails, other products in the same cart can still be displayed.
  for (const result of await Promise.allSettled(batches)) {
    if (result.status === 'fulfilled') for (const [id, item] of result.value) found.set(id, item);
  }
  return { items: ids.map(id => found.get(id)).filter(Boolean) };
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || message?.type !== 'price-lows') return;
  const ids = message.ids;
  if (!Array.isArray(ids) || !ids.length || ids.length > 50 ||
      !ids.every(id => typeof id === 'string' && /^(?:RJ|BJ|VJ)\d{6,10}$/.test(id))) return;
  lookup([...new Set(ids)]).then(respond, () => respond({ error: true }));
  return true;
});

// Full record of one work for the share image (title, creators, price, affiliate link).
// dlook.site allows about one /api request per 1.5 s per IP, so a 429 is retried once.
async function lookupWork(id) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const url = new URL('https://dlook.site/api/lookup');
    url.searchParams.set('ids', id);
    const response = await fetch(url, {
      credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal: AbortSignal.timeout(15000)
    });
    if (response.status === 429 || response.status === 503) {
      const wait = Number(response.headers.get('Retry-After'));
      await new Promise(resolve => setTimeout(resolve, Math.min(5000, Math.max(1600, (Number.isFinite(wait) ? wait : 2) * 1000))));
      continue;
    }
    if (!response.ok) throw new Error('Work lookup failed');
    const data = await response.json();
    const item = Array.isArray(data?.items) ? data.items.find(entry => entry?.id === id) : null;
    if (!item || typeof item.found !== 'boolean') throw new Error('Invalid lookup response');
    return item;
  }
  throw new Error('Work lookup rate limited');
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || message?.type !== 'work-lookup') return;
  if (typeof message.id !== 'string' || !/^(?:RJ|BJ|VJ)\d{6,10}$/.test(message.id)) return;
  lookupWork(message.id).then(item => respond({ item }), () => respond({ error: true }));
  return true;
});

// The share image draws the cover on a canvas, so it must not come through the page
// (dlook.site covers carry no CORS headers). Only DLook and DLsite image hosts are fetched.
async function fetchCover(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || !(url.hostname === 'dlook.site' || /(^|\.)dlsite\.jp$/.test(url.hostname))) throw new Error('host');
  const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const blob = await response.blob();
  if (!/^image\//.test(blob.type) || blob.size > 5 * 1024 * 1024) throw new Error('type');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${blob.type};base64,${btoa(binary)}`;
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || message?.type !== 'cover' || typeof message.url !== 'string') return;
  fetchCover(message.url).then(dataUrl => respond({ dataUrl }), () => respond({ dataUrl: null }));
  return true;
});
