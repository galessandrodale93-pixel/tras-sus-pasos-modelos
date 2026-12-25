/* Estado de los sistemas (dirección): qué está en línea, qué tareas corrieron y qué falló. Los datos los junta el vigía cada 5 minutos. */
(function () {
  var el = document.getElementById('es'), A = window.HabitatAuth, D, ver = 'ahora', abiertos = {};
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  if (!A || !A.loggedIn()) { try { sessionStorage.setItem('habitat:ret', '/estado.html'); } catch (e) {} location.replace('/ingresar.html'); return; }
  var ZO = { timeZone: 'America/Argentina/Buenos_Aires' }, op = function (o) { for (var k in ZO) o[k] = ZO[k]; return o; };
  var hora = function (t) { return new Date(t).toLocaleTimeString('es-AR', op({ hour: '2-digit', minute: '2-digit', hour12: false })); };
  var dia = function (t) { return new Date(t).toLocaleDateString('es-AR', op({ weekday: 'long', day: 'numeric', month: 'numeric' })); };
  var cuando = function (t) { if (!t) return 'todavía no'; var d = dia(t), h = dia(D.t); return (d === h ? 'hoy' : d === dia(D.t - 864e5) ? 'ayer' : d === dia(D.t + 864e5) ? 'mañana' : 'el ' + d) + ' a las ' + hora(t); };
  var nom = function (id) { var x = D.servicios.concat(D.tareas).find(function (y) { return y.id === id; }); return x ? x.n : id; };
  var EST = { bien: 'Funciona', mal: 'Con problemas', espera: 'Todavía sin revisar' };
  var fila = function (x, chico, det) { return '<details data-k="' + x.id + '"' + (abiertos[x.id] ? ' open' : '') + '><summary><i class="es-p ' + x.est + '" aria-hidden="true"></i><span><b>' + esc(x.n) + '</b><br><small>' + chico + '</small></span></summary>' + det.map(function (p) { return '<p>' + p + '</p>'; }).join('') + '</details>'; };
  function pinta() {
    var mal = D.servicios.concat(D.tareas).filter(function (x) { return x.est === 'mal'; }), viejo = D.t - D.vuelta > 20 * 6e4, h = '';
    h += '<div class="es-g' + (mal.length || viejo ? ' mal' : '') + '"><i class="es-p ' + (mal.length || viejo ? 'mal' : 'bien') + '" aria-hidden="true"></i><div><b>' + (viejo ? 'El control está detenido' : mal.length === 1 ? 'Hay algo con problemas' : mal.length ? 'Hay ' + mal.length + ' cosas con problemas' : 'Todo funciona') + '</b><small>Última revisión: ' + cuando(D.vuelta) + '. Se revisa cada 5 minutos.</small></div></div>';
    h += '<div class="es-t" role="group" aria-label="Qué ver">' + [['ahora', 'En línea'], ['tareas', 'Tareas'], ['pasado', 'Lo que falló']].map(function (b) { return '<button type="button" data-v="' + b[0] + '" aria-pressed="' + (ver === b[0]) + '">' + b[1] + '</button>'; }).join('') + '</div><div class="es-l">';
    if (ver === 'ahora') h += D.servicios.map(function (x) { return fila(x, x.est === 'mal' ? esc(x.que) + ', desde ' + cuando(x.desde) : EST[x.est], ['Última revisión: ' + cuando(x.t) + '.', x.est === 'mal' ? 'Se sigue revisando cada 5 minutos. Cuando vuelva, llega un mail.' : 'Si deja de contestar tres veces seguidas, llega un mail.']); }).join('');
    if (ver === 'tareas') h += D.tareas.map(function (x) { return fila(x, x.est === 'mal' ? esc(x.que) : x.bien ? 'Salió ' + cuando(x.bien) : 'Próxima: ' + cuando(x.prox), ['Última vez que salió bien: ' + cuando(x.bien) + '.', 'Próxima: ' + cuando(x.prox) + '.']); }).join('');
    if (ver === 'pasado') { var L = D.cortes.map(function (c) { return { t: c.de, h: '<b>' + esc(nom(c.id)) + '</b><br><small>' + cuando(c.de) + ' · volvió ' + cuando(c.a) + ' · ' + esc(c.que) + '</small>' }; }).concat(D.fallas.map(function (f) { return { t: f.t, h: '<b>' + esc(nom(f.id)) + '</b><br><small>' + cuando(f.t) + ' · ' + esc(f.que) + '</small>' }; })).sort(function (a, b) { return b.t - a.t; }); h += L.length ? L.map(function (x) { return '<div class="f">' + x.h + '</div>'; }).join('') : '<div class="f">No falló nada desde que empezó el control.</div>'; }
    el.innerHTML = h + '</div>';
    el.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { ver = b.dataset.v; pinta(); var n = el.querySelector('[data-v="' + ver + '"]'); if (n) n.focus(); }; });
    el.querySelectorAll('details').forEach(function (d) { d.ontoggle = function () { abiertos[d.dataset.k] = d.open; }; });
  }
  async function cargar() {
    try {
      await A.api('GET', '/members/v1/members/my'); var tk = JSON.parse(localStorage.getItem('habitat:mtok')).a, r = await fetch('/api/vigia', { headers: { 'x-habitat-auth': tk } }), j = await r.json();
      if (j.sesion) { location.replace('/ingresar.html'); return; }
      if (j.error) { D = null; el.innerHTML = '<p class="ap-v">' + esc(j.error) + '</p>'; return; }
      D = j; pinta();
    } catch (e) { if (!D) el.innerHTML = '<p class="ap-v">No pudimos traer el estado. Revisá tu conexión y volvé a abrir la página.</p>'; }
  }
  cargar(); setInterval(function () { if (!document.hidden) cargar(); }, 6e4);
})();
