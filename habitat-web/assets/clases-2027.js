/* Clases 2027 (dirección): los tres revisan la misma propuesta, marcan lo que está bien, piden cambios o cambian el profe, el tema o la fecha. */
(function () {
  var A = window.HabitatAuth || window.HabAuth, U = window.HabUI, D = null, TAB = 'revisar', PR = 'Liderazgo', FALTA = false, ULT = null;
  var HOR = { Liderazgo: 'Sábados de 10 a 12:30', 'Adoración': 'Sábados de 14 a 16:30', Eckballo: 'Jueves 19:30, por Zoom', Encuentros: 'Zarza y Selah van siempre un viernes, con al menos un viernes libre en el medio' }, PROGS = ['Liderazgo', 'Adoración', 'Eckballo', 'Encuentros'];
  var DS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  var MS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], ML = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(t) { var e = $('#ttToast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 4000); }
  function corta(f) { return +f.slice(8, 10) + '/' + +f.slice(5, 7); }
  function nom(id) { var d = D.directores.find(function (x) { return x._id === id; }); return d ? String(d.title).split(' ')[0] : ''; }
  async function api(m, b) {
    await A.api('GET', '/members/v1/members/my').catch(function () {}); var tk = ''; try { tk = JSON.parse(localStorage.getItem('habitat:mtok')).a; } catch (e) {}
    var r = await fetch('/api/clases-2027', { method: m, headers: { 'content-type': 'application/json', 'x-habitat-auth': tk }, body: b ? JSON.stringify(b) : undefined }), j = {}; try { j = await r.json(); } catch (e) {}
    if (j.clases) D = j;
    if (!r.ok) { var e = new Error(j.error || 'No se guardó. Probá de nuevo.'); e.status = r.status; e.fresco = !!j.clases; throw e; } return j;
  }
  async function manda(b, bt, ok) {
    if (bt) bt.disabled = true;
    try { var r = await api('POST', b); pinta(); toast(r.aviso || ok); return true; } catch (e) { if (e.fresco) { cierra(); pinta(); } toast(e.message); return false; } finally { if (bt) bt.disabled = false; }
  }
  // ---- cuentas
  function por(id) { return D.clases.find(function (c) { return c._id === id; }); }
  function votos(c) { return D.votos.filter(function (v) { return v.claseId === c._id; }); }
  function voto(c, d) { return D.votos.find(function (v) { return v.claseId === c._id && v.por === d && v.vale; }); }
  function revisables(p) { return D.clases.filter(function (c) { return c.revisa && (!p || c.programa === p); }); }
  function lista(c) { return !vacio(c) && D.directores.every(function (d) { var v = voto(c, d._id); return v && v.estado === 'ok'; }); }
  function pide(c) { return votos(c).some(function (v) { return v.vale && v.estado === 'cambio'; }); }
  function dia(f) { return DS[new Date(f + 'T12:00:00Z').getUTCDay()]; }
  function vacio(c) { if (c.encuentro) return false; return !c.profe || /a definir/i.test(c.profe); }
  function gente(t) { t = String(t || '').trim(); if (!t || /a definir/i.test(t)) return []; if (/^pastores/i.test(t)) return [t]; return t.split(/\s*,\s*|\s+y\s+/).filter(Boolean); }
  function dias() { return Math.round((Date.parse(D.hasta + 'T12:00:00Z') - Date.parse(new Date(Date.now() - 108e5).toISOString().slice(0, 10) + 'T12:00:00Z')) / 864e5); }
  function sel(L) { return L.map(function (c) { return { id: c._id, sello: c.sello }; }); }
  function fecha(c) { return '<div class="c7-d"><b>' + +c.fecha.slice(8, 10) + '</b><small>' + MS[+c.fecha.slice(5, 7) - 1] + '</small></div>'; }
  function estados(c) {
    return '<span class="c7-v">' + D.directores.map(function (d) { var v = voto(c, d._id); return v ? '<i class="' + (v.estado === 'ok' ? 'g' : 'y') + '">' + (v.estado === 'ok' ? '✓ ' : '✎ ') + esc(nom(d._id)) + '</i>' : ''; }).join('') + (vacio(c) ? '<i class="r">Falta profe</i>' : '') + '</span>';
  }
  function fila(c, prog) {
    if (!c.revisa) return '<div class="c7-r q">' + fecha(c) + '<p>' + (prog ? esc(c.programa) + ' · ' : '') + esc(c.title) + (c.nota ? ' · ' + esc(c.nota) : '') + '</p><span></span></div>';
    var v = voto(c, D.me), k = v ? (v.estado === 'ok' ? 'on' : 'ch') : '';
    return '<div class="c7-r">' + fecha(c) + '<button type="button" class="c7-b" data-ab="' + esc(c._id) + '"><b>' + esc(c.title) + '</b><span>' + (c.encuentro ? dia(c.fecha) + (c.profe ? ' · ' + esc(c.profe) : '') : esc(c.profe || 'Sin profe')) + (c.yaDio === 'si' ? ' <small>· ya dio el tema</small>' : '') + '</span>' + (prog || c.nota ? '<small>' + esc([prog ? c.programa : '', c.nota].filter(Boolean).join(' · ')) + '</small>' : '') + estados(c) + '</button>' +
      '<button type="button" class="c7-ok ' + k + '" data-ok="' + esc(c._id) + '" aria-pressed="' + (k === 'on') + '" aria-label="' + (k === 'on' ? 'Quitar mi «está bien» de ' : 'Está bien: ') + esc(c.title) + '">' + (k === 'ch' ? '✎' : '✓') + '</button></div>';
  }
  function escucha(R) {
    $$('[data-ab]', R).forEach(function (b) { b.onclick = function () { abre(b.dataset.ab, b); }; });
    $$('[data-ok]', R).forEach(function (b) { b.onclick = function () { var c = por(b.dataset.ok), v = voto(c, D.me); if (v && v.estado === 'cambio') { abre(c._id, b); return; } manda({ op: 'ok', si: !v, clases: sel([c]) }, b, v ? 'Quedó sin marcar.' : '¡Está bien! ✓'); }; });
  }
  // ---- revisar
  function avance() {
    var R = revisables(), n = R.filter(lista).length, d = dias(), pc = R.length ? Math.round(n / R.length * 100) : 0;
    return '<div class="tt-card c7-pr"><div class="tt-ring" style="--p:' + pc + '"><span>' + pc + '%</span></div><div><h2>' + (n === R.length ? '¡Las confirmaron todas!' : n + ' de ' + R.length + ' confirmadas') + '</h2><p>' + (n === R.length ? 'Ya se le puede mandar la propuesta a cada profe.' : 'Cada fecha se confirma cuando los ' + D.directores.length + ' marcan que está bien. Las clases, además, necesitan profe. ' + (d > 1 ? 'Quedan ' + d + ' días, hasta el ' + corta(D.hasta) + '.' : d === 1 ? 'Queda 1 día.' : d === 0 ? 'Hoy es el último día.' : 'El plazo era el ' + corta(D.hasta) + '.')) + '</p></div><div class="c7-ds">' +
      D.directores.map(function (x) { var k = R.filter(function (c) { return voto(c, x._id); }).length; return '<div>' + U.av(x.title) + '<span><b>' + esc(nom(x._id)) + '</b><small>miró ' + k + ' de ' + R.length + '</small></span></div>'; }).join('') + '</div></div>';
  }
  function vRevisar() {
    var L = D.clases.filter(function (c) { return c.programa === PR; }), G = [];
    L.forEach(function (c) { var g = G.find(function (x) { return x.n === (c.modulo || ''); }); if (!g) G.push(g = { n: c.modulo || '', L: [] }); g.L.push(c); });
    var h = G.map(function (g, i) {
      var F = g.L.filter(function (c) { return c.revisa && !voto(c, D.me); }), V = FALTA ? F : g.L; if (!V.length) return '';
      return '<section class="tt-card c7-m"><div class="c7-mh"><div><h3>' + esc(g.n || PR) + '</h3><small>' + corta(g.L[0].fecha) + (g.L.length > 1 ? ' al ' + corta(g.L[g.L.length - 1].fecha) : '') + '</small></div>' + (F.length > 1 ? '<button type="button" class="tt-btn s" data-todo="' + i + '">Están bien las ' + F.length + '</button>' : '') + '</div>' + V.map(function (c) { return fila(c); }).join('') + '</section>';
    }).join('');
    $('#c7V').innerHTML = avance() + '<div class="c7-f">' + PROGS.map(function (p) { var n = revisables(p).filter(function (c) { return !voto(c, D.me); }).length; return '<button type="button" class="tt-pill' + (p === PR ? ' on' : '') + '" data-p="' + p + '" aria-pressed="' + (p === PR) + '">' + p + (n ? ' · ' + n : ' ✓') + '</button>'; }).join('') + '<button type="button" class="tt-pill' + (FALTA ? ' on' : '') + '" id="c7F" aria-pressed="' + FALTA + '">Lo que me falta mirar</button></div><p class="tt-tip" style="margin:0 0 14px">' + HOR[PR] + '. Tocá ✓ si está bien, o tocá ' + (PR === 'Encuentros' ? 'la fecha' : 'la clase') + ' para comentar o cambiarla.</p>' + (h || '<p class="tt-empty">Ya miraste todo ' + esc(PR) + ' 🙌🏽</p>');
    $$('[data-p]').forEach(function (b) { b.onclick = function () { PR = b.dataset.p; vRevisar(); }; }); $('#c7F').onclick = function () { FALTA = !FALTA; vRevisar(); };
    $$('[data-todo]').forEach(function (b) { b.onclick = function () { var F = G[b.dataset.todo].L.filter(function (c) { return c.revisa && !voto(c, D.me); }); manda({ op: 'ok', clases: sel(F) }, b, F.length + (PR === 'Encuentros' ? ' fechas marcadas ✓' : ' clases marcadas ✓')); }; });
    escucha($('#c7V'));
  }
  // ---- para resolver
  function dobles() {
    var o = []; D.clases.forEach(function (c) { if (c.programa !== 'Liderazgo' || c.tipo !== 'Clase') return; var b = D.clases.find(function (x) { return x.programa === 'Adoración' && x.fecha === c.fecha && x.tipo === 'Clase'; }); if (b) gente(c.profe).forEach(function (n) { if (gente(b.profe).indexOf(n) >= 0) o.push([n, c, b]); }); }); return o;
  }
  function vResolver() {
    var P = revisables().filter(pide), V = revisables().filter(vacio), X = dobles();
    var caja = function (t, tip, L) { return '<h2 class="c7-h">' + t + '</h2>' + (tip ? '<p class="tt-tip" style="margin:0 0 10px">' + tip + '</p>' : '') + '<div class="tt-card c7-m" style="padding-top:6px">' + L + '</div>'; };
    $('#c7V').innerHTML = (P.length ? caja('Cambios pedidos', '', P.map(function (c) { return fila(c, true) + votos(c).filter(function (v) { return v.vale && v.estado === 'cambio'; }).map(function (v) { return '<p class="c7-q" style="margin:0 0 10px;border:0;padding:0 0 0 62px"><small>' + esc(nom(v.por)) + '</small>' + esc(v.comentario) + '</p>'; }).join(''); }).join('')) : '') +
      (X.length ? caja('A la mañana y a la tarde', 'El mismo profe quedó en las dos carreras el mismo sábado.', X.map(function (x) { return fila(x[1], true) + fila(x[2], true); }).join('')) : '') +
      (V.length ? caja('Falta definir quién la da', '', V.map(function (c) { return fila(c, true); }).join('')) : '') || '<p class="tt-empty">No hay nada pendiente de resolver 🙌🏽</p>';
    escucha($('#c7V'));
  }
  // ---- profes
  function vProfes() {
    var M = {}; D.clases.forEach(function (c) { if (c.tipo === 'Clase') gente(c.profe).forEach(function (n) { (M[n] = M[n] || []).push(c); }); });
    var N = Object.keys(M).sort(function (a, b) { return M[b].length - M[a].length || a.localeCompare(b, 'es'); });
    $('#c7V').innerHTML = '<p class="tt-tip" style="margin:0 0 14px">' + N.length + ' personas dan clase. Cuando confirmen todo, esto es lo que recibe cada una.</p><div class="c7-pf">' + N.map(function (n) { var ok = M[n].filter(lista).length; return '<section class="tt-card c7-p"><h3>' + U.av(n) + '<span>' + esc(n) + '</span><span>' + M[n].length + (M[n].length === 1 ? ' clase' : ' clases') + (ok === M[n].length ? ' ✓' : '') + '</span></h3><ul>' + M[n].map(function (c) { var o = gente(c.profe).filter(function (x) { return x !== n; }); return '<li><b>' + corta(c.fecha) + '</b><span>' + esc(c.title) + '<small>' + esc(c.programa + (o.length ? ' · con ' + o.join(' y ') : '')) + '</small></span></li>'; }).join('') + '</ul></section>'; }).join('') + '</div>';
  }
  function vCalendario() {
    var G = {}; D.clases.forEach(function (c) { var k = c.fecha.slice(0, 7); (G[k] = G[k] || []).push(c); });
    $('#c7V').innerHTML = Object.keys(G).sort().map(function (k) { return '<h2 class="c7-h">' + ML[+k.slice(5) - 1] + '</h2><div class="tt-card c7-m" style="padding-top:6px">' + G[k].sort(function (a, b) { return a.fecha.localeCompare(b.fecha) || PROGS.indexOf(a.programa) - PROGS.indexOf(b.programa); }).map(function (c) { return fila(c, true); }).join('') + '</div>'; }).join('');
    escucha($('#c7V'));
  }
  // ---- el equipo de los sábados
  var PU = [['limpieza', 'Limpieza y sillas'], ['audio', 'Audio y diapositivas'], ['presencial', 'Asistencia presencial'], ['zoom', 'Zoom y asistencia online']], HT = { Liderazgo: '10 a 12:30', 'Adoración': '14 a 16:30' }, QUIEN = '';
  function pila(n) { return String(n || '').trim().split(' ')[0]; }
  function equipo() { var M = {}; (D.turnos || []).forEach(function (t) { PU.forEach(function (p) { if (t[p[0]]) (M[t[p[0]]] = M[t[p[0]]] || []).push({ t: t, p: p }); }); }); return M; }
  // lo que conviene mirar de un turno: gente que ese día da clase o que quedó mañana y tarde
  function choques(t) {
    var N = PU.map(function (p) { return t[p[0]]; }), o = [];
    PU.forEach(function (p) { if (!t[p[0]]) o.push('Falta alguien en ' + p[1].toLowerCase()); });
    N.filter(Boolean).forEach(function (n) {
      if (D.clases.some(function (c) { return c.fecha === t.fecha && (c.tipo === 'Clase' || c.tipo === 'Intro') && gente(c.profe).some(function (g) { return pila(g) === pila(n); }); })) o.push(n + ' da clase ese día');
      if (D.turnos.some(function (x) { return x.fecha === t.fecha && x._id !== t._id && PU.some(function (p) { return x[p[0]] === n; }); })) o.push(n + ' está a la mañana y a la tarde');
    }); return o;
  }
  function vEquipo() {
    var M = equipo(), N = Object.keys(M).sort(function (a, b) { return a.localeCompare(b, 'es'); }), G = {};
    if (!N.length) { $('#c7V').innerHTML = '<p class="tt-empty">Todavía no hay turnos cargados.</p>'; return; }
    if (!M[QUIEN]) QUIEN = '';
    D.turnos.forEach(function (t) { (G[t.fecha] = G[t.fecha] || []).push(t); });
    var h = '<p class="tt-tip" style="margin:0 0 12px">' + N.length + ' personas. Elegí un nombre para ver sus sábados, o tocá un turno para cambiarlo.</p><div class="c7-f"><button type="button" class="tt-pill' + (QUIEN ? '' : ' on') + '" data-q="" aria-pressed="' + !QUIEN + '">Todos</button>' + N.map(function (n) { return '<button type="button" class="tt-pill' + (QUIEN === n ? ' on' : '') + '" data-q="' + esc(n) + '" aria-pressed="' + (QUIEN === n) + '">' + esc(n) + ' · ' + M[n].length + '</button>'; }).join('') + '</div>', mes = '';
    if (QUIEN) h += '<div class="tt-card c7-e"><p style="margin:0">' + PU.map(function (p) { var k = M[QUIEN].filter(function (x) { return x.p === p; }).length; return k ? '<b>' + k + '</b> ' + p[1].toLowerCase() : ''; }).filter(Boolean).join(' · ') + '</p></div>';
    Object.keys(G).sort().forEach(function (f) {
      var L = G[f].sort(function (a, b) { return PROGS.indexOf(a.programa) - PROGS.indexOf(b.programa); }), S = {}; L.forEach(function (t) { PU.forEach(function (p) { S[t[p[0]]] = 1; }); }); if (QUIEN && !S[QUIEN]) return;
      if (f.slice(0, 7) !== mes) { mes = f.slice(0, 7); h += '<h2 class="c7-h">' + ML[+mes.slice(5) - 1] + '</h2>'; }
      if (QUIEN) L = L.filter(function (t) { return PU.some(function (p) { return t[p[0]] === QUIEN; }); });
      h += '<section class="tt-card c7-e"><div class="c7-eh">' + fecha({ fecha: f }) + '<p>' + (QUIEN ? esc(PU.filter(function (p) { return L[0][p[0]] === QUIEN; }).map(function (p) { return p[1]; }).join('')) : 'Descansan: ' + esc(N.filter(function (n) { return !S[n]; }).join(', '))) + '</p></div><div class="c7-ts">' + L.map(function (t) {
        return '<button type="button" class="c7-t" data-tu="' + esc(t._id) + '"><b>' + esc(t.programa) + ' · ' + HT[t.programa] + '</b>' + PU.map(function (p) { return '<span><small>' + p[1] + '</small>' + esc(t[p[0]] || 'Falta') + '</span>'; }).join('') + choques(t).map(function (c) { return '<em>' + esc(c) + '</em>'; }).join('') + '</button>'; }).join('') + '</div></section>';
    });
    $('#c7V').innerHTML = h;
    $$('[data-q]').forEach(function (b) { b.onclick = function () { QUIEN = b.dataset.q; vEquipo(); }; }); $$('[data-tu]').forEach(function (b) { b.onclick = function () { abreTurno(b.dataset.tu); }; });
  }
  function abreTurno(id) {
    var t = D.turnos.find(function (x) { return x._id === id; }), N = Object.keys(equipo()).sort(function (a, b) { return a.localeCompare(b, 'es'); }); ULT = null;
    $('#drBody').innerHTML = '<div><p class="tt-lbl">Sábado ' + corta(t.fecha) + ' · ' + HT[t.programa] + '</p><h2 id="drName">' + esc(t.programa) + '</h2>' + (t.ultimo ? '<p class="tt-tip" style="margin:8px 0 0">Último cambio: ' + esc(t.ultimo) + '</p>' : '') + '</div><form class="tt-card c7-bx c7-fm" id="c7T">' + PU.map(function (p) { return '<label>' + p[1] + '<select name="' + p[0] + '" data-nopill><option value="">Sin definir</option>' + N.map(function (n) { return '<option' + (n === t[p[0]] ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></label>'; }).join('') + '<p class="tt-tip" id="c7W" aria-live="polite"></p><button class="tt-btn">Guardar</button></form>';
    $('#ttDrawer').hidden = false; document.body.style.overflow = 'hidden'; $('.tt-dr').scrollTop = 0; $('.tt-x').focus();
    var F = $('#c7T'), lee = function () { var o = { _id: t._id, fecha: t.fecha }; PU.forEach(function (p) { o[p[0]] = F[p[0]].value; }); return o; };
    F.oninput = function () { $('#c7W').textContent = choques(lee()).join('. '); }; F.oninput();
    F.onsubmit = function (e) { e.preventDefault(); var o = lee(); o.op = 'turno'; o.id = t._id; o.sello = t.sello; manda(o, $('button', F), 'Turno guardado ✓').then(function (r) { if (r) cierra(); }); };
  }
  // ---- una clase
  function cierra() { $('#ttDrawer').hidden = true; document.body.style.overflow = ''; if (ULT) { var e = document.querySelector('[data-ab="' + ULT + '"]'); if (e) e.focus({ preventScroll: true }); ULT = null; } }
  function abre(id) {
    var c = por(id), V = votos(c), mio = voto(c, D.me), NP = {}; D.clases.forEach(function (x) { gente(x.profe).forEach(function (n) { NP[n] = 1; }); });
    var otras = D.clases.filter(function (x) { return x.programa === c.programa && x.mueve && x._id !== c._id; }); ULT = id;
    $('#drBody').innerHTML = '<div><p class="tt-lbl">' + esc(c.programa + ' · ' + corta(c.fecha) + (c.modulo ? ' · ' + c.modulo : '')) + '</p><h2 id="drName">' + esc(c.title) + '</h2><p style="margin:6px 0 0">' + esc(c.encuentro ? dia(c.fecha) + (c.profe ? ' · ' + c.profe : '') : c.profe || 'Sin profe') + '</p>' + (c.nota ? '<p class="tt-tip" style="margin:4px 0 0">' + esc(c.nota) + '</p>' : '') + estados(c) + (c.ultimo ? '<p class="tt-tip" style="margin:8px 0 0">Último cambio: ' + esc(c.ultimo) + '</p>' : '') + '</div>' +
      '<button type="button" class="tt-btn' + (mio && mio.estado === 'ok' ? ' s' : '') + '" id="c7Ok">' + (mio && mio.estado === 'ok' ? 'Quitar mi «está bien»' : 'Está bien ✓') + '</button>' +
      '<form class="tt-card c7-bx c7-fm" id="c7C"><h3>Comentar</h3><label>¿Qué cambiarías?<textarea name="t" maxlength="600">' + esc(mio && mio.estado === 'cambio' ? mio.comentario : '') + '</textarea></label><button class="tt-btn s">Pedir el cambio</button>' + V.filter(function (v) { return v.comentario; }).map(function (v) { return '<p class="c7-q"><small>' + esc(nom(v.por)) + (v.vale ? '' : ' · antes del último cambio') + '</small>' + esc(v.comentario) + '</p>'; }).join('') + '</form>' +
      '<form class="tt-card c7-bx c7-fm" id="c7E"><h3>Cambiarla ahora</h3><label>' + (c.encuentro ? 'Quién está a cargo (si ya saben)' : 'Profe') + '<input name="profe" list="c7N" maxlength="120" autocomplete="off" value="' + esc(c.profe) + '"></label><datalist id="c7N">' + Object.keys(NP).sort().map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist><label>' + (c.encuentro ? 'Nombre' : 'Tema') + '<input name="title" maxlength="160" value="' + esc(c.title) + '"></label><p class="tt-tip">Los demás van a tener que mirarla de nuevo.</p><button class="tt-btn s">Guardar</button></form>' +
      (c.mueve ? '<form class="tt-card c7-bx c7-fm" id="c7P"><h3>Cambiar la fecha</h3><label>Intercambiar con<select name="con" data-nopill><option value="">Elegí la otra fecha</option>' + otras.map(function (x) { return '<option value="' + esc(x._id) + '">' + corta(x.fecha) + ' · ' + esc(x.title) + '</option>'; }).join('') + '</select></label><button class="tt-btn s">Intercambiar</button></form>' : '') +
      (c.encuentro ? '<form class="tt-card c7-bx c7-fm" id="c7F2"><h3>Cambiar la fecha</h3><label>Nueva fecha<input type="date" name="fecha" min="2027-01-01" max="2027-12-31" value="' + esc(c.fecha) + '"></label><p class="tt-tip" id="c7Q" aria-live="polite"></p><button class="tt-btn s">Cambiar la fecha</button></form>' : '');
    $('#ttDrawer').hidden = false; document.body.style.overflow = 'hidden'; $('.tt-dr').scrollTop = 0; $('.tt-x').focus();
    var va = function (b, bt, ok) { b.id = c._id; b.sello = c.sello; manda(b, bt, ok).then(function (r) { if (r) cierra(); }); };
    $('#c7Ok').onclick = function () { var q = !!(mio && mio.estado === 'ok'); manda({ op: 'ok', si: !q, clases: sel([c]) }, this, q ? 'Quedó sin marcar.' : '¡Está bien! ✓').then(function (r) { if (r) cierra(); }); };
    $('#c7C').onsubmit = function (e) { e.preventDefault(); va({ op: 'cambio', comentario: this.t.value.trim() }, $('button', this), 'Cambio pedido. Lo ven los demás.'); };
    $('#c7E').onsubmit = function (e) { e.preventDefault(); va({ op: 'editar', title: this.title.value.trim(), profe: this.profe.value.trim() }, $('button', this), 'Guardado ✓'); };
    var P = $('#c7P'); if (P) P.onsubmit = function (e) { e.preventDefault(); if (!this.con.value) { toast('Elegí con qué fecha la intercambiás.'); return; } va({ op: 'permutar', con: this.con.value }, $('button', this), 'Fechas intercambiadas ✓'); };
    var F2 = $('#c7F2'); if (F2) {
      // qué más hay esa semana, antes de guardar
      var ve = function () { var f = F2.fecha.value; if (!f) { $('#c7Q').textContent = ''; return; } var L = D.clases.filter(function (x) { return x._id !== c._id && x.tipo !== 'Receso' && x.tipo !== 'Libre' && Math.abs(Date.parse(x.fecha) - Date.parse(f)) <= 2 * 864e5; }); $('#c7Q').textContent = dia(f) + ' ' + corta(f) + '. ' + (L.length ? 'Cerca hay: ' + L.map(function (x) { return x.title + ' (' + (x.encuentro ? '' : x.programa + ', ') + corta(x.fecha) + ')'; }).join('; ') + '.' : 'No hay nada más esos días.'); };
      F2.fecha.oninput = ve; ve();
      F2.onsubmit = function (e) { e.preventDefault(); va({ op: 'fecha', fecha: this.fecha.value }, $('button', this), 'Fecha cambiada ✓'); };
    }
  }
  function pinta() {
    var n = revisables().filter(function (c) { return pide(c) || vacio(c); }).length + dobles().length;
    $$('#ttTabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === TAB); if (b.dataset.t === 'resolver') b.textContent = 'Para resolver' + (n ? ' · ' + n : ''); });
    var y = scrollY; ({ revisar: vRevisar, resolver: vResolver, profes: vProfes, calendario: vCalendario, equipo: vEquipo })[TAB](); scrollTo({ top: y, behavior: 'instant' });
  }
  $$('#ttTabs button').forEach(function (b) { b.onclick = function () { TAB = b.dataset.t; try { history.replaceState(null, '', '#' + TAB); } catch (e) {} pinta(); var t = $('.tt-top').offsetHeight; if (scrollY > t) scrollTo({ top: t - 92, behavior: 'instant' }); }; });
  $$('#ttDrawer [data-x]').forEach(function (b) { b.onclick = cierra; }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#ttDrawer').hidden) cierra(); });
  (async function () {
    if (!A.loggedIn()) { try { sessionStorage.setItem('habitat:ret', '/clases-2027.html' + location.hash); } catch (e) {} location.replace('/ingresar.html'); return; }
    try { await api('GET'); } catch (e) { $('#ttHola').textContent = e.status === 403 ? 'Esta propuesta es de la dirección' : 'No se pudo cargar'; $('#ttWho').textContent = e.status === 403 ? 'La ven solo los directores de Habitat.' : 'Revisá tu conexión y recargá la página.'; $('#ttTabs').hidden = true; $('#c7V').innerHTML = ''; return; }
    var h = location.hash.slice(1); if ($('#ttTabs [data-t="' + h + '"]')) TAB = h;
    var f = revisables().filter(function (c) { return !voto(c, D.me); }).length; $('#ttHola').textContent = 'Hola, ' + nom(D.me); $('#ttWho').textContent = f ? 'Te falta mirar ' + f + (f === 1 ? ' fecha' : ' fechas') : 'Ya miraste todo';
    pinta();
    // al volver a la pestaña trae lo que cambiaron los demás
    document.addEventListener('visibilitychange', function () { if (!document.hidden && $('#ttDrawer').hidden) api('GET').then(pinta).catch(function () {}); });
  })();
})();
