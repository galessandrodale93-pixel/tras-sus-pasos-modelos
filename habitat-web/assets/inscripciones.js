/* Panel de Inscripciones (tutores): el recorrido de cada persona por etapas, su ficha, la agenda de videollamadas y los horarios de cada tutor. */
(function () {
  var A = window.HabitatAuth || window.HabAuth, D = null, U = window.HabUI, F = { q: '', e: '', p: '', mias: false, cer: false }, ID = '', SUB = 'seg', ACT = {}, TAB = 'personas';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nrm(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function toast(t) { var e = $('#ttToast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 3600); }
  var BA = 'America/Argentina/Buenos_Aires';
  function fd(i, o) { o.timeZone = BA; return new Intl.DateTimeFormat('es-AR', o).format(new Date(i)); }
  function hoy(n) { return new Date(Date.now() - 3 * 36e5 + (n || 0) * 864e5).toISOString().slice(0, 10); }
  function fAR(i) { return new Date(+new Date(i) - 3 * 36e5).toISOString().slice(0, 10); }
  function hora(i) { return fd(i, { hour: '2-digit', minute: '2-digit', hour12: false }) + ' h'; }
  function dia(i) { return fd(i, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''); }
  function corto(i) { return fd(i, { day: 'numeric', month: 'numeric' }); }
  function dias(i) { return Math.max(0, Math.floor((Date.now() - new Date(i)) / 864e5)); }
  function hace(i) { var n = dias(i); return n === 0 ? 'hoy' : n === 1 ? 'hace 1 día' : 'hace ' + n + ' días'; }
  async function api(m, qs, b) {
    await A.api('GET', '/members/v1/members/my').catch(function () {}); var tk = ''; try { tk = JSON.parse(localStorage.getItem('habitat:mtok')).a; } catch (e) {}
    var r = await fetch('/api/inscripciones' + (qs || ''), { method: m, headers: { 'content-type': 'application/json', 'x-habitat-auth': tk }, body: b ? JSON.stringify(b) : undefined }), j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { var e = new Error(j.error || 'No se guardó. Probá de nuevo.'); e.status = r.status; throw e; } return j;
  }
  async function send(b, bt) {
    if (bt) bt.disabled = true;
    try {
      var r = await api('POST', '', b);
      if (r.persona) { var i = D.personas.findIndex(function (p) { return p._id === r.persona._id; }); if (i < 0) D.personas.push(r.persona); else D.personas[i] = r.persona; delete ACT[r.persona._id]; }
      if (r.reunion || r.sinReunion) { var ya = new Date().toISOString(); D.reuniones = D.reuniones.filter(function (x) { return x.personaId !== r.persona._id || x.inicio <= ya; }); if (r.reunion) D.reuniones.push(r.reunion); }
      return r;
    } catch (e) { toast(e.message); throw e; } finally { if (bt) bt.disabled = false; }
  }
  // ---- etapas
  function todosPasos() { return [].concat.apply([], D.etapas.map(function (e) { return e.pasos.map(function (p) { return { id: p.id, n: p.n, e: e.id }; }); })); }
  function ix(p) { return Math.max(0, todosPasos().findIndex(function (x) { return x.id === p; })); }
  function pasoDe(p) { return todosPasos()[ix(p.paso)]; }
  function etapaDe(p) { var e = pasoDe(p).e; return D.etapas.findIndex(function (x) { return x.id === e; }); }
  function tut(id) { return (D.tutores.find(function (t) { return t._id === id; }) || {}).title || ''; }
  function per(id) { return D.personas.find(function (p) { return p._id === id; }); }
  function reu(p) { var l = D.reuniones.filter(function (r) { return r.personaId === p._id; }).sort(function (a, b) { return a.inicio < b.inicio ? 1 : -1; }); return l[0]; }
  function activas() { return D.personas.filter(function (p) { return p.estado !== 'cerrado'; }); }
  function chev(on, cnt, attr) { return '<div class="in-path" role="group" aria-label="Etapas">' + D.etapas.map(function (e, i) { var c = cnt(e, i); return '<button type="button" ' + attr + '="' + e.id + '" class="' + (c.k || '') + '"' + (on === i ? ' aria-current="step"' : '') + '>' + esc(e.n) + '<small>' + c.t + '</small></button>'; }).join('') + '</div>'; }
  function centra() { $$('.in-path').forEach(function (w) { var o = $('.on', w); if (o) w.scrollLeft = o.offsetLeft - 40; }); }
  // qué conviene hacer con cada persona
  function alerta(p) {
    if (p.estado === 'cerrado') return ['Cerrada', ''];
    var r = reu(p), h = hoy();
    if (p.paso === 'agendada' && r) { if (new Date(r.inicio) < new Date(Date.now() - 18e5)) return ['¿Se hizo?', 'y']; var f = fAR(r.inicio); return [(f === h ? 'Hoy ' : f === hoy(1) ? 'Mañana ' : corto(r.inicio) + ' · ') + hora(r.inicio), f === h ? 'g' : '']; }
    if (p.prox) return p.prox < h ? ['Tarea vencida', 'r'] : [p.prox === h ? 'Tarea hoy' : 'Tarea ' + p.prox.slice(8) + '/' + p.prox.slice(5, 7), p.prox === h ? 'y' : ''];
    var n = dias(p.ultima || p.alta), lim = p.paso === 'nuevo' ? 1 : p.paso === 'espera' ? 5 : 3;
    if (p.paso !== 'mes' && n >= lim) return [n + (n === 1 ? ' día' : ' días') + ' sin contacto', n >= lim * 2 ? 'r' : 'y'];
    return p.paso === 'nuevo' ? ['Nueva', 'g'] : ['', ''];
  }
  // ---- lista
  function filtra() {
    return D.personas.filter(function (p) { return (p.estado === 'cerrado') === F.cer && (!F.mias || p.responsable === D.me._id) && (!F.e || pasoDe(p).e === F.e) && (!F.p || p.paso === F.p) && (!F.q || nrm([p.title, p.email, p.telefono, p.ciudad, p.iglesia].join(' ')).indexOf(nrm(F.q)) >= 0); })
      .sort(function (a, b) { var o = { r: 0, y: 1, g: 2, '': 3 }, x = o[alerta(a)[1]] - o[alerta(b)[1]]; return x || String(b.ultima).localeCompare(String(a.ultima)); });
  }
  function filas() {
    var L = filtra();
    $('#inL').innerHTML = L.length ? L.slice(0, 200).map(function (p) { var a = alerta(p); return '<button type="button" class="in-row" data-id="' + esc(p._id) + '">' + U.av(p.title) + '<span class="w"><b>' + esc(p.title) + '</b><small>' + esc([pasoDe(p).n, p.programa, p.modalidad].filter(Boolean).join(' · ')) + '</small><small>' + (p.responsable ? 'Acompaña ' + esc(tut(p.responsable)) : 'Sin tutor asignado') + '</small></span><span class="r">' + (a[0] ? '<span class="in-tag ' + a[1] + '">' + esc(a[0]) + '</span>' : '') + '</span></button>'; }).join('') : '<p class="tt-empty">' + (D.personas.length ? 'No hay nadie con estos filtros.' : 'Todavía no hay inscripciones. Cargá la primera con «Sumar persona».') + '</p>';
    $$('#inL [data-id]').forEach(function (b) { b.onclick = function () { abrir(b.dataset.id); }; });
  }
  function vPersonas() {
    var act = activas().filter(function (p) { return !F.mias || p.responsable === D.me._id; }), et = D.etapas.find(function (e) { return e.id === F.e; });
    $('#inV').innerHTML = (D.me.director ? '<div class="tt-card in-banner"><p><b>' + (D.abierta ? 'Inscripciones abiertas en la web' : 'Inscripciones cerradas en la web') + '</b><br><small>' + (D.abierta ? 'El formulario recibe gente en habitat-cfm.org/inscribirme.html' : 'El formulario está listo y muestra «Pronto abrimos». Se abre cuando ustedes decidan.') + '</small></p><a class="tt-btn s" href="/inscribirme.html" target="_blank" rel="noopener">Ver formulario</a><button type="button" class="tt-btn' + (D.abierta ? ' s' : '') + '" id="inAb">' + (D.abierta ? 'Cerrar' : 'Abrir inscripciones') + '</button></div>' : '') +
      chev(-1, function (e) { var n = act.filter(function (p) { return pasoDe(p).e === e.id; }).length; return { t: n + (n === 1 ? ' persona' : ' personas'), k: F.e === e.id ? 'on' : '' }; }, 'data-e') +
      '<div class="in-pasos">' + (et ? et.pasos.map(function (s) { return '<button type="button" class="in-paso' + (F.p === s.id ? ' on' : '') + '" data-p="' + s.id + '">' + esc(s.n) + ' · ' + act.filter(function (p) { return p.paso === s.id; }).length + '</button>'; }).join('') : '') + '</div>' +
      '<div class="tt-bar"><input id="inQ" type="search" placeholder="Buscar por nombre, mail o iglesia" aria-label="Buscar persona" value="' + esc(F.q) + '"><button class="tt-btn" type="button" id="inAdd">Sumar persona</button></div>' +
      '<div class="in-pasos"><button type="button" class="in-paso' + (F.mias ? ' on' : '') + '" id="inMias" aria-pressed="' + F.mias + '">Las que acompaño</button><button type="button" class="in-paso' + (F.cer ? ' on' : '') + '" id="inCer" aria-pressed="' + F.cer + '">Cerradas</button></div><div class="tt-card in-list" id="inL"></div>';
    $$('[data-e]').forEach(function (b) { b.onclick = function () { F.e = F.e === b.dataset.e ? '' : b.dataset.e; F.p = ''; vPersonas(); }; });
    $$('[data-p]').forEach(function (b) { b.onclick = function () { F.p = F.p === b.dataset.p ? '' : b.dataset.p; vPersonas(); }; });
    $('#inQ').oninput = function () { F.q = this.value.trim(); filas(); }; $('#inAdd').onclick = function () { editar(null); };
    $('#inMias').onclick = function () { F.mias = !F.mias; vPersonas(); }; $('#inCer').onclick = function () { F.cer = !F.cer; vPersonas(); };
    var ab = $('#inAb'); if (ab) ab.onclick = function () { var si = !D.abierta; if (!D.horarios.some(function (h) { return h.bloques.length; }) && si) { toast('Antes, que al menos un tutor cargue «Mis horarios».'); return; } if (!confirm(si ? '¿Abrir las inscripciones? Cualquiera con el link va a poder anotarse.' : '¿Cerrar las inscripciones de la web?')) return; send({ op: 'abrir', si: si }, ab).then(function (r) { D.abierta = r.abierta; vPersonas(); toast(si ? 'Inscripciones abiertas.' : 'Inscripciones cerradas.'); }); };
    filas(); centra();
  }
  // ---- ficha
  function abrir(id) { ID = id; SUB = 'seg'; try { history.pushState(null, '', '#p=' + id); } catch (e) {} ficha(); scrollTo({ top: Math.min(scrollY, $(".tt-top").offsetHeight - 60), behavior: "instant" }); }
  function volver() { ID = ''; try { history.replaceState(null, '', '#' + TAB); } catch (e) {} pinta(); }
  function tel(p) { var t = String(p.telefono || '').replace(/\D/g, '').replace(/^00/, ''); if (!t) return ''; if (!p.pais || /argentin/i.test(p.pais)) { t = t.replace(/^0/, ''); if (!/^54/.test(t)) t = '549' + t; else if (!/^549/.test(t)) t = '549' + t.slice(2); } return t; }
  function mensajes(p) {
    var n = p.title.split(' ')[0], r = reu(p), yo = String(D.me.title).split(' ')[0], link = location.origin + '/inscribirme.html#' + p.clave, L = [], pr = p.programa || 'Habitat';
    var cu = r ? dia(r.inicio) + ' a las ' + hora(r.inicio) : '';
    var M = {
      ini: ['Primer contacto', '¡Hola ' + n + '! Soy ' + yo + ', de Habitat 🙌🏽\nRecibimos tu inscripción a ' + pr + ' y nos alegra mucho. El próximo paso es una videollamada de 30 minutos para conocernos.\nElegí el horario que te quede bien acá:\n' + link],
      age: ['Recordar que elija horario', '¡Hola ' + n + '! ¿Cómo estás? Te dejo de nuevo el link para elegir el horario de tu videollamada con Habitat:\n' + link + '\nSi ninguno te sirve, contame y lo coordinamos.'],
      rec: ['Recordatorio de la videollamada', '¡Hola ' + n + '! Te recuerdo nuestra videollamada: ' + cu + ' (hora de Argentina).' + (r && r.link ? '\nEntrás por acá: ' + r.link : '') + '\n¡Nos vemos!'],
      nov: ['No pudo conectarse', '¡Hola ' + n + '! Hoy no llegamos a encontrarnos. ¿Buscamos otro horario? Elegilo acá:\n' + link],
      pag: ['Datos para el pago', '¡Hola ' + n + '! Fue lindo conocerte. Para confirmar tu lugar en ' + pr + ' falta el pago. El alias es habitatcfm. Cuando lo hagas, mandame el comprobante por acá.'],
      rpa: ['Recordar el pago', '¡Hola ' + n + '! ¿Cómo venís? Tu lugar en ' + pr + ' te espera. Si te surgió algo con el pago, contame y vemos cómo ayudarte.'],
      bie: ['Bienvenida', '¡Bienvenido/a a Habitat, ' + n + '! 🙌🏽 Ya estás dentro de ' + pr + '. Creá tu cuenta con este mismo mail para entrar al Campus:\n' + location.origin + '/ingresar.html'],
      seg: ['¿Cómo va la cursada?', '¡Hola ' + n + '! ¿Cómo te estás sintiendo en la cursada? Si algo te cuesta o querés que oremos por vos, escribime.']
    };
    var k = { nuevo: ['ini', 'age'], contactado: ['age', 'ini'], agendar: ['age'], agendada: ['rec', 'nov'], hecha: ['pag'], espera: ['pag', 'rpa'], pagado: ['bie'], ingreso: ['bie', 'seg'], primera: ['seg'], mes: ['seg'] }[p.paso] || ['ini'];
    k.forEach(function (x) { L.push(M[x]); }); return L;
  }
  var SIG = { agendada: 'Marcar como realizada', espera: 'Confirmar pago recibido', pagado: 'Ingresarlo al curso' };
  function ficha() {
    var p = per(ID); if (!p) { volver(); return; } var e = etapaDe(p), T = todosPasos(), i = ix(p.paso), sig = T[i + 1], cer = p.estado === 'cerrado', r = reu(p), dup = D.personas.filter(function (x) { return x._id !== p._id && ((p.email && x.email === p.email) || (tel(p) && tel(x) === tel(p))); });
    $('#inV').innerHTML = '<button type="button" class="in-back" id="inBk">‹ Volver</button><div class="in-hd">' + U.av(p.title, 'lg') + '<div><h2>' + esc(p.title) + '</h2><p>' + esc([p.programa, p.modalidad, p.ciudad].filter(Boolean).join(' · ') || 'Sin programa elegido') + '</p></div></div>' +
      (dup.length ? '<p class="tt-tip">⚠️ Puede estar repetida: ' + dup.map(function (x) { return '<button type="button" class="in-paso" data-dup="' + esc(x._id) + '">' + esc(x.title) + '</button>'; }).join(' ') + '</p>' : '') +
      chev(e, function (x, j) { return { k: j < e ? 'done' : j === e ? 'on' : '', t: j < e ? 'Completa' : j === e ? esc(pasoDe(p).n) : 'Más adelante' }; }, 'data-go') +
      '<div class="in-pasos">' + D.etapas[e].pasos.map(function (s) { var k = ix(s.id); return '<button type="button" class="in-paso' + (k < i ? ' done' : k === i ? ' on' : '') + '" data-paso="' + s.id + '"' + (cer ? ' disabled' : '') + '>' + esc(s.n) + '</button>'; }).join('') + '</div>' +
      '<div class="in-cta">' + (cer ? '<span class="in-tag r">Cerrada: ' + esc(p.cierre) + '</span><button type="button" class="tt-btn" id="inRe">Retomar</button>' : (['nuevo', 'contactado', 'agendar'].indexOf(p.paso) >= 0 ? '<button type="button" class="tt-btn" id="inAg">Agendar videollamada</button>' : sig ? '<button type="button" class="tt-btn" data-paso="' + sig.id + '">' + (SIG[p.paso] || 'Pasar a: ' + esc(sig.n)) + '</button>' : '<span class="in-tag g">Recorrido completo 🎉</span>') + '<button type="button" class="tt-btn wa" id="inWa">WhatsApp</button><button type="button" class="tt-btn s" id="inCe">No sigue</button>') + '</div>' +
      '<div class="in-sub">' + [['seg', 'Seguimiento'], ['wa', 'WhatsApp'], ['dat', 'Datos']].map(function (x) { return '<button type="button" data-sub="' + x[0] + '" class="' + (SUB === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div><div id="inS"></div>';
    $('#inBk').onclick = volver; $$('[data-dup]').forEach(function (b) { b.onclick = function () { abrir(b.dataset.dup); }; });
    $$('[data-paso]').forEach(function (b) { b.onclick = function () { if (b.dataset.paso !== p.paso) ir(p, b.dataset.paso, b); }; });
    $$('[data-go]').forEach(function (b) { b.onclick = function () { var x = D.etapas.find(function (y) { return y.id === b.dataset.go; }); if (!cer && x.id !== D.etapas[e].id) ir(p, x.pasos[0].id, b); }; });
    var on = function (s, f) { var b = $(s); if (b) b.onclick = f; };
    on('#inAg', function () { agendar(p); }); on('#inWa', function () { SUB = 'wa'; ficha(); $('.in-sub').scrollIntoView({ block: 'start', behavior: 'smooth' }); }); on('#inRe', function () { send({ op: 'reabrir', id: p._id }, this).then(ficha); }); on('#inCe', function () { cerrar(p); });
    $$('[data-sub]').forEach(function (b) { b.onclick = function () { SUB = b.dataset.sub; ficha(); }; });
    ({ seg: sSeg, wa: sWa, dat: sDat })[SUB](p, r); centra();
  }
  function ir(p, paso, b) {
    var s = todosPasos()[ix(paso)];
    if (paso === 'agendada') { agendar(p); return; }
    if (ix(paso) >= ix('ingreso') && !p.alumnoId && !confirm('¿Ingresar a ' + p.title + ' como alumno? Va a aparecer en el Panel de tutores.')) return;
    if (ix(paso) < ix(p.paso) && !confirm('¿Volver a «' + s.n + '»?')) return;
    send({ op: 'paso', id: p._id, paso: paso }, b).then(function (r) { ficha(); toast(r.aviso || s.n + ' ✓'); }).catch(function () {});
  }
  var IC = { nota: '📝', llamada: '📞', whatsapp: '💬', mail: '✉️', reunion: '🎥', etapa: '➜' };
  function sSeg(p, r) {
    var fut = r && new Date(r.inicio) > new Date(Date.now() - 36e5);
    $('#inS').innerHTML = '<div class="in-two"><div class="in-stack"><form class="tt-card in-card in-f" id="inN"><h3>Anotar un contacto</h3>' + U.pills('tipo', [['nota', '📝 Nota'], ['llamada', '📞 Llamada'], ['whatsapp', '💬 WhatsApp']], 'nota') + '<label>¿Qué pasó?<textarea name="t" required placeholder="Hablamos, está interesado en cursar por Zoom…"></textarea></label><button class="tt-btn">Guardar</button></form><div class="tt-card in-card"><h3>Historial</h3><div class="in-act" id="inA"><p class="tt-empty">Cargando…</p></div></div></div>' +
      '<div class="in-stack"><div class="tt-card in-card"><h3>Videollamada</h3>' + (r ? '<p><b>' + esc(dia(r.inicio)) + ', ' + hora(r.inicio) + '</b><br>con ' + esc(tut(r.tutorId)) + '</p>' + (fut ? '<div class="in-cta">' + (r.link ? '<a class="tt-btn" target="_blank" rel="noopener" href="' + esc(r.link) + '">Entrar</a>' : '') + '<button type="button" class="tt-btn s" data-re>Cambiar</button><button type="button" class="tt-btn s" data-no>Cancelar</button></div>' : '') : '<p class="tt-tip">Todavía sin agendar.</p>') + '</div>' +
      '<form class="tt-card in-card in-f" id="inT"><h3>Próxima tarea</h3><label>Qué hay que hacer<input name="x" value="' + esc(p.proxTxt) + '" placeholder="Volver a escribirle"></label><label>Para cuándo<input type="date" name="d" value="' + esc(p.prox) + '"></label><button class="tt-btn s">Guardar tarea</button></form>' +
      '<div class="tt-card in-card in-f"><h3>Quién acompaña</h3><label>Tutor<select id="inR" data-nopill><option value="">Sin asignar</option>' + D.tutores.map(function (t) { return '<option value="' + esc(t._id) + '"' + (t._id === p.responsable ? ' selected' : '') + '>' + esc(t.title) + '</option>'; }).join('') + '</select></label></div></div></div>';
    U.onPills($('#inN'));
    $('#inN').onsubmit = function (e) { e.preventDefault(); var tp = U.val(this, 'tipo') || 'nota'; send({ op: 'nota', id: p._id, tipo: tp, texto: this.t.value, contacto: tp !== 'nota' }, $('button.tt-btn', this)).then(function () { ficha(); toast('Guardado.'); }).catch(function () {}); };
    $('#inT').onsubmit = function (e) { e.preventDefault(); send({ op: 'tarea', id: p._id, prox: this.d.value, proxTxt: this.x.value }, $('button', this)).then(function () { toast('Tarea guardada.'); }).catch(function () {}); };
    $('#inR').onchange = function () { if (this.value) send({ op: 'responsable', id: p._id, tutor: this.value }).then(function () { ficha(); toast('Listo.'); }).catch(function () {}); };
    var a = $('[data-re]'), b = $('[data-no]'); if (a) a.onclick = function () { agendar(p); }; if (b) b.onclick = function () { if (confirm('¿Cancelar la videollamada?')) send({ op: 'sinReunion', id: p._id }, b).then(function () { ficha(); toast('Videollamada cancelada. Avisale por WhatsApp.'); }).catch(function () {}); };
    var pone = function (L) { var c = $('#inA'); if (!c || ID !== p._id) return; c.innerHTML = L.map(function (x) { return '<div><span aria-hidden="true">' + (IC[x.tipo] || '•') + '</span><span><p>' + esc(x.texto) + '</p><small>' + esc(x.por) + ' · ' + corto(x.fecha) + ', ' + hora(x.fecha) + '</small></span></div>'; }).join('') || '<p class="tt-empty">Todavía no hay movimientos.</p>'; };
    if (ACT[p._id]) pone(ACT[p._id]); else api('GET', '?p=' + encodeURIComponent(p._id)).then(function (d) { ACT[p._id] = d.actividad; pone(d.actividad); }).catch(function (e) { var c = $('#inA'); if (c) c.innerHTML = '<p class="tt-empty">' + esc(e.message) + '</p>'; });
  }
  function sWa(p) {
    var t = tel(p), L = mensajes(p);
    $('#inS').innerHTML = (t ? '' : '<p class="in-err">Falta su número de WhatsApp. Cargalo en «Datos».</p>') + '<div class="in-stack"><p class="tt-tip">Mensajes listos para esta etapa. Se abre WhatsApp con el texto escrito y queda anotado en el historial.</p>' + L.map(function (m, i) { return '<div class="in-msg"><b>' + esc(m[0]) + '</b><p>' + esc(m[1]) + '</p><div class="in-cta" style="margin:0">' + (t ? '<a class="tt-btn wa" target="_blank" rel="noopener" data-w="' + i + '" href="https://wa.me/' + t + '?text=' + encodeURIComponent(m[1]) + '">Abrir en WhatsApp</a>' : '') + '<button type="button" class="tt-btn s" data-cp="' + i + '">Copiar</button></div></div>'; }).join('') + '</div>';
    $$('[data-w]').forEach(function (a) { a.onclick = function () { send({ op: 'nota', id: p._id, tipo: 'whatsapp', texto: 'Le escribió: ' + L[a.dataset.w][0], contacto: true }).then(function () { ficha(); }).catch(function () {}); }; });
    $$('[data-cp]').forEach(function (b) { b.onclick = function () { navigator.clipboard.writeText(L[b.dataset.cp][1]).then(function () { toast('Copiado.'); }, function () { toast('No se pudo copiar.'); }); }; });
  }
  var CP = [['title', 'Nombre y apellido'], ['email', 'Email'], ['telefono', 'WhatsApp'], ['programa', 'Programa'], ['modalidad', 'Modalidad'], ['pais', 'País'], ['provincia', 'Provincia'], ['ciudad', 'Ciudad'], ['edad', 'Edad'], ['iglesia', 'Iglesia'], ['pastor', 'Pastor o pastora'], ['autorizacion', '¿Su pastor está de acuerdo?'], ['sirve', '¿Sirve en su iglesia?'], ['area', 'Área'], ['conocio', 'Cómo nos conoció'], ['motivo', 'Por qué quiere entrenarse']];
  function campos(p) {
    var S = { programa: D.programas, modalidad: D.modalidades };
    return '<div class="in-g2">' + CP.map(function (c) { var k = c[0], v = p[k] || ''; if (k === 'motivo') return ''; return '<label>' + c[1] + (S[k] ? '<select data-nopill name="' + k + '"><option value="">Sin elegir</option>' + S[k].concat(v && S[k].indexOf(v) < 0 ? [v] : []).map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>' : '<input name="' + k + '" value="' + esc(v) + '"' + (k === 'title' ? ' required' : k === 'email' ? ' type="email"' : k === 'telefono' ? ' type="tel"' : '') + '>') + '</label>'; }).join('') + '</div><label>Por qué quiere entrenarse<textarea name="motivo">' + esc(p.motivo || '') + '</textarea></label>';
  }
  function junta(f, id) { var o = { op: 'persona', id: id || '' }; CP.forEach(function (c) { o[c[0]] = f.elements[c[0]].value; }); return o; }
  function sDat(p) {
    $('#inS').innerHTML = '<form class="tt-card in-f" id="inD">' + campos(p) + '<p class="tt-tip">Llegó ' + hace(p.alta) + ' · ' + esc(p.origen) + (p.alumnoId ? ' · ya es alumno' : '') + '</p><div class="in-cta"><button class="tt-btn">Guardar datos</button>' + (D.me.director ? '<button type="button" class="tt-btn s" id="inBo">Borrar</button>' : '') + '</div></form>';
    $('#inD').onsubmit = function (e) { e.preventDefault(); send(junta(this, p._id), $('button', this)).then(function () { ficha(); toast('Datos guardados.'); }).catch(function () {}); };
    var b = $('#inBo'); if (b) b.onclick = function () { if (confirm('¿Borrar para siempre a ' + p.title + ' con todo su historial? Esto no se puede deshacer.')) send({ op: 'borrar', id: p._id }, b).then(function () { D.personas = D.personas.filter(function (x) { return x._id !== p._id; }); D.reuniones = D.reuniones.filter(function (x) { return x.personaId !== p._id; }); volver(); toast('Borrada.'); }).catch(function () {}); };
  }
  // ---- ventanas
  function modal(h, f) { var m = document.createElement('div'), prev = document.activeElement; m.className = 'tt-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.innerHTML = '<div class="tt-card in-card">' + h + '</div>'; document.body.appendChild(m); var k = function (e) { if (e.key === 'Escape') x(); }, x = function () { m.remove(); document.removeEventListener('keydown', k); if (prev && prev.isConnected) prev.focus(); }; document.addEventListener('keydown', k); m.onclick = function (e) { if (e.target === m || e.target.closest('[data-x]')) x(); }; f(m, x); var i = $('input,select,button', m); if (i) i.focus(); }
  function editar() { modal('<form class="in-f"><h3>Sumar persona</h3>' + campos({}) + '<div class="in-cta"><button class="tt-btn">Guardar</button><button type="button" class="tt-btn s" data-x>Cancelar</button></div></form>', function (m, x) { $('form', m).onsubmit = function (e) { e.preventDefault(); send(junta(this), $('button', this)).then(function (r) { x(); abrir(r.persona._id); toast('Persona sumada.'); }).catch(function () {}); }; }); }
  function cerrar(p) { modal('<form class="in-f"><h3>¿Por qué no sigue?</h3>' + U.pills('c', ['No responde', 'Por el horario', 'Por lo económico', 'Más adelante', 'Eligió otra cosa', 'Todavía no es el momento', 'Repetida'].map(function (x) { return [x, x]; }), '') + '<p class="tt-tip">Queda guardada en «Cerradas» y se puede retomar.</p><div class="in-cta"><button class="tt-btn">Cerrar inscripción</button><button type="button" class="tt-btn s" data-x>Cancelar</button></div></form>', function (m, x) { U.onPills(m); $('form', m).onsubmit = function (e) { e.preventDefault(); var v = U.val(m, 'c'); if (!v) { toast('Elegí un motivo.'); return; } send({ op: 'cerrar', id: p._id, cierre: v }, $('button.tt-btn', this)).then(function () { x(); ficha(); }).catch(function () {}); }; }); }
  function agendar(p) {
    var r = reu(p);
    modal('<form class="in-f"><h3>Videollamada con ' + esc(p.title.split(' ')[0]) + '</h3><label>Quién la hace<select data-nopill name="t">' + D.tutores.map(function (t) { return '<option value="' + esc(t._id) + '"' + (t._id === ((r && r.tutorId) || p.responsable || D.me._id) ? ' selected' : '') + '>' + esc(t.title) + '</option>'; }).join('') + '</select></label><div class="in-g2"><label>Día<input type="date" name="d" min="' + hoy() + '" required></label><label>Hora (Argentina)<input type="time" name="h" step="900" required></label></div><div class="in-cta"><button class="tt-btn">Agendar</button><button type="button" class="tt-btn s" data-x>Cancelar</button></div><p class="tt-tip">¿Preferís que elija la persona? Mandale el link desde la pestaña WhatsApp: ve solo los horarios libres.</p></form>', function (m, x) {
      $('form', m).onsubmit = function (e) { e.preventDefault(); send({ op: 'reunion', id: p._id, tutor: this.t.value, inicio: this.d.value + 'T' + this.h.value + ':00-03:00' }, $('button', this)).then(function () { x(); SUB = 'wa'; ID = p._id; ficha(); toast('Agendada. Mandale la confirmación por WhatsApp.'); }).catch(function () {}); };
    });
  }
  // ---- agenda
  function vAgenda() {
    var L = D.reuniones.filter(function (r) { return fAR(r.inicio) >= hoy() && per(r.personaId) && (!F.mias || r.tutorId === D.me._id); }).sort(function (a, b) { return a.inicio < b.inicio ? -1 : 1; }), G = {}, tar = activas().filter(function (p) { return p.prox && p.prox <= hoy(7) && (!F.mias || p.responsable === D.me._id); }).sort(function (a, b) { return a.prox < b.prox ? -1 : 1; });
    L.forEach(function (r) { (G[fAR(r.inicio)] = G[fAR(r.inicio)] || []).push(r); });
    $('#inV').innerHTML = '<div class="in-pasos"><button type="button" class="in-paso' + (F.mias ? ' on' : '') + '" id="inMias" aria-pressed="' + F.mias + '">Solo lo mío</button></div><div class="in-two"><div>' + (Object.keys(G).map(function (d) { return '<h3 class="in-day">' + (d === hoy() ? 'Hoy, ' : d === hoy(1) ? 'Mañana, ' : '') + esc(dia(d + 'T12:00:00-03:00')) + '</h3><div class="tt-card in-list">' + G[d].map(function (r) { var p = per(r.personaId); return '<button type="button" class="in-row" data-id="' + esc(p._id) + '"><b style="min-width:62px">' + hora(r.inicio) + '</b><span class="w"><b>' + esc(p.title) + '</b><small>' + esc(p.programa || '') + '</small></span><span class="r"><span class="in-tag">' + esc(tut(r.tutorId).split(' ')[0]) + '</span></span></button>'; }).join('') + '</div>'; }).join('') || '<div class="tt-card"><p class="tt-empty">No hay videollamadas agendadas.</p></div>') + '</div><div class="tt-card in-card"><h3>Tareas de la semana</h3>' + (tar.map(function (p) { return '<button type="button" class="in-row" data-id="' + esc(p._id) + '"><span class="in-tag ' + (p.prox < hoy() ? 'r' : p.prox === hoy() ? 'y' : '') + '">' + p.prox.slice(8) + '/' + p.prox.slice(5, 7) + '</span><span class="w"><b>' + esc(p.proxTxt || 'Contactar') + '</b><small>' + esc(p.title) + '</small></span><span></span></button>'; }).join('') || '<p class="tt-empty">Sin tareas pendientes.</p>') + '</div></div>';
    $('#inMias').onclick = function () { F.mias = !F.mias; vAgenda(); }; $$('[data-id]').forEach(function (b) { b.onclick = function () { abrir(b.dataset.id); }; });
  }
  // ---- números: hasta dónde llegó cada persona alguna vez
  function vNumeros() {
    var T = D.personas.filter(function (p) { return p.cierre !== 'Repetida'; }), n = T.length;
    var max = function (p) { var m = ix(p.paso); try { JSON.parse(p.historia || '[]').forEach(function (h) { m = Math.max(m, ix(h.p)); }); } catch (e) {} return m; };
    var H = [['Se inscribieron', 'nuevo'], ['Agendaron', 'agendada'], ['Hicieron la llamada', 'hecha'], ['Pagaron', 'pagado'], ['Ingresaron', 'ingreso']].map(function (x) { return [x[0], T.filter(function (p) { return max(p) >= ix(x[1]); }).length]; });
    var cta = function (k, L) { var o = {}; L.forEach(function (p) { var v = p[k] || 'Sin dato'; o[v] = (o[v] || 0) + 1; }); return Object.keys(o).map(function (a) { return [a, o[a]]; }).sort(function (a, b) { return b[1] - a[1]; }); };
    var bar = function (L, tot) { return '<div class="in-num">' + (L.map(function (x) { var pc = tot ? Math.round(x[1] / tot * 100) : 0; return '<div class="b"><span>' + esc(x[0]) + '</span><span><i style="width:' + pc + '%"></i></span><b>' + x[1] + ' · ' + pc + '%</b></div>'; }).join('') || '<p class="tt-empty">Sin datos todavía.</p>') + '</div>'; };
    var cer = T.filter(function (p) { return p.estado === 'cerrado'; });
    $('#inV').innerHTML = '<div class="in-two"><div class="tt-card in-card"><h3>Hasta dónde llegan</h3>' + bar(H, n) + '</div><div class="tt-card in-card"><h3>Cómo nos conocen</h3>' + bar(cta('conocio', T), n) + '</div><div class="tt-card in-card"><h3>Qué quieren cursar</h3>' + bar(cta('programa', T), n) + '</div><div class="tt-card in-card"><h3>Por qué no siguen</h3>' + bar(cta('cierre', cer), cer.length) + '</div></div><div class="in-cta"><button type="button" class="tt-btn s" id="inX">Descargar para Excel</button></div>';
    $('#inX').onclick = function () {
      var c = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
      var t = '\ufeff' + [CP.map(function (x) { return x[1]; }).concat(['Etapa', 'Paso', 'Estado', 'Motivo de cierre', 'Acompaña', 'Llegó']).map(c).join(';')].concat(D.personas.map(function (p) { return CP.map(function (x) { return p[x[0]]; }).concat([D.etapas[etapaDe(p)].n, pasoDe(p).n, p.estado, p.cierre, tut(p.responsable), fAR(p.alta)]).map(c).join(';'); })).join('\r\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = 'Inscripciones Habitat ' + hoy() + '.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    };
  }
  // ---- mis horarios
  var DS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  function vHorarios() {
    var h = D.horarios.find(function (x) { return x._id === D.me._id; }) || { bloques: [], link: '' }, B = h.bloques.map(function (b) { return { d: b.d, de: b.de, a: b.a }; }), lk = h.link;
    var p = function () {
      $('#inV').innerHTML = '<div class="in-two"><form class="tt-card in-card in-f" id="inH"><h3>¿Cuándo podés hacer videollamadas?</h3><p class="tt-tip">Cada persona ve solo horarios libres, en turnos de 30 minutos. Se reparten entre los tutores, empezando por quien tiene menos.</p>' + (B.map(function (b, i) { return '<div class="in-blk"><select data-nopill data-i="' + i + '" data-k="d" aria-label="Día">' + [1, 2, 3, 4, 5, 6, 0].map(function (d) { return '<option value="' + d + '"' + (d === b.d ? ' selected' : '') + '>' + DS[d] + '</option>'; }).join('') + '</select><input type="time" step="900" data-i="' + i + '" data-k="de" aria-label="Desde" value="' + b.de + '"><input type="time" step="900" data-i="' + i + '" data-k="a" aria-label="Hasta" value="' + b.a + '"><button type="button" data-q="' + i + '" aria-label="Quitar este horario">×</button></div>'; }).join('') || '<p class="tt-empty">Todavía no cargaste horarios.</p>') + '<button type="button" class="tt-btn s" id="inM">Sumar un horario</button><label>Tu link de Zoom o Meet<input id="inK" type="url" placeholder="https://" value="' + esc(lk) + '"></label><button class="tt-btn">Guardar mis horarios</button></form><div class="tt-card in-card"><h3>El equipo</h3>' + D.tutores.map(function (t) { var x = D.horarios.find(function (y) { return y._id === t._id; }); return '<p><b>' + esc(t.title) + '</b><br><small>' + (x && x.bloques.length ? x.bloques.map(function (b) { return DS[b.d] + ' ' + b.de + ' a ' + b.a; }).join(' · ') : 'Sin horarios cargados') + '</small></p>'; }).join('') + '</div></div>';
      $$('[data-i]').forEach(function (i) { i.onchange = function () { B[i.dataset.i][i.dataset.k] = i.dataset.k === 'd' ? +i.value : i.value; }; });
      $$('[data-q]').forEach(function (b) { b.onclick = function () { lk = $('#inK').value; B.splice(+b.dataset.q, 1); p(); }; });
      $('#inM').onclick = function () { lk = $('#inK').value; var u = B[B.length - 1]; B.push({ d: u ? (u.d + 1) % 7 : 1, de: u ? u.de : '19:00', a: u ? u.a : '20:30' }); p(); };
      $('#inH').onsubmit = function (e) { e.preventDefault(); if (B.some(function (b) { return !b.de || !b.a || b.de >= b.a; })) { toast('Revisá los horarios: la hora de fin tiene que ser después.'); return; } send({ op: 'horario', bloques: B, link: $('#inK').value.trim() }, $('button.tt-btn:not(.s)', this)).then(function (r) { D.horarios = D.horarios.filter(function (x) { return x._id !== r.horario._id; }).concat([r.horario]); vHorarios(); toast('Horarios guardados.'); }).catch(function () {}); };
    }; p();
  }
  function pinta() { $$('#ttTabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === TAB); }); ({ personas: vPersonas, agenda: vAgenda, numeros: vNumeros, horarios: vHorarios })[TAB](); }
  function deHash() { var h = location.hash.slice(1); if (/^p=/.test(h) && per(h.slice(2))) { ID = h.slice(2); ficha(); } else { ID = ''; if ($('#ttTabs [data-t="' + h + '"]')) TAB = h; pinta(); } }
  $$('#ttTabs button').forEach(function (b) { b.onclick = function () { TAB = b.dataset.t; volver(); var y = $('.tt-top').offsetHeight; if (scrollY > y) scrollTo({ top: y - 60, behavior: "instant" }); }; });
  (async function () {
    if (!A.loggedIn()) { try { sessionStorage.setItem('habitat:ret', '/inscripciones.html' + location.hash); } catch (e) {} location.replace('/ingresar.html'); return; }
    try { D = await api('GET'); } catch (e) { $('#ttHola').textContent = e.status === 403 ? 'Este panel es de los tutores' : 'No se pudo cargar'; $('#ttWho').textContent = e.status === 403 ? 'Las inscripciones las ven solo los tutores y la dirección.' : 'Revisá tu conexión y recargá la página.'; $('#ttTabs').hidden = true; $('#inV').innerHTML = ''; return; }
    if (D.whatsapp || D.me.director) $('#inWsp').hidden = false;
    var n = activas().length; $('#ttHola').textContent = 'Hola, ' + String(D.me.title).split(' ')[0]; $('#ttWho').textContent = n + (n === 1 ? ' inscripción en camino' : ' inscripciones en camino');
    addEventListener('popstate', deHash); deHash();
  })();
})();
