const DLookPlatform = {
  prepare() {
    chrome.runtime.onMessage.addListener((message, _sender, respond) => {
      if (message?.type === 'site-language') respond(DLookLanguage.siteLanguage());
    });
  },
  lookupPrices(ids) {
    return chrome.runtime.sendMessage({ type: 'price-lows', ids });
  },
  // One work's full DLook record (title, creators, price, link) for the share image.
  async lookupWork(id) {
    const reply = await chrome.runtime.sendMessage({ type: 'work-lookup', id });
    if (!reply?.item) throw new Error('Work lookup failed');
    return reply.item;
  },
  // A data URL of the cover, downloaded by the background with the extension's host access.
  async loadCover(url) {
    const reply = await chrome.runtime.sendMessage({ type: 'cover', url });
    if (!reply?.dataUrl) throw new Error('Cover download failed');
    return reply.dataUrl;
  },
  shareLogoMarkup() {
    return fetch(chrome.runtime.getURL('dlook-logo.svg')).then(response => response.text());
  },
  createLogo() {
    const image = new Image(45, 15);
    image.src = chrome.runtime.getURL('dlook-logo.svg') + '#on-dark';
    image.alt = 'DLook';
    return image;
  },
  language: {
    async getMode() {
      const { languageMode } = await chrome.storage.local.get('languageMode');
      return languageMode;
    },
    onModeChange(notify) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && changes.languageMode) notify(changes.languageMode.newValue);
      });
    },
  },
};
