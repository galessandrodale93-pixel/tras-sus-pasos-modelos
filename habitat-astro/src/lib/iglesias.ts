// «Iglesias»: el espacio de cada iglesia en la web (habitat-web/iglesias.html) y la página que ve su gente (/i/<nombre>).
// Acá se decide QUIÉN ve y hace QUÉ. Lo que no está en la tabla HACE, se niega. La pantalla no tiene nada que esconder: cada respuesta sale ya recortada.
//
// Colecciones (todas «solo administrador»: leer, agregar, cambiar y borrar):
//   Iglesias          una fila por iglesia. _id = el nombre del enlace y del QR, que NUNCA cambia ni se vuelve a usar · dueno = socio de Wix que la armó
//   IglesiaFotos      el logo y la foto que subió cada iglesia
//   IglesiaGente      quién entró a cada iglesia, con su nombre de pila
//   IglesiaMarcas     los días leídos y los «estoy orando»
//   IglesiaCharla     los mensajes de la charla del plan
//   IglesiaPedidos    los pedidos de oración. Nunca se guarda qué cuenta lo dejó: el que es sin nombre, queda sin nombre
//   IglesiaLlegan     los que avisan que vienen o se suman a una célula, con su WhatsApp. Se borran solos a los 90 días
//   IglesiaCelulas    los grupos. La dirección de una casa y el enlace de una reunión online nunca salen de acá, salvo para el pastor y quien la guía
//   IglesiaReportes   lo que alguien marcó para revisar
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { q, guardar, mandar, marco, p, hoyAR } from "./sem";
import { esc } from "./vol";
import { correoEquipo } from "./cuenta";
import { celular } from "./contacto";
import { ajena, frenar } from "./esdrasBase";
import { COL as DEVOS, type Devo, type Dia } from "./devIglesia";
import { BASE } from "./iglesiasPlan";

const borra = auth.elevate(items.remove), FRESCO = { consistentRead: true } as never;
const WEB = "https://www.habitat-cfm.org";
export const COLS = ["Iglesias", "IglesiaFotos", "IglesiaGente", "IglesiaMarcas", "IglesiaCharla", "IglesiaPedidos", "IglesiaLlegan", "IglesiaCelulas", "IglesiaReportes"] as const;
type Col = (typeof COLS)[number];

// visita: sin cuenta · cuenta: ingresó y no es de esta iglesia · espera: pidió entrar · afuera: el pastor la sacó · gente · pastor: quien armó el espacio
export type Rol = "visita" | "cuenta" | "espera" | "afuera" | "gente" | "pastor";
const TODOS: Rol[] = ["visita", "cuenta", "espera", "gente", "pastor"], DENTRO: Rol[] = ["gente", "pastor"], PASTOR: Rol[] = ["pastor"];

type Estado = "revision" | "publica" | "frenada" | "cerrada";
type Look = { l: string; em: number; col: string; h: number; s: number; lh: number[] | null; foto: number; dias: number[]; hora: string; dir: string; tel: string; ver: Record<string, 0 | 1>; logo: number; mia: number };
export type Iglesia = { _id: string; title: string; dueno: string; estado: Estado; ig: string; plan?: string; predica?: string; anio?: string; charla?: string; puerta?: string; pidio?: string; quien?: string; mail?: string; alta?: string; cambio?: string };
type Gente = { _id: string; iglesia: string; socio: string; title: string; estado: "espera" | "gente" | "afuera"; ver: boolean; menor: boolean; alta: string };
type Celula = { _id: string; iglesia: string; title: string; d: number; h: string; t: string; l: string; g: string; guia?: string; clave?: string; vence?: string };
type Pedido = { _id: string; iglesia: string; title: string; n: string; solo: boolean; e: "rev" | "si" | "mio"; fecha: string };
type Llega = { _id: string; iglesia: string; title: string; tel: string; menor: boolean; q: "pri" | "cel"; c: string; con: string; e: boolean; fecha: string };
type Mensaje = { _id: string; iglesia: string; plan: string; d: number; socio: string; title: string; r?: string; ped?: boolean; oculta?: boolean; fecha: string };
type Marca = { _id: string; iglesia: string; k: string; d: number; socio: string };
type Reporte = { _id: string; iglesia: string; q: "mensaje" | "pagina"; ref: string; title: string; fecha: string; e?: boolean };

// ---------- limpiar lo que llega ----------
const linea = (v: unknown, n: number) => (typeof v === "string" ? v : "").replace(/[\u0000-\u001f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, n).trim();
const parrafo = (v: unknown, n: number) => (typeof v === "string" ? v : "").replace(/\r/g, "").replace(/[\u0000-\u0009\u000b-\u001f<>\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, n).trim();
const ent = (v: unknown, a: number, b: number, d: number) => (typeof v === "number" && Number.isInteger(v) && v >= a && v <= b ? v : d);
const hora = (v: unknown, d = "10:30") => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v)) ? String(v) : d);
const lee = <T>(t: string | undefined, d: T): T => { try { return t ? (JSON.parse(t) as T) : d; } catch { return d; } };
export const LUGARES = ["casa", "iglesia", "cafe", "plaza", "aula", "linea"], PRIVADO = ["casa", "linea"];
const BLOQUES = ["pri", "dev", "ora", "pre", "cel", "ani", "chi", "cua"], COLORES = ["verde", "petroleo", "azul", "violeta", "bordo", "marron", "tono", "logo"];

