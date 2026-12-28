// Mercado Pago → Finanzas. La clave la carga la dirección en el gestor de claves de Wix (MP_ACCESS_TOKEN);
// nunca está en el código. Cada pago aprobado se guarda en FinIngresos y se clasifica:
// siembra automática (suscripción), cuota de un alumno (por nombre o email), alguien recordado, libros, o "Por clasificar".
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { secrets } from "@wix/secrets";
import { q, todos, guardar, hoyAR, desdePago, mandar, marco, p, slug } from "./sem";
import { esc } from "./vol";
import { registrarSalida } from "./salidas";
import { cicloDe, impagos, type Plan, type Cobro } from "./fin";
import { libroDesdeIngreso } from "./libro";
import { leerRef } from "./cursoAlta";
import { altaPorPago } from "./pagoCurso";
import { codigoDe, cubiertos, leer as leerPlan } from "./planTres";

const getSecret = auth.elevate(secrets.getSecretValue);
const rem = auth.elevate(items.remove);
export const TIPOS_ING = ["Siembra automática", "Siembra puntual", "Kids & Hero", "Libros", "Cursos online", "Efectivo", "Cuota de alumno (MP)", "Transferencia entre cuentas propias", "Aporte de la familia", "Devolución (no es ingreso)", "Otro", "Por clasificar"];
// No son ingresos nuevos: se ven en la lista pero no suman en los totales ni en el gráfico.
export const NO_SUMA = ["Transferencia entre cuentas propias", "Devolución (no es ingreso)"];
const SIEMBRA = ["Siembra automática", "Siembra puntual"];

export type Ingreso = { _id: string; title?: string; email?: string; fecha: string; mes: string; monto: number; neto?: number; tipo: string; origen: string; alumnoId?: string; pagador?: string; descripcion?: string; estado?: string; nota?: string; por?: string };
type Pagador = { _id: string; title?: string; tipo: string; alumnoId?: string };
type Alumno = { _id: string; title?: string; email?: string };

const nrm = (t: unknown) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const fechaAR = (iso: string) => new Date(Date.parse(iso) - 3 * 3600e3).toISOString().slice(0, 10);

// Cuenta 1: MP_ACCESS_TOKEN (la de Habitat). Cuenta 2: MP_ACCESS_TOKEN_2 (la otra cuenta, con suscripciones viejas).
export const CUENTAS = [1, 2];
export async function token(c = 1) {
  try { const r = await getSecret(c === 1 ? "MP_ACCESS_TOKEN" : "MP_ACCESS_TOKEN_" + c); return (r && r.value) || ""; } catch { return ""; }
}
const pref = (c: number) => (c === 1 ? "mp-" : "mp" + c + "-");
async function mp(path: string, tk: string) {
  const r = await fetch("https://api.mercadopago.com" + path, { headers: { authorization: "Bearer " + tk } });
  if (!r.ok) throw new Error("Mercado Pago respondió " + r.status);
  return r.json();
}

