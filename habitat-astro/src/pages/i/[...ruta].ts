// La página que abre el QR de una iglesia: /i/<enlace>, y su plan de lectura en /i/<enlace>/plan. Lleva el nombre de la iglesia y no nombra a Habitat.
// Sale con lo público ya adentro, para que abra rápido; lo de cada persona (pedidos, luces, charla) lo pide después la pantalla con su cuenta.
import type { APIRoute } from "astro";
import { iglesiaDe, publica } from "../../lib/iglesias";
import { cascara, sinPagina } from "../../lib/iglesiasPagina";
const html = (b: string, status = 200) => new Response(b, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "same-origin", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN" } });
export const GET: APIRoute = async ({ params }) => {
  const [id, que, mas] = String(params.ruta || "").toLowerCase().split("/").filter(Boolean);
  if (mas || (que && que !== "plan")) return html(sinPagina(), 404);
  const f = await iglesiaDe(id); if (!f || f.estado === "cerrada") return html(sinPagina(), 404);
  // todavía sin abrir (o frenada): no sale ni el nombre. Su pastor la ve igual, porque la pantalla la pide con su cuenta
  return html(cascara(que === "plan" ? "plan" : "pagina", f._id, f.estado === "publica" ? await publica(f) : null));
};
