// Chat para la web del cliente. Quien visita escribe en la burbuja y entra a la misma bandeja, con el identificador wb… y las mismas reglas, bots y agentes.
// El código de la burbuja es público: por eso solo anda en los dominios cargados, con límites por persona, por conexión y por día.
import { js } from "./comun.js";
import { caja } from "./whatsapp.js";
import { envDe, ESP } from "./espacios.js";
import { firma, puerta } from "./redes.js";
import CHAT from "./chat.txt";
const c = (v, n) => String(v ?? "").trim().slice(0, n), HORA = 36e5;
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } });
export const enDominio = (L, o) => { let h = ""; try { const u = new URL(o); if (u.protocol !== "https:" && u.hostname !== "localhost") return false; h = u.hostname; } catch { return false; } return (L || []).some((d) => h === d || h === "www." + d || "www." + h === d); };
export const dominios = (l) => [...new Set((Array.isArray(l) ? l : []).map((d) => c(d, 200).toLowerCase().replace(/^https?:\/\//, "").replace(/[/:?#].*$/, "")).filter((d) => /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(d)))].slice(0, 20);
export function tablasWeb(sql) { sql.exec("CREATE TABLE IF NOT EXISTS webx (id TEXT PRIMARY KEY, v TEXT)"); sql.exec("CREATE TABLE IF NOT EXISTS ritmo (k TEXT PRIMARY KEY, n INTEGER, hasta INTEGER)"); }
export function opWeb(q, X, b) {
  // Devuelve false cuando ya se pasó del límite en esa ventana de tiempo.
  if (b.op === "ritmo") {
    q("DELETE FROM ritmo WHERE hasta<?", Date.now());
    for (const [k, max, ms] of b.l) { q("INSERT INTO ritmo VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1", k, Date.now() + ms); if (q("SELECT n FROM ritmo WHERE k=?", k)[0].n > max) return { ok: false }; }
    return { ok: true };
  }
  if (b.op === "webx") { q("INSERT OR REPLACE INTO webx VALUES (?,?)", b.id, JSON.stringify(b.v)); return { ok: 1 }; }
  if (b.op === "web-mira") {
    const l = q("SELECT m.id, m.yo, m.texto, m.ts, m.quien, x.v FROM msj m LEFT JOIN webx x ON x.id=m.id WHERE m.linea=? AND m.tel=? AND m.ts>? ORDER BY m.ts, m.rowid LIMIT 100", b.linea, b.tel, b.desde);
    q("UPDATE msj SET estado='read' WHERE linea=? AND tel=? AND yo=1 AND estado!='read'", b.linea, b.tel);
    const N = Object.fromEntries(X.personas(b.linea).map((p) => [p.id, p.n])); return { l: l.map((m) => ({ id: m.id, yo: m.yo, t: m.texto, ts: m.ts, q: m.yo ? { guido: "Guido", adri: "Adri" }[m.quien] || N[m.quien] || "" : "", x: js(m.v, null) })) };
  }
  if (b.op === "web-st") return { st: X.ficha(b.linea, b.tel).st, hay: q("SELECT 1 FROM gente WHERE linea=? AND tel=?", b.linea, b.tel).length };
  return null;
}
// Lo que manda el equipo o un bot: queda guardado y la burbuja lo viene a buscar.
export async function despachaWeb(M, para, envio) {
  const y = envio[envio.type] || {}, id = "web." + crypto.randomUUID(), v = {};
  if (["image", "video", "audio", "document", "sticker"].includes(envio.type)) Object.assign(v, { k: envio.type, t: y.caption || "", nom: y.filename || "", ...(y.link ? { url: y.link } : { file: String(y.id || "").replace(/^@/, "") }) });
  else if (envio.type === "interactive") { const a = y.action || {}; v.t = [y.header?.text, y.body?.text, y.footer?.text].filter(Boolean).join("\n\n"); v.op = (y.type === "button" ? (a.buttons || []).map((b) => b.reply?.title) : (a.sections || []).flatMap((s) => s.rows || []).map((r) => r.title)).filter(Boolean); if (y.type === "cta_url") Object.assign(v, { link: a.parameters?.url, bt: a.parameters?.display_text }); if (!["button", "list", "cta_url"].includes(y.type)) throw Object.assign(new Error("solo_whatsapp"), { wa: 409 }); }
  else if (envio.type === "reaction") return { id, tel: para };
  if (Object.keys(v).length) await M({ op: "webx", id, v });
  return { id, tel: para };
}
export async function web(req, env) {
  const u = new URL(req.url), ruta = u.pathname, o = req.headers.get("Origin") || "";
  if (ruta === "/web/chat.js") return new Response(CHAT.replace("__CASA__", env.CASA), { headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=600", "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Max-Age": "86400" } });
  let b = {}; if (req.method === "POST") { const t = await req.text(); if (t.length > 6000) return J({ error: "muy_largo" }, 413); b = js(t, {}); }
  const k = String(b.k ?? u.searchParams.get("k") ?? ""); if (k !== "0" && !ESP.test(k)) return J({ error: "no_existe" }, 404);
  if (k !== "0") { const { e } = await caja(env)({ op: "esp-ve", id: k }); if (!e?.activo) return J({ error: "no_existe" }, 404); env = await envDe(env, caja, k); }
  const M = caja(env), linea = env.LINEA || env.WA_NUMERO, cfg = js((await M({ op: "lee", k: "bandeja:" + linea })).v, {}), w = cfg.cw || {};
  if (!w.on || !enDominio(w.dom, o)) return J({ error: "apagado" }, 403);
  if (ruta === "/web/config") return J({ t: w.t || "", s: w.s || "", c: w.c || "#0f241d", p: w.p || "", sal: w.sal || "", pide: !!w.pide, n: cfg.cu?.n || "" });
  const sello = (tel) => firma(env, "web|" + k + "|" + tel), tk = String(b.t ?? u.searchParams.get("t") ?? ""), [tel, f] = tk.split("."), mio = /^wb\d{15}$/.test(tel || "") && f === (await sello(tel)) && tel;
  if (ruta === "/web/mira" && req.method === "GET") {
    if (!mio) return J({ error: "sin_acceso" }, 403); if (!(await M({ op: "ritmo", l: [["m:" + mio, 60, 6e4]] })).ok) return J({ error: "despacio" }, 429);
    const { l } = await M({ op: "web-mira", linea, tel: mio, desde: +u.searchParams.get("desde") || 0 });
    for (const m of l) if (m.x?.file) { m.x.url = await puerta(env, m.x.file); delete m.x.file; }
    return J({ l });
  }
  if (ruta !== "/web/envia" || req.method !== "POST") return J({ error: "no_existe" }, 404);
  const texto = c(b.texto, 1500); if (!texto) return J({ error: "vacio" }, 400);
  const ip = (await firma(env, "ip|" + new Date().toISOString().slice(0, 10) + "|" + (req.headers.get("CF-Connecting-IP") || ""))).slice(0, 24);
  const l = [["i:" + ip, 40, 6e4], ...(mio ? [["v:" + mio, 15, 6e4], ["d:" + mio, 300, 24 * HORA]] : [["n:" + ip, 10, HORA], ["n:todas", 500, 24 * HORA]])];
  if (!(await M({ op: "ritmo", l })).ok) return J({ error: "despacio" }, 429);
  const de = mio || "wb" + String(crypto.getRandomValues(new BigUint64Array(1))[0]).padStart(20, "0").slice(-15), antes = await M({ op: "web-st", linea, tel: de });
  if (antes.st === "Bloqueado") return J({ t: tk, ts: Date.now() });
  const nombre = c(b.nombre, 80).replace(/[<>]/g, ""), correo = c(b.correo, 120), ts = Date.now(), id = "web." + crypto.randomUUID();
  if (!antes.hay) {
    await M({ op: "contacto", linea, tel: de, nombre: nombre || "Visita " + de.slice(-4) }); let p = ""; try { const x = new URL(b.pag); p = x.hostname + x.pathname; } catch { /* sin página */ }
    if (/^\S+@\S+\.\S{2,}$/.test(correo)) await M({ op: "ficha", linea, tel: de, cambios: { mail: correo }, quien: "" });
    if (p) await M({ op: "nota", linea, tel: de, k: "e", texto: "Escribe desde " + p.slice(0, 200), quien: "", ts: ts - 1 });
  }
  await M({ op: "guarda", msjs: [{ id, linea, tel: de, nombre: "", texto, ts, estado: "" }], estados: [] });
  return J({ t: mio ? tk : de + "." + (await sello(de)), id, ts });
}
