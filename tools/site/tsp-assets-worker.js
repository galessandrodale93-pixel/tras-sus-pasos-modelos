// Tras sus pasos · Worker "tsp-assets" (Cloudflare): sirve los archivos pesados del juego desde R2 (bucket tras-sus-pasos, binding B).
// Si un archivo todavía no está en R2, lo trae una vez de GitHub (rama main), lo guarda en R2 y lo sirve. Con CORS abierto (GET/HEAD).
// Los packs pagos (pasto, árboles, palmeras y animales) viven solo en R2: se sirven desde acá con el candado por dominio y nunca
// se buscan en GitHub. Antes se pedían a la dirección pública r2.dev del bucket, que Cloudflare limita y dejaba descargas colgadas.
const ORIGIN = 'https://raw.githubusercontent.com/galessandrodale93-pixel/tras-sus-pasos-modelos/main/';
const OK_DIR = /^(tex|hd|ph|hero|promo|app\/(sky|voice|flora|lobby|icons|tex))\//;
const R2_SOLO = /^(grass|trees|palms|animals)\//;
/* El código del juego por versión: /j/<commit>/app/game.js. Lo que es texto (js, css, json…) vive en R2 como j/<commit>/…;
   lo pesado (modelos, imágenes, audio) es el mismo de siempre, sin repetir por versión. Con esto el juego no necesita que el repo sea público. */
