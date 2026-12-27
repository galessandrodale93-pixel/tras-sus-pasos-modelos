// Los datos que deja quien predica en Preacheroom: celular, iglesia y de dónde es. Quedan en la colección Predicadores (solo administrador, una fila por cuenta: _id = socio de Wix).
// La cuenta y el mail salen siempre de la sesión, nunca de lo que manda el navegador.
// GET → { datos } los de uno mismo · POST { nombre, cel, iglesia, lugar, ok } → { ok } · DELETE → borra los propios
import type { APIRoute } from "astro";
import { auth, httpClient } from "@wix/essentials";
import { items } from "@wix/data";
import { q, guardar } from "../../lib/sem";
import { mail } from "../../lib/contacto";

const COL = "Predicadores", W = "https://www.wixapis.com", fetchAuth = auth.elevate(httpClient.fetchWithAuth), borra = auth.elevate(items.remove);
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const txt = (v: unknown, n: number) => (typeof v === "string" ? v : "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
type Fila = { _id: string; title?: string; mail?: string; cel?: string; iglesia?: string; lugar?: string; novedades?: boolean; alta?: string };

async function quien(request: Request) {
  const tk = request.headers.get("x-habitat-auth");
  if (!tk) return null;
  const r = await fetch(W + "/members/v1/members/my?fieldsets=FULL", { headers: { authorization: tk } });
  if (!r.ok) return null;
  const m = ((await r.json()).member || {}) as Record<string, any>;
  return m.id ? m : null;
}
const fila = async (id: string) => (await q(COL).eq("_id", id).limit(1).find()).items[0] as Fila | undefined;

export const GET: APIRoute = async ({ request }) => {
  try {
    const m = await quien(request);
    if (!m) return json({ error: "cuenta" }, 401);
    const f = await fila(String(m.id)), c = (m.contact || {}) as Record<string, any>;
    return json({ datos: { nombre: f?.title || [c.firstName, c.lastName].filter(Boolean).join(" ") || m.profile?.nickname || "", mail: mail(m.loginEmail) || "", cel: f?.cel || "", iglesia: f?.iglesia || "", lugar: f?.lugar || "", ok: !!f?.novedades, esta: !!f } });
  } catch (e) { console.error("predicador", e); return json({ error: "servidor" }, 500); }
};

export const POST: APIRoute = async ({ request }) => {
  let x: Record<string, unknown> = {};
  try { x = JSON.parse((await request.text()).slice(0, 4000)) || {}; } catch { return json({ error: "datos" }, 400); }
  try {
    const m = await quien(request);
    if (!m) return json({ error: "cuenta" }, 401);
    const cel = txt(x.cel, 30).replace(/[^\d+ ()-]/g, "").trim(), nombre = txt(x.nombre, 80);
    if (!nombre || cel.replace(/\D/g, "").length < 8) return json({ error: "datos" }, 400);
    const antes = await fila(String(m.id)), email = mail(m.loginEmail) || "";
    // las novedades van solo con la casilla marcada y el correo confirmado
    const novedades = x.ok === true && !!email && m.loginEmailVerified !== false;
    await guardar(COL, { _id: String(m.id), title: nombre, mail: email, cel, iglesia: txt(x.iglesia, 120), lugar: txt(x.lugar, 120), novedades, alta: antes?.alta || new Date().toISOString() });
    if (novedades && !antes?.novedades) try {
      const r = await fetchAuth(W + "/email-marketing/v1/email-subscriptions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription: { email, subscriptionStatus: "SUBSCRIBED" } }) });
      if (!r.ok) console.error("predicador novedades", r.status);
    } catch (e) { console.error("predicador novedades", e); }
    return json({ ok: true });
  } catch (e) { console.error("predicador", e); return json({ error: "servidor" }, 500); }
};

export const DELETE: APIRoute = async ({ request }) => {
  try {
    const m = await quien(request);
    if (!m) return json({ error: "cuenta" }, 401);
    if (await fila(String(m.id))) await borra(COL, String(m.id));
    return json({ ok: true });
  } catch (e) { console.error("predicador", e); return json({ error: "servidor" }, 500); }
};
