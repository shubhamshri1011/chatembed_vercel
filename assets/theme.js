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
              <h4 class="footer-heading">Company</h4>
              <ul class="footer-links">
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

