// Kids & Hero: pase por mes con suscripción de Mercado Pago (cuenta 1 de Habitat).
//   Individual: $7.000, 1 jugador. Familia: $12.000, hasta 3 jugadores. Iglesia: se consulta por WhatsApp (no se cobra desde acá).
// Los lugares los ocupan los personajes (colección Perfiles) a medida que entran con el pase activo; quedan anotados en KhPases, fila «cupo-<socio>».
// Si una cuenta tiene más de un pase activo, los lugares se suman (familia + individual = 4).
// El pago se hace en el checkout de un plan de MP: paga quien tenga la cuenta o la tarjeta (no tiene que coincidir con el mail del juego).
// Al volver del checkout, el juego manda el preapproval_id y queda vinculado al socio del juego en la colección KhPases.
// Si no vuelve (cerró la pestaña), estado() lo vincula solo buscando la suscripción nueva del plan (ver recuperar).
// El juego pregunta si su socio tiene un pase activo: se consulta el estado real de la suscripción en MP.
import { q, guardar } from "./sem";
import { token } from "./mp";

const COL = "KhPases";
export type Tipo = "individual" | "familia";
export const PASES: Record<Tipo, { precio: number; cupo: number; motivo: string; key: string }> = {
  individual: { precio: 7000, cupo: 1, motivo: "Kids & Hero · Pase individual (1 jugador)", key: "khPlanIndividual" },
  familia: { precio: 12000, cupo: 3, motivo: "Kids & Hero · Pase familiar", key: "khPlan" },
};
const TIPOS = Object.keys(PASES) as Tipo[];
export const esTipo = (x: unknown): x is Tipo => x === "individual" || x === "familia";
export const JUEGO = "https://headless-tjfrhnexbhw-galessandrodale93-1411.wix-site-host.com/";

type Pase = { _id: string; title?: string; email?: string; estado?: string; rama?: string; alta?: string; revisado?: string; tipo?: string; perfiles?: string };

