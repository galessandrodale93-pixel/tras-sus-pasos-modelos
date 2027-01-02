/* Campus Habitat · sesión de alumno contra la web de Habitat (Wix headless, OAuth). */
(function () {
  var CLIENT = '5aef9a95-3bae-4199-b47d-0ef2db70dc76';
  var API = 'https://www.wixapis.com';
  var GOOGLE = '0e6a50f5-b523-4e29-990d-f37fa2ffdd69';
  var FACEBOOK = '3ecad13f-52c3-483d-911f-31dbcf2a6d23';
  var K = 'habitat:tok', KM = 'habitat:mtok', KP = 'habitat:pkce';
  var CB = location.origin + '/ingresar.html';

  function get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function now() { return Math.floor(Date.now() / 1000); }
  function pack(j) { return { a: j.access_token, r: j.refresh_token, e: now() + (j.expires_in || 14400) - 120 }; }

  async function post(url, body, auth) {
    var h = { 'content-type': 'application/json' };
    if (auth) h.authorization = auth;
    var r = await fetch(API + url, { method: 'POST', headers: h, body: JSON.stringify(body) });
    var t = await r.text(), j = {};
    try { j = t ? JSON.parse(t) : {}; } catch (e) { j = { raw: t }; }
    if (!r.ok) { var err = new Error((j.message || j.details && JSON.stringify(j.details) || ('HTTP ' + r.status))); err.status = r.status; err.body = j; throw err; }
    return j;
  }
  async function token(body) { return pack(await post('/oauth2/token', Object.assign({ clientId: CLIENT }, body))); }

  /* El registro del año y las metas (assets/anio.js) son de una sola persona: al salir, si la sesión venció o si ingresa alguien, se sacan de la vista.
     Lo que ya está en la cuenta (s) se borra del aparato; lo que falta subir se aparta con el nombre de su dueño y vuelve cuando esa persona ingresa. */
  function apartaAnio() { ['d', 'e', 'p', 'm'].forEach(function (x) { var k = 'habitat:anio-' + x, L = get(k), t; if (!L || !L.o) return; t = localStorage.getItem(k); localStorage.removeItem(k); if (!L.s) try { localStorage.setItem(k + ':' + L.o + ':' + Date.now(), t); } catch (e) { try { localStorage.setItem(k, t); } catch (x) {} } }); try { document.dispatchEvent(new CustomEvent('habitat:metas')); } catch (e) {} }
  // cada ingreso lleva su marca: así una pestaña vieja de otra persona no se confunde con quien está ahora
  function cierraSesion() { set(KM, null); set('habitat:ses', null); apartaAnio(); set('ev-charla', null); set('hb-dr', null); } // ev-charla: la charla con Esdras de Everoom, que solo vive en el aparato; hb-dr: la pregunta a medio escribir

  async function visitor() {
    var t = get(K);
    if (t && t.e > now()) return t.a;
    try { if (t && t.r) { t = await token({ grantType: 'refresh_token', refreshToken: t.r }); set(K, t); return t.a; } } catch (e) {}
    t = await token({ grantType: 'anonymous' }); set(K, t); return t.a;
  }
  async function member() {
    var t = get(KM);
    if (!t) return null;
    if (t.e > now()) return t.a;
    try { t = await token({ grantType: 'refresh_token', refreshToken: t.r }); set(KM, t); return t.a; }
    catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429) cierraSesion(); return null; } // sin internet la sesión sigue abierta
  }
  async function auth() { return (await member()) || (await visitor()); }

  function b64u(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function rnd(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return b64u(a); }
  async function pkce() {
    var v = rnd(48), s = rnd(16);
    var c = b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
    set(KP, { v: v, s: s }); return { verifier: v, challenge: c, state: s };
  }
  // en everoom., deeperoom. y preacheroom. Google y Facebook se abren desde la web, que es la dirección habilitada para ingresar
  function porLaWeb(con) {
    if (!/^(deeperoom|everoom|preacheroom)\.habitat-cfm\.org$/.test(location.hostname)) return false;
    var x = get('habitat:alta'), r = window.HABITAT_RUTA || '/campus.html';
    location.href = 'https://www.habitat-cfm.org/ingresar.html?ret=' + encodeURIComponent(r) + '&con=' + con + (x && x.n ? '&nov=1' : ''); return true;
  }
  /* Google con la credencial de Habitat: la pantalla de Google dice habitat-cfm.org en lugar de Wix.com (src/pages/api/google-ingreso.ts).
     Google vuelve a /ingresar.html con un código; el servidor lo valida y devuelve un pase de Wix, que se cambia por la sesión igual que en el ingreso con mail.
     Si está apagado, no contesta o a esa cuenta le toca, sigue el ingreso de Wix de siempre. */
  var KG = 'gg-habitat', CAB = null; // sin «habitat:» adelante: así no viaja a los subdominios (espacios.js)
  function gPrueba() { try { if (/[?&]google=prueba/.test(location.search)) sessionStorage.setItem(KG + '-prueba', '1'); return sessionStorage.getItem(KG + '-prueba') === '1'; } catch (e) { return false; } }
  function gConfig() {
    if (CAB) return CAB;
    CAB = new Promise(function (ok) {
      var t = setTimeout(function () { CAB = null; ok(''); }, 8000); // después de un rato sin visitas, el servidor tarda unos segundos en despertar
      fetch('/api/google-ingreso', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { clearTimeout(t); ok(j.id && (j.on || gPrueba()) ? j.id : ''); }).catch(function () { clearTimeout(t); CAB = null; ok(''); });
    });
    return CAB;
  }
  // devuelve la dirección de Google, o '' si corresponde el ingreso de Wix. kh: el pedido del juego, para terminar allá
  async function gUrl(kh) {
    if (location.origin !== 'https://www.habitat-cfm.org' || now() - (get(KG + '-wix') || 0) < 5184000) return '';
    var id = await gConfig(); if (!id) return '';
    var v = rnd(48), s = 'g.' + rnd(24), h = async function (x) { return b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(x))); };
    // cada pedido se guarda con su propia marca: dos pestañas a la vez no se pisan. Los de más de 15 minutos se borran
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(KG + ':') === 0 && !(now() - ((get(k) || {}).t || 0) < 900)) set(k, null); }); } catch (e) {}
    set(KG + ':' + s, { v: v, t: now(), kh: kh || null }); if (!get(KG + ':' + s)) return '';
    return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: id, redirect_uri: 'https://www.habitat-cfm.org/ingresar.html', response_type: 'code', scope: 'openid email profile', state: s, nonce: await h('nonce.' + v), code_challenge: await h(v), code_challenge_method: 'S256', prompt: 'select_account' });
  }
  async function gWix(kh) { if (kh) { var r = await post('/_api/redirects-api/v1/redirect-session', { auth: { authRequest: Object.assign({ idp: GOOGLE }, kh) } }, await visitor()); location.href = r.redirectSession.fullUrl; } else await redirect({ idp: GOOGLE }); }
  // vuelta de Google. true: ya está yendo a otra página
  async function gVuelta() {
    var q = new URLSearchParams(location.search), s = q.get('state') || '';
    if (!/^g\./.test(s)) return false;
    history.replaceState(null, '', location.pathname);
    var p = get(KG + ':' + s); set(KG + ':' + s, null);
    if (!p || now() - p.t > 900) throw new Error('state');
    if (q.get('error') || !q.get('code')) { if (p.kh) { location.replace('/jugar.html'); return true; } var c = new Error('cancelado'); c.cancelo = q.get('error') === 'access_denied'; throw c; }
    var j = {};
    try { var r = await fetch('/api/google-ingreso', { method: 'POST', signal: window.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(25000) : undefined, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: q.get('code'), v: p.v }) }); j = await r.json(); } catch (e) { j = { wix: 1 }; }
    if (!j.s) { if (j.siempre) set(KG + '-wix', now()); await gWix(p.kh); return true; } // en este dispositivo, la próxima (60 días) va directo por ahí
    if (p.kh) { var k = await post('/_api/redirects-api/v1/redirect-session', { auth: { authRequest: Object.assign({ sessionToken: j.s }, p.kh) } }, await visitor()); location.href = k.redirectSession.fullUrl; }
    else await redirect({ sessionToken: j.s });
    return true;
  }
  async function redirect(extra) {
    var p = await pkce();
    var req = Object.assign({ redirectUri: CB, clientId: CLIENT, codeChallenge: p.challenge, codeChallengeMethod: 'S256', responseMode: 'fragment', responseType: 'code', scope: 'offline_access', state: p.state }, extra);
    var r = await post('/_api/redirects-api/v1/redirect-session', { auth: { authRequest: req } }, await visitor());
    location.href = r.redirectSession.fullUrl;
  }

  /* Cuenta nueva: desde qué espacio llegó y si marcó «Quiero recibir novedades». Se avisa al volver del ingreso; el servidor descarta las cuentas que ya existían. */
  function origen() {
    var r = '', kh = false; try { r = sessionStorage.getItem('habitat:ret') || window.__ret || ''; kh = !!sessionStorage.getItem('kh:compuCon'); } catch (e) {}
    return kh || /^\/(juego|jugar|compu|kids-hero)/.test(r) ? 'Kids & Hero' : /^\/(biblioteca|biblia)/.test(r) ? 'Everoom' : /^\/(iglesias\.|i\/)/.test(r) ? 'Iglesias' : /^\/(preacheroom|armar-devocional)/.test(r) ? 'Preacheroom' : /^\/(intimidad|diario|intercesion|mi-anio)/.test(r) ? 'Deeperoom' : /^\/comunidad\./.test(r) ? 'Comunidad' : 'Campus';
  }
  function alta() {
    try {
      var x = get('habitat:alta') || {}; set('habitat:alta', null);
      fetch('/api/cuenta-origen', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'x-habitat-auth': get(KM).a }, body: JSON.stringify({ origen: origen(), novedades: !!x.n && now() - x.t < 3600 }) }).catch(function () {});
    } catch (e) {}
  }

  var H = {
    origen: origen,
    novedades: function (si) { set('habitat:alta', si ? { n: 1, t: now() } : null); },
    async loginEmail(email, password) {
      var r = await post('/_api/iam/authentication/v2/login', { loginId: { email: email }, password: password }, await visitor());
      if (r.state === 'SUCCESS') return redirect({ sessionToken: r.sessionToken });
      H._st = r.stateToken; return r.state;
    },
    // cuenta nueva con mail y contraseña. Si Wix pide confirmar el mail devuelve 'REQUIRE_EMAIL_VERIFICATION' y se sigue con verify(código)
    async register(email, password, nombre) {
      var r = await post('/_api/iam/authentication/v2/register', { loginId: { email: email }, password: password, profile: nombre ? { firstName: nombre } : {} }, await visitor());
      if (r.state === 'SUCCESS') return redirect({ sessionToken: r.sessionToken });
      H._st = r.stateToken; return r.state;
    },
    async verify(code) {
      var r = await post('/_api/iam/verification/v1/auth/verify', { code: code, stateToken: H._st }, await visitor());
      if (r.state === 'SUCCESS') return redirect({ sessionToken: r.sessionToken });
      H._st = r.stateToken || H._st; return r.state;
    },
    async loginGoogle() { if (porLaWeb('google')) return; var u = await gUrl(); if (u) location.href = u; else await redirect({ idp: GOOGLE }); },
    // Kids & Hero arma su propio pedido a Wix (app/game.js): si es con Google, se cambia por la dirección de Google de Habitat y termina en el juego
    enJuego() {
      var f = window.fetch;
      window.fetch = async function (u, o) {
        try {
          if (/\/redirect-session$/.test(String(u)) && o && typeof o.body === 'string' && o.body.indexOf(GOOGLE) > 0) {
            var a = JSON.parse(o.body).auth.authRequest, kh = Object.assign({}, a); delete kh.idp;
            var g = a.idp === GOOGLE && a.redirectUri === 'https://www.habitat-cfm.org/jugar.html' ? await gUrl(kh) : '';
            if (g) return new Response(JSON.stringify({ redirectSession: { fullUrl: g } }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
        } catch (e) {}
        return f.apply(window, arguments);
      };
    },
    loginFacebook() { return porLaWeb('facebook') ? Promise.resolve() : redirect({ idp: FACEBOOK }); },
    async recover(email) {
      await post('/_api/iam/recovery/v1/send-email', { email: email, redirect: { url: CB, clientId: CLIENT } }, await visitor());
    },
    async newPassword(token, password) {
      var r = await post('/_api/iam/recovery/v1/recover', { recoveryToken: token, password: password }, await visitor());
      if (r.state === 'SUCCESS' && r.sessionToken) return redirect({ sessionToken: r.sessionToken });
      return r.state || 'OK';
    },
    async callback() {
      if (await gVuelta()) return null;
      var q = new URLSearchParams(location.hash.slice(1));
      if (!q.get('code') && !q.get('error')) return false;
      history.replaceState(null, '', location.pathname);
      try { sessionStorage.setItem('habitat:cb', JSON.stringify({ e: q.get('error'), d: q.get('error_description'), c: !!q.get('code'), s: q.get('state') })); } catch (e) {}
      if (q.get('error')) throw new Error(q.get('error_description') || q.get('error'));
      var p = get(KP); set(KP, null);
      if (!p || p.s !== q.get('state')) throw new Error('state');
      var nueva = await token({ grantType: 'authorization_code', code: q.get('code'), codeVerifier: p.v, redirectUri: CB }); apartaAnio(); set('habitat:ses', rnd(9)); set(KM, nueva);
      alta();
      return true;
    },
    async logout() {
      // en un subdominio de Heaven Rooms se sale desde la web, que es donde vive la cuenta
      if (/^(deeperoom|everoom|preacheroom)\./.test(location.hostname)) { cierraSesion(); try { sessionStorage.removeItem('espacio:ok'); } catch (e) {} location.href = 'https://www.habitat-cfm.org/index.html?salir=1'; return; }
      cierraSesion();
      // lo de Deeperoom y la Biblia, igual: se aparta desde cualquier página donde se salga; vuelve cuando esa persona ingresa (app/cuenta.js, que si está en la página antes lo sube)
      try {
        var d = get('habitat:sinc'), P = {}; if (d && d.o) { ['tiempos', 'subrayados', 'pororar', 'propias', 'meta', 'ultimo', 'lugar', 'corre', 'sinc', 'dj-nuevo', 'dj-traer'].forEach(function (k) { var v = localStorage.getItem('habitat:' + k); if (v != null) P['habitat:' + k] = v; }); localStorage.setItem('habitat:de:' + d.o, JSON.stringify(P)); Object.keys(P).forEach(function (k) { localStorage.removeItem(k); }); }
      } catch (e) {}
      // lo de Preacheroom que ya estaba en una cuenta se aparta, para que nadie más lo vea en este dispositivo; vuelve cuando esa persona ingresa (predicar/cuenta.js)
      try {
        var s = get('habitat:sinc-pr'), V = {}, L = Object.keys(localStorage).filter(function (k) { return /^taller-(predicador|predicas|cuaderno|recorrido|aprende|hojas|perfil|iglesia)-1$/.test(k) || k === 'habitat:sinc-pr'; });
        if (s && s.o) { L.forEach(function (k) { V[k] = localStorage.getItem(k); }); localStorage.setItem('habitat:depr:' + s.o, JSON.stringify(V)); L.forEach(function (k) { localStorage.removeItem(k); }); }
      } catch (e) {}
      // lo de «Armá tu devocional», igual (armar/web.js)
      try {
        var m = get('habitat:sinc-ar'), N = {}; if (m && m.o) { ['armar-devocional-1', 'habitat:sinc-ar'].forEach(function (k) { var v = localStorage.getItem(k); if (v != null) N[k] = v; }); localStorage.setItem('habitat:dear:' + m.o, JSON.stringify(N)); Object.keys(N).forEach(function (k) { localStorage.removeItem(k); }); }
      } catch (e) {}
      try {
        var r = await post('/_api/redirects-api/v1/redirect-session', { logout: { clientId: CLIENT }, callbacks: { postFlowUrl: location.origin + '/index.html' } }, await visitor());
        location.href = r.redirectSession.fullUrl; return;
      } catch (e) {}
      location.href = '/index.html';
    },
    // deja lista la sesión de visita, así Google y Facebook abren más rápido al tocarlos
    prepara: function () { if (location.origin === 'https://www.habitat-cfm.org') gConfig(); else if (/\.habitat-cfm\.org$/.test(location.hostname)) fetch('https://www.habitat-cfm.org/api/google-ingreso', { mode: 'no-cors' }).catch(function () {}); /* lo despierta mientras la persona lee el cartel */ return visitor().then(function () {}, function () {}); },
    loggedIn() { return !!get(KM); },
    async api(method, url, body) {
      var a = await auth();
      var r = await fetch(API + url, { method: method, headers: { 'content-type': 'application/json', authorization: a }, body: body ? JSON.stringify(body) : undefined });
      var t = await r.text(), j = {};
      try { j = t ? JSON.parse(t) : {}; } catch (e) {}
      if (!r.ok) { var err = new Error(j.message || ('HTTP ' + r.status)); err.status = r.status; err.body = j; throw err; }
      return j;
    }
  };
  window.HabitatAuth = H;
  if (/[?&]salir=1/.test(location.search) && !/^(deeperoom|everoom|preacheroom)\./.test(location.hostname)) { history.replaceState(null, '', location.pathname); if (H.loggedIn()) H.logout(); }
})();
