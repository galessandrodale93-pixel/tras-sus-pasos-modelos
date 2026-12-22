// Votación del equipo: a quiénes de los estudiantes sumamos.
// Cada persona del equipo (link personal ?k= o su cuenta):  GET  ·  POST { k, ids: [1..3] }
// Dirección:  GET ?admin=1  → solo totales (el voto es anónimo)
import type { APIRoute } from "astro";
import { emailDe } from "../../lib/profe";
import { q } from "../../lib/sem";
import { plantel, type Ficha } from "../../lib/equipoFin";
import { abierta, candidatos, CRITERIOS, elegidosDe, miVoto, resultados, votar, vuelta } from "../../lib/equipoVoto";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const s = (v: unknown, max = 300) => (typeof v === "string" ? v : v == null ? "" : String(v)).replace(/[\u0000-\u001f]/g, "").trim().slice(0, max);
const hoy = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);

async function quien(request: Request, k: string, L: Ficha[]) {
  if (k) return L.find((f) => f.clave === k);
  const me = await emailDe(request);
  return me.email ? L.find((f) => f.email === me.email) : undefined;
}
async function esDir(request: Request) {
  const me = await emailDe(request);
  if (!me.email) return false;
  const t = (await q("TutTutores").eq("email", me.email).limit(1).find()).items[0] as { rol?: string } | undefined;
  return !!t && t.rol === "director";
}

export const GET: APIRoute = async ({ request, url }) => {
  try {
    const [P, V] = await Promise.all([plantel(), vuelta()]), L = P.filter((f) => f.activo !== "no");
    if (url.searchParams.get("admin") === "1") {
      if (!(await esDir(request))) return json({ error: "Esto lo ve la dirección." }, 403);
      return json({ equipo: L.length, vuelta: V.n, hasta: V.hasta, abierta: abierta(hoy(), V), ...(await resultados(V.n)), anterior: V.n === 2 ? await resultados(1) : undefined });
    }
    const yo = await quien(request, s(url.searchParams.get("k"), 40), L);
    if (!yo) return json({ error: request.headers.get("x-habitat-auth") ? "Tu cuenta no figura en el equipo. Pedile el link a la dirección." : "Este link no es válido. Pedile uno nuevo a la dirección." }, 404);
    const [cs, v] = await Promise.all([candidatos(V.ids), miVoto(yo._id, V.n)]);
    const ids = new Set(cs.map((c) => c.id));
    return json({
      nombre: String(yo.title || "").split(/\s+/)[0],
      criterios: CRITERIOS, max: V.max, hasta: V.hasta, abierta: abierta(hoy(), V), vuelta: V.n, ya: V.ya, motivo: V.motivo,
      candidatos: cs,
      elegidos: elegidosDe(v).filter((id) => ids.has(id)),
    });
  } catch (err) {
    console.error("equipo-voto GET", err);
    return json({ error: "No pudimos cargar la votación." }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    let x: Record<string, unknown> = {};
    try { x = await request.json(); } catch { /* vacío */ }
    const L = (await plantel()).filter((f) => f.activo !== "no");
    const yo = await quien(request, s(x.k, 40), L);
    if (!yo) return json({ error: "No pudimos reconocerte. Abrí el link que te llegó por mail." }, 404);
    const V = await vuelta();
    if (!abierta(hoy(), V)) return json({ error: "La votación ya cerró. ¡Gracias!" }, 400);
    const ok = new Set((await candidatos(V.ids)).map((c) => c.id));
    const raw = Array.isArray(x.ids) ? x.ids : [];
    const ids = Array.from(new Set(raw.map((v) => s(v, 80)).filter((id) => ok.has(id)))).slice(0, V.max);
    if (!ids.length) return json({ error: "Elegí al menos una persona." }, 400);
    if (V.n === 2 && ids.length !== V.max) return json({ error: `Elegí ${V.max} personas.` }, 400);
    const anio = hoy().slice(0, 4);
    await votar(yo._id, ids, anio, V.n);
    return json({ ok: true, elegidos: ids });
  } catch (err) {
    console.error("equipo-voto POST", err);
    return json({ error: "No pudimos guardar tu voto. Probá de nuevo." }, 500);
  }
};