const J = /^j\/([0-9a-f]{40})\/((?:app|hero|tex|hd|ph)\/[\w\-./]+)$/, J_TEXTO = /\.(m?js|css|json|svg|txt)$/i;
const CT = { js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', txt: 'text/plain; charset=utf-8', json: 'application/json', glb: 'model/gltf-binary', ktx2: 'image/ktx2', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', mp3: 'audio/mpeg', mp4: 'video/mp4', wasm: 'application/wasm', bin: 'application/octet-stream' };
// Candado por dominio: solo responde a pedidos que vienen desde las páginas del juego (Origin o Referer). Así nadie puede
// enlazar ni bajar los modelos pagos desde otro sitio. Para sumar un dominio nuevo, agregarlo a DOMINIOS.
const DOMINIOS = ['headless-tjfrhnexbhw-galessandrodale93-1411.wix-site-host.com', 'habitat-cfm.org', 'www.habitat-cfm.org', 'localhost', '127.0.0.1'];
const CASA = 'tsp-assets.galessandrodale-93.workers.dev'; // las hojas de estilo que salen de acá piden sus imágenes con esta dirección
const deAca = req => { for (const h of ['Origin', 'Referer']) { const v = req.headers.get(h); if (!v) continue; try { const host = new URL(v).hostname; if (DOMINIOS.includes(host) || (host === CASA && h === 'Referer' && /^\/j\//.test(new URL(req.url).pathname))) return true; } catch (e) {} } return false; };
const CORS = { 'Access-Control-Allow-Origin': '*', 'Vary': 'Origin', 'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS', 'Access-Control-Allow-Headers': '*', 'Access-Control-Expose-Headers': 'Content-Length, Content-Type, ETag' };
export default {
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Método no permitido', { status: 405, headers: CORS });
    const url = new URL(req.url), key = decodeURIComponent(url.pathname.slice(1));
    if (key === '' || key === 'salud') return new Response('ok', { headers: CORS });
    /* G207: el actualizador avisa cada actualización terminada (y el instalador cada instalación): se cuenta acá, sin datos de nadie.
       La cuenta queda en descargas/cuenta-<nombre>.txt */
    const cm = /^descargas\/(kh-(actualizado|instalado)-\d+)\.txt$/.exec(key);
    if (cm && req.method === 'GET') {
      const ck = 'descargas/cuenta-' + cm[1] + '.txt';
      let n = 0; try { const o = await env.B.get(ck); if (o) n = parseInt(await o.text(), 10) || 0; } catch (e) {}
      ctx.waitUntil(env.B.put(ck, String(n + 1), { httpMetadata: { contentType: 'text/plain; charset=utf-8' } }));
      return new Response('ok', { headers: { ...CORS, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    /* El juego para la compu (Windows): descarga pública desde descargas/, por partes (Range) para poder retomarla.
       G207: también los .txt de la actualización (kh-ultima.txt, kh-manifiesto.txt), sin caché */
    if (/^descargas\/[\w\-.]+\.(zip|exe|txt)$/.test(key)) {
      const rg = req.headers.get('Range');
      let obj = null;
      try { obj = req.method === 'HEAD' ? await env.B.head(key) : await env.B.get(key, rg ? { range: req.headers } : undefined); } catch (e) { obj = null; }
      if (!obj) return new Response('No encontrado', { status: 404, headers: CORS });
      /* G211: cuenta las descargas que empiezan (sin datos de nadie): el instalador y el zip del juego, solo el pedido que arranca
         desde el principio (sin Range o desde el byte 0); los pedidos por partes del actualizador y las reanudaciones no cuentan */
      if (req.method === 'GET' && (key === 'descargas/Kids-and-Hero-Instalador.exe' || key === 'descargas/KidsHero_TrasSusPasos.zip') && (!rg || /^bytes=0-/.test(rg))) {
        const ck = 'descargas/cuenta-' + (key.endsWith('.exe') ? 'kh-bajada-instalador' : 'kh-bajada-zip') + '.txt';
        ctx.waitUntil((async () => { let n = 0; try { const o = await env.B.get(ck); if (o) n = parseInt(await o.text(), 10) || 0; } catch (e) {} await env.B.put(ck, String(n + 1), { httpMetadata: { contentType: 'text/plain; charset=utf-8' } }); })());
      }
      const txt = key.endsWith('.txt');
      const hz = txt ? { ...CORS, 'Content-Type': 'text/plain; charset=utf-8', 'Accept-Ranges': 'bytes', 'ETag': obj.httpEtag, 'Cache-Control': 'no-cache, max-age=0' }
        : { ...CORS, 'Content-Type': key.endsWith('.exe') ? 'application/octet-stream' : 'application/zip', 'Content-Disposition': 'attachment; filename="' + key.split('/').pop() + '"', 'Accept-Ranges': 'bytes', 'ETag': obj.httpEtag, 'Cache-Control': 'public, max-age=300' };
      if (req.method === 'HEAD') { hz['Content-Length'] = String(obj.size); return new Response(null, { headers: hz }); }
      if (rg && obj.range && obj.range.length !== undefined && obj.range.length < obj.size) {
        const o = obj.range.offset || 0, l = obj.range.length;
        hz['Content-Range'] = 'bytes ' + o + '-' + (o + l - 1) + '/' + obj.size; hz['Content-Length'] = String(l);
        return new Response(obj.body, { status: 206, headers: hz });
      }
      hz['Content-Length'] = String(obj.size);
      return new Response(obj.body, { headers: hz });
    }
    if (!deAca(req)) return new Response('No autorizado', { status: 403, headers: CORS });
    const ext = key.split('.').pop().toLowerCase(), ct = CT[ext];
    const j = J.exec(key);
    if (j) {
      if (!ct || key.includes('..')) return new Response('No encontrado', { status: 404, headers: CORS });
      const texto = J_TEXTO.test(j[2]), k = texto ? key : j[2];
      const hj = { ...CORS, 'Content-Type': ct, 'Cache-Control': texto ? 'public, max-age=31536000, immutable' : 'public, max-age=604800' };
      const o = await env.B.get(k);
      if (o) { hj['ETag'] = o.httpEtag; hj['Content-Length'] = String(o.size); hj['X-TSP'] = 'r2'; return new Response(req.method === 'HEAD' ? null : o.body, { headers: hj }); }
      return new Response('No encontrado', { status: 404, headers: CORS });
    }
    /* la música del juego, por partes (Range): sin eso el iPhone no la reproduce */
    if (/^app\/music\/[\w\-]+\.mp3$/.test(key) || /^biblia-audio\/bll\/\d{1,2}-\d{1,3}\.m4a$/.test(key)) { // también la Biblia en audio de la biblioteca
      const rg = req.headers.get('Range'); let o = null;
      try { o = req.method === 'HEAD' ? await env.B.head(key) : await env.B.get(key, rg ? { range: req.headers } : undefined); } catch (e) { o = null; }
      if (!o) return new Response('No encontrado', { status: 404, headers: CORS });
      const hm = { ...CORS, 'Access-Control-Expose-Headers': 'Content-Length, Content-Type, Content-Range, ETag', 'Content-Type': ext === 'm4a' ? 'audio/mp4' : 'audio/mpeg', 'Accept-Ranges': 'bytes', 'ETag': o.httpEtag, 'Cache-Control': 'public, max-age=2592000', 'X-TSP': 'r2' };
      if (req.method === 'HEAD') { hm['Content-Length'] = String(o.size); return new Response(null, { headers: hm }); }
      /* el navegador pide «bytes=0-» al empezar: también se contesta 206, que es lo que espera el iPhone */
      if (rg && o.range) {
        const d = o.range.suffix ? Math.max(0, o.size - o.range.suffix) : o.range.offset || 0, l = o.range.length !== undefined ? o.range.length : o.size - d;
        hm['Content-Range'] = 'bytes ' + d + '-' + (d + l - 1) + '/' + o.size; hm['Content-Length'] = String(l);
        return new Response(o.body, { status: 206, headers: hm });
      }
      hm['Content-Length'] = String(o.size); return new Response(o.body, { headers: hm });
    }
    const solo = R2_SOLO.test(key);
    if (!ct || key.includes('..') || /\.(m?js|css|svg|txt)$/i.test(key) || (solo ? !/^[\w\-./ ()]+$/.test(key) : !OK_DIR.test(key) || ext === 'json' || !/^[\w\-./]+$/.test(key))) return new Response('No encontrado', { status: 404, headers: CORS });
    /* los manifiestos de los packs cambian cuando se suben modelos nuevos: se guardan poco tiempo */
    const hd = { ...CORS, 'Content-Type': ct, 'Cache-Control': ext === 'json' ? 'public, max-age=300' : 'public, max-age=604800' };
    const obj = await env.B.get(key);
    if (obj) { hd['ETag'] = obj.httpEtag; hd['Content-Length'] = String(obj.size); hd['X-TSP'] = 'r2'; return new Response(req.method === 'HEAD' ? null : obj.body, { headers: hd }); }
    if (solo) return new Response('No encontrado', { status: 404, headers: CORS });
    const r = await fetch(ORIGIN + key, { cf: { cacheTtl: 3600 } });
    if (!r.ok) return new Response('No encontrado', { status: 404, headers: CORS });
    const buf = await r.arrayBuffer();
    ctx.waitUntil(env.B.put(key, buf, { httpMetadata: { contentType: ct } }));
    hd['Content-Length'] = String(buf.byteLength); hd['X-TSP'] = 'github';
    return new Response(req.method === 'HEAD' ? null : buf, { headers: hd });
  }
};
