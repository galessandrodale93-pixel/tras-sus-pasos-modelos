/* Habitat · página de pago de los cursos. Muestra el curso, confirma la cuenta, abre Mercado Pago y, al volver, habilita la primera clase. */
(function () {
  var A = window.HabitatAuth, D = window.CampusData, Q = new URLSearchParams(location.search), PID = Q.get('p'), VUELTA = Q.get('vuelta');
  var PAGO = Q.get('payment_id') || Q.get('collection_id') || '';
  if (!PID) { location.replace('/formacion.html'); return; }
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var K = { curso: 'Curso online', escuela: 'Escuela', carrera: 'Carrera' }, WA = 'https://wa.me/5491171637995?text=';
  var titulo = '', yo = null, plata = '';

  async function api(metodo, cola, body) {
    await A.api('GET', '/members/v1/members/my'); // refresca la sesión si venció
    var tok = ''; try { tok = JSON.parse(localStorage.getItem('habitat:mtok')).a; } catch (e) {}
    var r = await fetch('/api/curso-pago' + (cola || ''), { method: metodo, headers: { 'content-type': 'application/json', 'x-habitat-auth': tok }, body: body ? JSON.stringify(body) : undefined });
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) throw new Error(j.error || 'No pudimos abrir el pago. Probá de nuevo en un ratito.');
    return j;
  }
  function ayuda() { return WA + encodeURIComponent('Hola Habitat, quiero hacer el curso "' + titulo + '" y necesito ayuda con el pago.'); }
  function paso(n) { [1, 2, 3].forEach(function (i) { var s = $('pgS' + i); s.classList.toggle('ok', i < n); s.classList.toggle('on', i === n || (n === 2 && i === 3)); s.classList.toggle('off', n === 1 && i > 1); }); }
  function ingresar() { try { sessionStorage.setItem('habitat:ret', '/pagar.html?p=' + PID); } catch (e) {} location.href = '/ingresar.html'; }

  // pantalla de vuelta: esperando, listo, pendiente o no se pudo
  function final(clase, t, p, boton, ir, otro) {
    $('pgPasos').hidden = true; var f = $('pgFin'); f.hidden = false; f.className = 'pg-f ' + clase;
    $('pgFt').textContent = t; $('pgFp').textContent = p;
    var b = $('pgFb'); b.hidden = !boton; if (boton) { b.textContent = boton; b.onclick = ir; }
    $('pgFo').hidden = !otro; $('pgFo').href = ayuda(); if (scrollY > 40) scrollTo(0, 0);
  }
  function listo() { final('listo', '¡Ya tenés tu curso!', 'Te mandamos un mail con el acceso. Podés empezar ahora mismo y avanzar a tu ritmo.', 'Empezar la primera clase', function () { location.href = '/clase.html?p=' + PID; }); }
  function pasos() { $('pgFin').hidden = true; $('pgPasos').hidden = false; $('pgGo').disabled = false; $('pgGo').textContent = 'Pagar ' + plata; history.replaceState(null, '', '/pagar.html?p=' + encodeURIComponent(PID)); }
  async function confirmar() {
    final('espera', 'Confirmando tu pago…', 'Tarda unos segundos. Quedate en esta página.');
    var e = '';
    for (var i = 0; i < 12; i++) {
      try { e = (await api('GET', '?p=' + encodeURIComponent(PID) + (PAGO ? '&pago=' + encodeURIComponent(PAGO) : ''))).estado; } catch (x) { e = ''; }
      if (e === 'inscripto') return listo();
      if (e === 'pendiente' || e === 'rechazado') break;
      await new Promise(function (r) { setTimeout(r, 2500); });
    }
    if (e === 'rechazado') return noFue();
    final('quieto', 'Tu pago está en camino', 'Mercado Pago todavía lo está procesando. Apenas se acredite, el curso se abre solo y te avisamos por mail.', 'Ir a mi Campus', function () { location.href = '/campus.html'; }, true);
  }
  function noFue() { final('quieto', 'El pago quedó sin hacer', 'Podés probar de nuevo con otro medio de pago.', 'Probar de nuevo', pasos, true); }

  async function pagar() {
    var b = $('pgGo'), m = document.querySelector('input[name=medio]:checked'); $('pgMsg').textContent = '';
    b.disabled = true; b.textContent = 'Abriendo Mercado Pago…';
    try { var r = await api('POST', '', { p: PID, medio: m ? m.value : 'cuenta' }); if (r.inscripto) return listo(); if (!r.url) throw new Error('No pudimos abrir el pago. Probá de nuevo en un ratito.'); location.href = r.url; }
    catch (e) { $('pgMsg').textContent = e.message; b.disabled = false; b.textContent = 'Pagar ' + plata; }
  }
  // si vuelve con la flecha del navegador, el botón se tiene que poder tocar otra vez
  window.addEventListener('pageshow', function (e) { if (e.persisted && plata) { $('pgGo').disabled = false; $('pgGo').textContent = 'Pagar ' + plata; } });

  async function cuenta() {
    if (!A.loggedIn()) { paso(1); $('pgSin').hidden = false; $('pgCon').hidden = true; $('pgIn').onclick = ingresar; $('pgGo').disabled = true; return false; }
    try { yo = await D.me(); } catch (e) { if (e.status === 401 || e.status === 403) { paso(1); $('pgSin').hidden = false; $('pgIn').onclick = ingresar; $('pgGo').disabled = true; return false; } throw e; }
    var n = [yo.first, yo.last].filter(Boolean).join(' ') || yo.nick || yo.email;
    $('pgNom').textContent = n; $('pgMail').textContent = yo.email; $('pgPara').textContent = n;
    $('pgAv').innerHTML = yo.photo ? '<img src="' + esc(yo.photo) + '" alt="">' : esc(n.charAt(0).toUpperCase());
    $('pgSin').hidden = true; $('pgCon').hidden = false; $('pgOtra').onclick = function () { A.logout(); }; paso(2); return true;
  }

  (async function () {
    try {
      var p = await D.program(PID), precio = p.price && +p.price.value, cs = p.contentSummary || {}, im = p.description && p.description.image && p.description.image.id;
      titulo = (p.description && p.description.title || '').trim();
      if (!precio) { location.replace('/curso.html?p=' + encodeURIComponent(PID)); return; }
      plata = '$' + precio.toLocaleString('es-AR');
      document.title = 'Inscripción · ' + titulo + ' · Habitat';
      $('pgTit').textContent = titulo; $('pgKind').textContent = K[D.kind(titulo)]; $('pgPr').textContent = plata; $('pgAy').href = ayuda();
      $('pgCh').innerHTML = [cs.stepCount ? cs.stepCount + ' clases' : '', 'Online', p.timeline && p.timeline.selfPaced ? 'A tu ritmo' : ''].filter(Boolean).map(function (x) { return '<span>' + x + '</span>'; }).join('');
      if (im) { var i = $('pgImg'); i.onload = function () { i.classList.add('on'); }; i.src = D.img(im, 1000, 625); }
      if (window.HABITAT_PLAY) { $('pgPasos').hidden = true; final('quieto', 'Este curso se compra en la web', 'Este curso no se puede comprar desde la app. Si ya lo tenés, ingresá con tu cuenta para verlo.', 'Ir a mi Campus', function () { location.href = '/campus.html'; }); return; }
      D.outline(PID).then(function (o) { if (!o.length) return; $('pgOut').innerHTML = o.map(function (s) { return '<li><b>' + esc(s.title) + '</b>' + s.steps.map(function (x) { return esc(x.description && x.description.title); }).join('<br>') + '</li>'; }).join(''); $('pgVer').hidden = false; }).catch(function () {});
      $('pgGo').textContent = 'Pagar ' + plata; $('pgGo').onclick = pagar;
      var adentro = await cuenta();
      if (!adentro) return;
      if (VUELTA === 'ok' || VUELTA === 'pendiente') return confirmar();
      if (VUELTA === 'no') return noFue();
      $('pgGo').disabled = false;
      var parts = await D.participations(yo.id);
      if (parts.some(function (x) { return x.programId === PID; })) final('listo', 'Este curso ya es tuyo', 'Lo tenés abierto en tu Campus.', 'Ir a la clase', function () { location.href = '/clase.html?p=' + PID; });
    } catch (e) {
      console.log(e); if (!titulo) $('pgTit').textContent = 'No encontramos este curso';
      final('quieto', 'No pudimos cargar esta página', 'Probá de nuevo en un ratito, o escribinos y te ayudamos.', 'Probar de nuevo', function () { location.reload(); }, true);
    }
  })();
})();
