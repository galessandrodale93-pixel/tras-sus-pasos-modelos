/* Heaven Rooms en su subdominio (deeperoom, everoom y preacheroom.habitat-cfm.org).
   La cuenta y lo guardado viven en www.habitat-cfm.org: al entrar a un subdominio se traen por /puente.html y cada cambio vuelve para allá. */
(function () {
  var W = 'https://www.habitat-cfm.org', R = { deeperoom: '/intimidad.html', everoom: '/biblioteca.html', preacheroom: '/preacheroom.html' };
  var yo = (/^(deeperoom|everoom|preacheroom)\.habitat-cfm\.org$/.exec(location.hostname) || [])[1];
  window.HABITAT_RUTA = yo ? R[yo] : location.pathname;
  var de = function (p) { for (var k in R) if (p === R[k] || p + '.html' === R[k]) return k; return ''; };
  if (yo) window.HABITAT_WEB = W;
  // de dónde llega una visita, para el contador anónimo (assets/espacios-pasos.js). Al pasar de una dirección a otra viaja como ?de=
  window.hbOrigen = function (h) { return /^mail\.|outlook|\.live\.com$|com\.google\.android\.gm/.test(h) ? 'mail' : /instagram/.test(h) ? 'instagram' : /facebook|fb\./.test(h) ? 'facebook' : /whatsapp|wa\.me/.test(h) ? 'whatsapp' : /google|bing|duckduckgo/.test(h) ? 'buscador' : /habitat-cfm\.org$/.test(h) ? 'habitat' : h ? 'otra' : 'directo'; };
  var conDe = function (s) { if (/[?&]de=/.test(s)) return s; var h = ''; try { h = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {} return s + (s ? '&' : '?') + 'de=' + window.hbOrigen(h); };
  if (!yo) {
    var ABIERTO = true;
    if (!ABIERTO) return;
    // en la web: cada espacio se abre en su subdominio. Las apps instaladas siguen acá adentro.
    if (!/^(www\.)?habitat-cfm\.org$/.test(location.hostname)) return;
    var app = false; try { app = /[?&]app=1/.test(location.search) || sessionStorage.getItem('habitat:app') === '1' || /HabitatApp\//.test(navigator.userAgent) || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true || /^android-app:/.test(document.referrer); } catch (e) {}
    if (app || window.top !== window) return;
    var va = function (h) { var u; try { u = new URL(h, location.href); } catch (e) { return ''; } if (!/^(www\.)?habitat-cfm\.org$/.test(u.hostname)) return ''; var k = de(u.pathname); return k ? 'https://' + k + '.habitat-cfm.org/' + u.search + u.hash : ''; };
    var aca = de(location.pathname); if (aca) { document.documentElement.style.visibility = 'hidden'; location.replace('https://' + aca + '.habitat-cfm.org/' + conDe(location.search) + location.hash); return; }
    var pasa = function (a) { var n = va(a.getAttribute('href')); if (n) a.href = n; };
    var todos = function () { document.querySelectorAll('a[href*="intimidad"],a[href*="biblioteca"],a[href*="preacheroom"]').forEach(pasa); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', todos); else todos();
    document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (a) pasa(a); }, true);
    return;
  }

  // ---------- en el subdominio ----------
  // las funciones (/api/…) están en la web. Wix no deja pasar x-habitat-auth entre direcciones: va en x-requested-with y src/middleware.ts lo devuelve a su lugar.
  var f0 = window.fetch; window.fetch = function (u, o) {
    if (typeof u !== 'string' || !/^\/api\//.test(u)) return f0.call(window, u, o);
    var h = new Headers(o && o.headers), t = h.get('x-habitat-auth'); if (t) { h.delete('x-habitat-auth'); h.set('x-requested-with', 'habitat ' + t); }
    return f0.call(window, W + u, Object.assign({}, o, { headers: h }));
  };
  // si alguna letra no llegó en la primera carga, se pide de nuevo
  window.addEventListener('load', function () { setTimeout(function () { try { if (!Array.from(document.fonts).some(function (f) { return f.status === 'error'; })) return; document.querySelectorAll('link[href*="fonts.googleapis.com/css"]').forEach(function (l) { var n = l.cloneNode(); n.href = l.href + '&v=2'; n.onload = function () { l.remove(); }; l.after(n); }); } catch (e) {} }, 1500); });
  // los enlaces a este mismo espacio van directo a su parte, sin volver a cargar
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented) return; var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (x) { return; }
    if (u.origin === location.origin && de(u.pathname) === yo && !u.search) a.setAttribute('href', u.hash || '#');
  }, true);

  var bien = function (k) { return /^(habitat:|hb-|pr-|taller-|tsp:lang$)/.test(k); }, KP = 'espacio:pend', LS = window.localStorage, SP = Storage.prototype, pon0 = SP.setItem, saca0 = SP.removeItem, fr = null, listo = false;
  var pend = function () { try { return JSON.parse(LS.getItem(KP)) || {}; } catch (e) { return {}; } }, guarda = function (p) { try { Object.keys(p).length ? pon0.call(LS, KP, JSON.stringify(p)) : saca0.call(LS, KP); } catch (e) {} };
  function manda() { if (!listo || !fr) return; var p = pend(), L = Object.keys(p); if (!L.length) return; var d = {}; L.forEach(function (k) { d[k] = LS.getItem(k); }); fr.contentWindow.postMessage({ espacio: 'pon', d: d, n: p }, W); }
  function cambio(k) { if (!bien(k)) return; var p = pend(); p[k] = (p[k] || 0) + 1; guarda(p); manda(); }
  SP.setItem = function (k, v) { var igual = this === LS && LS.getItem(k) === String(v); pon0.call(this, k, v); if (this === LS && !igual) cambio(String(k)); };
  SP.removeItem = function (k) { var habia = this === LS && LS.getItem(k) != null; saca0.call(this, k); if (habia) cambio(String(k)); };

  // se trae todo al entrar por primera vez en la pestaña y cada vez que se llega desde la web o desde otro espacio (por ejemplo, después de ingresar)
  var primera = true; try { if (sessionStorage.getItem('espacio:ya') === '1') { primera = false; sessionStorage.removeItem('espacio:ya'); } else primera = sessionStorage.getItem('espacio:ok') !== '1' || (/^https:\/\/([a-z]+\.)?habitat-cfm\.org(\/|$)/.test(document.referrer) && document.referrer.indexOf(location.origin) !== 0); } catch (e) {}
  window.HABITAT_ESPERA = primera;
  // mientras no se sepa si en la web hay una cuenta abierta, el cartel de ingreso espera (app/ingreso.js y biblioteca.html). Como mucho, 15 segundos
  var sabe = false, t0 = Date.now(); window.HABITAT_VIENDO = function () { return !sabe && Date.now() - t0 < 15000; };
  // si la cuenta no llegó a tiempo (conexión lenta, o un navegador que no dice de dónde viene la persona), se trae apenas contesta la web. Una vez cada medio minuto, para no recargar sin fin
  var puedeTraer = function () { try { var k = 'espacio:trae', n = Date.now(); if (n - (+sessionStorage.getItem(k) || 0) < 30000) return false; pon0.call(sessionStorage, k, String(n)); return sessionStorage.getItem(k) === String(n); } catch (e) { return false; } };
  var hecho = false, sigue = function () { if (hecho) return; hecho = true; try { pon0.call(sessionStorage, 'espacio:ok', '1'); pon0.call(sessionStorage, 'espacio:ya', '1'); } catch (e) { document.documentElement.style.visibility = ''; return; } location.reload(); };
  window.addEventListener('message', function (e) {
    if (e.origin !== W || !fr || e.source !== fr.contentWindow || !e.data) return; var d = e.data;
    if (d.espacio === 'hola') { if (primera) { var p = pend(), x = {}; Object.keys(p).forEach(function (k) { x[k] = LS.getItem(k); }); fr.contentWindow.postMessage({ espacio: 'todo', d: x }, W); } else { listo = true; manda(); ve(); } }
    // en la web se cerró la sesión, o ingresó otra persona, y esta pestaña no se enteró: se trae todo de nuevo. Con otra persona adentro solo viaja el registro del año, que lleva su dueño
    else if (d.espacio === 'sesion' && d.hay && LS.getItem('habitat:mtok') == null) { if (!puedeTraer()) { sabe = true; return; } primera = true; var p2 = pend(), x2 = {}; delete p2['habitat:mtok']; delete p2['habitat:ses']; Object.keys(p2).forEach(function (k) { x2[k] = LS.getItem(k); }); document.documentElement.style.visibility = 'hidden'; fr.contentWindow.postMessage({ espacio: 'todo', d: x2 }, W); setTimeout(sigue, 6000); }
    else if (d.espacio === 'sesion') { sabe = true; var otra = d.hay && d.ses != null && d.ses !== (LS.getItem('habitat:ses') || ''); if ((!d.hay || otra) && LS.getItem('habitat:mtok') != null) { primera = true; var p1 = pend(), x1 = {}; delete p1['habitat:mtok']; delete p1['habitat:ses']; Object.keys(p1).forEach(function (k) { if (!otra || /^habitat:anio-/.test(k)) x1[k] = LS.getItem(k); }); document.documentElement.style.visibility = 'hidden'; fr.contentWindow.postMessage({ espacio: 'todo', d: x1 }, W); } }
    else if (d.espacio === 'todo') { Object.keys(LS).forEach(function (k) { if (bien(k) && !(k in d.d)) saca0.call(LS, k); }); Object.keys(d.d).forEach(function (k) { if (bien(k)) try { pon0.call(LS, k, d.d[k]); } catch (x) {} }); guarda({}); sigue(); }
    else if (d.espacio === 'ok') { var q = pend(); Object.keys(d.n).forEach(function (k) { if (q[k] === d.n[k]) delete q[k]; }); guarda(q); }
  });
  function ve() { if (listo && fr) fr.contentWindow.postMessage({ espacio: 'sesion' }, W); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) ve(); });
  function puente() { fr = document.createElement('iframe'); fr.src = W + '/puente.html'; fr.hidden = true; fr.title = 'Tu cuenta'; fr.setAttribute('aria-hidden', 'true'); (document.body || document.documentElement).appendChild(fr); }
  if (primera) { try { window.stop(); } catch (e) {} document.documentElement.style.background = '#10251d'; document.documentElement.style.visibility = 'hidden'; puente(); setTimeout(sigue, 6000); }
  else if (document.readyState === 'complete') puente(); else window.addEventListener('load', puente);
})();
