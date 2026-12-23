// Conexiones directas con lo que el cliente ya usa: HubSpot, Zoho CRM, Shopify, Google Calendar y Mercado Pago. Cada espacio carga lo suyo y queda cifrado: la pantalla nunca lo vuelve a mostrar.
import { js, llano, corre as difZ } from "./comun.js";
import { cifra, descifra, ESP } from "./espacios.js";
const falla = (m, c = 400, extra) => Object.assign(new Error(m), { wa: c, extra }), c = (v, n) => String(v ?? "").trim().slice(0, n), DIA = 864e5;
export const QUIENES = ["hubspot", "zoho", "shopify", "gcal", "mp", "eleven"];
const ZD = { com: "com", eu: "eu", in: "in", "com.au": "com.au", jp: "jp", ca: "ca" }, HS = "https://api.hubapi.com/crm/objects/2026-03", SH = "2026-01", CRM = ["hubspot", "zoho"];
export function tablasCnx(sql) { sql.exec("CREATE TABLE IF NOT EXISTS cnxid (k TEXT, tel TEXT, id TEXT, PRIMARY KEY (k, tel))"); sql.exec("CREATE TABLE IF NOT EXISTS cobro9 (id TEXT PRIMARY KEY, tel TEXT, ped TEXT, val REAL, st TEXT, url TEXT, ts INTEGER)"); }
export const pide9 = (...a) => pide(...a);
async function pide(env, url, { m = "GET", h = {}, b, f } = {}) {
  const u = env.PRUEBA && env.AFUERA ? url.replace("https://", env.AFUERA + "/") : url; let r;
  try { r = await fetch(u, { method: m, redirect: /^https:\/\/script\.google\.com/.test(url) ? "follow" : "manual", signal: AbortSignal.timeout(15000), headers: { Accept: "application/json", ...(b ? { "Content-Type": "application/json" } : {}), ...h }, body: f ? new URLSearchParams(f) : b ? JSON.stringify(b) : undefined }); } catch { throw falla("cnx_red", 502); }
  const t = (await r.text()).slice(0, 2e6), j = js(t, null); if (r.ok && j) return j; if (r.ok && r.status === 204) return {};
  throw falla(r.status === 401 || r.status === 403 ? "cnx_permiso" : r.status === 429 ? "ocupado" : "cnx", 502, { st: r.status, detalle: c(j?.message || j?.error_description || j?.error || j?.errors, 200) });
}
// --- Llaves
const abre = async (env, v) => js(await descifra(env, v.tk, "cnx:" + (env.ESP || "main")), {}), lee = async (M, k) => js((await M({ op: "lee", k: "conx:" + k })).v, null);
export async function conector(env, M, k) { const v = await lee(M, k); if (!v) throw falla("cnx_falta", 409); return { v, s: await abre(env, v) }; }
async function pasajero(env, M, k, hace) { const a = js((await M({ op: "lee", k: "conxt:" + k })).v, {}); if (a.h > Date.now() + 12e4) { const t = await descifra(env, a.t, "cnx:" + (env.ESP || "main")); if (t) return { t, x: a.x }; } const n = await hace(); await M({ op: "pone", k: "conxt:" + k, v: JSON.stringify({ t: await cifra(env, n.t, "cnx:" + (env.ESP || "main")), x: n.x, h: Date.now() + n.s * 1000 }) }); return n; }
const zoho = async (env, M, s) => { const n = await pasajero(env, M, "zoho", async () => { const j = await pide(env, `https://accounts.zoho.${s.dc}/oauth/v2/token`, { m: "POST", f: { grant_type: "refresh_token", refresh_token: s.r, client_id: s.id, client_secret: s.se } }); if (!j.access_token) throw falla("cnx_permiso", 502); return { t: j.access_token, x: s.api, s: +j.expires_in || 3600 }; }); return (r, o = {}) => pide(env, n.x + "/crm/v8" + r, { ...o, h: { Authorization: "Zoho-oauthtoken " + n.t } }); };
const tienda = async (env, M, s) => { const n = await pasajero(env, M, "shopify", async () => { const j = await pide(env, `https://${s.t}/admin/oauth/access_token`, { m: "POST", f: { grant_type: "client_credentials", client_id: s.id, client_secret: s.se } }); if (!j.access_token) throw falla("cnx_permiso", 502); return { t: j.access_token, s: +j.expires_in || 86399 }; }); return async (query, variables = {}) => { const j = await pide(env, `https://${s.t}/admin/api/${SH}/graphql.json`, { m: "POST", h: { "X-Shopify-Access-Token": n.t }, b: { query, variables } }); if (j.errors) throw falla(/access|scope|denied/i.test(JSON.stringify(j.errors)) ? "cnx_permiso" : "cnx", 502, { detalle: c(j.errors[0]?.message, 200) }); return j.data; }; };
const hub = (env, s) => (r, o = {}) => pide(env, HS + r, { ...o, h: { Authorization: "Bearer " + s.t } });
const cal = (env, s, b) => pide(env, s.u, { m: "POST", b: { ...b, clave: s.k } }).then((j) => { if (!j.ok) throw falla(j.error === "clave" ? "cnx_permiso" : "cnx", 502, { detalle: c(j.error, 160) }); return j; });

