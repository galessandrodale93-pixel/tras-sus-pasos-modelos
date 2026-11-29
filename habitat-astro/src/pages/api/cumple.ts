// Cumpleaños: cada persona carga el suyo desde «Mi perfil»; la dirección ve y carga los de todos.
// GET            → { ok, cumple: { mes, dia, anio } | null }
// GET ?admin=1   → { ok, personas: [...] } (dirección u organización)
// POST { mes, dia, anio? }                          → guarda el propio
// POST { op: "guardar", email, title, mes, dia, anio?, apodo? } / { op: "borrar", email } → dirección
import type { APIRoute } from "astro";
import { emailDe, json, q, s } from "../../lib/profe";
import { guardar } from "../../lib/sem";
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { diaValido, idCumple, quienes, type Cumple } from "../../lib/cumple";

const rem = auth.elevate(items.remove);

const salida = (c: Cumple | undefined) => (c && c.dia ? { mes: +c.dia.slice(0, 2), dia: +c.dia.slice(3), anio: c.anio || null, apodo: c.apodo || "" } : null);
async function esAdmin(email: string) {
  const t = (await q("TutTutores").eq("email", email).limit(1).find()).items[0] as { rol?: string; org?: boolean } | undefined;
  return !!t && (t.rol === "director" || !!t.org);
}
const anioOk = (v: unknown) => { const n = Number(v); return Number.isInteger(n) && n >= 1920 && n <= new Date().getFullYear() ? n : undefined; };

export const GET: APIRoute = async ({ request, url }) => {
  try {
    const me = await emailDe(request);
    if (!me.email) return json({ ok: false }, 401);
    if (url.searchParams.get("admin")) {
      if (!(await esAdmin(me.email))) return json({ error: "Solo la dirección." }, 403);
      const [{ personas }, cs] = await Promise.all([quienes(), q("Cumples").limit(1000).find().then((r) => r.items as Cumple[])]);
      const por = Object.fromEntries(cs.map((c) => [String(c.email || "").toLowerCase(), c]));
      const L = Object.values(personas).map((x) => ({ email: x.email, title: x.title, roles: x.roles, equipo: x.equipo, cumple: salida(por[x.email]) }));
      // cumples cargados de personas que ya no figuran en ninguna lista
      cs.forEach((c) => { const e = String(c.email || "").toLowerCase(); if (e && !personas[e]) L.push({ email: e, title: c.title || e, roles: [], equipo: false, cumple: salida(c) }); });
      return json({ ok: true, personas: L.sort((a, b) => String(a.title).localeCompare(String(b.title), "es")) });
    }
    const c = (await q("Cumples").eq("_id", idCumple(me.email)).limit(1).find()).items[0] as Cumple | undefined;
    return json({ ok: true, cumple: salida(c) });
  } catch (e) {
    console.error("cumple GET", e);
    return json({ ok: false, error: "No pudimos cargar." }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const me = await emailDe(request);
    if (!me.email) return json({ error: "Entrá con tu cuenta." }, 401);
    let x: Record<string, unknown> = {};
    try { x = await request.json(); } catch { /* vacío */ }
    const admin = x.op === "guardar" || x.op === "borrar";
    if (admin && !(await esAdmin(me.email))) return json({ error: "Solo la dirección." }, 403);
    const email = admin ? s(x.email, 160).toLowerCase() : me.email;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Falta un email válido." }, 400);
    const id = idCumple(email);
    if (x.op === "borrar") { await rem("Cumples", id).catch(() => null); return json({ ok: true }); }
    const dia = diaValido(x.mes, x.dia);
    if (!dia) return json({ error: "Revisá el día y el mes." }, 400);
    const prev = (await q("Cumples").eq("_id", id).limit(1).find()).items[0] as Cumple | undefined;
    const it: Record<string, unknown> = { _id: id, title: (admin ? s(x.title, 160) : "") || (prev && prev.title) || me.nombre || email, email, dia, apodo: admin ? s(x.apodo, 40) : (prev && prev.apodo) || "", por: admin ? me.nombre || me.email : "propio" };
    const an = anioOk(x.anio); if (an) it.anio = an;
    if (prev && prev.enviado && prev.dia === dia) it.enviado = prev.enviado;
    await guardar("Cumples", it);
    return json({ ok: true, cumple: salida(it as unknown as Cumple) });
  } catch (e) {
    console.error("cumple POST", e);
    return json({ error: "No pudimos guardar." }, 500);
  }
};
