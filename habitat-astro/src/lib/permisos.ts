// Quién puede ver y cambiar qué en Habitat. Es el único lugar donde se decide: lo que no está escrito acá, se niega.
// La tabla es la que aprobó la dirección el 25/12/2026. Cambiar un permiso es cambiar un renglón (y su prueba en pruebas/permisos.prueba.ts).
export type Rol = "alumno" | "tutor" | "voluntario" | "profe" | "lista" | "organiza" | "finanzas" | "direccion";
// no: nada · propio: lo de uno · suyos: los alumnos que acompaña · clase: su clase, por 3 días · totales: cantidades sin nombres · estado: al día o pendiente · todo
export type Alcance = "no" | "propio" | "suyos" | "clase" | "totales" | "estado" | "todo";
export type Dato = "nombre" | "contacto" | "pastoral" | "asistencia" | "examenes" | "cuotas" | "oracion" | "familias" | "voluntarios";
export const TABLA: Record<Dato, Partial<Record<Rol, Alcance>>> = {
  // Nombre y carrera, sin ningún otro dato: hace falta para anotar quién estuvo en el tiempo de mesa.
  nombre: { alumno: "propio", tutor: "todo", voluntario: "clase", lista: "todo", organiza: "todo", finanzas: "todo", direccion: "todo" },
  contacto: { alumno: "propio", tutor: "suyos", finanzas: "todo", direccion: "todo" },
  pastoral: { tutor: "suyos", direccion: "todo" },
  asistencia: { alumno: "propio", tutor: "suyos", voluntario: "clase", profe: "totales", lista: "todo", direccion: "todo" },
  examenes: { alumno: "propio", tutor: "suyos", profe: "totales", direccion: "todo" },
  cuotas: { alumno: "propio", tutor: "estado", finanzas: "todo", direccion: "todo" },
  oracion: { voluntario: "suyos", profe: "propio", direccion: "todo" },
  familias: { tutor: "suyos", organiza: "todo", direccion: "todo" },
  voluntarios: { organiza: "todo", direccion: "todo" },
};
// «lista» y «organiza» son los permisos que la dirección ya le daba a una persona del equipo para pasar lista de todos o armar el servicio.

export type Equipo = { _id: string; title?: string; email?: string; pareja?: string; rol?: string; lista?: boolean; pagos?: boolean; org?: boolean; gastos?: boolean };
export const roles = (m: Equipo): Rol[] => (m.rol === "director" ? ["direccion"] : ["tutor", ...(m.lista ? ["lista" as const] : []), ...(m.org ? ["organiza" as const] : []), ...(m.gastos || m.pagos ? ["finanzas" as const] : [])]);

const duo = (t: unknown) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/\s*(?:,|&|\/|\+|\sy\s|\se\s)\s*/).map((x) => x.trim()).filter(Boolean).sort().join("|");
/** ¿Lo acompaña esta persona? Se compara la dupla entera («Ana y Luis» = «Luis y Ana»), nunca un pedazo del nombre. */
export const esSuyo = (m: Equipo, r?: { tutores?: unknown } | null) => !!r && !!duo(m.pareja) && duo(m.pareja) === duo(r.tutores);

/** La puerta: ¿puede esta persona del equipo con este dato de este alumno (o jugador)? */
export function puede(m: Equipo, dato: Dato, de?: { tutores?: unknown } | null) {
  return roles(m).some((r) => { const a = TABLA[dato][r]; return a === "todo" || ((a === "suyos" || a === "estado") && esSuyo(m, de)); });
}
/** ¿Lo puede ver de todos, sin importar quién los acompaña? */
export const todo = (m: Equipo, dato: Dato) => roles(m).some((r) => TABLA[dato][r] === "todo");

type F = Record<string, unknown>;
const elige = (x: F, L: string[]) => Object.fromEntries(L.filter((k) => k in x).map((k) => [k, x[k]]));
const BASE = ["_id", "title", "carreras", "modalidad", "activo", "tutores"], CONTACTO = ["ciudad", "email", "telefono"], CUOTA = ["formaPago", "matricula", "cuota", "cuotaCon", "cuotaDetalle"];
/** La ficha de un alumno, con los campos que esta persona puede ver y ninguno más. */
export function fichaDe(m: Equipo, a: F): F | null {
  if (m.rol === "director") return a;
  const c = puede(m, "contacto", a), p = puede(m, "pastoral", a), asis = puede(m, "asistencia", a), q = todo(m, "cuotas"); if (!c && !p && !asis && !q) return null;
  return { ...elige(a, BASE), ...(c ? elige(a, CONTACTO) : {}), ...(p ? elige(a, ["cumple", "notas"]) : {}), ...(q ? elige(a, CUOTA) : {}), ...(esSuyo(m, a) ? {} : { ajeno: true }) };
}

