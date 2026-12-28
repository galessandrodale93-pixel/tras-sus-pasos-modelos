// Capacitación del equipo: cada servicio de los sábados, paso a paso, con quien lo enseña y quienes lo están aprendiendo.
// El contenido y los nombres viven en Wix (Capacita) para que cada guía los complete sin tocar el código.
import { deCorreo } from "./cuenta";
import { q, save, todos } from "./sem";

export const BLOQUES = ["antes", "config", "durante", "despues", "fallas", "completar"] as const;
export const ESTADOS = ["Por aprender", "Lo practicó", "Ya puede servir"];
export type Aprendiz = { id: string; n: string; e: number };
export type Modulo = { _id: string; tipo: string; title: string; orden: string; guia: string; guiaId: string; resumen: string; aprende: string; ultimo: string } & Record<(typeof BLOQUES)[number], string>;
export type Quien = { id: string; nombre: string; dir: boolean };
const limpio = (x: Record<string, unknown>) => { const { _createdDate, _updatedDate, _owner, ...y } = x; return y; };
export const aprendices = (m: Modulo): Aprendiz[] => { try { const L = JSON.parse(m.aprende || "[]"); return Array.isArray(L) ? L : []; } catch { return []; } };

export async function quienEs(email: string): Promise<Quien | null> {
  if (!email) return null;
  const [t, v] = await Promise.all([deCorreo<{ _id: string; title?: string; rol?: string }>("TutTutores", email), deCorreo<{ _id: string; title?: string; activo?: unknown }>("VolVoluntarios", email)]);
  if (t && t.rol === "director") return { id: t._id, nombre: String(t.title || ""), dir: true };
  if (v && v.activo !== false) return { id: v._id, nombre: String(v.title || ""), dir: false };
  return t ? { id: t._id, nombre: String(t.title || ""), dir: false } : null;
}
/** Quién la ve: «direccion» (se está armando), «guias» (además, quienes enseñan) o «equipo». */
export const VISTAS = ["direccion", "guias", "equipo"];
export async function carga(yo: Quien) {
  const L = await todos<Modulo>("Capacita"), cfg = L.find((x) => x._id === "config") as unknown as { resumen?: string } | undefined;
  const ver = VISTAS.includes(String(cfg?.resumen)) ? String(cfg?.resumen) : "direccion", mods = L.filter((x) => x.tipo === "modulo").sort((a, b) => a.orden.localeCompare(b.orden));
  if (!yo.dir && ver !== "equipo" && !(ver === "guias" && mods.some((m) => m.guiaId === yo.id))) return null;
  return {
    yo, ver, estados: ESTADOS, plan: L.filter((x) => x.tipo === "encuentro").sort((a, b) => a.orden.localeCompare(b.orden)).map((x) => limpio(x as unknown as Record<string, unknown>)),
    modulos: mods.map((m) => ({ ...limpio(m as unknown as Record<string, unknown>), aprende: aprendices(m), edita: yo.dir || m.guiaId === yo.id })),
  };
}
export const uno = async (id: string) => { const x = (await q("Capacita").eq("_id", id).limit(1).find()).items[0] as Modulo | undefined; return x && (limpio(x as unknown as Record<string, unknown>) as unknown as Modulo); };
export const guarda = (m: Partial<Modulo> & { _id: string }) => save("Capacita", m as unknown as Record<string, unknown>);
