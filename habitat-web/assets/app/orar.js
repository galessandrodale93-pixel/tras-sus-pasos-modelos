/* Orar hoy: la oración apostólica de cada día (Efesios 1 siempre + una que rota) y el foco por provincia y barrio.
   Los textos bíblicos salen de la Reina-Valera 1909 que ya está en la web (/assets/biblia), nunca escritos a mano. */
(function () {
  // [libro, capítulo, desde, hasta, cita]
  var FIJA = [49, 1, 17, 19, 'Efesios 1:17-19'];
  var ROTA = [[49, 3, 16, 19, 'Efesios 3:16-19'], [50, 1, 9, 11, 'Filipenses 1:9-11'], [51, 1, 9, 12, 'Colosenses 1:9-12'], [53, 1, 11, 12, '2 Tesalonicenses 1:11-12']];
  var FOCO = [
    ['Las iglesias', 'Por la iglesia de {b}: pastores, familias y cada congregación.', 'Padre de gloria, dale a Tu iglesia en {b} espíritu de sabiduría y de revelación en el conocimiento de Jesús. Uní a los pastores, fortalecé a los cansados y que cada casa de oración arda de amor por Vos.'],
    ['Las escuelas', 'Por los chicos, docentes y familias de las escuelas de {b}.', 'Padre, abrí los ojos del corazón de cada alumno y cada docente de {b}. Que conozcan la esperanza a la que los llamás. Cuidalos, dales amigos buenos y maestros llenos de paciencia.'],
    ['Las familias', 'Por cada casa de {b}: matrimonios, hijos y personas solas.', 'Señor, entrá en cada casa de {b}. Que el amor de Cristo eche raíces en los matrimonios, en los hijos y en quienes viven solos. Saná lo que está roto y traé paz a cada mesa.'],
    ['La salud', 'Por los enfermos de {b} y por quienes los cuidan.', 'Jesús, mostrá la grandeza de Tu poder en los enfermos de {b}. Dales alivio, sanidad y compañía, y renová las fuerzas de médicos, enfermeros y familiares.'],
    ['Las autoridades', 'Por quienes gobiernan {p} y por quienes cuidan {b}.', 'Padre, dales sabiduría y temor de Dios a quienes gobiernan {p}. Guardá a los bomberos, a la policía y a todos los que sirven en {b}. Que haya justicia y honestidad.'],
    ['Los que sufren', 'Por quienes pasan necesidad, adicciones o soledad en {b}.', 'Señor, acercate a los que sufren en {b}. Que conozcan el amor de Cristo, que supera todo entendimiento. Rompé cadenas, proveé trabajo y comida, y mostranos a quién abrazar.'],
    ['Los que todavía no lo conocen', 'Por cada vecino de {b} que todavía no conoce a Jesús.', 'Padre de gloria, abrí los ojos del corazón de mis vecinos de {b} para que conozcan a Jesús. Danos palabras, valentía y amor para hablarles de Él esta semana.']
  ];
  var PROV = ['Ciudad de Buenos Aires', 'Buenos Aires', 'Catamarca', 'Chaco', 'Chubut', 'Córdoba', 'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán', 'Otro país'];
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var lug = function () { try { return JSON.parse(localStorage.getItem('habitat:lugar')) || null; } catch (e) { return null; } };
  var cache = {};
  async function pasaje(p) { var b = ('0' + p[0]).slice(-2); if (!cache[b]) cache[b] = await fetch('/assets/biblia/rv1909/' + b + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); return cache[b][p[1] - 1].slice(p[2] - 1, p[3]).join(' '); }
  var nDia = function () { var d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  var O = window.HabitatOrar = {
    pasaje: pasaje, nDia: nDia, lugar: lug,
    hoy: function () { var l = lug(), b = l && l.b || 'tu barrio', p = l && l.p && l.p !== 'Otro país' ? (l.p === 'Buenos Aires' ? 'la provincia de Buenos Aires' : l.p === 'Ciudad de Buenos Aires' ? 'la Ciudad de Buenos Aires' : l.p) : l && l.p ? 'tu país' : 'tu provincia', f = FOCO[new Date().getDay()], x = function (t) { return t.replace(/\{b\}/g, b).replace(/\{p\}/g, p); }; return { t: f[0], q: x(f[1]), o: x(f[2]), rota: ROTA[nDia() % ROTA.length] }; }
  };
  function verso(p) { return '<blockquote class="or-v"><p data-v="' + p.slice(0, 4).join(',') + '">Cargando…</p><cite>' + p[4] + '</cite></blockquote>'; }
  O.montar = function (el) {
    var l = lug(), h = O.hoy();
    el.innerHTML = '<div class="nt-h"><span class="kick">Orar hoy</span><h2>Por tu barrio y tu provincia</h2></div><section class="or-l"><span><small>Orás por</small><b>' + (l ? esc(l.b) + ', ' + esc(l.p) : 'Elegí tu barrio') + '</b></span><button type="button" class="ap-b s" id="orC">' + (l ? 'Cambiar' : 'Elegir') + '</button></section>' +
      '<form class="or-f" id="orF" hidden><label>Provincia<select name="p">' + PROV.map(function (p) { return '<option' + (l && l.p === p ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select></label><label>Barrio o localidad<input name="b" maxlength="60" required value="' + esc(l ? l.b : '') + '" placeholder="Versalles"></label><button class="ap-b">Guardar</button></form>' +
      '<section class="or-s"><h3>Que se abran los ojos del corazón</h3><p>Todos empezamos con esta oración. Leela en voz alta y poné nombres.</p>' + verso(FIJA) + '</section>' +
      '<section class="or-s"><h3>La oración apostólica de hoy</h3>' + verso(h.rota) + '</section>' +
      '<section class="or-s foco"><h3>' + h.t + '</h3><p>' + esc(h.q) + '</p><p class="or-o">' + esc(h.o) + '</p><p class="or-li">Seguí orando con tus palabras, por lo que el Espíritu Santo te muestre.</p></section>' +
      (window.HabitatMarcas ? window.HabitatMarcas.seccion() : '') + '<button type="button" class="ap-b big" id="orE">Empezar a orar</button><p class="st-pie">Texto bíblico: Reina-Valera 1909.</p>';
    el.querySelectorAll('[data-v]').forEach(function (p) { pasaje(p.dataset.v.split(',').map(Number)).then(function (t) { p.textContent = t; }).catch(function () { p.textContent = 'Necesitás internet la primera vez para traer este texto.'; }); });
    if (window.HabitatMarcas) window.HabitatMarcas.activar(el, function () { O.montar(el); });
    var f = document.getElementById('orF');
    document.getElementById('orC').onclick = function () { f.hidden = !f.hidden; if (!f.hidden) f.elements.b.focus(); };
    f.onsubmit = function (e) { e.preventDefault(); var v = new FormData(f), b = String(v.get('b')).trim(); if (!b) return; try { localStorage.setItem('habitat:lugar', JSON.stringify({ p: v.get('p'), b: b })); } catch (x) {} O.montar(el); };
    document.getElementById('orE').onclick = function () { try { localStorage.setItem('habitat:ultimo', JSON.stringify({ a: 'orar', c: 'solo' })); if (!localStorage.getItem('habitat:corre')) localStorage.setItem('habitat:corre', JSON.stringify({ a: 'orar', c: 'solo', i: Date.now(), desde: Date.now(), ac: 0, pausa: false })); } catch (x) {} if (window.HabitatApp) window.HabitatApp.corriendo(); };
  };
})();
