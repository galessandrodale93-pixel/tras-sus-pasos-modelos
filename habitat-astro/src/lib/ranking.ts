// Ranking semanal de la biblioteca. Cada persona aparece solo si se suma, con un apodo. Colección «BibRanking» (solo administrador): una fila por persona, _id = su cuenta.
// Hacia afuera salen únicamente el apodo y la luz de la semana: nunca el nombre, el mail ni el número de cuenta.
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { q, guardar, hoyAR } from "./sem";
import { progsDe } from "./vol";

const saca = auth.elevate(items.remove);
const COL = "BibRanking";
export const TOPE_DIA = 250, TOPE_LOTE = 120;
export type Fila = { _id: string; title?: string; semana?: string; puntos?: number; dias?: string; lotes?: string; grupos?: string; oculto?: boolean; alta?: string };

const DIA = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
/** El lunes de esa semana (hora argentina). */
export const lunes = (d: string) => DIA(d, -((new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7));

const llano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const letras = (t: string) => llano(t).replace(/0/g, "o").replace(/[1!]/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t").replace(/[^a-zñ]/g, "");
const FEAS = /put[oa]|mierda|pelotud|boludo|conch[au]|pija|verga|culo|culiad|forr[oa]s?$|trol[oa]s?$|garch|coger|sexo|porn|nazi|hitler|satan|fuck|shit|bitch|chupa/;
const PROPIOS = /habitat|esdras|admin|moderador/;
/** Devuelve el apodo limpio, o por qué no sirve. */
export function apodoLimpio(v: unknown): { apodo: string } | { error: string } {
  const a = (typeof v === "string" ? v : "").normalize("NFC").replace(/\s+/g, " ").trim();
  if (a.length < 2 || a.length > 18) return { error: "El apodo lleva entre 2 y 18 letras." };
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(a) || !/\p{L}/u.test(a)) return { error: "Usá letras y números." };
  if ((a.match(/\d/g) || []).length > 4) return { error: "Usá 4 números como máximo." };
  if (FEAS.test(letras(a)) || PROPIOS.test(letras(a))) return { error: "Elegí otro apodo." };
  return { apodo: a };
}
export const clave = (a: string) => llano(a).replace(/[^\p{L}\p{N}]/gu, "");

const obj = (t: unknown) => { try { const x = JSON.parse(String(t || "")); return x && typeof x === "object" ? x : null; } catch { return null; } };
/** Suma un envío a la fila. Cada envío trae su número: si llega dos veces, cuenta una. Al cambiar la semana, arranca de cero. */
export function sumar(f: Fila, lote: string, dias: unknown, hoy = hoyAR()): Fila {
  const s = lunes(hoy), misma = f.semana === s, D: Record<string, number> = misma ? obj(f.dias) || {} : {}, L: string[] = (obj(f.lotes) as string[] | null) || [];
  if (!L.includes(lote)) {
    let queda = TOPE_LOTE;
    for (const [d, n] of Object.entries((dias && typeof dias === "object" ? dias : {}) as Record<string, unknown>)) {
      const p = Math.min(queda, Math.max(0, Math.floor(Number(n) || 0)));
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < s || d > hoy || !p) continue;
      D[d] = Math.min(TOPE_DIA, (Number(D[d]) || 0) + p); queda -= p;
    }
    L.push(lote);
  }
  return { ...f, semana: s, dias: JSON.stringify(D), lotes: JSON.stringify(L.slice(-30)), puntos: Object.values(D).reduce((a, b) => a + b, 0) };
}

export const mia = async (id: string) => (await q(COL).eq("_id", id).limit(1).find()).items[0] as Fila | undefined;
export const pone = (f: Fila) => guardar(COL, f as Record<string, unknown>);
export const borra = (id: string) => saca(COL, id);
export async function libre(apodo: string, id: string) {
  // el mismo apodo con otra mayúscula, tilde o espacio cuenta como igual
  const k = clave(apodo); let r = await q(COL).limit(1000).find();
  for (;;) { if ((r.items as Fila[]).some((x) => x._id !== id && clave(String(x.title || "")) === k)) return false; if (!r.hasNext()) return true; r = await r.next(); }
}
/** Carreras y escuelas de la persona, según la lista de alumnos. La carrera va primero. */
export async function gruposDe(email: string) {
  if (!email) return [];
  const L = (await q("TutAlumnos").contains("email", email).limit(20).find()).items as { email?: string; carreras?: unknown; activo?: boolean }[];
  const a = L.find((x) => x.activo !== false && String(x.email || "").toLowerCase().split(/[,;\s]+/).includes(email));
  return a ? progsDe(a.carreras).sort((x, y) => +(x === "Maranata") - +(y === "Maranata")) : [];
}

type Puesto = { p: number; a: string; n: number; yo?: 1 };
/** Los primeros 5 y, si la persona está más abajo, quienes tiene al lado. Con la misma luz se comparte el puesto. */
export function tabla(L: Fila[], yo = ""): { lista: Puesto[]; total: number; gente: number } {
  const T = L.filter((x) => Number(x.puntos) > 0 && (!x.oculto || x._id === yo)).sort((a, b) => Number(b.puntos) - Number(a.puntos) || String(a.title).localeCompare(String(b.title), "es"));
  let p = 0; const P = T.map((x, i) => { if (!i || T[i - 1].puntos !== x.puntos) p = i + 1; return { p, a: String(x.title || ""), n: Number(x.puntos), ...(x._id === yo ? { yo: 1 as const } : {}) }; }), i = P.findIndex((x) => x.yo);
  return { lista: P.filter((_, k) => k < 5 || (i >= 0 && Math.abs(k - i) < 2)), total: P.reduce((a, x) => a + x.n, 0), gente: P.length };
}
export async function semana(hoy = hoyAR()) {
  const s = lunes(hoy), out: Fila[] = []; let r = await q(COL).eq("semana", s).gt("puntos", 0).limit(1000).find(); out.push(...(r.items as Fila[]));
  while (r.hasNext()) { r = await r.next(); out.push(...(r.items as Fila[])); }
  return out;
}
