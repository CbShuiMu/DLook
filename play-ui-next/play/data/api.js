// DLsite Play endpoints used by DLook Next, each behind the shared cache.
import { api, chunk, pool, STORE, WORKNO } from '../core/http.js';
import * as kv from '../core/kv.js';

/* ------------------------------------------------------------------ session */

export function authorize({ force = false } = {}) {
  return kv.swr('authorize', async () => {
    const data = await api('/api/authorize');
    return data && !Array.isArray(data) && data.account_id ? data : null;
  }, { ttl: 5 * 60000, force, persist: false });
}

/* ------------------------------------------------------------------ library */

// The library cache is per account: an incremental sync only fetches purchases made after
// the last sync, so another account's cache must never be continued.
async function libraryKey() {
  const account = await authorize().catch(() => null);
  return `library:v4:${account?.account_id ?? 'anonymous'}:${account?.production_id ?? ''}`;
}
let syncing;

/** Purchased works, normalized and cached. `onProgress({ value, max })` reports sync progress. */
export async function library({ force = false, onUpdate, onProgress } = {}) {
  const cached = await kv.peek(await libraryKey());
  const age = cached ? Date.now() - cached.stored : Infinity;
  if (cached && !force) {
    if (age > 10 * 60000 && navigator.onLine) syncLibrary({ onProgress }).then(onUpdate, () => {});
    return cached.value;
  }
  return syncLibrary({ full: force || !cached, onProgress });
}

/** Mirrors the native incremental purchase sync (count → sales/works, products pages). */
export function syncLibrary({ full = false, onProgress } = {}) {
  if (syncing) return syncing;
  syncing = (async () => {
    const key = await libraryKey();
    const cached = full ? undefined : await kv.peek(key);
    const previous = cached?.value;
    const startedAt = Date.now();
    const last = previous && !full ? Math.trunc(previous.syncedAt / 1000) : 0;
    const count = await api('/api/v4/content/count', { params: { last }, noCache: true });
    const limit = Math.max(1, count?.page_limit ?? 1000);
    const concurrency = Math.max(1, Math.min(count?.concurrency ?? 4, 6));
    const max = (count?.user ?? 0) + (count?.production ?? 0);
    const received = [];
    onProgress?.({ value: 0, max });
    if (count?.user > 0) {
      const sales = await api('/api/v4/content/sales', { params: { last }, noCache: true });
      const dates = new Map((Array.isArray(sales) ? sales : []).map(sale => [sale.workno, sale.sales_date]));
      await pool(chunk([...dates.keys()], limit), concurrency, async worknos => {
        const data = await api('/api/v4/content/works', { method: 'POST', body: { worknos } });
        for (const work of data?.works ?? []) received.push(normalize({ ...work, sales_date: dates.get(work.workno) ?? work.sales_date }));
        onProgress?.({ value: received.length, max });
      });
    }
    if (count?.production > 0) {
      const pages = Array.from({ length: Math.ceil(count.production / limit) }, (_, i) => i + 1);
      await pool(pages, concurrency, async page => {
        const data = await api('/api/v4/content/products', { params: { page, last }, noCache: true });
        for (const work of data?.works ?? []) received.push(normalize(work));
        onProgress?.({ value: received.length, max });
      });
    }
    const merged = new Map((previous?.works ?? []).map(work => [work.workno, work]));
    for (const work of received) merged.set(work.workno, work);
    const value = { syncedAt: startedAt, works: [...merged.values()] };
    await kv.put(key, value);
    return value;
  })().finally(() => { syncing = undefined; });
  return syncing;
}

/* ------------------------------------------------------------------ store voices */

// Play's work data sometimes lacks the `voice_by` tags (community translations, older
// works). The store's product API credits voice actors as `creaters.voice_by`, so audio and
// video works without any are looked up there once and remembered across accounts.
const STORE_VOICES = 'store-voices:v1';
const RECHECK = 14 * 24 * 3600e3;
// New releases (community translations especially) are often credited only days after
// they go on sale, so an empty answer for a recent work is retried much sooner.
const RECENT = 60 * 24 * 3600e3;
const RECHECK_RECENT = 6 * 3600e3;
let voiceLookup;
let voiceQueued = null;

const recheckAfter = (work, now) => {
  const since = Math.min(...[work.released, work.purchased].filter(Number.isFinite).map(at => now - at));
  return Number.isFinite(since) && since < RECENT ? RECHECK_RECENT : RECHECK;
};

const voiced = work => !work.workno.startsWith('BJ') && !work.voices?.length &&
  (['SOU', 'MOV', 'VCM'].includes(work.type) || ['sound', 'video'].includes(work.app));

