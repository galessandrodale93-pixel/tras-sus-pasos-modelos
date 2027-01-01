/* El registro del año: lo mínimo para el resumen de diciembre y las insignias. Qué se hizo, qué día y cuántas veces.
   Nunca guarda lo que alguien escribe: ni diarios, ni oraciones, ni notas, ni prédicas.
   Vive en «AppIntimidad» (lee y escribe solo el autor): una fila por año, title = «idMiembro^2027», datos = JSON { c, n }.
   c: cosas que pasan una sola vez, { "cl.42.3": ["0105"] } = el 5 de enero abrió ese capítulo. Con segundo valor (momento) si se puede deshacer; 0 = deshecha.
   n: cuentas por día y por aparato, { "0105.k3f9a1": { or: 2 } }. Cada aparato sube solo la suya, así al unir dos no se suma dos veces.
   Unir siempre da lo mismo en cualquier orden y nunca achica: un aparato viejo o sin internet no puede borrar nada.
   Códigos · Deeperoom: dv devocional leído, or oró por un pedido, ay día de ayuno · Everoom: cl capítulo, es día de estudio, le lección, sb subrayado, pq pregunta a Esdras, me minutos
   Preacheroom: lp lección, pf prédica terminada, mp minutos. Lo demás (tiempos, diario, respuestas, prédicas dadas) ya está en la cuenta con su fecha. */
