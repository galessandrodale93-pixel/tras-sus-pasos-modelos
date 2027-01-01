/* Everoom, Deeperoom, Preacheroom y Mi año: contador anónimo de visitas (el mismo criterio que assets/pasos.js de Kids & Hero).
   Cuántos entran, de dónde vienen, qué partes abren y cuántos ingresan cuando aparece «Seguí con tu cuenta».
   Sin nombres, mails ni identificador del aparato: el número de la visita vive en la pestaña y se borra al cerrarla. Nunca lleva lo que alguien escribe.
   Lo junta /api/espacios-pasos y se ve en el panel «Visitas» (visitas.html). Si algo falla acá, la página sigue igual.
   Pasos: 1 entró · 2 se quedó 30 segundos · 3 vio el cartel de ingreso · 4 tocó una forma de ingresar · 5 ingresó */
(function () {
  try {
    if (window.HABITAT_ESPERA || window.top !== window) return; // al llegar a un subdominio la página se carga dos veces: se cuenta la segunda
    var ESP = { '/intimidad.html': 'deeperoom', '/biblioteca.html': 'everoom', '/preacheroom.html': 'preacheroom', '/armar-devocional.html': 'preacheroom', '/mi-anio.html': 'mianio' }[window.HABITAT_RUTA || location.pathname]; if (!ESP) return;
    var K = 'esp:pasos', ahora = Date.now, v = null, q = location.search, ua = navigator.userAgent || '';
    var lee = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, cuenta = function () { try { return !!JSON.parse(lee('habitat:mtok') || 'null'); } catch (e) { return false; } };
    try { v = JSON.parse(sessionStorage.getItem(K) || 'null'); } catch (e) {}
    if (!v || !v.id || v.esp !== ESP || ahora() - v.u > 18e5) {
      var ref = '', m = /[?&]de=([a-z]{2,20})/.exec(q) || /[?&]utm_source=([a-z]{2,20})/.exec(q), visto = lee('hb-visto') === '1';
      try { ref = document.referrer ? new URL(document.referrer).hostname : ''; localStorage.setItem('hb-visto', '1'); } catch (e) {}
      var ipad = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, sola = false; try { sola = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) {}
      v = {
        id: 'e' + ahora().toString(36) + Math.random().toString(36).slice(2, 10), esp: ESP, t0: ahora(), u: ahora(), n: 0, p: {}, cam: [], cta: cuenta(), vuelve: visto,
        ap: /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) || ipad ? 'iPhone' : /Mobile/i.test(ua) ? 'Otro celular' : 'Computadora',
        de: /Instagram/.test(ua) ? 'instagram' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'facebook' : /HabitatApp\//.test(ua) || sola ? 'app' : m ? m[1] : window.hbOrigen ? window.hbOrigen(ref) : 'directo',
        tester: lee('hb-equipo') === '1' || !!navigator.webdriver || /[?&]prueba=/.test(q)
      };
    }
    // el origen ya quedó anotado: se saca de la dirección para que no viaje al compartirla
    if (/[?&]de=/.test(q)) try { var u = new URL(location.href); u.searchParams.delete('de'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {}
    var ult = '', firma = function () { return Object.keys(v.p).join() + '|' + v.cam.join() + '|' + v.cta; }, tope = function () { return Math.max.apply(null, [0].concat(Object.keys(v.p).map(Number))); };
    function manda() {
      v.u = ahora(); v.n++; try { sessionStorage.setItem(K, JSON.stringify(v)); } catch (e) {}
      var b = JSON.stringify({ id: v.id, esp: v.esp, t0: v.t0, n: v.n, max: tope(), p: v.p, cam: v.cam.join('>'), cta: v.cta, ap: v.ap, de: v.de, vuelve: v.vuelve, tester: v.tester, seg: Math.round((v.u - v.t0) / 1000) });
      try { fetch((window.HABITAT_WEB || '') + '/api/espacios-pasos', { method: 'POST', body: b, headers: { 'Content-Type': 'text/plain' }, keepalive: true, credentials: 'omit' }).catch(function () {}); } catch (e) {}
      ult = firma();
    }
    function paso(k) { if (v.p[k] != null) return false; v.p[k] = Math.round((ahora() - v.t0) / 1000); return true; }
    // volvió con su cuenta: si antes había visto el cartel, ingresó por ahí
    if (cuenta() && !v.cta && !v.p[5] && (v.p[3] != null || v.p[4] != null)) paso(5);
    paso(1); manda();
    var cartel = function () { return document.querySelector('#hbIn[open],#lu[open][data-fijo="1"]'); };
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest('#hbIn [data-k],#lu[data-fijo="1"] [data-a26]'); if (b && paso(4)) manda();
    }, true);
    // dónde está: palabras fijas que da cada espacio («leer», «estudio-asc-5», «prep»…)
    var donde = function () { var d = ''; try { d = window.hbDonde ? window.hbDonde() : location.hash.slice(1) || 'inicio'; } catch (e) {} return String(d || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24); };
    var antes = '', visible = 0, mandado = ahora();
    setInterval(function () {
      try {
        if (document.hidden) return; visible++;
        var nuevo = false, d = donde();
        if (d && d === antes && v.cam.indexOf(d) < 0 && v.cam.length < 40) v.cam.push(d); antes = d;
        if (visible >= 30) nuevo = paso(2);
        if (cartel()) nuevo = paso(3) || nuevo;
        if (nuevo || (firma() !== ult && ahora() - mandado > 5000)) { mandado = ahora(); manda(); }
      } catch (e) {}
    }, 1000);
    var sale = function () { if (firma() !== ult || ahora() - v.u > 5000) manda(); };
    addEventListener('pagehide', sale); document.addEventListener('visibilitychange', function () { if (document.hidden) sale(); });
  } catch (e) {}
})();
