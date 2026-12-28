/* Kids & Hero: contador anónimo de pasos, para saber dónde se va la gente (página → «Jugar» → carga → mundo).
   Sin nombres, mails ni identificador del aparato: el número de la visita vive en la pestaña y se borra al cerrarla.
   Lo junta /api/kh-pasos y se ve como mapa de calor en el panel «Juego». Si algo falla acá, la página y el juego siguen igual. */
(function () {
  try {
    var K = 'kh:pasos', JUEGO = /^\/jugar/.test(location.pathname), ahora = Date.now, v = null, q = location.search;
    try { v = JSON.parse(sessionStorage.getItem(K) || 'null'); } catch (e) {}
    if (!v || !v.id || ahora() - v.u > 18e5) {
      var ua = navigator.userAgent || '', ref = '', tes = false, visto = false, m = /[?&]utm_source=([\w-]{1,20})/.exec(q);
      try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
      try { tes = localStorage.getItem('tsp:tester') === '1'; visto = localStorage.getItem('kh:visto') === '1'; localStorage.setItem('kh:visto', '1'); } catch (e) {}
      var ipad = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
      v = {
        id: 'v' + ahora().toString(36) + Math.random().toString(36).slice(2, 10), t0: ahora(), u: ahora(), n: 0, max: 0, p: {}, pct: 0, rama: '', baja: false, err: '', cam: [],
        ap: /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) || ipad ? 'iPhone' : /Mobile/i.test(ua) ? 'Otro celular' : 'Computadora',
        de: m ? m[1] : /^mail\.|outlook|\.live\.com$/.test(ref) ? 'mail' : /instagram/.test(ref) ? 'instagram' : /facebook|fb\./.test(ref) ? 'facebook' : /whatsapp|wa\.me/.test(ref) ? 'whatsapp' : /google|bing|duckduckgo/.test(ref) ? 'buscador' : /habitat-cfm\.org$/.test(ref) ? 'habitat' : ref ? 'otra web' : 'directo',
        app: /FBAN|FBAV|Instagram|GSA\/|; wv\)/.test(ua), vuelve: visto, tester: tes || !!navigator.webdriver || /[?&](prueba|tester)=/.test(q)
      };
    }
    function guarda() { try { sessionStorage.setItem(K, JSON.stringify(v)); } catch (e) {} }
    var ult = '';
    function manda() {
      v.u = ahora(); v.n++; guarda();
      var b = JSON.stringify({ id: v.id, t0: v.t0, n: v.n, max: v.max, p: v.p, pct: v.pct, rama: v.rama, baja: v.baja, err: v.err, cam: (v.cam || []).join('>'), ap: v.ap, de: v.de, app: v.app, vuelve: v.vuelve, tester: v.tester, seg: Math.round((v.u - v.t0) / 1000), acostado: innerWidth > innerHeight });
      try { fetch('/api/kh-pasos', { method: 'POST', body: b, headers: { 'Content-Type': 'text/plain' }, keepalive: true, credentials: 'omit' }).catch(function () {}); } catch (e) {}
      ult = firma();
    }
    function firma() { return [v.max, v.baja, v.err, v.rama, v.pct, (v.cam || []).join()].join('|'); }
    function paso(k) { if (v.p[k] != null) return false; v.p[k] = Math.round((ahora() - v.t0) / 1000); if (k > v.max) v.max = k; return true; }
    // el recorrido por las pantallas del juego: solo palabras fijas («quien», «toca-hero», «guarda», «guarda-google»…), nunca lo que alguien escribe
    window.khMarca = function (k) { try { k = String(k).replace(/[^a-z-]/g, '').slice(0, 20); var c = v.cam = v.cam || []; if (!k || c[c.length - 1] === k || c.length >= 24) return; c.push(k); manda(); } catch (e) {} };
    // al irse queda anotado hasta dónde llegó (por ejemplo, el porcentaje de la bajada)
    function sale() { if (firma() !== ult) manda(); }
    addEventListener('pagehide', sale); document.addEventListener('visibilitychange', function () { if (document.hidden) sale(); });

    if (!JUEGO) {
      if (paso(1)) manda();
      document.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        if (t.closest('.kp-ov [data-dl]')) { if (!v.baja) { v.baja = true; manda(); } return; }
        if (t.closest('[data-soon],[data-play]') && !t.closest('.kp') && paso(2)) manda();
      }, true);
      return;
    }

    if (paso(3)) manda();
    (window.khCola || []).splice(0).forEach(window.khMarca);
    var visible = 0, antes = ahora(), reloj = setInterval(function () {
      try {
        var b = document.body.classList, ya = ahora(), d = Math.min(3000, ya - antes), nuevo = false; antes = ya;
        if (b.contains('v3boot') || b.contains('v3on') || document.getElementById('v3fail')) {
          var h = /#jugar-(kids|hero)/.exec(location.hash); if (h) v.rama = h[1];
          nuevo = paso(4) || nuevo;
        }
        var A = window.__armado || [], tiene = function (n) { for (var i = 0; i < A.length; i++) if (A[i][0] === n) return true; return false; };
        var sala = document.querySelector('.v3lobby'), arma = tiene('terreno y casas');
        if (sala && !arma) {
          var br = sala.querySelector('.lb-bar i'), w = br && !br.parentNode.classList.contains('ind') ? parseFloat(br.style.width) || 0 : 0; if (w > v.pct) v.pct = Math.min(100, Math.round(w / 10) * 10);
          if (sala.querySelector('.lb-go.ready:not([hidden])')) nuevo = paso(5) || nuevo;
          else if (v.p[5] != null) nuevo = paso(6) || nuevo;
        }
        if (arma) { nuevo = paso(5) || nuevo; nuevo = paso(6) || nuevo; }
        if (tiene('mundo y flora')) nuevo = paso(7) || nuevo;
        if (tiene('cuadro dibujado') && b.contains('v3on') && !b.contains('v3lb') && !b.contains('v3boot')) nuevo = paso(8) || nuevo;
        if (v.p[8] != null && !document.hidden) { visible += d; if (visible >= 6e4) nuevo = paso(9) || nuevo; if (visible >= 3e5) nuevo = paso(10) || nuevo; }
        var f = document.querySelector('#v3fail p + p, .lb-fail p'), er = f ? String(f.textContent || '').slice(0, 90) : sala && /Reintentar/.test((sala.querySelector('.lb-go:not([hidden])') || {}).textContent || '') ? 'Se cortó la bajada' : '';
        if (er && er !== v.err) { v.err = er; nuevo = true; }
        if (nuevo) manda();
        if (v.p[10] != null) clearInterval(reloj);
      } catch (e) {}
    }, 1000);
  } catch (e) {}
})();
