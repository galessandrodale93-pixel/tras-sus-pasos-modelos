/* Panel «Juego»: estadísticas de Kids & Hero para la dirección (cuánto juegan, a qué hora, por dónde arrancan, qué hacen, con quién y el pase). */
(function () {
  var A = window.HabitatAuth;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(n) { return (Number(n) || 0).toLocaleString('es-AR'); }
  function pct(a, b) { return b ? Math.round(a / b * 100) + '%' : '–'; }
  function hs(h) { h = Number(h) || 0; if (h < 1) return Math.round(h * 60) + ' min'; if (h < 48) return (Math.round(h * 10) / 10).toString().replace('.', ',') + ' h'; return Math.round(h / 24) + ' días'; }
  function mins(m) { m = Number(m) || 0; return m < 60 ? (Math.round(m * 10) / 10).toString().replace('.', ',') + ' min' : hs(m / 60); }
  async function token() { await A.api('GET', '/members/v1/members/my'); try { return JSON.parse(localStorage.getItem('habitat:mtok')).a; } catch (e) { return ''; } }
  var F = { dias: 30, tester: false }, ME = null;

  function kpi(v, l, s) { return '<div class="kj-kpi"><b>' + v + '</b><span>' + esc(l) + '</span>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</div>'; }
  function card(t, sub, inner) { return '<section class="kj-card"><h3>' + esc(t) + '</h3>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + inner + '</section>'; }
  var G = window.KhGraf;
  var ETAPA_ORDEN = ['Nacimiento', 'Infancia', 'Bautismo', 'Galilea', 'Milagros', 'Parábolas', 'Jerusalén', 'La cruz', 'Resurrección'];
  var NIVEL_ORDEN = ['1', '2', '3', '4', '5-9', '10-19', '20+'];
  function dispNom(k) { return k === 'pc' ? 'Computadora' : k === 'celular' ? 'Celular o tablet' : k; }
  function fpsEstado(v) { return v < 20 ? 'lento' : v < 30 ? 'justo' : 'bien'; }

  function render(D) {
    var R = D.resumen, P = D.pase;
    var out = '<div class="kj-kpis">' +
      kpi(num(R.jugadores), 'Jugadores', R.conCuenta + ' con cuenta') +
      kpi(num(R.sesiones), 'Sesiones', R.sesPorJugador.toString().replace('.', ',') + ' por jugador') +
      kpi(hs(R.horas), 'Tiempo total jugado', '') +
      kpi(mins(R.minProm), 'Por sesión, en promedio', 'la mitad juega menos de ' + mins(R.minMed)) +
      kpi(hs(R.horasJugadorMed), 'Juego acumulado (mediana)', 'por jugador, desde que empezó') +
      kpi(pct(R.vuelven, R.jugadores), 'Vuelven otro día', R.diasProm.toString().replace('.', ',') + ' días distintos en promedio') +
      kpi(pct(R.conAmigos, R.sesiones), 'Sesiones con amigos', R.amigosMax ? 'hasta ' + R.amigosMax + ' en una sala' : 'en una sala') +
      kpi(pct(R.hero, R.sesiones), 'Hero', pct(R.kids, R.sesiones) + ' Kids') + '</div>';

    /* cuándo juegan: la semana arranca el lunes */
    var DN = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'], semana = [1, 2, 3, 4, 5, 6, 0];
    out += '<div class="kj-grid">' +
      card('A qué hora juegan', 'Minutos jugados en cada hora del día (hora de Argentina). En dorado, la hora con más juego.',
        G.cols({ titulo: 'Minutos jugados por hora', values: D.horas, names: D.horas.map(function (_, i) { return i + ' a ' + (i + 1) + ' h'; }), ticks: D.horas.map(function (_, i) { return i % 3 ? '' : i + ' h'; }), fmt: mins, corto: function (v) { return Math.round(v) + ' min'; }, unidad: 'Minutos' })) +
      card('Qué días juegan', 'Minutos jugados por día de la semana.',
        G.cols({ titulo: 'Minutos jugados por día de la semana', values: semana.map(function (i) { return D.dias[i]; }), names: semana.map(function (i) { return DN[i]; }), ticks: semana.map(function (i) { return DN[i].slice(0, 3); }), fmt: mins, corto: function (v) { return Math.round(v) + ''; }, todas: true, unidad: 'Minutos' })) +
      card('Día a día', 'Sesiones y jugadores distintos de cada día, también los días que nadie jugó.',
        G.area({ titulo: 'Sesiones y jugadores por día', fechas: D.fechas, hasta: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), series: [{ n: 'Sesiones', i: 1, c: '#2f7a4f' }, { n: 'Jugadores', i: 2, c: '#c08a2e' }], pico: 'sesiones' })) +
      '</div>';

    var emb = D.embudo || [], ini = emb.length ? emb[0][1] : 0;
    var nv = {}; (D.niveles || []).forEach(function (x) { nv[x[0]] = x[1]; });
    var nivK = NIVEL_ORDEN.filter(function (k, i) { return nv[k] || i < 4; });
    out += '<div class="kj-grid">' +
      card('Hasta dónde llegan', 'Jugadores que llegaron a cada etapa. Al lado del nombre, qué parte del total llegó.',
        G.barras({ filas: emb.map(function (x) { return [x[0], x[1], ini ? Math.round(x[1] / ini * 100) + '%' : '']; }), max: ini || 1 })) +
      card('Niveles', 'Cuántos jugadores llegaron a cada nivel (el más alto de cada uno).',
        G.cols({ titulo: 'Jugadores por nivel', values: nivK.map(function (k) { return nv[k] || 0; }), names: nivK.map(function (k) { return 'Nivel ' + k; }), ticks: nivK, fmt: function (v) { return num(v) + (v === 1 ? ' jugador' : ' jugadores'); }, corto: num, todas: true, unidad: 'Jugadores', tick: num })) +
      card('El cierre del pase', 'Quienes llegaron a las 6 horas gratis o terminaron la etapa 6, y qué hicieron después.',
        (!P.llegaron ? '<p class="kj-none">Todavía nadie llegó al cierre del pase en este período.</p>' :
        '<div class="kj-big"><div><b>' + num(P.llegaron) + '</b><span>llegaron al cierre</span></div><div><b>' + num(P.pagaron) + '</b><span>pagaron (' + pct(P.pagaron, P.llegaron) + ')</span></div><div><b>' + (P.pagaron ? hs(P.horasHastaPagarMed) : '–') + '</b><span>tardan en pagar (mediana)</span></div><div><b>' + num(P.pagaronEn24h) + '</b><span>pagaron el mismo día</span></div><div><b>' + num(P.dejaron) + '</b><span>no volvieron en 7 días</span></div><div><b>' + num(P.esperando) + '</b><span>volvieron hace poco, sin pagar</span></div><div><b>' + String(P.vistasProm).replace('.', ',') + '</b><span>veces que ven el cartel</span></div></div>')) +
      '</div>';

    out += '<div class="kj-grid">' +
      card('Por dónde arrancan', 'Etapa de la primera sesión de cada jugador.', G.barras({ filas: D.arranque.etapa })) +
      card('El primer lugar que visitan', 'Primer escenario al que se acercan en su primera sesión.', G.barras({ filas: D.arranque.lugar })) +
      card('Lugares más visitados', 'Sesiones en las que se acercaron a cada escenario.', G.barras({ filas: D.lugares })) +
      '</div>';

    out += '<div class="kj-grid">' +
      card('Misiones cumplidas', 'Las que más hacen.', G.barras({ filas: D.misiones })) +
      card('Minijuegos', 'Veces que jugaron cada uno.', G.barras({ filas: D.juegos })) +
      card('Desafíos aprobados', 'Por etapa.', G.barras({ filas: (D.examenes || []).slice().sort(function (a, b) { return ETAPA_ORDEN.indexOf(a[0]) - ETAPA_ORDEN.indexOf(b[0]); }) })) +
      '</div>';

    var A = D.aparatos || {}, disp = A.disp || [];
    var fps = Object.keys(A.fps || {}).map(function (k) { return [dispNom(k), A.fps[k]]; });
    out += '<div class="kj-grid">' +
      card('Desde dónde juegan', 'Sesiones según el sistema del aparato.',
        G.donut({ titulo: 'Sesiones por sistema', partes: A.so || [], unidad: 'sesiones', pie: disp.map(function (x) { return num(x[1]) + ' desde ' + (x[0] === 'pc' ? 'la compu' : x[0] === 'celular' ? 'el celular o la tablet' : x[0]); }).join(' · ') })) +
      card('Hero y Kids', 'Sesiones de cada rama.',
        G.donut({ titulo: 'Sesiones de Hero y de Kids', partes: [['Hero', R.hero], ['Kids', R.kids]], unidad: 'sesiones' })) +
      card('Cómo les anda', 'Cuadros por segundo de cada tipo de aparato (la mitad de las sesiones anda por debajo de este número).',
        G.barras({ filas: fps, fmt: function (v) { return v + ' fps'; }, ref: { v: 20, t: 'Línea: 20 fps. Por debajo se siente lento; desde 30 anda bien.' }, estado: fpsEstado }) +
        ((A.calidad || []).length ? '<p class="kg-pie">Calidad gráfica que elige el juego: ' + esc(A.calidad.map(function (x) { return x[0] + ' ' + pct(x[1], R.sesiones); }).join(' · ')) + '</p>' : '')) +
      '</div>';

    var M = D.modelos || [];
    var ap = !M.length ? '<p class="kj-none">Todavía no hay datos de aparatos (se juntan solos desde esta versión del juego).</p>' :
      '<div class="kj-ap"><div class="kj-ap-r kj-h"><span>Aparato</span><span class="kj-x">Sistema y navegador</span><b>Cuadros</b><b>Sesiones</b><span>Cómo le anda</span></div>' +
      M.map(function (a) {
        /* solo cuenta los cortes de pantalla que manda el juego; la marca de «cerró de golpe» llega encendida en todas las sesiones y no sirve */
        var st = a.cortes ? '<span class="kj-mal">Se cortó ' + a.cortes + (a.cortes === 1 ? ' vez' : ' veces') + '</span>' : !a.fps ? '<span>–</span>' : a.fps < 20 ? '<span class="kj-lento">Lento</span>' : '<span class="kj-ok">Anda bien</span>';
        return '<div class="kj-ap-r"><span>' + esc(a.modelo) + '<small>' + esc([a.placa, a.mem ? a.mem + ' GB' : ''].filter(Boolean).join(' · ')) + '</small></span><span class="kj-x">' + esc(a.so || '–') + '<small>' + esc(a.nav || '') + '</small></span><b>' + (a.fps ? a.fps + ' fps' : '–') + '</b><b>' + num(a.ses) + '</b>' + st + '</div>';
      }).join('') + '</div>';
    var Z = D.zonas || [];
    out += card('Dónde se pone lento', 'Cuadros por segundo en cada lugar del mapa, sumando todas las sesiones (primero los más lentos). Al lado de cada lugar, qué parte del tiempo anduvo por debajo de 20.', !Z.length ? '<p class="kj-none">Todavía no hay datos por lugar (se juntan solos desde esta versión del juego).</p>' :
      G.barras({ filas: Z.map(function (z) { return [z.z, z.fps, z.lento + '% lento · ' + num(z.ses) + (z.ses === 1 ? ' sesión' : ' sesiones') + (z.cel ? ', ' + num(z.cel) + ' en celular' : '')]; }), fmt: function (v) { return v + ' fps'; }, ref: { v: 20, t: 'Línea: 20 fps. Por debajo se siente lento; desde 30 anda bien.' }, estado: fpsEstado }));
    out += card('Cada aparato', 'Lo manda el juego solo, sin preguntar nada: modelo, sistema, placa de video y cuadros por segundo. «Se cortó» cuenta las veces que la pantalla del juego se reinició.', ap);
    $('#kOut').innerHTML = out;
    $('#kUpd').textContent = 'Actualizado ' + new Date(D.actualizado).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  }

  async function load() {
    $('#kOut').innerHTML = '<p class="tt-empty">Cargando…</p>';
    var r = await fetch('/api/kh-stats?dias=' + F.dias + (F.tester ? '&tester=1' : ''), { headers: { 'x-habitat-auth': await token() } });
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { var er = new Error(j.error || 'No se pudo cargar.'); er.status = r.status; throw er; }
    ME = j.me; render(j); return j;
  }

  $$('#kDias button').forEach(function (b) { b.onclick = function () { $$('#kDias button').forEach(function (x) { x.classList.toggle('on', x === b); }); F.dias = +b.dataset.d; load().catch(function (e) { $('#kOut').innerHTML = '<p class="tt-empty">' + esc(e.message) + '</p>'; }); loadJug(); }; });
  $('#kTester').onchange = function () { F.tester = this.checked; load().catch(function (e) { $('#kOut').innerHTML = '<p class="tt-empty">' + esc(e.message) + '</p>'; }); loadJug(); };

  /* G212: cada jugador (seguimiento para análisis): qué hizo, sesión por sesión */
  var JUG = [], JF = '', JQ = '';
  var OFN = { pes: 'Pescador', car: 'Carpintero', can: 'Cantero', agr: 'Agricultor', pan: 'Panadero', oli: 'Olivicultor', vin: 'Viñador', tej: 'Tejedor', carp: 'Carpas', alf: 'Alfarero' };
  function ofn(k) { return OFN[k] || k; }
  function hace(t) { var d = Date.now() - Date.parse(t); if (!(d >= 0)) return ''; var m = Math.round(d / 6e4); if (m < 60) return 'hace ' + m + ' min'; var h = Math.round(m / 60); if (h < 48) return 'hace ' + h + ' h'; return 'hace ' + Math.round(h / 24) + ' días'; }
  function lista(L, n) { L = L || []; if (!L.length) return '<span class="kj-none">—</span>'; return esc(L.slice(0, n || 12).join(' · ')) + (L.length > (n || 12) ? ' <small>y ' + (L.length - (n || 12)) + ' más</small>' : ''); }
  function pares(L, f) { L = L || []; if (!L.length) return '<span class="kj-none">—</span>'; return L.map(function (x) { return esc(f ? f(x[0]) : x[0]) + ' <b>' + num(x[1]) + '</b>'; }).join(' · '); }
  function renderJug() {
    var L = JUG.filter(function (j) { return (!JF || (JF === 'cuenta' ? j.cuenta : JF === 'mundo' ? (j.mundo || j.sala) : j.rama === JF)) && (!JQ || j.nombre.toLowerCase().indexOf(JQ) >= 0); });
    $('#kpN').textContent = L.length + (L.length === 1 ? ' jugador' : ' jugadores');
    $('#kpOut').innerHTML = L.length ? '<div class="kp-l">' + L.slice(0, 300).map(function (j, i) {
      return '<article class="kp-it" data-u="' + esc(j.u) + '"><button class="kp-h" aria-expanded="false"><div><b>' + esc(j.nombre) + '<span class="kp-tag ' + (j.rama === 'hero' ? 'h">Hero' : 'k">Kids') + '</span>' + (j.mundo || j.sala ? '<span class="kp-tag">Multijugador</span>' : '') + (j.pase === 'activo' ? '<span class="kp-tag">Pase</span>' : '') + '</b><small>' + esc((j.etapa || j.etapaMax || 'Todavía en el camino') + (j.meta ? ' · ' + j.meta : '')) + '</small></div>' +
        '<span>' + mins(j.minutos) + '<small>' + num(j.sesiones) + (j.sesiones === 1 ? ' sesión · ' : ' sesiones · ') + num(j.dias) + (j.dias === 1 ? ' día' : ' días') + '</small></span>' +
        '<span>Nivel ' + num(j.nivel) + '<small>llegó a ' + esc(j.etapaMax || '—') + '</small></span>' +
        '<span class="kp-x">' + num(j.misiones.length) + ' misiones<small>' + num(j.juegos.reduce(function (a, x) { return a + x[1]; }, 0)) + ' minijuegos</small></span>' +
        '<span class="kp-x">' + esc(hace(j.ultima)) + '<small>' + esc(j.disp === 'pc' ? (j.modelo === 'PC' ? 'Compu (Windows)' : 'Compu') : 'Celular') + (j.fps ? ' · ' + j.fps + ' fps' : '') + '</small></span><i>›</i></button>' +
        '<div class="kp-d"><div class="kp-g">' +
        '<div><h4>Recorrido</h4>Empezó ' + esc(fdate(j.primera)) + '<br>Última vez ' + esc(fdate(j.ultima)) + '<br>Juego acumulado: ' + hs(j.horas) + (j.edad ? '<br>Edad: ' + num(j.edad) : '') + '</div>' +
        '<div><h4>Misiones (' + j.misiones.length + ')</h4>' + lista(j.misiones) + '</div>' +
        '<div><h4>Minijuegos</h4>' + pares(j.juegos) + '</div>' +
        '<div><h4>Desafíos aprobados</h4>' + lista(j.examenes) + '</div>' +
        '<div><h4>Oficios</h4>' + pares(j.oficios, ofn) + '</div>' +
        '<div><h4>Lugares que recorrió (' + j.lugares.length + ')</h4>' + lista(j.lugares, 10) + '</div>' +
        '<div><h4>Con otros</h4>' + (j.mundo ? 'Entró al multijugador' : 'No entró al multijugador') + '<br>' + (j.sala ? 'Jugó en una sala con amigos' + (j.amigos ? ' (hasta ' + j.amigos + ')' : '') : 'Sin salas con amigos') + '</div>' +
        '<div><h4>Pase</h4>' + (j.pase === 'activo' ? 'Activo' : j.pase === 'cerrado' ? 'Llegó al cierre y no pagó' : 'Juego libre') + (j.pago ? '<br>Pagó' : '') + (j.cortes ? '<br><span class="kj-lento">' + j.cortes + ' cortes del juego</span>' : '') + '</div>' +
        '</div><div class="kp-s"><p class="tt-empty">Cargando sus sesiones…</p></div></div></article>';
    }).join('') + '</div>' : '<p class="tt-empty">Nadie jugó en este período' + (JQ || JF ? ' con ese filtro' : '') + '.</p>';
    $$('#kpOut .kp-h').forEach(function (b) { b.onclick = function () { var it = b.parentNode, on = !it.classList.contains('on'); it.classList.toggle('on', on); b.setAttribute('aria-expanded', on); if (on && !it.dataset.ok) loadSes(it); }; });
  }
  async function loadSes(it) {
    var box = it.querySelector('.kp-s');
    try {
      var r = await fetch('/api/kh-stats?dias=' + F.dias + (F.tester ? '&tester=1' : '') + '&jugador=' + encodeURIComponent(it.dataset.u), { headers: { 'x-habitat-auth': await token() } });
      var j = await r.json(); if (!r.ok) throw new Error(j.error || 'No se pudo cargar.');
      it.dataset.ok = '1';
      box.innerHTML = '<h4 style="margin:4px 0 0;font-size:.78rem;color:var(--muted);text-transform:uppercase;letter-spacing:.04em">Sesión por sesión</h4>' + (j.sesiones || []).map(function (s) {
        var hizo = [];
        if (s.misiones.length) hizo.push('Misiones: ' + s.misiones.join(', '));
        var jj = Object.keys(s.juegos || {}); if (jj.length) hizo.push('Minijuegos: ' + jj.join(', '));
        if (s.examenes.length) hizo.push('Aprobó el Desafío de ' + s.examenes.join(', '));
        var oo = Object.keys(s.oficios || {}); if (oo.length) hizo.push('Oficios: ' + oo.map(function (k) { return ofn(k) + ' ×' + s.oficios[k]; }).join(', '));
        if (s.nivelFin > s.nivelIni) hizo.push('Subió del nivel ' + s.nivelIni + ' al ' + s.nivelFin);
        if (s.mundo) hizo.push('Entró al multijugador'); if (s.sala) hizo.push('Jugó con amigos');
        if (s.cierre) hizo.push('Vio el cierre del pase');
        return '<article><b>' + esc(fdate(s.inicio)) + ' · ' + mins(s.minutos) + '</b><span>' + esc((s.etapaIni && s.etapaIni !== s.etapa ? s.etapaIni + ' → ' : '') + (s.etapa || '')) + (s.lugares.length ? ' · pasó por ' + esc(s.lugares.slice(0, 6).join(', ')) : '') + '</span>' +
          (hizo.length ? '<span>' + esc(hizo.join(' · ')) + '</span>' : '<span>Recorrió sin terminar misiones ni minijuegos.</span>') + (s.meta ? '<span>La guía le marcaba: ' + esc(s.meta) + '</span>' : '') + (s.corte ? '<span class="kj-lento">El juego se cortó</span>' : '') + '</article>';
      }).join('');
    } catch (e) { box.innerHTML = '<p class="tt-empty">' + esc(e.message) + '</p>'; }
  }
  async function loadJug() {
    $('#kpOut').innerHTML = '<p class="tt-empty">Cargando…</p>';
    try {
      var r = await fetch('/api/kh-stats?vista=jugadores&dias=' + F.dias + (F.tester ? '&tester=1' : ''), { headers: { 'x-habitat-auth': await token() } });
      var j = await r.json(); if (!r.ok) throw new Error(j.error || 'No se pudo cargar.');
      JUG = j.jugadores || []; renderJug();
    } catch (e) { $('#kpOut').innerHTML = '<p class="tt-empty">' + esc(e.message) + '</p>'; }
  }
  $$('#kpF button').forEach(function (b) { b.onclick = function () { $$('#kpF button').forEach(function (x) { x.classList.toggle('on', x === b); }); JF = b.dataset.f; renderJug(); }; });
  $('#kpQ').oninput = function () { JQ = this.value.trim().toLowerCase(); renderJug(); };


  /* reportes de los testers (página reportar.html) */
  var RF = 'Pendiente', REP = [];
  function fdate(t) { var d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }); }
  function renderRep() {
    var L = REP.filter(function (r) { return !RF || r.estado === RF; }), pend = REP.filter(function (r) { return r.estado !== 'Resuelto'; }).length;
    $('#krF button').textContent = 'Pendientes' + (pend ? ' (' + pend + ')' : '');
    $('#krOut').innerHTML = L.length ? '<div class="kr-l">' + L.map(function (r) {
      var ok = r.estado === 'Resuelto';
      return '<article class="kr-it' + (ok ? ' res' : '') + '"><div class="kr-m"><b>' + esc(r.nombre || 'Sin nombre') + '</b>' + (r.rama ? '<span class="kr-tag">' + (r.rama === 'hero' ? 'Hero' : 'Kids') + '</span>' : '') + (r.donde ? '<span>📍 ' + esc(r.donde) + '</span>' : '') + '<span>' + esc(fdate(r.fecha)) + '</span>' + (r.contacto ? '<span>✉️ ' + esc(r.contacto) + '</span>' : '') + '</div>' +
        '<button class="kr-b' + (ok ? '' : ' ok') + '" data-id="' + esc(r.id) + '" data-e="' + (ok ? 'Pendiente' : 'Resuelto') + '">' + (ok ? 'Volver a pendiente' : '✓ Resuelto') + '</button>' +
        '<p class="kr-t">' + esc(r.texto) + '</p>' + (r.captura ? '<div class="kr-c"><img src="' + esc(r.captura) + '" alt="Captura"></div>' : '') + '<div class="kr-d" title="' + esc(r.disp) + '">' + esc(r.disp) + '</div></article>';
    }).join('') + '</div>' : '<p class="tt-empty">' + (RF === 'Pendiente' ? 'No hay reportes pendientes. 🙌' : 'Todavía no hay reportes.') + '</p>';
    $$('#krOut .kr-b').forEach(function (b) { b.onclick = async function () { b.disabled = true; var r = await fetch('/api/kh-reporte', { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'x-habitat-auth': await token() }, body: JSON.stringify({ id: b.dataset.id, estado: b.dataset.e }) }); if (r.ok) { REP.forEach(function (x) { if (x.id === b.dataset.id) x.estado = b.dataset.e; }); renderRep(); } else b.disabled = false; }; });
    $$('#krOut .kr-c img').forEach(function (im) { im.onclick = function () { var d = document.createElement('div'); d.className = 'kr-big'; d.innerHTML = '<img src="' + im.src + '" alt="">'; d.onclick = function () { d.remove(); }; document.body.appendChild(d); }; });
  }
  async function loadRep() {
    $('#reportes').hidden = false;
    try { var r = await fetch('/api/kh-reporte', { headers: { 'x-habitat-auth': await token() } }); var j = await r.json(); if (!r.ok) throw new Error(j.error || 'No se pudo cargar.'); REP = j.items || []; renderRep(); }
    catch (e) { $('#krOut').innerHTML = '<p class="tt-empty">' + esc(e.message) + '</p>'; }
  }
  $$('#krF button').forEach(function (b) { b.onclick = function () { $$('#krF button').forEach(function (x) { x.classList.toggle('on', x === b); }); RF = b.dataset.f; renderRep(); }; });


  /* moderación del multijugador de Hero: reportes de jugadores y suspensiones */
  function toast(t) { var e = $('#ttToast'); if (!e) return; e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 3000); }
  function renderMod(D) {
    var R = D.reportados || [], B = D.suspendidos || [], nuevos = R.filter(function (r) { return r.sinVer; }).length;
    $('#kmN').textContent = nuevos ? nuevos + ' sin revisar' : '';
    var susp = {}; B.forEach(function (b) { susp[b.socio] = b; });
    var out = R.length ? '<div class="km-l">' + R.map(function (r) {
      var s = susp[r.socio], mot = Object.keys(r.motivos || {}).map(function (k) { return esc(k) + (r.motivos[k] > 1 ? ' (' + r.motivos[k] + ')' : ''); }).join(' · ');
      return '<article class="km-it' + (r.sinVer ? ' nuevo' : '') + '"><div class="km-h"><b>' + esc(r.nombre || 'Jugador') + '</b><span class="km-tag">' + r.n + (r.n === 1 ? ' reporte' : ' reportes') + '</span>' + (s ? '<span class="km-tag gris">Suspendido ' + (s.hasta === 'siempre' ? 'para siempre' : 'hasta el ' + new Date(s.hasta).toLocaleDateString('es-AR')) + '</span>' : '') + '<span class="km-m">Último: ' + esc(fdate(r.ultimo)) + '</span></div>' +
        '<div class="km-m">' + mot + '</div><div class="km-m">Lo reportaron: ' + esc((r.quienes || []).join(', ')) + '</div>' +
        '<div class="km-b">' + (r.sinVer ? '<button data-k="visto" data-s="' + esc(r.socio) + '">✓ Revisado, no pasa nada</button>' : '') +
        (s ? '<button data-k="levantar" data-s="' + esc(r.socio) + '">Levantar la suspensión</button>' : '<button class="mal" data-k="suspender" data-d="7" data-s="' + esc(r.socio) + '" data-n="' + esc(r.nombre) + '">Suspender 7 días</button><button class="mal" data-k="suspender" data-d="30" data-s="' + esc(r.socio) + '" data-n="' + esc(r.nombre) + '">30 días</button><button class="mal" data-k="suspender" data-d="0" data-s="' + esc(r.socio) + '" data-n="' + esc(r.nombre) + '">Para siempre</button>') + '</div></article>';
    }).join('') + '</div>' : '<p class="tt-empty">Nadie fue reportado en el multijugador. 🙌</p>';
    var sinRep = B.filter(function (b) { return !R.some(function (r) { return r.socio === b.socio; }); });
    if (sinRep.length) out += '<div class="km-sus"><h3>Otras suspensiones</h3><div class="km-l">' + sinRep.map(function (b) { return '<article class="km-it"><div class="km-h"><b>' + esc(b.nombre) + '</b><span class="km-tag gris">' + (b.hasta === 'siempre' ? 'Para siempre' : 'Hasta el ' + new Date(b.hasta).toLocaleDateString('es-AR')) + '</span></div><div class="km-b"><button data-k="levantar" data-s="' + esc(b.socio) + '">Levantar la suspensión</button></div></article>'; }).join('') + '</div></div>';
    $('#kmOut').innerHTML = out;
    $$('#kmOut .km-b button').forEach(function (b) { b.onclick = async function () {
      var k = b.dataset.k, body = { k: k, socio: b.dataset.s };
      if (k === 'suspender') { var d = +b.dataset.d; if (!confirm('¿Suspender a ' + b.dataset.n + ' en el multijugador ' + (d ? 'por ' + d + ' días' : 'para siempre') + '? Sale del mundo al instante. Su progreso en el juego no se toca.')) return; body.dias = d; body.nombre = b.dataset.n; body.motivo = 'Reportes de otros jugadores'; }
      b.disabled = true;
      try { var r = await fetch('/api/kh-mundo', { method: 'POST', headers: { 'Content-Type': 'text/plain', 'x-habitat-auth': await token() }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(); toast(k === 'suspender' ? 'Suspendido. Ya salió del multijugador.' : k === 'levantar' ? 'Suspensión levantada.' : 'Marcado como revisado.'); loadMod(); }
      catch (e) { b.disabled = false; toast('No se guardó. Probá de nuevo.'); }
    }; });
  }
  async function loadMod() {
    $('#moderacion').hidden = false;
    try { var r = await fetch('/api/kh-mundo?k=panel', { headers: { 'x-habitat-auth': await token() } }); var j = await r.json(); if (!r.ok) throw new Error(j.error || 'No se pudo cargar.'); renderMod(j); }
    catch (e) { $('#kmOut').innerHTML = '<p class="tt-empty">' + esc(e.message) + '</p>'; }
  }
  (async function init() {
    if (!A.loggedIn()) { try { sessionStorage.setItem('habitat:ret', '/juego.html'); } catch (e) {} location.replace('/ingresar.html'); return; }
    try { await load(); loadJug(); loadRep(); loadMod(); if (location.hash === '#reportes') setTimeout(function () { $('#reportes').scrollIntoView({ behavior: 'smooth' }); }, 300); }
    catch (e) { $('#ttHola').textContent = e.status === 403 ? 'Este panel es de la dirección' : 'No se pudo cargar el panel'; $('#ttWho').textContent = e.status === 403 ? 'Las estadísticas del juego las ven los directores de Habitat.' : 'Revisá tu conexión y recargá la página.'; $('.tt-main').innerHTML = ''; return; }
    var h = new Date().getHours();
    $('#ttHola').textContent = (h < 12 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches') + ', ' + String((ME && ME.title) || '').split(' ')[0];
    $('#ttWho').textContent = 'Estadísticas del juego Kids & Hero';
  })();
})();
