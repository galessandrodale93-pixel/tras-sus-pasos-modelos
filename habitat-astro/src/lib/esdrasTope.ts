// El tope de preguntas a Esdras: 20 por persona cada 4 días. Los 4 días corren desde la primera pregunta; después empieza de nuevo.
// Con la cuenta abierta cuenta la cuenta; si no, el aparato (un número al azar que guarda la página).
// Colección «EsdrasUso» (solo administrador): cuántas preguntas hizo cada uno, sin nombre, mail ni lo que preguntó. El _id es una huella que no se puede volver atrás.
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { q as busca, guardar } from "./sem";

export const TOPE = 20, DIAS_TOPE = 4;
const COL = "EsdrasUso", VENTANA = DIAS_TOPE * 864e5, saca = auth.elevate(items.remove);
type Fila = { _id: string; title?: string; desde?: string; n?: number; total?: number; tandas?: number; topes?: number; ultima?: string };
export type Uso = { id: string; tipo: string; f?: Fila; n: number; desde: number };

const vuelve = (u: Uso) => new Date(u.desde + VENTANA).toISOString();

async function huella(secreto: string, t: string) {
  const e = new TextEncoder(), k = await crypto.subtle.importKey("raw", e.encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, e.encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
async function socio(tk: string) {
  try {
    const r = await fetch("https://www.wixapis.com/members/v1/members/my", { headers: { authorization: tk }, signal: AbortSignal.timeout(4000) });
    return r.ok ? String((await r.json())?.member?.id || "") : "";
  } catch { return ""; }
}

/** Cuánto lleva esta persona. Si no se puede saber (sin número de aparato, o Wix no contesta) devuelve null y la pregunta pasa. */
export async function uso(request: Request, aparato: unknown, secreto: string, ahora = Date.now()): Promise<Uso | null> {
  const tk = request.headers.get("x-habitat-auth"), s = tk ? await socio(tk) : "", ap = typeof aparato === "string" && /^[a-z0-9-]{16,40}$/i.test(aparato) ? aparato : "";
  if (!s && !ap) return null;
  try {
    const id = await huella(secreto, s ? "cuenta|" + s : "aparato|" + ap);
    const f = (await busca(COL).eq("_id", id).limit(1).find()).items[0] as Fila | undefined, d = Date.parse(f?.desde || "") || 0, sigue = ahora - d < VENTANA;
    return { id, tipo: s ? "cuenta" : "aparato", f, n: sigue ? f?.n || 0 : 0, desde: sigue ? d : ahora };
  } catch (e) { console.error("esdras uso", String((e as Error)?.message || "").slice(0, 120)); return null; }
}

export const lleno = (u: Uso | null, sigue: boolean) => !!u && (sigue ? u.n > TOPE : u.n >= TOPE);
export const estado = (u: Uso | null) => u ? { quedan: Math.max(0, TOPE - u.n), vuelve: vuelve(u) } : {};

async function escribe(u: Uso, x: Partial<Fila>, ahora: number) {
  try { await guardar(COL, { ...(u.f || {}), _id: u.id, title: u.tipo, desde: new Date(u.desde).toISOString(), n: u.n, ultima: new Date(ahora).toISOString(), ...x }); if (Math.random() < 0.05) await viejas(ahora); }
  catch (e) { console.error("esdras uso", String((e as Error)?.message || "").slice(0, 120)); }
}
/** Suma una pregunta respondida. */
export async function sumar(u: Uso | null, ahora = Date.now()) {
  if (!u) return;
  const nueva = !u.n; u.n++;
  await escribe(u, { total: (u.f?.total || 0) + 1, tandas: (u.f?.tandas || 0) + (nueva ? 1 : 0) }, ahora);
}
/** Anota que alguien quiso seguir y llegó al tope: es el dato que dice si hace falta más. */
export const choco = (u: Uso, ahora = Date.now()) => escribe(u, { topes: (u.f?.topes || 0) + 1 }, ahora);
/** Lo que nadie usa hace 90 días se borra. */
export async function viejas(ahora = Date.now()) {
  const L = (await busca(COL).lt("ultima", new Date(ahora - 90 * 864e5).toISOString()).limit(50).find()).items as Fila[];
  for (const x of L) await saca(COL, x._id);
  return L.length;
}
