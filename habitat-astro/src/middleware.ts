// Los tres subdominios de Heaven Rooms usan las mismas funciones que la web (/api/…).
import { defineMiddleware } from "astro:middleware";

const DE = /^https:\/\/(deeperoom|everoom|preacheroom)\.habitat-cfm\.org$/;
export const onRequest = defineMiddleware(async (ctx, next) => {
  const o = ctx.request.headers.get("origin") || "";
  if (!DE.test(o) || !ctx.url.pathname.startsWith("/api/")) return next();
  const h = { "Access-Control-Allow-Origin": o, "Vary": "Origin", "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization, x-habitat-auth", "Access-Control-Max-Age": "86400" };
  if (ctx.request.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
  // Wix no deja pasar x-habitat-auth desde otra dirección: llega en x-requested-with (assets/espacios.js) y acá vuelve a su lugar
  const pase = /^habitat (.+)$/.exec(ctx.request.headers.get("x-requested-with") || "")?.[1];
  if (pase) { const c = new Headers(ctx.request.headers); c.set("x-habitat-auth", pase); c.delete("x-requested-with"); Object.defineProperty(ctx.request, "headers", { value: c, configurable: true }); }
  const r = await next(), n = new Response(r.body, r);
  for (const [k, v] of Object.entries(h)) n.headers.set(k, v);
  return n;
});
