/* «Por Habitat», la página del equipo: el motivo del día, los turnos y los pedidos. */
(function () {
  var A = window.HabitatAuth;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var DL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function larga(f) { var d = new Date(f + 'T12:00:00'); return DL[d.getDay()] + ' ' + d.getDate() + ' de ' + MS[d.getMonth()]; }
  var T = new Date(), HOY = T.getFullYear() + '-' + ('0' + (T.getMonth() + 1)).slice(-2) + '-' + ('0' + T.getDate()).slice(-2);
  function toast(t) { var e = $('#ttToast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 3000); }
  async function token() { await A.api('GET', '/members/v1/members/my'); try { return JSON.parse(localStorage.getItem('habitat:mtok')).a; } catch (e) { return ''; } }
  async function api(method, body) {
    var r = await fetch('/api/oracion', { method: method, headers: { 'content-type': 'application/json', 'x-habitat-auth': await token() }, body: body ? JSON.stringify(body) : undefined });
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { var er = new Error(j.error || 'No se guardó. Probá de nuevo.'); er.status = r.status; throw er; }
    return j;
  }
  var D = null;
  async function reload() { D = await api('GET'); refresh(); }

  function renderHoy() { window.HabitatPorHabitat.dia($('#oHoy'), D, function (op) { return api('POST', op).then(reload); }, toast); }
  function renderTurnos() {
    var U = window.HabUI, mios = D.turnos.filter(function (t) { return t.responsableId === D.me.id; });
    $('#oTur').innerHTML = D.turnos.map(function (t) {
      var mio = t.responsableId === D.me.id, puede = mio || D.me.admin;
      var otros = D.turnos.filter(function (x) { return x.fecha !== t.fecha && x.responsableId !== t.responsableId; }).slice(0, 12);
      return '<div class="or-row or-p' + (mio ? ' mio' : '') + '">' + U.av(t.responsable) + '<div class="w"><b>' + esc(t.responsable || '—') + (mio ? ' <span class="or-tag g">Vos</span>' : '') + '</b><small>' + esc(larga(t.fecha)) + ' · ' + esc(t.foco) + ((t.oraron || []).length ? ' · oraron: ' + esc(t.oraron.join(', ')) : '') + '</small></div>' +
        (puede ? '<button type="button" class="tt-pill" data-ab="' + t.fecha + '">' + (mio ? 'Cambiar mi turno' : 'Cambiar') + '</button>' : '<span></span>') +
        (puede ? '<div class="or-con" id="con-' + t.fecha + '" hidden><p class="tt-tip">¿Con quién lo cambiás? Tocá a la persona y el turno de cada uno pasa al día del otro.</p><div class="tt-pills">' + otros.map(function (x) { return '<button type="button" class="tt-pill" data-c="' + t.fecha + '" data-con="' + x.fecha + '">' + U.av(x.responsable, 'xs') + esc(String(x.responsable || '').split(' ')[0]) + ' · ' + esc(larga(x.fecha).replace(/ de \S+$/, '')) + '</button>'; }).join('') + '</div></div>' : '') + '</div>';
    }).join('') || '<p class="tt-empty">Todavía no hay turnos.</p>';
    $$('#oTur [data-ab]').forEach(function (b) { b.onclick = function () { var c = $('#con-' + b.dataset.ab); var abre = c.hidden; $$('#oTur .or-con').forEach(function (x) { x.hidden = true; }); $$('#oTur [data-ab]').forEach(function (x) { x.classList.remove('on'); }); c.hidden = !abre; b.classList.toggle('on', abre); }; });
    $$('#oTur [data-con]').forEach(function (s) { s.onclick = function () { s.disabled = true; api('POST', { op: 'cambiar', fecha: s.dataset.c, con: s.dataset.con }).then(function () { toast('Turno cambiado. Le avisamos a la otra persona.'); return reload(); }).catch(function (e) { s.disabled = false; toast(e.message); }); }; });
    $('#oIcs').innerHTML = (mios.length ? 'Tus próximos turnos: ' + mios.map(function (t) { return larga(t.fecha); }).join(', ') + '. ' : '') + (D.me.ics ? 'Tus turnos están en tu calendario de «Mi servicio», con recordatorio. <a href="' + esc(D.me.ics.replace('https://', 'webcal://')) + '">Agregar el calendario</a>' : '') + ' La noche anterior y esa mañana te llega un mail con el foco, el versículo y la oración.';
  }
  function renderPedidos() {
    $('#oPeds').innerHTML = D.pedidos.map(function (p) { var ok = p.estado === 'Respondida'; return '<div class="or-row or-p">' + window.HabUI.av(p.title || p.fuente) + '<div class="w"><b>' + esc(p.texto) + '</b><small>' + esc(p.title || '') + ' · ' + esc(p.fuente || '') + ' · ' + esc(p.fecha || '') + (ok ? ' · respondida el ' + esc(p.respondida) : '') + '</small></div><div>' + (ok ? '<span class="or-tag g">Respondida 🙌🏽</span>' : '<button class="tt-btn s" type="button" data-r="' + esc(p._id) + '">Respondida</button>') + '</div></div>'; }).join('') || '<p class="tt-empty">Todavía no hay pedidos.</p>';
    $$('#oPeds [data-r]').forEach(function (b) { b.onclick = function () { api('POST', { op: 'respondida', id: b.dataset.r }).then(function () { toast('¡Gloria a Dios! 🙌🏽'); return reload(); }); }; });
  }
  $('#oPed').onsubmit = function (e) { e.preventDefault(); var f = this; api('POST', { op: 'pedido', texto: f.texto.value, de: f.de.value }).then(function () { f.reset(); toast('Pedido sumado.'); return reload(); }).catch(function (er) { toast(er.message); }); };
  function cur() { var b = $('#ttTabs .on'); return b ? b.dataset.t : 'hoy'; }
  function refresh() { ({ hoy: renderHoy, turnos: renderTurnos, pedidos: renderPedidos }[cur()] || renderHoy)(); }
  function tab(t) { var b = $('#ttTabs [data-t="' + t + '"]'); if (!b) return; $$('#ttTabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); $$('.tt-v').forEach(function (v) { v.hidden = v.id !== 'v-' + t; }); refresh(); }
  $$('#ttTabs button').forEach(function (b) { b.onclick = function () { tab(b.dataset.t); }; });

  (async function init() {
    if (!A.loggedIn()) { try { sessionStorage.setItem('habitat:ret', '/intercesion.html'); } catch (e) {} location.replace('/ingresar.html'); return; }
    try { D = await api('GET'); }
    catch (e) { $('#ttHola').textContent = 'Por Habitat en oración'; $('#ttWho').textContent = e.status === 403 ? 'Esta página es del equipo de voluntarios de Habitat.' : 'Revisá tu conexión y recargá la página.'; $('.tt-main').innerHTML = ''; return; }
    $('#ttHola').textContent = 'Hola, ' + String(D.me.nombre || '').split(' ')[0];
    $('#ttWho').textContent = 'Sostenemos a Habitat en oración, un día a la vez.';
    var hh = location.hash.replace('#', ''); if (hh && $('#ttTabs [data-t="' + hh + '"]')) tab(hh); else renderHoy();
  })();
})();
