/* Capacitación del equipo: cada servicio con sus pasos para ir tildando, quién lo enseña y cómo va cada persona que aprende. */
(function () {
  var A = window.HabitatAuth || window.HabAuth, U = window.HabUI, D = null, TAB = '', EDIT = '';
  var BL = [['antes', 'Antes de la clase'], ['config', 'Configurar y probar el sonido'], ['durante', 'Durante la clase'], ['despues', 'Al terminar']], VER = { direccion: 'Solo la dirección', guias: 'También quienes enseñan', equipo: 'Todo el equipo' };
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(t) { var e = $('#ttToast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 4000); }
  function lin(t) { return String(t || '').split('\n').filter(Boolean); }
  // lo que tildás vale por el día y queda en tu teléfono: el sábado siguiente arranca de cero
  var KEY = 'habitat:cap:' + new Date().toLocaleDateString('sv'), T = {}; try { T = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  function guardaT() { try { localStorage.setItem(KEY, JSON.stringify(T)); } catch (e) {} }
  async function api(m, b) {
    await A.api('GET', '/members/v1/members/my').catch(function () {}); var tk = ''; try { tk = JSON.parse(localStorage.getItem('habitat:mtok')).a; } catch (e) {}
    var r = await fetch('/api/capacitacion', { method: m, headers: { 'content-type': 'application/json', 'x-habitat-auth': tk }, body: b ? JSON.stringify(b) : undefined }), j = {}; try { j = await r.json(); } catch (e) {}
    if (j.modulos) D = j; if (!r.ok) { var e = new Error(j.error || 'No se guardó. Probá de nuevo.'); e.status = r.status; throw e; } return j;
  }
  async function manda(b, bt, ok) { if (bt) bt.disabled = true; try { await api('POST', b); EDIT = ''; pinta(); toast(ok); } catch (e) { if (e.status === 409) { EDIT = ''; pinta(); } toast(e.message); if (bt) bt.disabled = false; } }
  function editor(m, b) { return '<form class="cp-e" data-f="' + b + '"><p class="tt-tip" style="margin:0">Un paso por renglón.</p><textarea name="t" maxlength="6000" aria-label="Pasos">' + esc(m[b]) + '</textarea><div class="tt-wa"><button class="tt-btn">Guardar</button><button type="button" class="tt-btn s" data-no>Cancelar</button></div></form>'; }
  function bEd(m, b) { return m.edita && EDIT !== b ? '<button type="button" class="tt-btn s cp-btn" data-ed="' + b + '">Editar</button>' : ''; }
  function vModulo(m) {
    var h = '<div class="cp-top"><div><h2>' + esc(m.title) + '</h2><p>' + esc(m.resumen) + '</p></div><div class="cp-g">' + U.av(m.guia) + '<span><small>Te enseña</small><b>' + esc(m.guia) + '</b></span></div></div>';
    BL.forEach(function (b) {
      var L = lin(m[b[0]]), n = L.filter(function (x) { return T[m._id + '|' + x]; }).length; if (!L.length && (!m.edita || b[0] === 'config')) return;
      h += '<section class="tt-card cp-b"><div class="cp-bh"><h3>' + b[1] + '</h3>' + (bEd(m, b[0]) || '<small>' + n + ' de ' + L.length + '</small>') + '</div>' + (EDIT === b[0] ? editor(m, b[0]) : L.map(function (x) { var on = !!T[m._id + '|' + x]; return '<button type="button" class="cp-p' + (on ? ' on' : '') + '" data-p="' + esc(x) + '" aria-pressed="' + on + '"><i>✓</i><span>' + esc(x) + '</span></button>'; }).join('')) + '</section>';
    });
    if (lin(m.fallas).length || m.edita) h += '<section class="tt-card cp-b"><div class="cp-bh"><h3>Si algo falla</h3>' + bEd(m, 'fallas') + '</div>' + (EDIT === 'fallas' ? editor(m, 'fallas') : '<ul class="cp-l">' + lin(m.fallas).map(function (x) { var i = x.indexOf(': '); return '<li>' + (i > 0 ? '<b>' + esc(x.slice(0, i)) + ':</b> ' + esc(x.slice(i + 2)) : esc(x)) + '</li>'; }).join('') + '</ul>') + '</section>';
    if (m.edita && (lin(m.completar).length || EDIT === 'completar')) h += '<section class="tt-card cp-b cp-q"><div class="cp-bh"><h3>Para completar con ' + esc(m.guia) + '</h3>' + bEd(m, 'completar') + '</div>' + (EDIT === 'completar' ? editor(m, 'completar') : '<ul class="cp-l">' + lin(m.completar).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p class="tt-tip" style="margin:6px 0 0">Sumá la respuesta arriba, en el paso que corresponda, y borrala de acá.</p>') + '</section>';
    if (m.aprende.length) h += '<section class="tt-card cp-b"><div class="cp-bh"><h3>Quiénes aprenden</h3></div>' + m.aprende.map(function (a) { return '<div class="cp-a"><b>' + esc(a.n) + '</b>' + (m.edita ? D.estados.map(function (e, i) { return '<button type="button" class="tt-pill' + (a.e === i ? ' on' : '') + '" data-q="' + esc(a.id) + '" data-e="' + i + '" aria-pressed="' + (a.e === i) + '">' + e + '</button>'; }).join('') : '<em class="s' + a.e + '">' + esc(D.estados[a.e]) + '</em>') + '</div>'; }).join('') + '</section>';
    if (m.ultimo) h += '<p class="tt-tip">Último cambio: ' + esc(m.ultimo) + '</p>';
    return h;
  }
  function vPlan() {
    // una fila por persona, con cómo viene en cada parte
    var P = [], ok = 0, tot = 0; D.modulos.forEach(function (m, i) { m.aprende.forEach(function (a) { var p = P.find(function (x) { return x.id === a.id; }); if (!p) P.push(p = { id: a.id, n: a.n, e: [] }); p.e[i] = a.e; tot++; if (a.e === 2) ok++; }); }); P.sort(function (a, b) { return a.n.localeCompare(b.n, 'es'); });
    return (D.yo.dir ? '<div class="tt-card cp-v"><p>Quién la ve</p>' + Object.keys(VER).map(function (k) { return '<button type="button" class="tt-pill' + (D.ver === k ? ' on' : '') + '" data-v="' + k + '" aria-pressed="' + (D.ver === k) + '">' + VER[k] + '</button>'; }).join('') + '</div>' : '') +
      D.plan.map(function (e) { return '<section class="tt-card cp-b"><div class="cp-bh"><h3>' + esc(e.title) + '</h3></div><p style="margin:0 0 8px;color:var(--muted)">' + esc(e.resumen) + '</p><ul class="cp-l">' + lin(e.antes).map(function (x) { var i = x.indexOf(' · '); return '<li>' + (i > 0 && i < 8 ? '<b>' + esc(x.slice(0, i)) + '</b> · ' + esc(x.slice(i + 3)) : esc(x)) + '</li>'; }).join('') + '</ul></section>'; }).join('') +
      (P.length ? '<section class="tt-card cp-b"><div class="cp-bh"><h3>Cómo vienen</h3><small>' + ok + ' de ' + tot + '</small></div>' + P.map(function (p) { return '<div class="cp-a cp-m"><b>' + esc(p.n) + '</b>' + D.modulos.map(function (m, i) { var e = p.e[i]; return '<em class="s' + (e == null ? 'g' : e) + '" aria-label="' + esc(m.title + ': ' + (e == null ? 'la enseña' : D.estados[e])) + '">' + esc(m.title.split(' ')[0]) + (e == null ? ' ★' : e === 2 ? ' ✓' : e === 1 ? ' …' : '') + '</em>'; }).join('') + '</div>'; }).join('') + '<p class="tt-tip" style="margin:8px 0 0">★ la enseña · … lo practicó · ✓ ya puede servir</p></section>' : '');
  }
  function pinta() {
    var TT = [['plan', 'Los encuentros']].concat(D.modulos.map(function (m) { return [m._id, m.title]; })); if (!TT.some(function (t) { return t[0] === TAB; })) TAB = 'plan';
    $('#ttTabs').hidden = false; $('#ttTabs .wrap').innerHTML = TT.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (t[0] === TAB ? 'on' : '') + '">' + esc(t[1]) + '</button>'; }).join('');
    $$('#ttTabs button').forEach(function (b) { b.onclick = function () { TAB = b.dataset.t; EDIT = ''; try { history.replaceState(null, '', '#' + TAB); } catch (e) {} pinta(); var y = $('.tt-top').offsetHeight; if (scrollY > y) scrollTo({ top: y - 92, behavior: 'instant' }); }; });
    var m = D.modulos.find(function (x) { return x._id === TAB; }), y = scrollY; $('#cpV').innerHTML = m ? vModulo(m) : vPlan(); scrollTo({ top: y, behavior: 'instant' });
    $$('[data-v]').forEach(function (b) { b.onclick = function () { if (b.dataset.v !== D.ver) manda({ op: 'ver', ver: b.dataset.v }, b, 'Ahora la ve: ' + VER[b.dataset.v].toLowerCase()); }; });
    if (!m) return;
    $$('[data-p]').forEach(function (b) { b.onclick = function () { var k = m._id + '|' + b.dataset.p; if (T[k]) delete T[k]; else T[k] = 1; guardaT(); pinta(); var e = $$('[data-p]').find(function (z) { return z.dataset.p === b.dataset.p; }); if (e) e.focus({ preventScroll: true }); }; });
    $$('[data-ed]').forEach(function (b) { b.onclick = function () { EDIT = b.dataset.ed; pinta(); $('.cp-e textarea').focus(); }; }); $$('[data-no]').forEach(function (b) { b.onclick = function () { EDIT = ''; pinta(); }; });
    $$('[data-f]').forEach(function (f) { f.onsubmit = function (e) { e.preventDefault(); manda({ op: 'pasos', id: m._id, bloque: f.dataset.f, antes: m[f.dataset.f] || '', texto: f.t.value }, f.querySelector('button'), 'Guardado ✓'); }; });
    $$('[data-q]').forEach(function (b) { b.onclick = function () { manda({ op: 'estado', id: m._id, quien: b.dataset.q, e: +b.dataset.e }, b, 'Guardado ✓'); }; });
  }
  (async function () {
    if (!A.loggedIn()) { try { sessionStorage.setItem('habitat:ret', '/capacitacion.html' + location.hash); } catch (e) {} location.replace('/ingresar.html'); return; }
    try { await api('GET'); } catch (e) { $('#ttWho').textContent = e.message; $('#cpV').innerHTML = ''; return; }
    TAB = location.hash.slice(1); $('#ttWho').textContent = 'Lo que hace falta saber para servir los sábados. Tildá cada paso mientras lo hacés.'; pinta();
  })();
})();
