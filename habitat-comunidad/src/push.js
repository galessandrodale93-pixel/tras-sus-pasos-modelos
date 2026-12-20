// Web Push: cifrado aes128gcm (RFC 8291) y firma VAPID (RFC 8292) con WebCrypto.
const te = new TextEncoder();
export const b64u = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const deB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const junta = (...L) => { const o = new Uint8Array(L.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of L) { o.set(x, i); i += x.length; } return o; };
async function hkdf(sal, ikm, info, n) { const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]); return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sal, info }, k, n * 8)); }

export async function claves() {
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return { pub: b64u(await crypto.subtle.exportKey("raw", k.publicKey)), priv: await crypto.subtle.exportKey("jwk", k.privateKey) };
}
export async function cifrar(sub, texto) {
  const ua = deB64u(sub.keys.p256dh), auth = deB64u(sub.keys.auth), sal = crypto.getRandomValues(new Uint8Array(16));
  const par = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]), pub = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey));
  const uaK = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const sec = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaK }, par.privateKey, 256));
  const ikm = await hkdf(auth, sec, junta(te.encode("WebPush: info\0"), ua, pub), 32);
  const cek = await hkdf(sal, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16), non = await hkdf(sal, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: non }, k, junta(te.encode(texto), new Uint8Array([2]))));
  return junta(sal, new Uint8Array([0, 0, 16, 0, pub.length]), pub, c);
}
export async function mandar(sub, dato, v, { ttl = 86400, urgente = false } = {}) {
  const aud = new URL(sub.endpoint).origin, cab = b64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" }))), cue = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: "mailto:info@habitat-cfm.org" })));
  const k = await crypto.subtle.importKey("jwk", v.priv, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const f = b64u(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, te.encode(cab + "." + cue)));
  const r = await fetch(sub.endpoint, { method: "POST", headers: { Authorization: `vapid t=${cab}.${cue}.${f}, k=${v.pub}`, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: String(ttl), Urgency: urgente ? "high" : "normal" }, body: await cifrar(sub, JSON.stringify(dato)) });
  return r.status;
}
// solo los servicios de avisos de los navegadores: nadie puede usar esto para llamar a otra dirección
export const esPush = (u) => { try { const x = new URL(u); return x.protocol === "https:" && /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/.test(x.hostname); } catch { return false; } };
