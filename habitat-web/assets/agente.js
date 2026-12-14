/* Asistente del panel de tutores: "Tu día".
   Saluda con lo pendiente (Claude Haiku vía /api/agente) y muestra cada cosa como una tarjeta que se toca:
   WhatsApp con el mensaje listo, "¿Cómo te fue?" con opciones rápidas, y lo hecho queda en la ficha del alumno.
   La dirección además ve al equipo: quién lo vio y no lo hizo. Si el asistente no está activado, no aparece. */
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
          '<div id="asDia"><div class="as-say" id="asSay"></div><div class="as-list" id="asList"></div><div id="asDone"></div></div>' +
          '<div id="asEq" hidden></div>' +
          '<div class="as-log" id="asLog" aria-live="polite"></div>' +
        '</div>' +
        '<footer class="as-ft"><div class="as-sug" id="asSug"></div>' +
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
    $('#asBody').addEventListener('submit', guardar);
    // al volver de WhatsApp, la tarjeta pregunta cómo le fue
    var volver = function () { if (document.visibilityState === 'visible' && esperaWA) { var c = esperaWA; esperaWA = ''; setTimeout(function () { abrirForm(c, true); }, 350); } };
    document.addEventListener('visibilitychange', volver); window.addEventListener('focus', volver);
  }

  /* ---------- pintar ---------- */
  function anillo() {
    var p = pendientes().length, h = LOCAL.filter(function (x) { return estadoDe(x.clave) === 'hecho'; }).length, tot = p + h, pct = tot ? Math.round(100 * h / tot) : 100;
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
    var P = pendientes(), H = hechas();
    $('#asList').innerHTML = P.length ? P.map(tarjeta).join('') :
      '<div class="as-fin"><span aria-hidden="true">🙌🏽</span><b>' + (H.length ? '¡Terminaste todo lo de hoy!' : 'Hoy no hay nada pendiente') + '</b><small>Gracias por acompañar a cada uno.</small>' + (QUIETO ? '' : '<i></i><i></i><i></i><i></i><i></i><i></i>') + '</div>';
    $('#asDone').innerHTML = H.length ? '<details class="as-done"><summary><span class="as-done-ic" aria-hidden="true">✓</span>' + H.length + (H.length === 1 ? ' hecha' : ' hechas') + ' en estas dos semanas</summary><ul>' +
      H.map(function (h) { return '<li><span>' + esc(h.texto.replace(/ \(.*\)$/, '')) + '<small>' + haceIso(h.hechoEl) + '</small></span><button type="button" class="as-lnk" data-des="' + esc(h.clave) + '">Deshacer</button></li>'; }).join('') + '</ul></details>' : '';
    anillo();
  }
  function pintarEq() {
    var box = $('#asEq');
    if (!EQ) { box.innerHTML = '<div class="as-sk"><i></i><i></i><i></i></div>'; return; }
    var F = EQ.map(function (f) {
      var vieja = f.pendientes.filter(function (p) { return p.dias >= 3; }), nivel = !f.abrio ? 0 : vieja.length ? 1 : f.pendientes.length ? 2 : 3;
      return { f: f, nivel: nivel, vieja: vieja };
    }).sort(function (a, b) { return a.nivel - b.nivel || b.f.pendientes.length - a.f.pendientes.length; });
    var abrieron = EQ.filter(function (f) { return f.diasAbiertos > 0; }).length;
    var sinHacer = EQ.reduce(function (s, f) { return s + f.pendientes.filter(function (p) { return p.dias >= 3; }).length; }, 0);
    var hechasEq = EQ.reduce(function (s, f) { return s + f.hechos.length; }, 0);
    var TONO = ['', 'r', 'y', 'g'];
    box.innerHTML = '<div class="as-stats"><div><b>' + abrieron + '<small>/' + EQ.length + '</small></b><span>lo abrieron en 2 semanas</span></div><div class="' + (sinHacer ? 'warn' : '') + '"><b>' + sinHacer + '</b><span>vistas y sin hacer hace 3 días o más</span></div><div><b>' + hechasEq + '</b><span>hechas en 2 semanas</span></div></div>' +
      '<div class="as-team">' + F.map(function (x, i) {
        var f = x.f, tot = f.hechos.length + f.pendientes.length, pct = tot ? Math.round(100 * f.hechos.length / tot) : (f.abrio ? 100 : 0);
        var pill = x.nivel === 0 ? 'No lo abrió' : x.nivel === 1 ? 'Vio y no hizo · ' + haceDias(x.vieja[0].dias) : x.nivel === 2 ? f.pendientes.length + (f.pendientes.length === 1 ? ' pendiente' : ' pendientes') : 'Al día';
        return '<div class="as-tu"><button type="button" class="as-tu-h" aria-expanded="false" aria-controls="asTu' + i + '">' + avatar(f.nombre, TONO[x.nivel]) +
          '<span class="as-tu-tx"><b>' + esc(f.nombre) + '</b><small>' + (f.abrio ? 'Abrió ' + haceIso(f.ultima) : esc(f.pareja || 'Sin abrir todavía')) + '</small><span class="as-bar"><i style="width:' + pct + '%"></i></span></span>' +
          '<span class="as-pill ' + TONO[x.nivel] + '">' + esc(pill) + '</span></button>' +
          '<div class="as-tu-d" id="asTu' + i + '" hidden>' +
            (f.pendientes.length ? '<p class="as-tu-k">Lo vio y sigue pendiente</p><ul>' + f.pendientes.map(function (p) { return '<li><span>' + esc(p.texto) + '</span><em class="' + (p.dias >= 3 ? 'r' : '') + '">' + haceDias(p.dias) + '</em></li>'; }).join('') + '</ul>' : '') +
            (f.hechos.length ? '<p class="as-tu-k">Hecho</p><ul class="ok">' + f.hechos.slice(0, 6).map(function (h) { return '<li><span>' + esc(h.texto.replace(/ \(.*\)$/, '')) + '</span><em>' + haceIso(h.el) + '</em></li>'; }).join('') + '</ul>' : '') +
            (!f.abrio ? '<p class="as-tu-k">Todavía no abrió el asistente, así que no sabemos si vio sus pendientes.</p>' : !tot ? '<p class="as-tu-k">Nada pendiente en estas dos semanas.</p>' : '') +
          '</div></div>';
      }).join('') + '</div>';
  }
  function pintarLog() {
    $('#asLog').innerHTML = MSG.map(function (m) { return '<div class="as-m ' + (m.rol === 'yo' ? 'yo' : 'el') + '">' + (m.rol === 'yo' ? '<p>' + esc(m.texto) + '</p>' : fmt(m.texto)) + '</div>'; }).join('') +
      (ocupado && MSG.length ? '<div class="as-m el"><span class="as-dots" aria-label="Escribiendo"><i></i><i></i><i></i></span></div>' : '');
  }
  function sugerencias() {
    var S = vista === 'eq' ? ['¿Quién lo vio y no lo hizo?', '¿Quién no lo abrió esta semana?'] : ['¿Qué me queda?', '¿Por quién empiezo?'].concat(director ? ['¿Cómo viene el equipo?'] : []);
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
      tomar(r.items); if (r.equipo) EQ = r.equipo;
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
  function abrir() {
    abierto = true; $('#asBox').hidden = false; $('#asBg').hidden = false; $('#asFab').setAttribute('aria-expanded', 'true'); document.body.classList.add('as-on');
    if (!iniciado) { iniciado = true; ls('habitat:asistente', HOYK); pedir(true); }
    pintarDia(); sugerencias();
  }
  function cerrar() { abierto = false; $('#asBox').hidden = true; $('#asBg').hidden = true; $('#asFab').setAttribute('aria-expanded', 'false'); document.body.classList.remove('as-on'); }

  async function arrancar() {
    T = window.HabitatTutor; if (!T || $('#asFab')) return;
    var st = {}; try { st = await api(); } catch (e) { return; }
    if (!st.activo) return;
    director = !!st.director;
    LOCAL = T.pendientes();
    armar(); anillo();
    // se abre solo una vez por día, si hay algo pendiente
    if (LOCAL.length && ls('habitat:asistente') !== HOYK) setTimeout(abrir, 900);
  }
  if (window.HabitatTutor) arrancar(); else document.addEventListener('habitat:tutor-listo', arrancar, { once: true });
})();
