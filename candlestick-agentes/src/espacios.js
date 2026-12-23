// Espacios: cada cliente tiene el suyo, con su propia base (un objeto aparte), sus archivos, su tope de IA y sus conexiones con Meta.
// La base principal, la de Candlestick, guarda solo el índice: qué espacios hay, de quién es cada número o página y a cuál entra cada persona.
import { js } from "./comun.js";
const falla = (m, c = 400, extra) => Object.assign(new Error(m), { wa: c, extra });
const cod = new TextEncoder(), b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))), de64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const ESP = /^e[0-9a-f]{12}$/;
// Las llaves de Meta de cada cliente se guardan cifradas: sin el secreto de Cloudflare no se pueden leer.
const caja9 = async (env) => crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: cod.encode("candlestick-espacios"), info: cod.encode("llaves") }, await crypto.subtle.importKey("raw", cod.encode(env.META_APP_SECRET), "HKDF", false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
export async function cifra(env, t, esp) { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + "." + b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: cod.encode(esp) }, await caja9(env), cod.encode(t))); }
export async function descifra(env, t, esp) { try { const [a, b] = String(t).split("."); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: de64(a), additionalData: cod.encode(esp) }, await caja9(env), de64(b))); } catch { return ""; } }

export function tablasEspacio(sql) {
  sql.exec("CREATE TABLE IF NOT EXISTS espacio (id TEXT PRIMARY KEY, n TEXT, activo INTEGER DEFAULT 1, ts INTEGER)");
  sql.exec("CREATE TABLE IF NOT EXISTS esde (k TEXT PRIMARY KEY, esp TEXT)");  // wa:número, ig:id, fb:id, k:huella de clave, mid:persona
}
export function opEspacio(q, b) {
  if (b.op === "esp-lista") return { espacios: q("SELECT id, n, activo, ts FROM espacio ORDER BY n COLLATE NOCASE") };
  if (b.op === "esp-crea") { if (q("SELECT 1 FROM espacio WHERE n=? COLLATE NOCASE", b.n).length) return { error: "nombre_repetido" }; q("INSERT INTO espacio VALUES (?,?,1,?)", b.id, b.n, Date.now()); return { ok: 1 }; }
  if (b.op === "esp-cambia") { if (b.n) q("UPDATE espacio SET n=? WHERE id=?", b.n, b.id); if (typeof b.activo === "boolean") q("UPDATE espacio SET activo=? WHERE id=?", b.activo ? 1 : 0, b.id); return { ok: 1 }; }
  if (b.op === "esp-de") { const e = q("SELECT e.id, e.n, e.activo FROM esde d JOIN espacio e ON e.id=d.esp WHERE d.k=?", b.k)[0]; return { e: e || null }; }
  if (b.op === "esp-ve") return { e: q("SELECT id, n, activo FROM espacio WHERE id=?", b.id)[0] || null };
  // Un número o una página están en un solo espacio a la vez.
  if (b.op === "esp-pon") { const a = q("SELECT esp FROM esde WHERE k=?", b.k)[0]; if (a && a.esp !== b.esp && !b.fuerza) return { error: "ya_conectada" }; q("INSERT OR REPLACE INTO esde VALUES (?,?)", b.k, b.esp); return { ok: 1 }; }
  if (b.op === "esp-saca") { q("DELETE FROM esde WHERE k=? AND esp=?", b.k, b.esp); return { ok: 1 }; }
  return null;
}
// El mismo servidor, mirando el espacio de un cliente.
export function base(env, esp) { const e = { ...env, ESP: esp, LINEA: esp, WA_NUMERO: "", WA_CUENTA: "", META_TOKEN: "", RED_TOKEN: "", TOPE_USD: env.TOPE_ESPACIO_USD || "10", TOPE_SOLA_DIA: env.TOPE_ESPACIO_DIA || "1" }; return e; }
export async function conLlaves(env, esp, con) {
  const e = base(env, esp), c = con || {};
  if (c.wa) Object.assign(e, { WA_NUMERO: c.wa.numero, WA_CUENTA: c.wa.cuenta, META_TOKEN: await descifra(env, c.wa.tk, esp) });
  if (c.red) e.RED_TOKEN = await descifra(env, c.red.tk, esp);
  return e;
}
export async function envDe(env, caja, esp) { return conLlaves(env, esp, js((await caja(base(env, esp))({ op: "lee", k: "conexion" })).v, {})); }

/* Conectar las cuentas del cliente: vuelve de la ventana de Meta con un código que dura segundos y sirve una vez */
export async function conexion(env, M, P0, meta, metodo, b, ayuda) {
  const con = js((await M({ op: "lee", k: "conexion" })).v, {});
  if (metodo === "GET") return { app: env.WA_APP, wa: con.wa ? { n: con.wa.n, nombre: con.wa.nombre } : null, red: !!con.red, cfg: { wa: env.CFG_WA || "", red: env.CFG_RED || "" }, propio: !env.ESP };
  if (!env.ESP) throw falla("solo_cliente", 409);
  const guarda = () => M({ op: "conexion", v: JSON.stringify(con) });
  if (b.a === "corta") {
    if (b.que === "wa" && con.wa) { await meta(env, `/${con.wa.cuenta}/subscribed_apps`, { metodo: "DELETE" }).catch(() => {}); await P0({ op: "esp-saca", k: "wa:" + con.wa.numero, esp: env.ESP }); delete con.wa; }
    if (b.que === "red") { for (const red of ["ig", "fb"]) await ayuda.cortaRed(red).catch(() => {}); delete con.red; }
    await guarda(); return { ok: 1 };
  }
  if (!["wa", "red"].includes(b.a) || !/^[\w.#-]{20,1500}$/.test(b.code || "")) throw falla("faltan_datos");
  const j = await meta(env, "/oauth/access_token", { metodo: "POST", form: { client_id: env.WA_APP, client_secret: env.META_APP_SECRET, code: b.code } }), tk = j.access_token; if (!tk) throw falla("meta", 502);
  const e = { ...env, META_TOKEN: tk };
  if (b.a === "red") { con.red = { tk: await cifra(env, tk, env.ESP), ts: Date.now() }; await guarda(); return { ok: 1 }; }
  const cuenta = String(b.cuenta || ""), numero = String(b.numero || ""); if (!/^\d{5,25}$/.test(cuenta)) throw falla("faltan_datos");
  // El número se toma de la cuenta que autorizó la persona, no de lo que diga el navegador.
  const L = (await meta(e, `/${cuenta}/phone_numbers?fields=id,display_phone_number,verified_name`)).data || [], n = L.find((x) => x.id === numero) || (numero ? null : L[0]); if (!n) throw falla("sin_numero", 409);
  const p = await P0({ op: "esp-pon", k: "wa:" + n.id, esp: env.ESP }); if (p.error) throw falla(p.error, 409);
  if (con.wa && con.wa.numero !== n.id) await P0({ op: "esp-saca", k: "wa:" + con.wa.numero, esp: env.ESP });
  await meta(e, `/${cuenta}/subscribed_apps`, { metodo: "POST" });
  con.wa = { numero: n.id, cuenta, n: n.display_phone_number || "", nombre: n.verified_name || "", tk: await cifra(env, tk, env.ESP), ts: Date.now() }; await guarda();
  await ayuda.registra({ ...e, WA_NUMERO: n.id, WA_CUENTA: cuenta }).catch((x) => console.error("registro", x.message));
  return { ok: 1, n: con.wa.n };
}
