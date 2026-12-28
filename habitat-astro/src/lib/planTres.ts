// Plan de 3 cuotas con débito automático de Mercado Pago, para ponerse al día con lo que se debe.
//  · Cada deuda tiene su propio plan en Mercado Pago (3 cobros mensuales y se corta solo) y su código, que viaja en la descripción de cada cobro.
//  · El link de los mails es /api/pagar?plan=<código>: no deja activar dos veces el mismo plan (cuota compartida) ni pagar algo ya saldado.
//  · Un mes figura pago recién cuando los cobros del plan lo cubren (con 4 meses en 3 cuotas: 1, 2 y 4 meses).
//  · Lo dispara la dirección: /api/avisos?plan3=prueba|enviar, solo si TutConfig «planTres» tiene el permiso de hoy y la lista
//    {"permiso":"enviar-AAAA-MM-DD","lista":[{"id":"<alumno>","total":114000}]}. En «prueba» se crean los planes y los mails van solo al remitente.
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { mandar, marco, p } from "./sem";
import { esc } from "./vol";
import { impagos, nombreMes, type Plan, type Cobro } from "./fin";
import { WEB } from "./pagoCuota";
import { token } from "./mp";

const q = auth.elevate(items.query);
const save = auth.elevate(items.save);
export const CUOTAS = 3;
export type PlanTres = { codigo: string; alumnoId: string; meses: string[]; total: number; cuota: number; mpId: string; url: string };
type Alumno = { _id: string; title?: string; email?: string; activo?: boolean; cuotaCon?: string };

const idDe = (codigo: string) => "plan3|" + codigo;
export const motivo = (codigo: string) => `Habitat · Plan de ${CUOTAS} cuotas · ${codigo}`;
/** El código del plan, si la descripción de un cobro lo trae. */
export const codigoDe = (t: unknown) => (/plan de 3 cuotas\W+([0-9a-f]{12})\b/i.exec(String(t || "")) || [])[1] || "";
/** Cuántos meses quedan cubiertos después de k cobros. */
export const cubiertos = (k: number, meses: number) => Math.floor((Math.min(k, CUOTAS) * meses) / CUOTAS);
export const cuotaDe = (total: number) => Math.round(total / CUOTAS);

async function mp(path: string, init?: RequestInit) {
  const t = await token(1);
  if (!t) throw new Error("Falta la clave de Mercado Pago.");
  const r = await fetch("https://api.mercadopago.com" + path, { ...init, headers: { authorization: "Bearer " + t, "content-type": "application/json" } });
  const x = await r.text();
  if (!r.ok) { console.error("plan3 mp", r.status, x.slice(0, 300)); throw new Error("Mercado Pago no respondió. Probá de nuevo en un ratito."); }
  return x ? JSON.parse(x) : {};
}
export async function leer(codigo: string): Promise<PlanTres | null> {
  if (!/^[0-9a-f]{12}$/.test(codigo)) return null;
  const it = (await q("TutConfig").eq("_id", idDe(codigo)).limit(1).find()).items[0] as { valor?: string } | undefined;
  return it?.valor ? (JSON.parse(it.valor) as PlanTres) : null;
}
const deuda = async (alumnoId: string, hoyMes: string) => impagos(
  (await q("FinPlanes").eq("alumnoId", alumnoId).limit(50).find()).items as unknown as Plan[],
  (await q("FinCobros").eq("alumnoId", alumnoId).limit(500).find()).items as unknown as Cobro[], hoyMes);
const hoyAR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);

/** A dónde lleva el link: a Mercado Pago, o un aviso si ya está activo o saldado. */
export async function abrir(codigo: string): Promise<{ url?: string; aviso?: string }> {
  const pl = await leer(codigo);
  if (!pl) return { aviso: "Este link no es válido. Escribinos y lo vemos." };
  const debe = (await deuda(pl.alumnoId, hoyAR().slice(0, 7))).map((x) => x.mes);
  if (!pl.meses.some((m) => debe.includes(m))) return { aviso: "¡Gracias! Estas cuotas ya figuran pagas." };
  if (debe.filter((m) => pl.meses.includes(m)).length < pl.meses.length && !(await activos(pl))) return { aviso: "Una parte de estas cuotas ya figura paga. Escribinos y te armamos un plan por lo que falta." };
  if (await activos(pl)) return { aviso: "El plan de 3 cuotas ya está activo. Se cobra solo, no hace falta hacer nada más." };
  return { url: pl.url };
}
const activos = async (pl: PlanTres) => (((await mp(`/preapproval/search?preapproval_plan_id=${encodeURIComponent(pl.mpId)}&limit=20`)).results || []) as { status?: string }[]).some((s) => s.status === "authorized" || s.status === "paused" || s.status === "finished");

