/* EmbedEase homepage interactions: scroll reveal, 3D tilt, hero scene parallax, demo chat loop, copy button */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(pointer: fine)').matches;

  // Scroll reveal
  var rev = document.querySelectorAll('.x-reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    rev.forEach(function (el) { io.observe(el); });
  } else rev.forEach(function (el) { el.classList.add('in'); });

  // Hero scene follows the pointer
  var scene = document.querySelector('.x-scene');
  var stage = document.querySelector('.x-stage');
  if (scene && stage && fine && !reduce) {
    scene.addEventListener('mousemove', function (e) {
      var r = scene.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      stage.style.setProperty('--ry', (x * 18).toFixed(1) + 'deg');
      stage.style.setProperty('--rx', (-y * 14).toFixed(1) + 'deg');
    });
    scene.addEventListener('mouseleave', function () {
      stage.style.setProperty('--ry', '0deg'); stage.style.setProperty('--rx', '0deg');
    });
  }

  // Card tilt on hover
  if (fine && !reduce) {
    document.querySelectorAll('.x-tilt').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.transform = 'rotateY(' + ((x - 0.5) * 14).toFixed(1) + 'deg) rotateX(' + ((0.5 - y) * 12).toFixed(1) + 'deg) translateZ(8px)';
        el.style.setProperty('--mx', (x * 100) + '%'); el.style.setProperty('--my', (y * 100) + '%');
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  // Hero demo chat: the same bot answering in different languages (illustrative text)
  var chat = document.getElementById('xChat');
  var tag = document.getElementById('xLangTag');
  var S = [
    { l: 'English', q: 'Do you have a black kurta under ₹1500?', a: 'Yes! Our Cotton Kurta is ₹1,199 and comes in M, L and XL. Want the link? Share your phone or email.' },
    { l: 'हिन्दी', q: 'क्या आप कल तक डिलीवरी कर सकते हैं?', a: 'ज़रूर! अपना पिन कोड बताइए, मैं डिलीवरी की जानकारी दे दूँगा।' },
    { l: 'Hinglish', q: 'Mera order kahan hai? #1042', a: 'Order status dekhne ke liye apna email ya phone number batayein jo order par use hua tha.' },
    { l: 'தமிழ்', q: 'இது நீல நிறத்தில் கிடைக்குமா?', a: 'ஆம்! நீலம் மற்றும் கருப்பு நிறங்களில் கிடைக்கும்.' },
    { l: 'বাংলা', q: 'আপনাদের রিটার্ন পলিসি কী?', a: 'পণ্য হাতে পাওয়ার ৭ দিনের মধ্যে রিটার্ন করা যাবে।' }
  ];
  function add(cls, text) {
    var d = document.createElement('div'); d.className = 'x-m ' + cls; d.textContent = text; chat.appendChild(d);
    while (chat.children.length > 4) chat.removeChild(chat.firstChild);
    return d;
  }
  function typing() {
    var t = document.createElement('div'); t.className = 'x-typing'; t.innerHTML = '<i></i><i></i><i></i>'; chat.appendChild(t); return t;
  }
  if (chat) {
    var idx = 0;
    var heroRun = function () {
      var s = S[idx % S.length]; idx++;
      if (tag) tag.textContent = s.l;
      chat.innerHTML = '';
      setTimeout(function () {
        add('u', s.q);
        var t = typing();
        setTimeout(function () {
          t.remove(); add('b', s.a);
          setTimeout(heroRun, reduce ? 1e9 : 4800);
        }, 1300);
      }, 500);
    };
    heroRun();
  }

  // Copy snippet
  var cp = document.getElementById('xCopy');
  if (cp) cp.addEventListener('click', function () {
    var txt = document.getElementById('xSnippet').innerText;
    var done = function () { cp.textContent = 'Copied'; setTimeout(function () { cp.textContent = 'Copy'; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, done); else done();
  });


  // Brand wordmark next to the logo, hero spotlight, scroll progress, rotating headline word
  var brand = document.querySelector('.nav-brand');
  if (brand && !brand.querySelector('.x-brandtxt')) { var sp = document.createElement('span'); sp.className = 'x-brandtxt'; sp.textContent = 'EmbedEase'; brand.appendChild(sp); }
  var prog = document.getElementById('xProg');
  if (prog) {
    var onScroll = function () {
      var m = document.documentElement.scrollHeight - innerHeight;
      prog.style.transform = 'scaleX(' + (m > 0 ? Math.min(1, scrollY / m) : 0) + ')';
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }
  var hero = document.querySelector('.x-hero');
  if (hero && fine && !reduce) {
    var spot = document.createElement('div'); spot.className = 'x-spot'; hero.appendChild(spot);
    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      spot.style.setProperty('--sx', (e.clientX - r.left) + 'px'); spot.style.setProperty('--sy', (e.clientY - r.top) + 'px');
    });
  }
  var rot = document.getElementById('xRot');
  if (rot && !reduce) {
    var words = ['a lead.', 'a sale.', 'a conversation.', 'a happy customer.'], wi = 0;
    setInterval(function () {
      rot.classList.add('out');
      setTimeout(function () { wi = (wi + 1) % words.length; rot.textContent = words[wi]; rot.classList.remove('out'); }, 380);
    }, 2600);
  }

  // Signature features: animated phone demo (illustrative text)
  var show = document.getElementById('xShow');
  if (show) {
    var body = show.querySelector('.x-ph-body'), chip = document.getElementById('xChip');
    var tabs = [].slice.call(show.querySelectorAll('.x-tab'));
    var phone = show.querySelector('.x-phone'), stage = show.querySelector('.x-phone-stage');
    var token = 0, cur = 0, visible = false, started = false;
    var DUR = [10000, 10000, 10500];
    var sleep = function (ms, t) { return new Promise(function (res) { setTimeout(function () { res(t === token); }, reduce ? Math.min(ms, 120) : ms); }); };
    var el = function (cls, html) { var d = document.createElement('div'); d.className = cls; d.innerHTML = html; body.appendChild(d); while (body.children.length > 7) body.removeChild(body.firstChild); return d; };
    var typingEl = function () { return el('x-typing', '<i></i><i></i><i></i>'); };
    var say = function (t, who, html) { return sleep(450, t).then(function (ok) { if (!ok) return false; el('x-m ' + who, html); return true; }); };
    var bot = async function (t, html, wait) {
      var ty = typingEl(); if (!(await sleep(wait || 1000, t))) return false; ty.remove(); el('x-m b', html); return true;
    };
    var IC = { shoe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 17v-3l5-3 3 2 4-1 6 3v2z"/><path d="M2 17h20"/></svg>' };
    var scenes = [
      async function (t) {
        chip.textContent = 'Live from your catalog';
        el('x-m u', 'Show me running shoes under ₹3,000');
        if (!(await bot(t, 'Here are 3 that match your budget:', 1100))) return;
        var row = el('x-cards', ''); var items = [['Air Runner', '₹2,499', 'Sizes 7 to 10', '#F26B4E,#E0A526'], ['Trail Pro', '₹2,899', 'Sizes 6 to 9', '#1D6FE0,#7B5CF0'], ['Daily Walk', '₹1,799', 'In stock', '#17A06F,#14B8D4']];
        for (var i = 0; i < items.length; i++) {
          if (!(await sleep(380, t))) return;
          var it = items[i], c = document.createElement('div'); c.className = 'x-pc';
          c.innerHTML = '<div class="im" style="background:linear-gradient(135deg,' + it[3] + ')">' + IC.shoe + '</div><div class="t"><b>' + it[0] + '</b>' + it[2] + '<em>' + it[1] + '</em><u>View product</u></div>';
          row.appendChild(c);
        }
        if (!(await sleep(900, t))) return;
        if (!(await bot(t, 'Want the link or a size check? Share your phone or email.', 1000))) return;
      },
      async function (t) {
        chip.textContent = 'Live from your store';
        el('x-m u', 'Where is order #1042? priya@example.com');
        if (!(await sleep(500, t))) return;
        var ck = el('x-check', '<span class="x-spin"></span>Checking your store live…');
        if (!(await sleep(1700, t))) return;
        ck.remove();
        el('x-ordc', '<div class="hd"><b>Order #1042</b><span>Shipped</span></div><div class="stp"><div class="d"><i></i>Placed</div><div class="d"><i></i>Packed</div><div class="d"><i></i>Shipped</div><div><i></i>Delivered</div></div><div class="it"><span>1 × Air Runner</span><a>Track shipment →</a></div>');
        if (!(await sleep(1000, t))) return;
        if (!(await bot(t, 'Your order has shipped. Tap the tracking link for live courier updates.', 1000))) return;
      },
      async function (t) {
        chip.textContent = 'Language detected: Hindi';
        el('x-m u', 'क्या यह नीले रंग में मिलेगा?');
        if (!(await bot(t, 'जी हाँ! यह नीले और काले रंग में उपलब्ध है।', 1100))) return;
        if (!(await sleep(1100, t))) return;
        chip.textContent = 'Language detected: Tamil';
        el('x-m u', 'இதன் விலை என்ன?');
        if (!(await bot(t, 'இதன் விலை ₹2,499.', 1100))) return;
        if (!(await sleep(900, t))) return;
        chip.textContent = 'Language detected: Hinglish';
        el('x-m u', 'Kya cash on delivery milega?');
        if (!(await bot(t, 'Haan, COD available hai. Pincode batayein, main check kar deta hoon.', 1100))) return;
      }
    ];
    var run = async function (i) {
      token++; var t = token; cur = i; body.innerHTML = '';
      tabs.forEach(function (b, k) {
        b.classList.remove('on'); var p = b.querySelector('.x-tprog i'); p.style.transition = 'none'; p.style.width = '0';
      });
      void show.offsetWidth;
      var tb = tabs[i]; tb.classList.add('on');
      var pg = tb.querySelector('.x-tprog i'); pg.style.transition = ''; tb.style.setProperty('--d', (DUR[i] / 1000) + 's'); pg.style.width = '100%';
      await scenes[i](t);
      if (t !== token) return;
      await sleep(Math.max(1200, 1800), t);
      if (t !== token || !visible) return;
      run((i + 1) % tabs.length);
    };
    tabs.forEach(function (b) { b.addEventListener('click', function () { run(+b.getAttribute('data-i')); }); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible && !started) { started = true; run(0); }
        else if (visible) run(cur);
        else token++;
      }, { threshold: 0.35 }).observe(show);
    } else { visible = true; run(0); }
    if (stage && phone && fine && !reduce) {
      stage.addEventListener('mousemove', function (e) {
        var r = stage.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        phone.style.transform = 'rotateY(' + (-12 + x * 16).toFixed(1) + 'deg) rotateX(' + (4 - y * 12).toFixed(1) + 'deg)';
      });
      stage.addEventListener('mouseleave', function () { phone.style.transform = ''; });
    }
  }

  if (window.lucide && lucide.createIcons) lucide.createIcons();
})();
