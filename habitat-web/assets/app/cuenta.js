/* Guarda en la cuenta lo de Intimidad y la Biblia (tiempos, subrayados, versículos para orar, meta, barrio) y lo une entre dispositivos.
   Las pantallas siguen leyendo y escribiendo en localStorage (así andan sin internet); esto compara y sincroniza solo.
   Colección «AppIntimidad» (lee y escribe solo el autor): una fila por caja, title = «idMiembro:caja», datos = JSON { id: [momento, valor] }.
   Valor 0 = borrado. Entre dos dispositivos gana el cambio más nuevo de cada registro, nunca la lista entera. */
(function () {
  var A = window.HabitatAuth; if (!A) return;
  var COL = 'AppIntimidad', KS = 'habitat:sinc', KC = 'habitat:corre';
  var KT = 'habitat:tiempos', KB = 'habitat:subrayados', KO = 'habitat:pororar', KX = 'habitat:propias', AJ = { meta: 'habitat:meta', ultimo: 'habitat:ultimo', lugar: 'habitat:lugar' };
  var CLAVES = [KT, KB, KO, KX, AJ.meta, AJ.ultimo, AJ.lugar];
  var raw = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var get = function (k, d) { try { var v = JSON.parse(raw(k)); return v == null ? d : v; } catch (e) { return d; } };
  var set = function (k, v) { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); };
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  function hash(v) { var s = JSON.stringify(v), h = 5381, g = 52711; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h = h * 33 ^ c; g = g * 31 + c | 0; } return (h >>> 0).toString(36) + (g >>> 0).toString(36); }
  var sinId = function (x) { var y = {}; for (var k in x) if (k !== 'id') y[k] = x[k]; return y; };

  /* ---------- localStorage ⇄ cajas ---------- */
  function cajas() {
    var C = {}, pon = function (c, id, v) { (C[c] = C[c] || {})[id] = v; };
    get(KT, []).forEach(function (x) { var m = /^t(\d{13})/.exec(x.id); pon('tiempos-' + new Date(m ? +m[1] : x.i).getUTCFullYear(), x.id, sinId(x)); });
    var S = get(KB, {}); Object.keys(S).forEach(function (k) { pon('subrayados-' + Math.floor((parseInt(k, 10) - 1) / 11), k, S[k]); });
    get(KO, []).forEach(function (x) { pon('pororar', x.id, sinId(x)); });
    get(KX, []).forEach(function (x) { pon('propias', x.id, sinId(x)); });
    Object.keys(AJ).forEach(function (k) { var v = get(AJ[k], null); if (v != null) pon('ajustes', k, v); });
    return C;
  }
  function volcar(C) {
    var T = [], S = {}, O = [], X = [];
    Object.keys(C).forEach(function (c) { var t = c.split('-')[0]; Object.keys(C[c]).forEach(function (id) { var v = C[c][id]; if (t === 'tiempos') T.push(Object.assign({ id: id }, v)); else if (t === 'subrayados') S[id] = v; else if (t === 'pororar') O.push(Object.assign({ id: id }, v)); else if (t === 'propias') X.push(Object.assign({ id: id }, v)); else if (AJ[id]) set(AJ[id], v); }); });
    T.sort(function (a, b) { return b.i - a.i; }); O.sort(function (a, b) { return b.d - a.d; });
    set(KT, T.length ? T : null); set(KB, Object.keys(S).length ? S : null); set(KO, O.length ? O : null); X.sort(function (a, b) { return a.id < b.id ? -1 : 1; }); set(KX, X.length ? X : null);
  }
  // anota en M (momento y huella de cada registro) lo que cambió en este dispositivo
  function anotar(M, C) {
    var n = 0, now = Date.now();
    Object.keys(C).forEach(function (c) { var m = M[c] = M[c] || {}; Object.keys(C[c]).forEach(function (id) { var h = hash(C[c][id]); if (!has(m, id) || m[id][1] !== h) { m[id] = [Math.max(now, has(m, id) ? m[id][0] + 1 : 0), h]; n++; } }); });
    Object.keys(M).forEach(function (c) { Object.keys(M[c]).forEach(function (id) { if (M[c][id][1] && !(C[c] && has(C[c], id))) { M[c][id] = [Math.max(now, M[c][id][0] + 1), '']; n++; } }); });
    return n;
  }

  /* ---------- cuenta ---------- */
  var yo = null;
  async function quien() { if (!yo) { var r = await A.api('GET', '/members/v1/members/my'); yo = r.member && r.member.id; if (!yo) throw new Error('miembro'); } return yo; }
  var guardado = function (o) { return 'habitat:de:' + o; };
  var KL = ['habitat:dj-nuevo', 'habitat:dj-traer']; // lo que llegó de la biblioteca para el diario y todavía no se guardó
  function vaciar() { CLAVES.concat(KS, KC, KL).forEach(function (k) { localStorage.removeItem(k); }); }
  // si en este dispositivo había otra persona, lo suyo se aparta y nunca se mezcla
  function apartar(o) { var V = {}; CLAVES.concat(KS, KC, KL).forEach(function (k) { var v = raw(k); if (v != null) V[k] = v; }); localStorage.setItem(guardado(o), JSON.stringify(V)); vaciar(); }
  // lo apartado se UNE con lo que haya en el aparato. Si se eligiera uno solo, lo que falta se tomaría por borrado y se borraría también de la cuenta.
  function traer(o) {
    var V = get(guardado(o), null); if (!V) return;
    Object.keys(V).forEach(function (k) {
      var hay = get(k, null), va; if (hay == null) { localStorage.setItem(k, V[k]); return; } try { va = JSON.parse(V[k]); } catch (e) { return; }
      if (Array.isArray(va) && Array.isArray(hay)) { var ids = {}; hay.forEach(function (x) { if (x) ids[x.id || x.f] = 1; }); localStorage.setItem(k, JSON.stringify(hay.concat(va.filter(function (x) { return x && !ids[x.id || x.f]; })))); }
      else if (k === KB) localStorage.setItem(k, JSON.stringify(Object.assign({}, va, hay)));
    });
    localStorage.removeItem(guardado(o));
  }
  async function filas(o) {
    var L = [], off = 0;
    for (;;) { var r = await A.api('POST', '/wix-data/v2/items/query', { dataCollectionId: COL, query: { filter: { title: { $startsWith: o + ':' } }, sort: [{ fieldName: '_createdDate', order: 'ASC' }], paging: { limit: 100, offset: off } } }); var d = r.dataItems || []; L = L.concat(d); if (d.length < 100) return L; off += 100; }
  }

  var est = 'sin', cuando = 0, foto = null, vista = null, enCurso = null, reloj = null;
  async function hacer() {
    var o = await quien(), S = get(KS, null), antes = mirar();
    if (S && S.o && S.o !== o) { apartar(S.o); S = null; }
    traer(o); var otro = mirar() !== antes;
    var R = {}, F = {}, sobran = [];
    (await filas(o)).forEach(function (f) { var x = f.data || {}, c = String(x.title || '').slice(o.length + 1), D = {}; try { D = JSON.parse(x.datos || '{}'); } catch (e) {} if (!R[c]) { R[c] = {}; F[c] = f.id || x._id; } else sobran.push([c, f.id || x._id]); Object.keys(D).forEach(function (id) { if (!has(R[c], id) || D[id][0] > R[c][id][0]) R[c][id] = D[id]; }); });
    // desde acá hasta escribir en el dispositivo no hay esperas: nada de lo que toque la persona se pierde en el medio
    S = get(KS, null) || {}; var M = S.m || {}, C = cajas(), suben = {}, bajan = 0;
    // una lista que desapareció entera del aparato no la borró la persona (al borrar todo queda vacía, no ausente): se vuelve a traer de la cuenta
    [[KT, 'tiempos'], [KB, 'subrayados'], [KO, 'pororar'], [KX, 'propias']].forEach(function (x) { if (raw(x[0]) == null) Object.keys(M).forEach(function (c) { if (c.split('-')[0] === x[1]) Object.keys(M[c]).forEach(function (id) { if (M[c][id][1]) delete M[c][id]; }); }); });
    anotar(M, C);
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
    if (bajan || otro) document.dispatchEvent(new CustomEvent('habitat:datos'));
    for (var c in suben) {
      var data = { title: o + ':' + c, datos: JSON.stringify(R[c]) };
      if (F[c]) await A.api('PUT', '/wix-data/v2/items/' + encodeURIComponent(F[c]), { dataCollectionId: COL, dataItem: { id: F[c], data: Object.assign({ _id: F[c] }, data) } });
      else await A.api('POST', '/wix-data/v2/items', { dataCollectionId: COL, dataItem: { data: data } });
    }
    for (var i = 0; i < sobran.length; i++) await A.api('DELETE', '/wix-data/v2/items/' + encodeURIComponent(sobran[i][1]) + '?dataCollectionId=' + COL).catch(function () {});
  }
  var mirar = function () { return CLAVES.map(raw).join('\u0001'); };
  function estado(e) { est = e; U.pintar(); }

  var U = window.HabitatCuenta = {
    sync: function () {
      if (enCurso) return enCurso;
      if (!A.loggedIn()) { estado('sin'); return Promise.resolve(false); }
      estado('va');
      enCurso = hacer().then(function () { cuando = Date.now(); estado('ok'); return true; }, function (e) { console.warn('cuenta', e); estado(!A.loggedIn() ? 'sin' : navigator.onLine === false || !e.status ? 'red' : 'mal'); return false; }).then(function (r) { enCurso = null; return r; });
      return enCurso;
    },
    estado: function () { return est; },
    // <p data-cuenta> muestra si está guardado
    pintar: function () {
      document.querySelectorAll('[data-cuenta]').forEach(function (p) {
        var hay = CLAVES.slice(0, 3).some(function (k) { return raw(k); });
        p.className = 'cu ' + est;
        p.innerHTML = est === 'sin' ? '<span>' + (hay ? 'Tus tiempos y tus marcas están solo en este dispositivo.' : 'Con tu cuenta, tus tiempos y tus marcas quedan guardados.') + ' </span><a href="/ingresar.html?ret=' + encodeURIComponent((window.HABITAT_RUTA || location.pathname).replace(/(\.html)?$/, '.html')) + '">Ingresar y guardarlos</a>'
          : { va: 'Guardando en tu cuenta…', ok: 'Guardado en tu cuenta', red: 'Sin conexión. Se guarda en tu cuenta apenas vuelva internet.', mal: 'No pudimos guardar en tu cuenta. Volvemos a probar en un rato.' }[est];
      });
    }
  };
  // al salir: primero se guarda y después se limpia el dispositivo, para que nadie más vea lo suyo
  var salir = A.logout;
  A.logout = async function () {
    if (A.loggedIn()) { var ok = await Promise.race([U.sync(), new Promise(function (r) { setTimeout(function () { r(false); }, 8000); })]), S = get(KS, null); try { if (S && S.o) { if (ok && !raw(KC) && !raw(KL[1])) vaciar(); else apartar(S.o); } } catch (e) {} }
    return salir.call(A);
  };

  function pronto(ms) { clearTimeout(reloj); reloj = setTimeout(U.sync, ms); }
  function arrancar() {
    U.sync();
    setInterval(function () { if (document.hidden || enCurso) return; var f = mirar(); if (est === 'sin') { if (f !== vista) { vista = f; U.pintar(); } return; } if (foto !== null && f !== foto) { foto = f; pronto(1200); } else if (est !== 'ok' && est !== 'sin' && est !== 'va' && Date.now() - cuando > 30000) { cuando = Date.now(); U.sync(); } }, 1500);
    document.addEventListener('visibilitychange', function () { if (document.hidden ? foto !== null && mirar() !== foto : Date.now() - cuando > 60000) U.sync(); });
    window.addEventListener('online', function () { U.sync(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
