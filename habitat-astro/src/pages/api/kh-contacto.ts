// Kids & Hero · Los datos de contacto de cada cuenta (nombre, mail y WhatsApp de una persona adulta). Ni Google ni Facebook dan
// el celular con el ingreso común, así que se pide una sola vez después de entrar.
// La cuenta sale siempre de la sesión: x-habitat-auth (la web) o x-kh-compu (el juego de la compu). Nadie ve ni cambia los datos de otra.
// GET  → { falta, nombre, mail }   (mail: false si la cuenta no trae uno y hay que pedirlo)
// POST { nombre, celular, mail?, rama, novedades, permiso } → { ok } o { error, msg }
import type { APIRoute } from "astro";
import { compuDe } from "../../lib/khCompu";
import { q, guardar } from "../../lib/sem";
import { celular, mail } from "../../lib/contacto";

const COL = "KhContactos";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, x-habitat-auth, x-kh-compu" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS } });

async function quien(request: Request) {
  const c = await compuDe(request);
  if (c) return { id: c.socio, mail: mail(c.email), nombre: "", desde: "compu" };
  const tk = request.headers.get("x-habitat-auth");
  if (!tk) return null;
  const r = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: tk } });
  if (!r.ok) return null;
  const m = ((await r.json()).member || {}) as Record<string, any>;
  return m.id ? { id: String(m.id), mail: mail(m.loginEmail), nombre: String((m.contact || {}).firstName || "").slice(0, 60), desde: "web" } : null;
}
const fila = async (id: string) => ((await q(COL).eq("_id", id).limit(1).find()).items[0] || null) as Record<string, any> | null;

export const OPTIONS: APIRoute = async () => new Response(null, { status: 204, headers: CORS });

export const GET: APIRoute = async ({ request }) => {
  try {
    const yo = await quien(request);
    if (!yo) return json({ error: "cuenta" }, 401);
    const f = await fila(yo.id);
    return json({ falta: !(f && f.celular && f.email), nombre: String((f && f.title) || yo.nombre || ""), mail: !!(yo.mail || (f && f.email)) });
  } catch (e) { console.error("kh-contacto", e); return json({ error: "servidor" }, 500); }
};

export const POST: APIRoute = async ({ request }) => {
  let x: Record<string, any> = {};
  try { x = JSON.parse((await request.text()).slice(0, 4000)) || {}; } catch { return json({ error: "datos", msg: "Revisá los datos y probá de nuevo." }, 400); }
  try {
    const yo = await quien(request);
    if (!yo) return json({ error: "cuenta", msg: "Tu sesión venció. Volvé a entrar con tu cuenta." }, 401);
    const nombre = String(x.nombre || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 60), cel = celular(x.celular), ya = await fila(yo.id);
    const email = yo.mail || mail(x.mail) || String((ya && ya.email) || "");
    if (nombre.length < 2) return json({ error: "nombre", msg: "Escribí el nombre de la persona adulta." }, 400);
    if (!cel) return json({ error: "celular", msg: "Revisá el celular: va con código de área, por ejemplo 11 2345 6789." }, 400);
    if (!email) return json({ error: "mail", msg: "Escribí un mail válido." }, 400);
    if (x.permiso !== true) return json({ error: "permiso", msg: "Falta marcar la casilla de permiso." }, 400);
    const hoy = new Date().toISOString();
    await guardar(COL, { ...(ya || {}), _id: yo.id, title: nombre, email, celular: cel, rama: x.rama === "kids" ? "kids" : "hero", novedades: x.novedades === true, permiso: hoy, desde: yo.desde, alta: String((ya && ya.alta) || hoy), ult: hoy });
    return json({ ok: true });
  } catch (e) { console.error("kh-contacto", e); return json({ error: "servidor", msg: "No pudimos guardar los datos. Probá de nuevo en un ratito." }, 500); }
};
