/* El registro del año: lo mínimo para el resumen de diciembre y las insignias. Qué se hizo, qué día y cuántas veces.
   Nunca guarda lo que alguien escribe: ni diarios, ni oraciones, ni notas, ni prédicas.
   Vive en «AppIntimidad» (lee y escribe solo el autor): una fila por año, title = «idMiembro^2027», datos = JSON { c, n }.
   c: cosas que pasan una sola vez, { "cl.42.3": ["0105"] } = el 5 de enero abrió ese capítulo. Con segundo valor (momento) si se puede deshacer; 0 = deshecha.
   n: cuentas por día y por aparato, { "0105.k3f9a1": { or: 2 } }. Cada aparato sube solo la suya, así al unir dos no se suma dos veces.
   Unir siempre da lo mismo en cualquier orden y nunca achica: un aparato viejo o sin internet no puede borrar nada.
   «Mi año» (assets/app/mi-anio.js) va en otra fila, title = «idMiembro^metas», datos = { id: [momento, valor] }, valor 0 = quitado; de cada cosa gana el cambio más nuevo.
   g…: una meta { y: año, n: orden, a: área y x: con sus palabras, w: por qué, p0: paso, c: cada cuánto, o k: lo que se cuenta solo y o: cuánto, e: cómo terminó }.
     Adentro, h: { "0105": momento } los días en que dio el paso (negativo = lo desmarcó) y am: { id: [momento, { n: nombre de pila, ora, com, inv, vino }] } los amigos. Esos se unen uno por uno, así dos aparatos no se pisan.
   lema2027: el versículo del año · edad: qué área se muestra, profesional o estudio (nunca la edad) · l.g…: los meses que dejó encendidos una meta quitada · rep: el último repaso · ajuste: { g: 0 } si pidió que su año no se guarde.
   Códigos · Deeperoom: dv devocional leído, or oró por un pedido, ay día de ayuno · Everoom: cl capítulo, es día de estudio, le lección, sb subrayado, pq pregunta a Esdras, me minutos
   Preacheroom: lp lección, pf prédica terminada, mp minutos. Lo demás (tiempos, diario, respuestas, prédicas dadas) ya está en la cuenta con su fecha. */
