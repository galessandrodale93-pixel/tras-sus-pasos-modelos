/* Panel «Visitas»: cuántos entran a Everoom, Deeperoom, Preacheroom y Mi año, de dónde vienen, qué abren y cuántos ingresan. Lee /api/espacios-pasos (contador anónimo, assets/espacios-pasos.js). */
(function () {
  var A = window.HabitatAuth, $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(n) { return (Number(n) || 0).toLocaleString('es-AR'); }
  function pct(a, b) { return b ? Math.round(a / b * 100) + '%' : '–'; }
  function dur(s) { return s < 60 ? Math.round(s) + ' s' : Math.round(s / 60) + ' min'; }
  async function token() { await A.api('GET', '/members/v1/members/my'); try { return JSON.parse(localStorage.getItem('habitat:mtok')).a; } catch (e) { return ''; } }
  // este aparato es de la dirección: sus visitas quedan aparte
  function marca() { try { localStorage.setItem('hb-equipo', '1'); } catch (e) {} }
  var F = { e: '', d: 1, eq: false }, V = [], EST = [], HOY = '', pedido = 0;
  var ESP = { everoom: 'Everoom', deeperoom: 'Deeperoom', preacheroom: 'Preacheroom', mianio: 'Mi año' };
  var ORI = { directo: 'Enlace directo o app de mail', mail: 'Mail en la compu', habitat: 'Web de Habitat', instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', buscador: 'Buscador', app: 'App de Habitat', otra: 'Otra web' };
  var PAR = {
    everoom: { inicio: 'Inicio', leer: 'Leer la Biblia', verso: 'Estudio de un versículo', buscar: 'Buscador', estudios: 'Lista de estudios', camino: 'Aprender', explorar: 'Explorar', crono: 'Línea de tiempo', atlas: 'Mapas', viajes: 'Viajes', familias: 'Genealogía', enciclopedia: 'Enciclopedia', strong: 'Hebreo y griego', conexiones: 'Conexiones', biblioteca: 'Los libros', padres: 'Padres de la Iglesia', mesa: 'Mesa de estudio', nombres: 'Nombres', intimidad: 'Mi tiempo' },
    mianio: { inicio: 'Mi año' },
    deeperoom: { inicio: 'Tiempo', tiempo: 'Tiempo', devocional: 'Devocional', intercesion: 'Intercesión', estadisticas: 'Estadísticas', diario: 'Mi diario' },
    preacheroom: { home: 'Portada', inicio: 'Portada', prep: 'Preparar la prédica', apr: 'Aprender a predicar', lec: 'Una lección', cua: 'Cuaderno', cur: 'Un curso', rec: 'Mis prédicas', estante: 'Los libros', hoja: 'Hoja del mes', reg: 'Guardar la prédica', mesa: 'La mesa (los 4 pasos)', exe: 'Ir más profundo: el texto', her: 'Ir más profundo: hoy', reu: 'Reunir todo', jun: 'Todo junto', rit: 'El ritmo', tec: 'Técnicas', poa: 'Maestro, profeta y artista', mis: 'Las que está armando', edi: 'Con sus palabras', rep: 'El repaso', pul: 'Al púlpito', dev: 'El devocional', dvp: 'Cómo le llega a su gente', igl: 'Los datos de su iglesia', pla: 'La plantilla con QR', leo: 'Leyendo un libro' }
  };
  function card(t, sub, inner) { return '<section class="kj-card"><h3>' + esc(t) + '</h3>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + inner + '</section>'; }
  function kpi(v, l, s) { return '<div class="kj-kpi"><b>' + v + '</b><span>' + esc(l) + '</span>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</div>'; }
  function rows(L) { if (!L.length) return '<p class="kj-none">Todavía no hay datos.</p>'; var mx = Math.max.apply(null, L.map(function (x) { return x[1]; })); return '<div class="kj-rows">' + L.map(function (x) { return '<div class="kj-row"><span title="' + esc(x[0]) + '">' + esc(x[0]) + '</span><div><i style="width:' + Math.max(2, x[1] / mx * 100) + '%"></i></div><b>' + num(x[1]) + '</b></div>'; }).join('') + '</div>'; }
  function cuenta(L, f) { var C = {}; L.forEach(function (v) { [].concat(f(v)).forEach(function (k) { if (k) C[k] = (C[k] || 0) + 1; }); }); return Object.keys(C).map(function (k) { return [k, C[k]]; }).sort(function (a, b) { return b[1] - a[1]; }); }
  function cols(N, nom, eti) {
    var mx = Math.max.apply(null, N.concat(0)); if (!mx) return '<p class="kj-none">Todavía no hay datos.</p>'; var hi = N.indexOf(mx), t = function (n) { return num(n) + (n === 1 ? ' visita' : ' visitas'); };
    return '<div class="kj-graf"><p class="kj-dato" aria-live="polite"><b>' + t(mx) + '</b> ' + esc(nom[hi]) + '</p><div class="kj-cols">' + N.map(function (v, i) { return '<button type="button" class="kj-col' + (i === hi ? ' hi on' : '') + '" data-v="' + t(v) + '" data-n="' + esc(nom[i]) + '" aria-label="' + esc(nom[i]) + ': ' + t(v) + '"><span><i' + (v ? '' : ' class="cero"') + ' style="height:' + v / mx * 100 + '%"></i></span><small>' + (eti[i] || '&nbsp;') + '</small></button>'; }).join('') + '</div></div>';
  }
  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('.kj-col'); if (!c) return; var g = c.closest('.kj-graf'), d = g.querySelector('.kj-dato'), n = document.createElement('b');
    g.querySelectorAll('.on').forEach(function (x) { x.classList.remove('on'); }); c.classList.add('on'); n.textContent = c.dataset.v; d.textContent = ''; d.appendChild(n); d.appendChild(document.createTextNode(' ' + c.dataset.n));
  });
  function pinta() {
    var L = V.filter(function (v) { return !F.e || v.e === F.e; }), out = $('#vOut');
    if (!L.length) { out.innerHTML = '<p class="kj-none">Todavía no hay visitas anotadas' + (F.d === 1 ? ' hoy' : ' en este período') + (F.e ? ' en ' + ESP[F.e] : '') + '.</p>'; return; }
    var S = L.map(function (v) { return v.s; }).sort(function (a, b) { return a - b; }), sin = L.filter(function (v) { return !v.k; }), con = L.length - sin.length, nu = L.filter(function (v) { return !v.v; }).length;
    var lle = function (i) { return sin.filter(function (v) { return v.m >= i; }).length; }, ing = sin.filter(function (v) { return v.p[5] != null; }).length, vio = sin.filter(function (v) { return v.p[3] != null || v.p[5] != null; }).length;
    var h = '<div class="kj-kpis">' + kpi(num(L.length), L.length === 1 ? 'Visita' : 'Visitas', num(nu) + ' por primera vez') + kpi(num(con), 'Ya tenían su cuenta abierta', '') + kpi(num(ing), ing === 1 ? 'Ingresó con el cartel' : 'Ingresaron con el cartel', vio ? 'de ' + num(vio) + ' que lo vieron' : '') + kpi(dur(S[Math.floor(S.length / 2)]), 'Tiempo por visita', 'la mitad se queda más que eso') + '</div>';
    var P = [['Entraron sin cuenta', sin.length], ['Se quedaron 30 segundos', lle(2)], ['Vieron el cartel de ingreso', vio], ['Tocaron una forma de ingresar', sin.filter(function (v) { return v.p[4] != null || v.p[5] != null; }).length], ['Ingresaron', ing]];
    var partes = cuenta(L, function (v) { return v.c.filter(function (c) { return !/^estudio-/.test(c); }).map(function (c) { return (F.e ? '' : ESP[v.e] + ' · ') + ((PAR[v.e] || {})[c] || c); }).filter(function (x, i, T) { return T.indexOf(x) === i; }); });
    h += '<div class="kj-grid">' + card('Del cartel a la cuenta', 'Los que entraron sin cuenta, paso a paso.', '<div class="vs-emb">' + P.map(function (p) { return '<div class="vs-p"><div><span>' + esc(p[0]) + '</span><b>' + num(p[1]) + '<small>' + pct(p[1], sin.length) + '</small></b></div><div class="vs-b"><i style="width:' + (sin.length ? p[1] / sin.length * 100 : 0) + '%"></i></div></div>'; }).join('') + '</div>') +
      card('De dónde vienen', '', rows(cuenta(L, function (v) { return ORI[v.o] || 'Otra web'; }))) + card('Qué abren', 'Visitas que pasaron por cada parte.', rows(partes.slice(0, 12))) + '</div>';
    if (!F.e || F.e === 'everoom') {
      var E = cuenta(L, function (v) { return v.c.map(function (c) { return (/^estudio-([a-z]+)/.exec(c) || [])[1]; }).filter(function (x, i, T) { return x && T.indexOf(x) === i; }); }), n = function (k) { return EST.filter(function (e) { return e[0] === k; })[0]; };
      h += '<div class="kj-grid">' + card('Estudios guiados', 'Visitas que abrieron cada uno.', rows(E.map(function (x) { return [(n(x[0]) || [0, x[0]])[1], x[1]]; }))) + E.slice(0, 2).map(function (x) {
        var e = n(x[0]); if (!e) return ''; var D = e[4].map(function (d, i) { return [(i + 1) + '. ' + d[0], L.filter(function (v) { return v.c.indexOf('estudio-' + x[0] + '-' + (i + 1)) >= 0; }).length]; }).filter(function (d) { return d[1]; }); return D.length ? card(e[1], 'Qué partes leyeron.', rows(D)) : '';
      }).join('') + '</div>';
    }
    var H = Array.from({ length: 24 }, function (_, i) { return L.filter(function (v) { return v.h === i; }).length; }), dm = function (k) { return k.slice(8, 10) + '/' + k.slice(5, 7); }, gr = card('A qué hora entran', 'Hora de Argentina.', cols(H, H.map(function (_, i) { return 'de ' + i + ' a ' + (i + 1) + ' h'; }), H.map(function (_, i) { return i % 3 ? '' : String(i); })));
    if (F.d !== 1) { var K = [], d = new Date(L.map(function (v) { return v.f; }).sort()[0] + 'T12:00:00Z'); for (var i = 0; i < 400; i++) { var k = d.toISOString().slice(0, 10); if (k > HOY) break; K.push(k); d.setUTCDate(d.getUTCDate() + 1); } K = K.slice(-60); gr += card('Día a día', '', cols(K.map(function (k) { return L.filter(function (v) { return v.f === k; }).length; }), K.map(function (k) { return 'el ' + dm(k); }), K.map(function (k, i) { return i === 0 || i === K.length - 1 ? dm(k) : ''; }))); }
    out.innerHTML = h + '<div class="kj-grid">' + gr + card('Desde qué aparato', '', rows(cuenta(L, function (v) { return v.a || 'Otro'; }))) + '</div>';
  }
  async function trae() {
    var yo = ++pedido, r = await fetch('/api/espacios-pasos?dias=' + F.d + (F.eq ? '&equipo=1' : ''), { headers: { 'x-habitat-auth': await token() } }), j = {}; try { j = await r.json(); } catch (e) {}
    if (yo !== pedido) return; if (!r.ok) { var er = new Error(j.error || 'No se pudo cargar.'); er.status = r.status; throw er; }
    V = j.visitas || []; HOY = j.hoy; pinta(); $('#vUpd').textContent = 'Actualizado ' + new Date(j.actualizado).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  }
  function otra() { trae().catch(function (e) { $('#vOut').innerHTML = '<p class="tt-empty">' + esc(e.message) + '</p>'; }); }
  function grupo(id, f) { $$(id + ' button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.classList.contains('on'))); b.onclick = function () { $$(id + ' button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); f(b); }; }); }
  grupo('#vEsp', function (b) { F.e = b.dataset.e; pinta(); }); grupo('#vDias', function (b) { F.d = +b.dataset.d; otra(); });
  $('#vEq').onchange = function () { F.eq = this.checked; otra(); }; $('#vAct').onclick = otra;
  (async function () {
    if (!A.loggedIn()) { try { sessionStorage.setItem('habitat:ret', '/visitas.html'); } catch (e) {} location.replace('/ingresar.html'); return; }
    try { EST = await fetch('/biblioteca/datos/estudios.json').then(function (r) { return r.json(); }); } catch (e) {}
    try { await trae(); marca(); } catch (e) { $('#ttHola').textContent = e.status === 403 ? 'Este panel es de la dirección' : 'No se pudo cargar el panel'; $('#ttWho').textContent = e.status === 403 ? 'Las visitas las ven los directores de Habitat.' : 'Revisá tu conexión y recargá la página.'; $('.tt-main').innerHTML = ''; return; }
    $('#ttHola').textContent = 'Visitas'; $('#ttWho').textContent = 'Everoom, Deeperoom, Preacheroom y Mi año';
  })();
})();
