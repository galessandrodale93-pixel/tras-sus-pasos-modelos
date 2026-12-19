// Votación del equipo: a quiénes de los estudiantes sumamos al equipo de Habitat.
// Votan las personas del equipo (las mismas fichas del fin de año). Cada una elige de 1 a 3 estudiantes activos.
// El voto es anónimo: se guarda con una huella de la ficha (sin nombre) solo para que cada uno pueda cambiar el suyo,
// y la dirección ve únicamente los totales.
import { q, save, todos } from "./sem";
import { COL as FICHAS, type Ficha } from "./equipoFin";

export const COL = "EqVoto";
export const HASTA = "2026-12-20"; // último día para votar (incluido)
export const MAX = 3;
export const CRITERIOS = [
  ["💛", "Se compromete de corazón", "Lo que empieza lo sostiene, y está presente aunque cueste."],
  ["👀", "Ve lo que hace falta", "Se adelanta y lo resuelve, sin esperar que alguien se lo pida."],
  ["🤝", "Se puede contar con esa persona", "Responde, avisa y cumple lo que dice."],
  ["🙌🏽", "Sirve con alegría", "Ayuda a los demás en lo que se ve y en lo que nadie ve."],
  ["🏡", "Hace sentir en casa a los demás", "Conecta, cuida a sus compañeros y suma al grupo."],
  ["🔥", "Busca a Jesús", "Se le nota el hambre de Su presencia y de Su Palabra."],
  ["🌱", "Ama la visión de Habitat", "La siente propia y quiere construirla con nosotros."],
] as const;

export type Voto = { _id: string; anio?: string; elegidos?: string; fecha?: string };
export type Alumno = { _id: string; title?: string; email?: string; activo?: unknown; carreras?: unknown; modalidad?: string };

const SAL = "habitat-voto-2026";
export async function huella(fichaId: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(SAL + "|" + fichaId));
  return "v-" + Array.from(new Uint8Array(b)).slice(0, 12).map((x) => x.toString(16).padStart(2, "0")).join("");
}
export const abierta = (hoy: string) => hoy <= HASTA;
export const elegidosDe = (v?: Voto): string[] => { try { const a = JSON.parse((v && v.elegidos) || "[]"); return Array.isArray(a) ? a.map(String) : []; } catch { return []; } };

const carrerasDe = (a: Alumno) => (Array.isArray(a.carreras) ? a.carreras : String(a.carreras || "").split(/[,;]/)).map((x) => String(x).trim()).filter(Boolean);

// los 41 estudiantes activos, sin los que ya son parte del equipo
export async function candidatos(): Promise<{ id: string; nombre: string; carrera: string }[]> {
  const [al, eq] = await Promise.all([todos<Alumno>("TutAlumnos"), todos<Ficha>(FICHAS)]);
  const yaEq = new Set(eq.filter((f) => f.activo !== "no").map((f) => String(f.email || "").toLowerCase()).filter(Boolean));
  return al
    .filter((a) => a.activo === true || a.activo === "true" || a.activo === "si")
    .filter((a) => !yaEq.has(String(a.email || "").toLowerCase().split(/[,;\s]+/)[0]))
    .map((a) => ({ id: a._id, nombre: String(a.title || "").trim(), carrera: carrerasDe(a).join(" · ") }))
    .filter((a) => a.nombre)
    .sort((x, y) => x.nombre.localeCompare(y.nombre, "es"));
}

export async function miVoto(fichaId: string) {
  return (await q(COL).eq("_id", await huella(fichaId)).limit(1).find()).items[0] as Voto | undefined;
}
export async function votar(fichaId: string, ids: string[], anio: string) {
  const it: Voto = { _id: await huella(fichaId), anio, elegidos: JSON.stringify(ids), fecha: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10) };
  await save(COL, it as unknown as Record<string, unknown>);
  return it;
}
export async function resultados() {
  const [vs, cs] = await Promise.all([todos<Voto>(COL), candidatos()]);
  const n: Record<string, number> = {};
  vs.forEach((v) => elegidosDe(v).forEach((id) => (n[id] = (n[id] || 0) + 1)));
  return {
    votantes: vs.filter((v) => elegidosDe(v).length).length,
    ranking: cs.filter((c) => n[c.id]).map((c) => ({ nombre: c.nombre, carrera: c.carrera, n: n[c.id] })).sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, "es")),
  };
}
