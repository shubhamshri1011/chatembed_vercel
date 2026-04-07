(function () {
  'use strict';

  const script = document.currentScript;
  if (!script) return;

  const BOT_ID = script.getAttribute('data-bot-id');
  const NAME = script.getAttribute('data-name') || 'Assistant';
  const WELCOME = script.getAttribute('data-welcome') || "Hey 👋 I'm here to help!";
  const API_URL = 'https://rlzscyjegyorjpagguhc.supabase.co/functions/v1/chat';

  if (!BOT_ID) return;

  // ===== UI =====
  const style = document.createElement('style');
  style.innerHTML = `
  #ee-root{position:fixed;bottom:20px;right:20px;z-index:999999;font-family:system-ui}
  #ee-btn{width:55px;height:55px;border-radius:50%;background:#4F8EF7;color:#fff;border:none;cursor:pointer}
  #ee-box{position:absolute;bottom:70px;right:0;width:320px;height:420px;background:#fff;border-radius:12px;display:none;flex-direction:column;box-shadow:0 10px 30px rgba(0,0,0,.2)}
  #ee-header{background:#4F8EF7;color:#fff;padding:10px;display:flex;justify-content:space-between}
  #ee-messages{flex:1;padding:10px;overflow:auto}
  .msg{padding:8px 10px;border-radius:10px;margin:6px 0;max-width:75%}
  .bot{background:#eee}
  .user{background:#4F8EF7;color:#fff;margin-left:auto}
  #ee-input{display:flex;padding:10px;border-top:1px solid #eee}
  #ee-text{flex:1;padding:8px;border-radius:15px;border:1px solid #ccc}
  #ee-send{margin-left:5px;background:#4F8EF7;color:#fff;border:none;border-radius:50%;width:35px}
  .typing{font-size:12px;color:#888}
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'ee-root';

  root.innerHTML = `
  <div id="ee-box">
    <div id="ee-header">
      <span>${NAME}</span>
      <button id="ee-close">×</button>
    </div>

    <div id="ee-messages"></div>

    <div id="ee-input">
      <input id="ee-text" placeholder="Type a message..." />
      <button id="ee-send">➤</button>
    </div>
  </div>

  <button id="ee-btn">💬</button>
  `;

  document.body.appendChild(root);

  const box = root.querySelector('#ee-box');
  const btn = root.querySelector('#ee-btn');
  const close = root.querySelector('#ee-close');
  const input = root.querySelector('#ee-text');
  const sendBtn = root.querySelector('#ee-send');
  const messages = root.querySelector('#ee-messages');

  let history = [];
  let leadCaptured = false;

  // ===== FUNCTIONS =====

  function addMessage(text, type) {
    const div = document.createElement('div');
    div.className = 'msg ' + type;
    div.innerText = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  }

  function showTyping() {
    const div = document.createElement('div');
    div.className = 'typing';
    div.id = 'typing';
    div.innerText = "Typing...";
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  }

  function removeTyping() {
    const el = document.getElementById('typing');
    if (el) el.remove();
  }

  async function captureLead(name, email, message) {
    try {
      await fetch('https://rlzscyjegyorjpagguhc.supabase.co/rest/v1/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': 'YOUR_ANON_KEY',
          'Authorization': 'Bearer YOUR_ANON_KEY'
        },
        body: JSON.stringify({
          bot_id: BOT_ID,
          name,
          email,
          message
        })
      });
    } catch (e) {
      console.error("Lead save failed", e);
    }
  }

  async function sendMessage() {
    const text = input.value.trim();
    if (!text) return;

    addMessage(text, 'user');
    history.push({ role: 'user', content: text });

    input.value = '';

    // Lead capture trigger
    if (!leadCaptured && history.length >= 3) {
      leadCaptured = true;
      addMessage("Can I get your name and email to assist better?", 'bot');
      return;
    }

    // If user replies after asking lead
    if (leadCaptured && history.length === 4) {
      const parts = text.split(" ");
      const name = parts[0];
      const email = parts.find(p => p.includes("@")) || "";

      captureLead(name, email, text);
    }

    showTyping();

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bot_id: BOT_ID,
          message: text,
          history
        })
      });

      const data = await res.json();
      removeTyping();

      const reply = data.response || "I didn’t understand that.";
      addMessage(reply, 'bot');
      history.push({ role: 'assistant', content: reply });

    } catch (err) {
      removeTyping();
      addMessage("⚠️ Connection error. Please try again.", 'bot');
      console.error(err);
    }
  }

  // ===== EVENTS =====
  btn.onclick = () => box.style.display = box.style.display === 'flex' ? 'none' : 'flex';
  close.onclick = () => box.style.display = 'none';
  sendBtn.onclick = sendMessage;

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendMessage();
  });

  // ===== INIT =====
  addMessage(WELCOME, 'bot');

})();
