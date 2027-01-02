// El logo y la foto que subió una iglesia. ?i=<enlace>&q=logo|foto&v=<versión>: al cambiar la imagen cambia la versión, por eso se puede guardar en el teléfono.
import type { APIRoute } from "astro";
import { fotoDe } from "../../lib/iglesias";
export const GET: APIRoute = async ({ request }) => {
  const u = new URL(request.url), m = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(await fotoDe(u.searchParams.get("i") || "", u.searchParams.get("q") || "").catch(() => ""));
  if (!m) return new Response("", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0)), { headers: { "Content-Type": m[1], "Cache-Control": "public, max-age=2592000", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" } });
};