(function () {
  if (window.HabitatAnio) return;
  var COL = 'AppIntimidad', SEP = '^', ESP = /biblioteca|everoom/.test(window.HABITAT_RUTA || location.pathname) ? 'e' : /preacheroom/.test(window.HABITAT_RUTA || location.pathname) ? 'p' : /mi-anio/.test(location.pathname) ? 'm' : 'd';
  var K = 'habitat:anio-' + ESP, KA = 'habitat:anio-a';
  var raw = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var obj = function (t) { try { var v = JSON.parse(t); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  var pon = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  var n2 = function (n) { return ('0' + n).slice(-2); }, A = function () { return window.HabitatAuth; };
  var dentro = function () { return !!obj(raw('habitat:mtok')).r; };
  var aparato = function () { var a = raw(KA); if (!/^[a-z0-9]{6}$/.test(a || '')) { a = ''; while (a.length < 6) a += Math.floor(Math.random() * 36).toString(36); pon(KA, a); } return a; };
  // sin sesión, lo de quien salió se aparta: el que siga usando el aparato como visita empieza de cero
  // q: en qué ingreso se guardó. Si ahora hay otro, es de quien estaba antes
  var ses = function () { return raw('habitat:ses') || ''; }, propio = function (L) { return dentro() && (L.q || '') === ses(); };
  var lee = function () { var L = obj(raw(K)); if (L.o && !propio(L)) { if (L.s) pon(K, null); else aparta(L.o); L = {}; } return { q: ses(), o: typeof L.o === 'string' ? L.o : '', y: obj(JSON.stringify(L.y || {})), m: obj(JSON.stringify(L.m || {})), s: L.s ? 1 : 0 }; };
  function aparta(o) { var V = { o: o, y: {}, m: {} }; var t = raw(K); suma(V, obj(t)); pon(K, null); if (!pon(K + ':' + o + ':' + Date.now(), JSON.stringify(V))) pon(K, t); }
  function suma(L, X) { var y = X.y || {}; Object.keys(y).forEach(function (a) { if (esO(y[a])) une(del(L, a), y[a]); }); uneM(L.m, X.m); }
  // cada espacio está en su dirección y guarda con su clave (así una pestaña vieja no pisa a otra): acá se juntan las de la misma persona y lo que se le había apartado
  function junta(L) {
    var ya = []; if (!L.o) return ya;
    ['d', 'e', 'p', 'm'].forEach(function (x) { var k = 'habitat:anio-' + x, X; if (k === K) return; X = obj(raw(k)); if (X.o === L.o) suma(L, X); });
    try { Object.keys(localStorage).forEach(function (k) { if (/^habitat:anio-[a-z]:/.test(k) && k.split(':')[2] === L.o) { suma(L, obj(raw(k))); ya.push(k); } }); } catch (e) {}
    return ya;
  }
  var del = function (L, a) { var Y = L.y[a]; if (!Y || typeof Y !== 'object') Y = L.y[a] = {}; if (!Y.c) Y.c = {}; if (!Y.n) Y.n = {}; return Y; };
  var est = 'sin', enCurso = null, reloj = 0, ult = 0, falla = 0;

  // de dos registros de la misma cosa: si ninguno está deshecho, la primera fecha; si no, el último cambio
  function cual(x, z) { if (!x) return z; if (!z) return x; if (x[0] && z[0]) { var m = Math.max(x[1] || 0, z[1] || 0), d = x[0] < z[0] ? x[0] : z[0]; return m ? [d, m] : [d]; } return (z[1] || 0) > (x[1] || 0) ? z : x; }
  function une(a, b) { // suma b en a
    Object.keys(b.c || {}).forEach(function (i) { if (Array.isArray(b.c[i])) a.c[i] = cual(a.c[i], b.c[i]); });
    Object.keys(b.n || {}).forEach(function (i) { var x = a.n[i] = a.n[i] || {}, z = b.n[i] || {}; Object.keys(z).forEach(function (k) { x[k] = Math.max(x[k] || 0, +z[k] || 0); }); });
    return a;
  }
  // el mismo valor da el mismo texto, sin importar el orden
  var canon = function (v) { return v && typeof v === 'object' ? Array.isArray(v) ? '[' + v.map(canon).join() + ']' : '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join() + '}' : JSON.stringify(v === undefined ? null : v); };
  var esO = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); }, nuevo = function (x, z) { return z[0] > x[0] || (z[0] === x[0] && canon(z) > canon(x)) ? z : x; };
  function uneM(a, b) {
    Object.keys(b || {}).forEach(function (i) {
      var z = b[i], x = a[i]; if (!Array.isArray(z) || !(z[0] > 0)) return; if (!x) { a[i] = JSON.parse(JSON.stringify(z)); return; }
      var g = nuevo(x, z), p = g === x ? z : x; if (!esO(g[1]) || !esO(p[1])) { a[i] = g; return; }
      var v = Object.assign({}, g[1]);
      if (g[1].h || p[1].h) { var h = v.h = Object.assign({}, p[1].h); Object.keys(g[1].h || {}).forEach(function (d) { var n = g[1].h[d], t = h[d]; if (t === undefined || Math.abs(n) > Math.abs(t) || (Math.abs(n) === Math.abs(t) && n > t)) h[d] = n; }); }
      if (g[1].am || p[1].am) { var m = v.am = Object.assign({}, p[1].am); Object.keys(g[1].am || {}).forEach(function (f) { m[f] = m[f] ? nuevo(m[f], g[1].am[f]) : g[1].am[f]; }); }
      // una insignia se gana y se festeja 1 vez, la haya visto el aparato que la haya visto
      if (/^in\./.test(i)) { v.v = g[1].v || p[1].v ? 1 : 0; if (p[1].f < v.f) v.f = p[1].f; }
      a[i] = [g[0], v];
    });
    return a;
  }
  // mismo contenido, mismo texto, aunque el orden haya cambiado
  function firme(Y) { var f = function (o) { var r = {}; Object.keys(o).sort().forEach(function (k) { r[k] = Array.isArray(o[k]) || typeof o[k] !== 'object' ? o[k] : f(o[k]); }); return r; }; return JSON.stringify(f({ c: Y.c || {}, n: Y.n || {} })); }

  var guarda = function (L) { var a = (L || lee()).m.ajuste; return !(a && a[1] && a[1].g === 0); };
  function anota(f) { var d = new Date(), L = lee(); if (!guarda(L)) return false; var Y = del(L, d.getFullYear()); if (f(Y, n2(d.getMonth() + 1) + n2(d.getDate())) === false) return false; L.s = 0; if (!pon(K, JSON.stringify(L))) return false; pronto(); setTimeout(function () { document.dispatchEvent(new CustomEvent('habitat:hecho')); }, 0); return true; } // insignias.js
  function graba(L) { L.s = 0; if (!pon(K, JSON.stringify(L))) return false; pronto(1500); return true; }
  var avisa = function () { document.dispatchEvent(new CustomEvent('habitat:metas')); };
  function pronto(ms) { if (!dentro()) return; clearTimeout(reloj); reloj = setTimeout(U.sync, ms || Math.max(4000, 45000 - (Date.now() - ult))); }

  async function hacer() {
    var H = A(); if (!H || !H.loggedIn()) return false;
    // si en el medio entra otra persona, se corta: lo de una no puede terminar en la cuenta de la otra
    var quien = function () { return raw('habitat:ses') + '|' + obj(raw('habitat:mtok')).r; }, Q = quien(), yo = function () { return H.api('GET', '/members/v1/members/my'); }, r = await yo(); if (quien() !== Q) { Q = quien(); r = await yo(); }
    var o = r.member && r.member.id; if (!o) throw new Error('miembro');
    var api = function (m, u, d) { if (quien() !== Q) throw new Error('otra sesión'); return H.api(m, u, d); };
    var f = ((await api('POST', '/wix-data/v2/items/query', { dataCollectionId: COL, query: { filter: { title: { $startsWith: o + SEP } }, sort: [{ fieldName: '_createdDate', order: 'ASC' }], paging: { limit: 100, offset: 0 } } })).dataItems) || [];
    var R = {}, F = {}, sobran = [], RM = {}, FM = null, sobraM = 0;
    f.forEach(function (x) { var d = x.data || {}, a = String(d.title || '').slice(o.length + 1), id = x.id || d._id; if (a === 'metas') { uneM(RM, obj(d.datos)); if (FM) { sobran.push(id); sobraM = 1; } else FM = id; return; } if (!/^\d{4}$/.test(a)) return; if (F[a]) sobran.push(id); else { F[a] = id; R[a] = { c: {}, n: {}, t: firme(obj(d.datos)) }; } une(R[a], obj(d.datos)); });
    // desde acá hasta escribir en el aparato no hay esperas
    if (quien() !== Q) throw new Error('otra sesión');
    var L = lee(); if (L.o && L.o !== o) { aparta(L.o); L = { q: ses(), o: o, y: {}, m: {}, s: 0 }; } // de otra persona: se aparta y no se mezcla
    var antes = canon(L.m), rem = canon(RM); L.o = o; var ya = junta(L); uneM(L.m, RM); Object.keys(R).forEach(function (a) { une(del(L, a), R[a]); });
    L.s = 0; var foto = JSON.stringify(L); if (pon(K, foto)) ya.forEach(function (k) { pon(k, null); });
    if (canon(L.m) !== antes) avisa();
    if (canon(L.m) !== rem || sobraM) {
      var dm = { title: o + SEP + 'metas', datos: JSON.stringify(L.m) };
      if (FM) await api('PUT', '/wix-data/v2/items/' + encodeURIComponent(FM), { dataCollectionId: COL, dataItem: { id: FM, data: Object.assign({ _id: FM }, dm) } });
      else if (Object.keys(L.m).length) await api('POST', '/wix-data/v2/items', { dataCollectionId: COL, dataItem: { data: dm } });
    }
    for (var a in L.y) {
      var t = firme(L.y[a]); if (t === '{"c":{},"n":{}}' || (R[a] && R[a].t === t && !sobran.length)) continue;
      var data = { title: o + SEP + a, datos: t };
      if (F[a]) await api('PUT', '/wix-data/v2/items/' + encodeURIComponent(F[a]), { dataCollectionId: COL, dataItem: { id: F[a], data: Object.assign({ _id: F[a] }, data) } });
      else await api('POST', '/wix-data/v2/items', { dataCollectionId: COL, dataItem: { data: data } });
    }
    for (var i = 0; i < sobran.length; i++) await api('DELETE', '/wix-data/v2/items/' + encodeURIComponent(sobran[i]) + '?dataCollectionId=' + COL).catch(function () {});
    // todo lo de este aparato ya está en la cuenta: al salir se puede borrar de acá
    if (quien() === Q && raw(K) === foto) { L.s = 1; pon(K, JSON.stringify(L)); }
    return true;
  }

  var U = window.HabitatAnio = {
    // algo que cuenta una vez en el año: un capítulo, una lección, un devocional
    una: function (k, id) { var i = k + '.' + id; return anota(function (Y, d) { if (Y.c[i] && Y.c[i][0]) return false; Y.c[i] = Y.c[i] ? [d, Date.now()] : [d]; }); },
    saca: function (k, id) { var i = k + '.' + id; return anota(function (Y) { if (!Y.c[i] || !Y.c[i][0]) return false; Y.c[i] = [0, Date.now()]; }); },
    // algo que se cuenta: veces o minutos
    suma: function (k, n) { return anota(function (Y, d) { var i = d + '.' + aparato(), x = Y.n[i] = Y.n[i] || {}; x[k] = (x[k] || 0) + (n || 1); }); },
    // lo de un año, para el perfil y el resumen
    de: function (a) { var Y = une({ c: {}, n: {} }, lee().y[a || new Date().getFullYear()] || {}), c = {}, n = {}, d = {}, dias = {}; Object.keys(Y.c).forEach(function (i) { if (!Y.c[i][0]) return; var p = i.indexOf('.'), k = i.slice(0, p); (c[k] = c[k] || {})[i.slice(p + 1)] = Y.c[i][0]; dias[Y.c[i][0]] = 1; }); Object.keys(Y.n).forEach(function (i) { var f = i.slice(0, 4), x = d[f] = d[f] || {}; dias[f] = 1; Object.keys(Y.n[i]).forEach(function (k) { n[k] = (n[k] || 0) + Y.n[i][k]; x[k] = (x[k] || 0) + Y.n[i][k]; }); }); return { c: c, n: n, d: d, dias: Object.keys(dias).sort() }; },
    // las metas de un año, en orden, con sus pasos como fechas y sus amigos en una lista
    metas: function (a) { var m = lee().m; return Object.keys(m).filter(function (i) { return i[0] === 'g' && m[i][1] && m[i][1].y === a; }).map(function (i) { var v = m[i][1], F = v.am || {}; return Object.assign({}, v, { id: i, hm: v.h || {}, h: Object.keys(v.h || {}).filter(function (d) { return v.h[d] > 0; }).sort().map(function (d) { return a + '-' + d.slice(0, 2) + '-' + d.slice(2); }), am: v.am && Object.keys(F).filter(function (f) { return F[f][1]; }).map(function (f) { return Object.assign({ f: f }, F[f][1]); }).sort(function (x, z) { return x.f < z.f ? -1 : 1; }) }); }).sort(function (x, z) { return (x.n || 0) - (z.n || 0) || (x.id < z.id ? -1 : 1); }); },
    // los registros sueltos, tal cual: dato('lema2027')
    dato: function (id) { var r = lee().m[id]; return r ? r[1] || null : null; },
    datos: function (re) { var m = lee().m, R = {}; Object.keys(m).forEach(function (i) { if (re.test(i) && m[i][1]) R[i] = m[i][1]; }); return R; },
    // pone o cambia uno; sin valor, lo quita. Una meta conserva sus pasos y sus amigos. Devuelve su id, o false si el aparato no tiene lugar o falta la cuenta
    meta: function (id, v) { var L = lee(); if (!dentro() || !L.o) return false; id = id || 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); var x = L.m[id], ant = x && esO(x[1]) ? x[1] : {}; if (v) { v = JSON.parse(JSON.stringify(v)); delete v.id; delete v.hm; if (!v.h && ant.h) v.h = ant.h; if (!v.am && ant.am) v.am = ant.am; } L.m[id] = [Math.max(Date.now(), x ? x[0] + 1 : 0), v || 0]; return graba(L) && id; },
    // un paso de una meta, ese día («0105»); sin b, lo desmarca
    paso: function (id, d, b) { var L = lee(), v = L.m[id] && L.m[id][1]; if (!dentro() || !v) return false; var h = v.h = v.h || {}, t = Math.max(Date.now(), Math.abs(h[d] || 0) + 1); h[d] = b ? t : -t; return graba(L); },
    // un amigo de una meta; sin valor, se borra su nombre
    amigo: function (id, f, v) { var L = lee(), g = L.m[id] && L.m[id][1]; if (!dentro() || !g) return false; var F = g.am = g.am || {}; f = f || Date.now().toString(36) + Math.random().toString(36).slice(2, 4); if (v) { v = Object.assign({}, v); delete v.f; } F[f] = [Math.max(Date.now(), F[f] ? F[f][0] + 1 : 0), v || 0]; return graba(L) && f; },
    // el interruptor «Guardar mi año»
    guardar: function (b) { if (b != null) U.meta('ajuste', { g: b ? 1 : 0 }); return guarda(); },
    anios: function () { return Object.keys(lee().y).map(Number); },
    estado: function () { return est; },
    // de quién es lo de este aparato. Los tiempos, los versículos para orar (sinc) y las prédicas (sinc-pr) tienen su propio dueño: solo valen si es la misma persona
    quien: function () { return lee().o; },
    suyo: function (k) { var o = lee().o; return !!o && obj(raw('habitat:' + (k || 'sinc'))).o === o; },
    marca: function () { return raw(K); },
    // ya se sabe de quién es este aparato: hasta la primera vez que se lee la cuenta no se guardan metas
    listo: function () { return dentro() && !!lee().o; },
    sync: function () {
      if (enCurso) return enCurso; if (!dentro() || !A()) return Promise.resolve(false);
      clearTimeout(reloj); ult = Date.now();
      enCurso = hacer().then(function (b) { var e = est; est = b ? 'ok' : 'sin'; falla = 0; if (e !== est) avisa(); return b; }, function (e) { console.warn('anio', e); if (est !== 'mal') { est = 'mal'; avisa(); } falla++; pronto(Math.min(6e5, 3e4 * falla)); return false; }).then(function (b) { enCurso = null; return b; });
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
  // otra pestaña cambió algo
  addEventListener('storage', function (e) { if (e.key === K || e.key === 'habitat:mtok') avisa(); });
  // al salir: primero se guarda en la cuenta y después se limpia el aparato (los tres espacios), para que nadie más vea lo suyo
  function alSalir(H) {
    var sal = H.logout; if (!sal || sal.anio) return;
    H.logout = async function () {
      if (dentro()) { await Promise.race([(async function () { await U.sync(); if (!lee().s) await U.sync(); })().catch(function () {}), new Promise(function (r) { setTimeout(r, 8000); })]);
        // lo que estaba en otro espacio ya se juntó y subió: se puede borrar también
        if (lee().s) { var mio = obj(raw(K)); ['d', 'e', 'p', 'm'].forEach(function (x) { var k = 'habitat:anio-' + x, L = obj(raw(k)), V = { y: JSON.parse(JSON.stringify(mio.y || {})), m: JSON.parse(JSON.stringify(mio.m || {})) }, c = canon(V); if (k === K || L.o !== mio.o) return; suma(V, L); if (canon(V) === c) { L.s = 1; pon(k, JSON.stringify(L)); } }); } }
      return sal.call(H);
    };
    H.logout.anio = 1;
  }
  // al abrir, lo que otro espacio dejó en este aparato ya se ve, también sin internet
  if (dentro()) (function () { var L = lee(), t = canon({ y: L.y, m: L.m }); if (!L.o) ['d', 'e', 'p', 'm'].some(function (x) { var X = obj(raw('habitat:anio-' + x)); if (typeof X.o === 'string' && X.o && propio(X)) { L.o = X.o; return true; } }); junta(L); if (L.o && canon({ y: L.y, m: L.m }) !== t) graba(L); })();
  // Everoom trae la cuenta un rato después de abrir: se espera
  var v = 0; (function espera() { if (A()) { alSalir(A()); return U.sync(); } if (dentro() && v++ < 60) setTimeout(espera, 1000); })();
})();
