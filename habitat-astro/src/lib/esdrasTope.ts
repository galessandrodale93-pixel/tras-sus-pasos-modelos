// El tope de preguntas a Esdras. Con cuenta: 20 cada 4 días, en cualquier aparato. Sin cuenta: 3 para probar, y después invita a ingresar.
// Los 4 días corren desde la primera pregunta; después empieza de nuevo. Cuenta solo la pregunta que se respondió: si algo falla, no se descuenta.
// Sin cuenta se mira el aparato (un número al azar que guarda la página) y también la conexión: cambiar o callar ese número no alcanza para seguir gratis.
// Por conexión entran 120 preguntas sin cuenta (40 personas nuevas en el wifi de una iglesia). Quien ingresó nunca depende de la conexión.
// Colección «EsdrasUso» (solo administrador): cuántas preguntas hizo cada uno, sin nombre, mail, dirección de conexión ni lo que preguntó. El _id es una huella que no se puede volver atrás.
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { conexion } from "./esdrasBase";
import { q as busca, guardar } from "./sem";

export const TOPE = 20, TOPE_SIN = 3, TOPE_RED = 120, DIAS_TOPE = 4;
const LLAMADAS = 8; // cuántas veces se puede consultar por cada pregunta permitida (una pregunta va a la biblioteca hasta 6 veces)
const COL = "EsdrasUso", VENTANA = DIAS_TOPE * 864e5, saca = auth.elevate(items.remove);
type Fila = { _id: string; title?: string; desde?: string; n?: number; c?: number; total?: number; tandas?: number; topes?: number; ultima?: string };
// n: preguntas respondidas · c: consultas hechas, también las que fallaron · v: cuándo empezaron las que están en curso
type Cuenta = { desde: number; n: number; c: number; v: number[] };
type Parte = { id: string; tipo: "cuenta" | "aparato" | "red"; tope: number; f?: Fila; x: Cuenta };
export type Uso = { cuenta: boolean; P: Parte[] };

// Lo de los últimos días, también en memoria: muchas preguntas a la vez no se pisan mientras la base guarda.
const vivo = new Map<string, Cuenta>();
export const olvida = () => vivo.clear(); // para las pruebas

