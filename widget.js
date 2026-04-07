/**
 * EmbedEase Widget v2.1 — Production Stable
 *
 * Usage (paste before </body>):
 * <script src="https://chatembedvercel.vercel.app/widget.js"
 *   data-bot-id="YOUR_BOT_ID"
 *   data-color="#4F8EF7"
 *   data-name="Aria"
 *   data-welcome="Hi! How can I help?">
 * </script>
 */
(function () {
  'use strict';

  // ── 1. SAFE SCRIPT TAG DETECTION ─────────────────────────────────────────
  // document.currentScript is null in async/deferred scripts and some mobile
  // browsers. This fallback finds our script by looking for data-bot-id.
  var s = (function () {
    if (document.currentScript && document.currentScript.getAttribute('data-bot-id')) {
      return document.currentScript;
    }
    var all = document.getElementsByTagName('script');
    for (var i = all.length - 1; i >= 0; i--) {
      if (all[i].getAttribute('data-bot-id')) return all[i];
    }
    return null;
  })();

  if (!s) { return; } // no script tag found — bail silently

  // ── 2. CONFIG ─────────────────────────────────────────────────────────────
  var BOT_ID  = s.getAttribute('data-bot-id')  || '';
  var COLOR   = s.getAttribute('data-color')   || '#4F8EF7';
  var NAME    = s.getAttribute('data-name')    || 'AI Assistant';
  var WELCOME = s.getAttribute('data-welcome') || 'Hi! \uD83D\uDC4B How can I help you today?';
  var POS     = s.getAttribute('data-position')|| 'right';

  var API_URL  = 'https://rlzscyjegyorjpagguhc.supabase.co/functions/v1/chat';
  var LEAD_URL = 'https://rlzscyjegyorjpagguhc.supabase.co/functions/v1/lead';

  if (!BOT_ID) {
    // Silent — no error spam on production sites
    return;
  }

  // ── 3. PREVENT DOUBLE-INIT ────────────────────────────────────────────────
  if (window.__eeLoaded) { return; }
  window.__eeLoaded = true;

  // ── 4. STATE ──────────────────────────────────────────────────────────────
  var isOpen    = false;
  var isTyping  = false;
  var msgCount  = 0;
  var leadDone  = false;
  var leadShown = false;
  var history   = [];
  var isMobile  = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  var sid = 'ee_' + Date.now() + '_' + Math.random().toString(36).substr(2, 8);

  // ── 5. CSS ────────────────────────────────────────────────────────────────
  // Using individual IDs instead of '#ee *' which is invalid in some browsers.
  // Each rule targets elements directly to avoid cascade bugs.
  var SIDE = POS === 'left' ? 'left:20px' : 'right:20px';
  var WIN_SIDE = POS === 'left' ? 'left:0' : 'right:0';
  var TORIGIN = POS === 'left' ? 'bottom left' : 'bottom right';

  var css = [
    // Reset only our elements
    '#ee-root,#ee-root div,#ee-root button,#ee-root input,#ee-root textarea,#ee-root a,#ee-root span,#ee-root p{box-sizing:border-box;margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;line-height:normal}',

    // Wrapper — fixed bottom corner
    '#ee-root{position:fixed;' + SIDE + ';bottom:20px;z-index:2147483647;-webkit-font-smoothing:antialiased}',

    // Chat bubble button
    '#ee-btn{width:56px;height:56px;border-radius:50%;background:' + COLOR + ';border:none;cursor:pointer;',
      'display:flex;align-items:center;justify-content:center;',
      'box-shadow:0 4px 20px rgba(0,0,0,.3);',
      'transition:transform .2s ease,box-shadow .2s ease;',
      '-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
    '#ee-btn:hover{transform:scale(1.08);box-shadow:0 6px 28px rgba(0,0,0,.4)}',
    '#ee-btn:active{transform:scale(.96)}',

    // Unread badge
    '#ee-badge{position:absolute;top:-3px;right:-3px;background:#ef4444;color:#fff;',
      'border-radius:50%;width:18px;height:18px;font-size:10px;font-weight:700;',
      'display:none;align-items:center;justify-content:center;border:2px solid #fff;',
      'pointer-events:none}',

    // Chat window
    '#ee-win{position:absolute;' + WIN_SIDE + ';bottom:68px;',
      'width:340px;',
      'background:#fff;border-radius:16px;',
      'box-shadow:0 8px 40px rgba(0,0,0,.2),0 0 0 1px rgba(0,0,0,.06);',
      'display:flex;flex-direction:column;overflow:hidden;',
      'max-height:480px;',   // safe height for most phones
      'transform-origin:' + TORIGIN + ';',
      'transform:scale(.88) translateY(6px);opacity:0;pointer-events:none;',
      'transition:transform .22s cubic-bezier(.34,1.56,.64,1),opacity .18s ease;',
      'will-change:transform,opacity}',
    '#ee-win.ee-on{transform:scale(1) translateY(0);opacity:1;pointer-events:auto}',

    // Header
    '#ee-hd{background:' + COLOR + ';padding:12px 14px;display:flex;align-items:center;gap:10px;flex-shrink:0}',
    '#ee-av{width:34px;height:34px;border-radius:9px;background:rgba(255,255,255,.25);',
      'display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0}',
    '#ee-info{flex:1;min-width:0}',
    '#ee-nm{font-size:13.5px;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#ee-st{font-size:11px;color:rgba(255,255,255,.8);display:flex;align-items:center;gap:4px;margin-top:1px}',
    '#ee-dot{width:6px;height:6px;border-radius:50%;background:#4ade80;flex-shrink:0}',
    '#ee-cls{margin-left:auto;background:rgba(255,255,255,.18);border:none;border-radius:50%;',
      'width:26px;height:26px;cursor:pointer;color:#fff;font-size:17px;line-height:1;',
      'display:flex;align-items:center;justify-content:center;flex-shrink:0;',
      'transition:background .15s;-webkit-tap-highlight-color:transparent}',
    '#ee-cls:hover{background:rgba(255,255,255,.32)}',

    // Messages area
    '#ee-msgs{flex:1;overflow-y:auto;overflow-x:hidden;padding:12px;background:#f7f8fa;',
      'display:flex;flex-direction:column;gap:8px;min-height:0;',
      '-webkit-overflow-scrolling:touch}',
    '#ee-msgs::-webkit-scrollbar{width:2px}',
    '#ee-msgs::-webkit-scrollbar-thumb{background:#d0d0d0;border-radius:2px}',

    // Message bubbles
    '@keyframes ee-fi{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}',
    '.ee-m{max-width:82%;padding:8px 12px;border-radius:14px;font-size:13px;',
      'line-height:1.55;animation:ee-fi .18s ease both;word-break:break-word;hyphens:auto}',
    '.ee-b{background:#fff;color:#1c1c2e;align-self:flex-start;border-bottom-left-radius:3px;',
      'box-shadow:0 1px 2px rgba(0,0,0,.09)}',
    '.ee-u{background:' + COLOR + ';color:#fff;align-self:flex-end;border-bottom-right-radius:3px}',
    '.ee-e{background:#fff0f0;color:#b91c1c;align-self:flex-start;border:1px solid #fecaca;font-size:12px}',

    // Typing indicator
    '@keyframes ee-b{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}',
    '#ee-ty{display:flex;gap:4px;padding:9px 12px;background:#fff;border-radius:14px;',
      'border-bottom-left-radius:3px;align-self:flex-start;box-shadow:0 1px 2px rgba(0,0,0,.09)}',
    '#ee-ty span{width:6px;height:6px;border-radius:50%;background:#c0c0c0;animation:ee-b .9s infinite}',
    '#ee-ty span:nth-child(2){animation-delay:.15s}',
    '#ee-ty span:nth-child(3){animation-delay:.3s}',

    // Lead form
    '#ee-lf{background:#f7f8fa;padding:8px 12px 10px;border-top:1px solid rgba(0,0,0,.06);display:none}',
    '#ee-lc{background:#fff;border-radius:11px;padding:11px 13px;box-shadow:0 1px 3px rgba(0,0,0,.08)}',
    '#ee-lt{font-size:11.5px;font-weight:600;color:#374151;margin-bottom:7px}',
    '.ee-li{width:100%;padding:7px 9px;border:1px solid #e2e8f0;border-radius:7px;',
      'font-size:12px;outline:none;margin-bottom:5px;color:#1f2937;font-family:inherit;',
      '-webkit-appearance:none;appearance:none}',
    '.ee-li:focus{border-color:' + COLOR + ';outline:none}',
    '#ee-lb{width:100%;padding:7px;border:none;border-radius:7px;background:' + COLOR + ';',
      'color:#fff;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;',
      '-webkit-tap-highlight-color:transparent}',

    // Input area
    '#ee-ia{padding:9px;background:#fff;border-top:1px solid rgba(0,0,0,.07);',
      'display:flex;gap:7px;align-items:flex-end;flex-shrink:0}',
    '#ee-inp{flex:1;border:1px solid #e2e8f0;border-radius:9px;padding:8px 11px;',
      'font-size:13px;outline:none;resize:none;',
      'max-height:80px;color:#1c1c2e;background:#f9fafb;font-family:inherit;',
      '-webkit-appearance:none;appearance:none;',
      'transition:border-color .15s}',
    '#ee-inp:focus{border-color:' + COLOR + ';background:#fff;outline:none}',
    '#ee-inp::placeholder{color:#b0b8c4}',
    '#ee-sb{width:34px;height:34px;border-radius:9px;background:' + COLOR + ';border:none;',
      'cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;',
      'transition:opacity .15s;-webkit-tap-highlight-color:transparent}',
    '#ee-sb:active{opacity:.75}',
    '#ee-sb:disabled{opacity:.35;cursor:default}',

    // Footer
    '#ee-ft{text-align:center;padding:4px 0 6px;background:#fff;font-size:10px;color:#c0c8d8}',
    '#ee-ft a{color:#c0c8d8;text-decoration:none}',

    // Mobile overrides — full-width, taller window, no keyboard push issues
    '@media (max-width:480px){',
      '#ee-win{',
        'width:calc(100vw - 16px);',
        (POS === 'left' ? 'left:-4px;' : 'right:-4px;'),
        'max-height:calc(100vh - 90px);',   // fill screen on small phones
        'bottom:70px',
      '}',
    '}',

    // Safari iOS fix — ensures widget isn't clipped
    '@supports (-webkit-touch-callout:none){',
      '#ee-root{bottom:calc(20px + env(safe-area-inset-bottom,0px))}',
    '}',
  ].join('');

  // ── 6. INJECT — wait for body, works before/after </body> ────────────────
  function inject() {
    // Guard: body must exist
    if (!document.body) {
      setTimeout(inject, 10);
      return;
    }
    // Guard: already injected
    if (document.getElementById('ee-root')) { return; }

    // Inject CSS
    var st = document.createElement('style');
    st.id = 'ee-style';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);

    // Build HTML
    var root = document.createElement('div');
    root.id = 'ee-root';
    root.innerHTML =
      '<div id="ee-win">' +
        '<div id="ee-hd">' +
          '<div id="ee-av">\uD83D\uDCAC</div>' +
          '<div id="ee-info">' +
            '<div id="ee-nm">' + esc(NAME) + '</div>' +
            '<div id="ee-st"><span id="ee-dot"></span> Online &mdash; ready to help</div>' +
          '</div>' +
          '<button id="ee-cls" aria-label="Close chat">&times;</button>' +
        '</div>' +
        '<div id="ee-msgs" role="log" aria-live="polite"></div>' +
        '<div id="ee-lf">' +
          '<div id="ee-lc">' +
            '<div id="ee-lt">One quick thing &mdash; share your details:</div>' +
            '<input class="ee-li" id="ee-ln" type="text" placeholder="Your name" autocomplete="name">' +
            '<input class="ee-li" id="ee-le" type="email" placeholder="your@email.com" autocomplete="email">' +
            '<button id="ee-lb">Send \u2192</button>' +
          '</div>' +
        '</div>' +
        '<div id="ee-ia">' +
          '<textarea id="ee-inp" rows="1" placeholder="Type a message..." autocomplete="off" autocorrect="off" autocapitalize="sentences"></textarea>' +
          '<button id="ee-sb" aria-label="Send message" disabled>' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
              '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>' +
            '</svg>' +
          '</button>' +
        '</div>' +
        '<div id="ee-ft">Powered by <a href="https://chatembedvercel.vercel.app" target="_blank" rel="noopener">EmbedEase</a></div>' +
      '</div>' +
      '<button id="ee-btn" aria-label="Open chat">' +
        '<svg id="ee-ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' +
        '</svg>' +
        '<svg id="ee-xi" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:none">' +
          '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>' +
        '</svg>' +
        '<div id="ee-badge" aria-hidden="true"></div>' +
      '</button>';

    document.body.appendChild(root);
    bindEvents();
    // Show welcome message
    addMsg(WELCOME, 'ee-b');
    // Unread badge after 3 s (only if user hasn't opened yet)
    setTimeout(function () {
      if (!isOpen) {
        var b = document.getElementById('ee-badge');
        if (b) { b.style.display = 'flex'; b.textContent = '1'; }
      }
    }, 3000);
  }

  // ── 7. EVENTS ─────────────────────────────────────────────────────────────
  function bindEvents() {
    var win   = g('ee-win');
    var btn   = g('ee-btn');
    var cls   = g('ee-cls');
    var inp   = g('ee-inp');
    var sb    = g('ee-sb');
    var lb    = g('ee-lb');

    // Toggle
    btn.addEventListener('click', toggle);
    cls.addEventListener('click', closeWin);

    // Send on click
    sb.addEventListener('click', send);

    // Send on Enter (Shift+Enter = newline)
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
    });

    // Auto-resize textarea + enable/disable send button
    inp.addEventListener('input', function () {
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 80) + 'px';
      g('ee-sb').disabled = !this.value.trim();
    });

    // Lead form submit
    lb.addEventListener('click', submitLead);

    // Close on backdrop tap (mobile UX)
    document.addEventListener('click', function (e) {
      if (isOpen && !g('ee-root').contains(e.target)) { closeWin(); }
    });
  }

  // ── 8. OPEN / CLOSE ───────────────────────────────────────────────────────
  function toggle() { isOpen ? closeWin() : openWin(); }

  function openWin() {
    isOpen = true;
    var win = g('ee-win');
    var ic = g('ee-ic');
    var xi = g('ee-xi');
    var badge = g('ee-badge');
    if (!win) return;
    win.classList.add('ee-on');
    if (ic) ic.style.display = 'none';
    if (xi) xi.style.display = 'block';
    if (badge) badge.style.display = 'none';
    scrollMsgs();
    // Only focus on desktop — mobile keyboard pop causes layout jump
    if (!isMobile) { var inp = g('ee-inp'); if (inp) inp.focus(); }
  }

  function closeWin() {
    isOpen = false;
    var win = g('ee-win');
    var ic = g('ee-ic');
    var xi = g('ee-xi');
    if (!win) return;
    win.classList.remove('ee-on');
    if (ic) ic.style.display = 'block';
    if (xi) xi.style.display = 'none';
  }

  // ── 9. MESSAGES ───────────────────────────────────────────────────────────
  function addMsg(text, cls) {
    var msgs = g('ee-msgs');
    if (!msgs) return;
    var d = document.createElement('div');
    d.className = 'ee-m ' + cls;
    d.textContent = text;
    msgs.appendChild(d);
    scrollMsgs();
    return d;
  }

  function showTyping() {
    var msgs = g('ee-msgs');
    if (!msgs || g('ee-ty')) return;
    var t = document.createElement('div');
    t.id = 'ee-ty';
    t.innerHTML = '<span></span><span></span><span></span>';
    msgs.appendChild(t);
    scrollMsgs();
  }

  function hideTyping() {
    var t = g('ee-ty');
    if (t) t.parentNode.removeChild(t);
  }

  function scrollMsgs() {
    var m = g('ee-msgs');
    if (m) m.scrollTop = m.scrollHeight;
  }

  // ── 10. SEND MESSAGE ──────────────────────────────────────────────────────
  function send() {
    if (isTyping) return;
    var inp = g('ee-inp');
    var sb  = g('ee-sb');
    if (!inp) return;
    var text = inp.value.trim();
    if (!text) return;

    addMsg(text, 'ee-u');
    history.push({ role: 'user', content: text });
    inp.value = '';
    inp.style.height = 'auto';
    if (sb) { sb.disabled = true; }
    msgCount++;
    isTyping = true;
    inp.disabled = true;
    showTyping();

    // Show lead form after 2 messages
    if (msgCount === 2 && !leadShown && !leadDone) {
      setTimeout(function () {
        var lf = g('ee-lf');
        if (lf && !leadDone) { lf.style.display = 'block'; leadShown = true; }
      }, 800);
    }

    // Call chat API
    var payload = JSON.stringify({
      bot_id: BOT_ID,
      message: text,
      conversation_history: history.slice(-8),
      session_id: sid
    });

    fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload
    })
    .then(function (r) {
      // Parse JSON regardless of status code
      return r.json().then(function (d) { return { ok: r.ok, status: r.status, data: d }; });
    })
    .then(function (res) {
      hideTyping();
      if (res.ok) {
        var reply = (res.data && res.data.response) ? res.data.response : 'I could not generate a response. Please try again.';
        addMsg(reply, 'ee-b');
        history.push({ role: 'assistant', content: reply });
      } else {
        var errMsg =
          res.status === 429 ? 'This chatbot has reached its monthly limit. Please contact the website owner.' :
          res.status === 404 ? 'This chatbot is not configured yet.' :
          (res.data && res.data.error) ? res.data.error :
          'Something went wrong. Please try again in a moment.';
        addMsg(errMsg, 'ee-e');
      }
    })
    .catch(function () {
      hideTyping();
      addMsg('Connection error. Please check your internet connection and try again.', 'ee-e');
    })
    .finally(function () {
      isTyping = false;
      var inp2 = g('ee-inp');
      var sb2  = g('ee-sb');
      if (inp2) { inp2.disabled = false; if (!isMobile) inp2.focus(); }
      if (sb2) { sb2.disabled = !((inp2 && inp2.value.trim())); }
    });
  }

  // ── 11. LEAD CAPTURE ──────────────────────────────────────────────────────
  function submitLead() {
    var nameEl  = g('ee-ln');
    var emailEl = g('ee-le');
    var btn     = g('ee-lb');
    if (!nameEl || !emailEl || !btn) return;

    var name  = nameEl.value.trim();
    var email = emailEl.value.trim();
    if (!name)  { nameEl.focus();  return; }
    if (!email || email.indexOf('@') < 0) { emailEl.focus(); return; }

    btn.textContent = 'Saving\u2026';
    btn.disabled = true;

    fetch(LEAD_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bot_id: BOT_ID,
        name: name,
        email: email,
        session_id: sid,
        source_page: (window.location && window.location.href) || ''
      })
    }).catch(function () {}); // non-critical — fire and forget

    // Immediately show confirmation
    leadDone = true;
    var lf = g('ee-lf');
    if (lf) {
      lf.innerHTML =
        '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:9px;' +
        'padding:9px 13px;font-size:12px;color:#15803d;margin:4px 0">' +
        '\u2713 Thanks ' + esc(name) + '! We\'ll be in touch soon.</div>';
      setTimeout(function () {
        if (lf && lf.parentNode) lf.style.display = 'none';
      }, 3500);
    }
  }

  // ── 12. UTILS ─────────────────────────────────────────────────────────────
  function g(id) { return document.getElementById(id); }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ── 13. BOOT ─────────────────────────────────────────────────────────────
  // Works correctly when script is placed:
  // - In <head>
  // - Before </body>  (most common)
  // - With defer/async attributes
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    // DOM already ready (script placed before </body> with content above it)
    inject();
  }

})();