async function storeProduct(workno, credentials = 'omit') {
  const response = await fetch(`${STORE}/maniax/api/=/product.json?workno=${encodeURIComponent(workno)}`, { credentials });
  if (!response.ok) throw new Error(`store product ${response.status}`);
  const data = await response.json();
  return Array.isArray(data) ? data[0] ?? null : null;
}

const creditedVoices = product => {
  const list = product?.creaters && !Array.isArray(product.creaters) ? product.creaters.voice_by : null;
  return Array.isArray(list) ? [...new Set(list.map(entry => entry?.name?.trim()).filter(Boolean))] : [];
};

async function lookupVoices(workno) {
  const product = await storeProduct(workno);
  const names = creditedVoices(product);
  // A translation may only be credited on the original work.
  const original = product?.translation_info?.original_workno;
  if (names.length || !original || !WORKNO.test(original) || original === workno) return names;
  return creditedVoices(await storeProduct(original));
}

/** `{ workno: names }` already known from the store. */
export async function storeVoices() {
  const cached = (await kv.peek(STORE_VOICES))?.value ?? {};
  return Object.fromEntries(Object.entries(cached).filter(([, entry]) => entry.names?.length).map(([workno, entry]) => [workno, entry.names]));
}

/** Looks up voice actors for audio/video works that have none, then returns `storeVoices()`. */
export function lookupStoreVoices(works) {
  // A lookup already running was started with an older list (e.g. the cached library
  // before the network refresh): run once more afterwards with the latest works.
  if (voiceLookup) {
    const pending = !voiceQueued;
    voiceQueued = works;
    if (!pending) return voiceLookup;
    const rerun = () => { const next = voiceQueued; voiceQueued = null; return lookupStoreVoices(next); };
    return voiceLookup.then(rerun, rerun);
  }
  voiceLookup = (async () => {
    const cached = { ...((await kv.peek(STORE_VOICES))?.value ?? {}) };
    const now = Date.now();
    const missing = works.filter(work => voiced(work) && !cached[work.workno]?.names?.length && !(now - (cached[work.workno]?.checked ?? 0) < recheckAfter(work, now)));
    if (missing.length) {
      await pool(missing, 2, async work => {
        try {
          cached[work.workno] = { names: await lookupVoices(work.workno), checked: Date.now() };
        } catch {} // Offline or blocked: try again next time.
      });
      await kv.put(STORE_VOICES, cached);
    }
    return storeVoices();
  })().finally(() => { voiceLookup = undefined; });
  return voiceLookup;
}

const time = value => {
  const parsed = value ? Date.parse(value) : NaN;
  return Number.isFinite(parsed) ? parsed : 0;
};

const tagNames = (tags, classification) => Array.isArray(tags)
  ? [...new Set(tags.filter(tag => tag?.classification === classification).map(tag => tag.name?.trim()).filter(Boolean))]
  : [];

/** Keeps only what the UI needs so the cached library stays small. */
export function normalize(work) {
  return {
    workno: work.workno,
    name: work.name ?? {},
    phonetic: work.name_phonetic?.ja_JP ?? '',
    type: work.work_type ?? null,
    app: work.app_type ?? null,
    category: work.work_category ?? null,
    age: work.age ?? null,
    maker: work.maker ? { id: work.maker.id, name: work.maker.name ?? {} } : null,
    originalMaker: work.original_maker ? { id: work.original_maker.id, name: work.original_maker.name ?? {} } : null,
    translation: Boolean(work.is_community_translation),
    authors: Array.isArray(work.authors) ? work.authors.map(author => ({ name: author?.name ?? {} })).filter(a => a.name) : [],
    tags: tagNames(work.tags, 'created_by'),
    // Staff credits as the store lists them (作家 / シナリオ / イラスト / 音楽).
    credits: {
      author: tagNames(work.tags, 'created_by'),
      scenario: tagNames(work.tags, 'scenario_by'),
      illust: tagNames(work.tags, 'illust_by'),
      music: tagNames(work.tags, 'music_by'),
    },
    // Voice actors are only ever the `voice_by` tags; `authors` are creators (writers, artists).
    voices: tagNames(work.tags, 'voice_by'),
    genres: Array.isArray(work.genre_ids) ? work.genre_ids : [],
    image: work.images?.main ?? work.images?.thumb ?? null,
    thumb: work.images?.thumb ?? work.images?.main ?? null,
    series: work.series ? { id: work.series.title_id, name: work.series.title_name ?? work.series.name ?? null, total: work.series.total } : null,
    purchased: time(work.sales_date),
    released: time(work.release_date ?? work.last_release_date),
    playable: work.playable !== false,
    encodable: Boolean(work.encodable),
    entitlement: work.entitlement_type ?? null,
    fileType: work.file_type ?? null,
    size: work.pc_file_size ?? null,
  };
}

/* ------------------------------------------------------------------ works */

