// Clases 2027: la propuesta de clases y profes que la dirección revisa y confirma entre los tres antes de escribirle a cada profe.
// Las clases viven en Wix (PlanClases) y lo que dice cada director, aparte (PlanVotos): así dos personas pueden revisar a la vez sin pisarse.
import { q, save, todos } from "./sem";

export const HASTA = "2027-01-20"; // último día para revisar (incluido)
export type Clase = { _id: string; fecha: string; programa: string; modulo?: string; title: string; profe?: string; tipo: string; nota?: string; yaDio?: string; ultimo?: string };
export type Voto = { _id: string; claseId: string; por: string; estado: "ok" | "cambio"; comentario?: string; fecha?: string; sello?: string };
export type Dir = { _id: string; title?: string };

/** Lo que cada uno aprobó. Si cambia la fecha, el tema o el profe, los «está bien» anteriores dejan de valer y hay que mirarla de nuevo. */
export const sello = (c: Clase) => [c.fecha, c.modulo || "", c.title, c.profe || ""].join("|");
export const seRevisa = (c: Clase) => c.tipo === "Clase" || c.tipo === "Intro";
export const seMueve = (c: Clase) => seRevisa(c) || c.tipo === "Libre" || c.tipo === "Examen";
const ahora = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 16);
const limpio = <T extends Record<string, unknown>>(x: T) => { const { _createdDate, _updatedDate, _owner, ...y } = x; return y as T; };

export const clase = async (id: string) => { const x = (await q("PlanClases").eq("_id", id).limit(1).find()).items[0] as Clase | undefined; return x && limpio(x); };
export const directores = async (): Promise<Dir[]> => ((await q("TutTutores").eq("rol", "director").limit(20).find()).items as Dir[]).map((d) => ({ _id: d._id, title: d.title }));

export async function vota(c: Clase, d: Dir, estado: Voto["estado"], comentario = "") {
  const v: Voto = { _id: c._id + "|" + d._id, claseId: c._id, por: d._id, estado, comentario, fecha: ahora(), sello: sello(c) };
  await save("PlanVotos", v as unknown as Record<string, unknown>);
}
export async function desvota(c: Clase, d: Dir) {
  // se guarda vacío en lugar de borrar: el sello en blanco nunca coincide con una clase
  await save("PlanVotos", { _id: c._id + "|" + d._id, claseId: c._id, por: d._id, estado: "ok", comentario: "", fecha: ahora(), sello: "" });
}
export async function guarda(c: Clase, d: Dir, que: string) {
  const x = { ...c, ultimo: `${String(d.title || "").split(/\s+/)[0]} · ${que}`.slice(0, 200) };
  await save("PlanClases", x as unknown as Record<string, unknown>);
  return x;
}
/** Cambia dos clases de fecha entre sí. La nota (feriado, finde largo) es de la fecha y se queda donde está. */
export async function permuta(a: Clase, b: Clase, d: Dir) {
  const pasa = (en: Clase, de: Clase): Clase => ({ ...en, modulo: de.modulo, title: de.title, profe: de.profe, tipo: de.tipo, yaDio: de.yaDio });
  const na = pasa(a, b), nb = pasa(b, a);
  await guarda(na, d, "cambió la fecha"); await guarda(nb, d, "cambió la fecha");
  for (const c of [na, nb]) if (seRevisa(c)) await vota(c, d, "ok");
}

export async function panel(yo: Dir) {
  const [cs, vs, ds] = await Promise.all([todos<Clase>("PlanClases"), todos<Voto>("PlanVotos"), directores()]);
  const S = new Map(cs.map((c) => [c._id, sello(c)]));
  return {
    me: yo._id, directores: ds, hasta: HASTA,
    clases: cs.map((c) => ({ ...limpio(c as unknown as Record<string, unknown>), revisa: seRevisa(c), mueve: seMueve(c), sello: sello(c) })).sort((a, b) => String((a as unknown as Clase).fecha).localeCompare(String((b as unknown as Clase).fecha))),
    votos: vs.filter((v) => v.sello && S.has(v.claseId)).map((v) => ({ claseId: v.claseId, por: v.por, estado: v.estado, comentario: v.comentario || "", fecha: v.fecha, vale: v.sello === S.get(v.claseId) })),
  };
}
