// DLook Next · content-script entry for play.dlsite.com.
// Runs at document_start: applies the saved theme before the first paint, hides the
// native Play UI behind a splash, then loads the ES-module application.
(() => {
  if (window.top !== window || document.documentElement.hasAttribute('data-dn')) return;
  const root = document.documentElement;
  const read = (key, allowed, fallback) => {
    try {
      const value = localStorage.getItem(key);
      return allowed.includes(value) ? value : fallback;
    } catch {
      return fallback;
    }
  };
  // The popup switch ("playEnabled" in chrome.storage) decides whether DLook replaces the
  // Play UI. chrome.storage is async, so a localStorage copy avoids a flash at first paint;
  // the stored value always wins once it arrives.
  const HINT = 'dlook-next-disabled';
  const hintOff = read(HINT, ['1'], '') === '1';
  const enabled = new Promise(resolve => chrome.storage.local.get('playEnabled', value => resolve(value?.playEnabled !== false)));
  const remember = on => { try { on ? localStorage.removeItem(HINT) : localStorage.setItem(HINT, '1'); } catch {} };
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && 'playEnabled' in changes) { remember(changes.playEnabled.newValue !== false); location.reload(); }
  });
  if (hintOff) {
    enabled.then(on => { if (on) { remember(true); location.reload(); } });
    return;
  }
  root.setAttribute('data-dn', '');
  root.setAttribute('data-dn-accent', read('dlook-next-accent', ['blue', 'pink'], read('dlook-play-theme', ['blue', 'pink'], 'blue')));
  root.setAttribute('data-dn-appearance', read('dlook-next-appearance', ['auto', 'light', 'dark'], 'auto'));
  root.setAttribute('data-dn-booting', '');

  const host = document.createElement('dlook-next');
  host.setAttribute('aria-live', 'off');
  const mount = () => {
    if (host.isConnected) return;
    (document.body ?? root).append(host);
  };
  mount();
  // React may replace <body> children while hydrating; keep the host attached.
  const keeper = new MutationObserver(() => { if (!host.isConnected) mount(); else if (document.body && host.parentElement !== document.body) document.body.append(host); })
    .observe(root, { childList: true, subtree: false });
  document.addEventListener('DOMContentLoaded', mount, { once: true });

  const url = path => chrome.runtime.getURL(path);
  const restore = () => {
    keeper.disconnect();
    document.removeEventListener('DOMContentLoaded', mount);
    root.removeAttribute('data-dn');
    root.removeAttribute('data-dn-booting');
    host.remove();
  };
  enabled.then(on => {
    if (!on) { remember(false); restore(); return; }
    return import(url('play/ui/app.js'))
    .then(app => app.start({ host, asset: url, extension: true, version: chrome.runtime.getManifest().version }))
    .catch(error => {
      // Never leave the site unusable: reveal the native UI if the app fails to boot.
      console.error('[DLook Next] failed to start', error);
      restore();
    });
  });
})();
