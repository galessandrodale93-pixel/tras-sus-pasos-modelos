/* Asistente del panel de tutores: un chat que saluda con lo pendiente y deja marcar lo hecho.
   Habla con /api/agente (Claude Haiku). Si el asistente no está activado, no aparece. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function hoy() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  // texto del asistente: párrafos, listas con "- " y **negrita**
  function fmt(t) {
    var out = [], ul = null;
    String(t || '').split('\n').forEach(function (l) {
      var x = esc(l.trim()).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      if (/^[-•*]\s+/.test(l.trim())) { if (!ul) { ul = []; out.push(ul); } ul.push(x.replace(/^[-•*]\s+/, '')); }
      else { ul = null; if (x) out.push('<p>' + x + '</p>'); }
    });
    return out.map(function (b) { return typeof b === 'string' ? b : '<ul>' + b.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul>'; }).join('');
  }

  var T = null, ITEMS = [], MSG = [], abierto = false, ocupado = false, iniciado = false;
  var HECHO_CHAT = { contactar: 1, debi: 1 };

  async function api(body) {
    var r = await fetch('/api/agente', { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'x-habitat-auth': await T.token() }, body: body ? JSON.stringify(body) : undefined });
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok && body) throw new Error(j.error || 'El asistente no pudo responder. Probá de nuevo.');
    return j;
  }

  function armar(director) {
    var w = document.createElement('div');
    w.innerHTML =
      '<button class="tt-ag-fab" id="agFab" type="button" aria-haspopup="dialog" aria-controls="agBox"><span class="tt-ag-ic" aria-hidden="true">✦</span><span>Asistente</span><i id="agN" hidden></i></button>' +
      '<section class="tt-ag" id="agBox" role="dialog" aria-label="Asistente de Habitat" hidden>' +
        '<header><span class="tt-ag-ic" aria-hidden="true">✦</span><div><b>Asistente</b><small>Te ayuda con lo pendiente</small></div><button type="button" class="tt-x" id="agX" aria-label="Cerrar">✕</button></header>' +
        '<div class="tt-ag-log" id="agLog" aria-live="polite"></div>' +
        '<div class="tt-ag-sug" id="agSug">' + (director ? '<button type="button" data-q="¿Cómo viene el equipo?">¿Cómo viene el equipo?</button><button type="button" data-q="¿Quién vio sus pendientes y no los hizo?">¿Quién lo vio y no lo hizo?</button>' : '') + '<button type="button" data-q="¿Qué me queda pendiente?">¿Qué me queda?</button></div>' +
        '<form class="tt-ag-in" id="agF"><textarea id="agT" rows="1" placeholder="Escribile, por ejemplo: ya le escribí a Juan" aria-label="Mensaje para el asistente"></textarea><button class="tt-btn" type="submit" aria-label="Enviar">➤</button></form>' +
      '</section>';
    document.body.appendChild(w);
    $('#agFab').onclick = function () { abrir(); };
    $('#agX').onclick = cerrar;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && abierto) cerrar(); });
    $('#agF').onsubmit = function (e) { e.preventDefault(); var t = $('#agT').value.trim(); if (t) { $('#agT').value = ''; enviar(t); } };
    $('#agT').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#agF').requestSubmit(); } });
    $('#agT').addEventListener('input', function () { this.style.height = 'auto'; this.style.height = Math.min(this.scrollHeight, 120) + 'px'; });
    $('#agSug').addEventListener('click', function (e) { var b = e.target.closest('[data-q]'); if (b) enviar(b.dataset.q); });
    $('#agLog').addEventListener('click', function (e) {
      var b = e.target.closest('[data-ir]'); if (b) { T.ir(b.dataset.ir); if (window.innerWidth < 700) cerrar(); return; }
      var h = e.target.closest('[data-hecho]'); if (h) { var it = ITEMS.filter(function (x) { return x.clave === h.dataset.hecho; })[0]; if (it) enviar('Ya hice esto: ' + it.texto); }
    });
  }
  function badge() {
    var n = ITEMS.filter(function (x) { return x.estado === 'pendiente'; }).length, e = $('#agN');
    if (!e) return; e.hidden = !n; e.textContent = n;
  }

  function tarjetas() {
    var P = ITEMS.filter(function (x) { return x.estado === 'pendiente'; }), H = ITEMS.filter(function (x) { return x.estado === 'hecho'; }).length;
    if (!P.length) return H ? '<p class="tt-ag-ok">✓ ' + H + (H === 1 ? ' tarea hecha' : ' tareas hechas') + ' en estas dos semanas.</p>' : '';
    return '<div class="tt-ag-tasks">' + P.map(function (x) {
      var c = x.clave.split('|')[0];
      return '<div class="tt-ag-t"><span>' + esc(x.texto) + '</span><div>' +
        (HECHO_CHAT[c] ? '<button type="button" class="tt-btn s" data-hecho="' + esc(x.clave) + '">Ya lo hice</button>' : '') +
        '<button type="button" class="tt-btn s" data-ir="' + esc(x.clave) + '">' + (HECHO_CHAT[c] ? 'Ver ficha' : 'Ir') + '</button></div></div>';
    }).join('') + '</div>' + (H ? '<p class="tt-ag-ok">✓ ' + H + (H === 1 ? ' hecha' : ' hechas') + ' en estas dos semanas.</p>' : '');
  }
  function pintar(pensando) {
    var log = $('#agLog'), ult = -1;
    MSG.forEach(function (m, i) { if (m.rol === 'asistente') ult = i; });
    log.innerHTML = MSG.map(function (m, i) {
      return '<div class="tt-ag-m ' + (m.rol === 'yo' ? 'yo' : 'el') + '">' + (m.rol === 'yo' ? '<p>' + esc(m.texto) + '</p>' : fmt(m.texto) + (i === ult ? tarjetas() : '')) + '</div>';
    }).join('') + (pensando ? '<div class="tt-ag-m el"><span class="tt-ag-dots" aria-label="Escribiendo"><i></i><i></i><i></i></span></div>' : '');
    log.scrollTop = log.scrollHeight;
  }

  async function pedir(inicio) {
    ocupado = true; pintar(true);
    try {
      var r = await api({ inicio: inicio, items: inicio ? T.pendientes() : undefined, mensajes: MSG.slice(-16) });
      if (r.items) ITEMS = r.items;
      if (r.texto) MSG.push({ rol: 'asistente', texto: r.texto });
    } catch (e) {
      MSG.push({ rol: 'asistente', texto: e.message });
    }
    ocupado = false; pintar(); badge();
  }
  function enviar(t) {
    if (ocupado) return;
    var ini = !iniciado; iniciado = true;
    MSG.push({ rol: 'yo', texto: t }); pedir(ini);
  }
  function abrir() {
    abierto = true; $('#agBox').hidden = false; $('#agFab').setAttribute('aria-expanded', 'true'); document.body.classList.add('tt-ag-on');
    if (!iniciado) { iniciado = true; ls('habitat:asistente', hoy()); pedir(true); } else pintar();
    setTimeout(function () { $('#agT').focus({ preventScroll: true }); }, 50);
  }
  function cerrar() { abierto = false; $('#agBox').hidden = true; $('#agFab').setAttribute('aria-expanded', 'false'); document.body.classList.remove('tt-ag-on'); $('#agFab').focus({ preventScroll: true }); }

  async function arrancar() {
    T = window.HabitatTutor; if (!T || $('#agFab')) return;
    var st = {}; try { st = await api(); } catch (e) { return; }
    if (!st.activo) return;
    armar(st.director);
    ITEMS = T.pendientes().map(function (x) { return { clave: x.clave, texto: x.texto, estado: 'pendiente' }; }); badge();
    // se abre solo una vez por día, si hay algo pendiente
    if (ITEMS.length && ls('habitat:asistente') !== hoy()) setTimeout(abrir, 900);
  }
  if (window.HabitatTutor) arrancar(); else document.addEventListener('habitat:tutor-listo', arrancar, { once: true });
})();
