/* Inscripción pública: tres pasos cortos y después el horario de la videollamada. La clave personal va en el # del link. */
(function () {
  var C = document.getElementById('isC'), P = document.getElementById('isP'), CFG = null, F = {}, WA = 'https://wa.me/5491171637995';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $$(s) { return Array.prototype.slice.call(C.querySelectorAll(s)); }
  function paso(n) { Array.prototype.forEach.call(P.children, function (l, i) { l.classList.toggle('on', i === n); if (i === n) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current'); }); }
  async function api(m, qs, b) { var r = await fetch('/api/inscribirse' + (qs || ''), { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }).catch(function () { throw new Error('Revisá tu conexión y probá de nuevo.'); }), j = {}; try { j = await r.json(); } catch (e) {} if (!r.ok) { var e = new Error(j.error || 'No se pudo. Probá de nuevo.'); e.d = j; throw e; } return j; }
  function inp(k, t, x) { return '<label class="t">' + t + '<input name="' + k + '" value="' + esc(F[k] || '') + '" ' + (x || '') + '></label>'; }
  function op(k, t, L) { return '<div role="group" aria-label="' + esc(t) + '"><p style="font-weight:600;margin-bottom:10px">' + t + '</p><div class="is-op">' + L.map(function (o) { return '<button type="button" data-k="' + k + '" data-v="' + esc(o) + '" class="' + (F[k] === o ? 'on' : '') + '" aria-pressed="' + (F[k] === o) + '">' + esc(o) + '</button>'; }).join('') + '</div></div>'; }
  function toma() { $$('input[name],textarea[name]').forEach(function (i) { F[i.name] = i.type === 'checkbox' ? i.checked : i.value; }); }
  function sube() { var y = C.getBoundingClientRect().top + scrollY - 104; if (scrollY > y) scrollTo({ top: y, behavior: "instant" }); }
  // k: el campo o la pregunta que falta. El mensaje va justo debajo, fuera de la etiqueta, y se borra apenas se corrige
  function falta(t, k) {
    var e = C.querySelector('.is-e'), i = k && C.querySelector('[name="' + k + '"],[data-k="' + k + '"]'); e.style.gridColumn = '';
    $$('[aria-describedby=isE]').forEach(function (x) { x.removeAttribute('aria-describedby'); x.removeAttribute('aria-invalid'); });
    if (!i) { C.querySelector('.is-n').before(e); e.textContent = t; return; }
    var op = i.hasAttribute('data-k'), z = i.closest(op ? '[role=group]' : 'label'), s = z.nextElementSibling;
    // con dos campos por renglón, debajo del renglón entero
    (s && s.tagName === 'LABEL' && s.offsetTop === z.offsetTop ? s : z).after(e); if (z.parentNode !== C) e.style.gridColumn = '1/-1';
    e.textContent = t; i.setAttribute('aria-describedby', 'isE'); if (!op) i.setAttribute('aria-invalid', 'true');
    z.addEventListener(op ? 'click' : 'input', function () { if (i.getAttribute('aria-describedby')) falta(''); }, { once: true });
    i.focus({ preventScroll: true }); z.scrollIntoView({ block: 'center' });
  }
  var V = [
    function () { return '<h2>¿Qué te gustaría cursar?</h2>' + op('programa', 'Programa', CFG.programas) + op('modalidad', '¿Cómo lo cursarías?', CFG.modalidades) + '<label class="t">¿Por qué querés entrenarte?<textarea name="motivo" rows="4">' + esc(F.motivo || '') + '</textarea></label>'; },
    function () { return '<h2>Contanos de vos</h2><div class="is-g2">' + inp('nombre', 'Nombre', 'autocomplete="given-name"') + inp('apellido', 'Apellido', 'autocomplete="family-name"') + inp('email', 'Email', 'type="email" autocomplete="email" inputmode="email"') + inp('telefono', 'WhatsApp, con código de área', 'type="tel" autocomplete="tel"') + inp('pais', 'País', 'autocomplete="country-name"') + inp('provincia', 'Provincia o estado', 'autocomplete="address-level1"') + inp('ciudad', 'Ciudad', 'autocomplete="address-level2"') + inp('edad', 'Edad', 'inputmode="numeric" maxlength="3"') + '</div><label class="is-hp" aria-hidden="true">Web<input name="web" tabindex="-1" autocomplete="off"></label>'; },
    function () { return '<h2>Tu iglesia</h2><div class="is-g2">' + inp('iglesia', '¿En qué iglesia te congregás?') + inp('pastor', 'Nombre de tu pastor o pastora') + '</div>' + op('autorizacion', '¿Tu pastor o líder sabe y está de acuerdo?', ['Sí', 'Todavía no hablamos']) + op('sirve', '¿Servís en tu iglesia?', ['Sí', 'Por ahora no']) + inp('area', '¿En qué área? (opcional)') + op('conocio', '¿Cómo nos conociste?', ['Instagram', 'Un amigo', 'Mi iglesia', 'Kids & Hero', 'Otro']) + '<label class="is-ck"><input type="checkbox" name="acepto"' + (F.acepto ? ' checked' : '') + '><span>Acepto que Habitat me contacte por WhatsApp, mail y videollamada por mi inscripción, según la <a href="/privacidad.html" target="_blank" rel="noopener">política de privacidad</a>.</span></label>'; }
  ];
  var OK = [
    function () { return !F.programa ? 'Elegí un programa.' : !F.modalidad ? 'Elegí cómo lo cursarías.' : ''; },
    function () { return !F.nombre || !F.apellido ? 'Completá tu nombre y apellido.' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(F.email).trim()) ? 'Revisá tu email.' : String(F.telefono).replace(/\D/g, '').length < 8 ? 'Revisá tu WhatsApp, con código de área.' : ''; },
    function () { return !F.acepto ? 'Falta aceptar que te contactemos.' : ''; }
  ];
  function form(n) {
    paso(n);
    C.innerHTML = V[n]() + '<p class="is-e" id="isE" role="alert"></p><div class="is-n">' + (n ? '<button type="button" class="s" data-b>‹ Volver</button>' : '<span></span>') + '<button type="button" data-s>' + (n === 2 ? 'Enviar y elegir horario' : 'Seguir') + '</button></div>';
    $$('[data-k]').forEach(function (b) { b.onclick = function () { F[b.dataset.k] = b.dataset.v; $$('[data-k="' + b.dataset.k + '"]').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); }; });
    var bk = C.querySelector('[data-b]'); if (bk) bk.onclick = function () { toma(); form(n - 1); sube(); };
    C.querySelector('[data-s]').onclick = async function () {
      toma(); var e = OK[n](); if (e) return falta(e, [F.programa ? 'modalidad' : 'programa', !F.nombre ? 'nombre' : !F.apellido ? 'apellido' : /email/.test(e) ? 'email' : 'telefono', 'acepto'][n]); if (n < 2) { form(n + 1); sube(); return; }
      this.disabled = true; this.textContent = 'Enviando…';
      try { F.origen = new URLSearchParams(location.search).get('utm_source') || ''; var r = await api('POST', '', F); history.replaceState(null, '', location.pathname + '#' + r.t); turnos(r); }
      catch (x) { this.disabled = false; this.textContent = 'Enviar y elegir horario'; falta(x.message); }
    };
  }
  var TZ; try { TZ = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
  function fd(i, o) { return new Intl.DateTimeFormat('es-AR', o).format(new Date(i)); }
  function dia(i) { return fd(i, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''); }
  function dcorto(i) { return fd(i, { weekday: 'short', day: 'numeric', month: 'numeric' }).replace(/[.,]/g, ''); }
  function hora(i) { return fd(i, { hour: '2-digit', minute: '2-digit', hour12: false }); }
  function gcal(r) { var f = function (d) { return d.toISOString().replace(/[-:]|\.\d{3}/g, ''); }, a = new Date(r.inicio); return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Videollamada con Habitat') + '&dates=' + f(a) + '/' + f(new Date(+a + 18e5)) + '&details=' + encodeURIComponent(r.link || 'Te contactamos por WhatsApp'); }
  function turnos(d, cambiar, err) {
    paso(3);
    if (d.reunion && !cambiar) {
      C.innerHTML = '<h2>¡Te esperamos, ' + esc(d.nombre) + '!</h2><p><b>' + esc(dia(d.reunion.inicio)) + ' a las ' + hora(d.reunion.inicio) + ' h</b>' + (d.reunion.con ? ', con ' + esc(d.reunion.con) : '') + '.</p><p>Dura unos 30 minutos. ' + (d.reunion.link ? 'Entrás con este botón a esa hora.' : 'Te pasamos el link por WhatsApp antes de empezar.') + '</p>' + (d.reunion.link ? '<a class="is-b" href="' + esc(d.reunion.link) + '" target="_blank" rel="noopener">Entrar a la videollamada</a>' : '') + '<a class="is-b" style="background:var(--sand);color:var(--ink)" href="' + gcal(d.reunion) + '" target="_blank" rel="noopener">Agregar a mi calendario</a>' + (d.turnos.length ? '<div class="is-op"><button type="button" data-c>Cambiar el horario</button></div>' : '');
      var c = C.querySelector('[data-c]'); if (c) c.onclick = function () { turnos(d, true); }; sube(); return;
    }
    if (!d.turnos || !d.turnos.length) { C.innerHTML = '<h2>¡Listo, ' + esc(d.nombre) + '!</h2><p>Recibimos tu inscripción. Te vamos a escribir por WhatsApp para coordinar la videollamada.</p><a class="is-b" href="' + WA + '">Escribirnos ahora</a>'; sube(); return; }
    var G = {}; d.turnos.forEach(function (t) { (G[dia(t)] = G[dia(t)] || []).push(t); }); var D = Object.keys(G), sel = D[0];
    var pinta = function () {
      C.innerHTML = '<h2>Elegí tu videollamada</h2><p>30 minutos para conocernos y responder tus preguntas. ' + (TZ && !/Argentina|Buenos_Aires/.test(TZ) ? 'Los horarios están en la hora de tu zona.' : 'Hora de Argentina.') + '</p><div class="is-op" role="group" aria-label="Día">' + D.map(function (x) { return '<button type="button" data-d="' + esc(x) + '" aria-label="' + esc(x) + '" class="' + (x === sel ? 'on' : '') + '">' + esc(dcorto(G[x][0])) + '</button>'; }).join('') + '</div><div class="is-op" role="group" aria-label="Hora" style="align-items:center;border-top:1px solid var(--line);padding-top:18px"><b style="flex:1 1 100%">' + esc(sel) + '</b>' + G[sel].map(function (t) { return '<button type="button" data-h="' + t + '">' + hora(t) + ' h</button>'; }).join('') + '</div><p class="is-e" role="alert">' + esc(err || '') + '</p>';
      $$('[data-d]').forEach(function (b) { b.onclick = function () { sel = b.dataset.d; err = ''; pinta(); }; });
      $$('[data-h]').forEach(function (b) { b.onclick = async function () { $$('button').forEach(function (z) { z.disabled = true; }); b.textContent = 'Guardando…'; try { turnos(await api('POST', '', { op: 'agendar', t: location.hash.slice(1), inicio: b.dataset.h })); } catch (x) { turnos(x.d && x.d.turnos ? x.d : d, true, x.message); } }; });
    }; pinta(); sube();
  }
  (async function () {
    try { var t = location.hash.slice(1); if (/^[a-f0-9]{32}$/.test(t)) { turnos(await api('GET', '?t=' + t)); return; } CFG = await api('GET'); }
    catch (e) { C.innerHTML = '<h2>No pudimos abrirla</h2><p>' + esc(e.message) + '</p><a class="is-b" href="' + WA + '">Escribinos por WhatsApp</a>'; return; }
    if (!CFG.abierta) { P.hidden = true; C.innerHTML = '<h2>Pronto abrimos las inscripciones</h2><p>Si querés que te avisemos, escribinos y te contamos las novedades.</p><a class="is-b" href="' + WA + '">Escribirnos por WhatsApp</a>'; return; }
    form(0);
  })();
})();
