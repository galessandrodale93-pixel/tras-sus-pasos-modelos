// Página de pago de los cursos (pagar.html). Siempre con x-habitat-auth: cada uno paga y consulta lo suyo.
// POST { p: <programa>, medio } → { url } de Mercado Pago, con el precio que figura en Wix (nunca el que diga el navegador)
// GET  ?p=<programa>[&pago=<id>]  → { estado: "inscripto" | "confirmando" | "pendiente" | "rechazado" | "libre" }
import type { APIRoute } from "astro";
import { cursoDe, esId, inscripto, leerRef } from "../../lib/cursoAlta";
import { MEDIOS, preferenciaCurso, type Socio } from "../../lib/pagoCurso";
import { pagoDe, registrarUno, token } from "../../lib/mp";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } });

async function socioDe(request: Request): Promise<Socio | null> {
  const t = request.headers.get("x-habitat-auth");
  if (!t) return null;
  const r = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: t } });
  if (!r.ok) return null;
  const m = (await r.json()).member || {}, c = m.contact || {};
  return m.id ? { id: String(m.id), email: String(m.loginEmail || "").toLowerCase(), nombre: String([c.firstName, c.lastName].filter(Boolean).join(" ") || (m.profile || {}).nickname || "") } : null;
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const s = await socioDe(request);
    if (!s) return json({ error: "Ingresá con tu cuenta para seguir." }, 401);
    const x = (await request.json().catch(() => ({}))) as { p?: string; medio?: string };
    const c = await cursoDe(String(x.p || ""));
    if (!c) return json({ error: "Este curso no está a la venta en este momento." }, 404);
    if (await inscripto(c.id, s.id)) return json({ inscripto: true });
    try { return json({ url: await preferenciaCurso(await token(1), c, s, MEDIOS.includes(String(x.medio)) ? String(x.medio) : "cuenta") }); }
    catch (e) { return json({ error: String((e as Error).message || e) }, 502); }
  } catch (e) { console.error("curso-pago", e); return json({ error: "No pudimos abrir el pago. Probá de nuevo en un ratito." }, 500); }
};

export const GET: APIRoute = async ({ request, url }) => {
  try {
    const s = await socioDe(request);
    if (!s) return json({ error: "Ingresá con tu cuenta para seguir." }, 401);
    const p = String(url.searchParams.get("p") || ""), id = String(url.searchParams.get("pago") || "");
    if (!esId(p)) return json({ error: "Falta el curso." }, 400);
    if (await inscripto(p, s.id)) return json({ estado: "inscripto" });
    if (!/^\d{5,20}$/.test(id)) return json({ estado: "libre" });
    const pg = await pagoDe(id).catch(() => null), r = leerRef(pg && pg.external_reference);
    // el número de pago viene en la dirección: solo vale si es de esta persona y de este curso
    if (!r || r.programa !== p || r.socio !== s.id) return json({ estado: "libre" });
    if (pg.status === "approved") { await registrarUno(pg).catch((e) => console.error("curso-pago registrar", e)); return json({ estado: (await inscripto(p, s.id)) ? "inscripto" : "confirmando" }); }
    if (["pending", "in_process", "authorized", "in_mediation"].includes(String(pg.status))) return json({ estado: "pendiente" });
    return json({ estado: "rechazado" });
  } catch (e) { console.error("curso-pago", e); return json({ error: "No pudimos consultar el pago." }, 500); }
};
