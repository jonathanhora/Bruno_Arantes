/* Bruno Arantes — interações do site */
(function () {
  // Menu no celular
  var menuBtn = document.querySelector('.menu-btn');
  var menu = document.getElementById('menu');
  if (menuBtn && menu) {
    var setMenu = function (open) {
      menu.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    };
    menuBtn.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  // Resultados: faixa contínua. Duplica os cards para o loop não ter emenda
  // e ajusta a duração à largura, para a velocidade ser a mesma em qualquer tela.
  var marquee = document.getElementById('marquee');
  var rail = document.getElementById('rail');
  if (marquee && rail) {
    var originals = [].slice.call(rail.children);
    originals.forEach(function (card) {
      var c = card.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('img').forEach(function (im) { im.alt = ''; });
      rail.appendChild(c);
    });
    var SPEED = 48; // px por segundo
    var setDur = function () { rail.style.setProperty('--dur', (rail.scrollWidth / 2 / SPEED) + 's'); };
    setDur();
    window.addEventListener('resize', setDur);
    window.addEventListener('load', setDur);
    // toque: pausa enquanto o dedo está na faixa
    marquee.addEventListener('touchstart', function () { marquee.classList.add('is-held'); }, { passive: true });
    marquee.addEventListener('touchend', function () { marquee.classList.remove('is-held'); });
    marquee.addEventListener('touchcancel', function () { marquee.classList.remove('is-held'); });
  }
})();

/* Palavra que alterna no título: sai letra por letra para cima e a nova sobe de baixo.
   Pausa fora da tela e com a aba oculta, e fica parada com movimento reduzido. */
(function () {
  var word = document.querySelector('.rot-word');
  var art = document.querySelector('.art');
  var title = document.querySelector('.hero-title');
  if (!word || !art) return;
  var items = [
    ['shape', 'o seu'],
    ['ganho de massa', 'o seu'],
    ['definição', 'a sua'],
    ['rendimento', 'o seu']
  ];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var i = 0, timer = null, visible = true, HOLD = 2200, STAG = 28;

  function letters(text, cls) {
    word.textContent = '';
    text.split('').forEach(function (c, k) {
      var s = document.createElement('span');
      s.className = 'ch' + (cls ? ' ' + cls : '');
      s.textContent = c;
      s.style.animationDelay = (k * STAG) + 'ms';
      word.appendChild(s);
    });
  }
  letters(items[0][0]);

  function swap() {
    var next = items[(i + 1) % items.length];
    var chs = word.querySelectorAll('.ch');
    chs.forEach(function (s, k) { s.classList.add('out'); s.style.animationDelay = (k * 14) + 'ms'; });
    var outTime = 260 + chs.length * 14;
    setTimeout(function () {
      i = (i + 1) % items.length;
      if (art.textContent !== next[1]) {
        art.textContent = next[1];
        art.classList.remove('swap'); void art.offsetWidth; art.classList.add('swap');
      }
      letters(next[0], 'in');
      title.setAttribute('aria-label', 'O plano que falta para ' + next[1] + ' ' + next[0]);
      schedule(HOLD + next[0].length * STAG);
    }, outTime);
  }
  function schedule(d) {
    clearTimeout(timer);
    if (visible && !document.hidden && !reduce) timer = setTimeout(swap, d);
  }
  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible) schedule(1200); else clearTimeout(timer);
  }).observe(word);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) clearTimeout(timer); else schedule(1200);
  });
})();

/* Etapas: um único plano que evolui conforme a etapa no centro da tela.
   Títulos: entram uma vez, com um leve fade, quando aparecem. */