/** Un plan por alumno y deuda: si ya existe con el mismo total y los mismos meses, es ese. */
async function plan(alumnoId: string, meses: string[], total: number, hechos: PlanTres[]): Promise<PlanTres> {
  const ya = hechos.find((x) => x.alumnoId === alumnoId && x.total === total && x.meses.join() === meses.join());
  if (ya) return ya;
  const codigo = crypto.randomUUID().replace(/-/g, "").slice(0, 12), cuota = cuotaDe(total);
  const r = await mp("/preapproval_plan", { method: "POST", body: JSON.stringify({ reason: motivo(codigo), back_url: `${WEB}/campus.html`, auto_recurring: { frequency: 1, frequency_type: "months", repetitions: CUOTAS, transaction_amount: cuota, currency_id: "ARS" } }) });
  if (!r.id || !r.init_point || Number(r.auto_recurring?.repetitions) !== CUOTAS || Number(r.auto_recurring?.transaction_amount) !== cuota) throw new Error("Mercado Pago no creó el plan como se pidió.");
  const pl: PlanTres = { codigo, alumnoId, meses, total, cuota, mpId: String(r.id), url: String(r.init_point) };
  await save("TutConfig", { _id: idDe(codigo), title: "Plan de 3 cuotas", valor: JSON.stringify(pl) });
  return pl;
}

const plata = (n: number) => "$" + n.toLocaleString("es-AR");
const yLista = (L: string[]) => (L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " y " + L[L.length - 1]);
const pila = (t: unknown) => String(t || "").trim().split(/\s+/)[0] || "";
const nr = (t: unknown) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
export const ASUNTO = "Cerremos juntos el año en Habitat 🙌🏽";

export function htmlPlan(pl: PlanTres, saludo: string, plural: boolean, hoyMes: string) {
  const ms = yLista(pl.meses.map((m) => nombreMes(m, hoyMes))), una = pl.meses.length === 1, v = (s: string, d: string) => (plural ? d : s);
  const que = una ? `${v("figurás con una deuda por la cuota de", "figuran con una deuda por la cuota compartida de")} ${ms}, de <b>${plata(pl.total)}</b>.` : `${v("figurás con una deuda por las cuotas de", "figuran con una deuda por las cuotas compartidas de")} ${ms}. Con los recargos suma <b>${plata(pl.total)}</b>.`;
  const boton = `<p style="margin:14px 0 6px"><a href="${WEB}/api/pagar?plan=${pl.codigo}" style="background:#009ee3;color:#fff;font:700 16px Arial;padding:14px 22px;border-radius:999px;text-decoration:none;display:inline-block">💳 Activar mis 3 cuotas de ${plata(pl.cuota)}</a></p>`.replace("mis 3", v("mis 3", "las 3"));
  const caja = (t: string, c: string) => `<div style="background:#fff;border:1px solid #e6dccb;border-radius:14px;padding:14px 16px;margin:6px 0 14px"><p style="font:700 16px Arial;margin:0 0 6px">${t}</p>${c}</div>`;
  const cuerpo = p(`Hola ${esc(saludo)}! Gracias por haber sido parte de Habitat este año.`) + p(`Estamos cerrando las cuentas de 2026 y ${que}`) + p(v("Podés elegir cómo ponerte al día:", "Pueden elegir cómo ponerse al día:"))
    + caja("En 3 cuotas, con débito automático", p(`Son 3 cuotas de <b>${plata(pl.cuota)}</b>, sin interés. ${v("Activás", "Activan")} el débito una sola vez con Mercado Pago: la primera cuota se cobra al activarlo y las otras dos, los dos meses siguientes. Después se corta solo.${plural ? " Alcanza con que lo active uno de los dos." : ""}`) + boton)
    + caja("Todo junto, por transferencia", p(`${v("Transferí", "Transfieran")} ${plata(pl.total)} al alias <b>habitatcfm</b> y ${v("respondé", "respondan")} este mail con el comprobante.`))
    + p(v("Si ya pagaste, mandanos el comprobante y lo registramos. Y si necesitás hablarlo, respondé este mail.", "Si ya pagaron, mándennos el comprobante y lo registramos. Y si necesitan hablarlo, respondan este mail.")) + p("Un abrazo,<br>El equipo de Habitat");
  return marco("Habitat · Tu cuota", "Cerremos juntos el año", cuerpo, `<a href="${WEB}/campus.html" style="color:#b8904f">habitat-cfm.org/campus</a>`);
}

