/* App de Habitat · pantallas Hoy, Intimidad y Yo. */
(function () {
  var $ = function (i) { return document.getElementById(i); }, T = window.HabitatTiempo, O = window.HabitatOrar, A = window.HabitatAuth, D = window.CampusData, X = window.CampusExtra, esc = X.esc, tt;
  // versículo del día: [libro, capítulo, versículo desde, hasta, cita]
  var VD = [[19, 27, 4, 4, 'Salmos 27:4'], [43, 15, 5, 5, 'Juan 15:5'], [19, 26, 8, 8, 'Salmos 26:8'], [45, 8, 38, 39, 'Romanos 8:38-39'], [23, 40, 31, 31, 'Isaías 40:31'], [19, 63, 1, 1, 'Salmos 63:1'], [40, 6, 33, 33, 'Mateo 6:33'], [66, 22, 17, 17, 'Apocalipsis 22:17'], [19, 16, 11, 11, 'Salmos 16:11'], [50, 4, 6, 7, 'Filipenses 4:6-7'], [35, 2, 14, 14, 'Habacuc 2:14'], [19, 42, 1, 1, 'Salmos 42:1'], [24, 29, 13, 13, 'Jeremías 29:13'], [58, 12, 2, 2, 'Hebreos 12:2'], [19, 84, 10, 10, 'Salmos 84:10'], [47, 3, 18, 18, '2 Corintios 3:18'], [25, 3, 22, 23, 'Lamentaciones 3:22-23'], [43, 17, 3, 3, 'Juan 17:3'], [19, 46, 10, 10, 'Salmos 46:10'], [49, 3, 20, 21, 'Efesios 3:20-21'], [59, 4, 8, 8, 'Santiago 4:8']];
  window.HabitatApp = {
    toast: function (t) { var e = $('apT'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { e.classList.remove('on'); }, 2600); },
    corriendo: function () { location.hash = '#intimidad'; ir(); }
  };
  function tiempoHoy() { var c = T.corre(), h = T.hoy() + (c ? T.seg(c) : 0); $('hyT').textContent = h ? T.dura(h) : 'Un rato con Él'; $('hyTs').textContent = c ? (c.pausa ? 'En pausa' : 'En curso') : 'Tu tiempo con Dios hoy'; $('hyTb').textContent = c ? 'Ver' : 'Empezar'; }
  function oracion() { var h = O.hoy(); $('hyO').textContent = h.t; $('hyOq').textContent = h.q; }
  function ir() {
    var h = location.hash.slice(1), v = /^(intimidad|tiempo|orar|estadisticas)$/.test(h) ? 'vIn' : h === 'yo' ? 'vYo' : 'vHoy';
    ['vHoy', 'vIn', 'vYo'].forEach(function (x) { $(x).hidden = x !== v; }); T.soltar();
    if (v === 'vIn') { if (h === 'tiempo') h = 'intimidad'; document.querySelectorAll('.in-t a').forEach(function (a) { if (a.hash === '#' + h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); $('inTi').hidden = h === 'orar'; $('inOr').hidden = h !== 'orar'; if (h === 'orar') O.montar($('inOr')); else T.montar($('inTi'), h); }
    if (v === 'vHoy') { tiempoHoy(); oracion(); }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', ir);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !$('vHoy').hidden) { hoy(); tiempoHoy(); oracion(); } });

  var fechaPuesta = '';
  function hoy() {
    var d = new Date(), f = d.toDateString(), h = d.getHours(); if (f === fechaPuesta) return; fechaPuesta = f;
    var t = d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }); $('hyF').textContent = t[0].toUpperCase() + t.slice(1);
    $('hyS').textContent = h < 13 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
    var v = VD[O.nDia() % VD.length]; O.pasaje(v).then(function (x) { $('hyV').textContent = x; $('hyC').textContent = v[4]; }).catch(function () { $('hyV').textContent = 'Conectate a internet para ver el versículo de hoy.'; });
  }
  $('hyX').onclick = function () { var t = '«' + $('hyV').textContent + '» ' + $('hyC').textContent; if (!$('hyC').textContent) return; if (navigator.share) navigator.share({ text: t + '\n\nhabitat-cfm.org' }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { window.HabitatApp.toast('Versículo copiado'); }); };

  function fila(href, t, s, fuera) { return '<a class="hy-r" href="' + href + '"' + (fuera ? ' target="_blank" rel="noopener"' : '') + '><div class="tx"><b>' + t + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</div></a>'; }
  function yo(me) {
    $('yoL').innerHTML = me ? fila('/perfil.html', esc((me.first + ' ' + me.last).trim() || 'Mi perfil'), esc(me.email)) + fila('/diario.html', 'Mi diario espiritual', 'Lo que Dios te habló') + fila('/campus.html#agenda', 'Agenda y avisos', 'Clases, Zarza y Selah') + fila('/examen.html?f=2jBrpM', 'Entregar un TP', '') : '<section class="ap-v"><p>Entrá con tu cuenta para ver tus cursos, tu diario y tu agenda.</p><a class="ap-b big" href="/ingresar.html?ret=/app.html">Ingresar</a></section>';
    $('yoL').innerHTML += fila('/kids-hero.html', 'Kids &amp; Hero', 'El juego sobre la vida de Jesús') + fila('/ubicacion.html', 'Cómo llegar', 'Av. Juan Bautista Justo 8177, CABA') + fila('https://wa.me/5491171637995', 'Escribinos por WhatsApp', '', true) + fila('/privacidad.html', 'Privacidad', '') + (me ? '<button type="button" class="ap-t" id="yoS">Cerrar sesión</button>' : '');
    if (me) $('yoS').onclick = function () { A.logout(); };
  }
  async function cuenta() {
    if (!A.loggedIn()) { yo(null); $('hyCu').innerHTML = '<h2>Tus cursos</h2>' + fila('/ingresar.html?ret=/app.html', 'Ingresar al Campus', 'Seguí tus clases donde las dejaste'); return; }
    yo({ first: 'Mi', last: 'perfil', email: '' });
    $('hyCu').innerHTML = '<h2>Seguí tu curso</h2><p class="ap-v">Cargando…</p>';
    try {
      var me = await D.me(); yo(me); if (me.first) $('hyS').textContent += ', ' + me.first;
      var P = (await D.participations(me.id)).sort(function (a, b) { return String(b.lastActivityDate || b.createdDate || '').localeCompare(String(a.lastActivityDate || a.createdDate || '')); });
      var G = (await Promise.all(P.map(function (p) { return D.program(p.programId).then(function (g) { return { p: p, g: g }; }).catch(function () { return null; }); }))).filter(Boolean), tit = function (x) { return x.g.description && x.g.description.title || 'Curso'; };
      $('hyCu').innerHTML = G.length ? '<h2>Seguí tu curso</h2>' + G.slice(0, 2).map(function (x) { var im = x.g.description && x.g.description.image && x.g.description.image.id; return '<a class="hy-r" href="/clase.html?p=' + esc(x.g.id) + '">' + (im ? '<img alt="" loading="lazy" src="' + D.img(im, 168, 112) + '">' : '') + '<div class="tx"><b>' + esc(tit(x)) + '</b><small>Continuar</small></div></a>'; }).join('') : '';
      var L = (await X.agenda(G.map(function (x) { return x.g.id; }), G.map(tit))).filter(function (e) { return !/aviso/i.test(e.tipo || '') && (e.end || e.ini).getTime() > Date.now(); }).slice(0, 3);
      $('hyAg').innerHTML = L.length ? '<h2>Lo que viene</h2>' + L.map(function (e) { var f = X.fecha(e.ini).split(' '); return '<a class="hy-r" href="/campus.html#agenda"><div class="d">' + e.ini.getDate() + '<small>' + f[2] + '</small></div><div class="tx"><b>' + esc(e.title) + '</b><small>' + esc(e.tipo || '') + ' · ' + f[0] + ' ' + X.hora(e.ini) + ' h</small></div></a>'; }).join('') : '';
    } catch (e) { $('hyCu').innerHTML = '<h2>Tus cursos</h2>' + fila('/campus.html', 'Abrir el Campus', navigator.onLine ? 'No pudimos traer tus cursos. Probá desde acá.' : 'Necesitás internet para ver tus clases'); }
  }
  hoy(); ir(); cuenta();
})();
