// Estado de pago de cada mes, con las mismas reglas que usaba el Excel de Raquel.
// Cada plan pertenece a un CICLO (el año lectivo). Sus meses (inicio, desde, hasta) son de ese año y de ningún otro:
// la deuda de un ciclo sigue viva cuando cambia el año, y un plan viejo no genera cuotas nuevas.
export type Plan = { _id?: string; alumnoId: string; escuela: string; ciclo?: number; formaPago?: string; inicio?: number; especial?: string; desde?: number | null; hasta?: number | null };
export type Cobro = { alumnoId: string; escuela: string; mes: string; monto?: number; estado?: string };
export type EstadoMes = "becado" | "nada" | "baja" | "especial" | "pago" | "debe" | "pendiente" | "futuro";

// Los planes cargados antes de que existiera el campo «ciclo» son todos de 2026.
export const CICLO_BASE = 2026;
export const cicloDe = (p: { ciclo?: number | string | null }) => { const c = Math.round(Number(p.ciclo)); return c >= 2020 && c <= 2100 ? c : CICLO_BASE; };
// El de 2026 conserva su identificador de siempre; los demás llevan el año, así el mismo alumno puede repetir escuela en otro ciclo.
export const idPlan = (alumnoId: string, escuelaId: string, ciclo: number) => alumnoId + "|" + escuelaId + (ciclo === CICLO_BASE ? "" : "|" + ciclo);
const dos = (m: number) => String(m).padStart(2, "0");
export const esImpago = (e: EstadoMes) => e === "debe" || e === "pendiente";

export function estadoMes(p: Plan, cobros: Cobro[], mes: string, hoyMes: string): EstadoMes {
  if (+mes.slice(0, 4) !== cicloDe(p)) return "nada";
  const m = +mes.slice(5, 7), esp = String(p.especial || "").toLowerCase();
  if (/becad/i.test(p.formaPago || "") || esp.includes("becad")) return "becado";
  if (m < (p.inicio || 3)) return "nada";
  const dentro = p.desde != null && m >= (p.desde || 0) && m <= (p.hasta || 12);
  if (esp.includes("baja") && dentro) return "baja";
  if (esp && dentro) return "especial";
  const pago = cobros.filter((c) => c.alumnoId === p.alumnoId && c.escuela === p.escuela && c.mes === mes && (c.estado || "Aprobado") === "Aprobado").reduce((a, c) => a + (c.monto || 0), 0);
  if (pago > 0) return "pago";
  return mes < hoyMes ? "debe" : mes === hoyMes ? "pendiente" : "futuro";
}

/** Los meses del ciclo de un plan que ya empezaron, en orden, con su estado. Es el único lugar que recorre meses. */
export function mesesDe(p: Plan, cobros: Cobro[], hoyMes: string) {
  const out: { mes: string; estado: EstadoMes }[] = [];
  for (let m = 1; m <= 12; m++) { const mes = cicloDe(p) + "-" + dos(m); if (mes > hoyMes) break; const estado = estadoMes(p, cobros, mes, hoyMes); if (estado !== "nada") out.push({ mes, estado }); }
  return out;
}
/** Todo lo que falta pagar de esos planes, del mes más viejo al más nuevo, sin importar el año. */
export const impagos = (planes: Plan[], cobros: Cobro[], hoyMes: string) =>
  planes.flatMap((plan) => mesesDe(plan, cobros, hoyMes).filter((x) => esImpago(x.estado)).map((x) => ({ ...x, plan }))).sort((a, b) => a.mes.localeCompare(b.mes));
/** ¿Hay cuota este mes? (en enero y febrero, entre un ciclo y otro, no) */
export const hayCuota = (planes: Plan[], hoyMes: string) => planes.some((p) => !["nada", "becado", "baja"].includes(estadoMes(p, [], hoyMes, hoyMes)));

const MS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
/** «octubre», o «octubre de 2026» cuando ya es otro año. */
export const nombreMes = (mes: string, hoyMes: string) => MS[+mes.slice(5, 7) - 1] + (mes.slice(0, 4) === hoyMes.slice(0, 4) ? "" : " de " + mes.slice(0, 4));

// Para el panel de tutores: un sí/no por alumno y mes (al día si todas sus escuelas están cubiertas).
export function pagosTutor(planes: Plan[], cobros: Cobro[], hoyMes: string) {
  const out: { _id: string; alumnoId: string; mes: string; pagado: boolean; por: string }[] = [];
  const by: Record<string, Plan[]> = {};
  planes.forEach((p) => (by[p.alumnoId] = by[p.alumnoId] || []).push(p));
  for (const [a, ps] of Object.entries(by)) {
    const mes: Record<string, EstadoMes[]> = {};
    for (const p of ps) for (const x of mesesDe(p, cobros, hoyMes)) (mes[x.mes] = mes[x.mes] || []).push(x.estado);
    for (const m of Object.keys(mes).sort()) if (mes[m].some((e) => e !== "becado")) out.push({ _id: a + "|" + m, alumnoId: a, mes: m, pagado: !mes[m].some(esImpago), por: "Finanzas" });
  }
  return out;
}