export async function planTres(modo: string, hoy: string, remitente: string) {
  if (modo !== "prueba" && modo !== "enviar") return { error: "modo" };
  const c = (await q("TutConfig").eq("_id", "planTres").limit(1).find()).items[0] as { valor?: string } | undefined;
  let cfg: { permiso?: string; lista?: { id: string; total: number }[] } = {};
  try { cfg = JSON.parse(c?.valor || "{}"); } catch { /* sin permiso */ }
  if (cfg.permiso !== modo + "-" + hoy || !cfg.lista?.length) return { error: "Falta el permiso de hoy en TutConfig «planTres»." };
  // el permiso se usa una sola vez: dos pedidos juntos no mandan doble
  await save("TutConfig", { _id: "planTres", title: "Permiso del día para el plan de 3 cuotas", valor: JSON.stringify({ permiso: "usado-" + hoy, lista: cfg.lista }) });
  const mes = hoy.slice(0, 7), al = (await q("TutAlumnos").limit(1000).find()).items as unknown as Alumno[];
  const hechos = ((await q("TutConfig").startsWith("_id", "plan3|").limit(1000).find()).items as { valor?: string }[]).map((x) => JSON.parse(x.valor || "{}") as PlanTres);
  const avisados = new Set(((await q("FinAvisos").eq("mes", mes).eq("tipo", "plan3").limit(1000).find()).items as unknown as { alumnoId: string }[]).map((x) => x.alumnoId));
  let planes = 0, enviados = 0, ya = 0, alDia = 0; const fallas: string[] = [];
  for (const d of cfg.lista) {
    try {
      const a = al.find((x) => x._id === d.id && x.activo !== false);
      if (!a || !(d.total > 0)) throw new Error("alumno o total");
      const meses = [...new Set((await deuda(a._id, mes)).map((x) => x.mes))].sort();
      if (!meses.length) { alDia++; continue; }
      const socio = a.cuotaCon ? al.find((x) => x._id !== a._id && nr(x.title) === nr(a.cuotaCon)) : undefined;
      if (a.cuotaCon && !socio) throw new Error("cuota compartida sin pareja");
      const pl = await plan(a._id, meses, d.total, hechos); planes++;
      const html = htmlPlan(pl, socio ? pila(a.title) + " y " + pila(socio.title) : pila(a.title), !!socio, mes);
      if (modo === "prueba") { const r = await mandar(remitente, "[Prueba] " + ASUNTO, html, remitente, "Habitat CFM"); if (r.ok) enviados++; else fallas.push(d.id + ": mail " + r.status); continue; }
      for (const x of [a, socio]) {
        if (!x) continue;
        if (avisados.has(x._id)) { ya++; continue; }
        if (!x.email) { fallas.push(x._id + ": sin mail"); continue; }
        const r = await mandar(x.email, ASUNTO, html, remitente, "Habitat CFM");
        if (!r.ok) { fallas.push(x._id + ": mail " + r.status); continue; }
        enviados++; await save("FinAvisos", { _id: mes + "|plan3|" + x._id, mes, tipo: "plan3", alumnoId: x._id, fecha: hoy });
      }
    } catch (e) { fallas.push(d.id + ": " + String((e as Error).message || e)); }
  }
  // la respuesta es pública: solo cantidades. El detalle de las fallas queda en TutConfig.
  await save("TutConfig", { _id: "planTresUltimo", title: "Último envío del plan de 3 cuotas", valor: JSON.stringify({ modo, hoy, planes, enviados, ya, alDia, fallas }) });
  return { modo, planes, enviados, ya, alDia, fallas: fallas.length };
}
