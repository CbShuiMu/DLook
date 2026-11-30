const { LANGUAGES, resolve, translator } = DLookQPI18n;
const $ = id => document.getElementById(id);
let t = translator('en');
let site = null;

// Re-translate every static and dynamic string for the chosen language.
function translate(mode) {
  const language = resolve(mode, chrome.i18n.getUILanguage());
  t = translator(language);
  document.documentElement.lang = language;
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  const select = $('language');
  select.replaceChildren(new Option(t('languageAuto'), 'auto'), ...LANGUAGES.map(([code, name]) => new Option(name, code)));
  select.value = mode;
  if (site) $('site-label').textContent = t('popupSite', site);
  showUpdate();
}
$('version').textContent = 'v' + chrome.runtime.getManifest().version;

async function currentSite() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const url = new URL(tab?.url || '');
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    if (/(^|\.)dlsite\.com$/i.test(url.hostname) || url.hostname === 'dlook.site') return null;
    return DLookQP.siteKey(url.hostname);
  } catch { return null; }
}

async function showUpdate() {
  const { update } = await chrome.storage.local.get('update');
  const newer = update && DLookQP.compareVersions(update.version, chrome.runtime.getManifest().version) > 0;
  $('update').hidden = !newer;
  if (!newer) return;
  $('update-text').textContent = t('updateAvailable', update.version);
  $('update').href = update.url || 'https://github.com/CbShuiMu/DLook/releases';
}

async function init() {
  const { enabled = true, disabledSites = [], language = 'auto' } = await chrome.storage.sync.get(['enabled', 'disabledSites', 'language']);
  site = await currentSite();
  translate(language);
  $('language').addEventListener('change', async () => {
    const mode = $('language').value;
    await chrome.storage.sync.set({ language: mode });
    translate(mode);
  });
  $('enabled').checked = enabled;
  $('enabled').addEventListener('change', () => chrome.storage.sync.set({ enabled: $('enabled').checked }));

  if (site) {
    $('site-row').hidden = false;
    $('site-label').textContent = t('popupSite', site);
    $('site').checked = !disabledSites.includes(site);
    $('site').addEventListener('change', async () => {
      const { disabledSites: list = [] } = await chrome.storage.sync.get('disabledSites');
      const next = new Set(list);
      if ($('site').checked) next.delete(site); else next.add(site);
      await chrome.storage.sync.set({ disabledSites: [...next].slice(-500) });
    });
  } else {
    $('site-note').hidden = false;
  }

  await showUpdate();
  $('check').addEventListener('click', async () => {
    $('check').disabled = true;
    const result = await chrome.runtime.sendMessage({ type: 'check-update' }).catch(() => null);
    await showUpdate();
    $('check').textContent = !result?.ok ? t('updateFailed') : $('update').hidden ? t('updateLatest') : t('updateCheck');
    $('check').disabled = false;
  });
}
init();
