/* New Derme — comportamento: abertura em vídeo, header, menu, revelações e paralaxe sutil.
   Sem bibliotecas. O conteúdo está todo no HTML; este script só adiciona movimento. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isMobile = function () { return window.matchMedia('(max-width: 768px)').matches; };

  /* ---------- rede de segurança: se algo falhar, nada fica escondido ---------- */
  var safety = setTimeout(function () { doc.classList.add('force-visible'); }, 9000);

  /* ---------- abertura (vídeo) ---------- */
  var intro = document.getElementById('intro');
  var hero = document.getElementById('inicio');
  var video = document.getElementById('intro-video');
  var skip = document.getElementById('intro-skip');
  var finished = false;

  function finishIntro() {
    if (finished) return;
    finished = true;
    doc.classList.remove('lock');
    if (intro) {
      // o logo do hero já está sob o vídeo, na mesma posição do último quadro:
      // o vídeo se dissolve e o hero "surge" com o logo subindo e o conteúdo entrando.
      intro.classList.add('out');
    }
    setTimeout(function () { if (hero) hero.classList.add('is-ready'); }, intro ? 350 : 0);
    setTimeout(function () { doc.classList.add('intro-done'); }, intro ? 500 : 0);
    setTimeout(function () { if (intro && intro.parentNode) intro.parentNode.removeChild(intro); }, 1500);
  }

  if (!intro || reduce || !video) {
    if (intro && intro.parentNode) intro.parentNode.removeChild(intro);
    if (hero) hero.classList.add('is-ready');
    doc.classList.add('intro-done');
    finished = true;
  } else {
    doc.classList.add('lock');
    var fallback = setTimeout(finishIntro, 7500);
    var go = function () { clearTimeout(fallback); finishIntro(); };
    video.addEventListener('ended', go);
    video.addEventListener('error', go);
    video.addEventListener('timeupdate', function () {
      if (video.duration && video.currentTime >= video.duration - 0.12) go();
    });
    if (skip) skip.addEventListener('click', go);
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') go(); });
    var p = video.play();
    if (p && p.catch) p.catch(go); // autoplay bloqueado: segue direto para o site
  }

  /* ---------- header ---------- */
  var header = document.querySelector('.site-header');
  var onScrollHeader = function () { header.classList.toggle('scrolled', window.scrollY > 40); };
  onScrollHeader();

  /* ---------- menu móvel ---------- */
  var burger = document.querySelector('.hd-burger');
  var menu = document.getElementById('menu-mobile');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    if (open) { menu.removeAttribute('hidden'); doc.classList.add('lock'); }
    else { menu.setAttribute('hidden', ''); if (finished) doc.classList.remove('lock'); }
  }
  burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (ev) { if (ev.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { setMenu(false); burger.focus(); } });
  window.matchMedia('(min-width: 1040px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });

  /* ---------- revelações ---------- */
  var reveals = [].slice.call(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window && !reduce) {
    // Elementos com clip-path inicial totalmente fechado não "intersectam" no IntersectionObserver;
    // por isso observamos o contêiner pai e revelamos o filho quando o pai entra na tela.
    var groups = new Map();
    var cb = function (entries, obs) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        (groups.get(en.target) || []).forEach(function (el) { el.classList.add('in'); });
        obs.unobserve(en.target);
      });
    };
    var ioSelf = new IntersectionObserver(cb, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
    var ioParent = new IntersectionObserver(cb, { threshold: 0.12, rootMargin: '0px 0px -12% 0px' });
    reveals.forEach(function (el) {
      var clipped = /^(mask|iris|arch)/.test(el.getAttribute('data-reveal'));
      var t = clipped ? el.parentElement : el;
      if (!groups.has(t)) { groups.set(t, []); (clipped ? ioParent : ioSelf).observe(t); }
      groups.get(t).push(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- link ativo no menu ---------- */
  var links = [].slice.call(document.querySelectorAll('.hd-nav a'));
  var map = {};
  links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var a = map[en.target.id]; if (!a) return;
        if (en.isIntersecting) { links.forEach(function (l) { l.classList.remove('active'); l.removeAttribute('aria-current'); }); a.classList.add('active'); a.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* ---------- paralaxe sutil (só transform; só elementos visíveis) ---------- */
  var items = [].slice.call(document.querySelectorAll('[data-speed]')).map(function (el) {
    return { el: el, speed: parseFloat(el.getAttribute('data-speed')) || 0, vis: false };
  });
  if (!reduce && 'IntersectionObserver' in window) {
    var pio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        for (var i = 0; i < items.length; i++) if (items[i].el === en.target) { items[i].vis = en.isIntersecting; break; }
      });
      request();
    }, { rootMargin: '15% 0px 15% 0px' });
    items.forEach(function (it) { pio.observe(it.el); });
  }
  var ticking = false;
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  function update() {
    ticking = false;
    onScrollHeader();
    if (reduce) return;
    var vh = window.innerHeight, k = isMobile() ? 0.5 : 1;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it.vis) continue;
      var r = it.el.getBoundingClientRect();
      // posição de referência = layout sem transform (r.top inclui o --py atual; remove-se antes de calcular)
      var cur = parseFloat(it.el.style.getPropertyValue('--py')) || 0;
      var center = r.top - cur + r.height / 2;
      var y = (vh / 2 - center) * it.speed * k;
      var lim = vh * 0.35; if (y > lim) y = lim; if (y < -lim) y = -lim;
      it.el.style.setProperty('--py', y.toFixed(1) + 'px');
    }
  }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  request();

  window.addEventListener('load', function () { clearTimeout(safety); });
})();
