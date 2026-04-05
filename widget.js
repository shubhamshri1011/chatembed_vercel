/**
 * EmbedEase Widget v2.0 - Production Ready
 * Usage: <script src="...widget.js" data-bot-id="ID" data-color="#4F8EF7" data-name="Aria"></script>
 */
(function () {
  'use strict';

  // ── CONFIG ──────────────────────────────────────────────────
  var s = document.currentScript || (function(){var t=document.getElementsByTagName('script');return t[t.length-1];})();

  var BOT_ID   = s.getAttribute('data-bot-id')  || '';
  var COLOR    = s.getAttribute('data-color')    || '#4F8EF7';
  var NAME     = s.getAttribute('data-name')     || 'AI Assistant';
  var WELCOME  = s.getAttribute('data-welcome')  || 'Hi! \uD83D\uDC4B How can I help you today?';
  var POS      = s.getAttribute('data-position') || 'right';
  var API_URL  = 'https://rlzscyjegyorjpagguhc.supabase.co/functions/v1/chat';
  var LEAD_URL = 'https://rlzscyjegyorjpagguhc.supabase.co/functions/v1/lead';

  if (!BOT_ID) { console.error('[EmbedEase] data-bot-id missing. Widget not loaded.'); return; }
  console.log('[EmbedEase] Init | bot:', BOT_ID);

  // ── STATE ────────────────────────────────────────────────────
  var open=false, typing=false, msgCount=0, leadDone=false, leadShown=false;
  var hist=[], sid='ee_'+Date.now()+'_'+Math.random().toString(36).substr(2,8);

  // ── CSS ──────────────────────────────────────────────────────
  var css=[
    '#ee*{box-sizing:border-box;margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}',
    '#ee{position:fixed;'+(POS==='left'?'left:20px':'right:20px')+';bottom:20px;z-index:2147483647}',
    '#ee-btn{width:56px;height:56px;border-radius:50%;background:'+COLOR+';border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 20px rgba(0,0,0,.25);transition:transform .2s,box-shadow .2s}',
    '#ee-btn:hover{transform:scale(1.08);box-shadow:0 6px 28px rgba(0,0,0,.35)}',
    '#ee-badge{position:absolute;top:-4px;right:-4px;background:#ef4444;color:#fff;border-radius:50%;width:18px;height:18px;font-size:11px;font-weight:700;display:none;align-items:center;justify-content:center;border:2px solid #fff}',
    '#ee-win{position:absolute;'+(POS==='left'?'left:0':'right:0')+';bottom:68px;width:360px;background:#fff;border-radius:16px;box-shadow:0 8px 40px rgba(0,0,0,.18);display:flex;flex-direction:column;overflow:hidden;max-height:520px;transform-origin:bottom '+(POS==='left'?'left':'right')+';transform:scale(.85) translateY(8px);opacity:0;pointer-events:none;transition:transform .25s cubic-bezier(.34,1.56,.64,1),opacity .2s}',
    '#ee-win.on{transform:scale(1) translateY(0);opacity:1;pointer-events:all}',
    '#ee-hd{background:'+COLOR+';padding:14px 16px;display:flex;align-items:center;gap:10px;flex-shrink:0}',
    '#ee-av{width:36px;height:36px;border-radius:10px;background:rgba(255,255,255,.25);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0}',
    '.ee-hn{font-size:14px;font-weight:600;color:#fff}',
    '.ee-hs{font-size:11px;color:rgba(255,255,255,.8);display:flex;align-items:center;gap:4px}',
    '.ee-d{width:6px;height:6px;border-radius:50%;background:#4ade80;flex-shrink:0}',
    '#ee-x{margin-left:auto;background:rgba(255,255,255,.2);border:none;border-radius:50%;width:28px;height:28px;cursor:pointer;color:#fff;font-size:16px;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:background .15s}',
    '#ee-x:hover{background:rgba(255,255,255,.35)}',
    '#ee-msgs{flex:1;overflow-y:auto;padding:14px;background:#f8f9fb;display:flex;flex-direction:column;gap:8px;min-height:0}',
    '#ee-msgs::-webkit-scrollbar{width:3px}#ee-msgs::-webkit-scrollbar-thumb{background:#ddd;border-radius:2px}',
    '@keyframes eeFI{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}',
    '.ee-m{max-width:84%;padding:9px 13px;border-radius:16px;font-size:13.5px;line-height:1.5;animation:eeFI .2s ease;word-break:break-word}',
    '.ee-m.b{background:#fff;color:#1a1a2e;align-self:flex-start;border-bottom-left-radius:4px;box-shadow:0 1px 3px rgba(0,0,0,.08)}',
    '.ee-m.u{background:'+COLOR+';color:#fff;align-self:flex-end;border-bottom-right-radius:4px}',
    '.ee-m.e{background:#fff0f0;color:#c0392b;align-self:flex-start;border:1px solid #ffd5d5;font-size:12px}',
    '@keyframes eeB{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}',
    '.ee-ty{display:flex;gap:4px;padding:10px 14px;background:#fff;border-radius:16px;border-bottom-left-radius:4px;align-self:flex-start;box-shadow:0 1px 3px rgba(0,0,0,.08)}',
    '.ee-ty span{width:6px;height:6px;border-radius:50%;background:#bbb;animation:eeB 1s infinite}',
    '.ee-ty span:nth-child(2){animation-delay:.15s}.ee-ty span:nth-child(3){animation-delay:.3s}',
    '#ee-lf{background:#f8f9fb;padding:8px 12px 10px;border-top:1px solid rgba(0,0,0,.06);display:none}',
    '.ee-lc{background:#fff;border-radius:12px;padding:12px 14px;box-shadow:0 1px 4px rgba(0,0,0,.08)}',
    '.ee-lt{font-size:12px;font-weight:600;color:#333;margin-bottom:8px}',
    '.ee-li{width:100%;padding:7px 10px;border:1px solid #e0e0e0;border-radius:8px;font-size:12px;outline:none;margin-bottom:6px;color:#333;font-family:inherit;transition:border-color .15s}',
    '.ee-li:focus{border-color:'+COLOR+'}',
    '.ee-lb{width:100%;padding:8px;border:none;border-radius:8px;background:'+COLOR+';color:#fff;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit}',
    '.ee-lb:hover{opacity:.88}',
    '#ee-ia{padding:10px;background:#fff;border-top:1px solid rgba(0,0,0,.08);display:flex;gap:8px;align-items:flex-end;flex-shrink:0}',
    '#ee-inp{flex:1;border:1px solid #e8e8e8;border-radius:10px;padding:9px 12px;font-size:13px;outline:none;resize:none;line-height:1.4;max-height:90px;color:#333;background:#fafafa;font-family:inherit;transition:border-color .15s}',
    '#ee-inp:focus{border-color:'+COLOR+';background:#fff}',
    '#ee-inp::placeholder{color:#bbb}',
    '#ee-sb{width:36px;height:36px;border-radius:10px;background:'+COLOR+';border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:opacity .15s}',
    '#ee-sb:hover{opacity:.85}#ee-sb:disabled{opacity:.4;cursor:default}',
    '#ee-ft{text-align:center;padding:5px 0 7px;background:#fff;font-size:10px;color:#ccc}',
    '#ee-ft a{color:#ccc;text-decoration:none}',
    '@media(max-width:420px){#ee-win{width:calc(100vw - 24px);'+(POS==='left'?'left:-4px':'right:-4px')+'}}',
  ].join('');

  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

  // ── HTML ─────────────────────────────────────────────────────
  var root=document.createElement('div'); root.id='ee';
  root.innerHTML=
    '<div id="ee-win">'+
      '<div id="ee-hd">'+
        '<div id="ee-av">\uD83D\uDCAC</div>'+
        '<div><div class="ee-hn">'+esc(NAME)+'</div><div class="ee-hs"><span class="ee-d"></span> Online &mdash; ready to help</div></div>'+
        '<button id="ee-x" title="Close">&times;</button>'+
      '</div>'+
      '<div id="ee-msgs"></div>'+
      '<div id="ee-lf"><div class="ee-lc">'+
        '<div class="ee-lt">Before we continue &mdash; drop your details:</div>'+
        '<input class="ee-li" id="ee-ln" type="text" placeholder="Your name">'+
        '<input class="ee-li" id="ee-le" type="email" placeholder="your@email.com">'+
        '<button class="ee-lb" id="ee-lbtn">Send \u2192</button>'+
      '</div></div>'+
      '<div id="ee-ia">'+
        '<textarea id="ee-inp" rows="1" placeholder="Type a message..."></textarea>'+
        '<button id="ee-sb" title="Send"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg></button>'+
      '</div>'+
      '<div id="ee-ft">Powered by <a href="https://chatembedvercel.vercel.app" target="_blank">EmbedEase</a></div>'+
    '</div>'+
    '<button id="ee-btn" title="Chat">'+
      '<svg id="ee-ic" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'+
      '<svg id="ee-xi" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:none"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'+
      '<div id="ee-badge"></div>'+
    '</button>';

  document.body.appendChild(root);

  // ── REFS ─────────────────────────────────────────────────────
  var win=$('ee-win'), btn=$('ee-btn'), xBtn=$('ee-x');
  var msgsEl=$('ee-msgs'), inpEl=$('ee-inp'), sbEl=$('ee-sb');
  var lfEl=$('ee-lf'), lnEl=$('ee-ln'), leEl=$('ee-le'), lbtnEl=$('ee-lbtn');
  var badge=$('ee-badge'), ic=$('ee-ic'), xi=$('ee-xi');

  function $(id){return document.getElementById(id);}

  // ── TOGGLE ───────────────────────────────────────────────────
  function openWin(){
    open=true; win.classList.add('on');
    ic.style.display='none'; xi.style.display='block';
    badge.style.display='none';
    inpEl.focus(); scroll();
    console.log('[EmbedEase] Opened');
  }
  function closeWin(){
    open=false; win.classList.remove('on');
    ic.style.display='block'; xi.style.display='none';
    console.log('[EmbedEase] Closed');
  }
  btn.addEventListener('click', function(){open?closeWin():openWin();});
  xBtn.addEventListener('click', closeWin);

  // ── MESSAGES ─────────────────────────────────────────────────
  function addMsg(txt, cls){
    var d=document.createElement('div');
    d.className='ee-m '+cls; d.textContent=txt;
    msgsEl.appendChild(d); scroll(); return d;
  }
  function showTyper(){
    var d=document.createElement('div'); d.className='ee-ty'; d.id='ee-ty';
    d.innerHTML='<span></span><span></span><span></span>';
    msgsEl.appendChild(d); scroll();
  }
  function hideTyper(){var t=$('ee-ty');if(t)t.remove();}
  function scroll(){msgsEl.scrollTop=msgsEl.scrollHeight;}

  // Welcome message
  addMsg(WELCOME,'b');

  // Unread badge after 3s
  setTimeout(function(){if(!open){badge.style.display='flex';badge.textContent='1';}},3000);

  // ── SEND ─────────────────────────────────────────────────────
  function send(){
    if(typing)return;
    var txt=inpEl.value.trim(); if(!txt)return;

    addMsg(txt,'u');
    hist.push({role:'user',content:txt});
    inpEl.value=''; inpEl.style.height='auto';
    msgCount++;
    typing=true; sbEl.disabled=true; inpEl.disabled=true;
    showTyper();

    // Trigger lead form after 2 messages
    if(msgCount===2&&!leadShown&&!leadDone){
      setTimeout(function(){lfEl.style.display='block';leadShown=true;},1000);
    }

    console.log('[EmbedEase] Sending msg #'+msgCount+':', txt);

    fetch(API_URL,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({bot_id:BOT_ID,message:txt,conversation_history:hist.slice(-8),session_id:sid})
    })
    .then(function(r){
      return r.json().then(function(d){return{ok:r.ok,status:r.status,d:d};});
    })
    .then(function(res){
      hideTyper();
      if(!res.ok){
        var e=res.status===429?'Monthly limit reached. Please contact the website owner.':
              res.status===404?'This chatbot is not active.':
              (res.d&&res.d.error)||'Something went wrong. Please try again.';
        addMsg(e,'e');
        console.error('[EmbedEase] Error',res.status,res.d);
      } else {
        var reply=(res.d&&res.d.response)||'I could not generate a response. Please try again.';
        addMsg(reply,'b');
        hist.push({role:'assistant',content:reply});
        console.log('[EmbedEase] Response received');
      }
    })
    .catch(function(err){
      hideTyper();
      addMsg('Connection error. Please check your internet.','e');
      console.error('[EmbedEase] Fetch failed:',err);
    })
    .finally(function(){
      typing=false; sbEl.disabled=false; inpEl.disabled=false; inpEl.focus();
    });
  }

  sbEl.addEventListener('click',send);
  inpEl.addEventListener('keydown',function(e){
    if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}
  });
  inpEl.addEventListener('input',function(){
    this.style.height='auto';
    this.style.height=Math.min(this.scrollHeight,90)+'px';
  });

  // ── LEAD CAPTURE ─────────────────────────────────────────────
  lbtnEl.addEventListener('click',function(){
    var name=(lnEl.value||'').trim();
    var email=(leEl.value||'').trim();
    if(!name){lnEl.focus();return;}
    if(!email||email.indexOf('@')<0){leEl.focus();return;}

    lbtnEl.textContent='Saving...'; lbtnEl.disabled=true;

    fetch(LEAD_URL,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({bot_id:BOT_ID,name:name,email:email,session_id:sid,source_page:window.location.href})
    }).catch(function(e){console.warn('[EmbedEase] Lead save (non-critical):',e);});

    leadDone=true;
    lfEl.innerHTML='<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:10px 14px;font-size:12px;color:#166534;margin:4px 0">\u2713 Thanks '+esc(name)+'! We\'ll be in touch.</div>';
    setTimeout(function(){lfEl.style.display='none';},3500);
    console.log('[EmbedEase] Lead saved:',email);
  });

  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
  console.log('[EmbedEase] Ready \u2713 | Session:',sid);
})();
