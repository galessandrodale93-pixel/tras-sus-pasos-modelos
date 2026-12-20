/* Modo app: con la web instalada (Android, iPhone o la app de las tiendas) suma la barra de abajo. La web queda tal cual,
   con su menú y su pie. En el navegador común no cambia nada. */
(function () {
  var q = new URLSearchParams(location.search), K = 'habitat:app';
  var inst = window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true || /^android-app:\/\/org\.habitatcfm\.app/.test(document.referrer);
  var on = inst; try { if (q.get('app') === '1') sessionStorage.setItem(K, '1'); on = on || sessionStorage.getItem(K) === '1'; } catch (e) { on = on || q.get('app') === '1'; }
  window.HABITAT_APP = on;
  if ('serviceWorker' in navigator && on) window.addEventListener('load', function () { navigator.serviceWorker.register('/habitat-sw.js').catch(function () {}); });
  if (!on) return;
  document.documentElement.classList.add('modo-app');
  var I = {
    hoy: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/>',
    cursos: '<path d="M4 5.5h16v11H4z"/><path d="m10.3 8.6 4 2.4-4 2.4z"/><path d="M8 20h8"/>',
    orar: '<path d="M12 21c-4-1.5-6-4-6-7.5C6 9 12 3 12 3s6 6 6 10.5c0 3.500-2 6-6 7.500z"/><path d="M12 21c-1.600-1.300-2.300-2.700-2.300-4.300 0-2 2.300-4.200 2.300-4.200s2.300 2.200 2.300 4.200c0 1.600-.7 3-2.300 4.300z"/>',
    biblia: '<path d="M6 3.500h12.500v17H7.500A2 2 0 0 1 5.500 18.500V4z"/><path d="M5.500 18.500a2 2 0 0 1 2-2h11"/><path d="M12 6.500v6M9.700 8.700h4.600"/>',
    mas: '<circle cx="12" cy="8" r="3.600"/><path d="M4.800 20c.6-3.800 3.500-6 7.200-6s6.600 2.200 7.200 6"/>'
  };
  var T = [['hoy', 'Inicio', '/index.html'], ['cursos', 'Campus', '/campus.html'], ['orar', 'Intimidad', '/intimidad.html'], ['biblia', 'Biblia', '/biblia.html'], ['mas', 'Perfil', '/perfil.html']];
  function actual() {
    var p = location.pathname.replace(/\.html$/, '');
    if (/^\/(index)?$/.test(p)) return 'hoy';
    if (/\/(campus|clase|curso|examen|diario|intercesion|voluntario|tutor|profesor|musicos)$/.test(p)) return 'cursos';
    return /\/intimidad$/.test(p) ? 'orar' : /\/biblia$/.test(p) ? 'biblia' : /\/perfil$/.test(p) ? 'mas' : '';
  }
  function barra() {
    if (/\/ingresar(\.html)?$/.test(location.pathname)) return;
    var n = document.createElement('nav'); n.className = 'ab'; n.setAttribute('aria-label', 'Secciones de la app');
    n.innerHTML = T.map(function (t) { return '<a href="' + t[2] + '" data-t="' + t[0] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + I[t[0]] + '</svg><span>' + t[1] + '</span></a>'; }).join('');
    document.body.appendChild(n);
    function m() { var a = actual(); n.querySelectorAll('a').forEach(function (x) { if (x.dataset.t === a) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); }); }
    m();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', barra); else barra();
})();
