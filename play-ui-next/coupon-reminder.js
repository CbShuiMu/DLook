// Final purchase page: show how many coupons DLsite says can be used for this order,
// to the left of the "confirm purchase" button. Clicking opens DLsite's own coupon picker
// through DLook's affiliate link (DLaf, aid DL00k; disclosed in the popup), which reloads
// the purchase page with the picker open.
const DLookCouponReminder = (() => {
  if (!/^\/[^/]+\/pay\//.test(location.pathname)) return null;
  const couponLink = 'a.message_attention[href*="coupon"]';
  // Desktop: sidebar button box. Touch: fixed bottom bar with one visible confirm input.
  const confirmButtons = '.payment_confirm_box .payment_button_box > :is(button, input[type="submit"]).payment_confirm, ' +
    '.work_cart_column_container .btn_01 :is(button, input).payment_confirm';
  const visible = node => node.getClientRects().length > 0;
  let language, copy, scheduled = false;

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'dlook-coupon-reminder';
  const label = document.createElement('span');
  card.append(DLookPlatform.createLogo(), label);
  card.addEventListener('click', event => {
    event.preventDefault();
    // The user picks and applies a coupon in DLsite's own dialog.
    const link = Array.from(document.querySelectorAll(couponLink)).find(visible);
    const href = link && affiliateUrl(link);
    if (href) location.assign(href);
    else link?.click();
  });

  // Same affiliate link form as the other DLook links (DLaf, aid DL00k). DLaf appends its own
  // parameters to the very end of the target, after any #fragment, which would spoil
  // #modal.coupon; so the target asks for the picker with ?dlook_open=coupon instead.
  const openParam = 'dlook_open';
  function affiliateUrl(link) {
    let target;
    try { target = new URL(link.getAttribute('href'), location.href); } catch { return null; }
    if (target.origin !== location.origin || target.hash !== '#modal.coupon') return null;
    target.hash = '';
    for (const [name, value] of [['utm_medium', 'affiliate'], ['utm_campaign', 'bnlink'], ['utm_content', 'text'], [openParam, 'coupon']]) target.searchParams.set(name, value);
    const site = (location.pathname.split('/')[1] || 'home').replace(/-touch$/, '');
    return `https://dlaf.jp/${encodeURIComponent(site)}/dlaf/=/aid/DL00k/url/${encodeURIComponent(target.href)}`;
  }

  // DLsite closes the picker with history.go(-1), for "confirm" too. Opened by a page load (the
  // affiliate link, a bookmark), that would leave the page and drop the chosen coupon. So the
  // page gets an entry without the picker underneath this one: going back stays on the page.
  function anchorCouponHistory() {
    const url = new URL(location.href);
    const requested = url.searchParams.get(openParam) === 'coupon';
    if (!requested && (url.hash !== '#modal.coupon' || history.state?.dlookCouponBase)) return;
    url.searchParams.delete(openParam);
    url.hash = '';
    try {
      history.replaceState({ dlookCouponBase: true }, '', url.href);
      history.pushState({ dlookCouponBase: true }, '', url.href + '#modal.coupon');
    } catch { return; }
    // pushState fires no hashchange; DLsite's page follows the hash through that event.
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
  anchorCouponHistory();

  function usableCoupons() {
    // A chosen coupon is stored in these fields; no reminder is needed then.
    const chosen = Array.from(document.querySelectorAll('input[name="coupon"], input[name="coupon_id"]'))
      .some(input => input.value.trim() && input.value.trim() !== '0');
    if (chosen) return 0;
    const link = Array.from(document.querySelectorAll(couponLink)).find(visible);
    const count = Number((link?.querySelector('.number') || link)?.textContent.normalize('NFKC').match(/\d+/)?.[0]);
    return Number.isSafeInteger(count) && count > 0 ? count : 0;
  }

  function update() {
    scheduled = false;
    if (!copy) return;
    const count = usableCoupons();
    const button = Array.from(document.querySelectorAll(confirmButtons)).find(visible);
    if (!count || !button) {
      card.remove();
      return;
    }
    const text = copy.couponAvailable(count);
    if (card.lang !== language) card.lang = language;
    if (label.textContent !== text) label.textContent = text;
    card.setAttribute('aria-label', 'DLook · ' + text);
    // In the touch bar the visible input can sit inside a wrapper.
    const slot = button.closest('.btn_01 > *') || button;
    const bar = Boolean(button.closest('.work_cart_column_container'));
    card.classList.toggle('dlook-coupon-bar', bar);
    if (slot.previousElementSibling !== card) slot.before(card);
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  }

  DLookPlatform.prepare();
  new MutationObserver(records => {
    const own = record => {
      if (card.contains(record.target)) return true;
      const nodes = [...record.addedNodes, ...record.removedNodes];
      return record.type === 'childList' && nodes.length > 0 && nodes.every(node => node === card);
    };
    if (records.every(own)) return;
    schedule();
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value', 'class', 'style', 'hidden'] });
  window.addEventListener('resize', schedule);
  DLookLanguage.watch((nextLanguage, messages) => {
    language = nextLanguage;
    copy = messages;
    schedule();
  }, DLookPlatform.language);
  return { update };
})();