// deno-lint-ignore no-explicit-any
type Pago = any;
// Transferencias desde un banco (CBU/CVU al alias): Mercado Pago pone como «payer» a la propia cuenta,
// así que el que manda de verdad está en point_of_interaction.transaction_data.bank_info.payer.
export function banco(pg: Pago) {
  const bi = (((pg || {}).point_of_interaction || {}).transaction_data || {}).bank_info || {};
  const b = bi.payer || {};
  const nombre = String(b.long_name || b.name || [b.first_name, b.last_name].filter(Boolean).join(" ") || "").replace(/\s+/g, " ").trim();
  const doc = String((b.identification || {}).number || "").replace(/\D/g, "");
  const email = String(b.email || "").toLowerCase();
  const mismo = bi.is_same_bank_account_owner === true || bi.is_same_bank_account_owner === "true";
  if (!nombre && !doc && !email && !mismo) return null;
  return { nombre: nombre.toLowerCase().replace(/(^|\s)\S/g, (x) => x.toUpperCase()), doc, email, mismo };
}
// transferencia de banco al alias/CVU: MP no siempre dice quién la mandó (payer = la propia cuenta)
export const esBanco = (pg: Pago) => String((pg || {}).payment_type_id || "") === "bank_transfer" || String((pg || {}).payment_method_id || "") === "cvu";
const anonima = (pg: Pago) => esBanco(pg) && !banco(pg);
export function clavePagador(pg: Pago) {
  if (anonima(pg)) return "";
  const bk = banco(pg);
  if (bk && (bk.doc || bk.nombre)) return bk.doc ? "d-" + bk.doc : "n-" + slug(bk.nombre);
  const py = pg.payer || {};
  const email = String(py.email || "").toLowerCase();
  if (email && !/@(testuser|mercadopago)\./.test(email)) return "e-" + slug(email);
  const doc = py.identification && py.identification.number;
  if (doc) return "d-" + String(doc).replace(/\D/g, "");
  const n = [py.first_name, py.last_name].filter(Boolean).join(" ");
  return n ? "n-" + slug(n) : "";
}
const nombrePagador = (pg: Pago) => { if (anonima(pg)) return "Transferencia bancaria"; const bk = banco(pg); if (bk && bk.nombre) return bk.nombre; const py = pg.payer || {}; return [py.first_name, py.last_name].filter(Boolean).join(" ") || String(py.email || "") || "Sin nombre"; };
const emailPagador = (pg: Pago) => { if (anonima(pg)) return ""; const bk = banco(pg); if (bk) return bk.email; return String((pg.payer || {}).email || "").toLowerCase(); };
// mismo nombre aunque el banco lo ponga al revés o con el segundo apellido («PEREZ GOMEZ ANA» = «Ana Pérez»)
export const mismoNombre = (a: unknown, b: unknown) => {
  const A = nrm(a).split(" ").filter((t) => t.length > 1), B = nrm(b).split(" ").filter((t) => t.length > 1);
  if (A.length < 2 || B.length < 2) return !!A.length && A.join(" ") === B.join(" ");
  const [c, l] = A.length <= B.length ? [A, B] : [B, A];
  return c.every((t) => l.includes(t));
};
const esSuscripcion = (pg: Pago) => pg.operation_type === "recurring_payment" || !!(pg.metadata && pg.metadata.preapproval_id) || /subscription|preapproval/i.test(String((pg.point_of_interaction || {}).type || ""));

export async function clasificar(pg: Pago, ctx?: { pag: Pagador[]; al: Alumno[] }) {
  const pag = ctx ? ctx.pag : await todos<Pagador>("FinPagadores"), al = ctx ? ctx.al : await todos<Alumno>("TutAlumnos");
  const key = clavePagador(pg), nom = nombrePagador(pg), email = emailPagador(pg);
  const rec = key ? pag.find((x) => x._id === key) : undefined;
  if (rec) return { tipo: rec.tipo, alumnoId: rec.alumnoId || "", key };
  // el Pase Kids & Hero se reconoce por su descripción (el motivo del plan de MP)
  if (/kids\s*&\s*hero/i.test(String(pg.description || "") + " " + String(pg.reason || ""))) return { tipo: "Kids & Hero", alumnoId: "", key };
  // una suscripción puede ser siembra o cuota de clases: queda por clasificar hasta que alguien la confirme
  if (esSuscripcion(pg)) return { tipo: "Por clasificar", alumnoId: "", key };
  const a = al.find((x) => (email && String(x.email || "").toLowerCase() === email) || (nom && mismoNombre(x.title, nom)));
  if (a) return { tipo: "Cuota de alumno (MP)", alumnoId: a._id, key };
  if (/libro|asombro/i.test(String(pg.description || ""))) return { tipo: "Libros", alumnoId: "", key };
  if (/siembra|sembr|ofrenda|donaci/i.test(String(pg.description || ""))) return { tipo: "Siembra puntual", alumnoId: "", key };
  return { tipo: "Por clasificar", alumnoId: "", key };
}

