// Kids & Hero · Fin del tramo gratis para quien llegó desde la app de Habitat.
// Las tiendas no dejan mostrar en ese camino precios ni dónde se paga: el juego avisa que terminó y el enlace para seguir va por mail.
// La cuenta y el correo salen siempre de la sesión (x-habitat-auth), nunca de lo que manda el juego, y el correo tiene que estar confirmado.
// Un mail por semana y tres en total por cuenta. Se anota en KhPases, fila «mail-<socio>».
// POST { perfil, rama } → { ok, ya? } · { activo: true } si la cuenta ya tiene el pase · { error }
import type { APIRoute } from "astro";
import { q, guardar } from "../../lib/sem";
import { mail as correo } from "../../lib/contacto";
import { mail as mandar } from "../../lib/ins";
import { estado, PASES } from "../../lib/kh";

const COL = "KhPases", SEMANA = 7 * 864e5, TOPE = 3;
export const ENLACE = "https://www.habitat-cfm.org/jugar.html?app=web";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, x-habitat-auth" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS } });
const plata = (n: number) => "$" + String(n).replace(/\B(?=(\d{3})+$)/g, ".");

export const OPTIONS: APIRoute = async () => new Response(null, { status: 204, headers: CORS });
export const POST: APIRoute = async ({ request }) => {
  let x: Record<string, unknown> = {};
  try { x = JSON.parse((await request.text()).slice(0, 1000)) || {}; } catch { return json({ error: "datos" }, 400); }
  try {
    const tk = request.headers.get("x-habitat-auth");
    if (!tk) return json({ error: "cuenta" }, 401);
    const r = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: tk } });
    if (!r.ok) return json({ error: "cuenta" }, 401);
    const m = ((await r.json()).member || {}) as Record<string, any>, socio = String(m.id || "");
    if (!socio) return json({ error: "cuenta" }, 401);
    const perfil = /^[\w-]{8,60}$/.test(String(x.perfil || "")) ? String(x.perfil) : "";
    const pf = perfil ? (((await q("Perfiles").eq("_id", perfil).limit(1).find()).items[0] || null) as Record<string, unknown> | null) : null;
    if (!pf || pf._owner !== socio) return json({ error: "perfil" }, 403);
    if ((await estado(socio, perfil)).activo) return json({ activo: true });
    const a = m.loginEmailVerified === false ? "" : correo(m.loginEmail);
    if (!a) return json({ error: "correo" }, 409);
    const id = "mail-" + socio, f = ((await q(COL).eq("_id", id).limit(1).find()).items[0] || {}) as { alta?: string; revisado?: string; perfiles?: string };
    const van = Number(f.perfiles) || 0;
    if (van >= TOPE || (van && Date.now() - Date.parse(f.revisado || "") < SEMANA)) return json({ ok: true, ya: true });
    const kids = x.rama !== "hero";
    const ok = await mandar(a, "Kids & Hero: así sigue la aventura", kids ? "La aventura sigue" : "Tu camino sigue", [
      kids ? "¡Hola! En tu cuenta hay un personaje que ya recorrió toda la parte gratis de Kids & Hero. Su avance y sus puntos quedaron guardados." : "¡Hola! Ya recorriste toda la parte gratis de Kids & Hero. Tu avance, tu nivel y tus puntos quedaron guardados.",
      `Para seguir hay un pase por mes, sin permanencia: Individual, ${plata(PASES.individual.precio)} para ${PASES.individual.cupo} jugador, o Familia, ${plata(PASES.familia.precio)} para hasta ${PASES.familia.cupo} jugadores.`,
      "Entrá con esta misma cuenta desde el botón, elegí el personaje y activá el pase. Se sigue justo donde quedó.",
      ...(kids ? ["El pase lo activa una persona adulta."] : []),
    ], ["Seguir la aventura", ENLACE]);
    if (!ok) return json({ error: "mail" }, 502); // no se anota: la próxima vez que aparezca el cartel se vuelve a intentar
    const hoy = new Date().toISOString();
    await guardar(COL, { _id: id, title: "mail:" + socio, estado: "mail", perfiles: String(van + 1), alta: f.alta || hoy, revisado: hoy });
    return json({ ok: true });
  } catch (e) { console.error("kh-sigue", e); return json({ error: "servidor" }, 500); }
};
