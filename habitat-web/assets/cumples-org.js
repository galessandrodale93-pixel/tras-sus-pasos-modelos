/* Organización · Cumpleaños: los próximos, quién falta cargar y la lista de todos por mes. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var box = $('#v-cumples'); if (!box) return;
  var M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(t) { var e = $('#ttToast'); if (!e) return; e.textContent = t; e.classList.add('on'); setTimeout(function () { e.classList.remove('on'); }, 2600); }
  var tk = '', D = null, F = 'todos';
  async function api(m, b) { if (!tk) { try { await window.HabitatAuth.api('GET', '/members/v1/members/my'); tk = JSON.parse(localStorage.getItem('habitat:mtok')).a; } catch (e) {} }
    return fetch('/api/cumple' + (m === 'GET' ? '?admin=1' : ''), { method: m, headers: { 'content-type': 'application/json', 'x-habitat-auth': tk }, body: b ? JSON.stringify(b) : undefined }).then(function (r) { return r.json(); }); }
  async function load() { box.innerHTML = '<p class="tt-empty">Cargando cumpleaños…</p>'; try { D = await api('GET'); } catch (e) { D = { error: 'Sin conexión.' }; } draw(); }
  var hoy = new Date(Date.now() - 3 * 3600e3), H = Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate());
  function falta(c) { var y = hoy.getUTCFullYear(), t = Date.UTC(y, c.mes - 1, c.dia); if (t < H) t = Date.UTC(y + 1, c.mes - 1, c.dia); return Math.round((t - H) / 864e5); }
  function cuando(n) { return n === 0 ? '¡Hoy! 🎉' : n === 1 ? 'Mañana' : 'En ' + n + ' días'; }
  function quien(p) { return '<b>' + esc(p.title || p.email) + '</b><small>' + esc((p.roles || []).join(' · ') || p.email) + '</small>'; }
  function draw() {
    if (D.error) { box.innerHTML = '<p class="tt-empty">' + esc(D.error) + '</p>'; return; }
    var L = (D.personas || []).filter(function (p) { return F === 'todos' || (F === 'equipo' ? p.equipo : !p.equipo); });
    var con = L.filter(function (p) { return p.cumple; }), sin = L.filter(function (p) { return !p.cumple; });
    var prox = con.map(function (p) { return { p: p, n: falta(p.cumple) }; }).filter(function (x) { return x.n <= 30; }).sort(function (a, b) { return a.n - b.n; });
    var mes = {}; con.forEach(function (p) { (mes[p.cumple.mes] = mes[p.cumple.mes] || []).push(p); });
    var pill = function (k, t) { return '<button type="button" class="tt-pill' + (F === k ? ' on' : '') + '" data-f="' + k + '">' + t + '</button>'; };
    box.innerHTML =
      '<div class="tt-card po-sec"><div class="tt-bar"><div><h2 class="tt-h">Cumpleaños</h2><p class="tt-tip">Cada persona carga su cumple en «Mi perfil» y en el Campus le aparece un recordatorio hasta que lo hace. Ese día le llega un mail de Habitat: a quienes sirven en el equipo, con gratitud por su servicio y una oración; a los alumnos, con un saludo y una bendición. A la dirección le llega un aviso para que también le escriba.</p></div><div class="tt-pills">' + pill('todos', 'Todos') + pill('equipo', 'Equipo') + pill('alumnos', 'Alumnos') + '</div></div>' +
      '<p class="tt-lbl">' + con.length + ' de ' + L.length + ' cargados</p>' +
      '<div class="tt-prog"><i style="width:' + (L.length ? Math.round(con.length * 100 / L.length) : 0) + '%"></i></div></div>' +
      '<div class="tt-card po-sec"><h2 class="tt-h">Próximos 30 días</h2><div class="po-grid">' +
      (prox.map(function (x) { return '<button type="button" class="po-card" data-e="' + esc(x.p.email) + '">' + quien(x.p) + '<small>' + x.p.cumple.dia + ' de ' + M[x.p.cumple.mes - 1] + ' · ' + cuando(x.n) + '</small></button>'; }).join('') || '<p class="tt-empty">No hay cumpleaños en los próximos 30 días.</p>') + '</div></div>' +
      (sin.length ? '<div class="tt-card po-sec"><h2 class="tt-h">Falta cargar (' + sin.length + ')</h2><p class="tt-tip">Tocá a una persona para cargar su cumple si ya lo sabés.</p><div class="tt-pills">' + sin.map(function (p) { return '<button type="button" class="tt-pill" data-e="' + esc(p.email) + '">+ ' + esc(p.title || p.email) + '</button>'; }).join('') + '</div></div>' : '') +
      '<div class="tt-card po-sec"><h2 class="tt-h">Todos, por mes</h2>' +
      (M.map(function (m, i) { var G = (mes[i + 1] || []).sort(function (a, b) { return a.cumple.dia - b.cumple.dia; }); return G.length ? '<p class="tt-lbl">' + m.charAt(0).toUpperCase() + m.slice(1) + '</p><div class="po-grid">' + G.map(function (p) { return '<button type="button" class="po-card" data-e="' + esc(p.email) + '">' + quien(p) + '<small>' + p.cumple.dia + ' de ' + m + (p.cumple.anio ? ' · ' + p.cumple.anio : '') + (p.cumple.apodo ? ' · «' + esc(p.cumple.apodo) + '»' : '') + '</small></button>'; }).join('') + '</div>' : ''; }).join('') || '<p class="tt-empty">Todavía no hay cumpleaños cargados.</p>') + '</div>';
    $$('[data-f]', box).forEach(function (b) { b.onclick = function () { F = b.dataset.f; draw(); }; });
    $$('[data-e]', box).forEach(function (b) { b.onclick = function () { form((D.personas || []).filter(function (p) { return p.email === b.dataset.e; })[0]); }; });
  }
  function form(p) {
    if (!p) return; var dr = $('#ttDrawer'), b = $('#drBody'); if (!dr || !b) return; var c = p.cumple || {};
    var dias = ''; for (var i = 1; i <= 31; i++) dias += '<option value="' + i + '"' + (c.dia === i ? ' selected' : '') + '>' + i + '</option>';
    var ms = M.map(function (m, i) { return '<option value="' + (i + 1) + '"' + (c.mes === i + 1 ? ' selected' : '') + '>' + m + '</option>'; }).join('');
    b.innerHTML = '<form class="tt-form po-form" id="cuF"><h2 class="tt-h" id="drName">Cumple de ' + esc(p.title || p.email) + '</h2>' +
      '<label>Día<select name="dia" required><option value="">Día</option>' + dias + '</select></label>' +
      '<label>Mes<select name="mes" required><option value="">Mes</option>' + ms + '</select></label>' +
      '<label>Año (opcional)<input name="anio" type="number" min="1920" max="' + hoy.getUTCFullYear() + '" value="' + esc(c.anio || '') + '"></label>' +
      '<label>Cómo le decimos<input name="apodo" placeholder="Ej.: Cris" value="' + esc(c.apodo || '') + '"></label>' +
      '<p class="tt-tip w">El saludo del mail usa este nombre. Si queda vacío, va el primer nombre.</p>' +
      '<div class="pf-nav">' + (p.cumple ? '<button type="button" class="tt-btn s" id="cuDel">Borrar</button>' : '<span></span>') + '<button class="tt-btn" type="submit">Guardar</button></div></form>';
    dr.hidden = false;
    $('#cuF').onsubmit = async function (e) { e.preventDefault(); var f = e.target; var r = await api('POST', { op: 'guardar', email: p.email, title: p.title, dia: +f.dia.value, mes: +f.mes.value, anio: f.anio.value ? +f.anio.value : '', apodo: f.apodo.value }); toast(r.ok ? 'Cumple guardado 🎂' : (r.error || 'No se guardó.')); if (r.ok) { dr.hidden = true; load(); } };
    var del = $('#cuDel'); if (del) { var armed = false; del.onclick = async function () { if (!armed) { armed = true; del.textContent = 'Tocá de nuevo para borrar'; return; } var r = await api('POST', { op: 'borrar', email: p.email }); toast(r.ok ? 'Borrado.' : 'No se pudo borrar.'); dr.hidden = true; load(); }; }
  }
  var started = false;
  function maybe() { if (!box.hidden && !started) { started = true; load(); } }
  new MutationObserver(maybe).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  maybe();
})();