// Guarda (o actualiza) un pago de MP. Si ya estaba clasificado a mano, respeta esa clasificación.
// Solo cuenta lo que COBRA la cuenta de Habitat (collector = la cuenta). Lo que la cuenta paga se ignora
// y, si se había colado, se borra.
// id y email de cada cuenta: los pagos entre las dos cuentas se marcan solos como "entre cuentas propias".
const YO: Record<number, { id: string; email: string; nombre?: string }> = {};
async function yo(tk: string, c = 1) { if (!YO[c]) { const u = await mp("/users/me", tk); YO[c] = { id: String(u.id || ""), email: String(u.email || "").toLowerCase(), nombre: [u.first_name, u.last_name].filter(Boolean).join(" ") }; } return YO[c].id; }
const propias = () => Object.values(YO).map(({ id, email }) => ({ id, email }));
// ¿la mandó una de nuestras cuentas? En transferencias de banco se mira al que manda de verdad, no al «payer».
function deCuentaPropia(pg: Pago) {
  // sin remitente no se puede saber: queda por clasificar (y si coincide con un libro, se avisa)
  if (anonima(pg)) return false;
  const bk = banco(pg);
  if (bk) return bk.mismo || Object.values(YO).some((u) => !!u.nombre && mismoNombre(u.nombre, bk.nombre));
  const py = pg.payer || {};
  return Object.values(YO).some((u) => (u.id && String(py.id || "") === u.id) || (u.email && String(py.email || "").toLowerCase() === u.email));
}
const cobrado = (pg: Pago, me: string) => !!me && String(pg.collector_id || (pg.collector && pg.collector.id) || "") === me;

