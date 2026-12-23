/**
 * EmbedEase feature flags (client side).
 * Flip SHOW_WHATSAPP to true to bring every WhatsApp feature back:
 * site copy, pricing lines, dashboard tab and bot settings.
 * Also set SHOW_WHATSAPP = true at the top of /widget.js for the chat-widget button.
 */
/**
 * Flip SHOW_ROI to true to bring back the "Performance & ROI" dashboard tab.
 */
window.EMBEDEASE_FLAGS = { SHOW_WHATSAPP: false, SHOW_ROI: false };
(function () {
  // Partner referral link (?ref=CODE) can land on any page. Remember it until signup.
  try {
    var r = new URLSearchParams(location.search).get('ref');
    if (r && /^[A-Za-z0-9]{3,20}$/.test(r.trim())) localStorage.setItem('embedease_ref', r.trim().toUpperCase());
  } catch (e) {}
  var f = window.EMBEDEASE_FLAGS, root = document.documentElement;
  if (f.SHOW_WHATSAPP) root.classList.add('show-whatsapp');
  if (!f.SHOW_ROI) {
    var st = document.createElement('style');
    st.textContent = '[data-feature="roi"]{display:none !important}';
    document.head.appendChild(st);
  }
  // <option> elements cannot be hidden reliably with CSS, so remove them when the flag is off.
  document.addEventListener('DOMContentLoaded', function () {
    if (f.SHOW_WHATSAPP) return;
    document.querySelectorAll('option[data-feature="whatsapp"]').forEach(function (o) { o.remove(); });
  });
})();
