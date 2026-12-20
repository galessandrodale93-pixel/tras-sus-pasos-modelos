/* Panel del equipo: escribir devocionales para un día. Escribe cualquiera del equipo; publica la dirección (/api/devocional). */
(function () {
  var A = window.HabitatAuth, V = window.HabitatDevocional, esc = V.esc, el = document.getElementById('dp'), R = null, LIB = null, tt;
  var ES = { borrador: 'Borrador', revisar: 'Para revisar', publicado: 'Publicado' };
  if (!A.loggedIn()) { location.replace('/ingresar.html?ret=/devocionales-panel.html'); return; }
  async function tok() { await A.api('GET', '/members/v1/members/my'); return JSON.parse(localStorage.getItem('habitat:mtok')).a; }
  async function api(b) { var r = await fetch('/api/devocional' + (b ? '' : '?panel=1'), { method: b ? 'POST' : 'GET', headers: Object.assign({ 'x-habitat-auth': await tok() }, b ? { 'content-type': 'application/json' } : {}), body: b ? JSON.stringify(b) : undefined }), j = {}; try { j = await r.json(); } catch (e) {} if (!r.ok) throw new Error(j.error || 'No se pudo. Probá de nuevo.'); return j; }
  function toast(t) { var e = document.getElementById('apT'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { e.classList.remove('on'); }, 2800); }
  var nrm = function (t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[ºª.]/g, '').replace(/\s+/g, ' ').trim(); };
  async function cita(r) { // «1 Juan 4:9-10» → [62, 4, 9]
    var m = /^(.+?)\s+(\d+)\s*[:.,]\s*(\d+)/.exec(r); if (!m) return null;
    if (!LIB) LIB = (await fetch('/assets/biblia/rv1909/index.json').then(function (x) { return x.json(); })).books.map(nrm);
    var n = nrm(m[1]).replace(/^salmo$/, 'salmos'), i = LIB.indexOf(n); return i < 0 ? null : [i + 1, +m[2], +m[3]];
  }
  async function cargar() { try { R = await api(); lista(); } catch (e) { el.innerHTML = '<p class="ap-v">' + esc(e.message) + '</p>'; } }
  function fila(f, t, s, est, at) { var d = new Date(f + 'T12:00:00Z'); return '<button type="button" class="dp-r" ' + at + '><time datetime="' + f + '"><b>' + d.getUTCDate() + '</b>' + V.larga(f).split(' ')[0].slice(0, 3) + ' · ' + V.larga(f).split(' ')[3].slice(0, 3) + '</time><span><strong>' + esc(t) + '</strong><small>' + esc(s) + '</small></span>' + (est ? '<span class="dp-t ' + est + '">' + ES[est] + '</span>' : '') + '</button>'; }
  function lista() {
    var L = R.lista, pend = L.filter(function (d) { return d.estado !== 'publicado'; }), pub = {}, H = '';
    L.forEach(function (d) { if (d.estado === 'publicado') pub[d.fecha] = d; });
    H += '<div class="dp-g"><b>Cómo funciona</b><p>Cada día ya tiene un devocional listo. Si escribís uno para una fecha, ese día sale el tuyo.' + (R.dirige ? '' : ' Cuando lo termines, la dirección lo lee y lo publica.') + '</p></div><button type="button" class="ap-b big" style="margin:0 0 30px" data-n="' + R.hoy + '">Escribir un devocional</button>';
    if (pend.length) H += '<div class="nt-h"><h3>' + (R.dirige ? 'Para revisar y borradores' : 'Los tuyos en camino') + '</h3></div>' + pend.map(function (d) { return fila(d.fecha, d.t, d.mio ? 'Tuyo' : 'De ' + (d.a || 'alguien del equipo'), d.estado, 'data-e="' + esc(d.id) + '"'); }).join('') + '<div style="height:34px"></div>';
    H += '<div class="nt-h"><h3>Próximos 30 días</h3></div>';
    for (var i = 0, n = V.num(R.hoy); i < 30; i++) { var f = V.dia(n + i), p = pub[f], b = V.base(f); H += p ? fila(f, p.t, 'Por ' + (p.a || 'el equipo'), 'publicado', R.dirige || p.mio ? 'data-e="' + esc(p.id) + '"' : 'data-m="' + f + '"') : fila(f, b.t, b.r, '', 'data-m="' + f + '"'); }
    el.innerHTML = H;
    el.querySelectorAll('[data-n]').forEach(function (b) { b.onclick = function () { editar({ fecha: libre(), a: R.yo }); }; });
    el.querySelectorAll('[data-e]').forEach(function (b) { b.onclick = function () { editar(L.filter(function (d) { return d.id === b.dataset.e; })[0]); }; });
    el.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { mirar(b.dataset.m, pub[b.dataset.m]); }; });
    function libre() { for (var k = 1, n0 = V.num(R.hoy); k < 400; k++) if (!pub[V.dia(n0 + k)]) return V.dia(n0 + k); }
  }
  var arriba = function () { var h = document.querySelector('.nt-hero'); window.scrollTo({ top: h.offsetHeight - document.querySelector('.top').offsetHeight }); };
  function mirar(f, p) {
    el.innerHTML = '<button type="button" class="ap-t st-v" data-v>‹ Volver</button><p class="ap-v" style="padding:0 0 10px">' + V.larga(f) + '</p><article class="dv">' + V.cuerpo(p || V.base(f)) + '</article>' + (p ? '' : '<button type="button" class="ap-b big" data-w>Escribir otro para este día</button>');
    el.querySelector('[data-v]').onclick = function () { lista(); arriba(); }; var w = el.querySelector('[data-w]'); if (w) w.onclick = function () { editar({ fecha: f, a: R.yo }); }; arriba();
  }
  function editar(d) {
    var ver = d.estado === 'publicado' && !R.dirige, ini = null;
    el.innerHTML = '<button type="button" class="ap-t st-v" data-v>‹ Volver</button><div class="nt-h"><h2>' + (d.id ? 'Editar' : 'Nuevo devocional') + '</h2></div><div class="dp-g"><b>Lo lee gente de cualquier país y de cualquier iglesia</b><p>Escribí sobre lo que nos une: Jesús, el Padre, Su Palabra, la gracia, la oración y el amor. Dejá para otro espacio lo que cada denominación vive distinto.</p></div>' +
      '<form class="dp-f"><div class="dos"><label>Día<input type="date" name="fecha" required min="' + R.hoy + '" value="' + esc(d.fecha) + '"></label><label>Firma<input name="a" maxlength="60" value="' + esc(d.a == null ? R.yo : d.a) + '" placeholder="Tu nombre o Equipo de Habitat"></label></div>' +
      '<label>Título<input name="t" maxlength="90" required value="' + esc(d.t) + '" placeholder="Corto: de 2 a 5 palabras"></label>' +
      '<label>Cita<input name="r" maxlength="60" value="' + esc(d.r) + '" placeholder="Juan 15:5"></label>' +
      '<label>Versículo en NTV<textarea name="v" maxlength="900">' + esc(d.v) + '</textarea><small><a data-ntv target="_blank" rel="noopener" href="https://www.biblegateway.com/versions/Nueva-Traduccion-Viviente-Biblia-NTV/">Buscar la cita en NTV</a> para copiar el texto exacto.</small></label>' +
      '<label>Reflexión<textarea class="g" name="x" maxlength="9000" placeholder="Dejá una línea en blanco entre párrafos.">' + esc((d.x || []).join('\n\n')) + '</textarea><small data-c></small></label>' +
      '<label>Para orar<textarea name="o" maxlength="900">' + esc(d.o) + '</textarea></label><label>Para hoy (opcional)<input name="h" maxlength="240" value="' + esc(d.h) + '" placeholder="Algo concreto para hacer en el día"></label><label>Pregunta para el diario (opcional)<input name="q" maxlength="240" value="' + esc(d.q) + '" placeholder="¿Qué me habló Dios hoy?"></label>' +
      '<p class="dp-m" role="alert"></p><div class="dp-b">' + (ver ? '' : '<button type="button" class="ap-b" data-op="' + (R.dirige ? 'publicar' : 'revisar') + '">' + (R.dirige ? d.estado === 'publicado' ? 'Guardar cambios' : 'Publicar' : 'Mandar a revisar') + '</button>') + '<button type="button" class="ap-b s" data-p>Ver cómo queda</button>' + (ver || d.estado === 'publicado' ? '' : '<button type="button" class="ap-b s" data-op="guardar">Guardar borrador</button>') + '</div>' + (d.id && !ver ? '<button type="button" class="ap-t" data-x>Borrar</button>' : '') + '</form><div data-prev></div>';
    var f = el.querySelector('form'), m = el.querySelector('.dp-m');
    if (d.estado === 'publicado') f.elements.fecha.removeAttribute('min');
    var leer = function () { var v = new FormData(f), g = function (k) { return String(v.get(k) || '').trim(); }; return { id: d.id || '', fecha: g('fecha'), a: g('a'), t: g('t'), r: g('r'), v: g('v').replace(/\s*\n\s*/g, ' ').replace(/^[«"“]|[»"”]$/g, ''), x: g('x').split(/\n\s*\n/).map(function (p) { return p.replace(/\s*\n\s*/g, ' ').trim(); }).filter(Boolean), o: g('o'), h: g('h'), q: g('q') }; };
    ini = JSON.stringify(leer()); arriba();
    var cuenta = function () { var n = f.elements.x.value.trim().split(/\s+/).filter(Boolean).length; el.querySelector('[data-c]').textContent = n ? n + ' palabras. Los demás tienen unas 90.' : 'Unas 90 palabras se leen cómodas en el celular.'; };
    cuenta(); f.oninput = cuenta; f.onsubmit = function (e) { e.preventDefault(); };
    el.querySelector('[data-ntv]').onclick = function () { var r = f.elements.r.value.trim(); if (r) this.href = 'https://www.biblegateway.com/passage/?search=' + encodeURIComponent(r) + '&version=NTV'; };
    el.querySelector('[data-v]').onclick = function () { if (!ver && JSON.stringify(leer()) !== ini && !this.dataset.ok) { this.dataset.ok = 1; this.textContent = '‹ Salir sin guardar (tocá de nuevo)'; return; } lista(); arriba(); };
    el.querySelector('[data-p]').onclick = function () { var p = el.querySelector('[data-prev]'); p.innerHTML = '<div class="nt-h" style="margin-top:44px"><span class="kick">Así se va a ver</span></div><article class="dv">' + V.cuerpo(leer()) + '</article>'; p.scrollIntoView({ behavior: 'smooth' }); };
    f.querySelectorAll('[data-op]').forEach(function (b) { b.onclick = async function () { var x = leer(); m.textContent = ''; if (!x.t) { m.textContent = 'Falta el título.'; f.elements.t.focus(); return; } b.disabled = true; try { x.p = await cita(x.r); if (x.r && !x.p && b.dataset.op !== 'guardar') throw new Error('No reconozco la cita. Escribila así: Juan 15:5'); x.op = b.dataset.op; await api(x); toast(x.op === 'publicar' ? 'Publicado 🙌🏽' : x.op === 'revisar' ? 'Enviado a la dirección' : 'Borrador guardado'); await cargar(); arriba(); } catch (e) { m.textContent = e.message; b.disabled = false; } }; });
    var bx = el.querySelector('[data-x]'); if (bx) bx.onclick = async function () { if (!bx.dataset.ok) { bx.dataset.ok = 1; bx.textContent = '¿Seguro? Tocá de nuevo para borrarlo'; return; } try { await api({ op: 'borrar', id: d.id }); toast('Borrado'); await cargar(); arriba(); } catch (e) { m.textContent = e.message; } };
  }
  cargar();
})();