async function mp(path: string, tk: string, init?: RequestInit) {
  const r = await fetch("https://api.mercadopago.com" + path, { ...init, headers: { authorization: "Bearer " + tk, "content-type": "application/json", ...((init && init.headers) || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error("Mercado Pago respondió " + r.status + " " + t.slice(0, 200));
  return t ? JSON.parse(t) : {};
}
async function tk() { const t = await token(1); if (!t) throw new Error("Falta MP_ACCESS_TOKEN en el gestor de claves."); return t; }

// el plan se crea una sola vez y su id queda en TutConfig (khPlan). El de prueba (khPlanTest, $50) solo lo usa el modo ?khprueba=1 del juego.
export const PRECIO_PRUEBA = 50;
// El plan de prueba es solo para las cuentas del equipo anotadas en TutConfig (khPruebaCuentas, separadas por coma). Para cualquier otra, ni se ofrece ni abre el pase.
async function esPrueba(socio: string) { const c = (await q("TutConfig").eq("_id", "khPruebaCuentas").limit(1).find()).items[0] as { valor?: string } | undefined; return !!socio && String(c?.valor || "").split(",").map((x) => x.trim()).includes(socio); }
// ¿Esta suscripción abre el pase de esta cuenta? Devuelve de qué pase es, o "" si no es ninguno (el de prueba, solo para el equipo, vale como familia).
async function deQuePase(s: { preapproval_plan_id?: string }, socio: string): Promise<Tipo | ""> {
  const id = String(s.preapproval_plan_id || ""); if (!id) return "";
  for (const k of TIPOS) if (id === (await planGuardado(PASES[k].key))?.id) return k;
  return (await esPrueba(socio)) && id === (await planGuardado("khPlanTest"))?.id ? "familia" : "";
}
type Plan = { id: string; init_point: string };
async function planGuardado(key: string): Promise<Plan | null> {
  const it = (await q("TutConfig").eq("_id", key).limit(1).find()).items[0] as { valor?: string } | undefined;
  return it && it.valor ? (JSON.parse(it.valor) as Plan) : null;
}
async function plan(t: string, tipo: Tipo, prueba = false): Promise<Plan> {
  const key = prueba ? "khPlanTest" : PASES[tipo].key, ya = await planGuardado(key);
  if (ya) return ya;
  const motivo = PASES[tipo].motivo + (prueba ? " (prueba)" : "");
  const p = await mp("/preapproval_plan", t, { method: "POST", body: JSON.stringify({
    reason: motivo, back_url: JUEGO + "?kh=vuelta",
    auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: prueba ? PRECIO_PRUEBA : PASES[tipo].precio, currency_id: "ARS" },
  }) });
  const v = { id: String(p.id), init_point: String(p.init_point) };
  await guardar("TutConfig", { _id: key, title: "Plan de Mercado Pago · " + motivo, valor: JSON.stringify(v) });
  return v;
}

// cuando alguien toca Pagar se anota quién fue y a qué hora: si paga pero cierra la pestaña antes de volver al juego,
// estado() busca la suscripción nueva de ese plan y la vincula sola
const iniId = (socio: string) => "ini-" + socio;
export async function iniciar(socio = "", prueba = false, tipo: Tipo = "familia") {
  if (prueba && !(await esPrueba(socio))) throw new Error("El plan de prueba es solo para el equipo.");
  const t = await tk(); const p = await plan(t, tipo, prueba);
  if (socio) await guardar(COL, { _id: iniId(socio), title: "ini:" + socio, estado: "iniciado", rama: p.id, alta: new Date().toISOString(), revisado: "" });
  return { url: p.init_point };
}

const ACTIVOS = ["authorized"];
export async function vincular(socio: string, email: string, pid: string, rama: string) {
  if (!socio || !/^[\w-]{8,80}$/.test(pid)) throw new Error("datos");
  const t = await tk();
  const s = await mp("/preapproval/" + encodeURIComponent(pid), t);
  const tipo = await deQuePase(s, socio);
  if (!tipo) throw new Error("La suscripción no es del Pase Kids & Hero.");
  const prev = (await q(COL).eq("_id", pid).limit(1).find()).items[0] as Pase | undefined;
  if (prev && prev.title && prev.title !== socio) throw new Error("Esta suscripción ya está vinculada a otra cuenta.");
  await guardar(COL, { _id: pid, title: socio, email: (email || "").toLowerCase(), estado: String(s.status || ""), tipo, rama: rama || "", alta: (prev && prev.alta) || new Date().toISOString(), revisado: new Date().toISOString() });
  return { activo: ACTIVOS.includes(String(s.status || "")), tipo };
}

// pagó pero no volvió al juego: suscripciones autorizadas del plan creadas después de tocar Pagar y sin dueño. Se vincula solo si hay una sola.
async function recuperar(socio: string, t: string): Promise<Tipo | ""> {
  const ini = (await q(COL).eq("_id", iniId(socio)).limit(1).find()).items[0] as Pase | undefined;
  if (!ini || !ini.alta || !ini.rama) return "";
  const desde = new Date(ini.alta).getTime() - 120000;
  if (Date.now() - desde > 3 * 864e5) return "";
  const r = await mp("/preapproval/search?preapproval_plan_id=" + encodeURIComponent(ini.rama) + "&status=authorized&limit=50", t);
  const cand: { id: string }[] = [];
  for (const s of (r.results || []) as { id: string; date_created?: string }[]) {
    if (new Date(String(s.date_created || 0)).getTime() < desde) continue;
    const ya = (await q(COL).eq("_id", String(s.id)).limit(1).find()).items[0] as Pase | undefined;
    if (!ya || !ya.title) cand.push(s);
  }
  if (cand.length !== 1) return "";
  const v = await vincular(socio, "", String(cand[0].id), "");
  if (v.activo) await guardar(COL, { ...ini, estado: "vinculado", revisado: new Date().toISOString() });
  return v.activo ? v.tipo : "";
}

// cancela una suscripción del plan de PRUEBA ($50). Solo sirve para cerrar las pruebas: las del plan real no se tocan desde acá.
export async function cancelarPrueba(pid: string) {
  if (!/^[\w-]{8,64}$/.test(pid)) throw new Error("pid");
  const t = await tk(), s = await mp("/preapproval/" + encodeURIComponent(pid), t), test = await plan(t, "familia", true);
  if (String(s.preapproval_plan_id || "") !== test.id) throw new Error("Solo se pueden cancelar suscripciones del plan de prueba.");
  const r = String(s.status || "") === "cancelled" ? s : await mp("/preapproval/" + encodeURIComponent(pid), t, { method: "PUT", body: JSON.stringify({ status: "cancelled" }) });
  const prev = (await q(COL).eq("_id", pid).limit(1).find()).items[0] as Pase | undefined;
  if (prev) await guardar(COL, { ...prev, estado: String(r.status || "cancelled"), revisado: new Date().toISOString() });
  return { estado: String(r.status || "cancelled") };
}
// Lugares del pase: cada personaje ocupa uno la primera vez que entra con el pase activo y lo conserva. Se libera solo si el personaje se borra.
// Devuelve si ese personaje tiene lugar. Sin personaje (programas instalados de antes) no se controla.
async function lugar(socio: string, perfil: string, cupo: number) {
  const id = "cupo-" + socio, it = (await q(COL).eq("_id", id).limit(1).find()).items[0] as Pase | undefined;
  let L: string[] = []; try { L = JSON.parse(it?.perfiles || "[]"); } catch { /* fila rota: se arma de nuevo */ }
  if (L.slice(0, cupo).includes(perfil)) return { ok: true, usados: Math.min(L.length, cupo) };
  // de acá en adelante hay que escribir: se confirma que los personajes sean de esta cuenta y se sueltan los borrados
  const mios = ((await q("Perfiles").eq("_owner", socio).limit(100).find()).items as { _id: string }[]).map((x) => x._id);
  if (!mios.includes(perfil)) return { ok: false, usados: Math.min(L.length, cupo) };
  const antes = L.length; L = L.filter((x) => mios.includes(x));
  const entra = L.includes(perfil) ? L.indexOf(perfil) < cupo : L.length < cupo;
  if (entra && !L.includes(perfil)) L.push(perfil);
  if (entra || L.length !== antes) await guardar(COL, { _id: id, title: "cupo:" + socio, estado: "cupo", perfiles: JSON.stringify(L), alta: it?.alta || new Date().toISOString(), revisado: new Date().toISOString() });
  return { ok: entra, usados: Math.min(L.length, cupo) };
}

export async function estado(socio: string, perfil = "") {
  if (!socio) return { activo: false };
  const ps = ((await q(COL).eq("title", socio).limit(20).find()).items as Pase[]);
  const t = await tk();
  let cupo = 0;
  for (const it of ps) {
    if (it._id.startsWith("ini-")) continue; // solo anota que tocó Pagar
    let st = it.estado || "", tipo: Tipo | "" = esTipo(it.tipo) ? it.tipo : "familia"; // los pases de antes no tienen tipo: eran de familia
    try { const s = await mp("/preapproval/" + encodeURIComponent(it._id), t); st = String(s.status || st); tipo = await deQuePase(s, socio); if (!tipo) st = "otro-plan"; } catch { /* si MP no responde se usa lo último que se supo */ }
    if (st !== it.estado) await guardar(COL, { ...it, estado: st, revisado: new Date().toISOString() });
    if (ACTIVOS.includes(st) && tipo) cupo += PASES[tipo].cupo;
  }
  if (!cupo) { try { const k = await recuperar(socio, t); if (k) cupo = PASES[k].cupo; } catch (e) { console.error("kh recuperar", e); } }
  if (!cupo) return { activo: false };
  if (!perfil) return { activo: true, cupo };
  const l = await lugar(socio, perfil, cupo);
  return l.ok ? { activo: true, cupo, usados: l.usados } : { activo: false, lleno: l.usados >= cupo, cupo, usados: l.usados };
}
