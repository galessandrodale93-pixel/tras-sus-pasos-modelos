/* Mi diario: una hoja continua por mes. La fecha se pone sola, se guarda solo mientras se escribe y a la noche se lee en grande para pasarlo al papel.
   Se usa en la página del diario y en la solapa «Mi diario» de Tiempo con Dios. Cada persona ve solo lo suyo (colección CampusDiario). */
(function () {
var A = window.HabitatAuth, X = window.CampusExtra, esc = X.esc, KB = 'habitat:dh', KV = 'habitat:dh-visto', KN = 'habitat:dj-nuevo', KT = 'habitat:dj-traer';
var MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'], DIA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
// en inglés y portugués, los meses y los días salen en ese idioma. T_: un texto que se arma en el momento
var LG = window.HAB_LANG || 'es', F = window.HAB_FECHA, T_ = function (t) { return window.HAB_T ? window.HAB_T(t) : t; };
if (F) { MES = MES.map(function (x, i) { return F(new Date(2027, i, 1), { month: 'long' }); }); DIA = DIA.map(function (x, i) { return F(new Date(2027, 0, 3 + i), { weekday: 'long' }); }); }
var el, yo = '', mes, L = [], abierto = null, busca = '', turno = 0, E = null, hoyK = '', toques = 0;
var ls = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, pon = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
var $ = function (s) { return el.querySelector(s); }, dk = function (f) { return f.getFullYear() + '-' + ('0' + (f.getMonth() + 1)).slice(-2) + '-' + ('0' + f.getDate()).slice(-2); };
var ic = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
var I = { ant: ic('<path d="M14.5 6l-6 6 6 6"/>'), sig: ic('<path d="M9.5 6l6 6-6 6"/>'), lupa: ic('<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5L20 20"/>'), luna: ic('<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>'), lapiz: ic('<path d="M5 19l1-4L16.5 4.5l3 3L9 18z"/>'), ok: ic('<path d="M5.5 12.5l4.300 4.300L18.5 8"/>'), x: ic('<path d="M6 6l12 12M18 6L6 18"/>') };
var nomDia = function (f, largo) { if (F && largo) return F(f, Object.assign({ weekday: 'long', day: 'numeric', month: 'long' }, f.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {})); return DIA[f.getDay()] + ' ' + f.getDate() + (largo ? ' de ' + MES[f.getMonth()].toLowerCase() + (f.getFullYear() !== new Date().getFullYear() ? ' de ' + f.getFullYear() : '') : ''); };
var lleno = function (e) { return !!((e.texto || '').trim() || (e.title || '').trim() || e.cita || e.versiculo); };

/* ---- datos ---- */
async function pedir(filter) {
  var R = [], off = 0;
  for (;;) {
    var r = await A.api('POST', '/wix-data/v2/items/query', { dataCollectionId: 'CampusDiario', query: { filter: filter || {}, sort: [{ fieldName: 'fecha', order: 'DESC' }], paging: { limit: 100, offset: off } } }), D = r.dataItems || [];
    D.forEach(function (d) { var x = d.data || {}; x._id = d.id || x._id; x.f = X.date(x.fecha) || X.date(x._createdDate) || new Date(); R.push(x); });
    if (D.length < 100 || off > 4000) return R; off += 100;
  }
}
var rango = function (a, b) { return { $and: [{ fecha: { $gte: { $date: a.toISOString() } } }, { fecha: { $lt: { $date: b.toISOString() } } }] }; };
var delMes = function (m) { return pedir(rango(new Date(m.getFullYear(), m.getMonth(), 1), new Date(m.getFullYear(), m.getMonth() + 1, 1))); };
/* Si la misma hoja se escribió en otro aparato, se junta y nunca se pisa: lo que sumó cada uno queda en su lugar.
   Solo si los dos cambiaron el mismo pedazo quedan las dos versiones. rem: lo de la cuenta · base: lo último que tenían igual · loc: lo de acá.
   cambio() dice qué hacerle a loc: [desde, cuántas letras saca, qué pone], o null si no hay nada que sumar. */
function zona(b, t) { var a = 0, z = 0, m = Math.min(b.length, t.length); while (a < m && b[a] === t[a]) a++; while (z < m - a && b[b.length - 1 - z] === t[t.length - 1 - z]) z++;
  var fin = function (x, i) { return i < 0 || i >= x.length || /\s/.test(x[i]); };
  if (b !== t) { while (a && !fin(b, a - 1) && !(fin(b, a) && fin(t, a))) a--; while (z && !fin(b, b.length - z) && !(fin(b, b.length - z - 1) && fin(t, t.length - z - 1))) z--; } // por palabras enteras
  return { a: a, b: b.length - z, x: t.slice(a, t.length - z) }; }
function cambio(rem, base, loc) {
  rem = rem || ''; base = base || ''; if (rem === base || loc.indexOf(rem) >= 0) return null;
  var r = zona(base, rem), l = zona(base, loc), mismo = r.a === r.b && l.a === l.b && r.a === l.a;
  if (!mismo && r.b <= l.a) return [r.a, r.b - r.a, r.x];
  if (!mismo && l.b <= r.a) return [r.a + loc.length - base.length, r.b - r.a, r.x];
  if (mismo) { if (l.x.indexOf(r.x.trim()) >= 0) return null; if (r.x.indexOf(l.x.trim()) >= 0) return [l.a, l.x.length, r.x]; return [l.a + l.x.length, 0, '\n\n' + r.x.trim() + (/^\S/.test(base.slice(l.a)) ? '\n\n' : '')]; }
  var n = rem.split('\n').filter(function (x) { return x.trim() && loc.indexOf(x.trim()) < 0 && base.indexOf(x.trim()) < 0; }).join('\n'); return n ? [loc.length, 0, '\n\n' + n] : null;
}
var aplica = function (t, c) { return c ? t.slice(0, c[0]) + c[2] + t.slice(c[0] + c[1]) : t; };
/* lo que llegó de otro aparato entra también en el cuadro, aunque se siga escribiendo, y el cursor queda donde estaba */
function suma(e, de, c) {
  var v = e.texto || '', p = c[0], q = c[1], x = c[2], t = e._ta; if (v !== de) { var w = zona(de, v); if (p >= w.b) p += v.length - de.length; else if (p + q > w.a) { p = v.length; q = 0; x = '\n\n' + x.trim(); } }
  var sac = v.slice(p, p + q), ix = Math.max(0, x.indexOf(sac.trim()) - sac.search(/\S|$/)), va = function (s) { return s <= p ? s : s >= p + q ? s + x.length - q : p + ix + s - p; }; e.texto = aplica(v, [p, q, x]);
  if (!t || !t.isConnected) return; var s = document.activeElement === t && [va(t.selectionStart), va(t.selectionEnd)]; t.value = e.texto; if (s) t.setSelectionRange(s[0], s[1]); crece(t);
}
var citaVe = function (e) { var c = e._ta && e._ta.isConnected && e._ta.parentNode.querySelector('.dj-ci'); if (!c) return; c.querySelectorAll('input').forEach(function (i) { i.value = e[i.dataset.k] || ''; }); if (e.cita || e.versiculo) { c.hidden = false; var b = c.parentNode.querySelector('[data-x=cita]'); if (b) b.remove(); } };
/* lo que todavía no llegó a la cuenta: un lugar por hoja y por persona, así una hoja no pisa a la otra */
var pend = function () { var p = ls(KB, null); return (Array.isArray(p) ? p : p ? [p] : []).filter(function (x) { return x && x.f; }); }, llave = function (x) { return x.k || x.id || dk(new Date(x.f)); };
var saca = function (k) { var p = pend().filter(function (x) { return x.o !== yo || llave(x) !== k; }); return pon(KB, p.length ? p : null); };
/* Si los dos aparatos guardan en el mismo momento, el último tapa al otro. Por eso se recuerda lo que había antes de guardar (_ant) y un rato después se mira:
   si lo de acá no está, se junta otra vez partiendo de ahí. */
function comun(e, rem) { return e._ant != null && rem !== e._base && rem.indexOf(zona(e._ant, e._base || '').x.trim()) < 0 ? e._ant : e._base; }
async function repasa(e) { if (e._sucia || e._ant == null) return; try { var r = (await pedir({ _id: { $eq: e._id } }))[0]; if (!r || e._sucia) return; if ((r.texto || '') === e._base) { e._ant = null; return; } e._sucia = true; guardar(e); } catch (x) {} }
function guardar(e) { // de a uno por hoja, en orden
  clearTimeout(e._t); e._t = 0;
  e._cola = (e._cola || Promise.resolve()).then(async function () {
    if (!e._sucia) return; e._sucia = false; clearTimeout(e._v); var txt = e.texto || '', an = null;
    try {
      if (e._id) { var r = (await pedir({ _id: { $eq: e._id } }))[0]; if (r) { an = r.texto || ''; var j = cambio(r.texto, r.texto === e._env ? r.texto : comun(e, an), txt); if (j) { suma(e, txt, j); txt = aplica(txt, j); } if (!e._tc && ((r.cita || '') !== (e.cita || '') || (r.versiculo || '') !== (e.versiculo || ''))) { e.cita = r.cita; e.versiculo = r.versiculo; citaVe(e); } if (r.papel && !e._tp) e.papel = true; } }
      else if (!lleno(e)) return;
      // si la vez anterior se guardó pero se cortó la respuesta, la hoja ya está: se sigue en esa
      if (!e._id && e._env) { var ya = (await pedir(rango(new Date(new Date(e.f).setHours(0, 0, 0, 0)), new Date(new Date(e.f).setHours(24, 0, 0, 0))))).filter(function (x) { return !x.stepId && !x.title && x.texto === e._env; })[0]; if (ya) e._id = ya._id; }
      e._env = txt; var id = await X.saveEntry(Object.assign({}, e, { texto: txt })); if (!e._id) e._id = id; e._base = txt; e._env = null; e._ant = an; if (window.HabitatAnio && txt.trim() && dk(new Date()) === dk(e.f)) window.HabitatAnio.una('di', dk(e.f)); // solo el día, para la insignia del diario
      if (an != null && !e._sucia) e._v = setTimeout(function () { repasa(e); }, 2500);
      if (!e._sucia) { saca(e._k); estado(e, 'Guardado'); } else guardar(e);
    } catch (x) { e._sucia = true; estado(e, e._lleno ? 'Sin conexión y sin lugar en el aparato: copiá lo que escribiste' : 'Sin conexión: queda guardado en este aparato'); clearTimeout(e._t); e._t = setTimeout(function () { guardar(e); }, 15000); }
  });
  return e._cola;
}
function estado(e, t) { if (e._st) e._st.textContent = t; }
function toco(e) { toques++; e._sucia = true; estado(e, 'Guardando…'); e._k = e._k || e._id || dk(e.f); var p = pend().filter(function (x) { return x.o !== yo || llave(x) !== e._k; }); p.push({ o: yo, k: e._k, id: e._id || '', f: e.f.toISOString(), base: e._base || '', texto: e.texto || '', cita: e.cita || '', versiculo: e.versiculo || '' }); e._lleno = !pon(KB, p); clearTimeout(e._t); e._t = setTimeout(function () { guardar(e); }, 1200); }
async function rescatar() { // lo último que no llegó a guardarse
  var B = pend().filter(function (x) { return x.o === yo; }); for (var i = 0; i < B.length; i++) await unaMas(B[i]);
}
async function unaMas(b) {
  var r = b.id ? (await pedir({ _id: { $eq: b.id } }))[0] : (await pedir(rango(new Date(new Date(b.f).setHours(0, 0, 0, 0)), new Date(new Date(b.f).setHours(24, 0, 0, 0))))).filter(function (x) { return !x.stepId && !x.title; })[0];
  var o = r || { f: new Date(b.f) }; o.texto = aplica(b.texto, cambio(o.texto, b.base, b.texto)); o.cita = b.cita || o.cita; o.versiculo = b.versiculo || o.versiculo;
  if (lleno(o)) await X.saveEntry(o); saca(llave(b));
}

/* lo que llega de la biblioteca: un versículo para escribir hoy, y lo que se había escrito allá antes de unir los diarios */
var nuevo = function () { var p = ls(KN, null); if (p && Date.now() - p.d > 6048e5) { pon(KN, null); p = null; } return p; };
async function traer() { var T = ls(KT, []); while (T.length) { var e = T[0]; await X.saveEntry(Object.assign({}, e, { f: new Date(e.f) })); T.shift(); pon(KT, T.length ? T : null); } }
function recibir() {
  var p = nuevo(); if (!p || !E) return; pon(KN, null);
  if (!E.cita && !E.versiculo) { E.cita = p.cita; E.versiculo = p.versiculo; E._tc = true; } else if (E.cita !== p.cita) E.texto = (E.texto ? E.texto.replace(/\s+$/, '') + '\n\n' : '') + '«' + p.versiculo + '» ' + p.cita + '\n';
  if (E._base == null) E._base = ''; pintar(); toco(E); var t = E._ta; if (t) { t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length); setTimeout(function () { var h = t.closest('.dj-d'); h.style.scrollMarginTop = '160px'; h.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 350); }
}

/* ---- pantalla ---- */
var crece = function (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
var BASE = '<details class="dj-pq"><summary>Meditar de día y de noche</summary><div><blockquote>«…se deleitan en la ley del Señor meditando en ella día y noche.» <cite>Salmo 1:2</cite></blockquote><p>Meditar es volver sobre lo que Dios dijo hasta que se queda en el corazón. Por eso este diario acompaña todo el día:</p><ol><li><b>De día, escribilo.</b> Anotá lo que Dios te va hablando, en el momento.</li><li><b>Pasalo al papel.</b> Dios le pidió al rey que hiciera su propia copia de la ley y la leyera todos los días (Deuteronomio 17:18-19). Lo que escribís con tu mano se graba más.</li><li><b>De noche, leelo.</b> Que sea lo último antes de dormir. Al volver a leerlo, lo retenés todavía más.</li></ol><p class="jo">«Medita en él de día y de noche para asegurarte de obedecer todo lo que allí está escrito.» <cite>Josué 1:8</cite></p></div></details>';
function marco() {
  el.innerHTML = '<div class="dj">' + BASE + '<div class="dj-m"><button type="button" data-a="ant" aria-label="Mes anterior">' + I.ant + '</button><h2 id="djM" data-notr></h2><button type="button" data-a="sig" aria-label="Mes siguiente">' + I.sig + '</button><button type="button" data-a="lupa" aria-label="Buscar en mi diario">' + I.lupa + '</button></div><input id="djQ" type="search" placeholder="Buscar en todo mi diario…" aria-label="Buscar en mi diario" hidden><div class="dj-h" id="djL"></div><p class="dj-w">Descargar en Word: <button type="button" data-a="wm">este mes</button> · <button type="button" data-a="wa">todo el año</button></p></div>';
  var d = $('.dj-pq'); if (!ls(KV, 0)) d.open = true; d.addEventListener('toggle', function () { pon(KV, 1); });
  $('#djQ').addEventListener('input', function () { var v = this.value.trim(), t = ++turno; busca = v; clearTimeout(marco.t); marco.t = setTimeout(async function () { if (!v) return cargar(); var T; try { T = await pedir(); } catch (e) { return falla(); } if (t !== turno) return; var n = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }; L = T.filter(function (e) { return n([e.title, e.texto, e.cita, e.versiculo, e.clase].join(' ')).indexOf(n(v)) >= 0; }); pintar(); }, 350); });
}
function falla() {
  $('#djM').textContent = busca ? T_('Resultados') : MES[mes.getMonth()] + ' ' + mes.getFullYear();
  var q = yo || (ls('habitat:sinc', null) || {}).o, hay = !busca && pend().some(function (x) { return x.o === q; });
  $('#djL').innerHTML = '<div class="cx-empty" style="text-align:center"><p>No pudimos cargar tu diario. Revisá la conexión.' + (hay ? ' Lo último que escribiste está guardado en este aparato.' : '') + '</p><p style="margin-top:14px"><button type="button" class="btn btn-line" data-a="otra">Probar de nuevo</button></p></div>';
}
var falto = function () { return !!$('[data-a=otra]'); }, otra = function () { busca ? $('#djQ').dispatchEvent(new Event('input')) : abrir(); };
// vuelve a pedir el mes sin tocar lo que se esté escribiendo
var alDia = function () { if (!busca && !abierto && !document.getElementById('djN') && !L.some(function (e) { return e._sucia; })) cargar(); };
function cita(e) { return e.cita || e.versiculo ? '<blockquote data-notr>' + esc(e.versiculo || '') + (e.cita ? ' <cite>' + esc(e.cita) + '</cite>' : '') + '</blockquote>' : ''; }
function hoja(e, hoy) { // la hoja que se está escribiendo
  var d = document.createElement('section'); d.className = 'dj-d ed';
  d.innerHTML = '<div class="dj-c"><h3 data-notr>' + nomDia(e.f, !!busca) + '</h3><small aria-live="polite">' + (hoy ? 'Hoy' : '') + '</small></div>' + (e.title ? '<b class="ti" data-notr>' + esc(e.title) + '</b>' : '') + '<label class="dj-lb" for="dj-' + (hoy ? 'hoy' : 'ed') + '">Lo que Dios me habló ' + (hoy ? 'hoy' : 'ese día') + '</label><textarea data-notr id="dj-' + (hoy ? 'hoy' : 'ed') + '" placeholder="Empezá a escribir acá…"></textarea><div class="dj-ci"' + (e.cita || e.versiculo ? '' : ' hidden') + '><input maxlength="80" data-k="cita" placeholder="Cita bíblica (ej. Juan 15:5)" aria-label="Cita bíblica"><input maxlength="600" data-k="versiculo" placeholder="Versículo o frase que te marcó" aria-label="Versículo"></div><div class="dj-a">' + (e.cita || e.versiculo ? '' : '<button type="button" data-x="cita">+ Sumar un versículo</button>') + (hoy ? '' : '<button type="button" data-x="fin">Listo</button><button type="button" data-x="borrar">Borrar</button>') + '</div>';
  var t = d.querySelector('textarea'); t.value = e.texto || ''; if (e._base == null) e._base = e.texto || ''; e._ta = t; e._st = d.querySelector('small');
  t.addEventListener('input', function () { e.texto = t.value; if (e.papel) { e.papel = false; e._tp = true; } crece(t); toco(e); });
  t.addEventListener('blur', function () { if (e._sucia) guardar(e); });
  d.querySelectorAll('.dj-ci input').forEach(function (i) { i.value = e[i.dataset.k] || ''; i.addEventListener('input', function () { e._tc = true; e[i.dataset.k] = i.value; toco(e); }); });
  d.addEventListener('click', async function (ev) {
    var b = ev.target.closest('[data-x]'); if (!b) return;
    if (b.dataset.x === 'cita') { d.querySelector('.dj-ci').hidden = false; b.remove(); d.querySelector('.dj-ci input').focus(); }
    if (b.dataset.x === 'fin') { if (e._sucia) await guardar(e); abierto = null; pintar(); }
    if (b.dataset.x === 'borrar') { if (b.dataset.ok !== '1') { b.dataset.ok = '1'; b.textContent = '¿Seguro? Tocá de nuevo'; return; } clearTimeout(e._t); e._sucia = false; try { await e._cola; await X.removeEntry(e._id); saca(e._k || e._id); L = L.filter(function (x) { return x !== e; }); abierto = null; pintar(); } catch (x) { b.textContent = 'No se pudo borrar'; } }
  });
  return d;
}
function pintar() {
  var c = $('#djL'), ahora = new Date(), esMes = mes.getFullYear() === ahora.getFullYear() && mes.getMonth() === ahora.getMonth();
  $('#djM').textContent = busca ? T_('Resultados') : MES[mes.getMonth()] + ' ' + mes.getFullYear(); $('[data-a=sig]').disabled = esMes || !!busca; $('[data-a=ant]').disabled = !!busca;
  c.innerHTML = ''; hoyK = dk(ahora); var V = L.slice();
  if (esMes && !busca) { E = V.find(function (e) { return dk(e.f) === hoyK && !e.stepId && !e.title; }) || null; if (!E) { E = { f: ahora, texto: '', _base: '' }; L.unshift(E); } V = L.filter(function (e) { return e !== E; }); c.appendChild(hoja(E, true)); var bn = document.createElement('button'); bn.type = 'button'; bn.className = 'dj-n'; bn.dataset.a = 'noche'; bn.innerHTML = I.luna + '<span>Leer antes de dormir</span>'; c.appendChild(bn); }
  V = V.filter(lleno); var ant = E && esMes && !busca ? hoyK : '';
  V.forEach(function (e) {
    if (e === abierto) { c.appendChild(hoja(e, false)); ant = dk(e.f); return; }
    var s = document.createElement('section'), k = dk(e.f); s.className = 'dj-d'; s._e = e;
    s.innerHTML = (k !== ant || e.clase ? '<div class="dj-c"><h3 data-notr>' + (k !== ant ? nomDia(e.f, !!busca) : '') + '</h3><small>' + (e.clase ? '<span data-notr>' + esc(e.clase) + '</span>' : '') + '</small></div>' : '') + (e.title && e.title !== e.clase ? '<b class="ti" data-notr>' + esc(e.title) + '</b>' : '') + cita(e) + '<p data-notr>' + esc(e.texto || '') + '</p><div class="dj-a"><button type="button" data-a="ed">Editar</button><button type="button" data-a="leer">Leer</button>' + (e.papel ? '<span>' + I.ok + 'Pasado al papel</span>' : '') + '</div>';
    c.appendChild(s); ant = k;
  });
  if (!V.length && (busca || !esMes)) c.innerHTML = '<p class="cx-empty">' + (busca ? 'No encontramos nada con esa búsqueda.' : 'En este mes no hay nada escrito.') + '</p>';
  c.querySelectorAll('textarea').forEach(crece);
}
async function cargar() {
  var t = ++turno, tq = toques; if (!L.length) $('#djL').innerHTML = '<p class="cx-empty">Cargando tu diario…</p>';
  try { var N = await delMes(mes); if (t !== turno || tq !== toques) return; L = N; pintar(); } catch (e) { if (t === turno && !L.length) falla(); }
}
var salvarTodo = function () { return Promise.all(L.filter(function (e) { return e._sucia; }).map(guardar)); };

/* ---- la noche: letra grande sobre papel cálido, con la pantalla prendida mientras se copia ---- */
function noche(D) {
  var ya = document.getElementById('djN'); if (ya) ya.remove();
  var n = document.createElement('div'), T = +ls('habitat:dh-letra', 21), luz = null; n.id = 'djN'; n.setAttribute('role', 'dialog'); n.setAttribute('aria-modal', 'true'); n.setAttribute('aria-label', 'Leer antes de dormir');
  var hoy = D.length && dk(D[0].f) === dk(new Date()), papel = D.length && D.every(function (e) { return e.papel; });
  n.innerHTML = '<div class="in"><div class="to"><button type="button" data-n="-" aria-label="Letra más chica">A−</button><button type="button" data-n="+" aria-label="Letra más grande">A+</button><button type="button" data-n="x" aria-label="Cerrar">' + I.x + '</button></div><small>' + (hoy ? 'Lo que Dios me habló hoy' : 'Lo que Dios me habló') + '</small><h2 data-notr>' + (D.length ? nomDia(D[0].f, true) : '') + '</h2><div class="tx" data-notr></div>' + (D.length ? '<button type="button" class="pa" data-n="papel" aria-pressed="' + !!papel + '">' + (papel ? I.ok : I.lapiz) + '<span>' + (papel ? 'Pasado al papel' : 'Ya lo pasé al papel') + '</span></button>' : '') + '<p class="ve">«…meditando en ella día y noche.» <cite>Salmo 1:2</cite></p></div>';
  var tx = n.querySelector('.tx'); tx.style.fontSize = T + 'px';
  tx.innerHTML = D.length ? D.map(function (e) { return (e.title && e.title !== e.clase ? '<b>' + esc(e.title) + '</b>' : '') + cita(e) + '<p>' + esc(e.texto || '') + '</p>'; }).join('') : '<p>' + T_('Todavía no escribiste nada. Volvé a la hoja y anotá lo que Dios te habló hoy.') + '</p>';
  var foco = document.activeElement, cerrar = function () { n.remove(); document.documentElement.classList.remove('dj-lee'); document.removeEventListener('keydown', tecla); if (luz) try { luz.release(); } catch (e) {} if (foco && foco.focus) foco.focus({ preventScroll: true }); }, tecla = function (e) { if (e.key === 'Escape') cerrar(); };
  n.addEventListener('click', async function (ev) {
    var b = ev.target.closest('[data-n]'); if (!b) return; var a = b.dataset.n; if (a === 'x') return cerrar();
    if (a === 'papel') { // se guarda como cualquier cambio de la hoja, así no pisa lo que se escribió en otro aparato. Un segundo toque lo desmarca.
      var si = b.getAttribute('aria-pressed') !== 'true', pone = function (v, t) { b.setAttribute('aria-pressed', v); b.innerHTML = (v ? I.ok : I.lapiz) + '<span>' + t + '</span>'; }; pone(si, si ? 'Pasado al papel' : 'Ya lo pasé al papel');
      try { for (var i = 0; i < D.length; i++) { var e = D[i]; if (e._base == null) e._base = e.texto || ''; e.papel = si; e._tp = true; e._sucia = true; await guardar(e); if (e._sucia) { e.papel = !si; throw 0; } } if (!abierto) pintar(); } catch (x) { pone(!si, 'No se guardó. Tocá de nuevo'); } return; }
    T = Math.max(17, Math.min(34, T + (a === '+' ? 2 : -2))); tx.style.fontSize = T + 'px'; pon('habitat:dh-letra', T);
  });
  document.body.appendChild(n); document.documentElement.classList.add('dj-lee'); document.addEventListener('keydown', tecla); n.querySelector('[data-n=x]').focus();
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(function (l) { luz = l; if (!n.isConnected) l.release(); }).catch(function () {}); } catch (e) {}
}

/* ---- Word (.docx) armado en el aparato ---- */
function zip(F) {
  var te = new TextEncoder(), P = [], C = [], off = 0, tb = []; for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tb[i] = c >>> 0; }
  F.forEach(function (f) { var n = te.encode(f[0]), d = te.encode(f[1]), c = 0xFFFFFFFF; for (var i = 0; i < d.length; i++) c = tb[(c ^ d[i]) & 255] ^ (c >>> 8); c = (c ^ 0xFFFFFFFF) >>> 0;
    var cab = function (cen) { var b = new DataView(new ArrayBuffer(cen ? 46 : 30)), o = cen ? 2 : 0; b.setUint32(0, cen ? 0x02014b50 : 0x04034b50, true); if (cen) b.setUint16(4, 20, true); b.setUint16(4 + o, 20, true); b.setUint16(6 + o, 0x800, true); b.setUint16(12 + o, 0x21, true); b.setUint32(14 + o, c, true); b.setUint32(18 + o, d.length, true); b.setUint32(22 + o, d.length, true); b.setUint16(26 + o, n.length, true); if (cen) b.setUint32(42, off, true); return new Uint8Array(b.buffer); };
    var l = cab(false); C.push(cab(true), n); P.push(l, n, d); off += l.length + n.length + d.length; });
  var cl = C.reduce(function (a, x) { return a + x.length; }, 0), z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, F.length, true); z.setUint16(10, F.length, true); z.setUint32(12, cl, true); z.setUint32(16, off, true);
  return P.concat(C, [new Uint8Array(z.buffer)]);
}
async function descargar(que) {
  await salvarTodo(); var m = mes || new Date(), anio = que !== 'mes', T = (anio ? await pedir(rango(new Date(m.getFullYear(), 0, 1), new Date(m.getFullYear() + 1, 0, 1))) : await delMes(m)).filter(lleno).reverse(), ult = '', dia = '';
  var x = function (t) { return esc(String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')); }, p = function (t, sz, o) { o = o || {}; return '<w:p><w:pPr>' + (o.nv ? '<w:pStyle w:val="Heading' + o.nv + '"/>' : '') + '<w:spacing w:before="' + (o.an || 0) + '" w:after="' + (o.de == null ? 120 : o.de) + '"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Cambria" w:hAnsi="Cambria" w:cs="Cambria"/>' + (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + '<w:color w:val="' + (o.c || '222222') + '"/><w:sz w:val="' + sz + '"/></w:rPr><w:t xml:space="preserve">' + x(t) + '</w:t></w:r></w:p>'; };
  var B = p(T_('Mi diario') + ' · ' + (anio ? '' : MES[m.getMonth()] + ' ') + m.getFullYear(), 44, { c: '10251D', de: 240 });
  T.forEach(function (e) { var k = MES[e.f.getMonth()]; if (anio && k !== ult) { B += p(k, 36, { c: '8A6A34', an: 360, nv: 1 }); ult = k; } if (dk(e.f) !== dia) { B += p(nomDia(e.f), 26, { b: 1, c: '8A6A34', an: 240, nv: 2 }); dia = dk(e.f); } if (e.clase) B += p(e.clase, 20, { c: '5D6B64' }); if (e.title && e.title !== e.clase) B += p(e.title, 24, { b: 1 }); if (e.versiculo || e.cita) B += p((e.versiculo ? '«' + e.versiculo + '» ' : '') + (e.cita || ''), 24, { i: 1 }); String(e.texto || '').split('\n').forEach(function (l) { B += p(l, 24); }); });
  if (!T.length) B += p(T_('Todavía no hay nada escrito.'), 24);
  var H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', nom = T_('Mi diario') + ' ' + (anio ? '' : MES[m.getMonth()] + ' ') + m.getFullYear() + '.docx';
  var est = function (n) { return '<w:style w:type="paragraph" w:styleId="Heading' + n + '"><w:name w:val="heading ' + n + '"/><w:pPr><w:keepNext/><w:outlineLvl w:val="' + (n - 1) + '"/></w:pPr></w:style>'; }, W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  var b = new Blob(zip([['[Content_Types].xml', H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'], ['_rels/.rels', H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="' + R + '/officeDocument" Target="word/document.xml"/></Relationships>'], ['word/_rels/document.xml.rels', H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="' + R + '/styles" Target="styles.xml"/></Relationships>'], ['word/styles.xml', H + '<w:styles ' + W + '><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>' + est(1) + est(2) + '</w:styles>'], ['word/document.xml', H + '<w:document ' + W + '><w:body>' + B + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1300" w:right="1300" w:bottom="1300" w:left="1300" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>']]), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  var f = null; try { f = new File([b], nom, { type: b.type }); } catch (e) {}
  if (f && matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nom; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

async function abrir() {
  $('#djL').innerHTML = '<p class="cx-empty">Cargando tu diario…</p>';
  try { var m = (await A.api('GET', '/members/v1/members/my')).member; yo = (m && m.id) || ''; } catch (e) {}
  if (!yo) return falla(); try { await rescatar(); await traer(); } catch (e) {}
  await cargar(); recibir();
}
async function montar(donde) {
  el = donde;
  if (!A || !A.loggedIn()) { el.innerHTML = (function (p) { return p ? '<blockquote style="max-width:560px;margin:0 auto 18px;text-align:center;font:500 21px/1.45 var(--serif)" data-notr>' + esc(p.versiculo) + ' <cite style="display:block;font:600 15px/1.4 var(--sans,inherit);margin-top:8px">' + esc(p.cita) + '</cite></blockquote>' : ''; })(nuevo()) + '<p class="cx-empty" style="text-align:center">' + (nuevo() ? 'Este versículo te espera. Ingresá, y escribí lo que Dios te habló: tu diario se guarda en tu cuenta.' : 'Escribí de día lo que Dios te habla, y a la noche leelo antes de dormir. Se guarda en tu cuenta y solo lo ves vos.') + '</p><p style="text-align:center"><a class="btn btn-gold" href="/ingresar.html?ret=' + encodeURIComponent('/intimidad.html') + '">Ingresar</a></p>'; return; }
  if ($('.dj')) { el.querySelectorAll('textarea').forEach(crece); if (falto()) otra(); else if (yo) alDia(); return; }
  mes = new Date(); mes = new Date(mes.getFullYear(), mes.getMonth(), 1); marco();
  el.addEventListener('click', async function (ev) {
    var b = ev.target.closest('[data-a]'); if (!b) return; var a = b.dataset.a, s = b.closest('.dj-d'), e = s && s._e;
    if (a === 'ant' || a === 'sig') { await salvarTodo(); mes = new Date(mes.getFullYear(), mes.getMonth() + (a === 'ant' ? -1 : 1), 1); abierto = null; L = []; cargar(); }
    if (a === 'otra') otra();
    if (a === 'lupa') { var i = $('#djQ'); i.hidden = !i.hidden; if (i.hidden) { if (busca) { i.value = ''; busca = ''; L = []; cargar(); } } else { salvarTodo(); i.focus(); } }
    if (a === 'ed') { if (abierto && abierto._sucia) await guardar(abierto); abierto = e; pintar(); var t = $('#dj-ed'); if (t) { t.focus(); } }
    if (a === 'leer') noche([e]);
    if (a === 'noche') { await Promise.race([salvarTodo(), new Promise(function (r) { setTimeout(r, 2500); })]); var V = L.filter(lleno); if (!V.length && !busca) try { V = (await delMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))).filter(lleno); } catch (x) {} var k = V.length ? dk(V[0].f) : ''; noche(V.filter(function (x) { return dk(x.f) === k; })); }
    if (a === 'wm' || a === 'wa') { var o = b.textContent; b.textContent = 'preparando…'; try { await descargar(a === 'wm' ? 'mes' : 'anio'); b.textContent = o; } catch (x) { b.textContent = 'no se pudo, tocá de nuevo'; } }
  });
  await abrir();
  window.addEventListener('online', function () { if (falto()) otra(); });
  document.addEventListener('visibilitychange', async function () {
    if (document.hidden) { salvarTodo(); return; }
    if (!el.isConnected || busca || abierto || document.getElementById('djN') || L.some(function (e) { return e._sucia; })) return;
    var ahora = new Date(); if (hoyK && hoyK !== dk(ahora) && dk(mes).slice(0, 7) === hoyK.slice(0, 7)) mes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
    if (!E || document.activeElement !== E._ta || hoyK !== dk(ahora)) cargar();
  });
}
if (nuevo()) window.HabitatLlega = true;
// al volver de ingresar, directo a la hoja donde espera el versículo
if (!location.hash && /intimidad/.test(window.HABITAT_RUTA || location.pathname) && A && A.loggedIn() && nuevo()) history.replaceState(null, '', '#diario');
window.HabitatDiario = { montar: montar, descargar: descargar };
})();