function look(b: Record<string, unknown>, antes: Partial<Look> = {}): Look {
  const ver = (b.ver && typeof b.ver === "object" ? b.ver : antes.ver || {}) as Record<string, unknown>, lh = Array.isArray(b.lh) && b.lh.length === 2 && b.lh.every((x) => Number.isInteger(x)) ? [ent(b.lh[0], 0, 359, 0), ent(b.lh[1], 0, 100, 45)] : null;
  return {
    l: linea(b.l, 60), em: ent(b.em, -1, 6, 0), col: COLORES.includes(String(b.col)) ? String(b.col) : "verde", h: ent(b.h, 0, 359, 150), s: ent(b.s, 0, 100, 45), lh, foto: b.foto === -1 ? -1 : ent(b.foto, 100, 114, 100),
    dias: [...new Set((Array.isArray(b.dias) ? b.dias : []).filter((x) => Number.isInteger(x) && x >= 0 && x <= 6) as number[])].sort(), hora: hora(b.hora), dir: linea(b.dir, 90), tel: celular(b.tel),
    ver: Object.fromEntries(BLOQUES.map((k) => [k, ver[k] === 0 || ver[k] === false ? 0 : 1])) as Record<string, 0 | 1>, logo: antes.logo || 0, mia: antes.mia || 0,
  };
}
const imagen = (v: unknown, max: number) => (typeof v === "string" && v.length <= max && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(v) ? v : "");

// ---------- base ----------
async function todas<T>(col: Col, filtro: Record<string, unknown>): Promise<T[]> {
  let b = q(col); for (const [k, v] of Object.entries(filtro)) b = b.eq(k, v);
  let r = await b.limit(1000).find(FRESCO); const L = [...r.items] as T[];
  while (r.hasNext() && L.length < 20000) { r = await r.next(); L.push(...(r.items as T[])); }
  return L;
}
const una = async <T>(col: Col, id: string) => (await q(col).eq("_id", id).limit(1).find(FRESCO)).items[0] as T | undefined;
const pone = (col: Col, x: object) => guardar(col, x as Record<string, unknown>);
const nuevo = (n = 16) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => "abcdefghjkmnpqrstuvwxyz23456789a"[x & 31]).join("");
// en Wix un _id lleva hasta 50 letras: las huellas son cortas para que entren dos juntas
const huella = async (...t: string[]) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t.join("|"))))].slice(0, 10).map((b) => b.toString(16).padStart(2, "0")).join("");
const ahora = () => new Date().toISOString();

// ---------- quién es ----------
export class No extends Error { constructor(public cod: string, public st: number) { super(cod); } }
type Socio = { id: string; mail: string; equipo: string };
const vistos = new Map<string, { t: number; s: Socio }>();
export const olvida = () => vistos.clear(); // para las pruebas
/** La cuenta sale siempre de la sesión de Wix, nunca de lo que diga el navegador. */
async function socio(request: Request): Promise<Socio | null> {
  const tk = request.headers.get("x-habitat-auth"); if (!tk) return null;
  const v = vistos.get(tk); if (v && Date.now() - v.t < 45_000) return v.s;
  const r = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: tk } });
  if (!r.ok) { if (r.status >= 500 || r.status === 429) throw new No("servidor", 503); return null; }
  const m = (await r.json()).member; if (!m?.id) return null;
  const s = { id: String(m.id), mail: String(m.loginEmail || ""), equipo: correoEquipo(m) };
  if (vistos.size > 3000) vistos.clear(); vistos.set(tk, { t: Date.now(), s }); return s;
}
async function esDireccion(s: Socio | null) {
  if (!s?.equipo) return false;
  const t = (await q("TutTutores").eq("email", s.equipo).limit(1).find()).items[0] as { rol?: string } | undefined;
  return t?.rol === "director";
}
const cfg = async (id: string) => String(((await q("TutConfig").eq("_id", id).limit(1).find()).items[0] as { valor?: string } | undefined)?.valor || "");

type Yo = { s: Socio | null; rol: Rol; fila?: Gente; h: string; guia: Celula[] };
async function yoEn(f: Iglesia, s: Socio | null): Promise<Yo> {
  if (!s) return { s, rol: "visita", h: "", guia: [] };
  const h = await huella(f._id, s.id), fila = await una<Gente>("IglesiaGente", h);
  if (f.dueno === s.id) return { s, rol: "pastor", fila, h, guia: [] };
  const rol: Rol = !fila ? "cuenta" : fila.estado === "gente" ? "gente" : fila.estado === "afuera" ? "afuera" : "espera";
  return { s, rol, fila, h, guia: rol === "gente" ? await todas<Celula>("IglesiaCelulas", { iglesia: f._id, guia: h }) : [] };
}

// ---------- el plan ----------
export type Plan = { k: string; titulo: string; dias: Dia[]; n: number; tot: number; hoy: number; desde: string; fin: boolean };
async function planDe(f: Iglesia): Promise<Plan> {
  const x = lee<{ id?: string; desde?: string }>(f.plan, {}), hoyF = hoyAR(), desde = /^\d{4}-\d\d-\d\d$/.test(x.desde || "") ? x.desde! : hoyF;
  // solo un devocional armado por la misma cuenta que lleva la iglesia
  const d = x.id && x.id !== "base" ? ((await q(DEVOS).eq("_id", x.id).eq("dueno", f.dueno).limit(1).find()).items[0] as Devo | undefined) : undefined;
  const dias = d ? lee<Dia[]>(d.dias, []) : BASE.dias, n = dias.length, pasa = Math.round((Date.parse(hoyF) - Date.parse(desde)) / 864e5) + 1;
  return { k: (d ? d._id : "base") + "." + desde, titulo: d ? d.titulo || d.pasaje || "Devocional" : BASE.titulo, dias, n, tot: Math.max(n, dias[0]?.n || 0), hoy: Math.max(0, Math.min(n, pasa)), desde, fin: pasa > n };
}

