// Le avisa al CRM de Habitat (Candlestick) quién se anotó en la web desde la última vez: cuentas y formularios de Wix, y la inscripción.
// Lo llama Candlestick cada 15 minutos. No recibe ni devuelve datos de nadie, así que llamarlo de más no hace nada.
// Las cuentas de Kids & Hero no van nunca: pueden ser de chicos. Una cuenta sin la marca de dónde se creó tampoco va.
// La marca de hasta dónde se avisó está en TutConfig "crmMarca".
import type { APIRoute } from "astro";
import { auth, httpClient } from "@wix/essentials";
import { q, guardar } from "../../lib/sem";
import { mail } from "../../lib/contacto";
import { aCandlestick } from "../../lib/correo";

const fetchAuth = auth.elevate(httpClient.fetchWithAuth), MARCA = "crmMarca", INICIO = "2026-12-28T15:00:00.000Z";
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const corto = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
type Nuevo = { m: string; n: string; t: string; city: string; q: string; ts: number };

export function deContacto(c: Record<string, any>, kids: Set<string>): Nuevo | null {
  const i = c.info || {}, socio = String(c.memberInfo?.memberId || ""), et = ((i.labelKeys?.items || []) as string[]).filter((x) => x.startsWith("custom.desde-")), m = mail(c.primaryInfo?.email || i.emails?.items?.[0]?.email);
  if (kids.has(socio) || kids.has(m) || et.some((x) => /kids/.test(x)) || (socio && !et.length)) return null;
  const de = ["Deeperoom", "Everoom", "Preacheroom", "Comunidad", "Campus"].find((x) => et.some((y) => y.startsWith("custom.desde-" + x.toLowerCase())));
  if (socio && !de) return null;
  const t = corto(c.primaryInfo?.phone || i.phones?.items?.[0]?.phone, 30); if (!m && !t) return null;
  return { m, n: corto([i.name?.first, i.name?.last].filter(Boolean).join(" ") || c.memberInfo?.profileInfo?.nickname, 120), t, city: corto(i.addresses?.items?.[0]?.address?.city, 80), q: de ? "Cuenta en " + de : "Formulario de la web", ts: Date.parse(c.createdDate) || Date.now() };
}

export const POST: APIRoute = async () => {
  try {
    const fila = (await q("TutConfig").eq("_id", MARCA).limit(1).find()).items[0] as { valor?: string } | undefined, desde = fila?.valor || INICIO;
    // Dos minutos de margen: la marca de dónde se creó cada cuenta se pone un instante después de crearla.
    const hasta = new Date(Date.now() - 120000).toISOString(); if (Date.parse(hasta) - Date.parse(desde) < 300000) return json({ ok: true });
    const L: Nuevo[] = [], C: Record<string, any>[] = [];
    for (let o = 0; o < 1000; o += 100) {
      const r = await fetchAuth("https://www.wixapis.com/contacts/v4/contacts/query", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: { filter: { createdDate: { $gt: desde } }, sort: [{ fieldName: "createdDate", order: "ASC" }], paging: { limit: 100, offset: o }, fieldsets: ["FULL"] } }) });
      if (!r.ok) throw new Error("contactos " + r.status);
      const l = (await r.json()).contacts || []; C.push(...l); if (l.length < 100) break;
    }
    const van = C.filter((c) => c.createdDate <= hasta), kids = new Set<string>();
    if (van.length) for (let p = await q("KhContactos").limit(1000).find(); ; p = await p.next()) { for (const k of p.items as Record<string, any>[]) { kids.add(String(k._id)); const m = mail(k.email || k.mail); if (m) kids.add(m); } if (!p.hasNext()) break; }
    for (const c of van) { const x = deContacto(c, kids); if (x) L.push(x); }
    for (const p of (await q("InsPersonas").gt("alta", desde).le("alta", hasta).limit(1000).find()).items as Record<string, any>[]) if (!(+p.edad > 0 && +p.edad < 18)) L.push({ m: mail(p.email), n: corto(p.title, 120), t: corto(p.telefono, 30), city: corto(p.ciudad, 80), q: "Inscripción" + (p.programa ? ": " + corto(p.programa, 60) : ""), ts: Date.parse(p.alta) || Date.now() });
    for (let i = 0; i < L.length; i += 40) if (!(await aCandlestick({ op: "gente", o: "Web de Habitat", l: L.slice(i, i + 40) }, 15000))) throw new Error("el CRM no contestó");
    await guardar("TutConfig", { ...(fila || {}), _id: MARCA, valor: hasta });
    return json({ ok: true });
  } catch (e) { console.error("crm-nuevos", e); return json({ error: "servidor" }, 500); }
};
