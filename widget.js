/**
 * EmbedEase Widget v3.1 — Stable Production Build
 * Place before </body>:
 * <script src="https://chatembedvercel.vercel.app/widget.js"
 *   data-bot-id="YOUR_BOT_ID"
 *   data-color="#4F8EF7"
 *   data-name="Aria"
 *   data-welcome="Hi! How can I help you today?">
 * </script>
 */
(function () {
  'use strict';

  /* ── CONFIG ─────────────────────────────────────────────── */
  var sc = (function () {
    if (document.currentScript &&
        document.currentScript.getAttribute('data-bot-id'))
      return document.currentScript;
    var tags = document.getElementsByTagName('script');
    for (var i = tags.length - 1; i >= 0; i--)
      if (tags[i].getAttribute('data-bot-id')) return tags[i];
    return null;
  })();

  if (!sc) return;

  var BOT_ID  = sc.getAttribute('data-bot-id')   || '';
  var COLOR   = sc.getAttribute('data-color')    || '#4F8EF7';
  var NAME    = sc.getAttribute('data-name')     || 'AI Assistant';
  var WELCOME = sc.getAttribute('data-welcome')  || 'Hi! \uD83D\uDC4B How can I help you today?';
  var POS     = sc.getAttribute('data-position') || 'right';

  var API  = 'https://rlzscyjegyorjpagguhc.supabase.co/functions/v1/chat';
  var LAPI = 'https://rlzscyjegyorjpagguhc.supabase.co/functions/v1/lead';

  if (!BOT_ID) return;
  if (window.__eeInit) return;
  window.__eeInit = true;

  /* ── STATE ──────────────────────────────────────────────── */
  var open      = false;
  var busy      = false;
  var msgCount  = 0;
  var leadDone  = false;
  var leadShown = false;
  var hist      = [];
  var mobile    = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  var sid       = 'ee_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
  var isLeft    = POS === 'left';

  /* ── CSS ────────────────────────────────────────────────── */
  var S = [
    /* scope reset */
    '#eer,#eer *{box-sizing:border-box;margin:0;padding:0;',
    'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;',
    '-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}',

    /* root */
    '#eer{position:fixed;z-index:2147483647;',
    isLeft ? 'left:20px;' : 'right:20px;',
    'bottom:20px}',

    /* bubble */
    '#eer-btn{width:56px;height:56px;border-radius:50%;',
    'background:', COLOR, ';border:none;cursor:pointer;',
    'display:flex;align-items:center;justify-content:center;',
    'box-shadow:0 4px 16px rgba(0,0,0,.3);',
    'transition:transform .2s,box-shadow .2s;',
    '-webkit-tap-highlight-color:transparent;outline:none}',
    '#eer-btn:hover{transform:scale(1.07);box-shadow:0 6px 22px rgba(0,0,0,.38)}',
    '#eer-btn:active{transform:scale(.94)}',

    /* unread badge */
    '#eer-badge{position:absolute;top:-3px;right:-3px;',
    'background:#ef4444;color:#fff;border-radius:50%;',
    'width:19px;height:19px;font-size:10px;font-weight:700;',
    'display:none;align-items:center;justify-content:center;',
    'border:2px solid #fff;pointer-events:none}',

    /* window */
    '#eer-win{position:absolute;',
    isLeft ? 'left:0;' : 'right:0;',
    'bottom:68px;width:350px;',
    'background:#ffffff;border-radius:18px;',
    'box-shadow:0 12px 48px rgba(0,0,0,.18),0 0 0 1px rgba(0,0,0,.06);',
    'display:flex;flex-direction:column;',
    'overflow:hidden;max-height:530px;',
    'transform-origin:bottom ', isLeft ? 'left' : 'right', ';',
    'transform:scale(.88) translateY(10px);',
    'opacity:0;pointer-events:none;',
    'transition:transform .22s cubic-bezier(.34,1.56,.64,1),opacity .18s ease;',
    'will-change:transform,opacity}',
    '#eer-win.on{transform:scale(1) translateY(0);opacity:1;pointer-events:auto}',

    /* header */
    '#eer-hd{background:', COLOR, ';padding:13px 15px;',
    'display:flex;align-items:center;justify-content:space-between;flex-shrink:0}',
    '#eer-hd-l{display:flex;align-items:center;gap:9px}',
    '#eer-av{width:36px;height:36px;border-radius:50%;',
    'background:rgba(255,255,255,.25);',
    'display:flex;align-items:center;justify-content:center;',
    'font-size:16px;flex-shrink:0}',
    '#eer-nm{font-size:13.5px;font-weight:700;color:#fff;line-height:1.2}',
    '#eer-st{font-size:11px;color:rgba(255,255,255,.85);',
    'display:flex;align-items:center;gap:3px;margin-top:2px}',
    '#eer-dot{width:6px;height:6px;border-radius:50%;background:#4ade80;flex-shrink:0}',
    '#eer-cls{background:rgba(255,255,255,.18);border:none;border-radius:50%;',
    'width:27px;height:27px;cursor:pointer;color:#fff;',
    'display:flex;align-items:center;justify-content:center;',
    'font-size:17px;line-height:1;flex-shrink:0;',
    'transition:background .15s;-webkit-tap-highlight-color:transparent}',
    '#eer-cls:hover{background:rgba(255,255,255,.32)}',

    /* BODY — scrollable area that holds welcome + questions + messages */
    '#eer-body{flex:1;overflow-y:auto;overflow-x:hidden;',
    'display:flex;flex-direction:column;min-height:0;',
    '-webkit-overflow-scrolling:touch;background:#f8f9fb}',
    '#eer-body::-webkit-scrollbar{width:3px}',
    '#eer-body::-webkit-scrollbar-thumb{background:#d1d5db;border-radius:2px}',

    /* welcome block — inside body */
    '#eer-wel{padding:20px 16px 12px;text-align:center;background:#fff;flex-shrink:0}',
    '#eer-wel-t{font-size:19px;font-weight:700;color:#111;margin-bottom:3px}',
    '#eer-wel-s{font-size:12.5px;color:#6b7280}',

    /* suggested questions */
    '#eer-qs{padding:6px 12px 8px;background:#fff;flex-shrink:0}',
    '.eer-q{display:flex;align-items:center;gap:8px;',
    'padding:9px 11px;border:1.5px solid #e5e7eb;border-radius:10px;',
    'margin-bottom:6px;cursor:pointer;background:#fff;width:100%;text-align:left;',
    'transition:border-color .15s,background .15s;',
    '-webkit-tap-highlight-color:transparent;outline:none}',
    '.eer-q:hover,.eer-q:focus{border-color:', COLOR, ';background:#f0f7ff}',
    '.eer-q:active{background:#e8f0fe}',
    '.eer-q-ic{color:', COLOR, ';font-size:12px;font-weight:700;flex-shrink:0;',
    'width:18px;height:18px;border-radius:50%;',
    'background:rgba(79,142,247,.1);',
    'display:flex;align-items:center;justify-content:center}',
    '.eer-q-t{font-size:12.5px;color:#374151;font-weight:500;text-align:left}',

    /* messages */
    '#eer-msgs{display:flex;flex-direction:column;gap:7px;padding:10px 12px;flex:1}',

    /* message bubbles */
    '@keyframes eefi{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}',
    '.eer-m{max-width:83%;padding:9px 13px;border-radius:16px;',
    'font-size:13.5px;line-height:1.55;animation:eefi .18s ease both;',
    'word-break:break-word;hyphens:auto}',
    '.eer-b{background:#fff;color:#1f2937;align-self:flex-start;',
    'border-bottom-left-radius:3px;box-shadow:0 1px 2px rgba(0,0,0,.09)}',
    '.eer-u{background:', COLOR, ';color:#fff;',
    'align-self:flex-end;border-bottom-right-radius:3px}',
    '.eer-e{background:#fef2f2;color:#dc2626;align-self:flex-start;',
    'border:1px solid #fca5a5;font-size:12px;border-radius:10px}',

    /* typing dots */
    '@keyframes eeb{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}',
    '#eer-ty{display:flex;gap:4px;padding:9px 13px;background:#fff;',
    'border-radius:16px;border-bottom-left-radius:3px;',
    'align-self:flex-start;box-shadow:0 1px 2px rgba(0,0,0,.08)}',
    '#eer-ty span{width:7px;height:7px;border-radius:50%;background:#d1d5db;animation:eeb .9s infinite}',
    '#eer-ty span:nth-child(2){animation-delay:.15s}',
    '#eer-ty span:nth-child(3){animation-delay:.3s}',

    /* lead form */
    '#eer-lf{background:#f8f9fb;padding:8px 12px 10px;',
    'border-top:1px solid #f0f0f0;flex-shrink:0;display:none}',
    '#eer-lc{background:#fff;border-radius:12px;padding:11px 13px;',
    'box-shadow:0 1px 3px rgba(0,0,0,.08);border:1px solid #e5e7eb}',
    '#eer-lt{font-size:11.5px;font-weight:600;color:#374151;margin-bottom:7px}',
    '.eer-li{width:100%;padding:7px 9px;border:1.5px solid #e5e7eb;',
    'border-radius:7px;font-size:12px;outline:none;margin-bottom:5px;',
    'color:#1f2937;font-family:inherit;-webkit-appearance:none}',
    '.eer-li:focus{border-color:', COLOR, '}',
    '#eer-lb{width:100%;padding:8px;border:none;border-radius:7px;',
    'background:', COLOR, ';color:#fff;font-size:12px;font-weight:600;',
    'cursor:pointer;font-family:inherit;-webkit-tap-highlight-color:transparent}',

    /* INPUT — ALWAYS VISIBLE at bottom */
    '#eer-ia{padding:10px 12px;background:#fff;',
    'border-top:1px solid #efefef;',
    'display:flex;gap:8px;align-items:flex-end;flex-shrink:0}',
    '#eer-inp{flex:1;border:1.5px solid #e5e7eb;border-radius:12px;',
    'padding:9px 12px;font-size:13px;outline:none;resize:none;',
    'max-height:80px;min-height:38px;color:#1f2937;',
    'background:#f9fafb;font-family:inherit;',
    '-webkit-appearance:none;line-height:1.4;',
    'transition:border-color .15s,background .15s}',
    '#eer-inp:focus{border-color:', COLOR, ';background:#fff;outline:none}',
    '#eer-inp::placeholder{color:#9ca3af}',
    '#eer-sb{width:36px;height:36px;min-width:36px;border-radius:10px;',
    'background:', COLOR, ';border:none;cursor:pointer;',
    'display:flex;align-items:center;justify-content:center;flex-shrink:0;',
    'transition:opacity .15s;-webkit-tap-highlight-color:transparent}',
    '#eer-sb:disabled{opacity:.38;cursor:default}',
    '#eer-sb:not(:disabled):active{opacity:.7}',

    /* footer */
    '#eer-ft{text-align:center;padding:5px 0 6px;background:#fff;',
    'font-size:10px;color:#d1d5db;flex-shrink:0}',
    '#eer-ft a{color:#d1d5db;text-decoration:none}',

    /* mobile */
    '@media(max-width:480px){',
    '#eer-win{width:calc(100vw - 16px);',
    isLeft ? 'left:-2px;' : 'right:-2px;',
    'max-height:calc(100vh - 90px);bottom:70px}}',

    /* iOS safe area */
    '@supports(-webkit-touch-callout:none){',
    '#eer{bottom:calc(20px + env(safe-area-inset-bottom,0px))}}',
  ].join('');

  /* ── INJECT ─────────────────────────────────────────────── */
  function boot() {
    if (!document.body) { setTimeout(boot, 15); return; }
    if (document.getElementById('eer')) return;

    /* inject CSS */
    var st = document.createElement('style');
    st.textContent = S;
    (document.head || document.documentElement).appendChild(st);

    /* build DOM */
    var root = document.createElement('div');
    root.id = 'eer';

    root.innerHTML =
      '<div id="eer-win">' +
        /* header */
        '<div id="eer-hd">' +
          '<div id="eer-hd-l">' +
            '<div id="eer-av">\uD83D\uDCAC</div>' +
            '<div>' +
              '<div id="eer-nm">' + x(NAME) + '</div>' +
              '<div id="eer-st"><span id="eer-dot"></span>&nbsp;Online</div>' +
            '</div>' +
          '</div>' +
          '<button id="eer-cls" aria-label="Close">\u00d7</button>' +
        '</div>' +

        /* scrollable body */
        '<div id="eer-body">' +
          /* welcome */
          '<div id="eer-wel">' +
            '<div id="eer-wel-t">' + x(WELCOME) + '</div>' +
            '<div id="eer-wel-s">Ask me anything below \u2193</div>' +
          '</div>' +
          /* suggested questions placeholder */
          '<div id="eer-qs"></div>' +
          /* messages */
          '<div id="eer-msgs"></div>' +
        '</div>' +

        /* lead form */
        '<div id="eer-lf">' +
          '<div id="eer-lc">' +
            '<div id="eer-lt">Before we continue \u2014 drop your details:</div>' +
            '<input class="eer-li" id="eer-ln" type="text" placeholder="Your name" autocomplete="name">' +
            '<input class="eer-li" id="eer-le" type="email" placeholder="your@email.com" autocomplete="email">' +
            '<button id="eer-lb">Send \u2192</button>' +
          '</div>' +
        '</div>' +

        /* INPUT — always visible */
        '<div id="eer-ia">' +
          '<textarea id="eer-inp" rows="1" placeholder="Type a message..." autocomplete="off"></textarea>' +
          '<button id="eer-sb" aria-label="Send" disabled>' +
            svgSend() +
          '</button>' +
        '</div>' +

        /* footer */
        '<div id="eer-ft">Powered by <a href="https://chatembedvercel.vercel.app" target="_blank" rel="noopener">EmbedEase</a></div>' +
      '</div>' +

      /* bubble */
      '<button id="eer-btn" aria-label="Open chat">' +
        svgChat() +
        '<svg id="eer-xi" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:none"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
        '<div id="eer-badge"></div>' +
      '</button>';

    document.body.appendChild(root);

    /* bind events */
    g('eer-btn').addEventListener('click', toggle);
    g('eer-cls').addEventListener('click', closeW);
    g('eer-sb').addEventListener('click', send);
    g('eer-lb').addEventListener('click', submitLead);

    var inp = g('eer-inp');
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
    });
    inp.addEventListener('input', function () {
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 80) + 'px';
      g('eer-sb').disabled = !this.value.trim();
    });

    /* backdrop close */
    document.addEventListener('click', function (e) {
      if (open && !g('eer').contains(e.target)) closeW();
    });

    /* load suggested questions */
    loadQs();

    /* unread dot after 3s */
    setTimeout(function () {
      if (!open) { var b = g('eer-badge'); b.style.display = 'flex'; b.textContent = '1'; }
    }, 3000);
  }

  /* ── SUGGESTED QUESTIONS ────────────────────────────────── */
  function loadQs() {
    var defaults = ['What services do you offer?', 'How can I get started?', 'What are your pricing?'];

    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bot_id: BOT_ID, get_questions: true })
    })
    .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
    .then(function (d) { renderQs(Array.isArray(d.questions) && d.questions.length ? d.questions : defaults); })
    .catch(function () { renderQs(defaults); });
  }

  function renderQs(qs) {
    var c = g('eer-qs');
    if (!c) return;
    c.innerHTML = qs.slice(0, 3).map(function (q) {
      return '<button class="eer-q" onclick="window.__eeQ(' + JSON.stringify(q) + ')" type="button">' +
        '<span class="eer-q-ic">\u2197</span>' +
        '<span class="eer-q-t">' + x(q) + '</span>' +
        '</button>';
    }).join('');
  }

  window.__eeQ = function (q) {
    hideWelcome();
    var inp = g('eer-inp');
    if (inp) inp.value = q;
    send();
  };

  function hideWelcome() {
    var w = g('eer-wel'); if (w) w.style.display = 'none';
    var q = g('eer-qs');  if (q) q.style.display = 'none';
  }

  /* ── OPEN / CLOSE ───────────────────────────────────────── */
  function toggle() { open ? closeW() : openW(); }

  function openW() {
    open = true;
    g('eer-win').classList.add('on');
    g('eer-btn').querySelector('svg').style.display = 'none';
    g('eer-xi').style.display = 'block';
    var b = g('eer-badge'); if (b) b.style.display = 'none';
    scrollB();
    /* focus input on desktop only */
    if (!mobile) { var inp = g('eer-inp'); if (inp) inp.focus(); }
  }

  function closeW() {
    open = false;
    g('eer-win').classList.remove('on');
    g('eer-btn').querySelector('svg').style.display = 'block';
    g('eer-xi').style.display = 'none';
  }

  /* ── MESSAGES ───────────────────────────────────────────── */
  function addMsg(text, cls) {
    var c = g('eer-msgs'); if (!c) return;
    var d = document.createElement('div');
    d.className = 'eer-m ' + cls;
    d.textContent = text;
    c.appendChild(d);
    scrollB();
  }

  function showTyping() {
    var c = g('eer-msgs'); if (!c || g('eer-ty')) return;
    var t = document.createElement('div');
    t.id = 'eer-ty'; t.innerHTML = '<span></span><span></span><span></span>';
    c.appendChild(t); scrollB();
  }

  function hideTyping() { var t = g('eer-ty'); if (t) t.parentNode.removeChild(t); }
  function scrollB() { var b = g('eer-body'); if (b) b.scrollTop = b.scrollHeight; }

  /* ── SEND ───────────────────────────────────────────────── */
  function send() {
    if (busy) return;
    var inp = g('eer-inp');
    if (!inp) return;
    var txt = inp.value.trim();
    if (!txt) return;

    /* hide welcome on first message */
    hideWelcome();

    addMsg(txt, 'eer-u');
    hist.push({ role: 'user', content: txt });
    inp.value = ''; inp.style.height = 'auto';
    g('eer-sb').disabled = true;
    msgCount++; busy = true; inp.disabled = true;
    showTyping();

    /* lead form after 2 messages */
    if (msgCount === 2 && !leadShown && !leadDone) {
      setTimeout(function () {
        var lf = g('eer-lf');
        if (lf && !leadDone) { lf.style.display = 'block'; leadShown = true; }
      }, 800);
    }

    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bot_id: BOT_ID,
        message: txt,
        conversation_history: hist.slice(-8),
        session_id: sid
      })
    })
    .then(function (r) {
      return r.json().then(function (d) { return { ok: r.ok, s: r.status, d: d }; });
    })
    .then(function (res) {
      hideTyping();
      if (res.ok) {
        var rep = res.d.response || 'I could not generate a response. Please try again.';
        addMsg(rep, 'eer-b');
        hist.push({ role: 'assistant', content: rep });
      } else {
        var em = res.s === 429 ? 'Monthly chat limit reached. Please contact the website owner.' :
                 res.s === 404 ? 'This chatbot is not active yet.' :
                 (res.d && res.d.error) ? res.d.error : 'Something went wrong. Please try again.';
        addMsg(em, 'eer-e');
      }
    })
    .catch(function () {
      hideTyping();
      addMsg('Connection error. Please check your internet and try again.', 'eer-e');
    })
    .finally(function () {
      busy = false;
      inp.disabled = false;
      g('eer-sb').disabled = !inp.value.trim();
      if (!mobile) inp.focus();
    });
  }

  /* ── LEAD CAPTURE ───────────────────────────────────────── */
  function submitLead() {
    var nm  = g('eer-ln'); var em  = g('eer-le'); var btn = g('eer-lb');
    if (!nm || !em || !btn) return;
    var name = nm.value.trim(); var email = em.value.trim();
    if (!name) { nm.focus(); return; }
    if (!email || email.indexOf('@') < 0) { em.focus(); return; }
    btn.textContent = 'Saving\u2026'; btn.disabled = true;
    fetch(LAPI, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bot_id: BOT_ID, name: name, email: email,
        session_id: sid, source_page: window.location.href })
    }).catch(function () {});
    leadDone = true;
    var lf = g('eer-lf');
    if (lf) {
      lf.innerHTML = '<div style="background:#f0fdf4;border:1px solid #86efac;border-radius:9px;' +
        'padding:9px 13px;font-size:12.5px;color:#15803d;margin:3px 0">' +
        '\u2713 Thanks ' + x(name) + '! We\'ll be in touch soon.</div>';
      setTimeout(function () { if (lf) lf.style.display = 'none'; }, 3500);
    }
  }

  /* ── UTILS ──────────────────────────────────────────────── */
  function g(id) { return document.getElementById(id); }
  function x(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function svgChat() {
    return '<svg id="eer-ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  }
  function svgSend() {
    return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>';
  }

  /* ── BOOT ───────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

}());