// ---------- lo que ve cada uno ----------
const LUGAR = (c: Celula) => (PRIVADO.includes(c.t) ? "" : c.l);
const celF = (c: Celula) => ({ id: c._id, b: c.title, d: c.d, h: c.h, t: c.t, g: c.g, l: LUGAR(c) });
/** La página pública: lo que puede ver cualquiera que apunte al QR. */
export async function publica(f: Iglesia) {
  const ig = lee<Look>(f.ig, {} as Look), P = await planDe(f);
  const [C, O, M] = await Promise.all([ig.ver.cel ? todas<Celula>("IglesiaCelulas", { iglesia: f._id }) : [], ig.ver.ora ? q("IglesiaPedidos").eq("iglesia", f._id).eq("e", "si").count() : 0, ig.ver.dev && P.hoy ? q("IglesiaMarcas").eq("iglesia", f._id).eq("k", P.k).eq("d", P.hoy).count() : 0]);
  return {
    i: f._id, n: f.title, ...ig, estado: f.estado,
    plan: ig.ver.dev ? { titulo: P.titulo, n: P.tot, hoy: P.hoy, desde: P.desde, fin: P.fin, im: P.dias[0]?.im ?? -1, leyeron: M, dia1: P.hoy ? P.dias[0] : null } : null,
    ped: O, cel: C.map(celF), predica: ig.ver.pre ? lee<object | null>(f.predica, null) : null, anio: ig.ver.ani ? lee<string[][] | null>(f.anio, null) : null,
  };
}
const yoF = (y: Yo) => ({ rol: y.rol, n: y.fila?.title || "", ver: y.fila?.ver !== false, men: !!y.fila?.menor });
async function pedidosDe(f: Iglesia, y: Yo) {
  const L = (await todas<Pedido>("IglesiaPedidos", { iglesia: f._id, e: "si" })).sort((a, b) => (a.fecha < b.fecha ? 1 : -1)).slice(0, 60), M = await todas<Marca>("IglesiaMarcas", { iglesia: f._id, k: "ora" }), n = new Map<string, number>(), mias = new Set<string>();
  for (const m of M) { const id = m._id.split(".")[0]; n.set(id, (n.get(id) || 0) + 1); if (m.socio === y.h) mias.add(id); }
  return L.map((x) => ({ id: x._id, t: x.title, n: x.n, c: (n.get(x._id) || 0) - (mias.has(x._id) ? 1 : 0), yo: mias.has(x._id) }));
}
// El teléfono del que llega lo ven el pastor y, si eligió una célula, quien guía esa célula. Nadie más.
async function lleganA(f: Iglesia, y: Yo) {
  const L = await todas<Llega>("IglesiaLlegan", { iglesia: f._id }), viejo = new Date(Date.now() - 90 * 864e5).toISOString();
  for (const x of L.filter((x) => x.fecha < viejo).slice(0, 20)) await borra("IglesiaLlegan", x._id);
  const mias = new Set(y.guia.map((c) => c._id));
  return L.filter((x) => x.fecha >= viejo && (y.rol === "pastor" || (x.q === "cel" && mias.has(x.c)))).sort((a, b) => Number(a.e) - Number(b.e) || (a.fecha < b.fecha ? 1 : -1)).map((x) => ({ id: x._id, n: x.title, tel: x.tel, men: x.menor, q: x.q, c: x.c, con: x.con, e: x.e, fecha: x.fecha.slice(0, 10) }));
}
async function charlaDe(f: Iglesia, y: Yo, P: Plan) {
  const [L, G] = await Promise.all([q("IglesiaCharla").eq("iglesia", f._id).eq("plan", P.k).descending("fecha").limit(300).find(FRESCO).then((r) => r.items as Mensaje[]), todas<Gente>("IglesiaGente", { iglesia: f._id })]);
  const nom = new Map(G.map((g) => [g._id, g])), dueno = await huella(f._id, f.dueno), M = (await todas<Marca>("IglesiaMarcas", { iglesia: f._id, k: "men" })), n = new Map<string, number>(), mias = new Set<string>();
  for (const m of M) { const id = m._id.split(".")[0]; n.set(id, (n.get(id) || 0) + 1); if (m.socio === y.h) mias.add(id); }
  return { pausa: f.charla === "pausa", L: L.filter((m) => !m.oculta).reverse().map((m) => ({ id: m._id, d: m.d, n: nom.get(m.socio)?.title || "", p: m.socio === dueno, t: m.title, h: m.fecha, r: m.r || "", ped: !!m.ped, c: (n.get(m._id) || 0) - (mias.has(m._id) ? 1 : 0), yo: mias.has(m._id), mio: m.socio === y.h })) };
}
/** Las luces: solo los que leyeron. Los que faltan no salen nunca, tampoco para el pastor. */
async function lucesDe(f: Iglesia, y: Yo, P: Plan) {
  const [M, G] = await Promise.all([todas<Marca>("IglesiaMarcas", { iglesia: f._id, k: P.k }), todas<Gente>("IglesiaGente", { iglesia: f._id })]), nom = new Map(G.filter((g) => g.estado === "gente").map((g) => [g._id, g]));
  const D: Record<number, { n: number; L: string[] }> = {}, mias: number[] = [];
  for (const m of M) { const g = nom.get(m.socio); if (m.socio === y.h) mias.push(m.d); else if (!g) continue; const x = (D[m.d] ??= { n: 0, L: [] }); x.n++; if (m.socio !== y.h && g?.ver) x.L.push(g.title); }
  for (const x of Object.values(D)) x.L.sort((a, b) => a.localeCompare(b, "es"));
  return { dias: D, mias: mias.sort((a, b) => a - b), tot: Math.max(nom.size, 1) };
}

// ---------- mirar (GET) ----------
const daId = (v: unknown) => (/^[a-z0-9][a-z0-9-]{1,60}$/.test(String(v || "")) ? String(v) : "");
export const iglesiaDe = async (id: unknown) => (daId(id) ? una<Iglesia>("Iglesias", String(id)) : undefined);
const abierta = (f: Iglesia | undefined, rol: Rol) => !!f && f.estado !== "cerrada" && (f.estado === "publica" || rol === "pastor");

