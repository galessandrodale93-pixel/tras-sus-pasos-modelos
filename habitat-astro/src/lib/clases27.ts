// Clases 2027: la propuesta de clases y profes que la dirección revisa y confirma entre los tres antes de escribirle a cada profe.
// Las clases viven en Wix (PlanClases) y lo que dice cada director, aparte (PlanVotos): así dos personas pueden revisar a la vez sin pisarse.
import { q, save, todos } from "./sem";

export const HASTA = "2027-01-20"; // último día para revisar (incluido)
export type Clase = { _id: string; fecha: string; programa: string; modulo?: string; title: string; profe?: string; tipo: string; nota?: string; yaDio?: string; ultimo?: string };
export type Voto = { _id: string; claseId: string; por: string; estado: "ok" | "cambio"; comentario?: string; fecha?: string; sello?: string };
export type Dir = { _id: string; title?: string };

/** Lo que cada uno aprobó. Si cambia la fecha, el tema o el profe, los «está bien» anteriores dejan de valer y hay que mirarla de nuevo. */
export const sello = (c: Clase) => [c.fecha, c.modulo || "", c.title, c.profe || ""].join("|");
export const esEncuentro = (c: Clase) => c.tipo === "Encuentro"; // Zarza, Selah, Noche de Avivamiento, campamento
export const seRevisa = (c: Clase) => c.tipo === "Clase" || c.tipo === "Intro" || esEncuentro(c);
export const seMueve = (c: Clase) => !esEncuentro(c) && seRevisa(c) || c.tipo === "Libre" || c.tipo === "Examen";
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

const dia = (f: string) => new Date(f + "T12:00:00Z").getUTCDay(), corta = (f: string) => +f.slice(8, 10) + "/" + +f.slice(5, 7);
/** Los encuentros van a cualquier fecha libre, con dos reglas: Zarza, Selah y la Noche de Avivamiento son siempre viernes, y nunca dos viernes seguidos. */
export async function pasaA(c: Clase, fecha: string, d: Dir): Promise<string> {
  if (!/^2027-\d{2}-\d{2}$/.test(fecha) || new Date(fecha + "T12:00:00Z").toISOString().slice(0, 10) !== fecha) return "Elegí una fecha de 2027.";
  if (fecha === c.fecha) return "Ya está en esa fecha.";
  const deViernes = (m = "") => /^(Zarza|Selah|Noche)/.test(m);
  if (deViernes(c.modulo)) {
    if (dia(fecha) !== 5) return `El ${corta(fecha)} no es viernes. ${c.title} va siempre un viernes.`;
    const cerca = (await todos<Clase>("PlanClases")).find((x) => esEncuentro(x) && x._id !== c._id && deViernes(x.modulo) && Math.abs(Date.parse(x.fecha) - Date.parse(fecha)) < 14 * 864e5);
    if (cerca) return `Quedaría seguido con ${cerca.title} del ${corta(cerca.fecha)}. Dejá al menos un viernes libre en el medio.`;
  }
  // la nota habla de la fecha anterior: se va con ella
  await vota(await guarda({ ...c, fecha, nota: "" }, d, `fecha: ${corta(c.fecha)} → ${corta(fecha)}`), d, "ok");
  return "";
}

// ---- el equipo de los sábados: una persona por puesto en cada turno (PlanTurnos). Es propuesta: no pasa a Mi servicio ni manda avisos.
export const PUESTOS = ["limpieza", "audio", "presencial", "zoom"] as const;
export type Turno = { _id: string; fecha: string; programa: string; ultimo?: string } & Record<(typeof PUESTOS)[number], string>;
export const selloT = (t: Turno) => PUESTOS.map((p) => t[p] || "").join("|");
export async function guardaTurno(id: string, visto: string, nuevo: Record<string, string>, d: Dir): Promise<string> {
  const T = await todos<Turno>("PlanTurnos"), t = T.find((x) => x._id === id); if (!t) return "No encontramos ese turno.";
  if (selloT(t) !== visto) return "Alguien cambió este turno recién. Ya te lo mostramos al día: miralo y probá de nuevo.";
  const n = { ...limpio(t as unknown as Record<string, unknown>) } as unknown as Turno, cambios: string[] = [];
  for (const p of PUESTOS) if ((nuevo[p] || "") !== (t[p] || "")) { cambios.push(`${t[p] || "nadie"} → ${nuevo[p] || "nadie"}`); n[p] = nuevo[p] || ""; }
  if (!cambios.length) return "No cambiaste nada.";
  const G = PUESTOS.map((p) => n[p]).filter(Boolean), rep = G.find((x, i) => G.indexOf(x) !== i); if (rep) return `${rep} quedó en dos puestos a la vez.`;
  n.ultimo = `${String(d.title || "").split(/\s+/)[0]} · ${cambios.join(", ")}`.slice(0, 200);
  await save("PlanTurnos", n as unknown as Record<string, unknown>); return "";
}

export async function panel(yo: Dir) {
  const [cs, vs, ds, ts] = await Promise.all([todos<Clase>("PlanClases"), todos<Voto>("PlanVotos"), directores(), todos<Turno>("PlanTurnos")]);
  const S = new Map(cs.map((c) => [c._id, sello(c)]));
  return {
    me: yo._id, directores: ds, hasta: HASTA,
    turnos: ts.map((t) => ({ ...limpio(t as unknown as Record<string, unknown>), sello: selloT(t) })),
    clases: cs.map((c) => ({ ...limpio(c as unknown as Record<string, unknown>), revisa: seRevisa(c), encuentro: esEncuentro(c), mueve: seMueve(c), sello: sello(c) })).sort((a, b) => String((a as unknown as Clase).fecha).localeCompare(String((b as unknown as Clase).fecha))),
    votos: vs.filter((v) => v.sello && S.has(v.claseId)).map((v) => ({ claseId: v.claseId, por: v.por, estado: v.estado, comentario: v.comentario || "", fecha: v.fecha, vale: v.sello === S.get(v.claseId) })),
  };
}
