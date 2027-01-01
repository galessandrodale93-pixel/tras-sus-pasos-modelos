/* Recorrido guiado de Tiempo con Dios: una voz cuenta para qué es cada parte mientras la pantalla pasa sola y la ilumina,
   con la frase abajo como un subtítulo. No hay controles: las solapas siguen vivas (tocar una cuenta esa parte y su línea dorada marca
   el avance), tocar la pantalla pasa a la siguiente y el «Empezar» del final es el botón de verdad.
   La primera vez en cada aparato arranca solo. Los navegadores piden un toque para dejar sonar: hasta ese toque (o deslizar)
   va con los textos y dice «Tocá para escuchar». Después queda en «Para qué es cada parte». */
(function () {
  var M = 'https://music.wixstatic.com/mp3/43ca3b_', K = 'habitat:recorrido3';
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
  var corre = function () { try { return !!localStorage.getItem('habitat:corre'); } catch (e) { return false; } };
  var visto = function (v) { try { if (v) localStorage.setItem(K, '1'); return !!localStorage.getItem(K); } catch (e) { return true; } };
  // gesto: ya se puede sonar · mudo: el tiempo lo lleva el reloj y no el audio
  var au = null, C = null, L = null, i = -1, on = false, gesto = false, mudo = false, base = 0, desde = 0, raf = 0, espera = 0, vigia = 0, foco = null, frase = '', ult = null, x0 = null, ini = 0;

  function ir(h) { if (location.hash !== '#' + h) { history.replaceState(null, '', '#' + h); window.dispatchEvent(new HashChangeEvent('hashchange')); } }
  /* Instrumental de fondo: muy bajito, entra con la voz, da vueltas sin corte y se apaga de a poco. Si no carga, queda la voz sola. */
  var F = { url: M + 'f6631c9221a042e299fb3344fafc4257.mp3', vol: .18, x: null, g: null, n: null, datos: null };
  function fondoCargar() { if (!F.datos && window.fetch) F.datos = fetch(F.url).then(function (q) { if (!q.ok) throw 0; return q.arrayBuffer(); }).catch(function () { F.datos = null; return null; }); }
  function fondoSuena() {
    var X = window.AudioContext || window.webkitAudioContext; if (!X || F.n) return; fondoCargar();
    // en el iPhone en silencio el <audio> suena pero este fondo no, salvo que se pida modo reproducción
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try { if (!F.x) F.x = new X(); if (F.x.state !== 'running') F.x.resume(); } catch (e) { return; }
    var n = F.n = {}; Promise.resolve(F.buf || (F.datos && F.datos.then(function (d) { return d && new Promise(function (ok, no) { F.x.decodeAudioData(d.slice(0), ok, no); }); }))).then(function (b) {
      if (!b || F.n !== n || !C) return; F.buf = b; var t = F.x.currentTime, g = F.x.createGain(), o = F.x.createBufferSource();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(F.vol, t + 3); o.buffer = b; o.loop = true; o.loopStart = .06; o.loopEnd = b.duration - .06; o.connect(g); g.connect(F.x.destination); o.start(0, .06); n.o = o; n.g = g;
    }).catch(function () {});
  }
  function fondoApaga(s) {
    var n = F.n; F.n = null; if (!n || !n.o) return; var t = F.x.currentTime, v = n.g.gain.value;
    n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(v, t); n.g.gain.linearRampToValueAtTime(0, t + s); try { n.o.stop(t + s + .1); } catch (e) {}
  }
  function armar() {
    foco = document.activeElement;
    L = document.createElement('div'); L.className = 'rc-l'; L.innerHTML = '<i></i>';
    C = document.createElement('section'); C.className = 'rc'; C.setAttribute('role', 'dialog'); C.setAttribute('aria-label', 'Recorrido por Tiempo con Dios'); C.tabIndex = -1;
    C.innerHTML = '<button type="button" class="rc-x">Saltar</button><p class="rc-f"></p><button type="button" class="rc-so" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg><span>Tocá para escuchar</span></button>';
    document.body.appendChild(L); document.body.appendChild(C); document.documentElement.classList.add('rc-on');
    C.querySelector('.rc-x').onclick = cerrar; C.querySelector('.rc-so').onclick = sonar;
    L.addEventListener('touchstart', function (e) { x0 = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
    L.addEventListener('touchend', function (e) { e.preventDefault(); var t = e.changedTouches[0]; toque(t.clientX, x0 && Math.abs(t.clientX - x0[0]) + Math.abs(t.clientY - x0[1]) > 14, t.clientY); });
    L.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false });
    L.onclick = function (e) { toque(e.clientX, false, e.clientY); };
    $('.nt-nav').addEventListener('click', solapa, true);
    document.addEventListener('keydown', tecla); document.addEventListener('visibilitychange', oculta); C.focus({ preventScroll: true });
  }
  function toque(x, desliza, y) {
    var b = $('#inTi [data-empezar]'), q = i === P.length - 1 && b && b.getBoundingClientRect();
    if (q && !desliza && x > q.left && x < q.right && y > q.top && y < q.bottom) { cerrar(); b.click(); return; }
    var a = !desliza && [].filter.call(document.querySelectorAll('.nt-nav a'), function (e) { var c = e.getBoundingClientRect(); return x > c.left && x < c.right && y > c.top && y < c.bottom; })[0]; if (a) { parte(a.hash); return; }
    if (!gesto) sonar(); else if (!desliza) paso(i + 1);
  }
  function solapa(e) { var a = e.target.closest('a'); if (!a) return; e.preventDefault(); e.stopPropagation(); parte(a.hash); }
  function parte(h) { gesto = true; fondoSuena(); visto(1); aviso(); for (var k = 1; k < P.length - 1; k++) if ('#' + P[k].h === h) return paso(k); }
  function tecla(e) { if (e.key === 'Escape') cerrar(); else if (e.key === 'ArrowRight') paso(i + 1); else if (e.key === 'ArrowLeft') paso(Math.max(0, i - 1)); else if (e.key === ' ' && e.target === C) { e.preventDefault(); if (!gesto) sonar(); else on ? pausar() : seguir(); } }
  function oculta() { if (document.hidden) pausar(); else if (!on) seguir(); }
  function cerrar(final) {
    if (F.x && F.x.state === 'suspended') F.x.resume(); fondoApaga(final === true ? 3.5 : 1);
    cancelAnimationFrame(raf); clearTimeout(espera); clearTimeout(vigia); espera = 0; on = false; i = -1; visto(1); if (au) { au.onerror = null; au.pause(); }
    $('.nt-nav').removeEventListener('click', solapa, true); document.documentElement.classList.remove('rc-n'); $('.nt-nav').style.removeProperty('--av'); document.removeEventListener('keydown', tecla); document.removeEventListener('visibilitychange', oculta); document.documentElement.classList.remove('rc-on');
    var c = C, l = L; C = L = null; if (c) { c.classList.add('sale'); l.classList.add('sale'); setTimeout(function () { c.remove(); l.remove(); }, 450); } if (foco && foco.focus) foco.focus({ preventScroll: true });
  }
  function empezar(solo) {
    if (C) return; gesto = solo !== true;
    // si entró directo a una parte (por ejemplo desde un mail), empieza por esa
    ini = 0; if (!gesto) for (var k = 2; k < P.length - 1; k++) if (location.hash === '#' + P[k].h) ini = k; armar(); if (!au) { au = new Audio(); au.preload = 'auto'; }
    fondoCargar(); if (gesto) fondoSuena(); paso(ini); raf = requestAnimationFrame(cuadro);
  }
  function aviso() { if (C) C.querySelector('.rc-so').hidden = gesto; }
  // el navegador pide un toque para sonar: sigue con los textos
  function callar() { if (!C || (mudo && !gesto)) return; gesto = false; fondoApaga(.2); au.pause(); mudo = true; base = 0; desde = Date.now(); aviso(); }
  function sonar() { if (gesto || !C) return; gesto = true; fondoSuena(); visto(1); aviso(); paso(i < 2 ? 0 : i === ini + 1 && ini ? ini : i); }
  function tiempo() { return mudo ? base + (on ? (Date.now() - desde) / 1000 : 0) : au.currentTime; }
  function sinAudio() { if (mudo || !C) return; mudo = true; base = au.currentTime || 0; desde = Date.now(); }
  function pausar() { if (!on) return; if (F.x && F.n) F.x.suspend(); if (mudo) base = tiempo(); on = false; au.pause(); }
  function seguir() { on = true; desde = Date.now(); if (F.x && F.n) F.x.resume(); if (!mudo) { var p = au.play(); if (p) p.catch(function (e) { if (e.name === 'NotAllowedError') callar(); else if (e.name !== 'AbortError') sinAudio(); }); } }
  function paso(n) {
    clearTimeout(espera); clearTimeout(vigia); espera = 0; if (n >= P.length) return cerrar(true);
    var p = P[n], callada = i >= 0 && !gesto; i = n; mudo = callada; base = 0; frase = ''; ult = null;
    au.pause(); au.onerror = sinAudio; if (!callada) au.src = M + p.a + '.mp3'; if (gesto && P[n + 1]) { var s = new Audio(); s.preload = 'auto'; s.src = M + P[n + 1].a + '.mp3'; }
    ir(p.h); if (p.arriba) window.scrollTo({ top: 0, behavior: 'smooth' }); else if (n) { var c = $('.nt-nav').getBoundingClientRect().top; if (n === 1 || c > $('.top').offsetHeight + 4) solapas(); } document.documentElement.classList.toggle('rc-n', !p.arriba);
    seguir();
    // hay teléfonos que no avisan que frenaron el sonido; y si la conexión no lo trae, siguen los textos
    vigia = setTimeout(function () { if (C && on && !mudo && !au.currentTime) gesto ? sinAudio() : callar(); }, gesto ? 5000 : 900);
  }
  function solapas() { window.scrollTo({ top: window.HabitatApp.panel(), behavior: 'smooth' }); }
  function cuadro() {
    if (!C) return; raf = requestAnimationFrame(cuadro); var p = P[i], t = tiempo(), f = p.f[0], v = p.v[0];
    p.f.forEach(function (x) { if (t >= x[0]) f = x; }); p.v.forEach(function (x) { if (t >= x[0]) v = x; });
    var e = C.querySelector('.rc-f'); if (f[1] !== frase) { frase = f[1]; e.textContent = frase; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }
    $('.nt-nav').style.setProperty('--av', p.arriba ? 0 : Math.min(1, t / p.d));
    if (p.arriba && v !== p.v[0] && !document.documentElement.classList.contains('rc-n')) { document.documentElement.classList.add('rc-n'); solapas(); }
    if (on && !espera && (t >= p.d || (!mudo && au.ended))) espera = setTimeout(function () { espera = 0; if (C && on) paso(i + 1); }, 450);
    var el = null; for (var k = 1; k < v.length && !el; k++) { el = $(v[k]); if (el && !el.offsetHeight) el = null; }
    var g = L.firstChild; if (!el) { g.style.opacity = 0; L.classList.add('os'); return; }
    var r = el.getBoundingClientRect(), nav = $('.nt-nav').getBoundingClientRect(), enNav = el.closest('.nt-nav'), min = p.arriba && !enNav ? $('.top').offsetHeight + 6 : enNav ? 0 : nav.bottom + 8, max = e.getBoundingClientRect().top - 26, m = enNav || p.arriba ? 0 : 10;
    // lo que se nombra se acerca a la vista
    if (el !== ult) { ult = el; if (!enNav && !p.arriba && (r.top < min || Math.min(r.bottom, r.top + 200) > max)) window.scrollBy({ top: r.top - m - min - Math.max(0, (max - min - r.height - 2 * m) / 2), behavior: 'smooth' }); }
    var y = Math.max(min, r.top - m), b = Math.min(max, r.bottom + m), x = Math.max(6, r.left - m), w = Math.min(innerWidth - 6, r.right + m) - x;
    g.style.opacity = b - y > 20 ? 1 : 0; L.classList.toggle('os', b - y <= 20); g.style.transform = 'translate(' + x + 'px,' + y + 'px)'; g.style.width = w + 'px'; g.style.height = Math.max(0, b - y) + 'px';
  }
  document.querySelectorAll('[data-recorrido]').forEach(function (bt) { bt.onclick = function () { if (corre()) { window.HabitatApp.toast('Terminá tu tiempo y después lo ves'); return; } empezar(); }; });
  // la primera vez arranca solo, salvo que haya un tiempo en curso o venga de la biblioteca a escribir
  setTimeout(function solo() { if (document.hidden) { document.addEventListener('visibilitychange', function () { setTimeout(solo, 600); }, { once: true }); return; } if (!window.HabitatLlega && !C && !visto() && !corre() && !$('.ap-m')) empezar(true); }, 900);
})();
