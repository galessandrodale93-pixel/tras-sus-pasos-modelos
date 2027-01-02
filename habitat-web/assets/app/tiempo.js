/* Intimidad · registro de tiempos con Dios: cronómetro, carga a mano, historial y estadísticas.
   Es privado: se guarda en localStorage «habitat:tiempos» y cuenta.js lo lleva a la cuenta de la persona. El cronómetro guarda la hora de inicio,
   así sigue contando aunque se cierre la app. */
(function () {
  var K = 'habitat:tiempos', KC = 'habitat:corre', KM = 'habitat:meta', KU = 'habitat:ultimo', KX = 'habitat:propias';
  var ACT = [['orar', 'Orar', '🙏'], ['adorar', 'Adorar', '🎶'], ['leer', 'Leer', '📖'], ['escribir', 'Escribir', '✍️']];
  var CON = [['solo', 'Solo', 'A solas con Dios'], ['familia', 'En familia', 'En casa, juntos'], ['iglesia', 'Con la iglesia', 'Con hermanos y amigos']];
  var DL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], DC = ['do', 'lu', 'ma', 'mi', 'ju', 'vi', 'sá'];
  var ML = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  /* En inglés y portugués, los textos fijos los cambia i18n-web.js; las fechas salen de F. Lo que escribió la persona (sus actividades, sus notas) va con data-notr y nunca se traduce.
     T_: un texto que se arma en el momento · mia: ¿la actividad la agregó la persona? · nomV: el nombre, para mostrar · nomT: el nombre, para un rótulo */
  var LG = window.HAB_LANG || 'es', F = window.HAB_FECHA, T_ = function (t) { return window.HAB_T ? window.HAB_T(t) : t; };
  if (LG === 'en') DC = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']; if (LG === 'pt') DC = ['do', 'se', 'te', 'qu', 'qu', 'se', 'sá'];
  var mia = function (a) { return !ACT.some(function (b) { return b[0] === a[0]; }); }, nomV = function (a) { return mia(a) ? '<bdi data-notr>' + esc(a[1]) + '</bdi>' : a[1]; }, nomT = function (a) { return mia(a) ? a[1] : T_(a[1]); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var get = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  var set = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  var lista = function (k) { var v = get(k, []); return Array.isArray(v) ? v.filter(function (x) { return x && typeof x === 'object'; }) : []; };
  var LLENO = 'No hay más lugar para guardar en este aparato';
  var n2 = function (n) { return ('0' + n).slice(-2); };
  var dia = function (d) { d = new Date(d); return d.getFullYear() + '-' + n2(d.getMonth() + 1) + '-' + n2(d.getDate()); };
  var deDia = function (k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); };
  // las actividades que agrega cada uno: [{ id: 'p…', n: nombre, b: 1 si la quitó }]. Las quitadas siguen dando nombre a los tiempos viejos.
  var acts = function (todas) { return ACT.concat(lista(KX).filter(function (x) { return todas || !x.b; }).map(function (x) { return [x.id, x.n, '✨']; })); };
  var nom = function (L, id) { var x = L.filter(function (a) { return a[0] === id; })[0]; return x || [id, id, '•']; };
  function reloj(s) { s = Math.max(0, Math.floor(s)); var h = Math.floor(s / 3600); return (h ? h + ':' : '') + (h ? n2(Math.floor(s % 3600 / 60)) : Math.floor(s / 60)) + ':' + n2(s % 60); }
  function dura(s) { var m = Math.round(s / 60); if (s > 0 && m < 1) return LG === 'en' ? 'less than 1 min' : 'menos de 1 min'; var h = Math.floor(m / 60); return h ? h + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min'; }
  var todos = function () { return lista(K).filter(function (x) { return isFinite(x.i) && isFinite(x.s); }); };
  var T = window.HabitatTiempo = {
    // ventana abierta: Tab da la vuelta adentro, Escape la cierra y el foco vuelve adonde estaba
    encierra: function (m) {
      var de = document.activeElement, q = m.remove, t = function (e) {
        if (!m.isConnected) { document.removeEventListener('keydown', t); return; } if (e.key === 'Escape') { m.remove(); return; } if (e.key !== 'Tab') return;
        var L = [].filter.call(m.querySelectorAll('a[href],button,input,select,textarea'), function (x) { return !x.disabled && x.offsetHeight; }), a = document.activeElement, i = L.indexOf(a); if (!L.length) return;
        if (i < 0 || (e.shiftKey && i === 0) || (!e.shiftKey && i === L.length - 1)) { e.preventDefault(); (e.shiftKey ? L[L.length - 1] : L[0]).focus(); }
      };
      document.addEventListener('keydown', t); m.remove = function () { q.call(m); document.removeEventListener('keydown', t); if (de && de.isConnected && de.focus) de.focus({ preventScroll: true }); };
    },
    acts: acts, CON: CON, dura: dura,
    corre: function () { var c = get(KC, null); return c && c.desde && isFinite(c.ac) ? c : null; },
    hoy: function () { var k = dia(new Date()); return todos().filter(function (x) { return dia(x.i) === k; }).reduce(function (a, x) { return a + x.s; }, 0); },
    meta: function () { return get(KM, 20); }
  };
  function seg(c) { return c.ac + (c.pausa ? 0 : (Date.now() - c.desde) / 1000); }
  T.seg = seg;
  // en lugar de: el que se está editando; va todo en una sola escritura, así si no entra queda como estaba
  function guardar(x, enLugar) { var L = todos().filter(function (z) { return z.id !== enLugar; }); L.push(x); L.sort(function (a, b) { return b.i - a.i; }); setTimeout(function () { document.dispatchEvent(new CustomEvent('habitat:hecho')); }, 0); return set(K, L); }

  var sel = get(KU, { a: 'orar', c: 'solo' }), per = 'semana', off = 0, tic = null, raiz = null, aviso = null, despierta = null, pidiendo = false, tope = 40;
  function toast(t) { if (window.HabitatApp) window.HabitatApp.toast(t); }
  async function pantalla(on) { try { if (on && (pidiendo || (despierta && !despierta.released))) return; if (on && navigator.wakeLock) { pidiendo = true; try { despierta = await navigator.wakeLock.request('screen'); } finally { pidiendo = false; } } else if (despierta) { await despierta.release(); despierta = null; } } catch (e) {} }

  function chips(L, campo) { return '<div class="tm-ch" role="radiogroup" aria-label="' + (campo === 'a' ? 'Qué vas a hacer' : 'Con quién') + '">' + L.map(function (x) { return '<button type="button" role="radio" aria-checked="' + (sel[campo] === x[0]) + '" data-' + campo + '="' + x[0] + '">' + (campo === 'a' ? '<i aria-hidden="true">' + x[2] + '</i>' + nomV(x) : x[1]) + '</button>'; }).join('') + (campo === 'a' ? '<button type="button" class="mas" data-propias>' + (L.length > ACT.length ? 'Editar las mías' : '+ Otra') + '</button>' : '') + '</div>'; }

  function vistaTiempo() {
    if (!acts().some(function (a) { return a[0] === sel.a; })) sel.a = 'orar';
    var c = T.corre(), h = T.hoy() + (c ? seg(c) : 0), meta = T.meta() * 60, pct = Math.min(1, h / meta), R = 104, C = 2 * Math.PI * R;
    var hist = todos(), grupos = [], g = null, mas = 0; // por días enteros
    hist.forEach(function (x, i) { var k = dia(x.i); if (i >= tope && g.k !== k) mas = mas || i; if (mas) return; if (!g || g.k !== k) grupos.push(g = { k: k, L: [] }); g.L.push(x); });
    var hoyK = dia(new Date()), ayK = dia(Date.now() - 864e5);
    raiz.innerHTML =
      '<section class="tm-top"><div class="tm-ring"><svg viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="' + R + '"/><circle class="p" cx="120" cy="120" r="' + R + '" stroke-dasharray="' + C + '" stroke-dashoffset="' + C * (1 - pct) + '"/></svg>' +
      '<div><small id="tmQ">' + (c ? (c.pausa ? 'En pausa' : nomV(nom(acts(1), c.a))) : 'Hoy con Él') + '</small><b id="tmR">' + (c ? reloj(seg(c)) : dura(h)) + '</b><button type="button" class="tm-meta" data-meta>Meta: ' + T.meta() + ' min por día</button></div></div>' +
      (c ? '<p class="tm-con">' + nom(CON, c.c)[1] + ' · desde las ' + n2(new Date(c.i).getHours()) + ':' + n2(new Date(c.i).getMinutes()) + '</p><div class="tm-bt"><button type="button" class="ap-b s" data-pausa>' + (c.pausa ? 'Seguir' : 'Pausar') + '</button><button type="button" class="ap-b" data-fin>Terminar y guardar</button></div><button type="button" class="ap-t" data-descartar>Descartar</button>'
        : '<span class="kick">¿Qué vas a hacer?</span>' + chips(acts(), 'a') + '<span class="kick">¿Con quién?</span>' + chips(CON, 'c') + '<button type="button" class="ap-b big" data-empezar>Empezar</button><button type="button" class="ap-t" data-mano>Cargar un tiempo que ya pasó</button>') + '</section>' + (c ? '' : '<div data-mi-anio="tarjeta"></div>') + // mi-anio.js
      '<section class="tm-h">' + resumen() + (grupos.length ? '<div class="nt-h"><span class="kick">Tu historia</span><h2>Tus tiempos con Él</h2></div>' +  grupos.map(function (g) { var d = deDia(g.k), t = g.L.reduce(function (a, x) { return a + x.s; }, 0);
        return '<div class="tm-d"><h3' + (g.k === hoyK || g.k === ayK ? '' : ' data-notr') + '>' + (g.k === hoyK ? 'Hoy' : g.k === ayK ? 'Ayer' : F ? F(d, { weekday: 'long', day: 'numeric', month: 'long' }) : DL[d.getDay()][0].toUpperCase() + DL[d.getDay()].slice(1) + ' ' + d.getDate() + ' de ' + ML[d.getMonth()]) + '</h3><span>' + dura(t) + '</span></div>' +
          g.L.map(function (x) { var a = nom(acts(1), x.a); return '<div class="tm-i"><i aria-hidden="true">' + a[2] + '</i><button type="button" class="tx" data-ed="' + x.id + '"><b>' + nomV(a) + '</b><small>' + nom(CON, x.c)[1] + ' · <bdi data-notr>' + dura(x.s) + '</bdi>' + (x.n ? '<bdi data-notr> · ' + esc(x.n) + '</bdi>' : '') + '</small></button>' + (c ? '' : '<button type="button" class="rep" data-otra="' + x.a + '|' + x.c + '"' + (mia(a) ? ' data-notr' : '') + ' aria-label="' + T_('Empezar de nuevo') + ': ' + esc(nomT(a)) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l10.500-6.500z"/></svg></button>') + '</div>'; }).join(''); }).join('') + (mas ? '<button type="button" class="ap-t" data-mast>Ver más días</button>' : '')
        : '<p class="ap-v">Acá vas a ver cada tiempo que guardes. Solo lo ves vos.</p>') + '</section>';
    if (window.HabitatMiAnio) window.HabitatMiAnio.pinta();
    clearInterval(tic); if (c && !c.pausa && !document.hidden) pantalla(true);
    if (c && !c.pausa) tic = setInterval(function () { var b = document.getElementById('tmR'), k = T.corre(); if (!b || !k) { clearInterval(tic); return; } b.textContent = reloj(seg(k)); var p = raiz.querySelector('.tm-ring .p'), tot = T.hoy() + seg(k); if (p) p.style.strokeDashoffset = C * (1 - Math.min(1, tot / meta)); if (tot >= meta && aviso !== hoyK) { aviso = hoyK; if (T.hoy() < meta && tot - meta < 3) { toast('Llegaste a tu meta de hoy 🙌🏽'); try { navigator.vibrate && navigator.vibrate(120); } catch (e) {} } } }, 500);
  }
  // tarjeta que lleva a las estadísticas, con la semana en miniatura
  function resumen() {
    var L = todos(), h = new Date(), D = [], mx = 1, tot = 0, nd = 0; h.setHours(12, 0, 0, 0); h.setDate(h.getDate() - (h.getDay() + 6) % 7);
    for (var i = 0; i < 7; i++) { var k = dia(h), s = L.reduce(function (a, x) { return dia(x.i) === k ? a + x.s : a; }, 0); D.push([k, s, DC[h.getDay()]]); mx = Math.max(mx, s); tot += s; if (s) nd++; h.setDate(h.getDate() + 1); }
    var hk = dia(new Date());
    return '<a class="tm-st" href="#estadisticas"><span class="tx"><small>Mis estadísticas</small><b>' + (tot ? dura(tot) : 'Tu semana con Él') + '</b><em>' + (tot ? nd + (nd === 1 ? ' día' : ' días') + ' esta semana' : L.length ? 'Todavía sin tiempos esta semana' : 'Tus tiempos se van a dibujar acá') + '</em></span><span class="gr" aria-hidden="true">' + D.map(function (d, i) { return '<i class="' + (d[0] === hk ? 'hoy' : '') + '"><u style="height:' + (d[1] ? Math.max(10, d[1] / mx * 100) : 5) + '%;--i:' + i + '"' + (d[1] ? ' class="si"' : '') + '></u><s data-notr>' + d[2] + '</s></i>'; }).join('') + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></a>';
  }
  function empezar(a, c) { if (T.corre()) { vistaTiempo(); toast('Ya tenías un tiempo en curso'); return; } sel = { a: a, c: c }; set(KU, sel); if (!set(KC, { a: a, c: c, i: Date.now(), desde: Date.now(), ac: 0, pausa: false })) { toast(LLENO); return; } vistaTiempo(); alReloj(); }
  // el reloj entero, debajo de la barra
  function alReloj() { var r = raiz.querySelector('.tm-ring'), t = document.querySelector('.top'), n = document.querySelector('.nt-nav'); if (r) window.scrollTo({ top: r.getBoundingClientRect().top + window.scrollY - (t ? t.offsetHeight : 0) - (n ? n.offsetHeight : 0) - 18, behavior: 'smooth' }); }

  function hoja(html) { var m = document.createElement('div'); m.className = 'ap-m'; m.innerHTML = '<form class="ap-h" role="dialog" aria-modal="true">' + html + '</form>'; document.body.appendChild(m); var f = m.querySelector('form'); m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-x]')) m.remove(); }); T.encierra(m); var p = f.querySelector('input,select,button'); if (p) p.focus({ preventScroll: true }); return { m: m, f: f }; }
  var opc = function (L, v) { return L.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + (L === CON || !mia(x) ? '' : ' data-notr') + '>' + esc(x[1]) + '</option>'; }).join(''); };
  function editar(x) {
    var nuevo = !x; x = x || { a: sel.a, c: sel.c, i: Date.now(), s: 900, n: '' }; var d = new Date(x.i);
    var o = hoja('<h3>' + (nuevo ? 'Cargar un tiempo' : 'Editar') + '</h3><label>Qué hiciste<select name="a">' + opc(acts().concat(acts(1).filter(function (a) { return a[0] === x.a && !acts().some(function (b) { return b[0] === a[0]; }); })), x.a) + '</select></label><label>Con quién<select name="c">' + opc(CON, x.c) + '</select></label><div class="dos"><label>Día<input type="date" name="d" max="' + dia(new Date()) + '" value="' + dia(d) + '" required></label><label>Minutos<input type="number" name="m" inputmode="numeric" min="1" max="' + Math.max(1440, Math.round(x.s / 60)) + '" value="' + Math.max(1, Math.round(x.s / 60)) + '" required></label></div><label>Nota (opcional)<input name="n" maxlength="140" value="' + esc(x.n || '') + '" placeholder="Salmo 27, la célula…"></label><div class="tm-bt"><button type="button" class="ap-b s" data-x>Cancelar</button><button class="ap-b">Guardar</button></div>' + (nuevo ? '' : '<button type="button" class="ap-t" data-del>Borrar este tiempo</button>'));
    o.f.onsubmit = function (e) { e.preventDefault(); var v = new FormData(o.f), k = v.get('d'), i = k === dia(d) ? x.i : +deDia(k), y = { id: x.id || 't' + Date.now(), a: v.get('a'), c: v.get('c'), i: i, s: Math.round(+v.get('m') * 60), n: String(v.get('n') || '').trim() }; if (!nuevo && Math.round(x.s / 60) === +v.get('m')) y.s = x.s; if (!guardar(y, nuevo ? null : x.id)) { toast(LLENO); return; } o.m.remove(); vistaTiempo(); toast('Guardado'); };
    var b = o.f.querySelector('[data-del]'); if (b) b.onclick = function () { if (b.dataset.ok) { set(K, todos().filter(function (z) { return z.id !== x.id; })); o.m.remove(); vistaTiempo(); } else { b.dataset.ok = 1; b.textContent = '¿Seguro? Tocá de nuevo para borrar'; } };
  }

  function propias() {
    var L = lista(KX).filter(function (x) { return !x.b; });
    var fila = function (x) { return '<label>' + (x ? 'Actividad' : L.length ? 'Agregar otra' : 'Nombre de la actividad') + '<input name="' + (x ? x.id : 'nueva') + '" maxlength="28" autocomplete="off" value="' + esc(x ? x.n : '') + '" placeholder="' + (x ? 'Vacío para quitarla' : 'Hablar en lenguas, ayunar, servir…') + '"></label>'; };
    var o = hoja('<h3>' + (L.length ? 'Tus actividades' : 'Agregar una actividad') + '</h3><p class="tm-px">' + (L.length ? 'Cambiá el nombre, o dejalo vacío para quitarla. Los tiempos que ya guardaste quedan.' : 'Ponele el nombre que quieras. Solo la ves vos.') + '</p>' + L.map(fila).join('') + (L.length < 12 ? fila(null) : '') + '<div class="tm-bt"><button type="button" class="ap-b s" data-x>Cancelar</button><button class="ap-b">Guardar</button></div>');
    if (L.length) { var ni = o.f.elements.nueva; if (ni) ni.focus({ preventScroll: true }); }
    o.f.onsubmit = function (e) {
      e.preventDefault(); var v = new FormData(o.f), T0 = lista(KX), lim = function (t) { return String(t || '').replace(/\s+/g, ' ').trim().slice(0, 28); };
      T0.forEach(function (x) { if (x.b || !v.has(x.id)) return; var n = lim(v.get(x.id)); if (n) x.n = n; else { x.b = 1; if (sel.a === x.id) sel.a = 'orar'; } });
      var n = lim(v.get('nueva')), igual = n && acts().filter(function (a) { return a[1].toLowerCase() === n.toLowerCase(); })[0], vieja = n && T0.filter(function (x) { return x.b && x.n.toLowerCase() === n.toLowerCase(); })[0];
      if (igual) sel.a = igual[0]; else if (vieja) { delete vieja.b; sel.a = vieja.id; } else if (n) { var id = 'p' + Date.now(); T0.push({ id: id, n: n }); sel.a = id; }
      if (!set(KX, T0.length ? T0 : null)) { toast(LLENO); return; } set(KU, sel); o.m.remove(); vistaTiempo();
    };
  }

  /* ---------- estadísticas ---------- */
  function rango() {
    var h = new Date(); h.setHours(0, 0, 0, 0); var a, b, t, B = [];
    if (per === 'semana') { a = new Date(h); a.setDate(h.getDate() - (h.getDay() + 6) % 7 + off * 7); b = new Date(a); b.setDate(a.getDate() + 7); var u = new Date(b); u.setDate(b.getDate() - 1); t = off === 0 ? 'Esta semana' : F ? F(a, { day: 'numeric', month: 'short' }) + ' – ' + F(u, { day: 'numeric', month: 'short' }) : a.getDate() + ' de ' + ML[a.getMonth()].slice(0, 3) + ' al ' + u.getDate() + ' de ' + ML[u.getMonth()].slice(0, 3); for (var i = 0; i < 7; i++) { var d = new Date(a); d.setDate(a.getDate() + i); B.push({ k: dia(d), l: DC[d.getDay()], t: F ? F(d, { weekday: 'long' }) + ' ' + d.getDate() : DL[d.getDay()] + ' ' + d.getDate() }); } }
    else if (per === 'mes') { a = new Date(h.getFullYear(), h.getMonth() + off, 1); b = new Date(h.getFullYear(), h.getMonth() + off + 1, 1); t = (F ? F(a, a.getFullYear() !== h.getFullYear() ? { month: 'long', year: 'numeric' } : { month: 'long' }) : ML[a.getMonth()][0].toUpperCase() + ML[a.getMonth()].slice(1) + (a.getFullYear() !== h.getFullYear() ? ' ' + a.getFullYear() : '')); for (var d2 = new Date(a); d2 < b; d2.setDate(d2.getDate() + 1)) { var nn = d2.getDate(); B.push({ k: dia(d2), l: nn === 1 || nn % 7 === 1 ? String(nn) : '', t: F ? F(d2, { weekday: 'long' }) + ' ' + nn : DL[d2.getDay()] + ' ' + nn }); } }
    else { a = new Date(h.getFullYear() + off, 0, 1); b = new Date(h.getFullYear() + off + 1, 0, 1); t = String(a.getFullYear()); for (var m = 0; m < 12; m++) B.push({ k: a.getFullYear() + '-' + n2(m + 1), l: (F ? F(new Date(2027, m, 1), { month: 'long' }) : ML[m])[0].toUpperCase(), t: F ? F(new Date(2027, m, 1), { month: 'long' }) : ML[m] }); }
    return { a: +a, b: +b, t: t, B: B };
  }
  function barrasH(tit, L, tot) { var mx = Math.max.apply(0, L.map(function (x) { return x.s; }).concat(1)); return '<section class="st-c"><h3>' + tit + '</h3>' + L.map(function (x) { return '<div class="st-f"><span' + (x.p ? ' data-notr' : '') + '>' + (x.ic ? '<i aria-hidden="true">' + x.ic + '</i>' : '') + esc(x.n) + '</span><em>' + (x.s ? dura(x.s) + ' · ' + Math.round(x.s * 100 / tot) + (LG === 'es' ? ' %' : '%') : '–') + '</em><div><u style="width:' + (x.s * 100 / mx) + '%"></u></div></div>'; }).join('') + '</section>'; }
  function vistaStats() {
    clearInterval(tic); var r = rango(), L = todos().filter(function (x) { return x.i >= r.a && x.i < r.b; }), tot = L.reduce(function (a, x) { return a + x.s; }, 0), by = {}, ds = {};
    L.forEach(function (x) { var k = dia(x.i); ds[k] = 1; if (per === 'anio') k = k.slice(0, 7); by[k] = (by[k] || 0) + x.s; });
    var mx = Math.max.apply(0, r.B.map(function (b) { return by[b.k] || 0; }).concat(60)), nd = Object.keys(ds).length, W = 320, H = 150, w = W / r.B.length, g = per === 'mes' ? 2 : 8;
    // los días se cuentan desde que empezó a usarlo, sin reclamarle los de antes
    var ini = new Date(Math.max(r.a, todos().reduce(function (a, x) { return Math.min(a, x.i); }, Date.now()))), man = new Date(); ini.setHours(0, 0, 0, 0); man.setHours(24, 0, 0, 0); var hasta = Math.max(nd, 1, Math.round((Math.min(r.b, +man) - ini) / 864e5));
    var sum = function (c, id) { return L.filter(function (x) { return x[c] === id; }).reduce(function (a, x) { return a + x.s; }, 0); };
    var ot = L.filter(function (x) { return nom(acts(1), x.a)[1] === x.a; });
    raiz.innerHTML = '<a class="ap-t st-v" href="#tiempo">‹ Volver a Tiempo</a><div class="nt-h"><span class="kick">Estadísticas</span><h2>Cómo vienen tus tiempos</h2></div><div class="st-p" role="group" aria-label="Período">' + [['semana', 'Semana'], ['mes', 'Mes'], ['anio', 'Año']].map(function (p) { return '<button type="button" aria-pressed="' + (per === p[0]) + '" data-per="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>' +
      '<div class="st-n"><button type="button" data-mv="-1" aria-label="Período anterior">‹</button><b' + (F && (off || per !== 'semana') ? ' data-notr' : '') + '>' + r.t + '</b><button type="button" data-mv="1" aria-label="Período siguiente"' + (off >= 0 ? ' disabled' : '') + '>›</button></div>' +
      '<section class="st-k"><div><b>' + dura(tot) + '</b><small>con Él</small></div><div><b>' + nd + ' de ' + hasta + '</b><small>días</small></div><div><b>' + (nd ? dura(tot / nd) : '–') + '</b><small>por día que estuviste</small></div></section>' +
      (tot ? '<section class="st-c"><h3>' + (per === 'anio' ? 'Tiempo por mes' : 'Tiempo por día') + '</h3><p class="st-tt" id="stT" aria-live="polite">Tocá una barra para ver el detalle</p><svg class="st-g" viewBox="0 0 ' + W + ' ' + (H + 22) + '" role="img" aria-label="' + esc(r.B.filter(function (b) { return by[b.k]; }).map(function (b) { return b.t + ': ' + dura(by[b.k]); }).join(', ')) + '"><line x1="0" x2="' + W + '" y1="' + H + '" y2="' + H + '"/>' +
        r.B.map(function (b, i) { var v = by[b.k] || 0, h = v ? Math.max(4, v / mx * (H - 8)) : 0, bw = Math.min(26, w - g), x = i * w + (w - bw) / 2, q = Math.min(4, bw / 2, h), y = H - h; return (h ? '<path class="br" data-i="' + i + '" d="M' + x + ' ' + H + 'V' + (y + q) + 'q0 ' + -q + ' ' + q + ' ' + -q + 'H' + (x + bw - q) + 'q' + q + ' 0 ' + q + ' ' + q + 'V' + H + 'z"/>' : '') + (b.l ? '<text data-notr x="' + (i * w + w / 2) + '" y="' + (H + 16) + '">' + b.l + '</text>' : '') + '<rect class="ht" data-i="' + i + '" x="' + i * w + '" y="0" width="' + w + '" height="' + (H + 20) + '"/>'; }).join('') + '</svg></section>' +
        barrasH('Qué hiciste', acts(1).map(function (a) { return { n: a[1], p: mia(a), ic: a[2], s: sum('a', a[0]) }; }).sort(function (a, b) { return b.s - a.s; }).filter(function (x) { return x.s; }), tot) + barrasH('Con quién', CON.map(function (c) { return { n: c[1], s: sum('c', c[0]) }; }), tot)
        : '<p class="ap-v">Todavía no hay tiempos guardados en este período.</p>') +
      '<hr-insignias de="dee" class="st-in"></hr-insignias><p class="st-pie">Tus tiempos son privados. Solo los ves vos.</p>'; // insignias.js
    raiz.querySelectorAll('.st-g .ht').forEach(function (z) { z.onclick = z.onmouseenter = function () { var i = z.dataset.i, b = r.B[i]; raiz.querySelectorAll('.br').forEach(function (p) { p.classList.toggle('on', p.dataset.i === i); }); document.getElementById('stT').innerHTML = '<b>' + (by[b.k] ? dura(by[b.k]) : 'Sin registros') + '</b><bdi data-notr> · ' + b.t + '</bdi>'; }; });
  }

  var hecho = function (llego, s) { return llego ? dura(s) + '. ' + T_('¡Llegaste a tu meta de hoy! 🙌🏽') : T_('Guardado') + ': ' + dura(s); };
  function termina(c, s) {
    var m = T.meta() * 60, antes = T.hoy(); if (!guardar({ id: 't' + Date.now(), a: c.a, c: c.c, i: c.i, s: s, n: '' })) { toast(LLENO); return false; }
    set(KC, null); pantalla(false); vistaTiempo(); toast(hecho(antes < m && T.hoy() >= m, s)); return true;
  }
  // más de 3 horas suele ser un reloj olvidado: se pregunta antes de guardar
  function olvidado(c, s) {
    var o = hoja('<h3>¿Cuánto estuviste?</h3><p class="tm-px">El reloj quedó andando <bdi>' + dura(s) + '</bdi>. Si te olvidaste de pararlo, poné los minutos que estuviste con Él.</p><label>Minutos<input type="number" name="m" inputmode="numeric" min="1" max="1440" value="' + (s <= 86400 ? Math.round(s / 60) : '') + '" required></label><div class="tm-bt"><button type="button" class="ap-b s" data-x>Volver</button><button class="ap-b">Guardar</button></div>');
    o.f.onsubmit = function (e) { e.preventDefault(); var m = +new FormData(o.f).get('m'); if (termina(c, m === Math.round(s / 60) ? s : m * 60)) o.m.remove(); };
  }

  function clic(e) {
    var b = e.target.closest('button'); if (!b) return; var d = b.dataset, c = T.corre();
    if (d.a || d.c) { sel[d.a ? 'a' : 'c'] = d.a || d.c; set(KU, sel); b.parentNode.querySelectorAll('[role=radio]').forEach(function (x) { x.setAttribute('aria-checked', x === b); }); }
    else if ('propias' in d) propias();
    else if ('empezar' in d) empezar(sel.a, sel.c);
    else if (d.otra) { var p = d.otra.split('|'); empezar(p[0], p[1]); }
    else if ('pausa' in d && c) { if (c.pausa) { c.pausa = false; c.desde = Date.now(); } else { c.ac = seg(c); c.pausa = true; } set(KC, c); pantalla(!c.pausa); vistaTiempo(); }
    else if ('fin' in d && c) { var s = Math.round(seg(c)); if (s < 5) { toast('Recién empezaste'); return; }
      if (s > 10800) olvidado(c, s); else termina(c, s); }
    else if ('descartar' in d) { if (d.ok) { set(KC, null); pantalla(false); vistaTiempo(); } else { b.dataset.ok = 1; b.textContent = '¿Seguro? Tocá de nuevo'; } }
    else if ('mano' in d) editar();
    else if ('mast' in d) { tope += 60; vistaTiempo(); }
    else if (d.ed) { var x = todos().filter(function (z) { return z.id === d.ed; })[0]; if (x) editar(x); }
    else if ('meta' in d) { var o = hoja('<h3>Tu meta de cada día</h3><label>Minutos por día<input type="number" name="m" inputmode="numeric" min="1" max="600" value="' + T.meta() + '" required></label><div class="tm-bt"><button type="button" class="ap-b s" data-x>Cancelar</button><button class="ap-b">Guardar</button></div>'); o.f.onsubmit = function (ev) { ev.preventDefault(); if (!set(KM, +new FormData(o.f).get('m'))) { toast(LLENO); return; } o.m.remove(); vistaTiempo(); }; }
    else if ('pausa' in d || 'fin' in d) vistaTiempo(); // se terminó en otra pestaña
    else if (d.per) { per = d.per; off = 0; vistaStats(); }
    else if (d.mv) { off = Math.min(0, off + +d.mv); vistaStats(); }
  }
  // otra pestaña empezó, pausó, terminó o guardó un tiempo: esta lo muestra
  window.addEventListener('storage', function (e) { if ([K, KC, KM, KX].indexOf(e.key) < 0 || !raiz || raiz.hidden || document.querySelector('.ap-m')) return; if (raiz.querySelector('.st-p')) vistaStats(); else vistaTiempo(); });
  T.montar = function (el, v) { if (raiz !== el) { raiz = el; el.addEventListener('click', clic); } if (v === 'estadisticas') vistaStats(); else vistaTiempo(); };
  T.soltar = function () { clearInterval(tic); };
  document.addEventListener('visibilitychange', function () { var c = T.corre(); if (!document.hidden && c && !c.pausa) pantalla(true); });
  // un tiempo contado desde el widget de la app llega en la dirección: ?tiempo=orar.<inicio en ms>.<segundos>. Se suma una sola vez.
  (function () {
    var q = /[?&]tiempo=(orar|adorar|leer|escribir)\.(\d{13})\.(\d{1,5})(?=&|$)/.exec(location.search); if (!q) return;
    try { history.replaceState(history.state, '', location.pathname + location.search.replace(/([?&])tiempo=[^&]*&?/, '$1').replace(/[?&]$/, '') + location.hash); } catch (e) {}
    var i = +q[2], s = +q[3], id = 't' + i, ya = Date.now(); if (s < 5 || s > 86400 || i > ya + 6e4 || i < ya - 7 * 864e5) return;
    if (todos().some(function (x) { return x.id === id; })) return;
    var m = T.meta() * 60, antes = T.hoy(), ok = guardar({ id: id, a: q[1], c: 'solo', i: i, s: s, n: '' });
    window.addEventListener('load', function () { setTimeout(function () { toast(!ok ? LLENO : hecho(antes < m && T.hoy() >= m, s)); }, 400); });
  })();
})();
