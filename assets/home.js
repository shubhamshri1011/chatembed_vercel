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
    var run = function () {
      var s = S[idx % S.length]; idx++;
      if (tag) tag.textContent = s.l;
      chat.innerHTML = '';
      setTimeout(function () {
        add('u', s.q);
        var t = typing();
        setTimeout(function () {
          t.remove(); add('b', s.a);
          setTimeout(run, reduce ? 1e9 : 4800);
        }, 1300);
      }, 500);
    };
    run();
  }

  // Copy snippet
  var cp = document.getElementById('xCopy');
  if (cp) cp.addEventListener('click', function () {
    var txt = document.getElementById('xSnippet').innerText;
    var done = function () { cp.textContent = 'Copied'; setTimeout(function () { cp.textContent = 'Copy'; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, done); else done();
  });

  if (window.lucide && lucide.createIcons) lucide.createIcons();
})();
