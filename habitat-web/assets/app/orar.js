/* Orar hoy: la oración apostólica de cada día (Efesios 1 siempre + una que rota) y el foco por provincia y barrio.
   Texto bíblico: Nueva Traducción Viviente (NTV), © Tyndale House Foundation, 2010. Copiado y verificado en biblegateway.com y bible.com.
   Son citas sueltas con su crédito (la NTV no es de uso libre): no sumar capítulos enteros. */
(function () {
  // [texto, cita]
  var FIJA = ['Y le pido a Dios, el glorioso Padre de nuestro Señor Jesucristo, que les dé sabiduría espiritual y percepción, para que crezcan en el conocimiento de Dios. Pido que les inunde de luz el corazón, para que puedan entender la esperanza segura que él ha dado a los que llamó —es decir, su pueblo santo—, quienes son su rica y gloriosa herencia. También pido en oración que entiendan la increíble grandeza del poder de Dios para nosotros, los que creemos en él. Es el mismo gran poder que levantó a Cristo de los muertos y lo sentó en el lugar de honor, a la derecha de Dios, en los lugares celestiales.', 'Efesios 1:17-20'];
  var ROTA = [
    ['Pido en oración que, de sus gloriosos e inagotables recursos, los fortalezca con poder en el ser interior por medio de su Espíritu. Entonces Cristo habitará en el corazón de ustedes a medida que confíen en él. Echarán raíces profundas en el amor de Dios, y ellas los mantendrán fuertes. Espero que puedan comprender, como corresponde a todo el pueblo de Dios, cuán ancho, cuán largo, cuán alto y cuán profundo es su amor. Es mi deseo que experimenten el amor de Cristo, aun cuando es demasiado grande para comprenderlo todo. Entonces serán completos con toda la plenitud de la vida y el poder que proviene de Dios.', 'Efesios 3:16-19'],
    ['Le pido a Dios que el amor de ustedes desborde cada vez más y que sigan creciendo en conocimiento y entendimiento. Quiero que entiendan lo que realmente importa, a fin de que lleven una vida pura e intachable hasta el día que Cristo vuelva. Que estén siempre llenos del fruto de la salvación —es decir, el carácter justo que Jesucristo produce en su vida— porque esto traerá mucha gloria y alabanza a Dios.', 'Filipenses 1:9-11'],
    ['Así que, desde que supimos de ustedes, no dejamos de tenerlos presentes en nuestras oraciones. Le pedimos a Dios que les dé pleno conocimiento de su voluntad y que les conceda sabiduría y comprensión espiritual. Entonces la forma en que vivan siempre honrará y agradará al Señor, y sus vidas producirán toda clase de buenos frutos. Mientras tanto, irán creciendo a medida que aprendan a conocer a Dios más y más. También pedimos que se fortalezcan con todo el glorioso poder de Dios para que tengan toda la constancia y la paciencia que necesitan. Mi deseo es que estén llenos de alegría y den siempre gracias al Padre. Él los hizo aptos para que participen de la herencia que pertenece a su pueblo, el cual vive en la luz.', 'Colosenses 1:9-12'],
    ['Así que seguimos orando por ustedes, pidiéndole a nuestro Dios que los ayude para que vivan una vida digna de su llamado. Que él les dé el poder para llevar a cabo todas las cosas buenas que la fe los mueve a hacer. Entonces el nombre de nuestro Señor Jesús será honrado por la vida que llevan ustedes, y serán honrados junto con él. Todo esto se hace posible por la gracia de nuestro Dios y Señor, Jesucristo.', '2 Tesalonicenses 1:11-12']
  ];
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
  var nDia = function () { var d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  var O = window.HabitatOrar = {
    nDia: nDia, lugar: lug,
    hoy: function () { var l = lug(), b = l && l.b || 'tu barrio', p = l && l.p && l.p !== 'Otro país' ? (l.p === 'Buenos Aires' ? 'la provincia de Buenos Aires' : l.p === 'Ciudad de Buenos Aires' ? 'la Ciudad de Buenos Aires' : l.p) : l && l.p ? 'tu país' : 'tu provincia', f = FOCO[new Date().getDay()], x = function (t) { return t.replace(/\{b\}/g, b).replace(/\{p\}/g, p); }; return { t: f[0], q: x(f[1]), o: x(f[2]), rota: ROTA[nDia() % ROTA.length] }; }
  };
  function verso(p) { return '<blockquote class="or-v"><p>' + esc(p[0]) + '</p><cite>' + p[1] + '</cite></blockquote>'; }
  O.montar = function (el) {
    var l = lug(), h = O.hoy();
    el.innerHTML = '<div class="nt-h"><span class="kick">Seguimos orando</span><h2>Por tu barrio y tu provincia</h2></div><section class="or-l"><span><small>Orás por</small><b>' + (l ? esc(l.b) + ', ' + esc(l.p) : 'Elegí tu barrio') + '</b></span><button type="button" class="ap-b s" id="orC">' + (l ? 'Cambiar' : 'Elegir') + '</button></section>' +
      '<form class="or-f" id="orF" hidden><label>Provincia<select name="p">' + PROV.map(function (p) { return '<option' + (l && l.p === p ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select></label><label>Barrio o localidad<input name="b" maxlength="60" required value="' + esc(l ? l.b : '') + '" placeholder="Versalles"></label><button class="ap-b">Guardar</button></form>' +
      '<section class="or-s"><h3>Que Dios nos inunde de luz el corazón</h3><p>Todos empezamos con esta oración. Leela en voz alta y poné nombres.</p>' + verso(FIJA) + '</section>' +
      '<section class="or-s"><h3>La oración apostólica de hoy</h3>' + verso(h.rota) + '</section>' +
      '<section class="or-s foco"><h3>' + h.t + '</h3><p>' + esc(h.q) + '</p><p class="or-o">' + esc(h.o) + '</p><p class="or-li">Seguí orando con tus palabras, por lo que el Espíritu Santo te muestre.</p></section>' +
      (window.HabitatMarcas ? window.HabitatMarcas.seccion() : '') + '<button type="button" class="ap-b big" id="orE">Empezar a orar</button>';
    if (window.HabitatMarcas) window.HabitatMarcas.activar(el, function () { O.montar(el); });
    var f = document.getElementById('orF');
    document.getElementById('orC').onclick = function () { f.hidden = !f.hidden; if (!f.hidden) f.elements.b.focus(); };
    f.onsubmit = function (e) { e.preventDefault(); var v = new FormData(f), b = String(v.get('b')).trim(); if (!b) return; try { localStorage.setItem('habitat:lugar', JSON.stringify({ p: v.get('p'), b: b })); } catch (x) {} O.montar(el); };
    document.getElementById('orE').onclick = function () { try { localStorage.setItem('habitat:ultimo', JSON.stringify({ a: 'orar', c: 'solo' })); if (!localStorage.getItem('habitat:corre')) localStorage.setItem('habitat:corre', JSON.stringify({ a: 'orar', c: 'solo', i: Date.now(), desde: Date.now(), ac: 0, pausa: false })); } catch (x) {} if (window.HabitatApp) window.HabitatApp.corriendo(); };
  };
})();
