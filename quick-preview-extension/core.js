// Pure helpers shared by the content script and tests. No DOM, no chrome.*.
(function (root) {
  const ID_SOURCE = '(?<![A-Za-z0-9])((?:RJ|BJ|VJ)\\d{6,10})(?![0-9])';
  const LINK_PATTERN = /\/product_id\/((?:RJ|BJ|VJ)\d{6,10})(?:\.html)?(?:[/?#]|$)/i;

  function findIds(text) {
    const result = [];
    if (typeof text !== 'string' || text.length < 8) return result;
    const pattern = new RegExp(ID_SOURCE, 'gi');
    let match;
    while ((match = pattern.exec(text))) result.push({ id: match[1].toUpperCase(), index: match.index, length: match[1].length });
    return result;
  }

  function idFromLink(href) {
    try {
      const url = new URL(href);
      if (!/(^|\.)dlsite\.com$/i.test(url.hostname)) return null;
      const match = LINK_PATTERN.exec(url.pathname);
      return match ? match[1].toUpperCase() : null;
    } catch { return null; }
  }

  // Only links the card may open. Everything else from the API is ignored.
  function safeLink(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && ['dlaf.jp', 'www.dlsite.com'].includes(url.hostname) ? url.href : null;
    } catch { return null; }
  }

  function safeImage(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && (url.hostname === 'dlook.site' || /(^|\.)dlsite\.jp$/.test(url.hostname)) ? url.href : null;
    } catch { return null; }
  }

  function formatYen(value) {
    return Number.isFinite(value) ? '¥' + Math.round(value).toLocaleString('ja-JP') : null;
  }

  function compareVersions(a, b) {
    const parse = value => String(value || '').replace(/^[^0-9]*/, '').split('.').map(part => parseInt(part, 10) || 0);
    const left = parse(a), right = parse(b);
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
      const diff = (left[i] || 0) - (right[i] || 0);
      if (diff) return diff > 0 ? 1 : -1;
    }
    return 0;
  }

  function siteKey(hostname) {
    return String(hostname || '').toLowerCase().replace(/^www\./, '');
  }

  root.DLookQP = { findIds, idFromLink, safeLink, safeImage, formatYen, compareVersions, siteKey };
})(typeof globalThis !== 'undefined' ? globalThis : this);
