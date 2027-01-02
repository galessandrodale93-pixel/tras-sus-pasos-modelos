// Desde dónde se creó cada cuenta de Habitat, y si la persona pidió recibir novedades. Lo llama assets/auth.js al volver del ingreso.
// Queda en la colección CuentasOrigen (solo administrador, una fila por cuenta: _id = socio de Wix) y como etiqueta en Contactos de Wix.
// La cuenta sale siempre de la sesión. Solo cuenta para cuentas recién creadas: quien ya tenía la suya no se etiqueta.
// POST { origen, novedades } → { ok, nueva }
import type { APIRoute } from "astro";
import { auth, httpClient } from "@wix/essentials";
import { q, guardar } from "../../lib/sem";
import { mail } from "../../lib/contacto";

const COL = "CuentasOrigen", W = "https://www.wixapis.com", fetchAuth = auth.elevate(httpClient.fetchWithAuth);
export const ORIGENES = ["Deeperoom", "Everoom", "Preacheroom", "Iglesias", "Kids & Hero", "Comunidad", "Campus"];
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const manda = async (ruta: string, body: unknown) => {
  const r = await fetchAuth(W + ruta, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(ruta.split("/").slice(1, 4).join("/") + " " + r.status);
  return r.json();
};

export const POST: APIRoute = async ({ request }) => {
  let x: Record<string, any> = {};
  try { x = JSON.parse((await request.text()).slice(0, 1000)) || {}; } catch { return json({ error: "datos" }, 400); }
  try {
    const tk = request.headers.get("x-habitat-auth");
    if (!tk) return json({ error: "cuenta" }, 401);
    const r = await fetch(W + "/members/v1/members/my?fieldsets=FULL", { headers: { authorization: tk } });
    if (!r.ok) return json({ error: "cuenta" }, 401);
    const m = ((await r.json()).member || {}) as Record<string, any>;
    if (!m.id) return json({ error: "cuenta" }, 401);
    const alta = Date.parse(m.createdDate || "");
    if (!(Date.now() - alta < 36e5)) return json({ ok: true, nueva: false });
    if ((await q(COL).eq("_id", String(m.id)).limit(1).find()).items.length) return json({ ok: true, nueva: false });
    const origen = ORIGENES.includes(x.origen) ? x.origen : "Campus", email = mail(m.loginEmail), ninos = origen === "Kids & Hero";
    // las novedades van solo con la casilla marcada, con el correo confirmado, y nunca desde el juego de los chicos
    const novedades = x.novedades === true && !ninos && !!email && m.loginEmailVerified !== false;
    const f: Record<string, unknown> = { _id: String(m.id), title: origen, contacto: String(m.contactId || ""), novedades, alta: new Date(alta).toISOString(), etiquetado: false, falla: "" };
    await guardar(COL, f);
    const fallas: string[] = [];
    try {
      if (!m.contactId) throw new Error("sin contacto");
      const L = [];
      for (const n of ["Desde " + origen, ...(novedades ? ["Quiere novedades"] : [])]) L.push((await manda("/contacts/v4/labels", { displayName: n })).label.key);
      await manda(`/contacts/v4/contacts/${m.contactId}/labels`, { labelKeys: L });
      f.etiquetado = true;
    } catch (e) { fallas.push(String((e as Error).message)); }
    if (novedades) try { await manda("/email-marketing/v1/email-subscriptions", { subscription: { email, subscriptionStatus: "SUBSCRIBED" } }); } catch (e) { fallas.push(String((e as Error).message)); }
    f.falla = fallas.join(" · ").slice(0, 300);
    if (f.falla) console.error("cuenta-origen", f.falla);
    await guardar(COL, f);
    return json({ ok: true, nueva: true });
  } catch (e) { console.error("cuenta-origen", e); return json({ error: "servidor" }, 500); }
};
