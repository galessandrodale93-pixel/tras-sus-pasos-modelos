// Devocionales que escribe el equipo de Habitat (los de base están en /assets/app/devocionales.js).
// GET                → públicos: { dias: { "AAAA-MM-DD": {t,r,p,v,x,q,o,h,a} } } de los últimos 28 días hasta mañana
// GET ?panel=1       → con x-habitat-auth del equipo: { yo, dirige, lista }
// POST { op, ... }   → guardar (borrador o para revisar), publicar, borrar
// Escribe cualquiera del equipo (tutores, profes y voluntarios); publica la dirección. Colección «AppDevocionales» (solo administrador).
import type { APIRoute } from "astro";
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { q, guardar, hoyAR } from "../../lib/sem";
import { correoEquipo } from "../../lib/cuenta";

const rem = auth.elevate(items.remove);
const COL = "AppDevocionales";
const json = (b: unknown, status = 200, cache = "no-store") => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": cache } });
const s = (v: unknown, max = 300) => (typeof v === "string" ? v : v == null ? "" : String(v)).replace(/\r/g, "").trim().slice(0, max);
const DIA = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const esDia = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d + "T12:00:00Z")) && DIA(d, 0) === d;
type Dev = { _id: string; title?: string; fecha?: string; estado?: string; datos?: string; autor?: string; email?: string; publicadoPor?: string };

async function quien(request: Request) {
  const tk = request.headers.get("x-habitat-auth");
  if (!tk) return null;
  const mr = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: tk } });
  if (!mr.ok) return null;
  const email = correoEquipo((await mr.json()).member);
  if (!email) return null;
  const suyo = (x: { email?: string }) => String(x.email || "").toLowerCase().split(/[,;\s]+/).includes(email);
  const [t, v, p] = await Promise.all([q("TutTutores").eq("email", email).limit(1).find(), q("VolVoluntarios").contains("email", email).limit(10).find(), q("Profes").contains("email", email).limit(10).find()]);
  const tu = t.items[0] as { title?: string; rol?: string; org?: boolean; activo?: unknown } | undefined;
  const vo = (v.items as { title?: string; email?: string; activo?: boolean }[]).find((x) => x.activo !== false && suyo(x));
  const pr = (p.items as { title?: string; email?: string; activo?: string }[]).find((x) => x.activo !== "no" && suyo(x));
  const quienEs = tu || vo || pr;
  return quienEs ? { email, nombre: String(quienEs.title || ""), dirige: !!tu && (tu.rol === "director" || !!tu.org) } : null;
}
const datosDe = (d: Dev) => { try { return JSON.parse(d.datos || "{}") as Record<string, unknown>; } catch { return {}; } };
const uno = async (id: string) => (id ? ((await q(COL).eq("_id", id).limit(1).find()).items[0] as Dev | undefined) : undefined);

export const GET: APIRoute = async ({ request }) => {
  try {
    const hoy = hoyAR();
    if (!new URL(request.url).searchParams.get("panel")) {
      const L = (await q(COL).eq("estado", "publicado").ge("fecha", DIA(hoy, -28)).le("fecha", DIA(hoy, 1)).limit(100).find()).items as Dev[];
      return json({ dias: Object.fromEntries(L.map((d) => [d.fecha, { ...datosDe(d), t: d.title, a: d.autor || "" }])) }, 200, "public, max-age=300");
    }
    const yo = await quien(request);
    if (!yo) return json({ error: "Esta página es del equipo de Habitat." }, 403);
    const L = (await q(COL).ge("fecha", DIA(hoy, -28)).ascending("fecha").limit(500).find()).items as Dev[];
    // los borradores ajenos no se muestran; la dirección ve los que están para revisar
    const ve = L.filter((d) => d.estado === "publicado" || d.email === yo.email || (yo.dirige && d.estado === "revisar"));
    return json({ yo: yo.nombre, dirige: yo.dirige, hoy, lista: ve.map((d) => ({ id: d._id, fecha: d.fecha, estado: d.estado, t: d.title, a: d.autor || "", mio: d.email === yo.email, ...datosDe(d) })) });
  } catch (e) { console.error("devocional GET", e); return json({ error: "No pudimos cargar los devocionales." }, 500); }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const yo = await quien(request);
    if (!yo) return json({ error: "Esta página es del equipo de Habitat." }, 403);
    let x: Record<string, unknown> = {};
    try { x = JSON.parse((await request.text()).slice(0, 20000)); } catch { return json({ error: "No llegaron los datos." }, 400); }
    const op = s(x.op, 20), id = s(x.id, 60), cur = await uno(id);
    if (id && !cur) return json({ error: "Ese devocional ya no está." }, 404);
    if (cur && !yo.dirige && (cur.email !== yo.email || cur.estado === "publicado")) return json({ error: cur.estado === "publicado" ? "Ya está publicado. Pedile el cambio a la dirección." : "Solo lo puede cambiar quien lo escribió." }, 403);
    if (op === "borrar") { if (!cur) return json({ error: "Falta el devocional." }, 400); await rem(COL, cur._id); return json({ ok: true }); }
    if (op !== "guardar" && op !== "revisar" && op !== "publicar") return json({ error: "Acción desconocida." }, 400);
    if (op === "publicar" && !yo.dirige) return json({ error: "Publica la dirección. Mandalo a revisar." }, 403);
    const fecha = s(x.fecha, 10), t = s(x.t, 90), hoy = hoyAR();
    if (!esDia(fecha)) return json({ error: "Elegí el día." }, 400);
    if (!t) return json({ error: "Falta el título." }, 400);
    const P = Array.isArray(x.p) ? x.p.map(Number) : [], p = P.length === 3 && P.every((n) => Number.isInteger(n) && n > 0 && n < 200) && P[0] <= 66 ? P : null;
    const d = { r: s(x.r, 60), p, v: s(x.v, 900), x: (Array.isArray(x.x) ? x.x : []).map((y) => s(y, 1800)).filter(Boolean).slice(0, 8), q: s(x.q, 240), o: s(x.o, 900), h: s(x.h, 240) };
    if (op !== "guardar") {
      const falta = !d.r ? "la cita" : !d.v ? "el versículo" : !d.x.length ? "la reflexión" : !d.o ? "la oración" : "";
      if (falta) return json({ error: "Para " + (op === "publicar" ? "publicarlo" : "mandarlo") + " falta " + falta + "." }, 400);
      if (fecha < hoy && !(cur && cur.estado === "publicado")) return json({ error: "Ese día ya pasó. Elegí de hoy en adelante." }, 400);
      const otro = ((await q(COL).eq("fecha", fecha).eq("estado", "publicado").limit(5).find()).items as Dev[]).find((y) => y._id !== id);
      if (otro) return json({ error: "Ese día ya tiene uno del equipo («" + otro.title + "»). Elegí otro día." }, 409);
    }
    const nid = cur ? cur._id : crypto.randomUUID();
    await guardar(COL, { ...(cur || {}), _id: nid, title: t, fecha, estado: op === "publicar" ? "publicado" : op === "revisar" ? "revisar" : "borrador", datos: JSON.stringify(d), autor: s(x.a, 60), email: cur ? cur.email : yo.email, publicadoPor: op === "publicar" ? yo.nombre : "" });
    return json({ ok: true, id: nid });
  } catch (e) { console.error("devocional POST", e); return json({ error: "No se pudo guardar. Probá de nuevo." }, 500); }
};
