/**
 * EmbedEase Unified Design System â€” theme.js
 * Injects consistent public navigation, footer, trademark & founder notices,
 * and initializes Lucide icons.
 */

(function () {
  'use strict';

  function initIcons() {
    if (typeof lucide !== 'undefined' && lucide.createIcons) {
      lucide.createIcons();
    }
  }

  // Signed-in visitors get a Dashboard button instead of Sign In / Start free.
  function isSignedIn() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (/^sb-.*-auth-token$/.test(k) && localStorage.getItem(k)) return true;
      }
    } catch (e) {}
    return false;
  }

  function getPublicNavHtml(activePage) {
    var isIndex = activePage === 'home' || activePage === 'index';
    var isPricing = activePage === 'pricing';
    var isGuide = activePage === 'guide';
    var isContact = activePage === 'contact';
    var featuresLink = isIndex ? '#features' : '/#features';
    var signedIn = isSignedIn();

    var links = function (cls) {
      return '<a href="' + featuresLink + '" class="' + cls + '">Features</a>' +
        '<a href="/pricing" class="' + cls + (isPricing ? ' active' : '') + '">Pricing</a>' +
        '<a href="/guide" class="' + cls + (isGuide ? ' active' : '') + '">Guide</a>' +
        '<a href="/contact" class="' + cls + (isContact ? ' active' : '') + '">Contact</a>';
    };
    var actions = signedIn
      ? '<a href="/app" class="btn btn-primary btn-sm">Dashboard</a>'
      : '<a href="/app" class="btn btn-ghost btn-sm" id="navSignInBtn">Sign in</a>' +
        '<a href="/app" class="btn btn-primary btn-sm" id="navStartFreeBtn">Start free</a>';

    return '<nav class="public-nav-container"><div class="nav-inner">' +
      '<a href="/" class="nav-brand" aria-label="EmbedEase Home"><img class="brand-logo-img" src="/assets/embedease-logo.webp" alt="EmbedEase" width="40" height="40"></a>' +
      '<div class="nav-links" id="navLinks">' + links('nav-link') + '</div>' +
      '<div class="nav-actions">' + actions +
      '<button class="nav-toggle" id="navToggleBtn" aria-label="Toggle navigation" aria-expanded="false" type="button"><i data-lucide="menu" style="width:22px;height:22px;"></i></button>' +
      '</div></div>' +
      '<div class="mobile-menu" id="mobileMenu"><div class="mobile-menu-inner">' + links('mobile-nav-link') +
      '<a href="/app" class="mobile-nav-link">' + (signedIn ? 'Dashboard' : 'Sign in') + '</a></div></div>' +
      '</nav>';
  }

  function getPublicFooterHtml() {
    return `
      <footer class="public-footer">
        <div class="footer-container">
          <div class="footer-grid">
            <div class="footer-col" style="max-width:340px;">
              <div class="footer-brand">
                <img class="brand-logo-img" src="/assets/embedease-logo.webp" alt="EmbedEase" width="40" height="40">
              </div>
              <p class="footer-desc">AI chatbot for your website. Answers visitor questions from your content and captures leads.</p>
            </div>

            <div class="footer-col">
              <h4 class="footer-heading">Product</h4>
              <ul class="footer-links">
                <li><a href="/pricing" class="footer-link">Pricing</a></li>
                <li><a href="/guide" class="footer-link">Installation guide</a></li>
                <li><a href="/app" class="footer-link">Dashboard</a></li>
              </ul>
            </div>

            <div class="footer-col">
              <h4 class="footer-heading">Solutions</h4>
              <ul class="footer-links">
                <li><a href="/ecommerce-chatbot" class="footer-link">Ecommerce chatbot</a></li>
                <li><a href="/shopify-chatbot" class="footer-link">Shopify chatbot</a></li>
                <li><a href="/woocommerce-chatbot" class="footer-link">WooCommerce chatbot</a></li>
                <li><a href="/wordpress-chatbot" class="footer-link">WordPress chatbot</a></li>
                <li><a href="/multilingual-chatbot" class="footer-link">Multilingual chatbot</a></li>
                <li><a href="/order-tracking-chatbot" class="footer-link">Order tracking chatbot</a></li>
                <li><a href="/lead-generation-chatbot" class="footer-link">Lead generation chatbot</a></li>
                <li><a href="/chatbot-for-small-business" class="footer-link">Chatbot for small business</a></li>
              </ul>
            </div>

            <div class="footer-col">
              <h4 class="footer-heading">Company</h4>
              <ul class="footer-links">
                <li><a href="/about" class="footer-link">About</a></li>
                <li><a href="/what-is-an-ai-chatbot-for-website" class="footer-link">What is an AI chatbot?</a></li>
                <li><a href="/how-to-add-chatbot-to-website" class="footer-link">How to add a chatbot</a></li>
                <li><a href="/contact" class="footer-link">Contact</a></li>
                <li><a href="/privacy" class="footer-link">Privacy</a></li>
                <li><a href="/terms" class="footer-link">Terms</a></li>
                <li><a href="/refund" class="footer-link">Cancellation &amp; Refund</a></li>
                <li><a href="/shipping" class="footer-link">Shipping &amp; Exchange</a></li>
                <li><a href="https://marketingbaba.online" class="footer-link" target="_blank" rel="noopener" title="MarketingBaba, AI product photos for Indian sellers">MarketingBaba</a></li>
              </ul>
            </div>
          </div>

          <div class="footer-bottom">
            <div class="footer-copy">&copy; 2026 Roopya Technologies. EmbedEase is a product of Roopya Technologies.</div>
          </div>
        </div>
      </footer>
    `;
  }

  function bindNavEvents() {
    var toggleBtn = document.getElementById('navToggleBtn');
    var mobileMenu = document.getElementById('mobileMenu');
    if (toggleBtn && mobileMenu) {
      toggleBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var isOpen = mobileMenu.classList.contains('open');
        if (isOpen) {
          mobileMenu.classList.remove('open');
          toggleBtn.setAttribute('aria-expanded', 'false');
        } else {
          mobileMenu.classList.add('open');
          toggleBtn.setAttribute('aria-expanded', 'true');
        }
      });

      document.addEventListener('click', function (e) {
        if (!mobileMenu.contains(e.target) && !toggleBtn.contains(e.target)) {
          mobileMenu.classList.remove('open');
          toggleBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }

  window.EmbedEaseTheme = {
    init: function () {
      var navMount = document.querySelector('[data-public-nav]');
      if (navMount) {
        var activePage = navMount.getAttribute('data-active-page') || 'home';
        navMount.innerHTML = getPublicNavHtml(activePage);
        bindNavEvents();
      }

      var footerMount = document.querySelector('[data-public-footer]');
      if (footerMount) {
        footerMount.innerHTML = getPublicFooterHtml();
      }

      initIcons();

      // Our own chatbot on every public page (pages that already include widget.js are skipped).
      if ((navMount || footerMount) && !document.querySelector('script[src*="widget.js"]') && !window.__eeWidgetLoaded) {
        window.__eeWidgetLoaded = true;
        var w = document.createElement('script');
        w.src = '/widget.js';
        w.setAttribute('data-bot-id', '983f6ada-d9cc-42c0-89d0-c4c6ded497e9');
        w.setAttribute('data-color', '#0E6B4D');
        w.setAttribute('data-name', 'EmbedEase Assistant');
        w.setAttribute('data-welcome', 'Hi! Ask me anything about EmbedEase.');
        document.body.appendChild(w);
      }
    },
    refreshIcons: initIcons
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.EmbedEaseTheme.init);
  } else {
    window.EmbedEaseTheme.init();
  }

  // Capture referral code if present in URL (?ref=CODE)
  try {
    var searchParams = new URLSearchParams(window.location.search);
    var refCode = searchParams.get('ref') || searchParams.get('ref_code');
    if (refCode) {
      localStorage.setItem('embedease_ref', refCode.trim().toUpperCase());
      sessionStorage.setItem('embedease_ref', refCode.trim().toUpperCase());
    }
  } catch(e) {}
})();

