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
  function rows(L, fmt) {
    if (!L || !L.length) return '<p class="kj-none">Todavía no hay datos.</p>';
    var mx = Math.max.apply(null, L.map(function (x) { return x[1]; })) || 1;
    return '<div class="kj-rows">' + L.map(function (x) { return '<div class="kj-row"><span title="' + esc(x[0]) + '">' + esc(x[0]) + '</span><div><i style="width:' + Math.max(2, x[1] / mx * 100) + '%"></i></div><b>' + (fmt ? fmt(x[1]) : num(x[1])) + '</b></div>'; }).join('') + '</div>';
  }
  // barras verticales; al tocar una se lee su dato arriba (de entrada, el de la más alta). nom = nombre completo de cada barra
  function cols(V, labels, fmt, nom) {
    var mx = Math.max.apply(null, V.concat(0)); if (!mx) return '<p class="kj-none">Todavía no hay datos.</p>';
    var hi = V.indexOf(mx), f = fmt || num;
    return '<div class="kj-graf"><p class="kj-dato" aria-live="polite"><b>' + esc(f(mx)) + '</b> ' + esc(nom[hi]) + '</p><div class="kj-cols">' + V.map(function (v, i) { return '<button type="button" class="kj-col' + (i === hi ? ' hi on' : '') + '" data-v="' + esc(f(v)) + '" data-n="' + esc(nom[i]) + '" aria-label="' + esc(nom[i]) + ': ' + esc(f(v)) + '"><span><i' + (v ? '' : ' class="cero"') + ' style="height:' + (v / mx * 100) + '%"></i></span><small>' + (labels[i] ? esc(labels[i]) : '&nbsp;') + '</small></button>'; }).join('') + '</div></div>';
  }
  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('.kj-col'); if (!c) return; var g = c.closest('.kj-graf');
    g.querySelectorAll('.on').forEach(function (x) { x.classList.remove('on'); }); c.classList.add('on');
    var d = g.querySelector('.kj-dato'), n = document.createElement('b'); n.textContent = c.dataset.v; d.textContent = ''; d.appendChild(n); d.appendChild(document.createTextNode(' ' + c.dataset.n));
  });
  // todos los días del período, también los que no tuvieron partidas
  function seguidas(L) {
    if (!L.length) return []; var M = {}, R = []; L.forEach(function (f) { M[f[0].slice(0, 10)] = f[1]; });
    var K = Object.keys(M).sort(), d = new Date(K[0] + 'T12:00:00Z'), fin = K[K.length - 1];
    for (var i = 0; i < 800; i++) { var k = d.toISOString().slice(0, 10); R.push([k, M[k] || 0]); if (k >= fin) break; d.setUTCDate(d.getUTCDate() + 1); }
    return R;
  }

  function render(D) {
    var R = D.resumen, P = D.pase, FE = seguidas(D.fechas), dm = function (k) { return k.slice(8, 10) + '/' + k.slice(5, 7); };
    var out = '<div class="kj-kpis">' +
      kpi(num(R.jugadores), 'Jugadores', R.conCuenta + ' con cuenta') +
      kpi(num(R.sesiones), 'Sesiones', R.sesPorJugador.toString().replace('.', ',') + ' por jugador') +
      kpi(hs(R.horas), 'Tiempo total jugado', '') +
      kpi(mins(R.minProm), 'Por sesión, en promedio', 'la mitad juega menos de ' + mins(R.minMed)) +
      kpi(hs(R.horasJugadorMed), 'Juego acumulado (mediana)', 'por jugador, desde que empezó') +
      kpi(pct(R.vuelven, R.jugadores), 'Vuelven otro día', R.diasProm.toString().replace('.', ',') + ' días distintos en promedio') +
      kpi(pct(R.conAmigos, R.sesiones), 'Sesiones con amigos', R.amigosMax ? 'hasta ' + R.amigosMax + ' en una sala' : 'en una sala') +
      kpi(pct(R.hero, R.sesiones), 'Hero', pct(R.kids, R.sesiones) + ' Kids') + '</div>';

    out += '<div class="kj-grid">' +
      card('A qué hora juegan', 'Minutos jugados según la hora del día (hora de Argentina).', cols(D.horas, D.horas.map(function (_, i) { return i % 3 ? '' : String(i); }), mins, D.horas.map(function (_, i) { return 'de ' + i + ' a ' + (i + 1) + ' h'; }))) +
      card('Qué días juegan', 'Minutos jugados por día de la semana.', cols(D.dias, ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], mins, ['los domingos', 'los lunes', 'los martes', 'los miércoles', 'los jueves', 'los viernes', 'los sábados'])) +
      card('Día a día', 'Sesiones por día en el período.', cols(FE.map(function (f) { return f[1]; }), FE.map(function (f, i, L) { return i === 0 || i === L.length - 1 ? dm(f[0]) : ''; }), function (v) { return num(v) + (v === 1 ? ' sesión' : ' sesiones'); }, FE.map(function (f) { return 'el ' + dm(f[0]); }))) +
      '</div>';

    out += '<div class="kj-grid">' +
      card('El cierre del pase', 'Quienes llegaron a las 5 horas gratis o terminaron la etapa 5 (hasta el 26/12 eran 6 y 6), y qué hicieron después.',
        '<div class="kj-big"><div><b>' + num(P.llegaron) + '</b><span>llegaron al cierre</span></div><div><b>' + num(P.pagaron) + '</b><span>pagaron (' + pct(P.pagaron, P.llegaron) + ')</span></div><div><b>' + (P.pagaron ? hs(P.horasHastaPagarMed) : '–') + '</b><span>tardan en pagar (mediana)</span></div><div><b>' + num(P.pagaronEn24h) + '</b><span>pagaron el mismo día</span></div><div><b>' + num(P.dejaron) + '</b><span>no volvieron en 7 días</span></div><div><b>' + num(P.esperando) + '</b><span>volvieron hace poco, sin pagar</span></div><div><b>' + String(P.vistasProm).replace('.', ',') + '</b><span>veces que ven el cartel</span></div></div>') +
      card('Hasta dónde llegan', 'Jugadores que llegaron a cada etapa.', rows(D.embudo)) +
      card('Niveles', 'Nivel más alto de cada jugador.', rows(D.niveles)) +
      '</div>';

    out += '<div class="kj-grid">' +
      card('Por dónde arrancan', 'Etapa de la primera sesión de cada jugador.', rows(D.arranque.etapa)) +
      card('El primer lugar que visitan', 'Primer escenario al que se acercan en su primera sesión.', rows(D.arranque.lugar)) +
      card('Lugares más visitados', 'Sesiones en las que se acercaron a cada escenario.', rows(D.lugares)) +
      '</div>';

    out += '<div class="kj-grid">' +
      card('Misiones cumplidas', 'Las que más hacen.', rows(D.misiones)) +
      card('Minijuegos', 'Veces que jugaron cada uno.', rows(D.juegos)) +
      card('Exámenes aprobados', 'Por etapa.', rows(D.examenes)) +
      '</div>';

    var fps = Object.keys(D.aparatos.fps || {}).map(function (k) { return [k === 'pc' ? 'Computadora' : k === 'celular' ? 'Celular o tablet' : k, D.aparatos.fps[k]]; });
    out += '<div class="kj-grid">' +
      card('Desde dónde juegan', '', rows(D.aparatos.disp.map(function (x) { return [x[0] === 'pc' ? 'Computadora' : x[0] === 'celular' ? 'Celular o tablet' : x[0], x[1]]; })) + rows(D.aparatos.so)) +
      card('Cómo les anda', 'Cuadros por segundo (mediana) y calidad gráfica que elige el juego.', rows(fps, function (v) { return v + ' fps'; }) + rows(D.aparatos.calidad)) +
      '</div>';
    var M = D.modelos || [];
    var ap = !M.length ? '<p class="kj-none">Todavía no hay datos de aparatos (se juntan solos desde esta versión del juego).</p>' :
      '<div class="kj-ap"><div class="kj-ap-r kj-h"><span>Aparato</span><span class="kj-x">Sistema y navegador</span><b>Cuadros</b><b>Sesiones</b><span>Cómo le anda</span></div>' +
      M.map(function (a) {
        var st = (a.cortes || a.caidas) ? '<span class="kj-mal">Se cortó ' + (a.cortes + a.caidas) + (a.cortes + a.caidas === 1 ? ' vez' : ' veces') + '</span>' : !a.fps ? '<span>–</span>' : a.fps < 20 ? '<span class="kj-lento">Lento</span>' : '<span class="kj-ok">Anda bien</span>';
        return '<div class="kj-ap-r"><span>' + esc(a.modelo) + '<small>' + esc([a.placa, a.mem ? a.mem + ' GB' : ''].filter(Boolean).join(' · ')) + '</small></span><span class="kj-x">' + esc(a.so || '–') + '<small>' + esc(a.nav || '') + '</small></span><b>' + (a.fps ? a.fps + ' fps' : '–') + '</b><b>' + num(a.ses) + '</b>' + st + '</div>';
      }).join('') + '</div>';
    var Z = D.zonas || [];
    out += card('Dónde se pone lento', 'Cuadros por segundo en cada lugar del mapa, sumando todas las sesiones (primero los más lentos). «Lento» es la parte del tiempo que anduvo por debajo de 20 cuadros.', !Z.length ? '<p class="kj-none">Todavía no hay datos por lugar (se juntan solos desde esta versión del juego).</p>' :
      '<div class="kj-ap"><div class="kj-ap-r kj-h"><span>Lugar</span><b>Cuadros</b><b>Lento</b><b>Sesiones</b><span>En celular</span></div>' + Z.map(function (z) { return '<div class="kj-ap-r"><span>' + esc(z.z) + '</span><b>' + z.fps + ' fps</b><b>' + z.lento + '%</b><b>' + num(z.ses) + '</b><span>' + num(z.cel) + '</span></div>'; }).join('') + '</div>');
    out += card('Cada aparato', 'Lo manda el juego solo, sin preguntar nada: modelo, sistema, placa de video y cuadros por segundo. «Se cortó» cuenta las veces que la pantalla se reinició o el juego se cerró de golpe.', ap);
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

  $$('#kDias button').forEach(function (b) { b.onclick = function () { $$('#kDias button').forEach(function (x) { x.classList.toggle('on', x === b); }); F.dias = +b.dataset.d; load().catch(function (e) { $('#kOut').innerHTML = '<p class="tt-empty">' + esc(e.message) + '</p>'; }); loadJug(); loadPasos(); }; });
  $('#kTester').onchange = function () { F.tester = this.checked; load().catch(function (e) { $('#kOut').innerHTML = '<p class="tt-empty">' + esc(e.message) + '</p>'; }); loadJug(); loadPasos(); };

  /* Dónde se va la gente: mapa de calor de los pasos, del contador anónimo (assets/pasos.js) */
  var PASOS = ['Abrió la página', 'Tocó «Jugar»', 'Abrió el juego', 'Eligió Kids o Hero', 'Terminó de bajar el mundo', 'Tocó «Entrar»', 'Mitad del armado', 'Entró al mundo', 'Jugó 1 minuto', 'Jugó 5 minutos'];
  var VIS = [], VF = 'a', ORI = { directo: 'Directo o app de mail', mail: 'Mail en la compu', habitat: 'Web de Habitat', instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', buscador: 'Buscador' };
  function tono(x) { // de rojo (se van casi todos) a verde (siguen casi todos)
    var P = [[179, 57, 47], [224, 160, 74], [241, 227, 181], [143, 183, 156], [47, 107, 79]], i = Math.min(3.999, Math.max(0, x) * 4), a = P[Math.floor(i)], b = P[Math.floor(i) + 1], t = i % 1, c = a.map(function (v, k) { return Math.round(v + (b[k] - v) * t); });
    return 'background:rgb(' + c + ');color:' + ((c[0] * 3 + c[1] * 6 + c[2]) / 10 > 140 ? '#1d2a24' : '#fff');
  }
  function renderPasos() {
    var soloBaja = VIS.filter(function (v) { return v.b && v.m < 3; }), L = VIS.filter(function (v) { return !(v.b && v.m < 3); }), out = $('#kcOut');
    if (!VIS.length) { out.innerHTML = '<p class="kj-none">Todavía no hay visitas anotadas en este período. El contador empezó el 23 de diciembre de 2026.</p>'; return; }
    var dm = function (k) { return k.slice(8, 10) + '/' + k.slice(5, 7); }, C = {}, nom = function (k) { return VF === 'f' ? dm(k) : VF === 'h' ? (+k) + ' h' : VF === 'o' ? ORI[k] || k : k; };
    L.forEach(function (v) { var k = VF === 'h' ? ('0' + v.h).slice(-2) : v[VF] || '?'; (C[k] = C[k] || []).push(v); });
    var K = Object.keys(C).sort(VF === 'f' || VF === 'h' ? undefined : function (a, b) { return C[b].length - C[a].length; }); if (VF === 'f') K = K.slice(-14);
    var cols = [['Todos', L]].concat(K.map(function (k) { return [nom(k), C[k]]; }));
    var llega = function (G, i) { return G.filter(function (v) { return v.m >= i; }).length; };
    var peor = 0, cae = 0; for (var i = 2; i <= 10; i++) { var d = llega(L, i - 1) - llega(L, i); if (d > cae) { cae = d; peor = i; } }
    var h = '<p class="kc-res">' + (L.length ? '<b>' + num(L.length) + (L.length === 1 ? ' visita' : ' visitas') + '</b>, ' + num(llega(L, 8)) + (llega(L, 8) === 1 ? ' entró' : ' entraron') + ' al mundo.' + (cae ? ' Donde más gente se va: después de <b>«' + esc(PASOS[peor - 2]) + '»</b>, ' + num(cae) + ' de ' + num(llega(L, peor - 1)) + '.' : '') : '') + (soloBaja.length ? ' Además, <b>' + num(soloBaja.length) + '</b> ' + (soloBaja.length === 1 ? 'bajó' : 'bajaron') + ' el juego para Windows (se cuentan aparte).' : '') + '</p>';
    h += '<div class="kc-sc"><div class="kc-g" style="grid-template-columns:minmax(8em,auto) repeat(' + cols.length + ',minmax(58px,1fr))"><span class="kc-p"></span>' + cols.map(function (c) { return '<span class="kc-c">' + esc(c[0]) + '<small>' + num(c[1].length) + '</small></span>'; }).join('');
    PASOS.forEach(function (p, j) {
      h += '<span class="kc-p">' + esc(p) + '</span>' + cols.map(function (c, k) {
        var n = llega(c[1], j + 1), a = j ? llega(c[1], j) : c[1].length;
        if (!a) return '<span class="kc-c">·</span>';
        return '<button type="button" class="kc-x" style="' + tono(Math.pow(n / a, 1.7)) + '" data-j="' + j + '" data-k="' + k + '" aria-label="' + esc(p + ', ' + c[0] + ': ' + n + ' de ' + a) + '">' + num(n) + '</button>';
      }).join('');
    });
    h += '</div></div><div class="kc-ley"><span>Se van</span><i></i><span>Siguen</span></div><p class="kc-det" aria-live="polite">El número es cuántas visitas llegaron a ese paso, y el color, cuántas siguieron desde el anterior. Tocá un cuadro para ver el detalle.</p>';
    out.innerHTML = h;
    $$('#kcOut .kc-x').forEach(function (b) { b.onclick = function () {
      $$('#kcOut .kc-x.on').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on');
      var j = +b.dataset.j, c = cols[+b.dataset.k], G = c[1], n = llega(G, j + 1), a = j ? llega(G, j) : G.length, seg = [], F = {}, t = '<b>' + esc(PASOS[j]) + ' · ' + esc(c[0]) + '</b><br>' + num(n) + ' de ' + num(a) + ' llegaron (' + pct(n, a) + ').';
      if (j) { G.forEach(function (v) { if (v.p[j + 1] != null && v.p[j] != null) seg.push(v.p[j + 1] - v.p[j]); }); seg.sort(function (x, y) { return x - y; }); if (seg.length) { var md = seg[Math.floor(seg.length / 2)]; t += ' Tardaron unos ' + (md < 90 ? md + ' s' : mins(md / 60)) + ' desde el paso anterior.'; } }
      var fue = G.filter(function (v) { return v.m === j; });
      if (j === 4 && fue.length) { var pc = fue.map(function (v) { return v.pct; }).sort(function (x, y) { return x - y; }); t += ' Los que se fueron iban por el ' + pc[Math.floor(pc.length / 2)] + '% de la bajada.'; }
      fue.forEach(function (v) { if (v.e) F[v.e] = (F[v.e] || 0) + 1; }); var fk = Object.keys(F); if (fk.length) t += '<br>Avisos que vieron: ' + fk.map(function (k) { return esc(k) + ' (' + F[k] + ')'; }).join(' · ');
      $('#kcOut .kc-det').innerHTML = t;
    }; });
  }
  async function loadPasos() {
    try { var r = await fetch('/api/kh-stats?vista=pasos&dias=' + F.dias + (F.tester ? '&tester=1' : ''), { headers: { 'x-habitat-auth': await token() } }); var j = await r.json(); if (!r.ok) throw new Error(j.error || 'No se pudo cargar.'); VIS = j.visitas || []; renderPasos(); }
    catch (e) { $('#kcOut').innerHTML = '<p class="tt-empty">' + esc(e.message) + '</p>'; }
  }
  $$('#kcF button').forEach(function (b) { b.onclick = function () { $$('#kcF button').forEach(function (x) { x.classList.toggle('on', x === b); }); VF = b.dataset.f; renderPasos(); }; });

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
    try { await load(); loadPasos(); loadJug(); loadRep(); loadMod(); if (location.hash === '#reportes') setTimeout(function () { $('#reportes').scrollIntoView({ behavior: 'smooth' }); }, 300); }
    catch (e) { $('#ttHola').textContent = e.status === 403 ? 'Este panel es de la dirección' : 'No se pudo cargar el panel'; $('#ttWho').textContent = e.status === 403 ? 'Las estadísticas del juego las ven los directores de Habitat.' : 'Revisá tu conexión y recargá la página.'; $('.tt-main').innerHTML = ''; return; }
    var h = new Date().getHours();
    $('#ttHola').textContent = (h < 12 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches') + ', ' + String((ME && ME.title) || '').split(' ')[0];
    $('#ttWho').textContent = 'Estadísticas del juego Kids & Hero';
  })();
})();
