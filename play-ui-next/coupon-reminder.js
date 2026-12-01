// Final purchase page: show how many coupons DLsite says can be used for this order,
// to the left of the "confirm purchase" button. Clicking opens DLsite's own coupon picker.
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
    Array.from(document.querySelectorAll(couponLink)).find(visible)?.click();
  });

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
