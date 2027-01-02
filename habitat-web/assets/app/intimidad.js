/* Intimidad: arma las partes: Tiempo (con sus estadísticas), Devocional e Intercesión comunitaria y el versículo del día. */
(function () {
  var $ = function (i) { return document.getElementById(i); }, T = window.HabitatTiempo, O = window.HabitatOrar, tt;
  // versículo del día: [texto, cita]. La portada muestra hasta la barra | y el resto se abre al tocarlo; Compartir lleva el versículo entero.
  // Nueva Traducción Viviente (NTV), © Tyndale House Foundation, 2010. Verificado en biblegateway.com
  var VD = [
    ['Lo único que le pido al SEÑOR —lo que más anhelo— es vivir en la casa del SEÑOR todos los días de mi vida|, deleitándome en la perfección del SEÑOR y meditando dentro de su templo.', 'Salmos 27:4'],
    ['Ciertamente, yo soy la vid; ustedes son las ramas.| Los que permanecen en mí y yo en ellos producirán mucho fruto porque, separados de mí, no pueden hacer nada.', 'Juan 15:5'],
    ['Amo tu santuario, SEÑOR, el lugar donde habita tu gloriosa presencia.', 'Salmos 26:8'],
    ['En cambio, los que confían en el SEÑOR encontrarán nuevas fuerzas|; volarán alto, como con alas de águila. Correrán y no se cansarán; caminarán y no desmayarán.', 'Isaías 40:31'],
    ['Oh Dios, tú eres mi Dios; de todo corazón te busco.| Mi alma tiene sed de ti; todo mi cuerpo te anhela en esta tierra reseca y agotada donde no hay agua.', 'Salmos 63:1'],
    ['Busquen el reino de Dios por encima de todo lo demás y lleven una vida justa, y él les dará todo lo que necesiten.', 'Mateo 6:33'],
    ['El Espíritu y la esposa dicen: «Ven».| Que todos los que oyen esto, digan: «Ven». Todos los que tengan sed, vengan. Todo aquel que quiera, beba gratuitamente del agua de la vida.', 'Apocalipsis 22:17'],
    ['Me mostrarás el camino de la vida; me concederás la alegría de tu presencia| y el placer de vivir contigo para siempre.', 'Salmos 16:11'],
    ['Así como las aguas llenan el mar, la tierra se llenará del conocimiento de la gloria del SEÑOR.', 'Habacuc 2:14'],
    ['Como el ciervo anhela las corrientes de las aguas, así te anhelo a ti, oh Dios.', 'Salmos 42:1'],
    ['Si me buscan de todo corazón, podrán encontrarme.', 'Jeremías 29:13'],
    ['Un solo día en tus atrios ¡es mejor que mil en cualquier otro lugar!| Prefiero ser un portero en la casa de mi Dios que vivir la buena vida en la casa de los perversos.', 'Salmos 84:10'],
    ['Y la manera de tener vida eterna es conocerte a ti, el único Dios verdadero, y a Jesucristo|, a quien tú enviaste a la tierra.', 'Juan 17:3'],
    ['¡Quédense quietos y sepan que yo soy Dios!| Toda nación me honrará. Seré honrado en el mundo entero.', 'Salmos 46:10'],
    ['Acérquense a Dios, y Dios se acercará a ustedes.| Lávense las manos, pecadores; purifiquen su corazón, porque su lealtad está dividida entre Dios y el mundo.', 'Santiago 4:8']
  ];
  window.HabitatApp = {
    // hasta dónde bajar para que las solapas queden arriba y la parte empiece justo debajo (en la app hay un aire extra, para que la barra no tape el comienzo)
    panel: function () { var s = document.querySelector('.nt-sec'); return s.offsetTop + (parseFloat(getComputedStyle(s, '::before').height) || 0) - document.querySelector('.nt-nav').offsetHeight - document.querySelector('.top').offsetHeight; },
    toast: function (t) { var e = $('apT'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { e.classList.remove('on'); }, 2600); },
    corriendo: function () { location.hash = '#tiempo'; ir(); }
  };
  var lista = false;
  function ir() {
    var h = location.hash.slice(1); if (h === 'orar') h = 'intercesion'; if (h === 'hoy') h = 'devocional'; if (['devocional', 'intercesion', 'estadisticas', 'diario'].indexOf(h) < 0) h = 'tiempo'; T.soltar();
    document.querySelectorAll('.nt-nav a').forEach(function (a) { if (a.hash === '#' + (h === 'estadisticas' ? 'tiempo' : h)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('inDe').hidden = h !== 'devocional'; $('inOrW').hidden = h !== 'intercesion'; $('inDi').hidden = h !== 'diario'; $('inTi').hidden = h !== 'tiempo' && h !== 'estadisticas'; $('inAv').hidden = h !== 'tiempo';
    if (h === 'devocional') window.HabitatDevocional.montar($('inDe')); else if (h === 'intercesion') { O.montar($('inOr')); window.HabitatPorHabitat.montar($('inOrT'), $('inOr'), $('inHa')); } else if (h === 'diario') { window.HabitatDiario.montar($('inDiP')); } else T.montar($('inTi'), h);
    var y = window.HabitatApp.panel(); if (lista || location.hash) window.scrollTo({ top: y, behavior: lista ? 'smooth' : 'auto' }); lista = true;
  }
  window.addEventListener('hashchange', ir);
  // llegó algo nuevo desde otro dispositivo
  document.addEventListener('habitat:datos', function () { if (document.querySelector('.ap-m, .or-f:not([hidden])')) return; if (!$('inTi').hidden) T.montar($('inTi'), location.hash.slice(1)); else if (!$('inOrW').hidden) O.montar($('inOr')); });
  // en inglés y portugués, el versículo viene de la Biblia de ese idioma (deeperoom-<idioma>.json)
  var vEs = null, vAb = false, T_ = function (t) { return window.HAB_T ? window.HAB_T(t) : t; };
  function pintaV() { var p = T_(vEs[0]).split('|'), corto = p[1] && !vAb, L = $('ntL'); $('ntV').textContent = corto ? p[0].replace(/[,;:]$/, '') + (/[.!?»”]$/.test(p[0]) ? '' : '…') : p.join(''); $('ntC').textContent = T_(vEs[1]); L.hidden = !p[1]; L.setAttribute('aria-expanded', vAb); $('ntV').classList.toggle('mas', !!p[1]); }
  function versiculo() { vEs = VD[O.nDia() % VD.length]; vAb = false; pintaV(); }
  $('ntL').onclick = $('ntV').onclick = function () { if (T_(vEs[0]).indexOf('|') < 0 || (this.id === 'ntV' && String(getSelection()))) return; vAb = !vAb; pintaV(); var sol = $('hbSol'); if (sol) sol.classList.add('cj'); };
  versiculo(); document.addEventListener('hab:idioma', pintaV);
  // la página quedó abierta de un día para otro: se pone al día sola, salvo que esté escribiendo o con una ventana abierta
  var diaV = O.nDia(), tecla = 0; addEventListener('input', function () { tecla = Date.now(); }, true);
  function alDia() {
    var n = O.nDia() - diaV; if (!n || document.hidden || Date.now() - tecla < 6e5 || document.querySelector('.ap-m, .rc, #djN, .or-f:not([hidden])')) return;
    diaV += n; versiculo(); window.HabitatDevocional.paso(n);
    if (!$('inDe').hidden) window.HabitatDevocional.montar($('inDe')); else if (!$('inTi').hidden) T.montar($('inTi'), location.hash.slice(1)); else if (!$('inOrW').hidden) O.montar($('inOr'));
  }
  document.addEventListener('visibilitychange', alDia); window.addEventListener('pageshow', alDia); setInterval(alDia, 30000);
  $('ntX').onclick = function () { var x = T_(vEs[0]), t = '“' + x.replace('|', '') + '” ' + T_(vEs[1]) + ' (' + (x === vEs[0] ? 'NTV' : { en: 'WEB', pt: 'BLIVRE' }[window.HAB_LANG]) + ')'; if (navigator.share) navigator.share({ text: t + '\n\nhabitat-cfm.org' }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { window.HabitatApp.toast('Versículo copiado'); }); };
  document.querySelectorAll('.nt-nav a').forEach(function (a) { a.addEventListener('click', function (e) { if (a.hash && a.hash === location.hash) { e.preventDefault(); ir(); } }); });
  /* Quien sale a ingresar desde una parte vuelve a esa parte (ingresar.html trae de vuelta solo a la página). Se usa una vez; un # en la dirección manda siempre. */
  var KV = 'habitat:parte', A = window.HabitatAuth, sale = 0, dentro = function () { return !!(A && A.loggedIn()); };
  document.addEventListener('click', function (e) { if (!dentro() && e.target.closest && e.target.closest('main a[href^="/ingresar.html?"], #hbIn [data-k], #orZ button')) sale = Date.now(); }, true);
  window.addEventListener('pagehide', function () { if (Date.now() - sale < 6e4) try { sessionStorage.setItem(KV, JSON.stringify({ h: location.hash, d: window.HabitatDevocional.atras() })); } catch (e) {} });
  if (!window.HABITAT_ESPERA) try { var q = JSON.parse(sessionStorage.getItem(KV) || 'null'); sessionStorage.removeItem(KV); if (q && dentro() && !location.hash && q.h) { history.replaceState(history.state, '', q.h); window.HabitatDevocional.atras(q.d); } } catch (e) {}
  ir();
})();
