// Preacheroom: publica, cambia o cierra el devocional que alguien arma para su iglesia. La cuenta sale siempre de la sesión.
// GET → { iglesia } lo último que cargó · POST { id?, iglesia, lugar, reunion, contacto, color, logo, titulo, pasaje, dias } → { id } · DELETE { id } → lo cierra
import type { APIRoute } from "astro";
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { q, guardar } from "../../lib/sem";
import { COL, limpia, type Devo } from "../../lib/devIglesia";

const borra = auth.elevate(items.remove), TOPE = 80;
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const nuevo = () => [...crypto.getRandomValues(new Uint8Array(9))].map((n) => "abcdefghjkmnpqrstuvwxyz23456789a"[n & 31]).join("");
const uno = async (id: unknown) => (/^[a-z0-9]{9}$/.test(String(id)) ? ((await q(COL).eq("_id", String(id)).limit(1).find()).items[0] as Devo | undefined) : undefined);
async function quien(request: Request) {
  const tk = request.headers.get("x-habitat-auth");
  if (!tk) return "";
  const r = await fetch("https://www.wixapis.com/members/v1/members/my", { headers: { authorization: tk } });
  return r.ok ? String((await r.json()).member?.id || "") : "";
}
async function lee(request: Request) { try { const t = await request.text(); return t.length > 260000 ? null : ((JSON.parse(t) || {}) as Record<string, unknown>); } catch { return null; } }

export const GET: APIRoute = async ({ request }) => {
  try {
    const yo = await quien(request);
    if (!yo) return json({ error: "cuenta" }, 401);
    const f = (await q(COL).eq("dueno", yo).descending("cambio").limit(1).find()).items[0] as Devo | undefined;
    return json({ iglesia: f ? { iglesia: f.title, lugar: f.lugar || "", reunion: f.reunion || "", contacto: f.contacto || "", color: f.color || "verde", logo: f.logo || "" } : null });
  } catch (e) { console.error("devocional-iglesia", e); return json({ error: "servidor" }, 500); }
};

export const POST: APIRoute = async ({ request }) => {
  const b = await lee(request), x = b && limpia(b);
  if (!b || !x) return json({ error: "datos" }, 400);
  try {
    const yo = await quien(request);
    if (!yo) return json({ error: "cuenta" }, 401);
    const f = b.id ? await uno(b.id) : undefined, mio = f?.dueno === yo;
    if (!mio && (await q(COL).eq("dueno", yo).count()) >= TOPE) return json({ error: "tope" }, 429);
    const id = mio ? f!._id : nuevo();
    await guardar(COL, { _id: id, dueno: yo, ...x, cambio: new Date().toISOString() });
    return json({ id });
  } catch (e) { console.error("devocional-iglesia", e); return json({ error: "servidor" }, 500); }
};

export const DELETE: APIRoute = async ({ request }) => {
  const b = await lee(request);
  try {
    const yo = await quien(request);
    if (!yo) return json({ error: "cuenta" }, 401);
    const f = await uno(b?.id);
    if (f && f.dueno === yo) await borra(COL, f._id);
    return json({ ok: true });
  } catch (e) { console.error("devocional-iglesia", e); return json({ error: "servidor" }, 500); }
};
