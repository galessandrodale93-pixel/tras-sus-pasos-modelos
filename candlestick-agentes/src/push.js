// Avisos en el celular y la compu con la plataforma cerrada (Web Push). El contenido viaja cifrado: el servicio de avisos del navegador no lo puede leer.
import { js } from "./comun.js";
import { cifra, descifra } from "./espacios.js";
const cod = new TextEncoder(), u64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), de = (s) => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), junta = (...l) => { const o = new Uint8Array(l.reduce((a, b) => a + b.length, 0)); let p = 0; for (const x of l) { o.set(x, p); p += x.length; } return o; };
export function tablasPush(sql) { sql.exec("CREATE TABLE IF NOT EXISTS empuje (ep TEXT PRIMARY KEY, quien TEXT, v TEXT, ts INTEGER)"); }
const CASAS = /^https:\/\/([a-z0-9-]+\.)*(googleapis\.com|push\.apple\.com|mozilla\.com|notify\.windows\.com)\//;
// Una sola llave para toda la plataforma: vive cifrada en la base principal.
export async function llavePush(env, M0) {
  let { v } = await M0({ op: "lee", k: "vapid" }), j = js(v, null);
  if (!j) { const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]); j = { p: u64(await crypto.subtle.exportKey("raw", k.publicKey)), s: await cifra(env, JSON.stringify(await crypto.subtle.exportKey("jwk", k.privateKey)), "vapid") }; await M0({ op: "pone", k: "vapid", v: JSON.stringify(j) }); }
  return j;
}
const hkdf = async (sal, k, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sal, info }, await crypto.subtle.importKey("raw", k, "HKDF", false, ["deriveBits"]), n * 8));
export async function sella(sub, texto) {
  const ua = de(sub.p256dh), au = de(sub.auth), par = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]), as = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey)), pub = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const s = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: pub }, par.privateKey, 256)), ikm = await hkdf(au, s, junta(cod.encode("WebPush: info\0"), ua, as), 32), sal = crypto.getRandomValues(new Uint8Array(16)), cek = await hkdf(sal, ikm, cod.encode("Content-Encoding: aes128gcm\0"), 16), non = await hkdf(sal, ikm, cod.encode("Content-Encoding: nonce\0"), 12);
  const ci = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: non }, await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]), junta(cod.encode(texto), new Uint8Array([2])))); return junta(sal, new Uint8Array([0, 0, 16, 0, as.length]), as, ci);
}
export async function empuja(env, ll, sub, d, urge) {
  const o = new URL(sub.ep).origin, k = await crypto.subtle.importKey("jwk", JSON.parse(await descifra(env, ll.s, "vapid")), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]), t = u64(cod.encode('{"typ":"JWT","alg":"ES256"}')) + "." + u64(cod.encode(JSON.stringify({ aud: o, exp: Math.floor(Date.now() / 1000) + 43200, sub: "https://www.somoscandlestick.com" }))), f = u64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, cod.encode(t)));
  const r = await fetch(sub.ep, { method: "POST", signal: AbortSignal.timeout(8000), headers: { Authorization: `vapid t=${t}.${f}, k=${ll.p}`, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: urge ? "45" : "43200", Urgency: "high" }, body: await sella(sub, JSON.stringify(d)) }); await r.body?.cancel(); return r.status;
}
export function opPush(q, X, b) {
  if (b.op === "push-pone") { if (!CASAS.test(b.s.ep) && !X.env.PRUEBA) return { error: "faltan_datos" }; q("INSERT INTO empuje VALUES (?,?,?,?) ON CONFLICT(ep) DO UPDATE SET quien=excluded.quien, v=excluded.v, ts=excluded.ts", b.s.ep, b.quien, JSON.stringify(b.s), Date.now()); q("DELETE FROM empuje WHERE quien=? AND ep NOT IN (SELECT ep FROM empuje WHERE quien=? ORDER BY ts DESC LIMIT 6)", b.quien, b.quien); return { ok: 1 }; }
  if (b.op === "push-saca") { q("DELETE FROM empuje WHERE ep=? AND quien=?", b.ep, b.quien); return { ok: 1 }; }
  return null;
}
// A quién le corresponde cada aviso: el responsable, o quienes pueden ver el chat si todavía no tiene. Cada uno manda en sus preferencias.
export async function avisaPush(env, X, linea, ev, tel, cuerpo, { para, sin } = {}) {
  const E = X.q("SELECT quien, v, ep FROM empuje"); if (!E.length) return;
  const f = tel ? X.ficha(linea, tel) : {}, G = X.gente(linea).filter((g) => g.activa && g.entro && !g.pausa), P = Object.fromEntries(X.personas(linea).map((p) => [p.id, p])), n = tel ? X.nombre(linea, tel) || "+" + tel : "";
  if (tel && ev !== "llam" && ev !== "mio" && X.q("SELECT 1 FROM corre WHERE linea=? AND tel=?", linea, tel).length) return;
  if (f.w === "Agente de IA" || f.st === "Bloqueado") return;
  const dest = G.filter((g) => (ev === "alerta" || ev === "solicitud" ? g.dir : para ? g.n === para : f.w ? g.n === f.w : g.dir || (P[g.id]?.roles || []).length && X.atienden(linea).some((a) => a.id === g.id) && (!P[g.id].solo || !P[g.id].equipos.length || P[g.id].equipos.includes(f.g)))).map((g) => g.id).filter((i) => i !== sin);
  const clave = ev === "llam" ? "nuevo" : ev === "nuevo" && f.w ? "enmio" : ev, D = { nuevo: [1, 1], chat: [1, 1], mio: [1, 1], equipo: [1, 0], enmio: [1, 1] }, L = E.filter((e) => dest.includes(e.quien) && (js(X.dato("pref:" + e.quien), {}).ev?.[clave] || D[clave] || [1])[0]); if (!L.length) return;
  const v = js(X.dato("push-llave"), null); if (!v) return;
  const d = { t: { llam: "Llamada de " + n, mio: "Te asignaron un chat", chat: n + " escribió por primera vez", alerta: "Seguridad de Candlestick", solicitud: "Llegó una solicitud nueva" }[ev] || n, b: ev === "mio" ? n : ev === "llam" ? "Tocá para atender" : String(cuerpo || "").slice(0, 160), tel, k: ev, e: env.ESP || "" };
  await Promise.all(L.map((e) => empuja(env, v, js(e.v, {}), d, ev === "llam").then((s) => { if (s === 404 || s === 410) X.q("DELETE FROM empuje WHERE ep=?", e.ep); else if (s >= 400) console.error("push", s); }, (x) => console.error("push", x.message))));
}
