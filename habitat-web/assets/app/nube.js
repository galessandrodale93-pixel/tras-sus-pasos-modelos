/* Conexión con el servidor de la app (habitat-comunidad): avisos, Comunidad e intercesión. Entra con la cuenta de Habitat. */
(function () {
  var A = window.HabitatAuth, URL0 = location.hostname === 'localhost' ? 'http://localhost:8097' : 'https://habitat-comunidad.galessandrodale-93.workers.dev', K = 'habitat:nube', en = null;
  var get = function () { try { return JSON.parse(localStorage.getItem(K)); } catch (e) { return null; } };
  function dueno() { try { return (JSON.parse(localStorage.getItem('habitat:mtok')) || {}).r || ''; } catch (e) { return ''; } }
  function huella(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = h * 33 ^ t.charCodeAt(i); return (h >>> 0).toString(36); }
  function err(j, c) { var e = new Error(j && j.error && j.error !== 'sesion' ? j.error : 'No pudimos conectarnos. Probá de nuevo.'); e.c = c; e.j = j || {}; return e; }
  async function pase(nuevo) {
    var p = get(), d = huella(dueno()); if (!nuevo && p && p.d === d && p.e > Date.now()) return p.s; if (en) return en;
    en = (async function () { await A.api('GET', '/members/v1/members/my'); if (!A.loggedIn()) throw err({ error: 'Ingresá a tu cuenta.' }, 401); var r = await fetch(URL0 + '/entrar', { method: 'POST', body: JSON.stringify({ t: JSON.parse(localStorage.getItem('habitat:mtok')).a }) }), j = await r.json().catch(function () { return {}; }); if (!r.ok) throw err(j, r.status); localStorage.setItem(K, JSON.stringify({ s: j.s, e: Date.now() + 11 * 36e5, d: huella(dueno()), dirige: j.dirige, equipo: j.equipo })); if (j.equipo) localStorage.setItem('habitat:com', '1'); return j.s; })();
    try { return await en; } finally { en = null; }
  }
  var N = window.HabitatNube = {
    url: URL0, pase: pase, info: function () { return get() || {}; }, dentro: function () { return !!(A && A.loggedIn()); },
    async api(op, x, otra) { var s = await pase(otra), r = await fetch(URL0 + '/api', { method: 'POST', headers: { authorization: 'Bearer ' + s }, body: JSON.stringify(Object.assign({ op: op }, x || {})) }), j = await r.json().catch(function () { return {}; }); if (r.status === 401 && !otra) return N.api(op, x, true); if (!r.ok) throw err(j, r.status); return j; },
    arch: function (u) { return u && u[0] === '/' ? URL0 + u : u || ''; },
    subir: function (b, uso, avance) { return pase().then(function (s) { return new Promise(function (ok, no) { var x = new XMLHttpRequest(); x.open('PUT', URL0 + '/subir?uso=' + uso); x.setRequestHeader('authorization', 'Bearer ' + s); x.setRequestHeader('content-type', b.type || 'application/octet-stream'); if (avance) x.upload.onprogress = function (e) { if (e.lengthComputable) avance(e.loaded / e.total); }; x.onload = function () { var j = {}; try { j = JSON.parse(x.responseText); } catch (e) {} x.status < 300 ? ok(j) : no(err(j, x.status)); }; x.onerror = function () { no(err({ error: 'Se cortó la conexión. Probá de nuevo.' }, 0)); }; x.send(b); }); }); },
    // foto achicada (y sin los datos ocultos del celular, como la ubicación)
    foto: function (f, max, cuadrada, q) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { var w = i.naturalWidth, h = i.naturalHeight, k = Math.min(1, max / (cuadrada ? Math.min(w, h) : Math.max(w, h))), c = document.createElement('canvas'); if (cuadrada) { c.width = c.height = Math.round(Math.min(w, h) * k); c.getContext('2d').drawImage(i, (w - Math.min(w, h)) / 2, (h - Math.min(w, h)) / 2, Math.min(w, h), Math.min(w, h), 0, 0, c.width, c.height); } else { c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); } URL.revokeObjectURL(i.src); c.toBlob(function (b) { b ? ok(b) : no(new Error('No pudimos leer la foto.')); }, 'image/jpeg', q || .82); }; i.onerror = function () { no(new Error('No pudimos leer la foto.')); }; i.src = URL.createObjectURL(f); }); },
    dato: function (b) { return new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.readAsDataURL(b); }); }
  };
  if (A && A.logout) { var sal = A.logout; A.logout = async function () { try { var r = await navigator.serviceWorker.getRegistration('/'), s = r && await r.pushManager.getSubscription(); if (s) { await Promise.race([N.api('avisosQuitar', { ep: s.endpoint }), new Promise(function (z) { setTimeout(z, 3000); })]); await s.unsubscribe(); } } catch (e) {} localStorage.removeItem(K); localStorage.removeItem('habitat:com'); localStorage.removeItem('habitat:sin'); return sal.call(A); }; }
})();