export async function registrarPago(pg: Pago, ctx?: { pag: Pagador[]; al: Alumno[]; me?: string; c?: number }) {
  if (!pg || !pg.id) return null;
  const c0 = (ctx && ctx.c) || 1, P = pref(c0);
  if (ctx && ctx.me !== undefined && !cobrado(pg, ctx.me)) { await rem("FinIngresos", P + pg.id).catch(() => null); return null; }
  if (pg.status !== "approved") return null;
  if (Number(pg.transaction_amount) <= 0) return null;
  const _id = P + pg.id;
  const prev = (await q("FinIngresos").eq("_id", _id).limit(1).find()).items[0] as Ingreso | undefined;
  const deOtra = deCuentaPropia(pg);
  // una transferencia de banco que antes se tomó sola como «entre cuentas propias» se vuelve a mirar con el remitente real
  const revisar = !!prev && prev.tipo === "Transferencia entre cuentas propias" && prev.por === "Mercado Pago" && esBanco(pg) && !deOtra;
  // pago desde el link de la cuota (external_reference «cuota|alumno|mes»): ya sabemos de quién y de qué mes es
  const ref = /^cuota\|([^|]+)\|(\d{4}-\d{2}(?:,\d{4}-\d{2})*)$/.exec(String(pg.external_reference || ""));
  // pago de un curso desde la página de pago (external_reference «curso|programa|socio|precio»)
  const cur = !!leerRef(pg.external_reference);
  // cobro de un plan de 3 cuotas: el código viene en la descripción (si no viene, se busca en la suscripción)
  let desc = String(pg.description || "");
  if (!codigoDe(desc) && esSuscripcion(pg) && pg.metadata && pg.metadata.preapproval_id) { const s = await token(c0).then((t) => mp("/preapproval/" + encodeURIComponent(String(pg.metadata.preapproval_id)), t)).catch(() => null); if (s && codigoDe(s.reason)) desc = String(s.reason); }
  const pl = codigoDe(desc) ? await leerPlan(codigoDe(desc)) : null;
  const c = cur && (!prev || prev.tipo === "Por clasificar") ? { tipo: "Cursos online", alumnoId: "", key: clavePagador(pg) } : pl && (!prev || prev.tipo === "Por clasificar") ? { tipo: "Cuota de alumno (MP)", alumnoId: pl.alumnoId, key: clavePagador(pg) } : ref && (!prev || prev.tipo === "Por clasificar") ? { tipo: "Cuota de alumno (MP)", alumnoId: ref[1], key: clavePagador(pg) } : prev && prev.tipo !== "Por clasificar" && !revisar ? { tipo: prev.tipo, alumnoId: prev.alumnoId || "", key: prev.pagador || clavePagador(pg) } : deOtra ? { tipo: "Transferencia entre cuentas propias", alumnoId: "", key: clavePagador(pg) } : await clasificar(pg, ctx);
  const fecha = fechaAR(pg.date_approved || pg.date_created || new Date().toISOString());
  const it: Ingreso = { _id, title: anonima(pg) && prev && prev.title && !/@|^sin nombre$/i.test(prev.title) ? prev.title : nombrePagador(pg), email: emailPagador(pg), fecha, mes: fecha.slice(0, 7), monto: Number(pg.transaction_amount) || 0, neto: Number((pg.transaction_details || {}).net_received_amount) || 0, tipo: c.tipo, origen: c0 === 1 ? "Mercado Pago" : "Mercado Pago (cuenta " + c0 + ")", alumnoId: c.alumnoId, pagador: c.key, descripcion: ((esSuscripcion(pg) ? "Suscripción · " : "") + desc).slice(0, 300), estado: pg.status, nota: (prev && prev.nota) || "", por: prev && prev.por && !revisar ? prev.por : "Mercado Pago" };
  // habilita el curso una sola vez (queda anotado en la nota del ingreso); si ese día no se pudo, la revisión de cada media hora lo reintenta
  if (cur && !/curso (inscripto|avisado)/i.test(it.nota || "")) { const que = await altaPorPago(pg).catch((e) => { console.error("curso mp", e); return ""; }); if (que) it.nota = [it.nota, "Curso " + que].filter(Boolean).join(" · "); }
  await guardar("FinIngresos", it as unknown as Record<string, unknown>);
  if ((!prev || revisar) && !cur && !pl) {
    const lb = await libroDesdeIngreso(it).catch((e) => { console.error("libro mp", e); return null; });
    if (lb && lb.auto && it.tipo !== "Libros") { it.tipo = "Libros"; it.alumnoId = ""; await guardar("FinIngresos", it as unknown as Record<string, unknown>); }
  }
  await cuotaDesdeIngreso(it, ref ? ref[2] : "").catch((e) => console.error("cuota mp", e));
  if ((!prev || revisar) && SIEMBRA.includes(it.tipo) && it.email) await desdePago({ email: it.email, nombre: it.title || "", monto: it.monto, recurrente: it.tipo === "Siembra automática", fecha });
  return it;
}

export async function porId(id: string, c = 1) {
  const tk = await token(c);
  if (!tk) throw new Error("Falta la clave de Mercado Pago de la cuenta " + c + " en el gestor de claves.");
  for (const k of CUENTAS) { if (k !== c) { const t2 = await token(k); if (t2) await yo(t2, k).catch(() => null); } }
  return registrarPago(await mp("/v1/payments/" + encodeURIComponent(id), tk), { pag: await todos<Pagador>("FinPagadores"), al: await todos<Alumno>("TutAlumnos"), me: await yo(tk, c), c });
}

// el pago tal como está en Mercado Pago (cuenta de Habitat) y su registro, para la página de pago de los cursos
export const pagoDe = async (id: string) => mp("/v1/payments/" + encodeURIComponent(id), await token(1));
export async function registrarUno(pg: Pago) { const tk = await token(1); return registrarPago(pg, { pag: await todos<Pagador>("FinPagadores"), al: await todos<Alumno>("TutAlumnos"), me: await yo(tk, 1), c: 1 }); }

// vista interna de un pago tal como lo manda Mercado Pago (sin datos de tarjeta)
export async function crudo(id: string) {
  const tk = await token(1);
  const pg = await mp("/v1/payments/" + encodeURIComponent(id), tk);
  const { card, ...r } = pg || {};
  return { ...r, card: card ? "(oculto)" : undefined };
}

