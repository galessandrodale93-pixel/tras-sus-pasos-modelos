/* Modo app: con la web instalada (Android, iPhone o la app de las tiendas) suma la barra de abajo. La web queda tal cual,
   con su menú y su pie. En el navegador común no cambia nada. */
(function () {
  var q = new URLSearchParams(location.search), K = 'habitat:app';
  var ios = /HabitatApp\//.test(navigator.userAgent) || !!(window.HabitatNativo && window.HabitatNativo.ios); // la app de iPhone (App Store)
  var inst = ios || window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true || /^android-app:\/\/org\.habitatcfm\.app/.test(document.referrer);
  var on = inst; try { if (q.get('app') === '1') sessionStorage.setItem(K, '1'); on = on || sessionStorage.getItem(K) === '1'; } catch (e) { on = on || q.get('app') === '1'; }
  window.HABITAT_APP = on;
  /* Adentro de las apps de Google Play y del App Store no se muestran precios ni compras de contenido digital ni pedidos de donación (reglas de pagos de las tiendas).
     Se reconoce por de dónde se abre; en Android también vale la app instalada, porque una ventana nueva pierde ese dato. La web y el iPhone no cambian. */
  var pl = ios || /^android-app:\/\/org\.habitatcfm\.app/.test(document.referrer) || (inst && /Android/i.test(navigator.userAgent)); try { if (pl) sessionStorage.setItem('habitat:play', '1'); pl = pl || sessionStorage.getItem('habitat:play') === '1'; } catch (e) {}
  window.HABITAT_PLAY = pl; if (pl) document.documentElement.classList.add('modo-play');
  // el botón Kids & Hero del menú queda a la vista y lleva al anuncio de su app (la página del juego, con el pase que se paga afuera, no se abre desde las tiendas)
  if (pl) { var kh = function () { document.querySelectorAll('.nav-side a.kh').forEach(function (a) { a.setAttribute('href', '/index.html#apps'); }); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kh); else kh(); }
  // En la app de iPhone se entra con email y contraseña: Google bloquea su ingreso dentro de las apps y Apple pide sumar «Ingresar con Apple» si está.
  if (ios) document.documentElement.classList.add('modo-ios');
  if ('serviceWorker' in navigator && on) window.addEventListener('load', function () { navigator.serviceWorker.register('/habitat-sw.js').catch(function () {}); });
  if (!on) return;
  document.documentElement.classList.add('modo-app');
  // ¿Comunidad está abierta? Se recuerda y se vuelve a preguntar cada 30 minutos
  try { window.HABITAT_COM = localStorage.getItem('habitat:com') === '1' || localStorage.getItem('habitat:comab') === '1' || /\/comunidad(\.html)?$/.test(location.pathname); if (Date.now() - +(localStorage.getItem('habitat:comt') || 0) > 18e5) fetch((location.hostname === 'localhost' ? 'http://localhost:8097' : 'https://habitat-comunidad.galessandrodale-93.workers.dev') + '/estado').then(function (r) { return r.json(); }).then(function (j) { localStorage.setItem('habitat:comab', j.abierto ? '1' : '0'); localStorage.setItem('habitat:comt', Date.now()); }).catch(function () {}); } catch (e) {}
  var I = {
    com: '<path d="M4 5.5h11v8H9l-3.500 3v-3H4z"/><path d="M18 9h2.500v8H19v2.500L16 17h-5v-1"/>',
    hoy: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/>',
    cursos: '<path d="M4 5.5h16v11H4z"/><path d="m10.3 8.6 4 2.4-4 2.4z"/><path d="M8 20h8"/>',
    orar: '<path d="M12 21c-4-1.5-6-4-6-7.5C6 9 12 3 12 3s6 6 6 10.5c0 3.500-2 6-6 7.500z"/><path d="M12 21c-1.600-1.300-2.300-2.700-2.300-4.300 0-2 2.300-4.200 2.300-4.200s2.300 2.200 2.300 4.200c0 1.600-.7 3-2.300 4.300z"/>',
    biblia: '<path d="M6 3.500h12.500v17H7.500A2 2 0 0 1 5.500 18.500V4z"/><path d="M5.500 18.500a2 2 0 0 1 2-2h11"/><path d="M12 6.500v6M9.700 8.700h4.600"/>',
    mas: '<circle cx="12" cy="8" r="3.600"/><path d="M4.800 20c.6-3.800 3.500-6 7.200-6s6.600 2.200 7.200 6"/>'
  };
  var T = [['hoy', 'Inicio', '/index.html'], ['cursos', 'Campus', '/campus.html'], ['orar', 'Intimidad', '/intimidad.html'], window.HABITAT_COM ? ['com', 'Comunidad', '/comunidad.html'] : ['biblia', 'Biblia', '/biblia.html'], ['mas', 'Perfil', '/perfil.html']];
  function actual() {
    var p = location.pathname.replace(/\.html$/, '');
    if (/^\/(index)?$/.test(p)) return 'hoy';
    if (/\/(campus|clase|curso|examen|diario|intercesion|voluntario|tutor|profesor|musicos)$/.test(p)) return 'cursos';
    return /\/intimidad$/.test(p) ? 'orar' : /\/comunidad$/.test(p) ? 'com' : /\/biblia$/.test(p) ? (window.HABITAT_COM ? 'orar' : 'biblia') : /\/perfil$/.test(p) ? 'mas' : '';
  }
  var ls = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  var vibra = function (n) { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };
  function barra() {
    if (/\/ingresar(\.html)?$/.test(location.pathname)) return;
    var n = document.createElement('nav'), act = actual(), ix = T.map(function (t) { return t[0]; }).indexOf(act); n.className = 'ab'; n.setAttribute('aria-label', 'Secciones de la app');
    n.innerHTML = '<div class="ab-c"><i class="ab-l" aria-hidden="true"></i>' + T.map(function (t) { var g = '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[t[0]] + '</svg>', c = t[0] === 'orar'; return '<a href="' + t[2] + '" draggable="false" data-t="' + t[0] + '"' + (c ? ' class="co"' : '') + (t[0] === act ? ' aria-current="page"' : '') + '>' + (c ? '<b class="fl" aria-hidden="true"><i>' + g + '</i></b>' : g) + '<span>' + t[1] + '</span></a>'; }).join('') + '</div>';
    document.body.appendChild(n);
    // la luz viaja desde la sección anterior hasta la actual
    var luz = n.querySelector('.ab-l'), co = n.querySelector('.co'), et = co.querySelector('span'), antes = -1;
    function mover(i) { luz.style.opacity = i < 0 || i === 2 ? 0 : 1; if (i >= 0) luz.style.transform = 'translateX(' + i * 100 + '%)'; }
    try { antes = +(sessionStorage.getItem('habitat:tab') || -1); sessionStorage.setItem('habitat:tab', ix); } catch (e) {}
    if (antes >= 0 && antes !== ix) { luz.style.transition = 'none'; mover(antes); luz.offsetWidth; luz.style.transition = ''; requestAnimationFrame(function () { mover(ix); }); } else mover(ix);
    n.addEventListener('click', function (e) { var a = e.target.closest('a'); if (!a) return; if (largo) { e.preventDefault(); largo = false; return; } vibra(8); if (a.dataset.t === act && !(act === 'cursos' && !/campus/.test(location.pathname))) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; } mover(T.map(function (t) { return t[0]; }).indexOf(a.dataset.t)); });
    // anillo con la meta del día y, si hay un tiempo en curso, el reloj en vivo
    function pulso() {
      var c = ls('habitat:corre', null), h = new Date(), k = h.toDateString(), s = ls('habitat:tiempos', []).reduce(function (a, x) { return new Date(x.i).toDateString() === k ? a + x.s : a; }, 0), v = c ? c.ac + (c.pausa ? 0 : (Date.now() - c.desde) / 1000) : 0;
      co.querySelector('.fl').style.setProperty('--p', Math.min(100, (s + v) / (ls('habitat:meta', 20) * 60) * 100));
      n.classList.toggle('corre', !!(c && !c.pausa)); v = Math.max(0, Math.floor(v)); var H = Math.floor(v / 3600), z = function (x) { return ('0' + x).slice(-2); };
      et.textContent = c ? (H ? H + ':' + z(Math.floor(v % 3600 / 60)) : Math.floor(v / 60)) + ':' + z(v % 60) : 'Intimidad'; co.setAttribute('aria-label', c ? 'Intimidad, tiempo en curso' : 'Intimidad');
    }
    var pc = n.querySelector('[data-t=com]'); if (pc) { var sn = function () { var x = +(localStorage.getItem('habitat:sin') || 0); pc.dataset.sin = x > 99 ? '99+' : x || ''; }; sn(); setInterval(sn, 2000); }
    pulso(); setInterval(function () { if (!document.hidden) pulso(); }, 1000); document.addEventListener('visibilitychange', function () { if (!document.hidden) pulso(); });
    // se achica al bajar y vuelve al subir
    var y0 = window.scrollY; window.addEventListener('scroll', function () { var y = Math.max(0, window.scrollY), fin = y + innerHeight > document.documentElement.scrollHeight - 80; if (Math.abs(y - y0) < 10) return; n.classList.toggle('chica', y > y0 && y > 120 && !fin); y0 = y; }, { passive: true });
    // mantener apretada la llama: empezar un tiempo desde cualquier página
    var largo = false, tm = null, px = 0, py = 0;
    // los nombres de las actividades van con data-notr: los fijos ya salen en el idioma y los otros los escribió la persona
    var AN = { en: ['Pray', 'Worship', 'Read', 'Write'], pt: ['Orar', 'Adorar', 'Ler', 'Escrever'] }[window.HAB_LANG], QH = { en: ['Start a time with God', 'What shall we do with Him?'], pt: ['Começar um tempo com Deus', 'O que vamos fazer com Ele?'] }[window.HAB_LANG] || ['Empezar un tiempo con Dios', '¿Qué hacemos con Él?'];
    var A = [['orar', 'Orar', '🙏'], ['adorar', 'Adorar', '🎶'], ['leer', 'Leer', '📖'], ['escribir', 'Escribir', '✍️']].map(function (a, i) { return AN ? [a[0], AN[i], a[2]] : a; });
    function cerrar() { var r = n.querySelector('.ab-r'), f = document.querySelector('.ab-v'); if (r) r.remove(); if (f) f.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') { cerrar(); co.focus(); } }
    function rapido() {
      if (n.querySelector('.ab-r')) return; if (ls('habitat:corre', null)) { location.href = '/intimidad.html#tiempo'; return; }
      vibra(18); n.classList.remove('chica'); var f = document.createElement('div'); f.className = 'ab-v'; f.onclick = cerrar; document.body.appendChild(f);
      var r = document.createElement('div'); r.className = 'ab-r'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', QH[0]); r.setAttribute('data-notr', ''); r.innerHTML = '<p>' + QH[1] + '</p><div>' + A.concat(ls('habitat:propias', []).filter(function (x) { return !x.b; }).map(function (x) { return [x.id, String(x.n).replace(/[&<>"]/g, ''), '✨']; })).map(function (a) { return '<button type="button" data-a="' + a[0] + '"><i aria-hidden="true">' + a[2] + '</i>' + a[1] + '</button>'; }).join('') + '</div>'; n.appendChild(r);
      r.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var u = ls('habitat:ultimo', { c: 'solo' }), x = { a: b.dataset.a, c: u.c || 'solo' }; try { localStorage.setItem('habitat:ultimo', JSON.stringify(x)); localStorage.setItem('habitat:corre', JSON.stringify({ a: x.a, c: x.c, i: Date.now(), desde: Date.now(), ac: 0, pausa: false })); } catch (er) {} vibra(12); if (act === 'orar') { location.hash = '#tiempo'; location.reload(); } else location.href = '/intimidad.html#tiempo'; };
      document.addEventListener('keydown', esc);
    }
    co.addEventListener('pointerdown', function (e) { largo = false; px = e.clientX; py = e.clientY; clearTimeout(tm); tm = setTimeout(function () { largo = true; rapido(); }, 420); });
    co.addEventListener('pointermove', function (e) { if (Math.abs(e.clientX - px) + Math.abs(e.clientY - py) > 14) clearTimeout(tm); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (x) { co.addEventListener(x, function () { clearTimeout(tm); if (largo) setTimeout(function () { largo = false; }, 350); }); });
    co.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) { cerrar(); mover(ix); try { sessionStorage.setItem('habitat:tab', ix); } catch (er) {} pulso(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', barra); else barra();
})();
