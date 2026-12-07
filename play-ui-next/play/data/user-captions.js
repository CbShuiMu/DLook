// Captions the user imports for a track (LRC / SRT / VTT / ASS). Stored per work + track path
// in the kv store, so they survive reloads and also apply to offline copies played on this site.
// Cues use the same shape as official captions: { start, end, lines } in seconds.
import * as kv from '../core/kv.js';

export const ACCEPT = '.lrc,.srt,.vtt,.ass,.ssa,.txt';
const prefix = 'user-captions:';
const keyOf = (workno, path) => `${prefix}${workno}:${path}`;
const events = new EventTarget();

/* ------------------------------------------------------------------ decoding */

export function decode(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) return new TextDecoder('utf-8').decode(bytes.subarray(3));
  if (bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder('utf-16le').decode(bytes.subarray(2));
  if (bytes[0] === 0xFE && bytes[1] === 0xFF) return new TextDecoder('utf-16be').decode(bytes.subarray(2));
  for (const encoding of ['utf-8', 'shift_jis', 'gb18030']) {
    try { return new TextDecoder(encoding, { fatal: true }).decode(bytes); } catch {}
  }
  return new TextDecoder().decode(bytes);
}

/* ------------------------------------------------------------------ parsing */

// "01:02:03,456", "02:03.4", "1:02:03.45" → seconds
function clock(value) {
  const match = /^(?:(\d+):)?(\d{1,3}):(\d{1,2})(?:[.,:](\d{1,3}))?$/.exec(value.trim());
  if (!match) return NaN;
  const [, hours = 0, minutes, seconds, fraction = '0'] = match;
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds) + Number(`0.${fraction}`);
}

const clean = text => text
  .replace(/\{\\[^}]*\}/g, '')        // ASS override tags
  .replace(/\\[Nn]/g, '\n')            // ASS line breaks
  .replace(/<[^>]*>/g, '')             // VTT/SRT/HTML tags, LRC word timing
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');

const linesOf = text => clean(text).split('\n').map(line => line.trim()).filter(Boolean);

function parseLrc(text) {
  let offset = 0;
  const stamps = [];
  for (const raw of text.split(/\r?\n/)) {
    const tags = raw.match(/^(\s*\[[^\]]*\])+/)?.[0];
    if (!tags) continue;
    const body = raw.slice(tags.length);
    for (const [, tag] of tags.matchAll(/\[([^\]]*)\]/g)) {
      const meta = /^offset:\s*([+-]?\d+)/i.exec(tag);
      if (meta) { offset = Number(meta[1]) / 1000; continue; }
      const time = clock(tag);
      if (Number.isFinite(time)) stamps.push({ time, lines: linesOf(body) });
    }
  }
  stamps.sort((a, b) => a.time - b.time);
  // Lines sharing a timestamp (e.g. original + translation) form one cue. LRC "[offset]" is
  // positive when lyrics should appear earlier.
  const cues = [];
  for (const stamp of stamps) {
    const last = cues.at(-1);
    if (last && Math.abs(last.time - stamp.time) < 0.001) { last.lines.push(...stamp.lines); continue; }
    cues.push({ time: stamp.time, lines: [...stamp.lines] });
  }
  return cues.flatMap((cue, index) => {
    if (!cue.lines.length) return [];
    const start = Math.max(0, cue.time - offset);
    const next = cues[index + 1];
    const end = next ? Math.max(start + 0.05, next.time - offset) : start + 10;
    return [{ start, end, lines: cue.lines }];
  });
}

function parseSrtVtt(text) {
  const cues = [];
  for (const block of text.replace(/\r/g, '').split(/\n{2,}/)) {
    const rows = block.split('\n');
    const at = rows.findIndex(row => row.includes('-->'));
    if (at < 0) continue;
    const [from, to] = rows[at].split('-->');
    const start = clock(from);
    const end = clock(to.trim().split(/\s+/)[0] ?? '');
    const lines = linesOf(rows.slice(at + 1).join('\n'));
    if (end > start && lines.length) cues.push({ start, end, lines });
  }
  return cues;
}

function parseAss(text) {
  let format = null;
  const cues = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (/^Format:/i.test(line) && !format) {
      const fields = line.slice(7).split(',').map(field => field.trim().toLowerCase());
      if (fields.includes('text')) format = fields;
      continue;
    }
    if (!/^Dialogue:/i.test(line)) continue;
    const fields = format ?? ['layer', 'start', 'end', 'style', 'name', 'marginl', 'marginr', 'marginv', 'effect', 'text'];
    const parts = line.slice(9).split(',');
    const value = name => parts[fields.indexOf(name)]?.trim() ?? '';
    const body = parts.slice(fields.indexOf('text')).join(',');
    const start = clock(value('start'));
    const end = clock(value('end'));
    const lines = linesOf(body);
    if (end > start && lines.length) cues.push({ start, end, lines });
  }
  return cues;
}