async function huella(secreto: string, t: string) {
  const e = new TextEncoder(), k = await crypto.subtle.importKey("raw", e.encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, e.encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
/** El socio de esta sesión; "" si la sesión no vale; null si Wix no contesta. */
async function socio(tk: string) {
  try {
    const r = await fetch("https://www.wixapis.com/members/v1/members/my", { headers: { authorization: tk }, signal: AbortSignal.timeout(4000) });
    return r.ok ? String((await r.json())?.member?.id || "") : r.status >= 500 || r.status === 429 ? null : "";
  } catch { return null; }
}
async function parte(secreto: string, tipo: Parte["tipo"], quien: string, tope: number, ahora: number): Promise<Parte> {
  const id = await huella(secreto, quien), f = (await busca(COL).eq("_id", id).limit(1).find()).items[0] as Fila | undefined;
  const d = Date.parse(f?.desde || "") || 0, m = vivo.get(id), base = ahora - d < VENTANA, mem = !!m && ahora - m.desde < VENTANA;
  const x = mem ? m! : { desde: base ? d : ahora, n: 0, c: 0, v: [] };
  if (base) { x.desde = Math.min(x.desde, d); x.n = Math.max(x.n, f?.n || 0); x.c = Math.max(x.c, f?.c || 0); }
  if (vivo.size > 5000) vivo.clear();
  vivo.set(id, x);
  return { id, tipo, tope, f, x };
}

/** Cuánto lleva esta persona. Si Wix no contesta devuelve null y la pregunta pasa. */
export async function uso(request: Request, aparato: unknown, secreto: string, ahora = Date.now()): Promise<Uso | null> {
  const tk = request.headers.get("x-habitat-auth"), s = tk ? await socio(tk) : "";
  if (s === null) return null;
  const ap = typeof aparato === "string" && /^[a-z0-9-]{16,40}$/i.test(aparato) ? aparato.toLowerCase() : "", red = conexion(request);
  try {
    if (s) return { cuenta: true, P: [await parte(secreto, "cuenta", "cuenta|" + s, TOPE, ahora)] };
    return { cuenta: false, P: await Promise.all([
      parte(secreto, "aparato", ap ? "aparato|" + ap : "sin numero|" + red, TOPE_SIN, ahora),
      ...(red ? [parte(secreto, "red", "red|" + red, TOPE_RED, ahora)] : []),
    ]) };
  } catch (e) { console.error("esdras uso", String((e as Error)?.message || "").slice(0, 120)); return null; }
}

// las que están en curso; una que se cortó sin avisar deja de contar al minuto
const curso = (p: Parte, ahora = Date.now()) => (p.x.v = p.x.v.filter((t) => ahora - t < 60_000)).length;
/** Ya no le quedan preguntas (las que están en curso cuentan como hechas). */
export const lleno = (u: Uso | null) => !!u && u.P.some((p) => p.x.n + curso(p) >= p.tope);
/** Consultó muchas más veces que las que necesita una persona. */
export const pasado = (u: Uso | null) => !!u && u.P.some((p) => p.x.c >= p.tope * LLAMADAS);
export const estado = (u: Uso | null) => u ? { quedan: Math.max(0, Math.min(...u.P.map((p) => p.tope - p.x.n))), vuelve: new Date(u.P[0].x.desde + VENTANA).toISOString(), cuenta: u.cuenta } : {};

/** Empieza una consulta: se anota en memoria en el momento, sin esperar a la base. */
export const empieza = (u: Uso | null) => u?.P.forEach((p) => { p.x.c++; p.x.v.push(Date.now()); });
/** Termina la consulta. Suma una pregunta solo si Esdras la respondió. */
export async function termina(u: Uso | null, respondida: boolean, ahora = Date.now()) {
  if (!u) return;
  for (const p of u.P) { p.x.v.shift(); if (respondida) p.x.n++; }
  // las idas a la biblioteca se guardan de a cinco, para no demorar la respuesta
  await Promise.all(u.P.filter((p) => respondida || p.x.c % 5 === 0).map((p) => escribe(p, respondida ? { total: (p.f?.total || 0) + 1, tandas: (p.f?.tandas || 0) + (p.x.n === 1 ? 1 : 0) } : {}, ahora)));
}
async function escribe(p: Parte, y: Partial<Fila>, ahora: number) {
  try { await guardar(COL, { ...(p.f || {}), _id: p.id, title: p.tipo, desde: new Date(p.x.desde).toISOString(), n: p.x.n, c: p.x.c, ultima: new Date(ahora).toISOString(), ...y }); if (Math.random() < 0.05) await viejas(ahora); }
  catch (e) { console.error("esdras uso", String((e as Error)?.message || "").slice(0, 120)); }
}
/** Anota que alguien quiso seguir y llegó al tope: es el dato que dice si hace falta más. */
export const choco = async (u: Uso, ahora = Date.now()) => { const p = u.P.find((z) => z.x.n + curso(z) >= z.tope) || u.P[0]; await escribe(p, { topes: (p.f?.topes || 0) + 1 }, ahora); };
/** Lo de las conexiones se borra a los 8 días; lo demás que nadie usa, a los 90. */
export async function viejas(ahora = Date.now()) {
  const de = (dias: number) => new Date(ahora - dias * 864e5).toISOString();
  const L = [...(await busca(COL).eq("title", "red").lt("ultima", de(8)).limit(50).find()).items, ...(await busca(COL).lt("ultima", de(90)).limit(50).find()).items] as Fila[];
  for (const id of new Set(L.map((x) => x._id))) await saca(COL, id);
  return L.length;
}
