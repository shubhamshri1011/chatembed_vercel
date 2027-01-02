/**
 * EmbedEase Widget v4.0 — High-Attribution, Secure & Multi-Channel
 *
 * Embed snippet:
 * <script src="https://embedease.in/widget.js"
 *   data-bot-id="YOUR_BOT_ID"
 *   data-color="#0E6B4D"
 *   data-name="Aria"
 *   data-whatsapp="91XXXXXXXXXX"   (only when SHOW_WHATSAPP is true)
 *   data-welcome="Hi! How can I help you today?">
 * </script>
 */
(function () {
  'use strict';

  /* ── 1. FIND SCRIPT TAG & CONFIG ─────────────────────────── */
  var sc = (function () {
    if (document.currentScript && document.currentScript.getAttribute('data-bot-id'))
      return document.currentScript;
    var t = document.getElementsByTagName('script');
    for (var i = t.length - 1; i >= 0; i--)
      if (t[i].getAttribute('data-bot-id')) return t[i];
    return null;
  })();
  if (!sc) return;

  var BOT_ID   = sc.getAttribute('data-bot-id')   || '';
  var COLOR    = sc.getAttribute('data-color')    || '#0E6B4D';
  /* Colour must be a hex value (3 or 6 digits); anything else falls back to the default, so the tints below always work. */
  if (/^#[0-9a-f]{3}$/i.test(COLOR)) COLOR = '#' + COLOR[1] + COLOR[1] + COLOR[2] + COLOR[2] + COLOR[3] + COLOR[3];
  if (!/^#[0-9a-f]{6}$/i.test(COLOR)) COLOR = '#0E6B4D';
  var NAME     = sc.getAttribute('data-name')     || 'AI Assistant';
  var WELCOME  = sc.getAttribute('data-welcome')  || 'Hi! How can I help your business today?';
  var POS      = sc.getAttribute('data-position') || 'right';
  /* Auto-open: the chat opens by itself a couple of seconds after the page loads (once per browser session).
     Turn off with data-autoopen="false"; change the wait with data-delay="3000" (milliseconds). */
  var AUTO_OPEN  = (sc.getAttribute('data-autoopen') || 'true').toLowerCase() !== 'false';
  var AUTO_DELAY = Math.max(1000, Math.min(15000, parseInt(sc.getAttribute('data-delay'), 10) || 2500));
  /* Feature flag: set to true to re-enable the WhatsApp button (needs data-whatsapp on the script tag). */
  var SHOW_WHATSAPP = false;
  var WA_PHONE = SHOW_WHATSAPP ? (sc.getAttribute('data-whatsapp') || '') : '';
  var BASE_URL = sc.getAttribute('data-api')      || 'https://rlzscyjegyorjpagguhc.supabase.co/functions/v1';

  var ANON     = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJsenNjeWplZ3lvcmpwYWdndWhjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDM0MjU2MDMsImV4cCI6MjA1OTAwMTYwM30.p-4Bsa_yL2vGUfFnImHGPBKJYu7qMmRilLLDdHNu5Oo';

  if (!BOT_ID) return;
  if (window.__eeInit) return;
  window.__eeInit = true;

  /* ── 2. ATTRIBUTION ENGINE ──────────────────────────────── */
  function parseUrlParams() {
    var params = {};
    try {
      var search = window.location.search.substring(1);
      if (search) {
        var pairs = search.split('&');
        for (var i = 0; i < pairs.length; i++) {
          var pair = pairs[i].split('=');
          if (pair[0]) {
            params[decodeURIComponent(pair[0])] = decodeURIComponent(pair[1] || '');
          }
        }
      }
    } catch (e) {}
    return params;
  }

  var currentParams = parseUrlParams();

  // Generate or restore persistent visitor_id & session_id
  var visitorId = (function () {
    try {
      var v = localStorage.getItem('ee_vid');
      if (!v) {
        v = 'vid_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
        localStorage.setItem('ee_vid', v);
      }
      return v;
    } catch (e) {
      return 'vid_tmp_' + Math.random().toString(36).slice(2, 9);
    }
  })();

  var sessionId = (function () {
    try {
      var s = sessionStorage.getItem('ee_sid');
      if (!s) {
        s = 'sid_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
        sessionStorage.setItem('ee_sid', s);
      }
      return s;
    } catch (e) {
      return 'sid_tmp_' + Math.random().toString(36).slice(2, 9);
    }
  })();

  // Multi-Touch Attribution: First touch vs Last touch
  var currentTouch = {
    page_url: window.location.href,
    referrer: document.referrer || '',
    utm_source: currentParams.utm_source || '',
    utm_medium: currentParams.utm_medium || '',
    utm_campaign: currentParams.utm_campaign || '',
    utm_content: currentParams.utm_content || '',
    utm_term: currentParams.utm_term || '',
    gclid: currentParams.gclid || '',
    fbclid: currentParams.fbclid || '',
    ctwa_clid: currentParams.ctwa_clid || '',
    timestamp: new Date().toISOString()
  };

  var firstTouch = (function () {
    try {
      var stored = localStorage.getItem('ee_ft');
      if (!stored) {
        localStorage.setItem('ee_ft', JSON.stringify(currentTouch));
        return currentTouch;
      }
      return JSON.parse(stored);
    } catch (e) {
      return currentTouch;
    }
  })();

  var lastTouch = (function () {
    try {
      localStorage.setItem('ee_lt', JSON.stringify(currentTouch));
    } catch (e) {}
    return currentTouch;
  })();

  var detectedLang = (navigator.language || 'en').slice(0, 2);

  /* ── 3. STATE & API HEADERS ─────────────────────────────── */
  var open = false, busy = false, msgCount = 0, autoOpened = false;
  var leadDone = false, leadShown = false;
  var hist = [];
  var isMob = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  var isL   = POS === 'left';

  var H = {
    'Content-Type': 'application/json',
    'apikey': ANON,
    'Authorization': 'Bearer ' + ANON
  };

  /* ── 4. TELEMETRY EVENT EMITTER ─────────────────────────── */
  function trackEvent(name, props) {
    var payload = {
      bot_id: BOT_ID,
      session_id: sessionId,
      name: name,
      page_url: window.location.href,
      props: props || {}
    };

    try {
      fetch(BASE_URL + '/chat', {
        method: 'POST',
        headers: H,
        body: JSON.stringify({
          bot_id: BOT_ID,
          session_id: sessionId,
          event_only: true,
          event_name: name,
          props: props
        })
      }).catch(function () {});
    } catch (e) {}
  }

  // Public SDK
  window.EmbedEase = {
    track: function (eventName, props) {
      trackEvent(eventName, props);
    },
    open: function () { openW(); },
    close: function () { closeW(); }
  };

  /* ── 5. CSS STYLES ──────────────────────────────────────── */
  var css = [
    '#eer,#eer *{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;-webkit-text-size-adjust:100%}',
    /* The margin/padding reset must have zero specificity (:where), otherwise it beats every class rule below and removes all spacing. */
    ':where(#eer,#eer *){margin:0;padding:0}',
    '#eer{position:fixed;z-index:2147483647;' + (isL ? 'left:20px' : 'right:20px') + ';bottom:24px}',

    /* Bubble */
    '#eer-btn{position:relative;width:60px;height:60px;border-radius:50%;background:' + COLOR + ' linear-gradient(135deg,rgba(255,255,255,.22),rgba(0,0,0,.14));border:none;cursor:pointer;',
    'display:flex;align-items:center;justify-content:center;',
    'box-shadow:0 8px 24px rgba(0,0,0,.26);transition:transform .2s cubic-bezier(0.34,1.56,0.64,1),box-shadow .2s;',
    '-webkit-tap-highlight-color:transparent;outline:none}',
    '@keyframes eepulse{0%{box-shadow:0 0 0 0 ' + COLOR + '88,0 8px 24px rgba(0,0,0,.26)}70%{box-shadow:0 0 0 16px ' + COLOR + '00,0 8px 24px rgba(0,0,0,.26)}100%{box-shadow:0 0 0 0 ' + COLOR + '00,0 8px 24px rgba(0,0,0,.26)}}',
    '#eer-btn.pulse{animation:eepulse 2.2s ease-out 3}',
    '#eer-btn:hover{transform:scale(1.08);box-shadow:0 8px 28px rgba(0,0,0,.3)}',
    '#eer-btn:active{transform:scale(.94)}',
    '#eer-badge{position:absolute;top:-2px;right:-2px;background:#e11d48;color:#fff;',
    'border-radius:50%;width:20px;height:20px;font-size:10px;font-weight:700;',
    'display:none;align-items:center;justify-content:center;border:2px solid #fff;pointer-events:none}',

    /* Window */
    '#eer-win{position:absolute;' + (isL ? 'left:0' : 'right:0') + ';bottom:74px;width:min(390px,calc(100vw - 32px));',
    'background:#fff;border-radius:22px;',
    'box-shadow:0 24px 70px rgba(15,23,42,.24),0 0 0 1px rgba(15,23,42,.06);',
    'display:flex;flex-direction:column;overflow:hidden;max-height:min(600px,calc(100vh - 110px));max-height:min(600px,calc(100dvh - 110px));',
    'transform-origin:bottom ' + (isL ? 'left' : 'right') + ';',
    'transform:scale(.88) translateY(12px);opacity:0;pointer-events:none;',
    'transition:transform .24s cubic-bezier(.34,1.56,.64,1),opacity .2s ease;will-change:transform}',
    '#eer-win.on{transform:scale(1) translateY(0);opacity:1;pointer-events:auto}',

    /* Header */
    '#eer-hd{padding:16px 16px;display:flex;align-items:center;justify-content:space-between;',
    'background:' + COLOR + ' linear-gradient(135deg,rgba(255,255,255,.2),rgba(0,0,0,.16));flex-shrink:0;color:#fff}',
    '#eer-hd-l{display:flex;align-items:center;gap:11px;min-width:0;flex:1}',
    '#eer-hd-l>div:last-child{min-width:0}',
    '#eer-av{position:relative;width:42px;height:42px;border-radius:50%;background:#fff;color:' + COLOR + ';',
    'display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:800;flex-shrink:0;',
    'box-shadow:0 2px 8px rgba(0,0,0,.18)}',
    '#eer-nm{font-size:15px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#eer-st{font-size:11.5px;opacity:.95;display:flex;align-items:center;gap:5px;margin-top:3px}',
    '#eer-dot{width:8px;height:8px;border-radius:50%;background:#4ade80;flex-shrink:0;box-shadow:0 0 0 3px rgba(74,222,128,.3)}',
    '#eer-hd-r{display:flex;align-items:center;gap:8px;flex-shrink:0;margin-left:8px}',
    '#eer-wa-btn{background:rgba(255,255,255,.2);border:none;border-radius:8px;padding:5px 8px;',
    'color:#fff;font-size:11.5px;cursor:pointer;display:flex;align-items:center;gap:4px;',
    'text-decoration:none;transition:background .15s}',
    '#eer-wa-btn:hover{background:rgba(255,255,255,.32)}',
    '#eer-cls{background:rgba(255,255,255,.18);border:none;border-radius:50%;width:28px;height:28px;',
    'cursor:pointer;color:#fff;font-size:18px;display:flex;align-items:center;justify-content:center;',
    'transition:background .15s;-webkit-tap-highlight-color:transparent}',
    '#eer-cls:hover{background:rgba(255,255,255,.32)}',

    /* Scrollable body */
    '#eer-body{flex:1;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;',
    'min-height:140px;background:#f8f9fb;-webkit-overflow-scrolling:touch}',
    '#eer-body::-webkit-scrollbar{width:3px}',
    '#eer-body::-webkit-scrollbar-thumb{background:#d1d5db;border-radius:2px}',

    /* Welcome & Suggested Questions */
    '#eer-wel{padding:20px 18px 8px;text-align:left;background:#f8f9fb;flex-shrink:0}',
    '#eer-wel-w{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:14px;',
    'background:' + COLOR + '1a;font-size:24px;margin-bottom:10px;animation:eewave 2.4s ease-in-out 1}',
    '@keyframes eewave{0%,60%,100%{transform:rotate(0)}10%,30%,50%{transform:rotate(14deg)}20%,40%{transform:rotate(-8deg)}}',
    '#eer-wel-t{font-size:18px;font-weight:700;color:#0f172a;margin-bottom:4px;line-height:1.3;overflow-wrap:anywhere}',
    '#eer-wel-s{font-size:12.5px;color:#64748b;margin-bottom:2px}',
    '#eer-qs{padding:8px 16px 10px;background:#f8f9fb;flex-shrink:0;display:flex;flex-direction:column;align-items:flex-start;gap:7px}',
    '.eer-q{display:inline-flex;align-items:center;gap:8px;padding:9px 14px;max-width:100%;',
    'border:1.5px solid ' + COLOR + '55;border-radius:999px;cursor:pointer;',
    'background:#fff;text-align:left;transition:all .15s;outline:none;-webkit-tap-highlight-color:transparent}',
    '.eer-q:hover,.eer-q:focus-visible{border-color:' + COLOR + ';background:' + COLOR + ';transform:translateY(-1px);box-shadow:0 4px 12px rgba(0,0,0,.12)}',
    '.eer-q:hover .eer-q-t,.eer-q:focus-visible .eer-q-t{color:#fff}',
    '.eer-q-ic{display:none}',
    '.eer-q-t{font-size:13px;color:' + COLOR + ';font-weight:600;line-height:1.3;min-width:0;overflow-wrap:anywhere;transition:color .15s}',

    /* Messages */
    '#eer-msgs{display:flex;flex-direction:column;gap:8px;padding:12px 14px;flex:1;min-height:20px}',
    '@keyframes eefi{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}',
    '.eer-m{max-width:86%;min-width:0;padding:11px 15px;border-radius:18px;font-size:14px;',
    'line-height:1.55;animation:eefi .18s ease both;overflow-wrap:anywhere;white-space:pre-wrap}',
    '.eer-b{background:#fff;color:#1f2937;align-self:flex-start;border:1px solid #eef0f3;',
    'border-bottom-left-radius:5px;box-shadow:0 1px 4px rgba(15,23,42,.07)}',
    '.eer-u{background:' + COLOR + ' linear-gradient(135deg,rgba(255,255,255,.16),rgba(0,0,0,.1));color:#fff;align-self:flex-end;border-bottom-right-radius:5px;box-shadow:0 2px 8px ' + COLOR + '44}',
    '.eer-e{background:#fef2f2;color:#dc2626;align-self:flex-start;',
    'border:1px solid #fca5a5;font-size:12.5px;border-radius:12px;padding:8px 12px}',

    /* Product cards (online stores) */
    '.eer-pc{flex-shrink:0;display:flex;gap:10px;overflow-x:auto;align-self:stretch;min-width:0;padding:2px 2px 10px;',
    'scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}',
    '.eer-pc::-webkit-scrollbar{height:4px}',
    '.eer-pc::-webkit-scrollbar-thumb{background:#d1d5db;border-radius:2px}',
    '.eer-pd{flex:0 0 176px;width:176px;background:#fff;border-radius:14px;overflow:hidden;',
    'box-shadow:0 1px 4px rgba(0,0,0,.1);border:1px solid #eef0f2;display:flex;flex-direction:column;',
    'scroll-snap-align:start;animation:eefi .18s ease both}',
    '.eer-pd-i{display:block;position:relative;width:100%;height:156px;background:#f3f4f6;flex-shrink:0;text-decoration:none;overflow:hidden}',
    '.eer-pd-i img{width:100%;height:100%;object-fit:contain;background:#f3f4f6;display:block}',
    '.eer-pd-tag{position:absolute;left:8px;bottom:8px;background:rgba(255,255,255,.95);color:#374151;font-size:10.5px;',
    'font-weight:600;padding:2px 7px;border-radius:6px;box-shadow:0 1px 2px rgba(0,0,0,.12)}',
    '.eer-pd-b{padding:9px 10px 10px;display:flex;flex-direction:column;gap:4px;flex:1}',
    '.eer-pd-n{font-size:12.5px;font-weight:600;color:#111827;line-height:1.3;text-decoration:none;',
    'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}',
    '.eer-pd-p{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}',
    '.eer-pd-off{font-size:11.5px;font-weight:700;color:#15803d}',
    '.eer-pd-mrp{font-size:11.5px;color:#9ca3af;text-decoration:line-through}',
    '.eer-pd-pn{font-size:14px;font-weight:700;color:#111827}',
    '.eer-pd-m{font-size:11px;color:#6b7280;line-height:1.35;text-transform:capitalize;word-break:break-word}',
    '.eer-pd-o{font-size:11px;font-weight:600;color:#b91c1c}',
    '.eer-pd-act{display:flex;flex-direction:column;gap:6px;margin-top:auto;padding-top:6px}',
    '.eer-pd-buy,.eer-pd-ask{display:block;width:100%;text-align:center;font-size:12.5px;font-weight:600;',
    'padding:8px 6px;border-radius:10px;cursor:pointer;text-decoration:none;font-family:inherit;line-height:1.2;',
    '-webkit-tap-highlight-color:transparent}',
    '.eer-pd-buy{background:' + COLOR + ';color:#fff;border:1.5px solid ' + COLOR + '}',
    '.eer-pd-buy:hover{opacity:.9}',
    '.eer-pd-ask{background:#f3f4f6;color:#374151;border:1.5px solid #f3f4f6}',
    '.eer-pd-ask:hover{background:#e5e7eb}',

    /* Typing Animation */
    '@keyframes eeb{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}',
    '#eer-ty{display:flex;gap:5px;padding:10px 14px;background:#fff;border-radius:18px;',
    'border-bottom-left-radius:4px;align-self:flex-start;box-shadow:0 1px 3px rgba(0,0,0,.08)}',
    '#eer-ty span{width:7px;height:7px;border-radius:50%;background:#cbd5e1;animation:eeb .9s infinite}',
    '#eer-ty span:nth-child(2){animation-delay:.15s}#eer-ty span:nth-child(3){animation-delay:.3s}',

    /* Lead Form */
    '#eer-lf{background:#f8f9fb;padding:10px 14px;border-top:1px solid #f0f0f0;flex-shrink:0;display:none}',
    '#eer-lc{background:#fff;border-radius:14px;padding:12px 14px;box-shadow:0 1px 3px rgba(0,0,0,.08);border:1px solid #e5e7eb}',
    '#eer-lt{font-size:12px;font-weight:600;color:#374151;margin-bottom:8px}',
    '.eer-li{width:100%;padding:8px 10px;border:1.5px solid #e5e7eb;border-radius:8px;',
    'font-size:12.5px;outline:none;margin-bottom:6px;color:#1f2937;font-family:inherit;transition:border-color .15s}',
    '.eer-li:focus{border-color:' + COLOR + '}',
    '#eer-lb{width:100%;padding:9px;border:none;border-radius:8px;background:' + COLOR + ';',
    'color:#fff;font-size:13px;font-weight:600;cursor:pointer;transition:opacity .15s}',
    '#eer-lb:hover{opacity:.88}',

    /* Input Row */
    '#eer-ia{padding:11px 12px;background:#fff;border-top:1px solid #eef0f3;display:flex;gap:8px;align-items:flex-end;flex-shrink:0}',
    '#eer-inp{flex:1;border:1.5px solid #e5e7eb;border-radius:22px;padding:11px 16px;font-size:13.5px;outline:none;resize:none;',
    'max-height:90px;min-height:42px;color:#1f2937;background:#f8fafc;line-height:1.4;transition:all .15s}',
    '#eer-inp:focus{border-color:' + COLOR + ';background:#fff;box-shadow:0 0 0 3px ' + COLOR + '22}',
    '#eer-inp::placeholder{color:#94a3b8}',
    '#eer-sb{width:42px;height:42px;min-width:42px;border-radius:50%;background:' + COLOR + ';border:none;cursor:pointer;',
    'display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:opacity .15s,transform .1s}',
    '#eer-sb:disabled{opacity:.35;cursor:default}',
    '#eer-sb:not(:disabled):hover{opacity:.88}',
    '#eer-sb:not(:disabled):active{transform:scale(.92)}',

    /* Footer */
    '#eer-ft{text-align:center;padding:5px 0 7px;background:#fff;font-size:10px;color:#9ca3af;flex-shrink:0}',
    '#eer-ft a{color:#9ca3af;text-decoration:none;font-weight:500}',

    /* Mobile */
    '@media(max-width:480px){',
    '#eer{' + (isL ? 'left:14px' : 'right:14px') + ';bottom:calc(16px + env(safe-area-inset-bottom,0px))}',
    /* Chat opens as a sheet above the bubble, as wide as the screen and never taller than it */
    '#eer-win{position:fixed;left:8px;right:8px;width:auto;bottom:calc(84px + env(safe-area-inset-bottom,0px));',
    'height:min(640px,calc(100vh - 110px));height:min(640px,calc(100dvh - 110px));',
    'max-height:none;border-radius:18px;transform-origin:bottom ' + (isL ? 'left' : 'right') + '}',
    /* 16px stops iOS from zooming the page when the input is focused */
    '#eer-inp{font-size:16px}',
    '.eer-pd{flex-basis:158px;width:158px}',
    '#eer-ft{padding-bottom:calc(7px + env(safe-area-inset-bottom,0px))}}',
    /* Very short screens (landscape phones) */
    '@media(max-height:500px){#eer-wel{padding:10px 14px 6px}#eer-wel-s{display:none}#eer-body{min-height:60px}#eer-win{height:auto;max-height:calc(100vh - 96px)}}'
  ].join('');

  /* ── 6. BOOTSTRAP WIDGET ────────────────────────────────── */
  function boot() {
    if (!document.body) { setTimeout(boot, 15); return; }
    if (document.getElementById('eer')) return;

    var st = document.createElement('style');
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);

    var waLink = WA_PHONE
      ? 'https://wa.me/' + WA_PHONE.replace(/[^0-9]/g, '') + '?text=' + encodeURIComponent('Hi, I visited ' + window.location.hostname + ' and have a question.')
      : '';

    var root = document.createElement('div');
    root.id = 'eer';
    root.innerHTML =
      '<div id="eer-win">' +
        '<div id="eer-hd">' +
          '<div id="eer-hd-l">' +
            '<div id="eer-av">' + x((NAME.trim().charAt(0) || 'A').toUpperCase()) + '</div>' +
            '<div><div id="eer-nm">' + x(NAME) + '</div>' +
            '<div id="eer-st"><span id="eer-dot"></span>&nbsp;Online</div></div>' +
          '</div>' +
          '<div id="eer-hd-r">' +
            (waLink ? '<a id="eer-wa-btn" href="' + x(waLink) + '" target="_blank" rel="noopener">WhatsApp</a>' : '') +
            '<button id="eer-cls" aria-label="Close">\u00D7</button>' +
          '</div>' +
        '</div>' +
        '<div id="eer-body">' +
          '<div id="eer-wel">' +
            '<div id="eer-wel-w">\uD83D\uDC4B</div>' +
            '<div id="eer-wel-t">' + x(WELCOME) + '</div>' +
            '<div id="eer-wel-s">Pick a question or type your own below</div>' +
          '</div>' +
          '<div id="eer-qs"></div>' +
          '<div id="eer-msgs"></div>' +
        '</div>' +
        '<div id="eer-lf"><div id="eer-lc">' +
          '<div id="eer-lt">Get an instant quote or callback:</div>' +
          '<input class="eer-li" id="eer-ln" type="text" placeholder="Your name" autocomplete="name">' +
          '<input class="eer-li" id="eer-le" type="email" placeholder="your@email.com" autocomplete="email">' +
          '<input class="eer-li" id="eer-lp" type="tel" placeholder="Phone (optional)" autocomplete="tel">' +
          '<button id="eer-lb">Send Details →</button>' +
        '</div></div>' +
        '<div id="eer-ia">' +
          '<textarea id="eer-inp" rows="1" placeholder="Type a message..." autocomplete="off"></textarea>' +
          '<button id="eer-sb" aria-label="Send" disabled>' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>' +
          '</button>' +
        '</div>' +
        '<div id="eer-ft">Powered by <a href="https://embedease.in" target="_blank" rel="noopener">EmbedEase</a></div>' +
      '</div>' +
      '<button id="eer-btn" aria-label="Open chat">' +
        '<svg id="eer-ic" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' +
        '<svg id="eer-xi" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:none"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
        '<div id="eer-badge"></div>' +
      '</button>';

    document.body.appendChild(root);
    events();
    loadQs();
    trackEvent('widget_loaded', { visitor_id: visitorId });

    /* Draw attention to the bubble, then open the chat by itself (once per session, never after the visitor has closed it) */
    var btnEl = g('eer-btn');
    if (btnEl) btnEl.classList.add('pulse');
    var seen = false;
    try { seen = sessionStorage.getItem('ee_auto') === '1'; } catch (e) {}
    if (AUTO_OPEN && !seen) {
      setTimeout(function () {
        if (open) return;
        try { sessionStorage.setItem('ee_auto', '1'); } catch (e) {}
        autoOpened = true;
        openW(true);
      }, AUTO_DELAY);
    } else {
      setTimeout(function () {
        if (!open) {
          var b = g('eer-badge');
          if (b) { b.style.display = 'flex'; b.textContent = '1'; }
        }
      }, 3500);
    }
  }

  /* ── 7. EVENTS & LISTENERS ──────────────────────────────── */
  function events() {
    g('eer-btn').addEventListener('click', toggle);
    g('eer-cls').addEventListener('click', closeW);
    g('eer-sb').addEventListener('click', send);
    g('eer-lb').addEventListener('click', submitLead);

    var waBtn = g('eer-wa-btn');
    if (waBtn) {
      waBtn.addEventListener('click', function () {
        trackEvent('whatsapp_clicked');
      });
    }

    var inp = g('eer-inp');
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
    });
    inp.addEventListener('input', function () {
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 90) + 'px';
      g('eer-sb').disabled = !this.value.trim();
    });

    /* Clicking inside the chat means the visitor is using it; from then on a click outside closes it.
       While it is still the self-opened greeting, clicks on the page do not close it. */
    g('eer').addEventListener('click', function () { autoOpened = false; });
    document.addEventListener('click', function (e) {
      if (open && !autoOpened && !g('eer').contains(e.target)) closeW();
    });
  }

  /* ── 8. SUGGESTED QUESTIONS ─────────────────────────────── */
  var defaultQs = ['What services do you offer?', 'How can I get started?', 'What is the pricing?'];

  function loadQs() {
    fetch(BASE_URL + '/chat', {
      method: 'POST',
      headers: H,
      body: JSON.stringify({ bot_id: BOT_ID, get_questions: true })
    })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      var qs = (d && Array.isArray(d.questions) && d.questions.length) ? d.questions : defaultQs;
      renderQs(qs);
    })
    .catch(function () { renderQs(defaultQs); });
  }

  function renderQs(qs) {
    var c = g('eer-qs');
    if (!c) return;
    c.innerHTML = qs.slice(0, 3).map(function (q) {
      return '<button class="eer-q" data-q="' + x(q) + '" type="button" aria-label="' + x(q) + '">' +
        '<span class="eer-q-ic"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg></span>' +
        '<span class="eer-q-t">' + x(q) + '</span>' +
        '</button>';
    }).join('');

    var btns = c.querySelectorAll('.eer-q');
    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var q = btn.getAttribute('data-q');
          if (!q) return;
          hideWelcome();
          var inp = g('eer-inp');
          if (inp) {
            inp.value = q;
            inp.dispatchEvent(new Event('input'));
          }
          setTimeout(function () { send(); }, 30);
        });
      })(btns[i]);
    }
  }

  function hideWelcome() {
    var w = g('eer-wel'); if (w) w.style.display = 'none';
    var q = g('eer-qs');  if (q) q.style.display = 'none';
  }

  /* ── 9. OPEN / CLOSE ────────────────────────────────────── */
  function toggle() { open ? closeW() : openW(); }

  function openW(auto) {
    open = true;
    if (auto !== true) autoOpened = false;
    g('eer-win').classList.add('on');
    g('eer-ic').style.display = 'none';
    g('eer-xi').style.display = 'block';
    var b = g('eer-badge'); if (b) b.style.display = 'none';
    var bt = g('eer-btn'); if (bt) bt.classList.remove('pulse');
    scrollB();
    trackEvent('widget_opened', auto === true ? { auto: true } : undefined);
    /* Do not steal focus (or pop the phone keyboard) when the chat opened by itself */
    if (!isMob && auto !== true) { var inp = g('eer-inp'); if (inp) inp.focus(); }
  }

  function closeW() {
    open = false; autoOpened = false;
    g('eer-win').classList.remove('on');
    g('eer-ic').style.display = 'block';
    g('eer-xi').style.display = 'none';
  }

  /* ── 10. MESSAGES & RENDERING (SANITIZED) ───────────────── */
  // The AI sometimes answers with markdown. The widget shows plain text, so remove the symbols and keep the line breaks.
  function cleanMd(t) {
    return String(t || '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/^[ \t]*[*-][ \t]+/gm, '\u2022 ')
      .replace(/[ \t]+\*[ \t]+(?=[A-Z0-9"'(])/g, '\n\u2022 ')
      .replace(/^#{1,6}[ \t]+/gm, '')
      .replace(/\*/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
  function addMsg(txt, cls) {
    var c = g('eer-msgs'); if (!c) return;
    var d = document.createElement('div');
    d.className = 'eer-m ' + cls;
    if (cls === 'eer-b') txt = cleanMd(txt);
    d.textContent = txt; // textContent automatically escapes user/AI output preventing XSS
    c.appendChild(d); scrollB();
  }
  /* Product cards: built with DOM methods only (textContent, validated URLs), never innerHTML with data */
  function mkEl(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function safeHttp(u) { return (typeof u === 'string' && /^https?:\/\//i.test(u)) ? u : ''; }
  function fmtPrice(n, cur) {
    if (n === null || n === undefined || isNaN(Number(n))) return '';
    var v = Number(n), s;
    try { s = v.toLocaleString('en-IN'); } catch (e) { s = String(v); }
    return (!cur || cur === 'INR' ? '\u20B9' : cur + ' ') + s;
  }
  function productCard(p) {
    var link = safeHttp(p.product_url);
    var card = mkEl('div', 'eer-pd');
    function onOpen() { trackEvent('product_clicked', { product_id: String(p.id || '') }); }
    function asLink(el) {
      el.href = link; el.target = '_blank'; el.rel = 'noopener noreferrer';
      el.addEventListener('click', onOpen);
    }
    var imgBox = mkEl(link ? 'a' : 'div', 'eer-pd-i');
    if (link) asLink(imgBox);
    var src = safeHttp(p.image_url);
    if (src) {
      var im = document.createElement('img');
      im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer';
      im.onerror = function () { if (im.parentNode) im.parentNode.removeChild(im); };
      im.src = src;
      imgBox.appendChild(im);
    }
    if (p.colors && p.colors.length > 1) imgBox.appendChild(mkEl('span', 'eer-pd-tag', p.colors.length + ' colours'));
    card.appendChild(imgBox);

    var b = mkEl('div', 'eer-pd-b');
    var nm = mkEl(link ? 'a' : 'div', 'eer-pd-n', String(p.name || ''));
    if (link) asLink(nm);
    b.appendChild(nm);

    var price = fmtPrice(p.price, p.currency);
    if (price) {
      var pr = mkEl('div', 'eer-pd-p');
      var pv = Number(p.price), mv = Number(p.compare_at_price);
      if (mv > pv && pv > 0) {
        var pct = Math.round((mv - pv) / mv * 100);
        if (pct >= 1 && pct <= 95) pr.appendChild(mkEl('span', 'eer-pd-off', '\u2193' + pct + '%'));
        pr.appendChild(mkEl('span', 'eer-pd-mrp', fmtPrice(p.compare_at_price, p.currency)));
      }
      pr.appendChild(mkEl('span', 'eer-pd-pn', price));
      b.appendChild(pr);
    }
    var meta = [];
    if (p.colors && p.colors.length) meta.push(p.colors.slice(0, 3).join(', '));
    if (p.sizes && p.sizes.length) meta.push('Sizes: ' + p.sizes.slice(0, 5).join(', '));
    if (meta.length) b.appendChild(mkEl('div', 'eer-pd-m', meta.join(' \u00B7 ')));
    if (p.in_stock === false) b.appendChild(mkEl('div', 'eer-pd-o', 'Out of stock'));

    var act = mkEl('div', 'eer-pd-act');
    if (link && p.in_stock !== false) {
      var buy = mkEl('a', 'eer-pd-buy', 'Buy Now');
      asLink(buy);
      buy.addEventListener('click', function () { trackEvent('buy_clicked', { product_id: String(p.id || '') }); });
      act.appendChild(buy);
    }
    var ask = mkEl('button', 'eer-pd-ask', 'Ask more');
    ask.type = 'button';
    ask.addEventListener('click', function () {
      if (busy) return;
      var inp = g('eer-inp'); if (!inp) return;
      inp.value = 'Tell me more about ' + String(p.name || 'this product').slice(0, 100);
      send();
    });
    act.appendChild(ask);
    b.appendChild(act);
    card.appendChild(b);
    return card;
  }
  function addProducts(list) {
    var c = g('eer-msgs');
    if (!c || !Array.isArray(list) || !list.length) return;
    var row = mkEl('div', 'eer-pc');
    for (var i = 0; i < list.length && i < 6; i++) {
      if (list[i] && typeof list[i] === 'object') row.appendChild(productCard(list[i]));
    }
    if (!row.childNodes.length) return;
    c.appendChild(row); scrollB();
  }
  function showTyping() {
    var c = g('eer-msgs'); if (!c || g('eer-ty')) return;
    var t = document.createElement('div');
    t.id = 'eer-ty'; t.innerHTML = '<span></span><span></span><span></span>';
    c.appendChild(t); scrollB();
  }
  function hideTyping() { var t = g('eer-ty'); if (t) t.parentNode.removeChild(t); }
  function scrollB() { var b = g('eer-body'); if (b) b.scrollTop = b.scrollHeight; }

  /* ── 11. SEND MESSAGE ───────────────────────────────────── */
  function send() {
    if (busy) return;
    var inp = g('eer-inp'); if (!inp) return;
    var txt = inp.value.trim(); if (!txt) return;

    hideWelcome();
    addMsg(txt, 'eer-u');
    hist.push({ role: 'user', content: txt });
    inp.value = ''; inp.style.height = 'auto';
    g('eer-sb').disabled = true;
    msgCount++; busy = true; inp.disabled = true;
    showTyping();

    // Trigger lead capture form after 2nd message
    if (msgCount === 2 && !leadShown && !leadDone) {
      setTimeout(function () {
        var lf = g('eer-lf');
        if (lf && !leadDone) {
          lf.style.display = 'block';
          leadShown = true;
          trackEvent('lead_form_shown');
        }
      }, 900);
    }

    fetch(BASE_URL + '/chat', {
      method: 'POST',
      headers: H,
      body: JSON.stringify({
        bot_id: BOT_ID,
        message: txt,
        conversation_history: hist.slice(-8),
        session_id: sessionId,
        page_url: window.location.href,
        language: detectedLang
      })
    })
    .then(function (r) {
      return r.json().then(function (d) { return { ok: r.ok, s: r.status, d: d }; });
    })
    .then(function (res) {
      hideTyping();
      if (res.ok) {
        var rep = (res.d && res.d.response) ? res.d.response
                : 'I could not generate a response. Please try again.';
        addMsg(rep, 'eer-b');
        if (res.d && res.d.products) addProducts(res.d.products);
        hist.push({ role: 'assistant', content: rep });
        // The visitor shared their email in the chat and it was saved as a lead: no need for the form
        if (res.d && res.d.lead_captured && !leadDone) {
          leadDone = true;
          var lfc = g('eer-lf');
          if (lfc) lfc.style.display = 'none';
        }
      } else {
        var em = res.s === 429 ? 'Monthly chat limit reached. Please contact the website owner.' :
                 res.s === 404 ? 'This chatbot is currently offline.' :
                 (res.d && res.d.error) ? res.d.error :
                 'Something went wrong. Please try again.';
        addMsg(em, 'eer-e');
      }
    })
    .catch(function () {
      hideTyping();
      addMsg('Connection error. Please check your internet connection.', 'eer-e');
    })
    .finally(function () {
      busy = false;
      inp.disabled = false;
      g('eer-sb').disabled = !inp.value.trim();
      if (!isMob) inp.focus();
    });
  }

  /* ── 12. SUBMIT LEAD WITH MULTI-TOUCH ATTRIBUTION ───────── */
  function submitLead() {
    var nm = g('eer-ln'), em = g('eer-le'), ph = g('eer-lp'), btn = g('eer-lb');
    if (!em || !btn) return;
    var name = nm ? nm.value.trim() : '';
    var email = em.value.trim();
    var phone = ph ? ph.value.trim() : '';

    if (!email || email.indexOf('@') < 0) { em.focus(); return; }
    btn.textContent = 'Saving…'; btn.disabled = true;

    fetch(BASE_URL + '/lead', {
      method: 'POST',
      headers: H,
      body: JSON.stringify({
        bot_id: BOT_ID,
        name: name,
        email: email,
        phone: phone,
        session_id: sessionId,
        source_page: window.location.href,
        utm_source: currentTouch.utm_source,
        utm_medium: currentTouch.utm_medium,
        utm_campaign: currentTouch.utm_campaign,
        utm_content: currentTouch.utm_content,
        utm_term: currentTouch.utm_term,
        gclid: currentTouch.gclid,
        fbclid: currentTouch.fbclid,
        ctwa_clid: currentTouch.ctwa_clid,
        first_touch: firstTouch,
        last_touch: lastTouch,
        consent: true
      })
    })
    .then(function (r) {
      if (!r.ok) throw new Error('lead save failed (' + r.status + ')');
      return r.json();
    })
    .then(function () {
      leadDone = true;
      trackEvent('lead_submitted', { email: email });
      var lf = g('eer-lf');
      if (lf) {
        lf.innerHTML = '<div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;' +
          'padding:10px 13px;font-size:12.5px;color:#15803d;margin:3px 0">' +
          '✓ Thank you ' + (name ? x(name) : '') + '! We will be in touch soon.</div>';
        setTimeout(function () { if (lf) lf.style.display = 'none'; }, 4000);
      }
    })
    .catch(function () {
      btn.textContent = 'Retry →';
      btn.disabled = false;
      var lf = g('eer-lf');
      if (lf) {
        var errDiv = g('eer-lead-err');
        if (!errDiv) {
          errDiv = document.createElement('div');
          errDiv.id = 'eer-lead-err';
          errDiv.style.cssText = 'font-size:11.5px;color:#b91c1c;margin-top:6px;line-height:1.4;text-align:center;';
          lf.appendChild(errDiv);
        }
        errDiv.innerHTML = 'Submission failed. Please retry or email <a href="mailto:shubhamshri.1011@gmail.com" style="color:#b91c1c;font-weight:600;text-decoration:underline;">shubhamshri.1011@gmail.com</a>';
      }
    });
  }

  /* ── 13. UTILITIES ──────────────────────────────────────── */
  function g(id) { return document.getElementById(id); }
  function x(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ── 14. INITIALIZE ─────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