// Trae los pagos de los últimos días (red de seguridad por si un aviso no llegó, y carga inicial).
export async function traer(dias: number) {
  const tks: Record<number, string> = {};
  for (const c of CUENTAS) { const t = await token(c); if (t) { tks[c] = t; await yo(t, c); } } // sin saber cuáles son las cuentas propias, una transferencia interna entraría como ingreso: ahí se frena todo
  if (!tks[1]) return { error: "Falta MP_ACCESS_TOKEN en el gestor de claves de Wix." };
  const pag = await todos<Pagador>("FinPagadores"), al = await todos<Alumno>("TutAlumnos");
  let vistos = 0, nuevos = 0, salidas = 0;
  const cuentas: Record<string, unknown> = {}, fallas: string[] = [];
  for (const c of Object.keys(tks).map(Number)) {
    // Si una cuenta falla (por ejemplo, su clave venció), la otra se revisa igual y la falla queda dicha.
    let r; try { r = await traerCuenta(dias, tks[c], { pag, al, me: YO[c].id, c }); } catch (e) { console.error("mp cuenta " + c, e); fallas.push("cuenta " + c); continue; }
    vistos += r.vistos; nuevos += r.nuevos; salidas += r.salidas; cuentas[c] = r;
  }
  return { vistos, nuevos, salidas, cuentas, fallas };
}

async function traerCuenta(dias: number, tk: string, ctx: { pag: Pagador[]; al: Alumno[]; me: string; c: number }) {
  let offset = 0, nuevos = 0, vistos = 0, salidas = 0;
  for (let i = 0; i < 10; i++) {
    const r = await mp(`/v1/payments/search?sort=date_created&criteria=desc&range=date_created&begin_date=NOW-${Math.min(dias, 365)}DAYS&end_date=NOW&status=approved&limit=100&offset=${offset}`, tk);
    const L = (r.results || []) as Pago[];
    for (const pg of L) { vistos++; const ya = (await q("FinIngresos").eq("_id", pref(ctx.c) + pg.id).limit(1).find()).items.length; const it = await registrarPago(pg, ctx); if (it && !ya) nuevos++;
      else if (!it && !cobrado(pg, ctx.me)) { await registrarSalida(pg, ctx.c, propias(), ctx.pag); salidas++; } }
    offset += L.length;
    if (L.length < 100 || offset >= ((r.paging || {}).total || 0)) break;
  }
  return { vistos, nuevos, salidas };
}

