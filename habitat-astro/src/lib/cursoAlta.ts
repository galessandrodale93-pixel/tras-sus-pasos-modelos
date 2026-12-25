// Alta de un alumno en un curso pago (Programas Online de Wix), con permiso de administrador.
// La usan el aviso de Mercado Pago (lib/mp.ts) y la página de pago (api/curso-pago.ts). Es segura de repetir: si ya está inscripto, no hace nada.
import { auth, httpClient } from "@wix/essentials";

const fetchAuth = auth.elevate(httpClient.fetchWithAuth);
const OP = "https://www.wixapis.com/online-programs/v3";
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const esId = (x: unknown) => ID.test(String(x || ""));

export type Curso = { id: string; titulo: string; precio: number };
// Referencia del pago: «curso|<programa>|<socio>|<precio>». La arma el servidor, así el precio y el dueño no se pueden cambiar desde afuera.
export const refCurso = (programa: string, socio: string, precio: number) => `curso|${programa}|${socio}|${precio}`;
export function leerRef(ref: unknown) {
  const m = /^curso\|([^|]+)\|([^|]+)\|(\d{1,9})$/.exec(String(ref || ""));
  return m && esId(m[1]) ? { programa: m[1], socio: m[2], precio: Number(m[3]) } : null;
}
// ¿este pago alcanza para habilitar el curso? Aprobado, en pesos y por el monto completo.
type PagoMP = { status?: string; currency_id?: string; transaction_amount?: number; external_reference?: string };
export const alcanza = (pg: PagoMP) => { const r = leerRef(pg.external_reference); return !!r && r.precio > 0 && pg.status === "approved" && pg.currency_id === "ARS" && Number(pg.transaction_amount) >= r.precio; };

async function op(metodo: string, ruta: string, body?: unknown) {
  const r = await fetchAuth(OP + ruta, { method: metodo, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  if (!r.ok) throw new Error("Programas Online respondió " + r.status + " " + String(j.message || "").slice(0, 160));
  return j;
}
// El curso, con el precio que figura en Wix. null si no existe, no está publicado o no se vende.
export async function cursoDe(programa: string): Promise<Curso | null> {
  if (!esId(programa)) return null;
  const p = ((await op("GET", "/programs/" + programa)).program || {}) as { id?: string; status?: string; description?: { title?: string }; price?: { value?: string; currency?: string }; restrictions?: { accessType?: string } };
  const precio = Math.round(Number(p.price?.value) || 0);
  if (p.status !== "PUBLISHED" || !(precio > 0) || (p.price?.currency || "ARS") !== "ARS" || p.restrictions?.accessType === "SECRET") return null;
  return { id: programa, titulo: String(p.description?.title || "Curso").trim(), precio };
}
const ADENTRO = ["JOINED", "COMPLETED", "PAUSED"];
export async function inscripto(programa: string, socio: string) {
  const L = ((await op("POST", "/participants/query", { query: { filter: { programId: programa, memberId: socio }, cursorPaging: { limit: 10 } } })).participants || []) as { memberId?: string; programId?: string; enrollmentStatus?: string }[];
  return L.some((x) => x.programId === programa && x.memberId === socio && ADENTRO.includes(String(x.enrollmentStatus)));
}
// «nuevo»: lo inscribimos recién · «ya»: ya estaba. Si no se pudo, tira el error (quien llama avisa al equipo).
export async function inscribir(programa: string, socio: string): Promise<"nuevo" | "ya"> {
  if (await inscripto(programa, socio)) return "ya";
  try {
    await op("POST", "/participants", { participant: { memberId: socio, programId: programa, enrollmentInfo: { pricingType: "ADDED_MANUALLY" } } });
    return "nuevo";
  } catch (e) {
    // el aviso de Mercado Pago y la página pueden llegar juntos: si el otro ya lo inscribió, está bien
    if (await inscripto(programa, socio).catch(() => false)) return "ya";
    throw e;
  }
}