export async function mira(request: Request, url: URL) {
  const v = url.searchParams.get("v") || "pagina", s = await socio(request);
  if (v === "equipo") { if (!(await esDireccion(s))) throw new No(s ? "permiso" : "cuenta", s ? 403 : 401); return paraEquipo(); }
  if (v === "mia") {
    if (!s) throw new No("cuenta", 401);
    const f = (await todas<Iglesia>("Iglesias", { dueno: s.id })).find((x) => x.estado !== "cerrada");
    return { i: f?._id || "", equipo: await esDireccion(s) };
  }
  const f = await iglesiaDe(url.searchParams.get("i")); if (!f || f.estado === "cerrada") throw new No("noesta", 404);
  const y = await yoEn(f, s);
  if (!abierta(f, y.rol)) {
    // la dirección mira la página antes de abrirla, tal como la vería cualquiera
    if (v === "pagina" && (await esDireccion(s))) return { ig: await publica(f), yo: { ...yoF(y), mira: true } };
    throw new No(f.estado, 403);
  }
  if (v === "pagina") {
    const [ig, ped, llegan] = await Promise.all([publica(f), DENTRO.includes(y.rol) ? pedidosDe(f, y) : null, y.guia.length ? lleganA(f, y) : null]);
    return { ig, yo: yoF(y), ped, guia: y.guia.map((c) => ({ ...celF(c), l: c.l })), llegan };
  }
  if (v === "plan") {
    const P = await planDe(f), ig = lee<Look>(f.ig, {} as Look), base = { ig: { i: f._id, n: f.title, ...ig }, yo: yoF(y), plan: { titulo: P.titulo, n: P.n, tot: P.tot, hoy: P.hoy, desde: P.desde, fin: P.fin } };
    // sin entrar se lee el primer día. Lo demás, las luces y la charla son de la gente de esa iglesia
    if (y.rol === "espera") { const l = await lucesDe(f, y, P); return { ...base, dias: P.dias.slice(0, P.hoy), luces: { dias: Object.fromEntries(Object.entries(l.dias).map(([d, x]) => [d, { n: x.n, L: [] }])), mias: l.mias, tot: 0 } }; }
    if (!DENTRO.includes(y.rol)) return { ...base, dias: P.dias.slice(0, Math.min(1, P.hoy)) };
    return { ...base, dias: P.dias.slice(0, P.hoy), luces: await lucesDe(f, y, P), charla: await charlaDe(f, y, P) };
  }
  if (v === "charla") { if (!DENTRO.includes(y.rol)) throw new No("permiso", 403); return charlaDe(f, y, await planDe(f)); }
  if (v === "espacio") { if (y.rol !== "pastor") throw new No("permiso", 403); return espacio(f, y); }
  throw new No("datos", 400);
}

async function espacio(f: Iglesia, y: Yo) {
  const P = await planDe(f);
  const [C, O, oran, llegan, G, R, D, marcas] = await Promise.all([todas<Celula>("IglesiaCelulas", { iglesia: f._id }), todas<Pedido>("IglesiaPedidos", { iglesia: f._id }), pedidosDe(f, y), lleganA(f, y), todas<Gente>("IglesiaGente", { iglesia: f._id }), todas<Reporte>("IglesiaReportes", { iglesia: f._id, q: "mensaje" }), q(DEVOS).eq("dueno", f.dueno).descending("cambio").limit(30).find().then((r) => r.items as Devo[]), q("IglesiaMarcas").eq("iglesia", f._id).eq("k", P.k).eq("d", P.hoy).count()]);
  const c = new Map(oran.map((x) => [x.id, x.c])), nom = new Map(G.map((g) => [g._id, g])), rep = new Map<string, number>(); for (const r of R) if (!r.e) rep.set(r.ref, (rep.get(r.ref) || 0) + 1);
  const men = rep.size ? (await Promise.all([...rep.keys()].slice(0, 40).map((id) => una<Mensaje>("IglesiaCharla", id)))).filter((m): m is Mensaje => !!m && m.iglesia === f._id) : [];
  return {
    ig: { i: f._id, n: f.title, ...lee<Look>(f.ig, {} as Look), estado: f.estado, pidio: f.pidio || "", charla: f.charla === "pausa" ? "pausa" : "", puerta: f.puerta === "abierta" ? "abierta" : "toca", predica: lee(f.predica, null), anio: lee(f.anio, null) },
    plan: { id: P.k.split(".")[0], titulo: P.titulo, n: P.tot, hoy: P.hoy, desde: P.desde, fin: P.fin, leyeron: marcas },
    devos: [{ id: "base", titulo: BASE.titulo, n: BASE.dias.length }, ...D.map((d) => ({ id: d._id, titulo: d.titulo || d.pasaje || "Devocional", n: lee<Dia[]>(d.dias, []).length }))],
    ped: O.sort((a, b) => (a.fecha < b.fecha ? 1 : -1)).map((x) => ({ id: x._id, t: x.title, n: x.n, s: x.solo, e: x.e, c: c.get(x._id) || 0 })),
    llegan, cel: C.map((x) => ({ ...celF(x), l: x.l, guia: !!x.guia })),
    gente: G.filter((g) => g._id !== y.h).sort((a, b) => a.title.localeCompare(b.title, "es")).map((g) => ({ id: g._id, n: g.title, men: g.menor, e: g.estado, guia: C.filter((x) => x.guia === g._id).map((x) => x.title).join(", ") })),
    rep: men.map((m) => ({ id: m._id, t: m.title, n: nom.get(m.socio)?.title || "Alguien", c: rep.get(m._id) || 1, oculta: !!m.oculta })),
    yo: { n: y.fila?.title || "" },
  };
}
// Para la dirección: quién pide abrir una página y qué páginas se reportaron. Sin pedidos, charla, teléfonos de la gente ni nombres.
async function paraEquipo() {
  const r = await q("Iglesias").descending("alta").limit(500).find(FRESCO); const L = r.items as Iglesia[], R = await todas<Reporte>("IglesiaReportes", { q: "pagina" });
  return { L: L.filter((f) => f.estado !== "cerrada").map((f) => ({ i: f._id, n: f.title, pidio: f.pidio || "", estado: f.estado, alta: (f.alta || "").slice(0, 10), quien: lee(f.quien, {}), dir: lee<Look>(f.ig, {} as Look).dir || "", rep: R.filter((x) => x.iglesia === f._id && !x.e).map((x) => x.title) })) };
}