(function () {
  if (window.HabitatAnio) return;
  var COL = 'AppIntimidad', SEP = '^', ESP = /biblioteca|everoom/.test(window.HABITAT_RUTA || location.pathname) ? 'e' : /preacheroom/.test(window.HABITAT_RUTA || location.pathname) ? 'p' : 'd';
  var K = 'habitat:anio-' + ESP, KA = 'habitat:anio-a';
  var raw = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var obj = function (t) { try { var v = JSON.parse(t); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  var pon = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  var n2 = function (n) { return ('0' + n).slice(-2); }, A = function () { return window.HabitatAuth; };
  var dentro = function () { return !!obj(raw('habitat:mtok')).r; };
  var aparato = function () { var a = raw(KA); if (!/^[a-z0-9]{6}$/.test(a || '')) { a = ''; while (a.length < 6) a += Math.floor(Math.random() * 36).toString(36); pon(KA, a); } return a; };
  // sin sesión, lo de quien salió se aparta: el que siga usando el aparato como visita empieza de cero
  var lee = function () { var L = obj(raw(K)); if (L.o && !dentro()) { aparta(L.o); L = {}; } return { o: typeof L.o === 'string' ? L.o : '', y: obj(JSON.stringify(L.y || {})) }; };
  function aparta(o) { var V = { y: {} }; [raw(K + ':' + o), raw(K)].forEach(function (t) { var y = obj(t).y || {}; Object.keys(y).forEach(function (a) { une(del(V, a), y[a]); }); }); if (pon(K + ':' + o, JSON.stringify(V))) pon(K, null); }
  var del = function (L, a) { var Y = L.y[a]; if (!Y || typeof Y !== 'object') Y = L.y[a] = {}; if (!Y.c) Y.c = {}; if (!Y.n) Y.n = {}; return Y; };
  var est = 'sin', enCurso = null, reloj = 0, ult = 0, falla = 0;

  // de dos registros de la misma cosa: si ninguno está deshecho, la primera fecha; si no, el último cambio
  function cual(x, z) { if (!x) return z; if (!z) return x; if (x[0] && z[0]) { var m = Math.max(x[1] || 0, z[1] || 0), d = x[0] < z[0] ? x[0] : z[0]; return m ? [d, m] : [d]; } return (z[1] || 0) > (x[1] || 0) ? z : x; }
  function une(a, b) { // suma b en a
    Object.keys(b.c || {}).forEach(function (i) { if (Array.isArray(b.c[i])) a.c[i] = cual(a.c[i], b.c[i]); });
    Object.keys(b.n || {}).forEach(function (i) { var x = a.n[i] = a.n[i] || {}, z = b.n[i] || {}; Object.keys(z).forEach(function (k) { x[k] = Math.max(x[k] || 0, +z[k] || 0); }); });
    return a;
  }
  // mismo contenido, mismo texto, aunque el orden haya cambiado
  function firme(Y) { var f = function (o) { var r = {}; Object.keys(o).sort().forEach(function (k) { r[k] = Array.isArray(o[k]) || typeof o[k] !== 'object' ? o[k] : f(o[k]); }); return r; }; return JSON.stringify(f({ c: Y.c || {}, n: Y.n || {} })); }

  function anota(f) { var d = new Date(), L = lee(), Y = del(L, d.getFullYear()); if (f(Y, n2(d.getMonth() + 1) + n2(d.getDate())) === false) return false; if (!pon(K, JSON.stringify(L))) return false; pronto(); return true; }
  function pronto(ms) { if (!dentro()) return; clearTimeout(reloj); reloj = setTimeout(U.sync, ms || Math.max(4000, 45000 - (Date.now() - ult))); }

  async function hacer() {
    var H = A(); if (!H || !H.loggedIn()) return false;
    var r = await H.api('GET', '/members/v1/members/my'), o = r.member && r.member.id; if (!o) throw new Error('miembro');
    var f = ((await H.api('POST', '/wix-data/v2/items/query', { dataCollectionId: COL, query: { filter: { title: { $startsWith: o + SEP } }, sort: [{ fieldName: '_createdDate', order: 'ASC' }], paging: { limit: 100, offset: 0 } } })).dataItems) || [];
    var R = {}, F = {}, sobran = [];
    f.forEach(function (x) { var d = x.data || {}, a = String(d.title || '').slice(o.length + 1), id = x.id || d._id; if (!/^\d{4}$/.test(a)) return; if (F[a]) sobran.push(id); else { F[a] = id; R[a] = { c: {}, n: {}, t: firme(obj(d.datos)) }; } une(R[a], obj(d.datos)); });
    // desde acá hasta escribir en el aparato no hay esperas
    var L = lee(); if (L.o && L.o !== o) { aparta(L.o); L = { o: o, y: {} }; } // de otra persona: se aparta y no se mezcla
    var G = obj(raw(K + ':' + o)).y; if (G) Object.keys(G).forEach(function (a) { une(del(L, a), G[a]); });
    L.o = o; Object.keys(R).forEach(function (a) { une(del(L, a), R[a]); });
    if (pon(K, JSON.stringify(L)) && G) pon(K + ':' + o, null);
    for (var a in L.y) {
      var t = firme(L.y[a]); if (t === '{"c":{},"n":{}}' || (R[a] && R[a].t === t && !sobran.length)) continue;
      var data = { title: o + SEP + a, datos: t };
      if (F[a]) await H.api('PUT', '/wix-data/v2/items/' + encodeURIComponent(F[a]), { dataCollectionId: COL, dataItem: { id: F[a], data: Object.assign({ _id: F[a] }, data) } });
      else await H.api('POST', '/wix-data/v2/items', { dataCollectionId: COL, dataItem: { data: data } });
    }
    for (var i = 0; i < sobran.length; i++) await H.api('DELETE', '/wix-data/v2/items/' + encodeURIComponent(sobran[i]) + '?dataCollectionId=' + COL).catch(function () {});
    return true;
  }

  var U = window.HabitatAnio = {
    // algo que cuenta una vez en el año: un capítulo, una lección, un devocional
    una: function (k, id) { var i = k + '.' + id; return anota(function (Y, d) { if (Y.c[i] && Y.c[i][0]) return false; Y.c[i] = Y.c[i] ? [d, Date.now()] : [d]; }); },
    saca: function (k, id) { var i = k + '.' + id; return anota(function (Y) { if (!Y.c[i] || !Y.c[i][0]) return false; Y.c[i] = [0, Date.now()]; }); },
    // algo que se cuenta: veces o minutos
    suma: function (k, n) { return anota(function (Y, d) { var i = d + '.' + aparato(), x = Y.n[i] = Y.n[i] || {}; x[k] = (x[k] || 0) + (n || 1); }); },
    // lo de un año, para el perfil y el resumen
    de: function (a) { var Y = une({ c: {}, n: {} }, lee().y[a || new Date().getFullYear()] || {}), c = {}, n = {}, dias = {}; Object.keys(Y.c).forEach(function (i) { if (!Y.c[i][0]) return; var p = i.indexOf('.'), k = i.slice(0, p); (c[k] = c[k] || {})[i.slice(p + 1)] = Y.c[i][0]; dias[Y.c[i][0]] = 1; }); Object.keys(Y.n).forEach(function (i) { dias[i.slice(0, 4)] = 1; Object.keys(Y.n[i]).forEach(function (k) { n[k] = (n[k] || 0) + Y.n[i][k]; }); }); return { c: c, n: n, dias: Object.keys(dias).sort() }; },
    estado: function () { return est; },
    sync: function () {
      if (enCurso) return enCurso; if (!dentro() || !A()) return Promise.resolve(false);
      clearTimeout(reloj); ult = Date.now();
      enCurso = hacer().then(function (b) { est = b ? 'ok' : 'sin'; falla = 0; return b; }, function (e) { console.warn('anio', e); est = 'mal'; falla++; pronto(Math.min(6e5, 3e4 * falla)); return false; }).then(function (b) { enCurso = null; return b; });
      return enCurso;
    }
  };

  // minutos de uso en Everoom y Preacheroom (Deeperoom ya tiene su reloj): solo con la página a la vista y la persona ahí
  if (ESP !== 'd') {
    var vivo = Date.now(), seg = 0, toca = function () { vivo = Date.now(); };
    ['pointerdown', 'keydown', 'scroll', 'touchmove'].forEach(function (e) { addEventListener(e, toca, { passive: true, capture: true }); });
    setInterval(function () { if (document.hidden) return; var suena = [].some.call(document.querySelectorAll('audio,video'), function (m) { return !m.paused && !m.muted; }); if (!suena && Date.now() - vivo > 120000) return; seg += 5; if (seg >= 60) { seg = 0; U.suma(ESP === 'e' ? 'me' : 'mp', 1); } }, 5000);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (reloj) U.sync(); } else if (Date.now() - ult > 6e5) U.sync(); });
  addEventListener('online', function () { U.sync(); });
  // Everoom trae la cuenta un rato después de abrir: se espera
  var v = 0; (function espera() { if (A()) return U.sync(); if (dentro() && v++ < 60) setTimeout(espera, 1000); })();
})();
