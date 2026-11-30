// Card styles, adopted into the closed shadow root by content.js.
// Theme follows the DLook logo blue (#2c64e8).
globalThis.DLookQPCardStyle = `
:host { all: initial; }
.card {
  --bg: #ffffff; --fg: #172033; --muted: #5b6882; --line: #d3def7;
  --blue: #2c64e8; --blue-strong: #1f4fc4; --blue-soft: #edf3ff; --blue-softer: #f6f9ff; --on-blue: #ffffff;
  --adult: #c2352b;
  box-sizing: border-box; max-height: calc(100vh - 16px); overflow: auto;
  border: 1px solid var(--line); border-radius: 12px; background: var(--bg); color: var(--fg);
  box-shadow: 0 12px 32px rgba(44,100,232,.18), 0 2px 6px rgba(23,32,51,.08);
  font: 13px/1.45 system-ui, -apple-system, "Segoe UI", "Hiragino Sans", "Microsoft YaHei", sans-serif;
  text-align: left; letter-spacing: normal;
}
@media (prefers-color-scheme: dark) {
  .card { --bg: #121a2b; --fg: #e4ebfa; --muted: #93a1bd; --line: #2a3a5c;
    --blue: #6ea0ff; --blue-strong: #8fb5ff; --blue-soft: #1a2a4a; --blue-softer: #16223a; --on-blue: #0b1220;
    --adult: #ff8a80; box-shadow: 0 12px 32px rgba(0,0,0,.45); }
}
.card *, .card *::before, .card *::after { box-sizing: border-box; }

.head { display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 7px 12px; background: var(--blue-soft); border-bottom: 1px solid var(--line); border-radius: 11px 11px 0 0; }
.brand { display: inline-flex; align-items: center; line-height: 0; }
.logo { height: 18px; width: auto; }
.logo.dark { display: none; }
@media (prefers-color-scheme: dark) { .logo.light { display: none; } .logo.dark { display: block; } }
.code { font: 600 12px/1 ui-monospace, "SFMono-Regular", Consolas, monospace; color: var(--blue); letter-spacing: .02em; }

.state { color: var(--muted); padding: 12px; }
.body { display: flex; flex-direction: column; gap: 10px; padding: 12px 12px 0; }
.cover-link { display: block; width: 100%; aspect-ratio: 4 / 3; border-radius: 8px; overflow: hidden; background: var(--blue-soft); line-height: 0; border: 1px solid var(--line); }
.cover { width: 100%; height: 100%; object-fit: contain; display: block; transition: transform .2s ease; }
a.cover-link:hover .cover { transform: scale(1.02); }
.info { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 4px; }
.title { color: var(--fg); font-weight: 650; font-size: 15px; text-decoration: none; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }
a.title:hover { color: var(--blue); }
.row { display: flex; gap: 6px; min-width: 0; }
.label { flex: none; color: var(--blue); font-weight: 600; }
.value { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px; }
.tag { padding: 1px 7px; border-radius: 999px; background: var(--blue-soft); color: var(--blue-strong); font-size: 11.5px; }
.tag.adult { background: transparent; color: var(--adult); border: 1px solid currentColor; padding: 0 6px; }

.price {
  --band: #2147a1; --number: #b6dfff; --tag: #ffce61; --sub: #e1ecfa;
  margin: 10px 12px 0; padding: 8px 10px; border-radius: 8px; background: var(--band); color: #ffffff;
  display: flex; flex-direction: column; gap: 4px; font-variant-numeric: tabular-nums;
}
.price[data-state="low"] { --band: #775009; --number: #ffe197; --sub: #fbe7c2; }
.price[data-state="new-low"] { --band: #241c27; --number: #ffe197; --sub: #e6dcc6; }
.price[data-state="empty"] { --band: #415570; }
.price-main { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.price-amount { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; min-width: 0; }
.price-now { color: var(--number); font: 750 22px/1.1 system-ui, sans-serif; font-variant-numeric: tabular-nums; }
.price-was { color: var(--sub); opacity: .8; font-size: 12px; }
.price-off { color: var(--number); font: 700 12px/1 system-ui, sans-serif; white-space: nowrap; }
.price-tag { flex: none; padding: 2px 6px; border-radius: 4px; background: var(--tag); color: var(--band); font: 700 12px/1.2 system-ui, sans-serif; white-space: nowrap; }
.price[data-state="new-low"] .price-tag { color: #000000; }
.price-sub { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 10px; color: var(--sub); font-size: 12px; }
.price-note { font-size: 13px; }
.muted { color: var(--muted); font-size: 12px; }
.card > :last-child { margin-bottom: 12px; }
.stats { display: flex; gap: 12px; margin: 6px 12px 0 14px; color: var(--muted); font-size: 12px; }
.editions { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin: 8px 12px 0; padding-top: 8px; border-top: 1px dashed var(--line); }
.edition { padding: 1px 8px; border-radius: 999px; border: 1px solid var(--blue); color: var(--blue); background: var(--bg); font-size: 12px; font-weight: 600; text-decoration: none; }
a.edition:hover { background: var(--blue); color: var(--on-blue); }
.actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 10px 12px 0; }
.button { display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-width: 0; white-space: nowrap; font: inherit; font-size: 13px; cursor: pointer; background: var(--bg); text-align: center; padding: 7px 8px; border-radius: 8px; border: 1px solid var(--blue); color: var(--blue); text-decoration: none; font-weight: 650; }
.button:hover { background: var(--blue-soft); }
.button.primary { background: var(--blue); color: var(--on-blue); }
.button span { overflow: hidden; text-overflow: ellipsis; }
.button svg { flex: none; }
.button.done { background: var(--blue-soft); }
.button:disabled { cursor: progress; opacity: .7; }
.actions > .button.trend:only-child { grid-column: 1 / -1; }
/* Second row (copy link, price history) is secondary: shorter and lighter than the first. */
.button.copy, .button.trend { padding: 4px 8px; font-size: 12px; font-weight: 600; }
.button.copy svg { width: 12px; height: 12px; }
.button.primary:hover { background: var(--blue-strong); border-color: var(--blue-strong); }
`;
