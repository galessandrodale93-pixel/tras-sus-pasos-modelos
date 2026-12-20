/* App de Habitat: guarda las pantallas principales para abrir rápido y funcionar sin internet.
   Solo se registra cuando la web se usa como app (assets/app/modo.js). El juego tiene el suyo (tsp-sw.js, alcance /jugar).
   Nunca toca /api/ ni a Wix: los datos del alumno van siempre directo a la red. */
const V = 'habitat-app-v1', B = 'habitat-biblia-v1';
const BASE = ['/app.html', '/sin-conexion.html', '/assets/site.css', '/assets/campus.css', '/assets/app/app.css', '/assets/app/modo.css', '/assets/app/app.js', '/assets/app/modo.js', '/assets/app/orar.js', '/assets/app/tiempo.js', '/assets/auth.js', '/assets/campus-data.js', '/assets/campus-extra.js', '/assets/app/icono-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => /^habitat-app-/.test(k) && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) {
    // tipografías
    if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(caches.open(V).then(async c => { const h = await c.match(r); if (h) return h; const n = await fetch(r); if (n.ok || n.type === 'opaque') c.put(r, n.clone()); return n; }));
    return;
  }
  if (/^\/(api|kh|jugar|_)/.test(u.pathname)) return;
  // la Biblia queda guardada a medida que se lee
  if (/^\/assets\/biblia\//.test(u.pathname)) { e.respondWith(caches.open(B).then(async c => { const h = await c.match(u.pathname); if (h) return h; const n = await fetch(r); if (n.ok) c.put(u.pathname, n.clone()); return n; })); return; }
  // pantallas: primero la red (siempre lo último) y, sin internet, lo guardado
  if (r.mode === 'navigate') {
    if (!/^\/(app|biblia)(\.html)?$/.test(u.pathname)) { e.respondWith(fetch(r).catch(() => caches.match('/sin-conexion.html'))); return; }
    const k = u.pathname.replace(/(\.html)?$/, '.html');
    e.respondWith(fetch(r).then(n => { if (n.ok && !n.redirected) { const cp = n.clone(); caches.open(V).then(c => c.put(k, cp)); } return n; }).catch(async () => (await caches.match(k)) || caches.match('/sin-conexion.html')));
    return;
  }
  if (/\.(css|js|png|webp|jpg|svg|webmanifest)$/.test(u.pathname)) e.respondWith(fetch(r).then(n => { if (n.ok) { const cp = n.clone(); caches.open(V).then(c => c.put(u.pathname, cp)); } return n; }).catch(() => caches.match(u.pathname).then(h => h || Response.error())));
});