/** Parses caption text; the format is detected from the content, the file name is a hint. */
export function parse(text, name = '') {
  const source = text.replace(/^﻿/, '');
  let cues;
  if (/^\s*\[Script Info\]/i.test(source) || /^Dialogue:/m.test(source)) cues = parseAss(source);
  else if (/-->/.test(source)) cues = parseSrtVtt(source);
  else cues = parseLrc(source);
  if (!cues.length && /\.(?:srt|vtt)$/i.test(name)) cues = parseSrtVtt(source);
  return cues.sort((a, b) => a.start - b.start);
}

/* ------------------------------------------------------------------ storage */

/** { name, cues, offset, imported } or null. */
export async function get(workno, path) {
  if (!workno || !path) return null;
  return (await kv.peek(keyOf(workno, path)))?.value ?? null;
}

/** Cues with the stored offset applied (positive offset = captions appear later). */
export function shifted(record) {
  const offset = Number(record?.offset) || 0;
  if (!record?.cues?.length) return [];
  if (!offset) return record.cues;
  return record.cues.map(cue => ({ start: Math.max(0, cue.start + offset), end: Math.max(0, cue.end + offset), lines: cue.lines }))
    .filter(cue => cue.end > cue.start);
}

function changed(workno, path) {
  events.dispatchEvent(new CustomEvent('change', { detail: { workno, path } }));
}

export async function save(workno, path, { name, cues }) {
  await kv.put(keyOf(workno, path), { name, cues, offset: 0, imported: Date.now() });
  changed(workno, path);
}

export async function setOffset(workno, path, offset) {
  const record = await get(workno, path);
  if (!record) return null;
  const next = { ...record, offset: Math.round(offset * 10) / 10 };
  await kv.put(keyOf(workno, path), next);
  changed(workno, path);
  return next;
}

export async function remove(workno, path) {
  await kv.remove(keyOf(workno, path));
  changed(workno, path);
}

export function onChange(listener) {
  const handler = event => listener(event.detail);
  events.addEventListener('change', handler);
  return () => events.removeEventListener('change', handler);
}

/* ------------------------------------------------------------------ picking */

/**
 * Safari (macOS, and every browser on iPhone/iPad) maps `accept` extensions to system file
 * types; ones it has no type for, such as .lrc and .ass, are greyed out and cannot be picked.
 * There the picker is left unfiltered and the content decides (parse() handles any of them).
 */
function greysOutUnknownTypes() {
  const ua = navigator.userAgent;
  const ios = /iP(?:hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const safari = /Safari\//.test(ua) && !/Chrome|Chromium|Edg\/|OPR\/|Firefox/.test(ua);
  return ios || safari;
}

/**
 * Opens the system file picker. Must be called inside a user gesture.
 * Resolves to [{ name, cues }] (files that yielded no cues have an empty array).
 */
export function pick({ multiple = false } = {}) {
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    if (!greysOutUnknownTypes()) input.accept = ACCEPT;
    input.multiple = multiple;
    input.style.cssText = 'position:fixed;left:-9999px;width:1px;height:1px;opacity:0';
    // iOS Safari only fires "change" for inputs that are in the document.
    document.body.append(input);
    let done = false;
    const finish = async () => {
      if (done) return;
      done = true;
      const files = [...(input.files ?? [])];
      input.remove();
      resolve(await Promise.all(files.map(async file => {
        // The picker may be unfiltered (see above): never read a large non-caption file whole.
        if (file.size > 5 * 1024 * 1024) return { name: file.name, cues: [] };
        try { return { name: file.name, cues: parse(decode(await file.arrayBuffer()), file.name) }; }
        catch { return { name: file.name, cues: [] }; }
      })));
    };
    input.addEventListener('change', finish, { once: true });
    input.addEventListener('cancel', () => { done = true; input.remove(); resolve([]); }, { once: true });
    input.click();
  });
}

/* ------------------------------------------------------------------ matching */

// "01_track.mp3.lrc" / "01_track.lrc" / "01_track.ja.srt" → "01_track"
const stem = name => name.split('/').pop().toLowerCase()
  .replace(/\.(?:lrc|srt|vtt|ass|ssa|txt)$/, '')
  .replace(/\.(?:mp3|wav|flac|m4a|aac|ogg|opus|mp4|webm|mkv|mov)$/, '')
  .replace(/\.(?:ja|jp|jpn|zh|cn|chs|cht|tw|en|ko)$/, '')
  .trim();

/**
 * Pairs caption files with tracks ({ name, path }) by file name. A work often ships the same
 * track in several formats (mp3/ and wav/ folders), so one file can apply to several tracks.
 * Returns { pairs: [{ file, track }], unmatched: [file] }.
 */
export function match(files, tracks) {
  const byStem = new Map();
  for (const track of tracks) {
    const key = stem(track.name);
    if (!byStem.has(key)) byStem.set(key, []);
    byStem.get(key).push(track);
  }
  const pairs = [], unmatched = [];
  for (const file of files) {
    const found = file.cues.length ? byStem.get(stem(file.name)) : null;
    if (found) for (const track of found) pairs.push({ file, track });
    else unmatched.push(file);
  }
  return { pairs, unmatched };
}
