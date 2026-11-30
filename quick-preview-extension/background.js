// DLook Quick Preview service worker: batches lookups for every tab, keeps a
// short session cache, and checks GitHub Releases for new versions once a day.
const API = 'https://dlook.site/api/lookup';
const RELEASES = 'https://api.github.com/repos/CbShuiMu/DLook/releases?per_page=30';
const RELEASE_TAG = 'quick-preview-v';
const BATCH = 50;
const MIN_INTERVAL = 1600;          // dlook.site allows about one /api request per 1.5 s per IP
const FOUND_TTL = 10 * 60 * 1000;
const MISSING_TTL = 2 * 60 * 1000;
const ID = /^(?:RJ|BJ|VJ)\d{6,10}$/;

const memory = new Map();           // id -> { item, expires }
const waiting = new Map();          // id -> [resolve]
let queue = [];
let pumping = false;
let nextAllowed = 0;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function cached(ids) {
  const now = Date.now();
  const hits = new Map();
  const misses = [];
  for (const id of ids) {
    const entry = memory.get(id);
    if (entry && entry.expires > now) hits.set(id, entry.item); else misses.push(id);
  }
  if (misses.length) {
    const stored = await chrome.storage.session.get(misses.map(id => 'qp:' + id));
    for (const id of misses) {
      const entry = stored['qp:' + id];
      if (entry && entry.expires > now) { memory.set(id, entry); hits.set(id, entry.item); }
    }
  }
  return hits;
}

async function remember(items) {
  const now = Date.now();
  const writes = {};
  for (const item of items) {
    const entry = { item, expires: now + (item.found ? FOUND_TTL : MISSING_TTL) };
    if (memory.size >= 2000) memory.delete(memory.keys().next().value);
    memory.set(item.id, entry);
    writes['qp:' + item.id] = entry;
  }
  try { await chrome.storage.session.set(writes); } catch { /* quota: memory cache still works */ }
}

function settle(id, value) {
  for (const resolve of waiting.get(id) || []) resolve(value);
  waiting.delete(id);
}

async function fetchBatch(ids) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const delay = nextAllowed - Date.now();
    if (delay > 0) await sleep(delay);
    nextAllowed = Date.now() + MIN_INTERVAL;
    const url = new URL(API);
    url.searchParams.set('ids', ids.join(','));
    const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) });
    if (response.status === 429 || response.status === 503) {
      const retry = Number(response.headers.get('Retry-After'));
      nextAllowed = Date.now() + Math.min(30000, Math.max(MIN_INTERVAL, (Number.isFinite(retry) ? retry : 2) * 1000));
      continue;
    }
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (!Array.isArray(data?.items)) throw new Error('Invalid response');
    const wanted = new Set(ids);
    return data.items.filter(item => item && wanted.has(item.id) && typeof item.found === 'boolean');
  }
  throw new Error('rate');
}

async function pump() {
  if (pumping) return;
  pumping = true;
  try {
    while (queue.length) {
      const ids = queue.splice(0, BATCH);
      try {
        const items = await fetchBatch(ids);
        await remember(items);
        const byId = new Map(items.map(item => [item.id, item]));
        for (const id of ids) settle(id, byId.get(id) || { id, found: false });
      } catch (error) {
        for (const id of ids) settle(id, { id, error: error.message === 'rate' ? 'rate' : 'network' });
      }
    }
  } finally { pumping = false; }
}

async function lookup(ids) {
  const unique = [...new Set(ids.filter(id => typeof id === 'string' && ID.test(id)))].slice(0, 200);
  const result = Object.fromEntries(await cached(unique));
  const promises = [];
  for (const id of unique) {
    if (result[id]) continue;
    promises.push(new Promise(resolve => {
      if (!waiting.has(id)) { waiting.set(id, []); queue.push(id); }
      waiting.get(id).push(item => { result[id] = item; resolve(); });
    }));
  }
  if (promises.length) { pump(); await Promise.all(promises); }
  return result;
}

async function checkUpdate() {
  try {
    const response = await fetch(RELEASES, { headers: { Accept: 'application/vnd.github+json' }, credentials: 'omit', signal: AbortSignal.timeout(15000) });
    if (!response.ok) return false;
    const releases = await response.json();
    const latest = releases.find(release => !release.draft && !release.prerelease && String(release.tag_name).startsWith(RELEASE_TAG));
    if (!latest) return true;
    const version = String(latest.tag_name).slice(RELEASE_TAG.length);
    const current = chrome.runtime.getManifest().version;
    const update = DLookCompare(version, current) > 0
      ? { version, url: String(latest.html_url).startsWith('https://github.com/') ? latest.html_url : null }
      : null;
    await chrome.storage.local.set({ update, checkedAt: Date.now() });
    await chrome.action.setBadgeText({ text: update ? 'NEW' : '' });
    if (update) await chrome.action.setBadgeBackgroundColor({ color: '#d93025' });
    return true;
  } catch { return false; /* offline or rate limited by GitHub: try again tomorrow */ }
}

// The share image draws the cover on a canvas, so it must not come from the
// page (which would taint the canvas). Only DLook and DLsite image hosts are fetched.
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

function DLookCompare(a, b) {
  const parse = value => String(value).split('.').map(part => parseInt(part, 10) || 0);
  const left = parse(a), right = parse(b);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (left[i] || 0) - (right[i] || 0);
    if (diff) return diff > 0 ? 1 : -1;
  }
  return 0;
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('update-check', { periodInMinutes: 24 * 60, delayInMinutes: 1 });
});
chrome.runtime.onStartup.addListener(() => chrome.alarms.get('update-check', alarm => {
  if (!alarm) chrome.alarms.create('update-check', { periodInMinutes: 24 * 60, delayInMinutes: 1 });
}));
chrome.alarms.onAlarm.addListener(alarm => { if (alarm.name === 'update-check') checkUpdate(); });

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return false;
  if (message?.type === 'lookup' && Array.isArray(message.ids)) {
    lookup(message.ids).then(items => sendResponse({ items }), () => sendResponse({ items: {} }));
    return true;
  }
  if (message?.type === 'cover' && typeof message.url === 'string') {
    fetchCover(message.url).then(dataUrl => sendResponse({ dataUrl }), () => sendResponse({ dataUrl: null }));
    return true;
  }
  if (message?.type === 'check-update') {
    checkUpdate().then(ok => sendResponse({ ok }));
    return true;
  }
  return false;
});