type Pago = { alumnoId: string; mes: string; pagado: boolean };
type Datos = { alumnos: F[]; asistencia: F[]; pagos: Pago[]; evaluaciones: F[]; grupo: F[]; seguimientos: F[]; mesa: F[]; tally: F[]; tutores: F[]; voluntarios: F[]; jugadores: F[]; materiales: F[] };
const mia = (m: Equipo, x: F) => [x.por, x.tutor].some((v) => !!v && (v === m.title || v === m.email || (!!duo(m.pareja) && duo(v) === duo(m.pareja))));
/** Lo que recibe el panel de tutores. Cada lista sale ya recortada: la pantalla no tiene nada que esconder. */
export function vistaPanel(m: Equipo, d: Datos, hoyMes: string) {
  const A = new Map(d.alumnos.map((a) => [String(a._id), a])), ve = (dato: Dato) => (x: F) => puede(m, dato, A.get(String(x.alumnoId))), cuotas = todo(m, "cuotas");
  const debe = new Set(d.pagos.filter((p) => !p.pagado && p.mes <= hoyMes).map((p) => p.alumnoId));
  return {
    nombres: d.alumnos.filter((a) => a.activo !== false).map((a) => elige(a, ["_id", "title", "carreras"])),
    alumnos: d.alumnos.map((a) => fichaDe(m, a)).filter((a): a is F => !!a),
    asistencia: d.asistencia.filter(ve("asistencia")), evaluaciones: d.evaluaciones.filter(ve("examenes")), grupo: d.grupo.filter(ve("pastoral")), seguimientos: d.seguimientos.filter(ve("pastoral")),
    // Quien no lleva las cuotas recibe una sola palabra por alumno: al día o pendiente.
    pagos: cuotas ? d.pagos : [], cuotas: cuotas ? null : Object.fromEntries(d.alumnos.filter((a) => puede(m, "cuotas", a)).map((a) => [String(a._id), debe.has(String(a._id)) ? "pendiente" : "dia"])),
    // De las mesas ajenas se sabe que están cargadas, sin lo que se habló.
    mesa: d.mesa.map((x) => (m.rol === "director" || mia(m, x) ? x : { ...elige(x, ["_id", "fecha", "programa", "tutor"]), ajena: true })),
    tally: d.tally.filter((x) => m.rol === "director" || (!!x.sugerido && puede(m, "examenes", A.get(String(x.sugerido))))),
    tutores: d.tutores.map(({ email, ...t }) => (m.rol === "director" ? { email, ...t } : elige(t, ["_id", "title", "pareja", "rol"]))),
    voluntarios: d.voluntarios.map(({ clave, ...v }) => (m.rol === "director" ? { clave, ...v } : todo(m, "voluntarios") ? v : elige(v, ["_id", "title", "activo"]))),
    jugadores: d.jugadores.filter((j) => puede(m, "familias", j)).map(({ email, ...j }) => (todo(m, "familias") ? { ...j, email } : j)),
    materiales: todo(m, "voluntarios") ? d.materiales : [],
  };
}
/** Hasta dónde llegó la mitad de cada carrera, para comparar sin mostrar a nadie. */
export function medianas(alumnos: F[], evaluaciones: F[], progs: (t: unknown) => string[]) {
  const n: Record<string, Set<string>> = {}; for (const e of evaluaciones) if (e.ok !== false) (n[e.alumnoId + "|" + e.programa] ??= new Set()).add(String(e.item));
  return Object.fromEntries(["Maranata", "Liderazgo", "Adoración"].map((p) => { const L = alumnos.filter((a) => a.activo !== false && progs(a.carreras).includes(p)).map((a) => n[a._id + "|" + p]?.size || 0).sort((x, y) => x - y); return [p, L.length ? L[Math.floor(L.length / 2)] : 0]; }));
}
/** Para corregir o borrar una nota: quien la escribió o la dirección. */
export const esAutor = (m: Equipo, x?: F | null) => m.rol === "director" || (!!x && mia(m, x));
