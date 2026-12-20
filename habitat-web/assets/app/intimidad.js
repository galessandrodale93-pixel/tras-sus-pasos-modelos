/* Intimidad: arma las tres partes (Tiempo, Orar hoy y Estadísticas) y el versículo del día. */
(function () {
  var $ = function (i) { return document.getElementById(i); }, T = window.HabitatTiempo, O = window.HabitatOrar, tt;
  // versículo del día: [libro, capítulo, desde, hasta, cita]. El texto sale de /assets/biblia (Reina-Valera 1909)
  var VD = [[19, 27, 4, 4, 'Salmos 27:4'], [43, 15, 5, 5, 'Juan 15:5'], [19, 26, 8, 8, 'Salmos 26:8'], [23, 40, 31, 31, 'Isaías 40:31'], [19, 63, 1, 1, 'Salmos 63:1'], [40, 6, 33, 33, 'Mateo 6:33'], [66, 22, 17, 17, 'Apocalipsis 22:17'], [19, 16, 11, 11, 'Salmos 16:11'], [35, 2, 14, 14, 'Habacuc 2:14'], [19, 42, 1, 1, 'Salmos 42:1'], [24, 29, 13, 13, 'Jeremías 29:13'], [19, 84, 10, 10, 'Salmos 84:10'], [43, 17, 3, 3, 'Juan 17:3'], [19, 46, 10, 10, 'Salmos 46:10'], [59, 4, 8, 8, 'Santiago 4:8']];
  window.HabitatApp = {
    toast: function (t) { var e = $('apT'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { e.classList.remove('on'); }, 2600); },
    corriendo: function () { location.hash = '#tiempo'; ir(); }
  };
  var lista = false;
  function ir() {
    var h = location.hash.slice(1); if (h !== 'orar' && h !== 'estadisticas') h = 'tiempo'; T.soltar();
    document.querySelectorAll('.nt-nav a').forEach(function (a) { if (a.hash === '#' + h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('inTi').hidden = h === 'orar'; $('inOr').hidden = h !== 'orar';
    if (h === 'orar') O.montar($('inOr')); else T.montar($('inTi'), h);
    var n = document.querySelector('.nt-nav'), y = n.offsetTop - document.querySelector('.top').offsetHeight; if (lista || location.hash) window.scrollTo({ top: y, behavior: lista ? 'smooth' : 'auto' }); lista = true;
  }
  window.addEventListener('hashchange', ir);
  var v = VD[O.nDia() % VD.length]; O.pasaje(v).then(function (x) { $('ntV').textContent = x; $('ntC').textContent = v[4]; }).catch(function () {});
  $('ntX').onclick = function () { var t = '“' + $('ntV').textContent + '” ' + $('ntC').textContent; if (navigator.share) navigator.share({ text: t + '\n\nhabitat-cfm.org' }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { window.HabitatApp.toast('Versículo copiado'); }); };
  document.querySelectorAll('.nt-nav a').forEach(function (a) { a.addEventListener('click', function (e) { if (a.hash === location.hash) { e.preventDefault(); ir(); } }); });
  ir();
})();
