/* Recorrido guiado de Tiempo con Dios: una voz cuenta para qué es cada parte mientras la pantalla pasa sola y la ilumina.
   La primera vez en cada aparato arranca solo si el navegador deja sonar; si no, arranca con la voz
   en el primer toque. Después queda en el botón «Para qué es cada parte». Si el audio no carga, siguen los textos. */
(function () {
  var M = 'https://music.wixstatic.com/mp3/43ca3b_', K = 'habitat:recorrido';
  var $ = function (s) { return document.querySelector(s); };
  // h: solapa · a: audio · d: segundos · f: frases [desde, texto] · v: qué se ilumina [desde, ...selectores, del más preciso al más general]
  var P = [
    { t: 'Tiempo con Dios', h: 'tiempo', a: 'c41b8b39131e46fba544921bbfa55675', d: 12.52, arriba: 1, v: [[0, '.nt-hero .wrap'], [10.5, '.nt-nav']],
      f: [[0, 'Todo lo que hacemos nace de un lugar: estar con Jesús.'], [3.3, 'Antes de servir, antes de enseñar, antes de correr, Él nos llama a su presencia.'], [8.6, 'Por eso armamos Tiempo con Dios.'], [10.6, 'Te cuento para qué es cada parte.']] },
    { t: 'Tiempo', h: 'tiempo', a: '04d1fc8fea1e4353a39844a10c130461', d: 8.4, v: [[0, '.nt-nav a[href="#tiempo"]'], [1.4, '.tm-top', '#inTi']],
      f: [[0, 'En Tiempo apartás un rato y lo cuidás.'], [2.6, 'Lo que amamos tiene lugar en nuestro día, y la constancia, de a poco, forma el corazón.']] },
    { t: 'Devocional', h: 'devocional', a: '30378b1a2b8044fe8cc7f7ab6fbfe211', d: 6.78, v: [[0, '.nt-nav a[href="#devocional"]'], [1.4, '#inDe']],
      f: [[0, 'En Devocional tenés una palabra para empezar.'], [2.5, 'La fe viene por oír, y cada mañana necesitamos volver a escucharlo.']] },
    { t: 'Intercesión', h: 'intercesion', a: '1573e16f86484c92ac2ec1345ae27de7', d: 6.39, v: [[0, '.nt-nav a[href="#intercesion"]'], [1.4, '#inOr']],
      f: [[0, 'En Intercesión orás por tu barrio.'], [2.3, 'Cuando estamos cerca de Jesús, su amor por la gente se vuelve nuestro.']] },
    { t: 'Mi diario', h: 'diario', a: '39979ac2cfb9484b82848297d6dffc7c', d: 13.93, v: [[0, '.nt-nav a[href="#diario"]'], [1.6, '#inDiP .dj-h', '#inDiP'], [5.7, '#inDiP .dj-pq', '#inDiP']],
      f: [[0, 'Y en Mi diario escribís lo que Dios te habló hoy.'], [2.7, 'A la noche lo volvés a leer y lo pasás a tu cuaderno.'], [5.7, 'Es lo que dice el Salmo 1: meditar en su Palabra de día y de noche.'], [10.4, 'Lo que escribís y repasás se te queda en el corazón.']] },
    { t: 'Empezá hoy', h: 'tiempo', a: '60e570541c764ad0918fa7b349b9b611', d: 3.55, v: [[0, '#inTi [data-empezar]', '.tm-top', '#inTi']],
      f: [[0, 'Empezá hoy con 10 minutos.'], [1.8, 'Él ya te está esperando.']] }
  ];
  var IC = { pausa: '<path d="M9 5v14M15 5v14"/>', sigue: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>', ade: '<path d="M5 5l9 7-9 7zM18 5v14"/>', atr: '<path d="M19 5l-9 7 9 7zM6 5v14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>' };
  var svg = function (n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; };
  var corre = function () { try { return !!localStorage.getItem('habitat:corre'); } catch (e) { return false; } };
  var visto = function (v) { try { if (v) localStorage.setItem(K, '1'); return !!localStorage.getItem(K); } catch (e) { return true; } };
  var au = null, C = null, L = null, i = -1, on = false, mudo = false, base = 0, desde = 0, raf = 0, espera = 0, foco = null, ult = null, frase = '';

  function ir(h) { if (location.hash !== '#' + h) { history.replaceState(null, '', '#' + h); window.dispatchEvent(new HashChangeEvent('hashchange')); } }
  function armar() {
    foco = document.activeElement;
    L = document.createElement('div'); L.className = 'rc-l'; L.innerHTML = '<i></i>';
    C = document.createElement('section'); C.className = 'rc'; C.setAttribute('role', 'dialog'); C.setAttribute('aria-label', 'Recorrido por Tiempo con Dios');
    document.body.appendChild(L); document.body.appendChild(C); document.documentElement.classList.add('rc-on');
    document.addEventListener('keydown', tecla);
  }
  function tecla(e) { if (e.key === 'Escape') cerrar(); else if (i >= 0 && e.key === 'ArrowRight') paso(i + 1); else if (i > 0 && e.key === 'ArrowLeft') paso(i - 1); }
  function cerrar() {
    cancelAnimationFrame(raf); clearTimeout(espera); if (au) { au.pause(); au.onended = au.onerror = null; } on = false; i = -1; visto(1);
    if (C) { C.remove(); L.remove(); C = L = null; } document.documentElement.classList.remove('rc-on'); document.removeEventListener('keydown', tecla); if (foco && foco.focus) foco.focus({ preventScroll: true });
  }
  // ¿se puede sonar sin un toque? (pasa cuando ya venía usando la web)
  function arrancar() {
    if (!au) { au = new Audio(); au.preload = 'auto'; } au.src = M + P[0].a + '.mp3'; var q = au.play();
    if (q) q.then(function () { au.pause(); if (!C) empezar(); }, function () { if (!C) esperar(); }); else esperar();
  }
  // sin cartel: la página queda como siempre y el primer toque lo arranca. Los enlaces que salen de la página y el menú funcionan igual.
  function esperar() { document.documentElement.classList.add('rc-es'); document.addEventListener('click', toque, true); }
  function toque(e) {
    var a = e.target.closest('a[href]'); if ((a && a.getAttribute('href')[0] !== '#' && a.pathname !== location.pathname) || e.target.closest('.top,.ab,.lang-aviso,.foot')) return;
    dejar(); if (C || corre()) return; e.preventDefault(); e.stopPropagation(); empezar();
  }
  function dejar() { document.documentElement.classList.remove('rc-es'); document.removeEventListener('click', toque, true); }
  function empezar() {
    dejar(); if (!C) armar(); C.classList.remove('rc-inv'); visto(1);
    C.innerHTML = '<div class="rc-b" aria-hidden="true">' + P.map(function () { return '<i><b></b></i>'; }).join('') + '</div><button type="button" class="rc-x" data-x aria-label="Cerrar">' + svg('x') + '</button><h2 class="rc-t"></h2><p class="rc-f"></p><div class="rc-c"><button type="button" data-a aria-label="Anterior">' + svg('atr') + '</button><button type="button" class="rc-p" data-p aria-label="Pausar">' + svg('pausa') + '</button><button type="button" data-s aria-label="Siguiente">' + svg('ade') + '</button></div>';
    C.querySelector('[data-x]').onclick = cerrar; C.querySelector('[data-a]').onclick = function () { paso(Math.max(0, i - 1)); }; C.querySelector('[data-s]').onclick = function () { paso(i + 1); }; C.querySelector('[data-p]').onclick = function () { on ? pausar() : seguir(); };
    if (!au) { au = new Audio(); au.preload = 'auto'; }
    paso(0); cancelAnimationFrame(raf); raf = requestAnimationFrame(cuadro); C.querySelector('[data-p]').focus({ preventScroll: true });
  }
  function boton() { var b = C.querySelector('[data-p]'); b.innerHTML = svg(on ? 'pausa' : 'sigue'); b.setAttribute('aria-label', on ? 'Pausar' : 'Seguir'); }
  function tiempo() { if (!mudo) return au.currentTime; return base + (on ? (Date.now() - desde) / 1000 : 0); }
  function sinAudio() { if (mudo || !C) return; mudo = true; base = au.currentTime || 0; desde = Date.now(); }
  function pausar() { if (mudo) base = tiempo(); on = false; au.pause(); boton(); }
  function seguir() { on = true; desde = Date.now(); boton(); if (!mudo) { var p = au.play(); if (p) p.catch(function (e) { if (e.name === 'NotAllowedError') { on = false; if (C) boton(); } else if (e.name !== 'AbortError') sinAudio(); }); } }
  function paso(n) {
    clearTimeout(espera); if (n >= P.length) return fin();
    i = n; mudo = false; base = 0; frase = ''; ult = null; var p = P[i]; au.onended = null; au.onerror = sinAudio; au.src = M + p.a + '.mp3'; if (P[i + 1]) { var s = new Audio(); s.preload = 'auto'; s.src = M + P[i + 1].a + '.mp3'; }
    ir(p.h); if (p.arriba) window.scrollTo({ top: 0, behavior: 'smooth' }); else if (i === 1) subir();
    C.querySelector('.rc-t').textContent = p.t; C.querySelector('[data-a]').disabled = !i;
    C.querySelectorAll('.rc-b b').forEach(function (b, k) { b.style.transform = 'scaleX(' + (k < i ? 1 : 0) + ')'; });
    seguir();
  }
  function subir() { window.scrollTo({ top: $('.nt-hero').offsetHeight - $('.top').offsetHeight, behavior: 'smooth' }); }
  function fin() {
    on = false; i = P.length; au.pause(); C.classList.add('rc-inv'); C.innerHTML = '<h2>Él ya te está esperando</h2><button type="button" class="rc-ok" data-ok>Ir a mi tiempo</button><button type="button" class="rc-no" data-no>Ver de nuevo</button>';
    C.querySelector('[data-ok]').onclick = function () { cerrar(); ir('tiempo'); subir(); }; C.querySelector('[data-no]').onclick = function () { empezar(); };
  }
  function cuadro() {
    if (!C) return; raf = requestAnimationFrame(cuadro); var p = P[Math.min(i, P.length - 1)], t = i >= P.length ? 99 : tiempo(), f = p.f[0], v = p.v[0];
    p.f.forEach(function (x) { if (t >= x[0]) f = x; }); p.v.forEach(function (x) { if (t >= x[0]) v = x; });
    if (i < P.length) {
      if (f[1] !== frase) { frase = f[1]; var e = C.querySelector('.rc-f'); e.textContent = frase; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }
      C.querySelectorAll('.rc-b b')[i].style.transform = 'scaleX(' + Math.min(1, t / p.d) + ')';
      if (on && !espera && (t >= p.d || (!mudo && au.ended))) espera = setTimeout(function () { espera = 0; if (C && on) paso(i + 1); }, 450);
    }
    var el = null; for (var k = 1; k < v.length && !el; k++) { el = $(v[k]); if (el && !el.offsetHeight) el = null; }
    var g = L.firstChild; if (!el) { g.style.opacity = 0; return; }
    var r = el.getBoundingClientRect(), nav = $('.nt-nav').getBoundingClientRect(), enNav = el.closest('.nt-nav'), min = p.arriba && !enNav ? $('.top').offsetHeight + 6 : enNav ? 0 : nav.bottom + 8, max = C.getBoundingClientRect().top - 12, m = enNav ? 0 : 10;
    // lo que se nombra se acerca a la vista
    if (el !== ult) { ult = el; if (!enNav && !p.arriba && (r.top < min || Math.min(r.bottom, r.top + 200) > max)) window.scrollBy({ top: r.top - m - min - Math.max(0, (max - min - r.height - 2 * m) / 2), behavior: 'smooth' }); }
    var y = Math.max(min, r.top - m), b = Math.min(max, r.bottom + m), x = Math.max(6, r.left - m), w = Math.min(innerWidth - 6, r.right + m) - x;
    g.style.opacity = b - y > 20 ? 1 : 0; g.style.transform = 'translate(' + x + 'px,' + y + 'px)'; g.style.width = w + 'px'; g.style.height = Math.max(0, b - y) + 'px';
  }
  var bt = $('#ntR'); if (bt) bt.onclick = function () { if (corre()) { window.HabitatApp.toast('Terminá tu tiempo y después lo ves'); return; } empezar(); };
  // la primera vez arranca solo, si entró a Tiempo y no hay un tiempo en curso
  setTimeout(function solo() { if (document.hidden) { document.addEventListener('visibilitychange', function () { setTimeout(solo, 600); }, { once: true }); return; } if (!C && !visto() && !corre() && ['', '#tiempo'].indexOf(location.hash) >= 0 && !$('.ap-m')) arrancar(); }, 1200);
})();