// Un pago de Mercado Pago clasificado como cuota de un alumno cuenta como cobro en Finanzas (y el alumno lo ve en «Mi cuota»).
// Se aplica al mes impago más viejo; si está todo pago, al mes del pago. Con varias escuelas lo asigna Finanzas a mano.
export async function cuotaDesdeIngreso(it: Ingreso, mesRef = "") {
  if (it.tipo !== "Cuota de alumno (MP)" || !it.alumnoId) return "";
  // plan de 3 cuotas: cada mes se anota pago recién cuando los cobros del plan lo cubren
  const cod = codigoDe(it.descripcion), pl = cod ? await leerPlan(cod) : null;
  if (pl) {
    const k = ((await q("FinIngresos").eq("alumnoId", it.alumnoId).limit(1000).find()).items as unknown as Ingreso[]).filter((x) => codigoDe(x.descripcion) === cod && x.tipo === it.tipo).length;
    const L = pl.meses.slice(0, cubiertos(k, pl.meses.length)), out: string[] = [];
    for (const m of L) out.push(await cuotaDesdeIngreso({ ...it, _id: "plan3-" + cod + "-" + m, descripcion: "", monto: Math.round(pl.total / pl.meses.length) }, m));
    return out.filter(Boolean).join(",");
  }
  // link de varios meses («2026-09,2026-10»): el pago se reparte en partes iguales, un cobro por mes
  if (mesRef.includes(",")) {
    const L = mesRef.split(",").filter(Boolean);
    const out: string[] = [];
    for (let i = 0; i < L.length; i++) out.push(await cuotaDesdeIngreso({ ...it, _id: it._id + "-" + (i + 1), monto: Math.round(it.monto / L.length) }, L[i]));
    return out.filter(Boolean).join(",");
  }
  const _id = "mp-" + it._id;
  if ((await q("FinCobros").eq("_id", _id).limit(1).find()).items.length) return _id;
  const todosPs = (await q("FinPlanes").eq("alumnoId", it.alumnoId).limit(50).find()).items as unknown as Plan[];
  if (!todosPs.length || (new Set(todosPs.map((x) => x.escuela)).size > 1 && !mesRef)) return "";
  const cobros = (await q("FinCobros").eq("alumnoId", it.alumnoId).limit(500).find()).items as unknown as Cobro[];
  const hoyMes = it.fecha.slice(0, 7);
  const mes = mesRef || impagos(todosPs, cobros, hoyMes)[0]?.mes || hoyMes;
  // solo los planes del ciclo al que pertenece ese mes; si no tiene ninguno, lo asigna Finanzas a mano
  const delCiclo = (L: Plan[]) => L.filter((x) => cicloDe(x) === +mes.slice(0, 4)), ps = delCiclo(todosPs);
  if (!ps.length) return "";
  // cuota compartida: el pago de uno cubre también a su pareja (mitad y mitad)
  const yo = (await q("TutAlumnos").eq("_id", it.alumnoId).limit(1).find()).items[0] as { title?: string; cuotaCon?: string } | undefined;
  let pareja: { _id: string; title?: string } | undefined;
  if (yo && yo.cuotaCon) { const al = await todos<{ _id: string; title?: string; activo?: boolean }>("TutAlumnos"); pareja = al.find((a) => a._id !== it.alumnoId && a.activo !== false && nrm(a.title).startsWith(nrm(yo.cuotaCon).split(" ")[0]) && nrm(a.title).includes(nrm(yo.cuotaCon).split(" ").slice(-1)[0])); }
  const partes = pareja ? 2 : 1;
  const base = { fecha: it.fecha, mes, montoTotal: it.monto, estado: "Aprobado", medio: "Transferencia", concepto: "Cuota", respuesta: "Mercado Pago", por: "Mercado Pago" };
  // con varias escuelas (y link de un mes), el pago se reparte entre sus escuelas
  for (let i = 0; i < ps.length; i++) await guardar("FinCobros", { ...base, _id: _id + (i ? "-" + i : ""), title: it.title || "", alumnoId: it.alumnoId, escuela: ps[i].escuela, compartido: pareja ? pareja.title || "" : "", monto: Math.round(it.monto / partes / ps.length), nota: "Cargado solo desde Mercado Pago" });
  if (pareja) {
    // solo la escuela que comparten (si la pareja cursa otra escuela aparte, esa la paga por separado)
    const todas = delCiclo((await q("FinPlanes").eq("alumnoId", pareja._id).limit(50).find()).items as unknown as Plan[]);
    const comun = todas.filter((x) => ps.some((y) => y.escuela === x.escuela));
    const pp = comun.length ? comun : todas.slice(0, 1);
    for (let i = 0; i < pp.length; i++) await guardar("FinCobros", { ...base, _id: _id + "-p" + i, title: pareja.title || "", alumnoId: pareja._id, escuela: pp[i].escuela, compartido: yo?.title || "", monto: Math.round(it.monto / partes / pp.length), nota: "Cuota compartida: pagó " + (yo?.title || "su pareja") });
  }
  return _id;
}

