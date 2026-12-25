// Copia de seguridad: cada base arma su propia copia y la cierra con la llave pública ANTES de que salga.
// Lo que viaja y se guarda está cifrado: sin la llave privada, que tiene solo Gui, nadie lo puede leer. Tampoco este código.
// Este archivo es igual en los tres servidores (Candlestick, Comunidad y el mundo del juego).
export const PUBLICA = "MIICIjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEAk4yAK9bWAUzIye52QBuashhrUXfFXfhzKgxHIAXizcMIrHlOpcvExFs17XnOFx6ytUzikAUgbYy6CguI6GIm1/2hM63wqzBhr4+HXylByZM/8izjuZBuHXrX/CLgI48w8RsMBU/VqWNnQA7YlN6osY4cWGpBVDR2iFcJBOiRfX+RaRzj24bqTT90i8nvdOkrZEGQpRBvWDjX5Ry3d9iqVmBahj9JZ3CVUxcUkruPtNelSvnovzokW7c6detYzx6ZpMcMHPI1eC+g+xZT0gEAxHYzk79asB/oHMTMJE4W4pMFM0LtJr2+eW4cDbZuSeAyXz5THHcJZJNKnAdOFgiotcgjxMiy59v4kRHtK1WEmEoQ4C7M12IFJVlP8JyrfGNLBo+12IgFBv2cEJL0L7mGX+xAEeMRi3OqoB+wCk8wNHwrzYVcUnu5VD4kQXuk0TVFQcOIWywKvg2+a8YsFL6NboB+OnhBAls9hAyXBCgjhSXHRDqLG7Jd43Dr4LJHU/g26BDIyLw9tQZgrpnsiQZrSVIC1nzMAoDxT9c6FlwnCVRIoHij6yfAqIZ5pmxtNe82rZoN43h8oqV0z0DhhhLTEScafkQcp+owbrwVH6oUKXShiMUeEE9xc2BHDeA8aY+Br5wnNPEqFF8J/ruf9VJzaa9yP7oLiVRwFTfr2FC6k4cCAwEAAQ==";
const DE = "https://copia.interna/", te = new TextEncoder(), de64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const b64 = (u) => { u = new Uint8Array(u); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const TOPE = 9e7;

/** Todo lo que guarda un objeto, en renglones. Se lee de una sola vez, sin pausas: la copia es de un único instante. */
export function vuelca(sql, L, quien) {
  const x = (s, ...a) => [...sql.exec(s, ...a)], M = x("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE '\\_cf%' ESCAPE '\\' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'");
  // Los buscadores (tablas virtuales) se rehacen a partir de los datos: no se copian.
  const V = M.filter((m) => /^CREATE VIRTUAL/i.test(m.sql)).map((m) => m.name), B = M.filter((m) => !V.some((v) => m.tbl_name === v || m.tbl_name.startsWith(v + "_")));
  const cuenta = {}, pon = (d) => L.push(JSON.stringify(d)); let filas = 0;
  pon(["objeto", quien, Date.now(), V]);
  for (const m of B) if (m.type === "table") pon(["tabla", m.name, m.sql]);
  for (const m of B) if (m.type === "table") { const C = x(`PRAGMA table_info("${m.name}")`).map((c) => c.name); pon(["columnas", m.name, C]); let n = 0;
    for (const f of sql.exec(`SELECT * FROM "${m.name}"`)) { pon(["f", C.map((c) => (f[c] instanceof ArrayBuffer || ArrayBuffer.isView(f[c]) ? { b: b64(f[c]) } : f[c]))]); n++; } cuenta[m.name] = n; filas += n; }
  for (const m of B) if (m.type !== "table") pon(["indice", m.sql]);
  return { cuenta, filas };
}
async function gzip(L) { const s = new Blob(L.map((l) => l + "\n")).stream().pipeThrough(new CompressionStream("gzip")); return new Uint8Array(await new Response(s).arrayBuffer()); }
/** Cierra el contenido: gzip, una llave AES nueva por copia y esa llave guardada con la pública. Afuera queda solo el nombre de la pieza y las cantidades. */
export async function sella(L, info, publica = PUBLICA) {
  const z = await gzip(L), k = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]), iv = crypto.getRandomValues(new Uint8Array(12));
  const p = await crypto.subtle.importKey("spki", de64(publica), { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]), kk = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, p, await crypto.subtle.exportKey("raw", k));
  const cab = te.encode(JSON.stringify({ v: 1, ...info, t: Date.now(), k: b64(kk), iv: b64(iv) })), c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: cab }, k, z));
  const o = new Uint8Array(8 + cab.length + c.length); o.set(te.encode("HCP1")); new DataView(o.buffer).setUint32(4, cab.length); o.set(cab, 8); o.set(c, 8 + cab.length); return o;
}
/** Suma a un objeto la puerta de la copia. Desde internet no se puede llegar: esa dirección no existe afuera. */
export const conCopia = (B, clase) => class extends B {
  constructor(st, env) { super(st, env); this.st9 = st; }
  async fetch(req) {
    if (req.url !== DE || req.method !== "PUT") return super.fetch(req);
    const st = this.st9, quien = clase + "|" + (await req.text()).slice(0, 80); if (st.storage.sql.databaseSize > TOPE) return new Response("grande", { status: 507 });
    const kv = await st.storage.list(), L = [], r = vuelca(st.storage.sql, L, quien); for (const [k, v] of kv) L.push(JSON.stringify(["kv", k, v]));
    return new Response(await sella(L, { p: quien, filas: r.filas + kv.size, cuenta: { ...r.cuenta, ...(kv.size ? { "(claves)": kv.size } : {}) } }));
  }
};
export const pide = (ns, nombre) => ns.get(ns.idFromName(nombre)).fetch(DE, { method: "PUT", body: nombre });
