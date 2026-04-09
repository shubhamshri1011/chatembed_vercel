/**
 * EmbedEase Widget v3.0 — with Suggested Questions
 * Usage (paste before </body>):
 * <script src="https://chatembedvercel.vercel.app/widget.js"
 *   data-bot-id="YOUR_BOT_ID"
 *   data-color="#4F8EF7"
 *   data-name="Aria"
 *   data-welcome="Hello 👋\nHow can I help you today?">
 * </script>
 */
(function () {
  'use strict';

  // ── 1. FIND SCRIPT TAG ───────────────────────────────────────────────────
  var s = (function () {
    if (document.currentScript && document.currentScript.getAttribute('data-bot-id'))
      return document.currentScript;
    var all = document.getElementsByTagName('script');
    for (var i = all.length - 1; i >= 0; i--)
      if (all[i].getAttribute('data-bot-id')) return all[i];
    return null;
  })();

  if (!s) return;

  // ── 2. CONFIG ────────────────────────────────────────────────────────────
  var BOT_ID  = s.getAttribute('data-bot-id')  || '';
  var COLOR   = s.getAttribute('data-color')   || '#4F8EF7';
  var NAME    = s.getAttribute('data-name')    || 'AI Assistant';
  var WELCOME = s.getAttribute('data-welcome') || 'Hello \uD83D\uDC4B\nHow can I help you today?';
  var POS     = s.getAttribute('data-position')|| 'right';

  var CHAT_API = 'https://rlzscyjegyorjpagguhc.supabase.co/functions/v1/chat';
  var LEAD_API = 'https://rlzscyjegyorjpagguhc.supabase.co/functions/v1/lead';

  if (!BOT_ID) return;
  if (window.__eeLoaded) return;
  window.__eeLoaded = true;

  // ── 3. STATE ─────────────────────────────────────────────────────────────
  var isOpen    = false;
  var isTyping  = false;
  var msgCount  = 0;
  var leadDone  = false;
  var leadShown = false;
  var history   = [];
  var isMobile  = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  var sid = 'ee_' + Date.now() + '_' + Math.random().toString(36).substr(2, 8);

  var LEFT = POS === 'left';

  // ── 4. CSS ───────────────────────────────────────────────────────────────
  var css = [
    // Base reset for our elements only
    '#ee-root,#ee-root *{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}',
    '#ee-root{position:fixed;' + (LEFT?'left:20px':'right:20px') + ';bottom:20px;z-index:2147483647}',

    // Chat bubble
    '#ee-btn{width:54px;height:54px;border-radius:50%;background:'+COLOR+';border:none;cursor:pointer;',
      'display:flex;align-items:center;justify-content:center;',
      'box-shadow:0 4px 18px rgba(0,0,0,.28);transition:transform .2s,box-shadow .2s;',
      '-webkit-tap-highlight-color:transparent;touch-action:manipulation;outline:none}',
    '#ee-btn:hover{transform:scale(1.07);box-shadow:0 6px 24px rgba(0,0,0,.36)}',
    '#ee-btn:active{transform:scale(.95)}',

    // Unread dot
    '#ee-badge{position:absolute;top:-2px;right:-2px;background:#ef4444;color:#fff;',
      'border-radius:50%;width:18px;height:18px;font-size:10px;font-weight:700;',
      'display:none;align-items:center;justify-content:center;border:2px solid #fff;pointer-events:none}',

    // Chat window
    '#ee-win{position:absolute;'+(LEFT?'left:0':'right:0')+';bottom:66px;',
      'width:360px;background:#fff;border-radius:20px;',
      'box-shadow:0 12px 48px rgba(0,0,0,.18),0 0 0 1px rgba(0,0,0,.06);',
      'display:flex;flex-direction:column;overflow:hidden;',
      'max-height:520px;',
      'transform-origin:bottom '+(LEFT?'left':'right')+';',
      'transform:scale(.88) translateY(8px);opacity:0;pointer-events:none;',
      'transition:transform .22s cubic-bezier(.34,1.56,.64,1),opacity .18s ease}',
    '#ee-win.on{transform:scale(1) translateY(0);opacity:1;pointer-events:auto}',

    // Header
    '#ee-hd{padding:14px 16px 12px;display:flex;align-items:center;justify-content:space-between;',
      'border-bottom:1px solid #f0f0f0;flex-shrink:0}',
    '#ee-hd-left{display:flex;align-items:center;gap:10px}',
    '#ee-av{width:38px;height:38px;border-radius:50%;background:'+COLOR+';',
      'display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0}',
    '#ee-nm{font-size:14px;font-weight:700;color:#1a1a1a;line-height:1.2}',
    '#ee-st{font-size:11px;color:#22c55e;display:flex;align-items:center;gap:4px;margin-top:2px}',
    '#ee-dot{width:6px;height:6px;border-radius:50%;background:#22c55e;flex-shrink:0}',
    '#ee-cls{background:none;border:none;cursor:pointer;color:#9ca3af;font-size:20px;line-height:1;',
      'padding:2px;display:flex;align-items:center;justify-content:center;',
      'border-radius:50%;width:28px;height:28px;transition:background .15s;',
      '-webkit-tap-highlight-color:transparent}',
    '#ee-cls:hover{background:#f3f4f6;color:#374151}',

    // Welcome screen (shows before first message)
    '#ee-welcome{padding:20px 16px 8px;text-align:center;flex-shrink:0;background:#fff}',
    '#ee-welcome-title{font-size:20px;font-weight:700;color:#1a1a1a;margin-bottom:4px}',
    '#ee-welcome-sub{font-size:13px;color:#6b7280;margin-bottom:0}',

    // Suggested questions
    '#ee-qs{padding:8px 12px 4px;background:#fff;flex-shrink:0}',
    '.ee-q{display:flex;align-items:center;gap:8px;padding:10px 12px;',
      'border:1px solid #e5e7eb;border-radius:10px;margin-bottom:6px;',
      'cursor:pointer;background:#fff;width:100%;text-align:left;',
      'transition:border-color .15s,background .15s;',
      '-webkit-tap-highlight-color:transparent}',
    '.ee-q:hover{border-color:'+COLOR+';background:#f8faff}',
    '.ee-q:active{background:#eef2ff}',
    '.ee-q-icon{color:'+COLOR+';font-size:13px;flex-shrink:0;font-weight:700}',
    '.ee-q-text{font-size:13px;color:#374151;font-weight:500}',

    // Messages area
    '#ee-msgs{flex:1;overflow-y:auto;overflow-x:hidden;padding:10px 12px;background:#f9fafb;',
      'display:none;flex-direction:column;gap:7px;min-height:0;',
      '-webkit-overflow-scrolling:touch}',
    '#ee-msgs.show{display:flex}',
    '#ee-msgs::-webkit-scrollbar{width:3px}',
    '#ee-msgs::-webkit-scrollbar-thumb{background:#d1d5db;border-radius:2px}',

    // Message bubbles
    '@keyframes eeFI{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}',
    '.ee-m{max-width:82%;padding:9px 13px;border-radius:16px;font-size:13.5px;',
      'line-height:1.55;animation:eeFI .18s ease;word-break:break-word}',
    '.ee-b{background:#fff;color:#1f2937;align-self:flex-start;border-bottom-left-radius:3px;',
      'box-shadow:0 1px 2px rgba(0,0,0,.08)}',
    '.ee-u{background:'+COLOR+';color:#fff;align-self:flex-end;border-bottom-right-radius:3px}',
    '.ee-e{background:#fff0f0;color:#dc2626;align-self:flex-start;border:1px solid #fca5a5;font-size:12px}',

    // Typing indicator
    '@keyframes ee-b{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}',
    '#ee-ty{display:flex;gap:4px;padding:9px 13px;background:#fff;border-radius:16px;',
      'border-bottom-left-radius:3px;align-self:flex-start;box-shadow:0 1px 2px rgba(0,0,0,.08)}',
    '#ee-ty span{width:7px;height:7px;border-radius:50%;background:#d1d5db;animation:ee-b .9s infinite}',
    '#ee-ty span:nth-child(2){animation-delay:.15s}',
    '#ee-ty span:nth-child(3){animation-delay:.3s}',

    // Lead form
    '#ee-lf{background:#f9fafb;padding:8px 12px 10px;border-top:1px solid #f0f0f0;display:none}',
    '#ee-lc{background:#fff;border-radius:12px;padding:12px 14px;',
      'box-shadow:0 1px 3px rgba(0,0,0,.08);border:1px solid #e5e7eb}',
    '#ee-lt{font-size:12px;font-weight:600;color:#374151;margin-bottom:8px}',
    '.ee-li{width:100%;padding:8px 10px;border:1.5px solid #e5e7eb;border-radius:8px;',
      'font-size:12.5px;outline:none;margin-bottom:6px;color:#1f2937;font-family:inherit;',
      '-webkit-appearance:none;transition:border-color .15s}',
    '.ee-li:focus{border-color:'+COLOR+'}',
    '#ee-lb{width:100%;padding:8px;border:none;border-radius:8px;background:'+COLOR+';',
      'color:#fff;font-size:12.5px;font-weight:600;cursor:pointer;font-family:inherit;',
      '-webkit-tap-highlight-color:transparent}',

    // Input area
    '#ee-ia{padding:10px 12px;background:#fff;border-top:1px solid #f0f0f0;',
      'display:none;gap:8px;align-items:flex-end;flex-shrink:0}',
    '#ee-ia.show{display:flex}',
    '#ee-inp{flex:1;border:1.5px solid #e5e7eb;border-radius:12px;padding:9px 12px;',
      'font-size:13px;outline:none;resize:none;max-height:80px;color:#1f2937;',
      'background:#f9fafb;font-family:inherit;-webkit-appearance:none;',
      'transition:border-color .15s,background .15s;line-height:1.4}',
    '#ee-inp:focus{border-color:'+COLOR+';background:#fff;outline:none}',
    '#ee-inp::placeholder{color:#9ca3af}',
    '#ee-sb{width:36px;height:36px;border-radius:10px;background:'+COLOR+';',
      'border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;',
      'flex-shrink:0;transition:opacity .15s;-webkit-tap-highlight-color:transparent}',
    '#ee-sb:disabled{opacity:.38;cursor:default}',
    '#ee-sb:not(:disabled):active{opacity:.75}',

    // Footer
    '#ee-ft{text-align:center;padding:5px;background:#fff;font-size:10px;color:#d1d5db;flex-shrink:0}',
    '#ee-ft a{color:#d1d5db;text-decoration:none}',

    // Mobile
    '@media(max-width:480px){',
      '#ee-win{width:calc(100vw - 16px);'+(LEFT?'left:-2px':'right:-2px')+';',
        'max-height:calc(100vh - 88px);bottom:68px}',
    '}',

    // iOS safe area
    '@supports(-webkit-touch-callout:none){',
      '#ee-root{bottom:calc(20px + env(safe-area-inset-bottom,0px))}',
    '}',
  ].join('');

  // ── 5. INJECT ────────────────────────────────────────────────────────────
  function inject() {
    if (!document.body) { setTimeout(inject, 12); return; }
    if (document.getElementById('ee-root')) return;

    var st = document.createElement('style');
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);

    // Welcome text — supports \n line breaks
    var welcomeParts = WELCOME.split('\\n');
    var welcomeTitle = esc(welcomeParts[0] || 'Hello 👋');
    var welcomeSub   = esc(welcomeParts[1] || 'How can I help you today?');

    var root = document.createElement('div');
    root.id = 'ee-root';
    root.innerHTML =
      // Chat window
      '<div id="ee-win">' +
        // Header
        '<div id="ee-hd">' +
          '<div id="ee-hd-left">' +
            '<div id="ee-av">\uD83D\uDCAC</div>' +
            '<div>' +
              '<div id="ee-nm">' + esc(NAME) + '</div>' +
              '<div id="ee-st"><span id="ee-dot"></span> Online</div>' +
            '</div>' +
          '</div>' +
          '<button id="ee-cls" aria-label="Close">\u2715</button>' +
        '</div>' +

        // Welcome screen
        '<div id="ee-welcome">' +
          '<div id="ee-welcome-title">' + welcomeTitle + '</div>' +
          '<div id="ee-welcome-sub">' + welcomeSub + '</div>' +
        '</div>' +

        // Suggested questions (loaded from API)
        '<div id="ee-qs"></div>' +

        // Messages (hidden until first message)
        '<div id="ee-msgs" role="log" aria-live="polite"></div>' +

        // Lead form
        '<div id="ee-lf">' +
          '<div id="ee-lc">' +
            '<div id="ee-lt">One quick thing \u2014 share your details:</div>' +
            '<input class="ee-li" id="ee-ln" type="text" placeholder="Your name" autocomplete="name">' +
            '<input class="ee-li" id="ee-le" type="email" placeholder="your@email.com" autocomplete="email">' +
            '<button id="ee-lb">Send \u2192</button>' +
          '</div>' +
        '</div>' +

        // Input area (hidden until first message)
        '<div id="ee-ia" role="form">' +
          '<textarea id="ee-inp" rows="1" placeholder="Ask ' + esc(NAME) + ' anything..." autocomplete="off"></textarea>' +
          '<button id="ee-sb" disabled aria-label="Send">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
              '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>' +
            '</svg>' +
          '</button>' +
        '</div>' +

        '<div id="ee-ft">Powered by <a href="https://chatembedvercel.vercel.app" target="_blank" rel="noopener">EmbedEase</a></div>' +
      '</div>' +

      // Bubble button
      '<button id="ee-btn" aria-label="Open chat">' +
        '<svg id="ee-ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' +
        '</svg>' +
        '<svg id="ee-xi" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:none">' +
          '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>' +
        '</svg>' +
        '<div id="ee-badge"></div>' +
      '</button>';

    document.body.appendChild(root);
    bindEvents();

    // Load suggested questions from API
    loadSuggestedQuestions();

    // Unread badge after 4s
    setTimeout(function () {
      if (!isOpen) { var b = g('ee-badge'); if (b) { b.style.display = 'flex'; b.textContent = '1'; } }
    }, 4000);
  }

  // ── 6. SUGGESTED QUESTIONS ───────────────────────────────────────────────
  function loadSuggestedQuestions() {
    fetch(CHAT_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bot_id: BOT_ID, get_questions: true })
    })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      var qs = d.questions;
      if (!Array.isArray(qs) || !qs.length) return;
      renderSuggestedQuestions(qs);
    })
    .catch(function () {
      // Silently fail — default questions shown
      renderSuggestedQuestions([
        'What services do you offer?',
        'How can I get started?',
        'What are your pricing plans?'
      ]);
    });
  }

  function renderSuggestedQuestions(qs) {
    var container = g('ee-qs');
    if (!container) return;
    container.innerHTML = qs.map(function (q) {
      return '<button class="ee-q" onclick="window.__eeSendQ(' + JSON.stringify(q) + ')">' +
        '<span class="ee-q-icon">&#8599;</span>' +
        '<span class="ee-q-text">' + esc(q) + '</span>' +
        '</button>';
    }).join('');
  }

  // Global handler for suggested question clicks
  window.__eeSendQ = function (question) {
    switchToChat();
    var inp = g('ee-inp');
    if (inp) inp.value = question;
    send();
  };

  // ── 7. SWITCH TO CHAT MODE ───────────────────────────────────────────────
  function switchToChat() {
    // Hide welcome + suggested questions
    var welcome = g('ee-welcome');
    var qs      = g('ee-qs');
    var msgs    = g('ee-msgs');
    var ia      = g('ee-ia');

    if (welcome) welcome.style.display = 'none';
    if (qs)      qs.style.display      = 'none';
    if (msgs)    msgs.classList.add('show');
    if (ia)      ia.classList.add('show');
  }

  // ── 8. OPEN / CLOSE ──────────────────────────────────────────────────────
  function toggle() { isOpen ? closeWin() : openWin(); }

  function openWin() {
    isOpen = true;
    var win = g('ee-win'); if (!win) return;
    win.classList.add('on');
    g('ee-ic').style.display = 'none';
    g('ee-xi').style.display = 'block';
    var badge = g('ee-badge'); if (badge) badge.style.display = 'none';
    scrollMsgs();
    if (!isMobile && g('ee-inp') && g('ee-ia') && g('ee-ia').classList.contains('show')) {
      g('ee-inp').focus();
    }
  }

  function closeWin() {
    isOpen = false;
    var win = g('ee-win'); if (!win) return;
    win.classList.remove('on');
    g('ee-ic').style.display = 'block';
    g('ee-xi').style.display = 'none';
  }

  // ── 9. MESSAGES ──────────────────────────────────────────────────────────
  function addMsg(text, cls) {
    var msgs = g('ee-msgs'); if (!msgs) return;
    var d = document.createElement('div');
    d.className = 'ee-m ' + cls;
    d.textContent = text;
    msgs.appendChild(d);
    scrollMsgs();
    return d;
  }

  function showTyping() {
    var msgs = g('ee-msgs'); if (!msgs || g('ee-ty')) return;
    var t = document.createElement('div');
    t.id = 'ee-ty';
    t.innerHTML = '<span></span><span></span><span></span>';
    msgs.appendChild(t);
    scrollMsgs();
  }

  function hideTyping() { var t = g('ee-ty'); if (t) t.parentNode.removeChild(t); }
  function scrollMsgs() { var m = g('ee-msgs'); if (m) m.scrollTop = m.scrollHeight; }

  // ── 10. SEND ─────────────────────────────────────────────────────────────
  function send() {
    if (isTyping) return;
    var inp = g('ee-inp');
    var sb  = g('ee-sb');
    if (!inp) return;
    var text = inp.value.trim();
    if (!text) return;

    // First message — switch to chat mode
    if (msgCount === 0) switchToChat();

    addMsg(text, 'ee-u');
    history.push({ role: 'user', content: text });
    inp.value = '';
    inp.style.height = 'auto';
    if (sb) sb.disabled = true;
    msgCount++;
    isTyping = true;
    inp.disabled = true;
    showTyping();

    // Lead form after 2 messages
    if (msgCount === 2 && !leadShown && !leadDone) {
      setTimeout(function () {
        var lf = g('ee-lf');
        if (lf && !leadDone) { lf.style.display = 'block'; leadShown = true; }
      }, 800);
    }

    fetch(CHAT_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bot_id: BOT_ID,
        message: text,
        conversation_history: history.slice(-8),
        session_id: sid
      })
    })
    .then(function (r) {
      return r.json().then(function (d) { return { ok: r.ok, status: r.status, data: d }; });
    })
    .then(function (res) {
      hideTyping();
      if (res.ok) {
        var reply = res.data.response || 'I could not generate a response. Please try again.';
        addMsg(reply, 'ee-b');
        history.push({ role: 'assistant', content: reply });
      } else {
        var msg = res.status === 429 ? 'This chatbot has reached its monthly limit.' :
                  res.status === 404 ? 'This chatbot is not configured yet.' :
                  (res.data && res.data.error) || 'Something went wrong. Please try again.';
        addMsg(msg, 'ee-e');
      }
    })
    .catch(function () {
      hideTyping();
      addMsg('Connection error. Please check your internet and try again.', 'ee-e');
    })
    .finally(function () {
      isTyping = false;
      var inp2 = g('ee-inp'); var sb2 = g('ee-sb');
      if (inp2) { inp2.disabled = false; if (!isMobile) inp2.focus(); }
      if (sb2) sb2.disabled = !(inp2 && inp2.value.trim());
    });
  }

  // ── 11. LEAD CAPTURE ─────────────────────────────────────────────────────
  function submitLead() {
    var nameEl  = g('ee-ln');
    var emailEl = g('ee-le');
    var btn     = g('ee-lb');
    if (!nameEl || !emailEl || !btn) return;
    var name  = nameEl.value.trim();
    var email = emailEl.value.trim();
    if (!name)  { nameEl.focus(); return; }
    if (!email || email.indexOf('@') < 0) { emailEl.focus(); return; }

    btn.textContent = 'Saving\u2026'; btn.disabled = true;

    fetch(LEAD_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bot_id: BOT_ID, name: name, email: email,
        session_id: sid, source_page: window.location.href
      })
    }).catch(function () {});

    leadDone = true;
    var lf = g('ee-lf');
    if (lf) {
      lf.innerHTML = '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:9px;' +
        'padding:9px 13px;font-size:12.5px;color:#15803d;margin:4px 0">' +
        '\u2713 Thanks ' + esc(name) + '! We\'ll be in touch.</div>';
      setTimeout(function () { if (lf) lf.style.display = 'none'; }, 3500);
    }
  }

  // ── 12. EVENTS ───────────────────────────────────────────────────────────
  function bindEvents() {
    var btn = g('ee-btn');
    var cls = g('ee-cls');
    var inp = g('ee-inp');
    var sb  = g('ee-sb');
    var lb  = g('ee-lb');

    if (btn) btn.addEventListener('click', toggle);
    if (cls) cls.addEventListener('click', closeWin);
    if (sb)  sb.addEventListener('click', send);
    if (lb)  lb.addEventListener('click', submitLead);

    if (inp) {
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
      });
      inp.addEventListener('input', function () {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 80) + 'px';
        var sb2 = g('ee-sb');
        if (sb2) sb2.disabled = !this.value.trim();
      });
    }

    // Close on backdrop tap (mobile)
    document.addEventListener('click', function (e) {
      var root = g('ee-root');
      if (isOpen && root && !root.contains(e.target)) closeWin();
    });
  }

  // ── 13. UTILS ────────────────────────────────────────────────────────────
  function g(id) { return document.getElementById(id); }
  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ── 14. BOOT ─────────────────────────────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }

})();