export function work(workno, { force = false, onUpdate } = {}) {
  if (!WORKNO.test(workno)) return Promise.resolve(null);
  return kv.swr(`work:${workno}`, () => api(`/api/v4/work/${workno}`), { ttl: 6 * 3600000, force, onUpdate });
}

/** Light work records for many worknos at once (collections, history). Cached per work. */
export async function works(worknos, { library: owned } = {}) {
  const unique = [...new Set(worknos.filter(id => WORKNO.test(id)))];
  const known = new Map((owned?.works ?? []).map(entry => [entry.workno, entry]));
  const result = new Map();
  const missing = [];
  for (const workno of unique) {
    if (known.has(workno)) { result.set(workno, known.get(workno)); continue; }
    const cached = await kv.peek(`light:${workno}`);
    if (cached && Date.now() - cached.stored < 7 * 86400000) result.set(workno, cached.value);
    else missing.push(workno);
  }
  if (missing.length && navigator.onLine) {
    await pool(chunk(missing, 100), 3, async batch => {
      try {
        const data = await api('/api/v4/content/works', { method: 'POST', body: { worknos: batch } });
        for (const raw of data?.works ?? []) {
          const light = normalize(raw);
          result.set(light.workno, light);
          kv.put(`light:${light.workno}`, light);
        }
      } catch {
        // Fall back to per-work details for whatever the batch could not resolve.
        await pool(batch, 4, async workno => {
          const raw = await work(workno).catch(() => null);
          if (raw) result.set(workno, normalize({ workno, ...raw }));
        });
      }
    });
  }
  return result;
}

/* ------------------------------------------------------------------ collections */

const lists = kind => kind === 'mylist' ? '/api/mylists' : '/api/playlists';
const field = kind => kind === 'mylist' ? 'mylists' : 'playlists';

export function collections(kind, { force = false, onUpdate } = {}) {
  return kv.swr(`collections:${kind}`, async () => (await api(lists(kind)))?.[field(kind)] ?? [], {
    ttl: 20000, force, onUpdate,
  });
}

async function mutate(kind, run) {
  const result = await run();
  await kv.invalidate(`collections:${kind}`);
  return result;
}

export const createCollection = (kind, title) => mutate(kind, () => api(lists(kind), { method: 'POST', body: { title } }));
export const renameCollection = (kind, id, title) => mutate(kind, () => api(`${lists(kind)}/${encodeURIComponent(id)}`, { method: 'PUT', body: { title } }));
export const deleteCollection = (kind, id) => mutate(kind, () => api(`${lists(kind)}/${encodeURIComponent(id)}`, { method: 'DELETE' }));
export const addToMylist = (id, workno) => mutate('mylist', () => api(`/api/mylists/${encodeURIComponent(id)}/works`, { method: 'POST', body: { workno } }));
/** Adds many works to a list in one request (DLsite Play's multi-select, POST …/works/bulk). */
export async function addManyToMylist(id, worknos) {
  for (const batch of chunk(worknos, 500)) await api(`/api/mylists/${encodeURIComponent(id)}/works/bulk`, { method: 'POST', body: { worknos: batch } });
  await kv.invalidate('collections:mylist');
}
/** Marks works as unwatched (0), in progress (1) or completed (2), 500 per request like the official app. */
export async function setProgressStatus(worknos, status) {
  for (const batch of chunk(worknos, 500)) await api('/api/reading_activities/status', { method: 'PUT', body: { worknos: batch, progress_status: status } });
  await kv.invalidate('reading');
}
export const removeFromMylist = (id, workno) => mutate('mylist', () => api(`/api/mylists/${encodeURIComponent(id)}/works/${encodeURIComponent(workno)}`, { method: 'DELETE' }));
export const reorderMylist = (id, order) => mutate('mylist', () => api(`/api/mylists/${encodeURIComponent(id)}/works`, { method: 'PUT', body: { new_order: order.join(',') } }));
export const addToPlaylist = (id, track) => mutate('playlist', () => api(`/api/playlists/${encodeURIComponent(id)}/audios`, { method: 'POST', body: track }));
export const removeFromPlaylist = (id, index) => mutate('playlist', () => api(`/api/playlists/${encodeURIComponent(id)}/audios/${encodeURIComponent(index)}`, { method: 'DELETE' }));
export const reorderPlaylist = (id, order) => mutate('playlist', () => api(`/api/playlists/${encodeURIComponent(id)}/audios`, { method: 'PUT', body: { new_order: order.join(',') } }));

/* ------------------------------------------------------------------ hidden works */

export function hidden({ force = false, onUpdate } = {}) {
  return kv.swr('ignore', async () => ((await api('/api/ignore'))?.works ?? []).filter(Boolean), { ttl: 60000, force, onUpdate });
}

