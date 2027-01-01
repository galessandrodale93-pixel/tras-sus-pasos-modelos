/* App de Habitat: guarda las pantallas principales para abrir rápido y funcionar sin internet.
   Solo se registra cuando la web se usa como app (assets/app/modo.js). El juego tiene el suyo (tsp-sw.js, alcance /jugar).
   Nunca toca /api/ ni a Wix: los datos del alumno van siempre directo a la red. */
const V = 'habitat-app-v36', B = 'habitat-biblia-v1';
const BASE = ['/index.html', '/intimidad.html', '/biblia.html', '/mi-anio.html', '/sin-conexion.html', '/assets/site.css', '/assets/campus.css', '/assets/site.js', '/assets/i18n-web.js', '/assets/auth.js', '/assets/auth.js?v=5', '/assets/campus-extra.js', '/assets/app/modo.css', '/assets/app/modo.js', '/assets/app/intimidad.css', '/assets/app/diario.js', '/assets/app/por-habitat.js', '/assets/app/recorrido.js', '/assets/app/intimidad.js', '/assets/app/tiempo.js', '/assets/app/devocionales.js', '/assets/app/devocional.js', '/assets/app/orar.js', '/assets/app/cuenta.js', '/assets/app/nube.js', '/assets/app/avisos.js', '/assets/app/orar-zona.js', '/assets/anio.js', '/assets/app/mi-anio.js', '/assets/app/insignias.js', '/assets/app/insignias.css', '/assets/app/mi-anio.css', '/assets/app/mi-anio-alba.webp', '/assets/app/ingreso.js', '/comunidad.html', '/assets/app/comunidad.css', '/assets/app/comunidad.js', '/assets/app/llamada.js', '/assets/app/chat-mas.js', '/assets/app/stickers.js', '/assets/app/qr.js', '/assets/app/marcas.js', '/assets/app/marcas.css', '/assets/app/icono-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => /^habitat-app-/.test(k) && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) {
    // tipografías y fotos de la web
    if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || (u.hostname === 'static.wixstatic.com' && r.destination === 'image')) e.respondWith(caches.open(V).then(async c => { const h = await c.match(r); if (h) return h; const n = await fetch(r); if (n.ok || n.type === 'opaque') c.put(r, n.clone()); return n; }));
    return;
  }
  if (/^\/(api|kh|jugar|_)/.test(u.pathname)) return;
  // la Biblia queda guardada a medida que se lee
  if (/^\/assets\/biblia\//.test(u.pathname)) { e.respondWith(caches.open(B).then(async c => { const h = await c.match(u.pathname); if (h) return h; const n = await fetch(r); if (n.ok) c.put(u.pathname, n.clone()); return n; })); return; }
  // pantallas: primero la red (siempre lo último) y, sin internet, lo guardado
  if (r.mode === 'navigate') {
    if (!/^\/(index|intimidad|biblia|comunidad|mi-anio)?(\.html)?$/.test(u.pathname)) { e.respondWith(fetch(r).catch(() => caches.match('/sin-conexion.html'))); return; }
    const k = u.pathname === '/' ? '/index.html' : u.pathname.replace(/(\.html)?$/, '.html');
    e.respondWith(fetch(r).then(n => { if (n.ok && !n.redirected) { const cp = n.clone(); caches.open(V).then(c => c.put(k, cp)); } return n; }).catch(async () => (await caches.match(k)) || caches.match('/sin-conexion.html')));
    return;
  }
  if (/\.(css|js|png|webp|jpg|svg|webmanifest)$/.test(u.pathname)) e.respondWith(fetch(r).then(n => { if (n.ok) { const cp = n.clone(); caches.open(V).then(c => c.put(u.pathname, cp)); } return n; }).catch(() => caches.match(u.pathname).then(h => h || Response.error())));
});

// avisos: hora de orar, meta, clases y Comunidad (los manda habitat-comunidad)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) { d = { t: 'Habitat', b: e.data ? e.data.text() : '' }; }
  e.waitUntil(Promise.all([self.registration.showNotification(d.t || 'Habitat', { body: d.b || '', icon: '/assets/app/icono-192.png', badge: '/assets/app/aviso.png', tag: d.k || undefined, renotify: !!d.k, data: { u: d.u || '/index.html?app=1' }, requireInteraction: !!d.ll, vibrate: d.ll ? [500, 300, 500, 300, 500] : [120] }), self.navigator.setAppBadge && /^c[dg]/.test(d.k || '') ? self.navigator.setAppBadge().catch(() => {}) : null]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = new URL(e.notification.data.u, location.origin); if (u.origin !== location.origin) return;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async L => { const c = L.find(x => new URL(x.url).pathname === u.pathname) || L.find(x => !/^\/(jugar|kh)/.test(new URL(x.url).pathname)); if (c) { try { await c.focus(); await c.navigate(u.href); return; } catch (x) {} } return self.clients.openWindow(u.href); }));
});
