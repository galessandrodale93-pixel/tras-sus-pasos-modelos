/* Guarda en la cuenta lo de Preacheroom (prédicas, cuaderno, recorrido, lecciones) y lo une entre dispositivos.
   Mismo sistema que assets/app/cuenta.js, con sus propias filas en «AppIntimidad» (lee y escribe solo el autor): title = «idMiembro~caja», datos = JSON { id: [momento, valor] }, valor 0 = borrado.
   Las pantallas siguen leyendo y escribiendo en localStorage. Entre dos dispositivos gana el cambio más nuevo de cada registro. */
(function () {
  var A = window.HabitatAuth; if (!A) return;
  var COL = 'AppIntimidad', SEP = '~', KS = 'habitat:sinc-pr';
  var KA = 'taller-predicador-1', KM = 'taller-predicas-1', KC = 'taller-cuaderno-1', KT = 'taller-recorrido-1', KL = 'taller-aprende-1', KH = 'taller-hojas-1', KP = 'taller-perfil-1', KI = 'taller-iglesia-1';
  var CLAVES = [KA, KM, KC, KT, KL, KH], TODAS = CLAVES.concat(KP, KI, KS);
  var VISTA = { v: 1, vio: 1, fs: 1, q: 1, dd: 1, vt: 1, vd: 1, org: 1, cu: 1, paso: 1, sig: 1, uso: 1 };// dónde está mirando: cambia en cada toque y no hace falta guardarlo
  var raw = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var get = function (k, d) { try { var v = JSON.parse(raw(k)); return v == null ? d : v; } catch (e) { return d; } };
  var set = function (k, v) { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); };
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  function hash(v) { var s = JSON.stringify(v), h = 5381, g = 52711; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h = h * 33 ^ c; g = g * 31 + c | 0; } return (h >>> 0).toString(36) + (g >>> 0).toString(36); }
  var ord = function (x, no) { var y = {}; Object.keys(x).sort().forEach(function (k) { if (!(no && no[k])) y[k] = x[k]; }); return y; };
  var anio = function (id) { return new Date(+id || 0).getUTCFullYear(); };

  function cajas() {
    var C = {}, pon = function (c, id, v) { (C[c] = C[c] || {})[id] = v; }, S = get(KA, null);
    (S && S.visto ? [S] : []).concat(get(KM, [])).forEach(function (x) { if (x && x.id) pon('predicas-' + anio(x.id), x.id, ord(x, VISTA)); });
    get(KC, []).forEach(function (x) { pon('cuaderno-' + anio(x.id), x.id, ord(x, { id: 1 })); });
    get(KT, []).forEach(function (x) { pon('recorrido', x.id, ord(x, { id: 1 })); });
    var L = get(KL, {}); Object.keys(L.h || {}).forEach(function (k) { pon('aprende', 'h:' + k, 1); }); (L.d || []).forEach(function (k) { pon('aprende', 'd:' + k, 1); }); Object.keys(L.e || {}).forEach(function (k) { if (L.e[k]) pon('aprende', 'e:' + k, L.e[k]); });
    Object.keys(get(KH, {})).forEach(function (k) { pon('hojas', k, 1); });
    return C;
  }
  function volcar(C) {
    var P = [], N = [], R = [], L = { h: {}, d: [], e: {} }, H = {}, l = 0;
    Object.keys(C).forEach(function (c) { var t = c.split('-')[0]; Object.keys(C[c]).forEach(function (id) { var v = C[c][id];
      if (t === 'predicas') P.push(v); else if (t === 'cuaderno') N.push(Object.assign({ id: +id }, v)); else if (t === 'recorrido') R.push(Object.assign({ id: +id }, v)); else if (t === 'hojas') H[id] = 1;
      else if (t === 'aprende') { l++; var k = id.slice(2); if (id[0] === 'h') L.h[k] = 1; else if (id[0] === 'd') L.d.push(k); else L.e[k] = v; } }); });
    P.sort(function (a, b) { return b.id - a.id; }); N.sort(function (a, b) { return b.id - a.id; }); R.sort(function (a, b) { return a.f < b.f ? 1 : a.f > b.f ? -1 : b.id - a.id; }); L.d.sort();
    // la prédica abierta en este dispositivo sigue abierta; en uno nuevo se abre la última
    var S = get(KA, null), nuevo = !S || (!S.visto && !raw(KM)), ab = S && S.visto ? P.filter(function (x) { return x.id === S.id; })[0] : nuevo ? P.filter(function (x) { return x.visto === 2; })[0] : null;
    if (ab) set(KA, Object.assign({}, S || { v: 'home' }, ab)); else if (S && S.visto) set(KA, null);
    P = P.filter(function (x) { return x !== ab; }); set(KM, P.length ? P : null); set(KC, N.length ? N : null); set(KT, R.length ? R : null); set(KH, Object.keys(H).length ? H : null);
    if (l) { L.u = get(KL, {}).u || 0; set(KL, L); } else set(KL, null);
  }
  function anotar(M, C) {
    var now = Date.now();
    Object.keys(C).forEach(function (c) { var m = M[c] = M[c] || {}; Object.keys(C[c]).forEach(function (id) { var h = hash(C[c][id]); if (!has(m, id) || m[id][1] !== h) m[id] = [Math.max(now, has(m, id) ? m[id][0] + 1 : 0), h]; }); });
    Object.keys(M).forEach(function (c) { Object.keys(M[c]).forEach(function (id) { if (M[c][id][1] && !(C[c] && has(C[c], id))) M[c][id] = [Math.max(now, M[c][id][0] + 1), '']; }); });
  }

  var yo = null;
  async function quien() { if (!yo) { var r = await A.api('GET', '/members/v1/members/my'); yo = r.member && r.member.id; if (!yo) throw new Error('miembro'); } return yo; }
  // lo de otra persona se aparta y nunca se mezcla (assets/auth.js hace lo mismo al salir de la cuenta)
  var guardado = function (o) { return 'habitat:depr:' + o; };
  function apartar(o) { var V = {}; TODAS.forEach(function (k) { var v = raw(k); if (v != null) V[k] = v; }); localStorage.setItem(guardado(o), JSON.stringify(V)); TODAS.forEach(function (k) { localStorage.removeItem(k); }); }
  function traer(o) { var V = get(guardado(o), null); if (!V) return; if (!raw(KM) && !(get(KA, {}) || {}).visto) localStorage.removeItem(KA); Object.keys(V).forEach(function (k) { if (raw(k) == null) localStorage.setItem(k, V[k]); }); localStorage.removeItem(guardado(o)); }
  async function filas(o) {
    var L = [], off = 0;
    for (;;) { var r = await A.api('POST', '/wix-data/v2/items/query', { dataCollectionId: COL, query: { filter: { title: { $startsWith: o + SEP } }, sort: [{ fieldName: '_createdDate', order: 'ASC' }], paging: { limit: 100, offset: off } } }); var d = r.dataItems || []; L = L.concat(d); if (d.length < 100) return L; off += 100; }
  }

  var est = 'sin', cuando = 0, foto = null, enCurso = null, reloj = null;
  var mirar = function () { return CLAVES.map(raw).join('\u0001'); };
  async function hacer() {
    var o = await quien(), S = get(KS, null), antes = mirar();
    if (S && S.o && S.o !== o) { apartar(S.o); S = null; }
    traer(o); var otro = mirar() !== antes, R = {}, F = {}, sobran = [];
    (await filas(o)).forEach(function (f) { var x = f.data || {}, c = String(x.title || '').slice(o.length + 1), D = {}; try { D = JSON.parse(x.datos || '{}'); } catch (e) {} if (!R[c]) { R[c] = {}; F[c] = f.id || x._id; } else sobran.push([c, f.id || x._id]); Object.keys(D).forEach(function (id) { if (!has(R[c], id) || D[id][0] > R[c][id][0]) R[c][id] = D[id]; }); });
    // desde acá hasta escribir en el dispositivo no hay esperas: nada de lo que toque la persona se pierde en el medio
    S = get(KS, null) || {}; var M = S.m || {}, C = cajas(), suben = {}, bajan = 0; anotar(M, C);
    var T = {}; Object.keys(M).concat(Object.keys(R)).forEach(function (c) { T[c] = 1; });
    Object.keys(T).forEach(function (c) {
      var m = M[c] = M[c] || {}, r = R[c] = R[c] || {}, l = C[c] = C[c] || {}, I = {}; Object.keys(m).concat(Object.keys(r)).forEach(function (i) { I[i] = 1; });
      Object.keys(I).forEach(function (id) {
        if (!has(m, id) || (has(r, id) && r[id][0] > m[id][0])) { if (r[id][1] === 0) { delete l[id]; m[id] = [r[id][0], '']; } else { l[id] = r[id][1]; m[id] = [r[id][0], hash(r[id][1])]; } bajan++; }
        else if (!has(r, id) || m[id][0] > r[id][0]) { r[id] = [m[id][0], m[id][1] ? l[id] : 0]; suben[c] = 1; }
      });
    });
    sobran.forEach(function (x) { suben[x[0]] = 1; });
    if (bajan) volcar(C);
    set(KS, { o: o, m: M }); foto = mirar();
    if (bajan || otro) document.dispatchEvent(new CustomEvent('preacheroom:datos'));
    for (var c in suben) {
      var data = { title: o + SEP + c, datos: JSON.stringify(R[c]) };
      if (F[c]) await A.api('PUT', '/wix-data/v2/items/' + encodeURIComponent(F[c]), { dataCollectionId: COL, dataItem: { id: F[c], data: Object.assign({ _id: F[c] }, data) } });
      else await A.api('POST', '/wix-data/v2/items', { dataCollectionId: COL, dataItem: { data: data } });
    }
    for (var i = 0; i < sobran.length; i++) await A.api('DELETE', '/wix-data/v2/items/' + encodeURIComponent(sobran[i][1]) + '?dataCollectionId=' + COL).catch(function () {});
  }
  var U = window.PreacheroomCuenta = {
    estado: function () { return est; },
    sync: function () {
      if (enCurso) return enCurso;
      if (!A.loggedIn()) { est = 'sin'; return Promise.resolve(false); }
      est = 'va';
      enCurso = hacer().then(function () { cuando = Date.now(); est = 'ok'; return true; }, function (e) { console.warn('cuenta', e); cuando = Date.now(); est = !A.loggedIn() ? 'sin' : 'mal'; return false; }).then(function (r) { enCurso = null; return r; });
      return enCurso;
    }
  };
  U.sync();
  setInterval(function () { if (document.hidden || enCurso || est === 'sin') return; var f = mirar(); if (foto !== null && f !== foto) { foto = f; clearTimeout(reloj); reloj = setTimeout(U.sync, 2500); } else if (est === 'mal' && Date.now() - cuando > 30000) U.sync(); }, 1500);
  document.addEventListener('visibilitychange', function () { if (document.hidden ? foto !== null && mirar() !== foto : Date.now() - cuando > 60000) U.sync(); });
  window.addEventListener('online', function () { U.sync(); });
})();
