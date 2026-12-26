// Pase Kids & Hero. Lo llama el juego (otro dominio, por eso CORS abierto):
// GET  ?u=<socio>&p=<personaje>          → { activo, cupo, usados } o { activo: false, lleno: true, cupo } si el pase ya tiene todos sus jugadores
// POST { accion: "iniciar", u, prueba, tipo } (tipo: "individual" o "familia") → { url } del checkout de Mercado Pago (prueba: plan de $50)
// POST { accion: "vincular", u, e, pid, rama } al volver del checkout → { activo }
// POST { accion: "cancelar-prueba", pid }  → cancela una suscripción del plan de prueba ($50); las del plan real no
import type { APIRoute } from "astro";
import { iniciar, vincular, estado, cancelarPrueba, esTipo } from "../../lib/kh";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
const res = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS } });

export const OPTIONS: APIRoute = async () => new Response(null, { status: 204, headers: CORS });
export const GET: APIRoute = async ({ url }) => {
  try { const p = String(url.searchParams.get("p") || ""); return res(await estado(String(url.searchParams.get("u") || "").slice(0, 80), /^[\w-]{8,60}$/.test(p) ? p : "")); }
  catch (e) { console.error("kh estado", e); return res({ activo: false, error: "estado" }, 500); }
};
export const POST: APIRoute = async ({ request }) => {
  let b: Record<string, unknown> = {};
  try { b = await request.json(); } catch { /* vacío */ }
  try {
    if (b.accion === "iniciar") return res(await iniciar(String(b.u || "").slice(0, 80), b.prueba === true, esTipo(b.tipo) ? b.tipo : "familia"));
    if (b.accion === "cancelar-prueba") return res(await cancelarPrueba(String(b.pid || "")));
    if (b.accion === "vincular") return res(await vincular(String(b.u || "").slice(0, 80), String(b.e || "").slice(0, 120), String(b.pid || ""), String(b.rama || "")));
    return res({ error: "accion" }, 400);
  } catch (e) { console.error("kh", e); return res({ error: String((e as Error).message || e) }, 400); }
};
