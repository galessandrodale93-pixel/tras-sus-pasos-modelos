// Progreso de cada personaje de Kids & Hero para el panel de tutores.
// POST (lo manda el juego desde su dominio, por eso CORS abierto; viene como text/plain):
//   { perfil, socio, email, apodo, rama, edad, campus, tester } → guarda el progreso en KhJugadores
//   y respeta lo que carga el equipo (pareja de tutores, WhatsApp de la familia, nota y la última afirmación).
import type { APIRoute } from "astro";
import { q, guardar } from "../../lib/sem";
import { campusLimpio, texto as s, numero as n } from "../../lib/jugador";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS } });

export const OPTIONS: APIRoute = async () => new Response(null, { status: 204, headers: CORS });

export const POST: APIRoute = async ({ request }) => {
  let x: Record<string, unknown> = {};
  try { x = JSON.parse((await request.text()).slice(0, 30000)); } catch { return json({ error: "datos" }, 400); }
  const id = s(x.perfil, 60), socio = s(x.socio, 60);
  if (!/^[a-zA-Z0-9-]{8,60}$/.test(id) || !/^[a-zA-Z0-9-]{8,60}$/.test(socio)) return json({ error: "perfil" }, 400);
  const c = campusLimpio(x.campus), mail = s(x.email, 120).toLowerCase();
  try {
    // el personaje tiene que existir y ser de esa cuenta (el dueño lo pone Wix al crearlo)
    const pf = (await q("Perfiles").eq("_id", id).limit(1).find()).items[0] as Record<string, unknown> | undefined;
    if (!pf || pf._owner !== socio) return json({ error: "perfil" }, 403);
    const cur = ((await q("KhJugadores").eq("_id", id).limit(1).find()).items[0] || {}) as Record<string, unknown>;
    const it = {
      ...cur, _id: id, title: s(x.apodo, 40) || String(cur.title || "Jugador"), socio, email: (/^[^\s@"']+@[^\s@"']+\.[^\s@"']+$/.test(mail) ? mail : "") || String(cur.email || ""),
      rama: x.rama === "hero" ? "hero" : "kids", edad: n(x.edad, 99), tester: x.tester === true,
      nivel: c.nivel, horas: c.horas, etapas: c.etapas, puntos: c.puntos,
      campus: JSON.stringify(c), ult: new Date().toISOString(), alta: String(cur.alta || new Date().toISOString()),
    };
    const { _createdDate, _updatedDate, _owner, ...limpio } = it as Record<string, unknown>;
    await guardar("KhJugadores", limpio);
    return json({ ok: true });
  } catch (e) { console.error("kh-jugador", e); return json({ error: "guardar" }, 500); }
};