(function () {
  var steps = [].slice.call(document.querySelectorAll('.step'));
  var evo = document.querySelector('.evo-stage .evo');
  var bgs = [].slice.call(document.querySelectorAll('.evo-bg'));
  // no celular, cada etapa recebe uma cópia do plano já no estado daquela etapa
  if (evo) {
    document.querySelectorAll('.step-evo').forEach(function (slot) {
      var c = evo.cloneNode(true);
      c.setAttribute('data-state', slot.getAttribute('data-state'));
      slot.appendChild(c);
    });
  }
  function setStep(n) {
    steps.forEach(function (s) { s.classList.toggle('is-on', s.dataset.step === n); });
    bgs.forEach(function (b) { b.classList.toggle('is-on', b.dataset.step === n); });
    if (evo) evo.setAttribute('data-state', n);
  }
  if (steps.length) {
    setStep('1');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) setStep(e.target.dataset.step); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function (s) { io.observe(s); });
  }
  // filhos de .stagger entram em sequência
  document.querySelectorAll('.stagger').forEach(function (g) {
    [].slice.call(g.children).forEach(function (el, i) { el.style.setProperty('--i', i); });
  });
  var rev = [].slice.call(document.querySelectorAll('.reveal, .stagger, .reveal-img'));
  if (!('IntersectionObserver' in window)) { rev.forEach(function (r) { r.classList.add('is-in'); }); return; }
  var ro = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); ro.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  rev.forEach(function (r) { ro.observe(r); });
})();

/* Header: fundo ao rolar, recolhe ao descer e volta ao subir,
   marca a seção atual e o logo leva de volta ao topo. */
(function () {
  var nav = document.getElementById('nav');
  if (!nav) return;
  var menu = document.getElementById('menu');
  var lastY = window.scrollY, ticking = false;
  function update() {
    ticking = false;
    var y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 8);
    var open = menu && menu.classList.contains('is-open');
    if (!open && y > 480 && y > lastY + 4) nav.classList.add('is-hidden');
    else if (y < lastY - 4 || y <= 480) nav.classList.remove('is-hidden');
    lastY = y;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();

  // logo: rolagem suave até a hero
  var brand = nav.querySelector('.brand');
  brand.addEventListener('click', function (e) {
    e.preventDefault();
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    if (menu) menu.classList.remove('is-open');
    history.replaceState(null, '', location.pathname);
  });

  // seção atual destacada no menu
  var links = [].slice.call(nav.querySelectorAll('.nav-links a'));
  var map = {};
  links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
  var spy = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.remove('is-current'); a.removeAttribute('aria-current'); });
      var a = map[e.target.id];
      if (a) { a.classList.add('is-current'); a.setAttribute('aria-current', 'true'); }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['inicio', 'como-funciona', 'resultados', 'sobre', 'duvidas'].forEach(function (id) {
    var el = document.getElementById(id); if (el) spy.observe(el);
  });
})();

/* Mobile: etapas entram uma a uma, o plano de cada etapa evolui a partir
   do estado anterior quando aparece, botões amarelos brilham uma vez e a
   foto da chamada final aparece com leve zoom. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  var mobile = window.matchMedia('(max-width: 900px)').matches;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!mobile || reduce) {
    document.querySelectorAll('.step').forEach(function (s) { s.classList.add('is-seen'); });
    var fi = document.querySelector('.final-img'); if (fi) fi.classList.add('is-in');
    return;
  }
  var once = function (els, opts, fn) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); } });
    }, opts);
    els.forEach(function (el) { io.observe(el); });
  };
  once([].slice.call(document.querySelectorAll('.step')), { rootMargin: '0px 0px -12% 0px' }, function (el) { el.classList.add('is-seen'); });

  // plano de cada etapa: começa no estado anterior e avança ao aparecer
  var plans = [].slice.call(document.querySelectorAll('.step-evo .evo'));
  plans.forEach(function (p) {
    var n = parseInt(p.getAttribute('data-state'), 10);
    p.dataset.target = n;
    if (n > 1) p.setAttribute('data-state', String(n - 1));
  });
  once(plans, { threshold: 0.45 }, function (p) {
    setTimeout(function () { p.setAttribute('data-state', p.dataset.target); }, 350);
  });

  once([].slice.call(document.querySelectorAll('.btn-primary')), { threshold: 0.9 }, function (b) { b.classList.add('shine'); });
  var fimg = document.querySelector('.final-img');
  if (fimg) once([fimg], { threshold: 0.2 }, function (el) { el.classList.add('is-in'); });
})();
