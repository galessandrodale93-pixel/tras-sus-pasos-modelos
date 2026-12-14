/* Asistente del panel de tutores: "Tu día".
   Saluda con lo pendiente (Claude Haiku vía /api/agente) y muestra cada cosa como una tarjeta que se toca:
   WhatsApp con el mensaje listo, "¿Cómo te fue?" con opciones rápidas, y lo hecho queda en la ficha del alumno.
   También muestra las tareas anotadas de cualquier tipo (pagos, videos, organización…): cada tema le llega a quien lo lleva,
   la dirección las asigna y cada uno se anota las suyas.
   La dirección además ve al equipo: quién lo vio y no lo hizo. Sin la clave de Claude, aparece igual con las tarjetas y las tareas, sin el chat. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var QUIETO = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var HOY = new Date(), HOYK = HOY.getFullYear() + '-' + (HOY.getMonth() + 1) + '-' + HOY.getDate();
  var FECHA = DL[HOY.getDay()].replace(/^./, function (c) { return c.toUpperCase(); }) + ' ' + HOY.getDate() + ' de ' + MS[HOY.getMonth()];
  var ICONO = { lista: '📋', mesa: '🍽️', tally: '📝' };
  var COMO = [['Me respondió 🙌🏽', true], ['Le escribí, sin respuesta todavía', false], ['Hablamos en persona', true]];
  function primer(n) { return String(n || '').split(' ')[0]; }
  function haceDias(d) { return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : 'hace ' + d + ' días'; }
  function haceIso(iso) { if (!iso) return ''; return haceDias(Math.floor((Date.now() - Date.parse(iso)) / 864e5)); }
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
  function iniciales(n) { return String(n || '?').replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
  function avatar(n, lvl) { return T.av ? T.av(n, lvl, 'sm') : '<span class="tt-av sm ' + (lvl || '') + '" aria-hidden="true">' + esc(iniciales(n)) + '</span>'; }

  var T = null, LOCAL = [], SRV = {}, EQ = null, MSG = [], abierto = false, ocupado = false, iniciado = false, vista = 'dia', esperaWA = '', director = false;
  var TAR = [], PERS = [], TEMAS = [], ASIGNA = false, CHAT = false;
  var CHK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------- tareas anotadas ---------- */
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function isoDe(d) { return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); }
  function enDias(n) { var d = new Date(); d.setDate(d.getDate() + n); return isoDe(d); }
  function fechaCorta(v) { var p = v.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); return DL[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' + MS[d.getMonth()].slice(0, 3); }
  function venceChip(v) {
    if (!v) return '';
    var h = enDias(0);
    return v < h ? '<span class="tt-ch r">Vencida · ' + fechaCorta(v) + '</span>' : v === h ? '<span class="tt-ch y">Hoy</span>' : v === enDias(1) ? '<span class="tt-ch y">Mañana</span>' : '<span class="tt-ch">' + fechaCorta(v) + '</span>';
  }
  function tarPend() { return TAR.filter(function (t) { return t.estado === 'pendiente'; }).sort(function (a, b) { return (a.vence || '9') < (b.vence || '9') ? -1 : (a.vence || '9') > (b.vence || '9') ? 1 : 0; }); }
  function tarHoy() { var h = enDias(0); return TAR.filter(function (t) { return t.estado === 'hecho' && t.hechoEl && isoDe(new Date(t.hechoEl)) === h; }); }
  function puedeBorrar(t) { return !t.de || director; }
  function tcard(t) {
    var meta = (t.tema ? '<span class="tt-ch as-tema">' + esc(t.tema) + '</span>' : '') + venceChip(t.vence) +
      (t.repite ? '<span class="tt-ch">↻ ' + (t.repite === 'semanal' ? 'Cada semana' : 'Cada mes') + '</span>' : '') +
      (t.de ? '<span class="as-de">De ' + esc(primer(t.de)) + '</span>' : '') + (t.compartida ? '<span class="as-de">Compartida</span>' : '');
    return '<article class="as-c as-k" data-t="' + esc(t.id) + '"><div class="as-c-top">' +
      '<button type="button" class="as-chk" data-th="' + esc(t.id) + '" aria-label="Marcar como hecha: ' + esc(t.texto) + '">' + CHK + '</button>' +
      '<div class="as-c-tx"><b class="as-k-t">' + esc(t.texto) + '</b>' + (meta ? '<span class="as-why">' + meta + '</span>' : '') + '</div>' +
      (puedeBorrar(t) ? '<button type="button" class="as-del" data-tb="' + esc(t.id) + '" aria-label="Borrar tarea">✕</button>' : '') +
    '</div></article>';
  }
  function formTarea() {
    var opt = function (v, n) { return '<option value="' + esc(v) + '">' + esc(n) + '</option>'; };
    var para = ASIGNA ? '<label class="as-row"><span>Para</span><select id="asAddP"><option value="">Para mí</option>' +
      (TEMAS.length ? '<optgroup label="Por tema">' + TEMAS.map(function (t) { return opt(t.id, t.nombre + ' · ' + (t.quien || []).map(primer).join(' y ')); }).join('') + '</optgroup>' : '') +
      '<optgroup label="Una persona">' + PERS.filter(function (p) { return !T.me || p.id !== T.me._id; }).map(function (p) { return opt(p.id, p.nombre); }).join('') + '</optgroup></select></label>' : '';
    return '<form class="as-add" id="asAdd" hidden><p>Nueva tarea</p>' +
      '<input id="asAddT" type="text" maxlength="200" autocomplete="off" placeholder="¿Qué hay que hacer?" aria-label="Qué hay que hacer">' + para +
      '<div class="as-row"><span>Cuándo</span><div class="as-pills" data-g="v"><button type="button" data-v="" aria-pressed="true">Sin fecha</button><button type="button" data-v="0" aria-pressed="false">Hoy</button><button type="button" data-v="1" aria-pressed="false">Mañana</button><label class="as-date" aria-pressed="false"><span>Otro día</span><input type="date" id="asAddD" aria-label="Elegir otro día"></label></div></div>' +
      '<div class="as-row"><span>Se repite</span><div class="as-pills" data-g="r"><button type="button" data-r="" aria-pressed="true">No</button><button type="button" data-r="semanal" aria-pressed="false">Cada semana</button><button type="button" data-r="mensual" aria-pressed="false">Cada mes</button></div></div>' +
      '<p class="as-add-err" id="asAddE" hidden></p>' +
      '<div class="as-f-b"><button type="submit" class="tt-btn">Anotar</button><button type="button" class="tt-btn s" data-addx>Cancelar</button></div></form>';
  }
  function abrirAgregar(para) {
    if (vista !== 'dia') ver('dia');
    var f = $('#asAdd'); f.hidden = false; $('#asAddE').hidden = true;
    if ($('#asAddP')) $('#asAddP').value = para || '';
    f.scrollIntoView({ behavior: QUIETO ? 'auto' : 'smooth', block: 'nearest' });
    setTimeout(function () { $('#asAddT').focus({ preventScroll: true }); }, 150);
  }
  function limpiarAgregar() {
    var f = $('#asAdd'); f.reset(); f.hidden = true; $('.as-date span', f).textContent = 'Otro día';
    $$('.as-pills', f).forEach(function (g) { $$('[aria-pressed]', g).forEach(function (b, i) { b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false'); }); });
  }
  function pulsar(b) { $$('[aria-pressed]', b.closest('.as-pills')).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); }
  async function anotar(f) {
    var texto = $('#asAddT').value.trim(), err = $('#asAddE');
    if (!texto) { err.textContent = 'Escribí qué hay que hacer.'; err.hidden = false; $('#asAddT').focus(); return; }
    var v = $('[data-g=v] [aria-pressed=true]', f), r = $('[data-g=r] [aria-pressed=true]', f);
    var vence = !v ? '' : v.classList.contains('as-date') ? $('#asAddD').value : v.dataset.v === '' ? '' : enDias(+v.dataset.v);
    var btn = $('[type=submit]', f); btn.disabled = true; btn.textContent = 'Anotando…';
    try {
      var res = await api({ op: 'tarea_nueva', texto: texto, para: $('#asAddP') ? $('#asAddP').value : '', vence: vence, repite: r ? r.dataset.r : '', equipo: director });
      if (!res.ok) throw new Error(res.mensaje || 'No se pudo anotar. Probá de nuevo.');
      TAR = res.tareas || TAR; if (res.equipo) EQ = res.equipo;
      limpiarAgregar(); MSG.push({ rol: 'asistente', texto: res.mensaje }); pintarDia(); pintarLog(); if (vista === 'eq') pintarEq();
    } catch (e) { err.textContent = e.message; err.hidden = false; }
    btn.disabled = false; btn.textContent = 'Anotar';
  }
  async function tareaOp(op, id, b) {
    if (b) b.disabled = true;
    var card = op === 'tarea_hecha' && $('.as-k[data-t="' + CSS.escape(id) + '"]');
    if (card) card.classList.add('open');
    try {
      var r = await api({ op: op, id: id, equipo: director });
      if (!r.ok) throw new Error(r.mensaje || 'No se pudo. Probá de nuevo.');
      if (card) card.classList.add('hecha');
      setTimeout(function () {
        TAR = r.tareas || TAR; if (r.equipo) EQ = r.equipo;
        if (op === 'tarea_hecha') { var q = pendientes().length + tarPend().length; MSG.push({ rol: 'asistente', texto: r.mensaje + ' ' + (q ? (q === 1 ? 'Te queda una cosa.' : 'Te quedan ' + q + '.') : 'No te queda nada por hoy 🙌🏽') }); pintarLog(); }
        pintarDia(); if (vista === 'eq') pintarEq();
      }, card && !QUIETO ? 650 : 0);
    } catch (e) { if (card) card.classList.remove('open'); if (b) b.disabled = false; MSG.push({ rol: 'asistente', texto: e.message }); pintarLog(); bajar(); }
  }
  // borrar pide un segundo toque
  function borrar(b, id) {
    if (b.dataset.ok) { tareaOp('tarea_borrar', id, b); return; }
    b.dataset.ok = '1'; b.classList.add('sure'); var t0 = b.textContent; b.textContent = '¿Borrar?';
    setTimeout(function () { if (document.body.contains(b) && !b.disabled) { delete b.dataset.ok; b.classList.remove('sure'); b.textContent = t0; } }, 3000);
  }

  async function api(body) {
    var r = await fetch('/api/agente', { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'x-habitat-auth': await T.token() }, body: body ? JSON.stringify(body) : undefined });
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok && body) throw new Error(j.error || 'El asistente no pudo responder. Probá de nuevo.');
    return j;
  }
  function tomar(items) { if (!items) return; SRV = {}; items.forEach(function (x) { SRV[x.clave] = x; }); }
  function estadoDe(c) { return (SRV[c] && SRV[c].estado) || 'pendiente'; }
  function pendientes() { return LOCAL.filter(function (x) { return estadoDe(x.clave) === 'pendiente'; }); }
  function hechas() { return Object.keys(SRV).map(function (k) { return SRV[k]; }).filter(function (x) { return x.estado === 'hecho'; }).sort(function (a, b) { return a.hechoEl < b.hechoEl ? 1 : -1; }); }

  /* ---------- armado ---------- */
  function armar() {
    var w = document.createElement('div');
    w.innerHTML =
      '<button class="as-fab" id="asFab" type="button" aria-haspopup="dialog" aria-controls="asBox" aria-expanded="false"><span class="as-orb sm" aria-hidden="true"></span><span class="as-fab-t">Tu día</span><span class="as-fab-n" id="asN"></span></button>' +
      '<div class="as-bg" id="asBg" hidden></div>' +
      '<section class="as" id="asBox" role="dialog" aria-modal="false" aria-labelledby="asTit" hidden>' +
        '<header class="as-hd"><span class="as-orb" aria-hidden="true"></span><div class="as-tt"><small>' + FECHA + '</small><b id="asTit">Tu día</b></div>' +
          '<div class="as-ring" id="asRing" role="img"><span></span></div><button type="button" class="as-x" id="asX" aria-label="Cerrar">✕</button></header>' +
        (director ? '<div class="as-seg" role="tablist"><button type="button" role="tab" data-v="dia" aria-selected="true">Mi día</button><button type="button" role="tab" data-v="eq" aria-selected="false">Equipo</button></div>' : '') +
        '<div class="as-body" id="asBody">' +
          '<div id="asDia"><div class="as-say" id="asSay"></div><div class="as-list" id="asList"></div>' +
            '<div class="as-sec" id="asTarH"><b>Tareas</b><button type="button" class="as-plus" data-add><span aria-hidden="true">+</span> Anotar tarea</button></div>' +
            formTarea() + '<div class="as-list" id="asTar"></div><div id="asDone"></div></div>' +
          '<div id="asEq" hidden></div>' +
          '<div class="as-log" id="asLog" aria-live="polite"></div>' +
        '</div>' +
        '<footer class="as-ft"' + (CHAT ? '' : ' hidden') + '><div class="as-sug" id="asSug"></div>' +
          '<form class="as-in" id="asF"><input id="asT" type="text" autocomplete="off" enterkeyhint="send" placeholder="Escribile al asistente…" aria-label="Mensaje para el asistente"><button type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5L4 12z" fill="currentColor"/></svg></button></form></footer>' +
      '</section>';
    document.body.appendChild(w);
    $('#asFab').onclick = function () { if (abierto) cerrar(); else abrir(); };
    $('#asX').onclick = cerrar; $('#asBg').onclick = cerrar;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && abierto) cerrar(); });
    $('#asF').onsubmit = function (e) { e.preventDefault(); var t = $('#asT').value.trim(); if (t && !ocupado) { $('#asT').value = ''; charlar(t); } };
    $('#asSug').onclick = function (e) { var b = e.target.closest('[data-q]'); if (b) charlar(b.dataset.q); };
    $$('.as-seg [data-v]').forEach(function (b) { b.onclick = function () { ver(b.dataset.v); }; });
    $('#asBody').addEventListener('click', clic);
    $('#asBody').addEventListener('submit', function (e) { if (e.target.id === 'asAdd') { e.preventDefault(); anotar(e.target); } else guardar(e); });
    $('#asBody').addEventListener('change', function (e) { if (e.target.id === 'asAddD') { var l = e.target.closest('.as-date'); l.querySelector('span').textContent = e.target.value ? fechaCorta(e.target.value) : 'Otro día'; if (e.target.value) pulsar(l); } });
    // al volver de WhatsApp, la tarjeta pregunta cómo le fue
    var volver = function () { if (document.visibilityState === 'visible' && esperaWA) { var c = esperaWA; esperaWA = ''; setTimeout(function () { abrirForm(c, true); }, 350); } };
    document.addEventListener('visibilitychange', volver); window.addEventListener('focus', volver);
  }

  /* ---------- pintar ---------- */
  function anillo() {
    var p = pendientes().length + tarPend().length, h = LOCAL.filter(function (x) { return estadoDe(x.clave) === 'hecho'; }).length + tarHoy().length, tot = p + h, pct = tot ? Math.round(100 * h / tot) : 100;
    var r = $('#asRing'); r.style.setProperty('--p', pct); r.querySelector('span').textContent = tot ? h + '/' + tot : '✓';
    r.setAttribute('aria-label', tot ? h + ' de ' + tot + ' hechas' : 'Nada pendiente');
    var n = $('#asN'); n.textContent = p ? p : '✓'; n.classList.toggle('ok', !p);
    $('#asFab').setAttribute('aria-label', 'Tu día: ' + (p ? p + (p === 1 ? ' pendiente' : ' pendientes') : 'todo hecho'));
  }
  function tarjeta(x) {
    var c = x.clave.split('|')[0];
    if (ICONO[c]) return '<article class="as-c as-t" data-k="' + esc(x.clave) + '"><span class="as-ic" aria-hidden="true">' + ICONO[c] + '</span><div class="as-c-tx"><b>' + esc(x.texto) + '</b><small>Se marca sola cuando lo cargás en el panel</small></div><button type="button" class="as-go" data-ir="' + esc(x.clave) + '">Cargar<span aria-hidden="true"> ›</span></button></article>';
    var W = x.why || [];
    var why = c === 'debi' ? '<span class="tt-ch r">Debi rechazó su débito</span>' :
      W.slice(0, 2).map(function (w) { return '<span class="tt-ch ' + w[0] + '">' + esc(w[1]) + '</span>'; }).join('') + (W.length > 2 ? '<span class="tt-ch">+' + (W.length - 2) + '</span>' : '');
    return '<article class="as-c" data-k="' + esc(x.clave) + '">' +
      '<div class="as-c-top">' + (x.av || avatar(x.nombre, x.lvl)) + '<div class="as-c-tx"><b>' + esc(x.nombre || x.texto) + '</b><span class="as-why">' + why + '</span></div>' +
        '<button type="button" class="as-chk" data-abrir="' + esc(x.clave) + '" aria-label="Ya le escribí a ' + esc(primer(x.nombre)) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>' +
      '<div class="as-c-act">' + (x.wa ? '<a class="as-wa" href="' + esc(x.wa) + '" target="_blank" rel="noopener" data-wa="' + esc(x.clave) + '"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.1.3.6 1.1 1.4 1.8 1 .9 1.8 1.1 2.1 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l2 1c.3.1.4.2.5.3 0 .1 0 .7-.2 1.3z"/></svg>Escribirle</a>' : '') +
        '<button type="button" class="as-lnk" data-abrir="' + esc(x.clave) + '">Ya lo hice</button><button type="button" class="as-lnk" data-ir="' + esc(x.clave) + '">Ver ficha</button></div>' +
      '<form class="as-f" data-f="' + esc(x.clave) + '" hidden><p>¿Cómo te fue con ' + esc(primer(x.nombre)) + '?</p><div class="as-opts" role="radiogroup" aria-label="Cómo te fue">' +
        COMO.map(function (o, i) { return '<button type="button" role="radio" aria-checked="false" data-o="' + i + '">' + esc(o[0]) + '</button>'; }).join('') + '</div>' +
        '<textarea rows="2" placeholder="¿Algo para anotar? (opcional)" aria-label="Nota"></textarea><div class="as-f-b"><button type="submit" class="tt-btn" disabled>Guardar</button><button type="button" class="tt-btn s" data-cerrar>Cancelar</button></div></form>' +
    '</article>';
  }
  function pintarDia() {
    var P = pendientes(), TP = tarPend(), H = hechas().map(function (h) { return { texto: h.texto, el: h.hechoEl, des: h.clave }; })
      .concat(TAR.filter(function (t) { return t.estado === 'hecho'; }).map(function (t) { return { texto: t.texto + (t.hizo && t.compartida ? ' (' + primer(t.hizo) + ')' : ''), el: t.hechoEl, tre: t.id }; }))
      .sort(function (a, b) { return a.el < b.el ? 1 : -1; });
    $('#asTar').innerHTML = TP.map(tcard).join('');
    $('#asTarH').classList.toggle('solo', !TP.length);
    $('#asList').innerHTML = P.length ? P.map(tarjeta).join('') : TP.length ? '' :
      '<div class="as-fin"><span aria-hidden="true">🙌🏽</span><b>' + (H.length ? '¡Terminaste todo lo de hoy!' : 'Hoy no hay nada pendiente') + '</b><small>Gracias por acompañar a cada uno.</small>' + (QUIETO ? '' : '<i></i><i></i><i></i><i></i><i></i><i></i>') + '</div>';
    $('#asDone').innerHTML = H.length ? '<details class="as-done"><summary><span class="as-done-ic" aria-hidden="true">✓</span>' + H.length + (H.length === 1 ? ' hecha' : ' hechas') + ' en estas dos semanas</summary><ul>' +
      H.map(function (h) { return '<li><span>' + esc(h.des ? h.texto.replace(/ \(.*\)$/, '') : h.texto) + '<small>' + haceIso(h.el) + '</small></span><button type="button" class="as-lnk" ' + (h.des ? 'data-des="' + esc(h.des) : 'data-tre="' + esc(h.tre)) + '">Deshacer</button></li>'; }).join('') + '</ul></details>' : '';
    anillo();
  }
  function pintarEq() {
    var box = $('#asEq');
    if (!EQ) { box.innerHTML = '<div class="as-sk"><i></i><i></i><i></i></div>'; return; }
    var hoy = enDias(0);
    var F = EQ.map(function (f) {
      var tp = (f.tareas || []).filter(function (t) { return t.estado === 'pendiente'; }), th = (f.tareas || []).filter(function (t) { return t.estado === 'hecho'; });
      var vieja = f.pendientes.filter(function (p) { return p.dias >= 3; }).map(function (p) { return p.dias; })
        .concat(tp.filter(function (t) { return t.vista && (t.dias >= 3 || (t.vence && t.vence < hoy)); }).map(function (t) { return t.dias; }));
      var pend = f.pendientes.length + tp.length, nivel = !f.abrio ? 0 : vieja.length ? 1 : pend ? 2 : 3;
      return { f: f, nivel: nivel, vieja: vieja.sort(function (a, b) { return b - a; }), tp: tp, th: th, pend: pend };
    }).sort(function (a, b) { return a.nivel - b.nivel || b.pend - a.pend; });
    var abrieron = EQ.filter(function (f) { return f.diasAbiertos > 0; }).length;
    var sinHacer = F.reduce(function (s, x) { return s + x.vieja.length; }, 0);
    var hechasEq = F.reduce(function (s, x) { return s + x.f.hechos.length + x.th.length; }, 0);
    var TONO = ['', 'r', 'y', 'g'];
    box.innerHTML = '<div class="as-stats"><div><b>' + abrieron + '<small>/' + EQ.length + '</small></b><span>lo abrieron en 2 semanas</span></div><div class="' + (sinHacer ? 'warn' : '') + '"><b>' + sinHacer + '</b><span>vistas y sin hacer hace 3 días o más</span></div><div><b>' + hechasEq + '</b><span>hechas en 2 semanas</span></div></div>' +
      '<div class="as-team">' + F.map(function (x, i) {
        var f = x.f, hh = f.hechos.length + x.th.length, tot = hh + x.pend, pct = tot ? Math.round(100 * hh / tot) : (f.abrio ? 100 : 0);
        var pill = x.nivel === 0 ? 'No lo abrió' : x.nivel === 1 ? 'Vio y no hizo · ' + haceDias(x.vieja[0]) : x.nivel === 2 ? x.pend + (x.pend === 1 ? ' pendiente' : ' pendientes') : 'Al día';
        var estT = function (t) { return t.estado === 'hecho' ? 'Hecha ' + haceIso(t.el) + (t.compartida && t.hizo ? ' · ' + primer(t.hizo) : '') : !t.vista ? 'Sin ver' : t.vence && t.vence < hoy ? 'Vencida' : 'La vio ' + haceDias(t.dias); };
        return '<div class="as-tu"><button type="button" class="as-tu-h" aria-expanded="false" aria-controls="asTu' + i + '">' + avatar(f.nombre, TONO[x.nivel]) +
          '<span class="as-tu-tx"><b>' + esc(f.nombre) + '</b><small>' + (f.temas && f.temas.length ? esc(f.temas.join(' · ')) + ' · ' : '') + (f.abrio ? 'Abrió ' + haceIso(f.ultima) : 'Sin abrir todavía') + '</small><span class="as-bar"><i style="width:' + pct + '%"></i></span></span>' +
          '<span class="as-pill ' + TONO[x.nivel] + '">' + esc(pill) + '</span></button>' +
          '<div class="as-tu-d" id="asTu' + i + '" hidden>' +
            (f.pendientes.length ? '<p class="as-tu-k">Lo vio y sigue pendiente</p><ul>' + f.pendientes.map(function (p) { return '<li><span>' + esc(p.texto) + '</span><em class="' + (p.dias >= 3 ? 'r' : '') + '">' + haceDias(p.dias) + '</em></li>'; }).join('') + '</ul>' : '') +
            (x.tp.length || x.th.length ? '<p class="as-tu-k">Tareas</p><ul class="as-tu-t">' + x.tp.concat(x.th.slice(0, 4)).map(function (t) {
              return '<li class="' + (t.estado === 'hecho' ? 'ok' : '') + '"><span>' + esc(t.texto) + (t.vence && t.estado !== 'hecho' ? ' <small>· ' + fechaCorta(t.vence) + '</small>' : '') + '</span><em class="' + (t.estado !== 'hecho' && (estT(t) === 'Vencida' || (t.vista && t.dias >= 3)) ? 'r' : '') + '">' + esc(estT(t)) + '</em>' +
                (t.estado !== 'hecho' && (director || t.deId === (T.me && T.me._id)) ? '<button type="button" class="as-del" data-tbe="' + esc(t.id) + '" aria-label="Borrar tarea">✕</button>' : '') + '</li>';
            }).join('') + '</ul>' : '') +
            (ASIGNA ? '<button type="button" class="as-plus" data-asig="' + esc(f.id) + '"><span aria-hidden="true">+</span> Asignarle una tarea</button>' : '') +
            (f.hechos.length ? '<p class="as-tu-k">Hecho</p><ul class="ok">' + f.hechos.slice(0, 6).map(function (h) { return '<li><span>' + esc(h.texto.replace(/ \(.*\)$/, '')) + '</span><em>' + haceIso(h.el) + '</em></li>'; }).join('') + '</ul>' : '') +
            (!f.abrio ? '<p class="as-tu-k">Todavía no abrió el asistente, así que no sabemos si vio sus pendientes.</p>' : !tot && !x.th.length ? '<p class="as-tu-k">Nada pendiente en estas dos semanas.</p>' : '') +
          '</div></div>';
      }).join('') + '</div>';
  }
  function pintarLog() {
    $('#asLog').innerHTML = MSG.map(function (m) { return '<div class="as-m ' + (m.rol === 'yo' ? 'yo' : 'el') + '">' + (m.rol === 'yo' ? '<p>' + esc(m.texto) + '</p>' : fmt(m.texto)) + '</div>'; }).join('') +
      (ocupado && MSG.length ? '<div class="as-m el"><span class="as-dots" aria-label="Escribiendo"><i></i><i></i><i></i></span></div>' : '');
  }
  function sugerencias() {
    var S = vista === 'eq' ? ['¿Quién lo vio y no lo hizo?', '¿Quién no lo abrió esta semana?'] : ['¿Qué me queda?', '¿Por dónde empiezo?'].concat(director ? ['¿Cómo viene el equipo?'] : []);
    $('#asSug').innerHTML = S.map(function (q) { return '<button type="button" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('');
  }
  function bajar() { var b = $('#asBody'); b.scrollTo({ top: b.scrollHeight, behavior: QUIETO ? 'auto' : 'smooth' }); }
  // el saludo aparece de a poco, como si lo escribiera
  function decir(t) {
    var el = $('#asSay'), html = fmt(t);
    if (QUIETO) { el.innerHTML = html; return; }
    var tmp = document.createElement('div'); tmp.innerHTML = html;
    var txt = tmp.textContent, i = 0;
    el.innerHTML = '<p class="as-tw"></p>'; var p = el.firstChild;
    (function paso() { i = Math.min(txt.length, i + 3); p.textContent = txt.slice(0, i); if (i < txt.length) requestAnimationFrame(paso); else el.innerHTML = html; })();
  }
  function ver(v) {
    vista = v;
    $$('.as-seg [data-v]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.v === v ? 'true' : 'false'); });
    $('#asDia').hidden = v !== 'dia'; $('#asEq').hidden = v !== 'eq';
    $('#asTit').textContent = v === 'eq' ? 'Tu equipo' : 'Tu día';
    sugerencias();
    if (v === 'eq') { pintarEq(); api({ op: 'equipo' }).then(function (r) { if (r.equipo) { EQ = r.equipo; pintarEq(); } }).catch(function () {}); }
  }

  /* ---------- acciones ---------- */
  function abrirForm(c, desdeWA) {
    var card = $('.as-c[data-k="' + CSS.escape(c) + '"]'); if (!card) return;
    $$('.as-f').forEach(function (f) { if (f.dataset.f !== c) { f.hidden = true; f.closest('.as-c').classList.remove('open'); } });
    var f = card.querySelector('.as-f'); f.hidden = false; card.classList.add('open'); if (desdeWA) card.classList.add('flash');
    card.scrollIntoView({ behavior: QUIETO ? 'auto' : 'smooth', block: 'nearest' });
    setTimeout(function () { var o = f.querySelector('[data-o]'); if (o) o.focus({ preventScroll: true }); }, 200);
  }
  function clic(e) {
    var t = e.target;
    var ab = t.closest('[data-abrir]'); if (ab) { abrirForm(ab.dataset.abrir); return; }
    var wa = t.closest('[data-wa]'); if (wa) { esperaWA = wa.dataset.wa; return; }
    var ir = t.closest('[data-ir]'); if (ir) { T.ir(ir.dataset.ir); if (window.innerWidth < 700) cerrar(); return; }
    var ce = t.closest('[data-cerrar]'); if (ce) { var f = ce.closest('.as-f'); f.hidden = true; f.closest('.as-c').classList.remove('open', 'flash'); return; }
    var o = t.closest('[data-o]'); if (o) { $$('[data-o]', o.parentNode).forEach(function (b) { b.setAttribute('aria-checked', b === o ? 'true' : 'false'); }); o.closest('.as-f').querySelector('[type=submit]').disabled = false; return; }
    var de = t.closest('[data-des]'); if (de) { deshacer(de.dataset.des, de); return; }
    var th = t.closest('[data-th]'); if (th) { tareaOp('tarea_hecha', th.dataset.th, th); return; }
    var tre = t.closest('[data-tre]'); if (tre) { tareaOp('tarea_reabrir', tre.dataset.tre, tre); return; }
    var tb = t.closest('[data-tb]') || t.closest('[data-tbe]'); if (tb) { borrar(tb, tb.dataset.tb || tb.dataset.tbe); return; }
    if (t.closest('[data-add]')) { var fa = $('#asAdd'); if (fa.hidden) abrirAgregar(''); else limpiarAgregar(); return; }
    var asg = t.closest('[data-asig]'); if (asg) { abrirAgregar(asg.dataset.asig); return; }
    if (t.closest('[data-addx]')) { limpiarAgregar(); return; }
    var pl = t.closest('.as-pills button'); if (pl) { pulsar(pl); if (pl.closest('[data-g=v]')) { $('#asAddD').value = ''; $('.as-date span').textContent = 'Otro día'; } return; }
    var dt = t.closest('.as-date'); if (dt && t.tagName !== 'INPUT') { var di = $('#asAddD'); if (di.showPicker) try { di.showPicker(); } catch (e2) { di.focus(); } else di.focus(); return; }
    var tu = t.closest('.as-tu-h'); if (tu) { var d = document.getElementById(tu.getAttribute('aria-controls')), op = tu.getAttribute('aria-expanded') === 'true'; tu.setAttribute('aria-expanded', op ? 'false' : 'true'); d.hidden = op; }
  }
  async function guardar(e) {
    var f = e.target.closest('.as-f'); if (!f) return; e.preventDefault();
    var c = f.dataset.f, sel = f.querySelector('[aria-checked=true]'); if (!sel) return;
    var o = COMO[+sel.dataset.o], extra = f.querySelector('textarea').value.trim(), it = LOCAL.filter(function (x) { return x.clave === c; })[0] || {};
    var btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      var r = await api({ op: 'marcar', clave: c, nota: o[0].replace(/ 🙌🏽/, '') + (extra ? '. ' + extra : ''), respondio: o[1] });
      if (!r.ok) throw new Error(r.mensaje || 'No se guardó. Probá de nuevo.');
      tomar(r.items);
      var card = f.closest('.as-c'); card.classList.remove('open', 'flash'); card.classList.add('hecha');
      setTimeout(function () {
        var quedan = pendientes().length;
        MSG.push({ rol: 'asistente', texto: '¡Bien! Quedó guardado en la ficha de ' + primer(it.nombre) + '. ' + (quedan ? (quedan === 1 ? 'Te queda una cosa.' : 'Te quedan ' + quedan + '.') : 'No te queda nada por hoy 🙌🏽') });
        pintarDia(); pintarLog(); if (T.recargar) Promise.resolve(T.recargar()).catch(function () {});
      }, QUIETO ? 0 : 650);
    } catch (err) { btn.disabled = false; btn.textContent = 'Guardar'; MSG.push({ rol: 'asistente', texto: err.message }); pintarLog(); bajar(); }
  }
  async function deshacer(c, b) {
    b.disabled = true;
    try { var r = await api({ op: 'desmarcar', clave: c }); tomar(r.items); pintarDia(); }
    catch (err) { b.disabled = false; }
  }
  async function pedir(inicio) {
    ocupado = true; pintarLog(); if (MSG.length) bajar();
    if (inicio && !MSG.length) $('#asSay').innerHTML = '<div class="as-sk"><i></i><i></i></div>';
    try {
      var r = await api({ inicio: inicio, items: inicio ? LOCAL.map(function (x) { return { clave: x.clave, texto: x.texto, alumnoId: x.alumnoId }; }) : undefined, mensajes: MSG.slice(-16) });
      tomar(r.items); if (r.tareas) TAR = r.tareas; if (r.equipo) EQ = r.equipo;
      if (inicio && !MSG.length) decir(r.texto || 'Hola. Acá está lo de hoy.'); else if (r.texto) MSG.push({ rol: 'asistente', texto: r.texto });
    } catch (err) {
      if (inicio && !MSG.length) $('#asSay').innerHTML = '<p>Hola, ' + esc(primer(T.me && T.me.title)) + '. Acá está lo de hoy.</p>'; else MSG.push({ rol: 'asistente', texto: err.message });
    }
    ocupado = false; pintarDia(); pintarLog(); if (vista === 'eq') pintarEq(); if (MSG.length) bajar();
  }
  function charlar(t) {
    if (ocupado) return;
    MSG.push({ rol: 'yo', texto: t }); pedir(false);
  }
  // sin chat: saludo armado acá y registro de lo que vio
  function saludoLocal() {
    var p = pendientes().length, t = tarPend(), venc = t.filter(function (x) { return x.vence && x.vence <= enDias(0); }).length, tot = p + t.length;
    var h = new Date().getHours(), hola = (h < 13 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches') + ', ' + primer(T.me && T.me.title) + '.';
    if (!tot) return hola + ' Hoy no tenés nada pendiente 🙌🏽';
    return hola + ' Hoy tenés ' + (tot === 1 ? 'una cosa' : tot + ' cosas') + (p && t.length ? ': ' + p + ' del seguimiento y ' + t.length + (t.length === 1 ? ' tarea' : ' tareas') : '') + '.' +
      (venc ? ' ' + (venc === 1 ? 'Una tarea vence hoy o ya se pasó.' : venc + ' tareas vencen hoy o ya se pasaron.') : '') + ' Tocá el círculo cuando termines cada una.';
  }
  async function inicioSinChat() {
    $('#asSay').innerHTML = '<div class="as-sk"><i></i><i></i></div>';
    try {
      var r = await api({ op: 'inicio', items: LOCAL.map(function (x) { return { clave: x.clave, texto: x.texto, alumnoId: x.alumnoId }; }) });
      tomar(r.items); if (r.tareas) TAR = r.tareas; if (r.equipo) EQ = r.equipo;
    } catch (e) {}
    decir(saludoLocal()); pintarDia(); if (vista === 'eq') pintarEq();
  }
  function abrir() {
    abierto = true; $('#asBox').hidden = false; $('#asBg').hidden = false; $('#asFab').setAttribute('aria-expanded', 'true'); document.body.classList.add('as-on');
    if (!iniciado) { iniciado = true; ls('habitat:asistente', HOYK); if (CHAT) pedir(true); else inicioSinChat(); }
    pintarDia(); sugerencias();
  }
  function cerrar() { abierto = false; $('#asBox').hidden = true; $('#asBg').hidden = true; $('#asFab').setAttribute('aria-expanded', 'false'); document.body.classList.remove('as-on'); }

  async function arrancar() {
    T = window.HabitatTutor; if (!T || $('#asFab')) return;
    var st = {}; try { st = await api(); } catch (e) { return; }
    if (!st.activo) return;
    director = !!st.director; CHAT = !!st.chat; ASIGNA = !!st.asigna; TAR = st.tareas || []; PERS = st.personas || []; TEMAS = st.temas || [];
    LOCAL = T.pendientes();
    armar(); anillo();
    // se abre solo una vez por día, si hay algo pendiente
    if ((LOCAL.length || tarPend().length) && ls('habitat:asistente') !== HOYK) setTimeout(abrir, 900);
  }
  if (window.HabitatTutor) arrancar(); else document.addEventListener('habitat:tutor-listo', arrancar, { once: true });
})();