// ---------- hacer (POST) ----------
type Pide = { b: Record<string, unknown>; f: Iglesia; y: Yo; request: Request };
const val = (x: unknown, cod = "datos") => { if (!x) throw new No(cod, 400); };
const sumaVisita = frenar(40, 10 * 60_000);
const ult = new Map<string, number[]>();
/** Por persona, para que nadie tape la charla. */
function paso(k: string, n: number, ms: number) { const t = Date.now(), L = (ult.get(k) || []).filter((x) => t - x < ms); if (L.length >= n) throw new No("despacio", 429); if (ult.size > 5000) ult.clear(); L.push(t); ult.set(k, L); }
const suya = <T extends { iglesia: string }>(x: T | undefined, f: Iglesia): T => { if (!x || x.iglesia !== f._id) throw new No("noesta", 404); return x; };
const nombreDe = (v: unknown, menor: boolean) => { const n = linea(v, 24); return menor ? n.split(" ")[0] : n; };
const puertaDe = (f: Iglesia) => (f.puerta === "abierta" ? "gente" : "espera");
async function sacaFilas(col: Col, filtro: Record<string, unknown>) { for (const x of await todas<{ _id: string }>(col, filtro)) await borra(col, x._id); }

/** Cada acción con quién la puede hacer. */
export const HACE: Record<string, { de: Rol[]; f: (x: Pide) => Promise<unknown> }> = {
  // ----- cualquiera, también sin cuenta -----
  pedir: { de: TODOS, f: async ({ b, f, request }) => {
    const t = parrafo(b.t, 300), n = b.con ? linea(b.n, 24) : ""; val(t); visita(b, request);
    if ((await q("IglesiaPedidos").eq("iglesia", f._id).eq("e", "rev").count()) >= 300) throw new No("lleno", 429);
    await pone("IglesiaPedidos", { _id: nuevo(), iglesia: f._id, title: t, n, solo: !!b.solo, e: "rev", fecha: ahora() }); return {};
  } },
  primera: { de: TODOS, f: (x) => llega(x, "pri") },
  sumo: { de: TODOS, f: (x) => llega(x, "cel") },
  reportarPagina: { de: TODOS, f: async ({ b, f, request }) => {
    const t = parrafo(b.t, 400); val(t); visita(b, request); if ((await q("IglesiaReportes").eq("iglesia", f._id).eq("q", "pagina").count()) >= 50) return {};
    await pone("IglesiaReportes", { _id: nuevo(), iglesia: f._id, q: "pagina", ref: "", title: t, fecha: ahora() });
    await avisa("Alguien reportó la página de una iglesia", `Llegó un reporte sobre la página de <b>${esc(f.title)}</b>.`); return {};
  } },
  // ----- con cuenta -----
  entrar: { de: ["cuenta", "espera", "gente", "pastor"], f: async ({ b, f, y }) => {
    const menor = b.edad === "men" || !!y.fila?.menor, n = nombreDe(b.n, menor); // quien entró como menor sigue así, aunque después diga otra cosa
    val(n); val(b.edad === "men" || b.edad === "may"); let estado = y.fila && y.fila.estado !== "espera" ? y.fila.estado : puertaDe(f), c: Celula | undefined;
    if (y.rol === "pastor") estado = "gente";
    if (b.guia) { // invitación a guiar una célula: la hace el pastor, sirve una vez y dura 14 días
      if (menor) throw new No("adulto", 400);
      c = (await todas<Celula>("IglesiaCelulas", { iglesia: f._id })).find((x) => !!x.clave && x.clave === b.guia && (x.vence || "") > ahora()); if (!c) throw new No("vencida", 410);
      estado = "gente";
    }
    await pone("IglesiaGente", { ...(y.fila || {}), _id: y.h, iglesia: f._id, socio: y.s!.id, title: n, estado, ver: b.ver !== false, menor, alta: y.fila?.alta || ahora() });
    if (c) await pone("IglesiaCelulas", { ...c, guia: y.h, clave: "", vence: "" });
    return { estado };
  } },
  leer: { de: ["espera", ...DENTRO], f: async ({ b, f, y }) => {
    const P = await planDe(f), d = ent(b.d, 1, 400, 0); val(d && d <= P.hoy); if (y.rol === "pastor" && !y.fila) throw new No("nombre", 409);
    await pone("IglesiaMarcas", { _id: (await huella(P.k, String(d))) + "." + y.h, iglesia: f._id, k: P.k, d, socio: y.h }); return {};
  } },
  ajustes: { de: ["espera", ...DENTRO], f: async ({ b, y }) => { if (!y.fila) throw new No("nombre", 409); await pone("IglesiaGente", { ...y.fila, ver: !!b.ver }); return {}; } },
  salir: { de: ["espera", "gente"], f: async ({ f, y }) => { await olvidaA(f, y.h); await borra("IglesiaGente", y.h); return {}; } },
  // ----- la gente de la iglesia -----
  orar: { de: DENTRO, f: async ({ b, f, y }) => {
    const men = b.q === "men", id = linea(b.id, 40), x = men ? suya(await una<Mensaje>("IglesiaCharla", id), f) : suya(await una<Pedido>("IglesiaPedidos", id), f);
    if (men ? !(x as Mensaje).ped || (x as Mensaje).oculta : (x as Pedido).e !== "si") throw new No("noesta", 404);
    const m = x._id + "." + y.h; if (b.si) await pone("IglesiaMarcas", { _id: m, iglesia: f._id, k: men ? "men" : "ora", d: 0, socio: y.h }); else await borra("IglesiaMarcas", m).catch(() => null); return {};
  } },
  escribir: { de: DENTRO, f: async ({ b, f, y }) => {
    if (f.charla === "pausa") throw new No("pausa", 409); if (!y.fila) throw new No("nombre", 409);
    const t = parrafo(b.t, 600), P = await planDe(f); val(t); paso(y.h, 8, 60_000);
    const r = b.r ? await una<Mensaje>("IglesiaCharla", linea(b.r, 40)) : undefined, rd = ent(b.rd, 1, P.hoy, 0), id = nuevo(); // responde a un mensaje o a la pregunta de un día
    await pone("IglesiaCharla", { _id: id, iglesia: f._id, plan: P.k, d: ent(b.d, 1, Math.max(1, P.hoy), Math.max(1, P.hoy)), socio: y.h, title: t, r: r && r.iglesia === f._id ? r._id : rd ? "d" + rd : "", ped: !!b.ped, oculta: false, fecha: ahora() }); return { id };
  } },
  borrarMensaje: { de: DENTRO, f: async ({ b, f, y }) => {
    const m = suya(await una<Mensaje>("IglesiaCharla", linea(b.id, 40)), f); if (y.rol !== "pastor" && m.socio !== y.h) throw new No("permiso", 403);
    await borra("IglesiaCharla", m._id); await sacaFilas("IglesiaReportes", { iglesia: f._id, ref: m._id }); return {};
  } },
  reportar: { de: DENTRO, f: async ({ b, f, y }) => {
    const m = suya(await una<Mensaje>("IglesiaCharla", linea(b.id, 40)), f); if (m.socio === y.h) return {};
    await pone("IglesiaReportes", { _id: await huella("rep", m._id, y.h), iglesia: f._id, q: "mensaje", ref: m._id, title: "", fecha: ahora(), e: false });
    // con tres personas que lo marcan, sale de la charla hasta que el pastor lo mire
    if (!m.oculta && (await q("IglesiaReportes").eq("iglesia", f._id).eq("ref", m._id).eq("e", false).count()) >= 3) await pone("IglesiaCharla", { ...m, oculta: true }); return {};
  } },
  // ----- el pastor y, para los suyos, quien guía una célula -----
  llego: { de: DENTRO, f: async ({ b, f, y }) => {
    const x = suya(await una<Llega>("IglesiaLlegan", linea(b.id, 40)), f); if (y.rol !== "pastor" && !(x.q === "cel" && y.guia.some((c) => c._id === x.c))) throw new No("permiso", 403);
    if (b.e === "borrar") await borra("IglesiaLlegan", x._id); else await pone("IglesiaLlegan", { ...x, e: true }); return {};
  } },
  // ----- solo el pastor -----
  guardar: { de: PASTOR, f: async ({ b, f }) => {
    const n = linea(b.n, 60), antes = lee<Look>(f.ig, {} as Look), g = look(b, antes), F: Iglesia = { ...f }; val(n);
    // el nombre lo revisa Habitat, también cuando cambia: así nadie abre una página con un nombre y después pone el de otra iglesia
    if (n !== f.title) { if (f.estado === "publica" && (await cfg("iglesiasRevision")) !== "no") { if (f.pidio !== n) { F.pidio = n; await avisa("Una iglesia quiere cambiar su nombre", `<b>${esc(f.title)}</b> pide llamarse <b>${esc(n)}</b>.`); } } else F.title = n; } else F.pidio = "";
    await fotos(f._id, b, g); await pone("Iglesias", { ...F, ig: JSON.stringify(g), cambio: ahora() }); return { pidio: F.pidio || "" };
  } },
  plan: { de: PASTOR, f: async ({ b, f }) => {
    const id = linea(b.id, 20), desde = linea(b.desde, 10), hoyF = hoyAR(); val(/^\d{4}-\d\d-\d\d$/.test(desde) && desde >= hoyF && Date.parse(desde) - Date.parse(hoyF) <= 60 * 864e5);
    if (id !== "base") val((await q(DEVOS).eq("_id", id).eq("dueno", f.dueno).count()) === 1, "noesta");
    await pone("Iglesias", { ...f, plan: JSON.stringify({ id, desde }), cambio: ahora() }); return {};
  } },
  predica: { de: PASTOR, f: async ({ b, f }) => {
    const t = linea(b.t, 90), pr = (Array.isArray(b.preg) ? b.preg : []).map((x) => linea(x, 220)).filter(Boolean).slice(0, 5);
    await pone("Iglesias", { ...f, predica: t ? JSON.stringify({ t, p: linea(b.p, 50), x: parrafo(b.x, 300), preg: pr, fecha: hoyAR() }) : "", cambio: ahora() }); return {};
  } },
  anio: { de: PASTOR, f: async ({ b, f }) => {
    const A = Array.isArray(b.a) ? b.a : []; val(A.length === 12); await pone("Iglesias", { ...f, anio: JSON.stringify(A.map((x) => [linea((x as unknown[])?.[0], 50), linea((x as unknown[])?.[1], 50)])), cambio: ahora() }); return {};
  } },
  cuidado: { de: PASTOR, f: async ({ b, f }) => {
    await pone("Iglesias", { ...f, ...("charla" in b ? { charla: b.charla === "pausa" ? "pausa" : "" } : {}), ...("puerta" in b ? { puerta: b.puerta === "abierta" ? "abierta" : "toca" } : {}), cambio: ahora() }); return {};
  } },
  pedido: { de: PASTOR, f: async ({ b, f }) => {
    const x = suya(await una<Pedido>("IglesiaPedidos", linea(b.id, 40)), f);
    if (b.e === "borrar") { await borra("IglesiaPedidos", x._id); await sacaMarcas(f, x._id); return {}; }
    val(b.e === "si" || b.e === "mio"); if (b.e === "si" && x.solo) throw new No("solo", 403); // pidió que lo lea solo el pastor: no se puede mostrar
    await pone("IglesiaPedidos", { ...x, e: b.e }); return {};
  } },
  celula: { de: PASTOR, f: async ({ b, f }) => {
    const x = b.id ? suya(await una<Celula>("IglesiaCelulas", linea(b.id, 40)), f) : undefined, title = linea(b.b, 30), g = linea(b.g, 20); val(title && g && LUGARES.includes(String(b.t)));
    if (!x && (await q("IglesiaCelulas").eq("iglesia", f._id).count()) >= 80) throw new No("lleno", 429);
    await pone("IglesiaCelulas", { ...(x || {}), _id: x?._id || nuevo(), iglesia: f._id, title, d: ent(b.d, 0, 6, 3), h: hora(b.h, "20:00"), t: String(b.t), l: linea(b.l, 120), g }); return {};
  } },
  sacaCelula: { de: PASTOR, f: async ({ b, f }) => { await borra("IglesiaCelulas", suya(await una<Celula>("IglesiaCelulas", linea(b.id, 40)), f)._id); return {}; } },
  invitaGuia: { de: PASTOR, f: async ({ b, f }) => {
    const x = suya(await una<Celula>("IglesiaCelulas", linea(b.id, 40)), f), clave = nuevo(20); await pone("IglesiaCelulas", { ...x, clave, vence: new Date(Date.now() + 14 * 864e5).toISOString() }); return { clave };
  } },
  sacaGuia: { de: PASTOR, f: async ({ b, f }) => { await pone("IglesiaCelulas", { ...suya(await una<Celula>("IglesiaCelulas", linea(b.id, 40)), f), guia: "", clave: "", vence: "" }); return {}; } },
  persona: { de: PASTOR, f: async ({ b, f, y }) => {
    if (b.e === "todos") { for (const g of await todas<Gente>("IglesiaGente", { iglesia: f._id, estado: "espera" })) await pone("IglesiaGente", { ...g, estado: "gente" }); return {}; }
    let id = linea(b.id, 40); if (b.men) id = suya(await una<Mensaje>("IglesiaCharla", linea(b.men, 40)), f).socio; // desde un mensaje de la charla
    const g = suya(await una<Gente>("IglesiaGente", id), f); val(b.e === "gente" || b.e === "afuera"); if (g._id === y.h) throw new No("permiso", 403);
    if (b.e === "afuera") await olvidaA(f, g._id); await pone("IglesiaGente", { ...g, estado: b.e }); return {};
  } },
  mensajeBien: { de: PASTOR, f: async ({ b, f }) => {
    const m = suya(await una<Mensaje>("IglesiaCharla", linea(b.id, 40)), f); await pone("IglesiaCharla", { ...m, oculta: false });
    for (const r of await todas<Reporte>("IglesiaReportes", { iglesia: f._id, ref: m._id })) await pone("IglesiaReportes", { ...r, e: true }); return {};
  } },
  // cerrar borra todo lo de esa iglesia. Queda solo el nombre del enlace, para que un QR impreso no termine en la página de otra
  cerrar: { de: PASTOR, f: async ({ b, f }) => {
    val(b.si === true); for (const c of COLS) if (c !== "Iglesias" && c !== "IglesiaFotos") await sacaFilas(c, { iglesia: f._id });
    for (const k of ["logo", "foto"]) await borra("IglesiaFotos", f._id + "-" + k).catch(() => null);
    await pone("Iglesias", { _id: f._id, title: "", dueno: "", estado: "cerrada", ig: "{}", cambio: ahora() }); return {};
  } },
};
const sacaMarcas = async (f: Iglesia, ref: string) => { for (const k of ["ora", "men"]) for (const m of await todas<Marca>("IglesiaMarcas", { iglesia: f._id, k })) if (m._id.startsWith(ref + ".")) await borra("IglesiaMarcas", m._id); };
/** Saca lo que esa persona dejó en la iglesia: sus lecturas, sus mensajes y la célula que guiaba. */
async function olvidaA(f: Iglesia, h: string) {
  await sacaFilas("IglesiaMarcas", { iglesia: f._id, socio: h }); await sacaFilas("IglesiaCharla", { iglesia: f._id, socio: h });
  for (const c of await todas<Celula>("IglesiaCelulas", { iglesia: f._id, guia: h })) await pone("IglesiaCelulas", { ...c, guia: "" });
}
/** Lo que llega sin cuenta: solo desde la propia web y sin apuro. El campo «web» está escondido y solo lo completa un programa. */
function visita(b: Record<string, unknown>, request: Request) { if (ajena(request)) throw new No("permiso", 403); if (b.web) throw new No("datos", 400); if (sumaVisita(request)) throw new No("despacio", 429); }
async function llega({ b, f, request }: Pide, que: "pri" | "cel") {
  const n = linea(b.n, 24), tel = celular(b.tel), menor = b.edad === "men"; val(n && (menor || b.edad === "may")); val(tel, "tel"); visita(b, request);
  // de un menor se guarda el WhatsApp del adulto, y la pantalla del pastor le escribe a él
  const c = que === "cel" ? suya(await una<Celula>("IglesiaCelulas", linea(b.c, 40)), f)._id : "";
  if ((await q("IglesiaLlegan").eq("iglesia", f._id).eq("e", false).count()) >= 400) throw new No("lleno", 429);
  await pone("IglesiaLlegan", { _id: nuevo(), iglesia: f._id, title: menor ? n.split(" ")[0] : n, tel, menor, q: que, c, con: b.con === "fam" ? "fam" : "solo", e: false, fecha: ahora() }); return {};
}
async function fotos(id: string, b: Record<string, unknown>, g: Look) {
  for (const [k, campo, max] of [["logo", "logo", 200000], ["foto", "mia", 420000]] as const) {
    const d = k === "logo" ? b.logoN : b.miaN; if (d === undefined) continue;
    if (!d) { g[campo] = 0; await borra("IglesiaFotos", id + "-" + k).catch(() => null); continue; }
    const x = imagen(d, max); if (!x) throw new No("imagen", 400); await pone("IglesiaFotos", { _id: id + "-" + k, title: id, datos: x }); g[campo] = Math.floor(Date.now() / 1000);
  }
  if (g.em === -1 && !g.logo) g.em = 0; if (g.foto === -1 && !g.mia) g.foto = 100; if (g.col === "logo" && !g.lh) g.col = "verde";
}
export const fotoDe = async (id: string, k: string) => { const f = await iglesiaDe(id); if (!f || f.estado === "cerrada" || !["logo", "foto"].includes(k)) return ""; return (await una<{ _id: string; datos: string }>("IglesiaFotos", id + "-" + k))?.datos || ""; };

