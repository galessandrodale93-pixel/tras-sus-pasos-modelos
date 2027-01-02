/* Avisos de la app: hora de orar, meta del día, clases y Comunidad. Se muestran donde haya <div data-avisos>. */
(function () {
  var N = window.HabitatNube, esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var P0 = { orar: { on: true, h: '07:00', d: [0, 1, 2, 3, 4, 5, 6] }, meta: { on: true, h: '21:00' }, clases: { on: true }, com: { on: true } }, P = null, cargado = false;
  // En la app de iPhone los avisos de orar y de la meta los programa el mismo teléfono (window.HabitatNativo).
  var NAT = !!(window.HabitatNativo && window.HabitatNativo.ios), nat = function (a, d) { return window.HabitatNativo.llamar(a, d); };
  var iph = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), puede = NAT || ('Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window);
  var permiso = async function () { if (NAT) { try { return (await nat('estadoAvisos')).permiso; } catch (e) { return 'default'; } } return Notification.permission; };
  var programar = function () { if (NAT && P) nat('programarAvisos', { prefs: P }).catch(function () {}); };
  var carreras = function () { try { return JSON.parse(localStorage.getItem('habitat:carreras')) || []; } catch (e) { return []; } };
  var tz = function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return ''; } };
  async function suscribir() {
    var r = await navigator.serviceWorker.register('/habitat-sw.js'); await navigator.serviceWorker.ready; var s = await r.pushManager.getSubscription();
    if (!s) { var k = (await fetch(N.url + '/vapid').then(function (x) { return x.json(); })).k, b = atob(k.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u }); }
    return s.toJSON();
  }
  async function activo() { try { if (NAT) return localStorage.getItem('habitat:avisos-ios') === '1' && await permiso() === 'granted'; if (!puede || Notification.permission !== 'granted') return false; var r = await navigator.serviceWorker.getRegistration('/'); return !!(r && await r.pushManager.getSubscription()); } catch (e) { return false; } }
  async function guardar(x) { var r = await N.api('avisosGuardar', Object.assign({ prefs: P, tz: tz(), carreras: carreras() }, x || {})); P = r.prefs || P; }
  var sw = function (k, t, s, on, extra) { return '<div class="av-f"><label><span><b>' + t + '</b><small>' + s + '</small></span><input type="checkbox" role="switch" data-k="' + k + '"' + (on ? ' checked' : '') + '></label>' + (extra || '') + '</div>'; };
  async function pintar(el) {
    var on = await activo(), per = puede ? await permiso() : '', H = '<h3>Avisos</h3>';
    if (!N.dentro()) H += '<p>Con tu cuenta te avisamos la hora de orar, tu meta del día y tus clases.</p><a class="ap-b s" href="/ingresar.html?ret=' + (window.HABITAT_RUTA || location.pathname).replace(/(\.html)?$/, '.html') + '">Ingresar</a>';
    else if (!puede) H += iph ? '<p>En iPhone los avisos llegan con la app instalada. En Safari tocá Compartir, después «Agregar a inicio», y abrí Habitat desde ese ícono.</p>' : '<p>Este navegador no permite avisos. Probá con Chrome, o desde la app.</p>';
    else if (per === 'denied') H += '<p>Los avisos de Habitat están bloqueados en este dispositivo. Activalos en Ajustes › ' + (NAT ? 'Habitat › Notificaciones' : 'Notificaciones') + ' y volvé a entrar.</p>';
    else if (!on) H += '<p>Te avisamos a la hora que elijas para estar con Dios, si te falta para tu meta y una hora antes de cada clase.</p><button type="button" class="ap-b" data-on>Activar avisos</button>';
    else {
      if (!cargado) { try { P = (await N.api('avisos')).prefs || P0; cargado = true; } catch (e) { el.innerHTML = H + '<p>' + esc(e.message) + '</p>'; return; } }
      var DN = ['D', 'L', 'M', 'M', 'J', 'V', 'S'], DL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], LG = window.HAB_LANG;
      if (LG === 'en') DN = ['S', 'M', 'T', 'W', 'T', 'F', 'S']; if (LG === 'pt') DN = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
      if (window.HAB_FECHA) DL = DL.map(function (x, i) { return window.HAB_FECHA(new Date(2027, 0, 3 + i), { weekday: 'long' }); });
      H += sw('orar', 'Hora de estar con Dios', 'Todos los días que elijas', P.orar.on, P.orar.on ? '<div class="av-x"><input type="time" data-h="orar" aria-label="Hora de orar" value="' + P.orar.h + '"><div role="group" aria-label="Días">' + [1, 2, 3, 4, 5, 6, 0].map(function (d) { return '<button type="button" data-d="' + d + '" aria-label="' + DL[d] + '" aria-pressed="' + (P.orar.d.indexOf(d) >= 0) + '">' + DN[d] + '</button>'; }).join('') + '</div></div>' : '') +
        sw('meta', 'Meta del día', 'Solo si todavía te falta', P.meta.on, P.meta.on ? '<div class="av-x"><input type="time" data-h="meta" aria-label="Hora del aviso de la meta" value="' + P.meta.h + '"></div>' : '') + (NAT ? '' : sw('clases', 'Clases', 'Una hora antes de cada una', P.clases.on) + sw('com', 'Comunidad', 'Mensajes, pedidos y llamadas', P.com.on) + (P.pasos && (P.pasos.d.length || P.pasos.m) ? sw('pasos', 'Mis metas', 'Cuando te espera un paso', P.pasos.on, P.pasos.on ? '<div class="av-x"><input type="time" data-h="pasos" aria-label="Hora del aviso de mis metas" value="' + P.pasos.h + '"></div>' : '') : '')) + '<button type="button" class="ap-t" data-probar>Mandarme uno de prueba</button>';
    }
    el.innerHTML = H + '<p class="av-m" role="status"></p>'; var m = el.querySelector('.av-m'), di = function (t) { m.textContent = t; };
    var b = el.querySelector('[data-on]'); if (b) b.onclick = async function () { b.disabled = true; di('Activando…'); try { if (NAT) { if ((await nat('permisoAvisos')).permiso !== 'granted') { pintar(el); return; } localStorage.setItem('habitat:avisos-ios', '1'); if (!P) P = (await N.api('avisos')).prefs || P0; cargado = true; await guardar(); programar(); } else { if (await Notification.requestPermission() !== 'granted') { pintar(el); return; } var s = await suscribir(); if (!P) P = (await N.api('avisos')).prefs || P0; cargado = true; await guardar({ sub: s }); } hoy(true); document.dispatchEvent(new CustomEvent('habitat:avisos')); await pintar(el); el.querySelector('.av-m').textContent = 'Listo. Ya te vamos a avisar.'; } catch (e) { di(e.message || 'No se pudo activar.'); b.disabled = false; } };
    var cambia = async function (re) { if (re) pintar(el); programar(); try { await guardar(); } catch (e) { var z = el.querySelector('.av-m'); if (z) z.textContent = e.message; } };
    el.querySelectorAll('[data-k]').forEach(function (c) { c.onchange = function () { P[c.dataset.k].on = c.checked; cambia(true); }; });
    el.querySelectorAll('[data-h]').forEach(function (c) { c.onchange = function () { if (c.value) { P[c.dataset.h].h = c.value; cambia(); } }; });
    el.querySelectorAll('[data-d]').forEach(function (c) { c.onclick = function () { var d = +c.dataset.d, i = P.orar.d.indexOf(d); if (i >= 0) P.orar.d.splice(i, 1); else P.orar.d.push(d); c.setAttribute('aria-pressed', i < 0); cambia(); }; });
    var pr = el.querySelector('[data-probar]'); if (pr) pr.onclick = async function () { di('Enviando…'); try { if (NAT) { await nat('probarAviso'); di('Listo. Aparece en unos segundos.'); return; } var r = await N.api('avisosProbar'); di(r.n ? 'Enviado. Tiene que aparecer en unos segundos.' : 'No pudimos llegar a este dispositivo. Desactivá y activá los avisos.'); } catch (e) { di(e.message); } };
  }
  // el servidor sabe cuánto llevás hoy para no avisarte de más (solo el total, si activaste los avisos)
  var ult = ''; async function hoy(ya) { if (!N || !N.dentro() || !window.HabitatTiempo || !(await activo())) return; var d = new Date(), k = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), s = Math.round(window.HabitatTiempo.hoy()), m = window.HabitatTiempo.meta(), f = k + s + m; if (f === ult && !ya) return; ult = f; if (NAT && s >= m * 60) nat('metaCumplida').catch(function () {}); N.api('hoy', { d: k, s: s, m: m }).catch(function () { ult = ''; }); }
  /* Recordatorios de Mi año (assets/app/mi-anio.js). Al servidor van los días y la hora; qué dice la meta se queda en la cuenta de la persona.
     pasos({ d: días de la semana, m: 1 si también el primer día del mes }) · La app de iPhone programa sus avisos sola y todavía no tiene este. */
  var KP = 'habitat:av-pasos', firmaP = function (q) { var i = {}; try { i = JSON.parse(localStorage.getItem('habitat:nube')) || {}; } catch (e) {} return (i.d || '') + JSON.stringify(q); };
  async function traeP() { if (!cargado || !P) { P = (await N.api('avisos')).prefs || { orar: Object.assign({}, P0.orar, { on: false }), meta: Object.assign({}, P0.meta, { on: false }), clases: { on: false }, com: { on: false } }; cargado = true; } }
  async function pasos(q, nuevo) {
    var f = firmaP(q); try { if (!nuevo && localStorage.getItem(KP) === f) return; } catch (e) {} await traeP(); var a = P.pasos || { on: true, h: '09:00', d: [], m: 0 }, habia = a.d.length || a.m;
    if (!habia && !q.d.length && !q.m) return; P.pasos = { on: nuevo || !habia || a.on, h: a.h, d: q.d, m: q.m ? 1 : 0 }; await guardar(); try { localStorage.setItem(KP, f); } catch (e) {} window.HabitatAvisos.pintar();
  }
  async function activar() { try { if (await Notification.requestPermission() !== 'granted') return Notification.permission === 'denied' ? 'denied' : 'no'; var s = await suscribir(); await traeP(); await guardar({ sub: s }); hoy(true); window.HabitatAvisos.pintar(); return 'ok'; } catch (e) { return 'mal'; } }
  window.HabitatAvisos = { puede: function () { return puede && !NAT && Notification.permission !== 'denied'; }, activar: activar, pasos: pasos, horaPasos: function () { return P && P.pasos ? P.pasos.h : '09:00'; }, pintar: function () { document.querySelectorAll('[data-avisos]').forEach(function (e) { e.className = 'avs'; pintar(e); }); }, activo: activo };
  function ini() { window.HabitatAvisos.pintar(); hoy(); if (NAT) activo().then(async function (a) { if (!a || !N.dentro()) return; try { if (!P) { P = (await N.api('avisos')).prefs || P0; cargado = true; } programar(); } catch (e) {} }); setInterval(function () { if (!document.hidden) hoy(); }, 20000); document.addEventListener('habitat:datos', function () { hoy(); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ini); else ini();
})();