export async function setHidden(worknos, hide) {
  const data = await api('/api/ignore', { method: hide ? 'POST' : 'DELETE', body: { works: worknos } });
  if (data && data.success === false) throw new Error('ignore failed');
  await kv.invalidate('ignore');
}

/* ------------------------------------------------------------------ activity */

export function readingActivities({ force = false, onUpdate } = {}) {
  return kv.swr('reading', async () => (await api('/api/reading_activities'))?.items ?? [], { ttl: 30000, force, onUpdate });
}

export function viewHistories({ force = false, onUpdate } = {}) {
  return kv.swr('history', async () => {
    const data = await api('/api/view_histories');
    return Array.isArray(data) ? data : [];
  }, { ttl: 30000, force, onUpdate });
}

export function invalidateActivity() {
  return Promise.all([kv.invalidate('reading'), kv.invalidate('history')]);
}

/* ------------------------------------------------------------------ genres */

/**
 * Genre names for the given ids, grouped like DLsite Play's genre filter:
 * { genres: Map<id, { id, category_id, sort, name }>, categories: [{ id, sort, name }] }.
 * Known genres are kept in the cache; only ids not seen before are requested.
 */
export async function genres(ids) {
  const cached = (await kv.peek('genres:v1'))?.value ?? { genres: [], categories: [] };
  const known = new Set(cached.genres.map(genre => genre.id));
  // Ids arrive as numbers or numeric strings; anything else makes the request invalid.
  const missing = [...new Set(ids.map(Number))].filter(id => Number.isInteger(id) && id > 0 && !known.has(id));
  let value = cached;
  if (missing.length && navigator.onLine) {
    const genres = [...cached.genres], categories = new Map(cached.categories.map(item => [item.id, item]));
    // The endpoint accepts at most 100 ids per request (larger batches answer 400), so big
    // libraries are asked in pages; one failed page does not lose the others.
    let failed = 0;
    const batches = chunk(missing, 100);
    await pool(batches, 3, async batch => {
      try {
        const data = await api('/api/v3/genres', { method: 'POST', body: { genre_ids: batch } });
        genres.push(...(data?.genres ?? []));
        for (const item of data?.categories ?? []) categories.set(item.id, item);
      } catch { failed++; }
    });
    if (failed === batches.length && !cached.genres.length) throw new Error('genres failed');
    value = { genres, categories: [...categories.values()] };
    await kv.put('genres:v1', value);
  }
  return { genres: new Map(value.genres.map(genre => [genre.id, genre])), categories: value.categories.slice().sort((a, b) => a.sort - b.sort) };
}

/* ------------------------------------------------------------------ series */

/**
 * Every work of a work's series, bought or not (DLsite Play's own series list):
 * { series: { title_id, name, total }, works: [{ workno, name, work_type, age, release_date,
 * readable (owned), work_thumbnail_url, author_name, site_id }] }.
 */
export function seriesWorks(workno) {
  if (!WORKNO.test(workno)) return Promise.resolve(null);
  return kv.swr(`series:${workno}`, () => api('/api/v3/viewer/series', { params: { workno } }), { ttl: 6 * 3600000 });
}

/* ------------------------------------------------------------------ store languages */

// Language edition of each work (JPN, ENG, CHI_HANS, CHI_HANT, KO_KR…), from the store's
// product API: translations name it in translation_info.lang, originals in their options.
const STORE_LANGS = 'store-langs:v2';
const LANG_CODES = ['JPN', 'ENG', 'CHI_HANS', 'CHI_HANT', 'KO_KR', 'SPA', 'GER', 'FRE', 'IND', 'ITA', 'POR', 'SWE', 'THA', 'VIE', 'RUS', 'ARA'];
const languageOf = product => {
  const lang = product?.translation_info?.lang;
  if (lang) return lang;
  const options = String(product?.options ?? '').split('#');
  return LANG_CODES.find(code => options.includes(code)) ?? (product ? 'JPN' : null);
};

/** `{ workno: code }` for the given works; unknown ones are looked up once and remembered. */
export async function storeLanguages(worknos) {
  const cached = { ...((await kv.peek(STORE_LANGS))?.value ?? {}) };
  const missing = [...new Set(worknos)].filter(workno => WORKNO.test(workno) && !(workno in cached));
  if (missing.length && navigator.onLine) {
    await pool(missing, 3, async workno => {
      // Anonymous lookups can come back empty (age gate / region); retry with the store
      // cookies, and only remember real answers so a miss is asked again next time.
      let product = await storeProduct(workno).catch(() => null);
      if (!product) product = await storeProduct(workno, 'include').catch(() => null);
      const code = product ? languageOf(product) : null;
      if (code) cached[workno] = code;
    });
    await kv.put(STORE_LANGS, cached);
  }
  return Object.fromEntries(worknos.map(workno => [workno, cached[workno] ?? null]));
}