const avisa = async (asunto: string, texto: string, a = "") => { try { const r = await cfg("remitente"); if (r) await mandar(a || r, asunto, marco("Iglesias", asunto, p(texto) + p(`<a href="${WEB}/iglesias.html" style="color:#b8904f">${a ? "Abrir mi espacio" : "Ver las iglesias"}</a>`), `<a href="${WEB}/iglesias.html" style="color:#b8904f">habitat-cfm.org/iglesias</a>`), r, "Habitat CFM · Iglesias"); } catch (e) { console.error("iglesias mail", String((e as Error).message).slice(0, 120)); } };
const OCUPADOS = new Set(["api", "iglesia", "iglesias", "habitat", "admin", "panel", "equipo", "plan", "nueva", "ejemplo"]);
/** El nombre del enlace: sale una vez del nombre de la iglesia y queda para siempre. */
async function enlace(n: string) {
  const e0 = n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/^(la )?iglesia (de |del )?/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), b = e0.length > 36 ? e0.slice(0, 37).replace(/-[^-]*$/, "") : e0, base = b.length > 1 && !OCUPADOS.has(b) ? b : "iglesia-" + nuevo(5);
  for (let i = 1; i < 60; i++) { const id = i === 1 ? base : `${base}-${i}`; if (!(await una("Iglesias", id))) return id; }
  return `${base}-${nuevo(5)}`;
}
async function crea(b: Record<string, unknown>, s: Socio | null, request: Request) {
  if (!s) throw new No("cuenta", 401); const n = linea(b.n, 60), x = (b.quien || {}) as Record<string, unknown>, quien = { n: linea(x.n, 50), rol: linea(x.rol, 40), tel: celular(x.tel) };
  val(n); val(quien.n && quien.rol); val(quien.tel, "tel"); val(b.permiso === true, "permiso"); if (ajena(request)) throw new No("permiso", 403);
  const ya = (await todas<Iglesia>("Iglesias", { dueno: s.id })).find((f) => f.estado !== "cerrada"); if (ya) return { i: ya._id, ya: true };
  const id = await enlace(n), g = look(b), libre = (await cfg("iglesiasRevision")) === "no"; await fotos(id, b, g);
  await pone("Iglesias", { _id: id, title: n, dueno: s.id, mail: s.mail, estado: libre ? "publica" : "revision", ig: JSON.stringify(g), plan: JSON.stringify({ id: "base", desde: hoyAR() }), predica: "", anio: "", charla: "", puerta: "toca", pidio: "", quien: JSON.stringify(quien), alta: ahora(), cambio: ahora() });
  await pone("IglesiaGente", { _id: await huella(id, s.id), iglesia: id, socio: s.id, title: quien.n.split(" ")[0].slice(0, 24), estado: "gente", ver: true, menor: false, alta: ahora() });
  if (!libre) await avisa("Una iglesia nueva para mirar", `<b>${esc(n)}</b> armó su espacio y espera que la abras.`); return { i: id, estado: libre ? "publica" : "revision" };
}
async function equipo(b: Record<string, unknown>, s: Socio | null) {
  if (!(await esDireccion(s))) throw new No(s ? "permiso" : "cuenta", s ? 403 : 401); const f = await iglesiaDe(b.i); if (!f || f.estado === "cerrada") throw new No("noesta", 404);
  if (b.que === "abrir") { const F = { ...f, estado: "publica", title: f.pidio || f.title, pidio: "", cambio: ahora() }; await pone("Iglesias", F); if (f.mail && f.estado !== "publica") await avisa("Tu página ya está abierta", `La página de <b>${esc(F.title)}</b> ya se puede ver. Compartí el QR con tu gente cuando quieras.`, f.mail); }
  else if (b.que === "frenar") await pone("Iglesias", { ...f, estado: "frenada", cambio: ahora() });
  else if (b.que === "nombreNo") await pone("Iglesias", { ...f, pidio: "", cambio: ahora() });
  else if (b.que === "visto") for (const r of await todas<Reporte>("IglesiaReportes", { iglesia: f._id, q: "pagina" })) await pone("IglesiaReportes", { ...r, e: true });
  else throw new No("datos", 400);
  return {};
}
export async function hace(request: Request) {
  const t = await request.text(); if (t.length > 900000) throw new No("grande", 413); let b: Record<string, unknown>; try { b = JSON.parse(t); } catch { throw new No("datos", 400); } val(b && typeof b === "object" && !Array.isArray(b));
  const a = String(b.a9 || ""), s = await socio(request);
  if (a === "crear") return crea(b, s, request); if (a === "equipo") return equipo(b, s);
  const X = Object.hasOwn(HACE, a) ? HACE[a] : null; if (!X) throw new No("datos", 400);
  const f = await iglesiaDe(b.i); if (!f || f.estado === "cerrada") throw new No("noesta", 404); const y = await yoEn(f, s);
  if (!abierta(f, y.rol)) throw new No(f.estado, 403); if (!X.de.includes(y.rol)) throw new No(y.rol === "visita" ? "cuenta" : "permiso", y.rol === "visita" ? 401 : 403);
  return X.f({ b, f, y, request });
}