export const GUION = (k) => `// Turnos de WhatsApp en tu Google Calendar. Solo responde a quien tiene esta clave.
const CLAVE = "${k}";
function doPost(e) {
  const b = JSON.parse(e.postData.contents), sale = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  if (b.clave !== CLAVE) return sale({ ok: false, error: "clave" });
  const cal = CalendarApp.getDefaultCalendar();
  if (b.a === "hola") return sale({ ok: true, n: cal.getName(), z: cal.getTimeZone() });
  if (b.a === "ocupado") return sale({ ok: true, l: cal.getEvents(new Date(b.desde), new Date(b.hasta)).filter((x) => !x.isAllDayEvent() && x.getMyStatus() !== CalendarApp.GuestStatus.NO).map((x) => [x.getStartTime().getTime(), x.getEndTime().getTime()]) });
  if (b.a === "agenda") {
    const llave = LockService.getScriptLock(); llave.waitLock(15000);
    try {
      const d = new Date(b.desde), h = new Date(b.hasta);
      if (cal.getEvents(d, h).some((x) => !x.isAllDayEvent())) return sale({ ok: false, error: "ocupado" });
      const v = cal.createEvent(b.titulo, d, h, { description: b.detalle || "", guests: b.correo || "", sendInvites: !!b.correo });
      return sale({ ok: true, id: v.getId() });
    } finally { llave.releaseLock(); }
  }
  if (b.a === "cancela") { const v = cal.getEventById(b.id); if (v) v.deleteEvent(); return sale({ ok: true }); }
  return sale({ ok: false, error: "no_existe" });
}
`;
// --- Conectar: se prueba con una consulta real antes de guardar
export async function conectores(env, M, metodo, b) {
  if (metodo === "GET") { const o = {}; for (const k of QUIENES) { const v = await lee(M, k); if (v) { const { tk, ...r } = v; o[k] = r; } } return { l: o }; }
  const k = b.k; if (!QUIENES.includes(k)) throw falla("no_existe", 404); const marca = "cnx:" + (env.ESP || "main");
  if (b.a === "corta") { await M({ op: "cnx-corta", k }); return { ok: 1 }; }
  if (b.a === "cambia") { const v = await lee(M, k); if (!v) throw falla("no_existe", 404); const x = b.v || {}; await M({ op: "pone", k: "conx:" + k, v: JSON.stringify({ ...v, ...(CRM.includes(k) ? { desde: Math.max(0, Math.min(20, +x.desde || 0)), nota: !!x.nota } : {}), ...(k === "gcal" ? turnos(x) : {}) }) }); return { ok: 1 }; }
  if (k === "gcal" && b.a === "guion") { const s = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, "").slice(0, 40); await M({ op: "pone", k: "gcalk", v: await cifra(env, s, marca) }); return { guion: GUION(s) }; }
  if (b.a !== "conecta") throw falla("no_existe", 404);
  let s, n = "", mas = {};
  if (k === "hubspot") { s = { t: c(b.token, 300) }; if (!/^[\w.-]{20,}$/.test(s.t)) throw falla("faltan_datos"); await hub(env, s)("/contacts?limit=1"); n = "HubSpot"; mas = { desde: 0, nota: true }; }
  if (k === "zoho") {
    const dc = ZD[b.dc]; s = { id: c(b.id, 200), se: c(b.secreto, 200), dc, mod: b.mod === "Contacts" ? "Contacts" : "Leads" }; if (!dc || !s.id || !s.se || !b.codigo) throw falla("faltan_datos");
    const j = await pide(env, `https://accounts.zoho.${dc}/oauth/v2/token`, { m: "POST", f: { grant_type: "authorization_code", client_id: s.id, client_secret: s.se, code: c(b.codigo, 300) } }); if (!j.refresh_token) throw falla("cnx_codigo", 409, { detalle: c(j.error, 80) });
    s.r = j.refresh_token; s.api = /^https:\/\/www\.zohoapis\.[a-z.]{2,8}$/.test(j.api_domain || "") ? j.api_domain : "https://www.zohoapis." + dc; await pide(env, `${s.api}/crm/v8/${s.mod}?fields=id&per_page=1`, { h: { Authorization: "Zoho-oauthtoken " + j.access_token } }).catch((e) => { if (e.extra?.st !== 204) throw e; }); n = s.mod === "Leads" ? "Posibles clientes" : "Contactos"; mas = { desde: 0, nota: true };
  }
  if (k === "shopify") { const t = c(b.tienda, 120).toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""), h = /\./.test(t) ? t : t + ".myshopify.com"; if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(h) || !b.id || !b.secreto) throw falla("faltan_datos"); s = { t: h, id: c(b.id, 200), se: c(b.secreto, 200) }; await M({ op: "pone", k: "conxt:shopify", v: "" }); n = (await (await tienda(env, M, s))("{ shop { name } }")).shop?.name || h; }
  if (k === "gcal") { const u = c(b.url, 300); if (!/^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(u)) throw falla("cnx_url"); s = { u, k: await descifra(env, (await M({ op: "lee", k: "gcalk" })).v, marca) }; if (!s.k) throw falla("faltan_datos"); const j = await cal(env, s, { a: "hola" }); n = c(j.n, 80); mas = turnos({}); }
  if (k === "eleven") { s = { t: c(b.token, 200) }; if (!/^[\w-]{20,}$/.test(s.t)) throw falla("faltan_datos"); await pide(env, "https://api.elevenlabs.io/v1/voices", { h: { "xi-api-key": s.t } }); n = "ElevenLabs"; }
  if (k === "mp") { s = { t: c(b.token, 300) }; if (!/^(APP_USR|TEST)-[\w-]{20,}$/.test(s.t)) throw falla("faltan_datos"); const j = await pide(env, "https://api.mercadopago.com/users/me", { h: { Authorization: "Bearer " + s.t } }); n = c(j.nickname || j.email, 80); mas = { prueba: /^TEST/.test(s.t) || !!j.test_user, mon: { MLA: "ARS", MLB: "BRL", MLM: "MXN", MLC: "CLP", MCO: "COP", MPE: "PEN", MLU: "UYU" }[j.site_id] || "ARS" }; }
  await M({ op: "pone", k: "conx:" + k, v: JSON.stringify({ n, ts: Date.now(), ...mas, tk: await cifra(env, JSON.stringify(s), marca) }) }); return { ok: 1, n };
}
const H = (v, d) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v || "") ? v : d);
const turnos = (x) => ({ dur: [15, 20, 30, 45, 60, 90, 120].includes(+x.dur) ? +x.dur : 30, dias: Array.isArray(x.dias) && x.dias.length === 7 ? x.dias.map((d) => (d ? 1 : 0)) : [1, 1, 1, 1, 1, 0, 0], de: H(x.de, "09:00"), a: H(x.a, "18:00"), ant: Math.max(0, Math.min(72, +(x.ant ?? 2))), tit: c(x.tit, 80) || "Turno con {nombre}" });
export function opCnx(q, X, b) {
  if (b.op === "cnx-corta") { for (const k of ["conx:", "conxt:"]) q("DELETE FROM dato WHERE k=?", k + b.k); q("DELETE FROM cnxid WHERE k=?", b.k); return { ok: 1 }; }
  if (b.op === "cobro-pone") { q("INSERT INTO cobro9 VALUES (?,?,?,?,?,?,?)", b.id, b.tel, b.ped, b.val, "Pendiente", b.url, Date.now()); return { ok: 1 }; }
  if (b.op === "cobro-ve") return { c: q("SELECT * FROM cobro9 WHERE id=?", b.id)[0] || null };
  if (b.op === "cobro-lista") return { l: q("SELECT c.*, g.nombre FROM cobro9 c LEFT JOIN gente g ON g.tel=c.tel AND g.linea=? ORDER BY c.ts DESC LIMIT 200", b.linea) };
  if (b.op === "cobro-pago") return pagado(q, X, b);
  if (b.op === "nota9") { X.nota(b.linea, b.tel, b.texto); return { ok: 1 }; }
  return null;
}
async function pagado(q, X, b) {
  const k = q("SELECT * FROM cobro9 WHERE id=?", b.id)[0]; if (!k || k.st === b.st || (k.st === "Pagado" && b.st !== "Devuelto") || (k.st === "Devuelto")) return { ok: 1 };
  q("UPDATE cobro9 SET st=? WHERE id=?", b.st, b.id); const linea = X.env.LINEA || X.env.WA_NUMERO, p = q("SELECT v FROM cosa WHERE linea=? AND k='ped' AND id=?", linea, k.ped)[0];
  if (p && b.st !== "Rechazado") { const v = { ...js(p.v, {}), st: b.st === "Pagado" ? "Pagado" : "Cancelado" }; await X.opm({ op: "cosa", linea, k: "ped", id: k.ped, v: JSON.stringify(v) }); }
  const $ = "$ " + (+k.val).toLocaleString("es-AR"); X.nota(linea, k.tel, { Pagado: "Pagó " + $ + " con Mercado Pago", Rechazado: "Intentó pagar " + $ + " y Mercado Pago lo rechazó", Devuelto: "Se devolvió el pago de " + $ }[b.st]); X.aviso(linea, `${X.nombre(linea, k.tel) || "+" + k.tel}: ${{ Pagado: "pagó", Rechazado: "no pudo pagar", Devuelto: "recibió la devolución de" }[b.st]} ${$}`, k.tel);
  if (b.st === "Pagado" && X.abierta(linea, k.tel)) await X.escribe(linea, k.tel, `¡Recibimos tu pago de ${$}! Muchas gracias.`).catch((e) => console.error("pago", e.message)); return { ok: 1 };
}
// --- Cobrar en el chat
export async function cobra(env, M, { tel, desc, val, linea, quien = "" }) {
  const { v, s } = await conector(env, M, "mp"); val = Math.round(+val * 100) / 100; desc = c(desc, 120); if (!(val > 0) || val > 1e8 || !desc) throw falla("faltan_datos");
  const id = crypto.randomUUID().replace(/-/g, ""), ped = id.slice(0, 16), j = await pide(env, "https://api.mercadopago.com/checkout/preferences", { m: "POST", h: { Authorization: "Bearer " + s.t, "X-Idempotency-Key": id }, b: { items: [{ id: ped, title: desc, quantity: 1, unit_price: val, currency_id: v.mon }], external_reference: id, notification_url: `${env.CASA}/web/pago?e=${env.ESP || "0"}&i=${id}`, expires: true, expiration_date_to: new Date(Date.now() + 7 * DIA).toISOString() } });
  const url = (v.prueba && j.sandbox_init_point) || j.init_point; if (!/^https:\/\//.test(url || "")) throw falla("cnx", 502);
  await M({ op: "cosa", linea, k: "ped", id: ped, v: JSON.stringify({ n: desc, tel, val, st: "Pendiente", ts: Date.now(), via: "Mercado Pago" }) }); await M({ op: "cobro-pone", id, tel, ped, val, url });
  return { url, id, envio: { type: "interactive", interactive: { type: "cta_url", body: { text: `${desc}\n$ ${val.toLocaleString("es-AR")}` }, action: { name: "cta_url", parameters: { display_text: "Pagar", url } } } }, texto: `${desc}\n$ ${val.toLocaleString("es-AR")}\n[Pagar: ${url}]` };
}
// Mercado Pago avisa que algo cambió. No se le cree al aviso: se le pregunta a Mercado Pago con la clave del cliente.
export async function pago(req, env, caja, envDe) {
  const u = new URL(req.url), e = u.searchParams.get("e") || "", i = u.searchParams.get("i") || "", b = js((await req.text()).slice(0, 5000), {}), pid = String(u.searchParams.get("data.id") || b?.data?.id || u.searchParams.get("id") || "");
  const ok = () => new Response("ok"); if (req.method !== "POST" || !/^[0-9a-f]{32}$/.test(i) || !(e === "0" || ESP.test(e)) || !/^\d{4,24}$/.test(pid) || !/payment/.test(u.searchParams.get("type") || u.searchParams.get("topic") || b?.type || "")) return ok();
  if (e !== "0" && !(await caja(env)({ op: "esp-ve", id: e })).e) return ok(); const N = e === "0" ? env : await envDe(env, caja, e), M = caja(N), { c: k } = await M({ op: "cobro-ve", id: i }); if (!k) return ok();
  const { s } = await conector(N, M, "mp"), p = await pide(N, "https://api.mercadopago.com/v1/payments/" + pid, { h: { Authorization: "Bearer " + s.t } }); if (p.external_reference !== i) return ok();
  const st = p.status === "approved" && +p.transaction_amount >= k.val - 0.01 ? "Pagado" : p.status === "rejected" ? "Rechazado" : /refunded|charged_back/.test(p.status) ? "Devuelto" : ""; if (st) await M({ op: "cobro-pago", id: i, st }); return ok();
}
// --- Turnos
const corre = (z, t) => difZ(t, z);
export const diceT = (t, z = "America/Argentina/Buenos_Aires") => new Intl.DateTimeFormat("es-AR", { timeZone: z, weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(t).replace(/,/g, "").replace(/^./, (x) => x.toUpperCase());
export async function libres(env, M, z = "America/Argentina/Buenos_Aires", tope = 60, dias = 14) {
  const { v, s } = await conector(env, M, "gcal"), a = Date.now() + v.ant * 36e5, O = (await cal(env, s, { a: "ocupado", desde: a, hasta: a + dias * DIA })).l || [], L = [], [h1, m1] = v.de.split(":").map(Number), [h2, m2] = v.a.split(":").map(Number), d = v.dur * 6e4;
  for (let i = 0; i <= dias && L.length < tope; i++) { const loc = Date.now() + corre(z, Date.now()) + i * DIA, base = Math.floor(loc / DIA) * DIA, sem = (new Date(base).getUTCDay() + 6) % 7; if (!v.dias[sem]) continue; for (let m = h1 * 60 + m1; m + v.dur <= h2 * 60 + m2 && L.length < tope; m += v.dur) { const l = base + m * 6e4, t = l - corre(z, l - corre(z, l)); if (t >= a && !O.some(([x, y]) => x < t + d && y > t)) L.push(t); } }
  return { l: L, dur: v.dur, z };
}
export async function agendaT(env, M, { t, tel, nombre, correo, z }) {
  const { v, s } = await conector(env, M, "gcal"); t = +t; if (!(t > Date.now() - 6e4) || t > Date.now() + 90 * DIA) throw falla("fecha");
  try { const j = await cal(env, s, { a: "agenda", desde: t, hasta: t + v.dur * 6e4, titulo: v.tit.replace("{nombre}", nombre || "+" + tel), detalle: "Contacto: " + (nombre || "") + (/^\d/.test(tel) ? " +" + tel : "") + "\nAgendado desde el chat.", correo: /^\S+@\S+\.\S+$/.test(correo || "") ? correo : "" }); return { id: j.id, texto: diceT(t, z) }; } catch (e) { throw e.extra?.detalle === "ocupado" ? falla("turno_ocupado", 409) : e; }
}
// --- Shopify
export async function importaProductos(env, M, linea) {
  const { s } = await conector(env, M, "shopify"), g = await tienda(env, M, s), T = []; let cur = null;
  for (let i = 0; i < 4; i++) { const p = (await g("query($c:String){ products(first:50, after:$c, query:\"status:active\"){ pageInfo{hasNextPage endCursor} nodes{ id title description onlineStoreUrl featuredMedia{preview{image{url}}} priceRangeV2{minVariantPrice{amount}} } } }", { c: cur })).products; T.push(...p.nodes); if (!p.pageInfo.hasNextPage) break; cur = p.pageInfo.endCursor; }
  for (const p of T) await M({ op: "cosa", linea, k: "prod", id: "shp" + String(p.id).replace(/\D/g, "").slice(-13), v: JSON.stringify({ n: c(p.title, 100), v: Math.round(+p.priceRangeV2?.minVariantPrice?.amount || 0), d: c([c(p.description, 300), p.onlineStoreUrl].filter(Boolean).join("\n"), 600), f: /^https:\/\//.test(p.featuredMedia?.preview?.image?.url || "") ? p.featuredMedia.preview.image.url : "", via: "Shopify" }) });
  return { n: T.length };
}
export async function pedidosDe(env, M, tel, correo) {
  const { s } = await conector(env, M, "shopify"), g = await tienda(env, M, s), Q = [/^\d/.test(tel) ? "phone:+" + tel : "", /^[^\s"'()]+@[^\s"'()]+$/.test(correo || "") ? `email:"${correo}"` : ""].filter(Boolean); if (!Q.length) return { l: [] };
  const n = (await g("query($q:String!){ customers(first:1, query:$q){ nodes{ orders(first:5, reverse:true){ nodes{ name createdAt displayFinancialStatus displayFulfillmentStatus totalPriceSet{shopMoney{amount}} lineItems(first:5){nodes{title quantity}} } } } } }", { q: Q.join(" OR ") })).customers.nodes[0];
  return { l: (n?.orders.nodes || []).map((o) => ({ n: o.name, ts: Date.parse(o.createdAt), pago: o.displayFinancialStatus, envio: o.displayFulfillmentStatus, val: +o.totalPriceSet?.shopMoney?.amount || 0, q: o.lineItems.nodes.map((x) => x.quantity + " " + c(x.title, 60)).join(", ") })) };
}
// --- CRM: se agrupan los cambios de unos segundos y sale una sola actualización
const PASA = new Set(["Contacto creado", "Contacto actualizado", "Etapa cambiada", "Etiqueta agregada", "Etiqueta quitada", "Chat asignado"]);
export function tocaCnx(X, linea, ev, tel) {
  if (!tel || !(PASA.has(ev) || ev === "Chat resuelto")) return; if (!CRM.some((k) => X.dato("conx:" + k))) return;
  const v = ev === "Chat resuelto" ? { nota: 1 } : {}, a = X.q("SELECT v FROM cita WHERE linea=? AND tel=? AND k='cnx'", linea, tel)[0]; if (a && js(a.v, {}).nota) v.nota = 1; X.sinCitas(linea, tel, ["cnx"]); X.espera(X.cita(Date.now() + 15000, "cnx", linea, tel, v));
}
export async function pasaCnx(env, M, X, linea, tel, z) {
  const f = X.ficha(linea, tel), P = X.para(linea, tel), ph = /^\d/.test(tel) ? "+" + tel : "", nom = c(P.nombre, 100).split(/\s+/); if (!ph && !P.correo) return;
  for (const k of CRM) {
    const v = js(X.dato("conx:" + k), null); if (!v || (v.desde && f.et < v.desde)) continue; let mal = "";
    try {
      const s = await abre(env, v), hay = X.q("SELECT id FROM cnxid WHERE k=? AND tel=?", k, tel)[0]?.id; let id = hay;
      const res = z.nota && v.nota ? [`Chat resuelto${f.w ? " por " + f.w : ""}.`, js(X.q("SELECT v FROM analisis WHERE linea=? AND tel=?", linea, tel)[0]?.v, {}).resumen || "", "", X.charla(linea, tel, 20)].join("\n").slice(0, 9000) : "";
      if (k === "hubspot") {
        const h = hub(env, s), p = Object.fromEntries(Object.entries({ firstname: nom[0], lastname: nom.slice(1).join(" "), phone: ph, email: P.correo, city: P.ciudad }).filter(([, x]) => x));
        if (!id) { const F = [["email", P.correo], ["phone", ph], ["mobilephone", ph]].filter((x) => x[1]).map(([propertyName, value]) => ({ filters: [{ propertyName, operator: "EQ", value }] })); id = (await h("/contacts/search", { m: "POST", b: { filterGroups: F, properties: ["phone"], limit: 1 } })).results?.[0]?.id; }
        if (id) await h("/contacts/" + id, { m: "PATCH", b: { properties: p } }).catch((e) => { if (e.extra?.st !== 404) throw e; id = ""; }); if (!id) id = (await h("/contacts", { m: "POST", b: { properties: p } })).id;
        if (res) await h("/notes", { m: "POST", b: { properties: { hs_timestamp: new Date().toISOString(), hs_note_body: res.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>") }, associations: [{ to: { id }, types: [{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: 202 }] }] } });
      } else {
        const h = await zoho(env, M, s), p = Object.fromEntries(Object.entries({ First_Name: nom.length > 1 ? nom[0] : "", Last_Name: (nom.length > 1 ? nom.slice(1).join(" ") : nom[0]) || ph || P.correo, Phone: ph, Email: P.correo, [s.mod === "Leads" ? "City" : "Mailing_City"]: P.ciudad, ...(s.mod === "Leads" ? { Lead_Source: "Chat" } : {}) }).filter(([, x]) => x)); if (id) p.id = id;
        const r = (await h(`/${s.mod}/upsert`, { m: "POST", b: { data: [p], duplicate_check_fields: P.correo ? ["Email", "Phone"] : ["Phone"] } })).data?.[0]; if (r?.status !== "success") throw falla("cnx", 502, { detalle: c(r?.message, 160) }); id = r.details.id;
        if (res) await h(`/${s.mod}/${id}/Notes`, { m: "POST", b: { data: [{ Note_Title: "Chat", Note_Content: res }] } });
      }
      if (id !== hay) X.q("INSERT OR REPLACE INTO cnxid VALUES (?,?,?)", k, tel, String(id));
    } catch (e) { mal = e.message + (e.extra?.detalle ? ": " + e.extra.detalle : ""); console.error("cnx", k, mal); if ((e.message === "ocupado" || e.message === "cnx_red") && !(z.i > 2)) await X.cita(Date.now() + 6e4 * 2 ** (z.i || 0), "cnx", linea, tel, { ...z, i: (z.i || 0) + 1 }); }
    const a = js(X.dato("conx:" + k), null); if (a) { if (mal && !a.mal && /permiso/.test(mal)) X.aviso(linea, { hubspot: "HubSpot", zoho: "Zoho" }[k] + " rechazó la conexión: hay que revisarla en Integraciones"); X.ponDato("conx:" + k, JSON.stringify({ ...a, mal, ult: Date.now(), tot: (a.tot || 0) + (mal ? 0 : 1) })); }
  }
}
// --- Nodos de los bots
export async function nodoCobro(env, M, X, linea, tel, n) { const p = X.cosas(linea, "prod").find((x) => x.n === n.tx); if (!p) throw new Error("no encontré el producto"); const r = await cobra(env, M, { tel, desc: p.n, val: p.v, linea }); await X.dice(linea, tel, r.envio, r.texto); }
export async function nodoTurno(env, M, X, linea, tel, n, v) {
  const z = X.zona(linea), { l } = await libres(env, M, z, 60); if (!l.length) return false; const D = {}; for (const t of l) (D[diceT(t, z).replace(/ \S+$/, "")] ??= []).push(t);
  // Hasta 9 opciones repartidas en los primeros días, así hay para elegir.
  const O = [], K = Object.values(D).slice(0, 3); for (const d of K) for (let i = 0; i < 3; i++) { const t = d[Math.floor((i * d.length) / 3)]; if (t && !O.includes(t)) O.push(t); } v.tur = O.sort((a, b) => a - b);
  const rows = O.map((t, i) => ({ id: "t" + i, title: diceT(t, z).slice(0, 24) })); rows.push({ id: "tx", title: "Otro horario" }); const tx = X.llena(linea, tel, n.tx, v) || "Elegí un horario";
  await X.dice(linea, tel, { type: "interactive", interactive: { type: "list", body: { text: tx.slice(0, 1000) }, action: { button: "Ver horarios", sections: [{ title: "Horarios", rows }] } } }, tx + "\n" + rows.map((r) => "• " + r.title).join("\n")); return true;
}
// Devuelve "si", "otro" o "no" (no entendió), y agenda si corresponde.
export async function eligeTurno(env, M, X, linea, tel, v, texto) {
  const z = X.zona(linea), t = llano(texto).trim(), L = v.tur || [], T = L.find((x) => llano(diceT(x, z)).trim() === t) || L[/^\d$/.test(t) ? +t - 1 : -1]; if (/otro horario/.test(t)) return "otro"; if (!T) return "no";
  try { const r = await agendaT(env, M, { t: T, tel, nombre: X.nombre(linea, tel), correo: X.ficha(linea, tel).mail, z }); X.nota(linea, tel, "Turno agendado: " + r.texto); await X.escribe(linea, tel, `Listo, quedó agendado: ${r.texto} h.`, "bot"); await X.cambia(linea, tel, { at: { ...(X.ficha(linea, tel).at || {}), turno: r.texto } }, "", false); return "si"; } catch (e) { if (e.message !== "turno_ocupado") throw e; await X.escribe(linea, tel, "Ese horario se acaba de ocupar. Te paso los que quedan.", "bot"); return "de nuevo"; }
}
