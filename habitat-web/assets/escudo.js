/* Escudo de pantalla de Habitat: el mismo blindaje de Candlestick, adaptado al Campus.
   - Campus de alumnos: marca de agua con el nombre, sin copiar ni imprimir, y la pantalla se tapa con la tecla de captura.
   - Paneles del equipo: marca de agua, tecla de captura y freno a programas; copiar e imprimir siguen andando porque lo usan para trabajar.
   - Si un programa o una IA maneja el mouse, la pantalla queda en pausa 30 minutos (en un examen, 1 minuto, para no perjudicar a nadie por error).
   - La dirección queda afuera del escudo (rol «director» en /api/rol).
   Ninguna web puede impedir del todo una captura, sobre todo en el celular: ahí queda la marca de agua. Requiere /assets/auth.js */
(function () {
  var p = location.pathname.replace(/^\/|\.html$/g, '');
  var ALUMNO = ['campus', 'curso', 'clase', 'examen', 'materiales', 'musicos'];
  var EQUIPO = ['tutor', 'profesor', 'voluntario', 'organizacion', 'finanzas', 'edicion', 'equipo-fin', 'equipo-voto', 'inscripciones', 'intercesion', 'juego', 'agentes', 'libro-panel', 'musicos-panel', 'sembradores-panel', 'comunidad-panel', 'estado', 'devocionales-panel', 'whatsapp', 'clases-2027', 'capacitacion'];
  var alumno = ALUMNO.indexOf(p) >= 0, examen = p === 'examen';
  if (!alumno && EQUIPO.indexOf(p) < 0) return;
  var A = window.HabitatAuth, R = document.documentElement, KP = 'habitat:escp', KR = 'habitat:escr';
  if (A && !A.loggedIn()) return; // sin sesión no hay nada que cuidar: la página manda a ingresar
  var tk = function () { try { return JSON.parse(localStorage.getItem('habitat:mtok')) || {}; } catch (e) { return {}; } };
  var lee = function (s, k) { try { return s.getItem(k); } catch (e) { return null; } }, pone = function (s, k, v) { try { s.setItem(k, v); } catch (e) {} };

  function escudo(quien) {
    if (document.getElementById('esc9')) return;
    var st = document.createElement('style');
    st.textContent = (alumno ? 'body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input,textarea,[contenteditable]{-webkit-user-select:text;user-select:text}@media print{html,body{display:none!important}}' : '') +
      '#esc9{position:fixed;inset:0;pointer-events:none;z-index:2147483000}' +
      '#esc8{position:fixed;inset:0;z-index:2147483001;display:none;place-content:center;text-align:center;background:#10251d;color:#f6f0e4;font:500 18px/1.55 Raleway,Arial,sans-serif;padding:28px}html.tapa #esc8{display:grid}html.tapa body>*:not(#esc8){visibility:hidden!important}';
    document.head.appendChild(st);
    var m = document.createElement('div'); m.id = 'esc9'; m.setAttribute('aria-hidden', 'true');
    var marca = function () {
      var t = String(quien).replace(/[<>&"]/g, '').slice(0, 48) + ' · ' + new Date().toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
      m.style.backgroundImage = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="340" height="210"><text x="8" y="130" transform="rotate(-24 170 105)" fill="#8a7a5a" fill-opacity=".15" font-family="Arial" font-size="15">' + t + '</text></svg>') + '")';
    };
    marca(); setInterval(marca, 6e4);
    var c = document.createElement('div'); c.id = 'esc8'; c.setAttribute('role', 'status');
    var ESP = 'Pantalla protegida. Volvé a esta ventana para seguir.'; c.textContent = ESP;
    var arma = function () { if (!st.isConnected) document.head.appendChild(st); if (!m.isConnected) document.body.appendChild(m); if (!c.isConnected) document.body.appendChild(c); };
    arma(); new MutationObserver(arma).observe(document.body, { childList: true }); new MutationObserver(arma).observe(document.head, { childList: true });
    var robot = false, tapa = function (x) { R.classList.toggle('tapa', x || robot); }, k;
    var pausa = function (hasta) {
      robot = true; c.textContent = 'Esta pantalla la usa solo una persona. Quedó en pausa y vuelve sola en ' + (examen ? '1 minuto.' : 'un rato (hasta 30 minutos).') + ' Si te pasó por error, escribinos.';
      tapa(true); document.querySelectorAll('video,audio').forEach(function (v) { try { v.pause(); } catch (e) {} });
      setTimeout(function () { robot = false; c.textContent = ESP; tapa(false); }, Math.max(0, hasta - Date.now()));
    };
    var frena = function () { if (robot) return; var h = Date.now() + (examen ? 6e4 : 18e5); if (!examen) pone(localStorage, KP, h); pausa(h); };
    var h0 = +lee(localStorage, KP) || 0; if (!examen && h0 > Date.now()) pausa(h0);
    if (navigator.webdriver) frena();
    var capt = function () { tapa(true); try { navigator.clipboard.writeText('').catch(function () {}); } catch (e) {} clearTimeout(k); k = setTimeout(function () { tapa(false); }, 2500); };
    // Solo en el examen se tapa al pasar a otra ventana: en las clases el alumno toma apuntes al lado.
    if (examen) { addEventListener('blur', function () { setTimeout(function () { if (!document.hasFocus()) tapa(true); }, 150); }); addEventListener('focus', function () { tapa(false); }); }
    addEventListener('keydown', function (e) {
      var ct = e.ctrlKey || e.metaKey, q = String(e.key || '').toLowerCase();
      if (e.key === 'PrintScreen' || (e.metaKey && e.shiftKey && /^[345s]$/.test(q))) return capt();
      if (alumno && ((ct && (q === 'p' || q === 's' || q === 'u' || (e.shiftKey && /^[icj]$/.test(q)))) || e.key === 'F12')) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    addEventListener('keyup', function (e) { if (e.key === 'PrintScreen') capt(); }, true);
    // Una persona mueve el mouse para llegar a cada botón. Un programa salta de un punto a otro: a la cuarta vez seguida, se frena.
    var mv = 0, sal = +lee(sessionStorage, KR + 's') || 0, ux = -999, uy = -999; // la cuenta sigue al pasar de página
    addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') mv++; }, true);
    addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') return;
      var lejos = Math.hypot(e.clientX - ux, e.clientY - uy) > 40; ux = e.clientX; uy = e.clientY;
      if (lejos) sal = mv < 3 ? sal + 1 : 0; mv = 0; if (sal >= 4) { sal = 0; frena(); } pone(sessionStorage, KR + 's', sal);
    }, true);
    if (alumno) ['copy', 'cut', 'contextmenu', 'dragstart'].forEach(function (n) {
      document.addEventListener(n, function (e) { var t = e.target; if (!t || !t.closest || t.closest('input,textarea,[contenteditable],[draggable=true]')) return; e.preventDefault(); }, true);
    });
  }

  (async function () {
    var id = '', quien = 'Habitat', dir = false;
    try {
      if (A) {
        var r = await A.api('GET', '/members/v1/members/my?fieldsets=FULL'), mb = (r && r.member) || {}, co = mb.contact || {};
        id = mb.id || mb._id || ''; quien = [co.firstName, co.lastName].filter(Boolean).join(' ') || (mb.profile || {}).nickname || mb.loginEmail || quien;
        var ca = lee(sessionStorage, KR);
        if (id && ca === id + ':1') dir = true;
        else if (id && ca === id + ':0') dir = false;
        else {
          var q = await fetch('/api/rol', { headers: { 'x-habitat-auth': tk().a } });
          if (q.ok) { dir = (await q.json()).tutor === 'director'; if (id) pone(sessionStorage, KR, id + ':' + (dir ? 1 : 0)); }
        }
      }
    } catch (e) { /* sin datos: queda el escudo puesto */ }
    if (!dir) escudo(quien);
  })();
})();
