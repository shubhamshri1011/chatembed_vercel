/**
 * EmbedEase Widget v1.0
 * =====================
 * Embeddable AI chatbot widget
 * NO API keys in this file — all AI calls go through secure backend
 *
 * Usage:
 * <script src="https://your-cdn.vercel.app/widget.js"
 *   data-bot-id="YOUR_BOT_ID"
 *   data-color="#4F8EF7"
 *   data-name="Aria">
 * </script>
 */

(function() {
  'use strict';

  // ── Config from script tag ──────────────────────────────────
  const scriptTag = document.currentScript ||
    document.querySelector('script[data-bot-id]');

  if (!scriptTag) {
    console.warn('EmbedEase: Could not find script tag with data-bot-id');
    return;
  }

  const CONFIG = {
    botId       : scriptTag.getAttribute('data-bot-id'),
    color       : scriptTag.getAttribute('data-color')       || '#4F8EF7',
    name        : scriptTag.getAttribute('data-name')        || 'AI Assistant',
    welcome     : scriptTag.getAttribute('data-welcome')     || 'Hi! 👋 How can I help you today?',
    position    : scriptTag.getAttribute('data-position')    || 'right', // right or left
    autoOpen    : scriptTag.getAttribute('data-auto-open')   === 'true',
    // !! IMPORTANT: This points to YOUR Supabase backend — no AI keys here
    apiUrl      : scriptTag.getAttribute('data-api-url')     ||
                  'https://rlzscyjegyorjpagguhc.supabase.co/functions/v1/chat',
  };

  if (!CONFIG.botId) {
    console.warn('EmbedEase: data-bot-id is required');
    return;
  }

  // ── State ───────────────────────────────────────────────────
  let isOpen = false;
  let isTyping = false;
  let conversationHistory = [];
  let leadCaptured = false;
  let leadFormShown = false;
  let sessionId = 'session_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();

  // ── Inject styles ───────────────────────────────────────────
  const style = document.createElement('style');
  style.textContent = `
    #chatembed-widget * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
    #chatembed-widget { position: fixed; ${CONFIG.position === 'left' ? 'left: 20px' : 'right: 20px'}; bottom: 20px; z-index: 999999; }

    #ce-bubble {
      width: 56px; height: 56px; border-radius: 50%;
      background: ${CONFIG.color}; border: none; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 20px rgba(0,0,0,0.25);
      transition: transform 0.2s, box-shadow 0.2s;
    }
    #ce-bubble:hover { transform: scale(1.08); box-shadow: 0 6px 28px rgba(0,0,0,0.3); }
    #ce-bubble svg { transition: opacity 0.2s; }

    #ce-panel {
      position: absolute; ${CONFIG.position === 'left' ? 'left: 0' : 'right: 0'}; bottom: 68px;
      width: 360px; background: #fff; border-radius: 16px;
      box-shadow: 0 8px 40px rgba(0,0,0,0.18); overflow: hidden;
      display: flex; flex-direction: column; max-height: 520px;
      transform-origin: bottom ${CONFIG.position === 'left' ? 'left' : 'right'};
      transition: transform 0.25s cubic-bezier(0.34,1.56,0.64,1), opacity 0.2s;
      transform: scale(0); opacity: 0; pointer-events: none;
    }
    #ce-panel.open { transform: scale(1); opacity: 1; pointer-events: all; }

    #ce-header {
      background: ${CONFIG.color}; padding: 14px 16px;
      display: flex; align-items: center; gap: 10px; flex-shrink: 0;
    }
    #ce-avatar {
      width: 36px; height: 36px; border-radius: 10px;
      background: rgba(255,255,255,0.2);
      display: flex; align-items: center; justify-content: center;
      font-size: 18px; flex-shrink: 0;
    }
    .ce-hname { font-size: 14px; font-weight: 600; color: #fff; }
    .ce-hstatus { font-size: 11px; color: rgba(255,255,255,0.8); display: flex; align-items: center; gap: 4px; }
    .ce-hdot { width: 6px; height: 6px; border-radius: 50%; background: #4ade80; display: inline-block; }
    #ce-close { margin-left: auto; background: rgba(255,255,255,0.15); border: none; border-radius: 50%; width: 28px; height: 28px; cursor: pointer; color: #fff; font-size: 16px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    #ce-close:hover { background: rgba(255,255,255,0.25); }

    #ce-messages {
      flex: 1; overflow-y: auto; padding: 12px; background: #f8f9fb;
      display: flex; flex-direction: column; gap: 8px; min-height: 0;
    }
    #ce-messages::-webkit-scrollbar { width: 3px; }
    #ce-messages::-webkit-scrollbar-thumb { background: #ddd; border-radius: 2px; }

    .ce-msg { max-width: 82%; padding: 9px 13px; border-radius: 14px; font-size: 13.5px; line-height: 1.5; animation: ceIn 0.2s ease; }
    @keyframes ceIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: none; } }
    .ce-msg.bot { background: #fff; color: #1a1a2e; align-self: flex-start; border-bottom-left-radius: 4px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
    .ce-msg.user { background: ${CONFIG.color}; color: #fff; align-self: flex-end; border-bottom-right-radius: 4px; }
    .ce-msg.error { background: #fff0f0; color: #c0392b; align-self: flex-start; border: 1px solid #ffd5d5; font-size: 12px; }

    .ce-typing { display: flex; gap: 4px; padding: 9px 13px; background: #fff; border-radius: 14px; border-bottom-left-radius: 4px; align-self: flex-start; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
    .ce-typing span { width: 6px; height: 6px; background: #bbb; border-radius: 50%; animation: ceBounce 0.9s infinite; }
    .ce-typing span:nth-child(2) { animation-delay: 0.15s; }
    .ce-typing span:nth-child(3) { animation-delay: 0.3s; }
    @keyframes ceBounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }

    #ce-lead-area { background: #f8f9fb; padding: 6px 12px 10px; }
    .ce-lead-card { background: #fff; border-radius: 12px; padding: 10px 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
    .ce-lead-title { font-size: 12px; font-weight: 600; color: #444; margin-bottom: 7px; }
    .ce-lead-input { width: 100%; padding: 7px 10px; border: 1px solid #e0e0e0; border-radius: 7px; font-size: 12px; outline: none; margin-bottom: 7px; color: #333; }
    .ce-lead-input:focus { border-color: ${CONFIG.color}; }
    .ce-lead-btn { width: 100%; padding: 7px; border: none; border-radius: 7px; background: ${CONFIG.color}; color: #fff; font-size: 12px; font-weight: 600; cursor: pointer; }

    #ce-input-area { padding: 10px; background: #fff; border-top: 1px solid #f0f0f0; display: flex; gap: 8px; align-items: flex-end; flex-shrink: 0; }
    #ce-textarea { flex: 1; border: 1px solid #e8e8e8; border-radius: 10px; padding: 8px 12px; font-size: 13px; outline: none; resize: none; line-height: 1.4; max-height: 90px; color: #333; background: #fafafa; transition: border-color 0.15s; font-family: inherit; }
    #ce-textarea:focus { border-color: ${CONFIG.color}; background: #fff; }
    #ce-textarea::placeholder { color: #bbb; }
    #ce-send { width: 34px; height: 34px; border-radius: 10px; background: ${CONFIG.color}; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: opacity 0.15s; }
    #ce-send:hover { opacity: 0.85; }
    #ce-send:disabled { opacity: 0.4; cursor: default; }

    #ce-footer { text-align: center; padding: 5px; background: #fff; font-size: 10px; color: #ccc; }
    #ce-footer a { color: #ccc; text-decoration: none; }
    #ce-footer a:hover { color: #999; }

    #ce-unread {
      position: absolute; top: -4px; ${CONFIG.position === 'left' ? 'right: -4px' : 'right: -4px'};
      background: #ef4444; color: #fff; border-radius: 50%;
      width: 18px; height: 18px; font-size: 11px; font-weight: 700;
      display: none; align-items: center; justify-content: center;
    }

    @media (max-width: 420px) {
      #ce-panel { width: calc(100vw - 24px); ${CONFIG.position === 'left' ? 'left: -4px' : 'right: -4px'}; }
    }
  `;
  document.head.appendChild(style);

  // ── Build widget HTML ───────────────────────────────────────
  const wrapper = document.createElement('div');
  wrapper.id = 'chatembed-widget';
  wrapper.innerHTML = `
    <div id="ce-panel">
      <div id="ce-header">
        <div id="ce-avatar">💬</div>
        <div>
          <div class="ce-hname" id="ce-bot-name">${CONFIG.name}</div>
          <div class="ce-hstatus"><span class="ce-hdot"></span> Online — ready to help</div>
        </div>
        <button id="ce-close" onclick="window.__ceToggle()">×</button>
      </div>
      <div id="ce-messages">
        <div class="ce-msg bot" id="ce-welcome">${CONFIG.welcome}</div>
      </div>
      <div id="ce-lead-area" style="display:none"></div>
      <div id="ce-input-area">
        <textarea id="ce-textarea" placeholder="Type a message..." rows="1"></textarea>
        <button id="ce-send" aria-label="Send">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"/>
            <polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </div>
      <div id="ce-footer">
        Powered by <a href="https://chatembedvercel.vercel.app" target="_blank">EmbedEase</a>
      </div>
    </div>
    <button id="ce-bubble" aria-label="Open chat">
      <svg id="ce-icon-open" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
      <svg id="ce-icon-close" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:none">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
      <div id="ce-unread">1</div>
    </button>
  `;
  document.body.appendChild(wrapper);

  // ── Toggle open/close ───────────────────────────────────────
  window.__ceToggle = function(forceOpen) {
    isOpen = forceOpen !== undefined ? forceOpen : !isOpen;
    const panel = document.getElementById('ce-panel');
    const iconOpen = document.getElementById('ce-icon-open');
    const iconClose = document.getElementById('ce-icon-close');
    const unread = document.getElementById('ce-unread');

    panel.classList.toggle('open', isOpen);
    iconOpen.style.display = isOpen ? 'none' : 'block';
    iconClose.style.display = isOpen ? 'block' : 'none';
    if (isOpen) unread.style.display = 'none';
  };

  document.getElementById('ce-bubble').addEventListener('click', () => window.__ceToggle());

  // ── Add message to chat ─────────────────────────────────────
  function addMessage(text, type) {
    const msgs = document.getElementById('ce-messages');
    const div = document.createElement('div');
    div.className = `ce-msg ${type}`;
    div.textContent = text;
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
    return div;
  }

  function showTyping() {
    const msgs = document.getElementById('ce-messages');
    const div = document.createElement('div');
    div.className = 'ce-typing'; div.id = 'ce-typing-el';
    div.innerHTML = '<span></span><span></span><span></span>';
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function removeTyping() {
    const el = document.getElementById('ce-typing-el');
    if (el) el.remove();
  }

  // ── Lead capture form ───────────────────────────────────────
  function showLeadForm() {
    if (leadFormShown || leadCaptured) return;
    leadFormShown = true;
    const area = document.getElementById('ce-lead-area');
    area.style.display = 'block';
    area.innerHTML = `
      <div class="ce-lead-card">
        <div class="ce-lead-title">Before we continue — what's your email?</div>
        <input class="ce-lead-input" type="email" id="ce-lead-email" placeholder="your@email.com">
        <button class="ce-lead-btn" onclick="window.__ceSubmitLead()">Send me a summary →</button>
      </div>
    `;
  }

  window.__ceSubmitLead = function() {
    const email = document.getElementById('ce-lead-email')?.value?.trim();
    if (!email || !email.includes('@')) return;
    leadCaptured = true;
    document.getElementById('ce-lead-area').innerHTML = `
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:8px 12px;margin:4px 0;font-size:12px;color:#166534;">
        ✓ Thanks! We'll send a summary to ${email}
      </div>
    `;
    // Log lead to backend
    fetch(CONFIG.apiUrl.replace('/chat', '/lead'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bot_id: CONFIG.botId, email, session_id: sessionId }),
    }).catch(() => {});
  };

  // ── Send message ────────────────────────────────────────────
  async function sendMessage() {
    if (isTyping) return;
    const textarea = document.getElementById('ce-textarea');
    const text = textarea.value.trim();
    if (!text) return;

    textarea.value = '';
    textarea.style.height = 'auto';
    addMessage(text, 'user');
    conversationHistory.push({ role: 'user', content: text });

    isTyping = true;
    document.getElementById('ce-send').disabled = true;
    showTyping();

    // Show lead form after 3rd message
    if (conversationHistory.length === 3) showLeadForm();

    try {
      // !! API call goes to YOUR secure backend — no AI keys here
      const response = await fetch(CONFIG.apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bot_id: CONFIG.botId,
          message: text,
          conversation_history: conversationHistory.slice(-10),
          session_id: sessionId,
        }),
      });

      const data = await response.json();
      removeTyping();

      if (!response.ok) {
        if (response.status === 429) {
          addMessage('This chat has reached its monthly limit. Please contact the site owner.', 'error');
        } else {
          addMessage('Sorry, I had trouble responding. Please try again.', 'error');
        }
      } else {
        const reply = data.response;
        addMessage(reply, 'bot');
        conversationHistory.push({ role: 'assistant', content: reply });
      }

    } catch (err) {
      removeTyping();
      addMessage('Connection error. Please check your internet and try again.', 'error');
    }

    isTyping = false;
    document.getElementById('ce-send').disabled = false;
    document.getElementById('ce-messages').scrollTop = 99999;
  }

  // ── Event listeners ─────────────────────────────────────────
  document.getElementById('ce-send').addEventListener('click', sendMessage);
  document.getElementById('ce-textarea').addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });
  document.getElementById('ce-textarea').addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 90) + 'px';
  });

  // ── Auto-open if configured ─────────────────────────────────
  if (CONFIG.autoOpen) {
    setTimeout(() => window.__ceToggle(true), 1000);
  } else {
    // Show unread badge after 3 seconds to grab attention
    setTimeout(() => {
      if (!isOpen) {
        const unread = document.getElementById('ce-unread');
        if (unread) unread.style.display = 'flex';
      }
    }, 3000);
  }

})();