// Clasificación a mano desde Finanzas; con "recordar", los próximos pagos de esa persona se clasifican solos.
export async function reclasificar(id: string, tipo: string, alumnoId: string, recordar: boolean, por: string) {
  const it = (await q("FinIngresos").eq("_id", id).limit(1).find()).items[0] as Ingreso | undefined;
  if (!it) throw new Error("No existe ese ingreso.");
  const nuevo = { ...it, tipo, alumnoId: tipo === "Cuota de alumno (MP)" ? alumnoId : "", por };
  await guardar("FinIngresos", nuevo as unknown as Record<string, unknown>);
  if (recordar && it.pagador && tipo !== "Por clasificar") {
    await guardar("FinPagadores", { _id: it.pagador, title: it.title || "", tipo, alumnoId: nuevo.alumnoId });
    // todos los pagos de la misma persona pasan al mismo tipo
    const otros = (await todos<Ingreso>("FinIngresos")).filter((x) => x.pagador === it.pagador && x._id !== id && x.tipo !== tipo);
    for (const o of otros) await guardar("FinIngresos", { ...o, tipo, alumnoId: nuevo.alumnoId, por } as unknown as Record<string, unknown>);
  }
  if (nuevo.tipo === "Cuota de alumno (MP)") await cuotaDesdeIngreso(nuevo as Ingreso).catch(() => "");
  if (SIEMBRA.includes(tipo) && !SIEMBRA.includes(it.tipo) && it.email) await desdePago({ email: it.email, nombre: it.title || "", monto: it.monto, recurrente: tipo === "Siembra automática", fecha: it.fecha });
  return nuevo;
}

// Aviso diario: repasa los últimos 3 días y, si quedó algo por clasificar, avisa a quienes llevan Finanzas.
export async function finanzasDiario(hoy: string, dry: boolean, remitente: string) {
  const r = dry ? { dry: true } : await traer(3).catch((e) => ({ error: String((e as Error).message || e) }));
  const pend = (await todos<Ingreso>("FinIngresos")).filter((x) => x.tipo === "Por clasificar");
  const ayer = new Date(Date.parse(hoy + "T12:00:00Z") - 864e5).toISOString().slice(0, 10);
  const nuevos = pend.filter((x) => x.fecha >= ayer);
  let avisados = 0;
  // Una vez por día y por persona: si la tarea se repite, no vuelve a escribir.
  const cfg = (await q("TutConfig").eq("_id", "finClasificar").limit(1).find()).items[0] as { valor?: string } | undefined, [dia, ...hechos] = String(cfg?.valor || "").split("|"), ya = new Set(dia === hoy ? hechos : []);
  if (nuevos.length && !dry) {
    const fin = ((await q("TutTutores").eq("gastos", true).limit(20).find()).items as { title?: string; email?: string }[]).filter((t) => t.email);
    const lista = `<ul style="font:16px/1.7 Arial">${nuevos.slice(0, 15).map((x) => `<li>${esc(x.title)} · $ ${Number(x.monto).toLocaleString("es-AR")} · ${esc(x.fecha)}</li>`).join("")}</ul>`;
    for (const t of fin) { if (ya.has(String(t.email).toLowerCase())) continue; const e = await mandar(t.email as string, `Finanzas: ${pend.length} ingreso${pend.length === 1 ? "" : "s"} de Mercado Pago por clasificar`, marco("Habitat · Finanzas", "Entraron pagos para clasificar", `${p("Estos pagos de Mercado Pago todavía no tienen tipo:")}${lista}<p style="margin:18px 0"><a href="https://www.habitat-cfm.org/finanzas.html#ingresos" style="background:#10251d;color:#fbf8f2;font:700 15px Arial;padding:12px 20px;border-radius:999px;text-decoration:none">Clasificarlos</a></p>${p("Al clasificar podés marcar «recordar a esta persona» y sus próximos pagos se ordenan solos.")}`), remitente); if (!e.ok) continue; ya.add(String(t.email).toLowerCase()); await guardar("TutConfig", { _id: "finClasificar", title: "Último aviso de ingresos por clasificar", valor: [hoy, ...ya].join("|") }); avisados++; }
  }
  return { mp: r, porClasificar: pend.length, avisados, hoy: hoyAR() };
}
