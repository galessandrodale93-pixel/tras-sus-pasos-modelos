/* Lo que la app de Everoom (Android y iPhone) le suma a la página, sin tocar la web: se inyecta antes que los scripts de cada página de Habitat.
   Hace de puente con el celular (versículo del día, widget, compartir), avisa cuando se está leyendo sin conexión y cumple lo que piden las tiendas.
   La app define antes window.__EVEROOM = { so: 'android' | 'ios', local: bool, red: bool, abrir: 'libro.capítulo.versículo', trae: { clave: valor } }. */
(function () {
  if (window.EveroomApp || window.top !== window) return;
  var C = window.__EVEROOM || {}, IOS = C.so === 'ios', LOCAL = !!C.local, red = C.red !== false, n = 0, esperan = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var EVEROOM = /\/biblioteca(\.html)?$/.test(location.pathname);

  // ---------- puente: llamar('accion', datos) → promesa
  function llamar(accion, datos) {
    if (IOS) { try { return window.webkit.messageHandlers.everoom.postMessage({ accion: accion, datos: datos || {} }); } catch (e) { return Promise.reject(e); } }
    return new Promise(function (ok, mal) {
      if (!window.everoomNativo) return mal(new Error('sin puente'));
      var id = ++n; esperan[id] = [ok, mal];
      window.everoomNativo.onmessage = function (e) { var r; try { r = JSON.parse(e.data); } catch (x) { return; } var p = esperan[r.id]; if (!p) return; delete esperan[r.id]; r.error ? p[1](new Error(r.error)) : p[0](r.valor); };
      window.everoomNativo.postMessage(JSON.stringify({ id: id, accion: accion, datos: datos || {} }));
    });
  }
  var calla = function () {};

  // ---------- iPhone: lo de la web y lo de adentro de la app son dos direcciones; lo guardado (notas, colores, lugar, cuenta) pasa de una a otra
  if (IOS) {
    var SP = Storage.prototype, pon0 = SP.setItem, saca0 = SP.removeItem, LS = window.localStorage, va = function (k) { return /^(habitat:|hb-)/.test(k); };
    Object.keys(C.trae || {}).forEach(function (k) { if (va(k)) try { C.trae[k] == null ? saca0.call(LS, k) : pon0.call(LS, k, C.trae[k]); } catch (e) {} });
    var pasa = function (k, v) { if (va(k) && !(LOCAL && k === 'habitat:mtok')) llamar('guardar', { k: k, v: v }).catch(calla); };
    SP.setItem = function (k, v) { var igual = this === LS && LS.getItem(k) === String(v); pon0.call(this, k, v); if (this === LS && !igual) pasa(String(k), String(v)); };
    SP.removeItem = function (k) { var habia = this === LS && LS.getItem(k) != null; saca0.call(this, k); if (habia) pasa(String(k), null); };
  }
  // la copia sin conexión la maneja la app, no el navegador
  try { if (navigator.serviceWorker) navigator.serviceWorker.register = function () { return Promise.reject(new Error('app')); }; } catch (e) {}

  if (!navigator.share) navigator.share = function (d) { d = d || {}; return llamar('compartir', { titulo: d.title || '', texto: d.text || '', url: d.url || '' }); };
  if (IOS) try { navigator.vibrate = function (p) { llamar('vibrar', { ms: Array.isArray(p) ? p[0] : p }).catch(calla); return true; }; } catch (e) {}

  // ---------- iPhone: antes de la primera pregunta se pide permiso para mandarla (regla 5.1.2 del App Store)
  var f0 = window.fetch;
  if (IOS) window.fetch = function (u, o) {
    if (typeof u !== 'string' || !/^\/api\/esdras$/.test(u) || !o || o.method !== 'POST' || dato('hb-app-ia')) return f0.apply(window, arguments);
    return permiso().then(function (si) { return si ? f0.call(window, u, o) : new Response('{"motivo":"permiso"}', { headers: { 'Content-Type': 'application/json' } }); });
  };
  function dato(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function guarda(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function hoja(html) { var d = document.createElement('dialog'); d.className = 'ea-d'; d.innerHTML = html; document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); }); d.showModal(); return d; }
  function permiso() {
    return new Promise(function (ok) {
      var d = hoja('<h3>Antes de tu primera pregunta</h3><p>Esdras es una guía de estudio con inteligencia artificial. Para responderte, tu pregunta se envía a Anthropic, la empresa que hace esa tecnología. Viaja sin tu nombre, tu mail ni tu cuenta.</p><button class="b g" data-s="1">Acepto y pregunto</button><button class="b" data-s="">Ahora no</button>'), si = false;
      d.addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (!b) return; si = !!b.dataset.s; if (si) guarda('hb-app-ia', '1'); d.close(); });
      d.addEventListener('close', function () { ok(si); });
    });
  }
  // ---------- avisar de una respuesta de Esdras sin salir de la app (lo pide Google Play)
  function avisar(resp) {
    var art = resp.closest('article'), h = art && art.querySelector('h2'), M = ['Dice algo equivocado', 'Me resultó ofensivo', 'Otra cosa'];
    var d = hoja('<h3>¿Qué pasó con esta respuesta?</h3><p>Lo lee el equipo de Habitat. Se manda la pregunta y la respuesta, sin tu nombre.</p>' + M.map(function (x) { return '<label class="ea-o"><input type="radio" name="ea-m" value="' + x + '"><span>' + x + '</span></label>'; }).join('') + '<textarea rows="3" maxlength="600" placeholder="Si querés, contanos más" aria-label="Contanos más"></textarea><p role="alert"></p><button class="b g" data-s="1">Enviar</button><button class="b" data-s="">Cancelar</button>');
    d.addEventListener('change', function () { var a = d.querySelector('[role=alert]'); if (a) a.textContent = ''; });
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-s]'); if (!b) return; if (!b.dataset.s) return d.close();
      var m = d.querySelector('[name=ea-m]:checked'), al = d.querySelector('[role=alert]'); if (!m) { al.textContent = 'Elegí una de las tres opciones.'; return; }
      b.disabled = true; b.textContent = 'Enviando…';
      f0.call(window, '/api/esdras-aviso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ motivo: m.value, nota: d.querySelector('textarea').value, q: h ? h.textContent : '', r: resp.textContent }) })
        .then(function (r) { if (!r.ok) throw 0; d.innerHTML = '<h3>Gracias por avisar</h3><p>Lo vamos a revisar.</p><button class="b g" data-s="">Listo</button>'; resp.parentNode.querySelectorAll('.ea-av').forEach(function (x) { x.remove(); }); })
        .catch(function () { b.disabled = false; b.textContent = 'Enviar'; al.textContent = red ? 'No pudimos enviarlo. Probá de nuevo en un momento.' : 'Para enviarlo hace falta conexión.'; });
    });
  }
  function avisos() {
    var c = $('#ch'); if (!c) return;
    c.querySelectorAll('article>.e:not(.es16)').forEach(function (e) {
      if (e.nextElementSibling && e.nextElementSibling.classList.contains('ea-av') || e.textContent.length < 80) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ea-av'; b.textContent = 'Avisar de un problema con esta respuesta'; b.onclick = function () { avisar(e); }; e.after(b);
    });
  }

  // ---------- estilos, con las medidas y colores de Everoom
  var css = '[data-a26=google],[data-a26=facebook],#gBtn,#fBtn,.lg-card .or{display:none!important}'
    + '.ea-p{position:fixed;z-index:31;left:50%;bottom:calc(max(12px,env(safe-area-inset-bottom,0px)) + 104px);transform:translateX(-50%);display:flex;align-items:center;gap:10px;width:max-content;max-width:calc(100vw - 32px);background:#fbf8f2;color:#22302a;border:1px solid rgba(16,37,29,.14);border-radius:99px;padding:9px 16px;font:500 14px/1.3 Raleway,sans-serif;box-shadow:0 10px 30px rgba(16,37,29,.22);transition:opacity .3s}.ea-p i{flex:none;width:8px;height:8px;border-radius:50%;background:#b8904f}.ea-p button{min-height:44px;margin:-9px -6px -9px 0;padding:0 6px;color:#8a6528;font:600 14px Raleway,sans-serif;white-space:nowrap;background:none;border:0}.ea-p[hidden]{display:none}'
    + '.ea-c{background:#fff;border:1px solid var(--line);border-radius:22px;overflow:hidden;box-shadow:0 30px 70px rgba(16,37,29,.1)}.ea-c>div{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:4px 14px;align-items:center;padding:18px;border-bottom:1px solid var(--line)}.ea-c>div:last-child{border:0}.ea-c svg{width:44px;height:44px;padding:10px;border-radius:50%;background:var(--cream);fill:none;stroke:#8a6528;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}.ea-c b{display:block;font:500 22px/1.15 var(--se);color:var(--ink)}.ea-c span{display:block;font-size:15px;line-height:1.45;color:var(--mut);margin-top:3px}.ea-c .b{min-height:44px;padding:0 18px;letter-spacing:.04em;text-transform:none;font-size:14px}'
    + '.ea-c .ho{grid-column:2/-1;display:flex;align-items:center;gap:10px;margin-top:10px;font-size:15px;color:var(--mut)}.ea-c .ho input{width:auto;min-height:44px}.ea-c .ho.wi{flex-wrap:wrap;gap:8px;margin-top:12px}.ea-s{appearance:none;-webkit-appearance:none;position:relative;width:54px;height:32px;min-height:32px;border:0;border-radius:99px;background:#d9d4c8;transition:background .2s;padding:0;margin:0;cursor:pointer}.ea-s::after{content:"";position:absolute;left:3px;top:3px;width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25);transition:transform .2s}.ea-s:checked{background:var(--sea)}.ea-s:checked::after{transform:translateX(22px)}'
    + '.ea-cu{display:flex;flex-wrap:wrap;gap:6px 22px;margin-top:20px;justify-content:center}.ea-cu button{min-height:44px;color:var(--mut);font-size:15px;text-decoration:underline;text-underline-offset:5px;background:none;border:0}'
    + '.ea-d{border:0;border-radius:22px;padding:26px 22px 20px;width:min(400px,calc(100vw - 28px));max-height:90vh;overflow:auto;background:var(--paper,#fbf8f2);color:var(--text,#22302a)}.ea-d::backdrop{background:rgba(10,26,22,.82)}.ea-d h3{font-size:27px;margin:0 0 10px}.ea-d p{font-size:16px;line-height:1.55;margin:0 0 16px}.ea-d .b{width:100%;margin-top:10px;letter-spacing:.04em;text-transform:none;font-size:15px}.ea-d [role=alert]{margin:8px 0 0;color:#a3402f;font-size:15px}.ea-d [role=alert]:empty{display:none}.ea-d textarea{width:100%;margin-top:10px}.ea-o{display:flex;align-items:center;gap:12px;min-height:46px;font-size:16px}.ea-o input{width:22px;height:22px;min-height:0;margin:0;accent-color:#2f6f6a}'
    + '.ea-av{display:block;min-height:44px;margin:2px 0 8px;color:var(--mut);font:500 14px var(--sa);text-decoration:underline;text-underline-offset:4px}'
    + '.ea-sin .cu26 [data-a26],.ea-sin .cu26 label,.ea-sin .cu26 .ya26{display:none!important}.ea-x{display:none}.ea-sin .ea-x{display:block}';
  // en las páginas de la cuenta no van el menú ni la barra de la app de Habitat, y siempre se puede volver
  if (!EVEROOM) css += 'nav.ab,.burger,header.top .nav{display:none!important}header.top .lang-dd{display:none!important}.ea-v{position:fixed;z-index:60;right:14px;top:10px;min-height:44px;padding:0 18px;border:1px solid rgba(246,240,228,.45);border-radius:99px;background:#10251d;color:#f6f0e4;font:600 14px Raleway,sans-serif}';
  function estilo() {
    var r = document.head || document.documentElement; // muy al principio todavía no existe nada en la página
    if (!r) { var o = new MutationObserver(function () { if (document.documentElement) { o.disconnect(); estilo(); } }); o.observe(document, { childList: true }); return; }
    var s = document.createElement('style'); s.textContent = css; r.appendChild(s);
  }

  // ---------- con y sin conexión
  var pil;
  function pinta() {
    document.documentElement.classList.toggle('ea-sin', !red);
    if (!EVEROOM || !document.body) return;
    if (!pil) { pil = document.createElement('div'); pil.className = 'ea-p'; pil.setAttribute('role', 'status'); pil.hidden = true; document.body.appendChild(pil); pil.addEventListener('click', function (e) { if (e.target.closest('button')) llamar('cambiar', { local: !red, hash: location.hash }).catch(calla); }); }
    clearTimeout(pil.t);
    if (!red && IOS && !LOCAL) { pil.innerHTML = '<i></i><span>Te quedaste sin conexión.</span><button type="button">Seguir leyendo</button>'; pil.hidden = false; }
    else if (!red) { pil.innerHTML = '<i></i><span>Sin conexión. Leés con lo guardado en la app.</span>'; pil.hidden = false; pil.t = setTimeout(function () { pil.hidden = true; }, 6000); }
    else if (LOCAL) { pil.innerHTML = '<i style="background:#2f6f6a"></i><span>Volvió la conexión.</span><button type="button">Actualizar</button>'; pil.hidden = false; }
    else pil.hidden = true;
  }
  // sin conexión no se puede ingresar: la pantalla de los 2 minutos lo dice con claridad y sigue puesta
  function ingreso() {
    var c = $('#lu .cu26'); if (!c || c.querySelector('.ea-x')) return;
    var p = document.createElement('p'); p.className = 'ea-x'; p.textContent = 'Para ingresar hace falta conexión. Apenas vuelva internet, entrás con tu cuenta y seguís sin conexión todo lo que quieras.'; c.appendChild(p);
  }

  // ---------- «Everoom en tu celular», en Inicio
  var IC = { dia: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>', wid: '<rect x="4" y="4" width="7" height="7" rx="1.500"/><rect x="13" y="4" width="7" height="7" rx="1.500"/><rect x="4" y="13" width="16" height="7" rx="1.500"/>', sin: '<path d="M6 3.500h12.500v17H7.500A2 2 0 0 1 5.500 18.500V4z"/><path d="M5.500 18.500a2 2 0 0 1 2-2h11"/><path d="m9.500 9.500 2 2 3.500-4"/>' };
  var sv = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>'; }, E = null;
  var dentro = function () { try { return !!JSON.parse(dato('habitat:mtok') || 'null'); } catch (e) { return false; } };
  function tarjeta() {
    var v = $('#vista'); if (!EVEROOM || !v || document.body.dataset.v !== 'inicio' || !E || v.querySelector('.ea-se')) return;
    var S = v.querySelectorAll('.sc6'); if (!S.length) return;
    var s = document.createElement('section'); s.className = 'sc6 ea-se'; s.style.paddingTop = 0; S[0].after(s); rellena(s);
  }
  var WID = [['Versiculo', 'Versículo'], ['Pregunta', 'Pregunta del día'], ['Palabra', 'Palabra del día'], ['Lampara', 'Tu lámpara'], ['Esdras', 'Esdras']];
  function rellena(s) {
    var A = E.avisos || {}, W = E.widget || {}, neg = A.on && E.permiso === 'no';
    s.innerHTML = '<div class="w"><div class="sch" style="margin-bottom:22px"><h2>Everoom en tu celular</h2></div><div class="ea-c">'
      + '<div>' + sv('dia') + '<p><b id="ea-t1">Versículo del día</b><span>' + (neg ? 'Los avisos de Everoom están apagados en los ajustes de tu celular.' : 'Te llega todos los días a la hora que elijas.') + '</span></p>' + (neg ? '<i></i><div class="ho"><button type="button" class="b" data-e="ajustes">Abrir los ajustes</button></div>' : '<input type="checkbox" role="switch" class="ea-s" data-e="avisos" aria-labelledby="ea-t1"' + (A.on ? ' checked' : '') + '>') + (A.on && !neg ? '<label class="ho">A las <input type="time" value="' + (A.hora || '08:00') + '" data-e="hora"></label>' : '') + '</div>'
      + '<div>' + sv('wid') + '<p><b>Widgets</b><span>' + (IOS ? 'Mantené apretada la pantalla de inicio, tocá Editar, Agregar widget y buscá Everoom. Hay cinco para elegir.' : 'Elegí cuál sumar a tu pantalla de inicio.') + '</span></p>' + (!IOS && W.puede ? '<div class="ho wi">' + WID.map(function (x) { return '<button type="button" class="b" data-e="widget" data-cual="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' : '') + '</div>'
      + '<div>' + sv('sin') + '<p><b>Sin conexión</b><span>Las 13 traducciones, el hebreo y el griego, la enciclopedia y los mapas ya están en tu celular.</span></p></div></div>'
      + '<div class="ea-cu">' + (dentro() ? '<button type="button" data-e="salir">Cerrar sesión</button><button type="button" data-e="borrar">Borrar mi cuenta</button>' : '') + '<button type="button" data-e="privacidad">Privacidad</button></div></div>';
  }
  function nuevo(x) { if (x && x.avisos) E = x; var s = $('.ea-se'); if (s) rellena(s); else tarjeta(); }
  document.addEventListener('change', function (e) {
    var k = e.target.dataset && e.target.dataset.e; if (k !== 'avisos' && k !== 'hora') return;
    var on = k === 'hora' || e.target.checked, hora = k === 'hora' ? e.target.value : (E.avisos || {}).hora || '08:00'; if (!/^\d\d:\d\d$/.test(hora)) return;
    llamar('avisos', { on: on, hora: hora }).then(nuevo).catch(function () { nuevo(); });
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.ea-se button[data-e]'); if (!b) return; var k = b.dataset.e;
    if (k === 'ajustes') llamar('ajustes').catch(calla);
    else if (k === 'widget') llamar('widget', { cual: b.dataset.cual }).then(nuevo).catch(calla);
    else if (k === 'privacidad') location.href = '/privacidad.html';
    else if (k === 'borrar') location.href = '/borrar-cuenta.html';
    else if (k === 'salir') { var sc = function (f) { if (window.HabitatAuth) return f(); var x = document.createElement('script'); x.src = '/assets/auth.js?v=2'; x.onload = f; document.head.appendChild(x); }; if (red) sc(function () { window.HabitatAuth.logout(); }); }
  });

  // ---------- abrir lo que se tocó en un widget o en el aviso: un versículo, un capítulo (c42.3), una lección (l0.1) o una pregunta para Esdras (e4)
  var LIBROS = [], PREG = []; // las preguntas de widgets/preguntas-esdras.json; las pone armar-web.mjs
  function abrir(q) {
    if (!/^(\d{1,2}\.\d{1,3}\.\d{1,3}|l(\d{1,2}\.\d)?|c\d{1,2}\.\d{1,3}|e\d{0,2})$/.test(q || '')) return;
    var i = 0, t = setInterval(function () {
      if (!document.body || !document.body.dataset.v) { if (++i > 100) clearInterval(t); return; }
      clearInterval(t); var k = q[0], r = q.slice(1);
      if (k === 'e') return esdras(PREG[+r] && r ? PREG[+r] : '');
      if (k === 'l') return leccion(r);
      toque('go', k === 'c' ? r : q);
    }, 100);
  }
  function toque(d, v) { var b = document.createElement('button'); b.hidden = true; b.dataset[d] = v; document.body.appendChild(b); b.click(); b.remove(); }
  function leccion(r) { location.hash = '#camino'; var i = 0, t = setInterval(function () { var e = $('#vista [data-n9]'); if (!e && ++i < 80) return; clearInterval(t); if (e && r) toque('n9', r); }, 100); }
  // la pregunta queda escrita: la manda la persona
  function esdras(p) { var i = 0, t = setInterval(function () { var g = $('#gb'), q = $('#gq'); if ((!g || !q) && ++i < 80) return; clearInterval(t); if (!q) return; if ($('#gu').hidden) g.click(); setTimeout(function () { if (p) { q.value = p; q.dispatchEvent(new Event('input', { bubbles: true })); } q.focus(); }, 500); }, 100); }

  // ---------- lo que muestra el widget de la lámpara: días de estudio, lección que sigue y capítulo abierto
  function progreso() {
    if (!EVEROOM) return; var js = function (k) { try { return JSON.parse(dato(k) || '{}') || {}; } catch (e) { return {}; } }, c = js('hb-cam'), s = js('hb-st'), n = '', l = '';
    if (LIBROS[s.b] && s.c) n = LIBROS[s.b] + ' ' + s.c;
    for (var k = 0, h = c.h || {}; k < 80 && !l; k++) { var u = ((c.u || 0) + Math.floor(k / 5)) % 16; if (!h[u + '.' + k % 5]) l = u + '.' + k % 5; } // la misma cuenta que «sig9» de la web
    llamar('progreso', { dias: Object.keys(c.d || {}).filter(function (k) { return c.d[k]; }).sort().slice(-400), leccion: l, cap: n ? s.b + '.' + s.c : '', libro: n }).catch(calla);
  }

  window.EveroomApp = {
    llamar: llamar, abrir: abrir,
    red: function (si) { if (red === !!si) return; red = !!si; pinta(); },
    progreso: progreso, estado: function () { if (EVEROOM) llamar('estado').then(nuevo).catch(calla); }
  };

  estilo();
  function listo() {
    var m = $('meta[name=viewport]'); if (IOS && m && !/viewport-fit/.test(m.content)) m.content += ',viewport-fit=cover';
    pinta();
    if (!EVEROOM) { var v = document.createElement('button'); v.type = 'button'; v.className = 'ea-v'; v.textContent = 'Volver a Everoom'; v.onclick = function () { location.href = '/biblioteca.html'; }; document.body.appendChild(v); return; }
    window.EveroomApp.estado(); setTimeout(progreso, 4000); if (C.abrir) abrir(C.abrir);
    new MutationObserver(tarjeta).observe($('#vista'), { childList: true });
    new MutationObserver(tarjeta).observe(document.body, { attributes: true, attributeFilter: ['data-v'] });
    new MutationObserver(ingreso).observe($('#lu'), { childList: true });
    new MutationObserver(avisos).observe($('#ch'), { childList: true, subtree: true });
    document.addEventListener('visibilitychange', function () { progreso(); if (!document.hidden) window.EveroomApp.estado(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', listo); else listo();
})();
