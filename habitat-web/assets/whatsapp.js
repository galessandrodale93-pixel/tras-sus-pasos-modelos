/* Pestaña WhatsApp (tutores): abre la bandeja de Habitat dentro de la web, con la misma cuenta de Habitat. */
(function () {
  var A = window.HabitatAuth || window.HabAuth, M = document.getElementById('wsM'), B = M.parentNode, RELOJ = 0;
  function dice(t, x, bt, f) {
    M.hidden = false; M.innerHTML = ''; var h = document.createElement('h2'); h.textContent = t; M.appendChild(h);
    if (x) { if (typeof x === 'string') { var p = document.createElement('p'); p.textContent = x; M.appendChild(p); } else { var o = document.createElement('ol'); x.forEach(function (l) { var i = document.createElement('li'); i.textContent = l; o.appendChild(i); }); M.appendChild(o); } }
    if (bt) { var b = document.createElement('button'); b.type = 'button'; b.className = 'tt-btn'; b.textContent = bt; b.onclick = f; M.appendChild(b); }
  }
  function entrar() { try { sessionStorage.setItem('habitat:ret', '/whatsapp.html'); } catch (e) {} location.replace('/ingresar.html'); }
  function saca() { clearTimeout(RELOJ); var v = B.querySelector('iframe'); if (v) v.remove(); }
  async function abrir() {
    saca(); M.hidden = false; M.innerHTML = '<p>Abriendo los mensajes…</p>';
    var tk = '', r, j = {};
    try {
      await A.api('GET', '/members/v1/members/my').catch(function () {}); try { tk = JSON.parse(localStorage.getItem('habitat:mtok')).a; } catch (e) {}
      r = await fetch('/api/whatsapp', { method: 'POST', headers: { 'x-habitat-auth': tk } }); j = await r.json();
    } catch (e) { dice('No pudimos abrir los mensajes', 'Revisá tu conexión y probá de nuevo.', 'Probar de nuevo', abrir); return; }
    if (j.sesion) { entrar(); return; }
    if (j.no) { dice('Solo para tutores', j.error, 'Ir al Campus', function () { location.href = '/campus.html'; }); return; }
    if (j.falta) {
      if (j.director) dice('Falta conectar la línea', ['En Candlestick, sección Clientes, creá el espacio «Habitat».', 'Dentro de ese espacio, en Integraciones, poné habitat-cfm.org como dominio y creá una clave con permiso para abrir la plataforma.', 'Guardá esa clave en el gestor de claves de Wix con el nombre CANDLESTICK_CLAVE.', 'En Canales, tocá Conectar y elegí seguir usando el número también en el celular.'], 'Ya lo hice', abrir);
      else dice('Muy pronto', 'La dirección está conectando el WhatsApp de Habitat. Cuando esté listo, los chats aparecen acá.', 'Ir al Campus', function () { location.href = '/campus.html'; });
      return;
    }
    if (!r.ok || !j.url) { dice('No pudimos abrir los mensajes', j.error || '', 'Probar de nuevo', abrir); return; }
    var v = document.createElement('iframe'); v.title = 'WhatsApp de Habitat'; v.allow = 'microphone; camera; clipboard-write'; v.referrerPolicy = 'origin';
    v.onload = function () { M.hidden = true; v.classList.add('on'); }; v.src = j.url; B.appendChild(v);
    // La sesión de los mensajes dura 8 horas: un rato antes se ofrece renovarla.
    RELOJ = setTimeout(function () { saca(); dice('Pasó un buen rato', 'Por seguridad, la sesión se cierra cada 8 horas.', 'Volver a abrir', abrir); }, 285e5);
  }
  if (!A.loggedIn()) entrar(); else abrir();
})();
