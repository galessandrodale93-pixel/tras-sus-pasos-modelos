// Segundo paso para entrar: cara, huella o PIN del dispositivo (passkeys). La clave nunca sale del teléfono o la computadora:
// acá solo queda la parte pública, y cada ingreso firma un reto que sirve una sola vez.
import { MIN, HORA, js } from "./comun.js";
const DURA = 12 * HORA;
const bytes = (s) => Uint8Array.from(atob(String(s || "").replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const sha = async (x) => new Uint8Array(await crypto.subtle.digest("SHA-256", typeof x === "string" ? new TextEncoder().encode(x) : x));
export const hx = async (t) => [...(await sha(t))].map((x) => x.toString(16).padStart(2, "0")).join("");
const azar = (n) => b64(crypto.getRandomValues(new Uint8Array(n)));
const igual = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const mal = (e) => Object.assign(new Error(e), { paso: e });

export function tablasPaso(sql) {
  for (const t of ["CREATE TABLE IF NOT EXISTS llave (id TEXT PRIMARY KEY, mid TEXT, spki TEXT, alg INTEGER, n INTEGER, nombre TEXT, ts INTEGER, usada INTEGER)", "CREATE TABLE IF NOT EXISTS respaldo (h TEXT PRIMARY KEY, mid TEXT)", "CREATE TABLE IF NOT EXISTS paso (h TEXT PRIMARY KEY, mid TEXT, vence INTEGER)", "CREATE TABLE IF NOT EXISTS intento (mid TEXT, ts INTEGER)"]) sql.exec(t);
}
// La firma viene en formato DER y el navegador del servidor la quiere en crudo.
function cruda(der) {
  let p = der[1] & 0x80 ? 2 + (der[1] & 0x7f) : 2; const o = new Uint8Array(64);
  for (const f of [0, 32]) { if (der[p++] !== 2) throw mal("paso_mal"); const l = der[p++]; let v = der.subarray(p, p + l); p += l; while (v.length > 32 && v[0] === 0) v = v.subarray(1); if (v.length > 32) throw mal("paso_mal"); o.set(v, f + 32 - v.length); }
  return o;
}
export async function paso(sql, b) {
  const q = (s, ...a) => [...sql.exec(s, ...a)], uno = (s, ...a) => q(s, ...a)[0], mid = b.mid, ahora = Date.now();
  const hay = () => uno("SELECT COUNT(*) AS n FROM llave WHERE mid=?", mid).n, ok = () => !!b.h && !!uno("SELECT 1 FROM paso WHERE h=? AND mid=? AND vence>?", b.h, mid, ahora);
  const abre = async () => { const t = azar(32); q("DELETE FROM paso WHERE vence<?", ahora); q("INSERT INTO paso VALUES (?,?,?)", await hx(t), mid, ahora + DURA); return t; };
  const frena = () => { q("DELETE FROM intento WHERE ts<?", ahora - 15 * MIN); if (uno("SELECT COUNT(*) AS n FROM intento WHERE mid=?", mid).n >= 8) throw mal("ocupado"); q("INSERT INTO intento VALUES (?,?)", mid, ahora); };
  const codigos = async () => { q("DELETE FROM respaldo WHERE mid=?", mid); const l = []; for (let i = 0; i < 8; i++) { const c = [...crypto.getRandomValues(new Uint8Array(10))].map((x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join(""); l.push(c.slice(0, 5) + "-" + c.slice(5)); q("INSERT INTO respaldo VALUES (?,?)", await hx(mid + c), mid); } return l; };
  // Revisa lo que firmó el dispositivo: que sea de este sitio, para este reto y que haya reconocido a la persona.
  const revisa = async (tipo) => {
    const cd = bytes(b.cd), ad = bytes(b.ad), j = js(new TextDecoder().decode(cd), {}), k = "reto:" + mid, r = js(uno("SELECT v FROM dato WHERE k=?", k)?.v, {}); q("DELETE FROM dato WHERE k=?", k);
    if (j.type !== tipo || !r.c || j.challenge !== r.c || ahora - r.ts > 5 * MIN || j.origin !== b.origen || j.crossOrigin === true) throw mal("paso_mal");
    if (ad.length < 37 || !igual(ad.subarray(0, 32), await sha(b.rp)) || (ad[32] & 5) !== 5) throw mal("paso_mal");
    return { cd, ad, n: new DataView(ad.buffer, ad.byteOffset + 33, 4).getUint32(0) };
  };
  if (b.que === "ve" && !mid) return { falta: uno("SELECT COUNT(*) AS n FROM llave").n > 0 };  // no se pudo saber quién es: ante la duda, no pasa
  if (b.que === "ve") return { falta: hay() > 0 && !ok() };
  if (b.que === "estado") return { activo: hay() > 0, ok: ok(), codigos: uno("SELECT COUNT(*) AS n FROM respaldo WHERE mid=?", mid).n, llaves: q("SELECT id, nombre, ts, usada FROM llave WHERE mid=? ORDER BY ts", mid) };
  if (b.que === "reto") { const c = azar(32); q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", "reto:" + mid, JSON.stringify({ c, ts: ahora })); return { reto: c, rp: b.rp, usuario: b64(await sha("cs:" + mid)), ids: q("SELECT id FROM llave WHERE mid=?", mid).map((x) => x.id) }; }
  if (b.que === "alta") {
    const n0 = hay(); if (n0 && !ok()) throw mal("falta_paso"); if (n0 >= 10) throw mal("muchos");
    const { n, ad } = await revisa("webauthn.create"), l = (ad[53] << 8) | ad[54]; if (!(ad[32] & 64) || b64(ad.subarray(55, 55 + l)) !== b.id) throw mal("paso_mal");
    if (![-7, -257].includes(b.alg)) throw mal("paso_mal"); await clave(b.spki, b.alg);
    if (uno("SELECT 1 FROM llave WHERE id=?", b.id)) throw mal("ya_esta");
    q("INSERT INTO llave VALUES (?,?,?,?,?,?,?,?)", b.id, mid, b.spki, b.alg, n, b.nombre || "Este dispositivo", ahora, ahora); return { paso: await abre(), ...(n0 ? {} : { codigos: await codigos() }) };
  }
  if (b.que === "entra") {
    frena(); const k = uno("SELECT * FROM llave WHERE id=? AND mid=?", b.id, mid); if (!k) throw mal("paso_mal");
    const { cd, ad, n } = await revisa("webauthn.get"), hc = await sha(cd), f = new Uint8Array(ad.length + 32); f.set(ad); f.set(hc, ad.length);
    const bien = await crypto.subtle.verify(k.alg === -7 ? { name: "ECDSA", hash: "SHA-256" } : "RSASSA-PKCS1-v1_5", await clave(k.spki, k.alg), k.alg === -7 ? cruda(bytes(b.sig)) : bytes(b.sig), f);
    if (!bien || (n && n <= k.n)) throw mal("paso_mal");
    q("UPDATE llave SET n=?, usada=? WHERE id=?", n, ahora, k.id); q("DELETE FROM intento WHERE mid=?", mid); return { paso: await abre() };
  }
  if (b.que === "codigo") { frena(); const h = await hx(mid + String(b.codigo || "").toLowerCase().replace(/[^a-z0-9]/g, "")); if (!q("DELETE FROM respaldo WHERE h=? AND mid=? RETURNING h", h, mid).length) throw mal("codigo_malo"); q("DELETE FROM intento WHERE mid=?", mid); return { paso: await abre(), quedan: uno("SELECT COUNT(*) AS n FROM respaldo WHERE mid=?", mid).n }; }
  if (b.que === "borra" || b.que === "codigos" || b.que === "sale") {
    if (!ok()) throw mal("falta_paso");
    if (b.que === "codigos") return { codigos: await codigos() };
    if (b.que === "sale") { q("DELETE FROM paso WHERE mid=?", mid); return { ok: 1 }; }
    q("DELETE FROM llave WHERE id=? AND mid=?", b.id, mid); if (!hay()) for (const t of ["respaldo", "paso"]) q(`DELETE FROM ${t} WHERE mid=?`, mid); return { ok: 1 };
  }
  if (b.que === "limpia") { for (const t of ["llave", "respaldo", "paso"]) q(`DELETE FROM ${t} WHERE mid=?`, mid); return { ok: 1 }; }
  throw mal("no_existe");
}
const clave = async (spki, alg) => { try { return await crypto.subtle.importKey("spki", bytes(spki), alg === -7 ? { name: "ECDSA", namedCurve: "P-256" } : { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]); } catch { throw mal("paso_mal"); } };
