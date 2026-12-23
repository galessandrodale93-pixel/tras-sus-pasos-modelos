// Fotos, audios, videos y documentos. Meta los borra a los días: acá queda una copia, uno por objeto, en partes.
const PARTE = 1.8e6;
export const TOPE_ARCHIVO = 25e6;
export class Archivo {
  constructor(st) { this.st = st; this.sql = st.storage.sql; }
  async alarm() { await this.st.storage.deleteAll(); }
  async fetch(req) {
    if (req.method === "PUT") {
      const b = new Uint8Array(await req.arrayBuffer());
      this.st.storage.transactionSync(() => {
        this.sql.exec("CREATE TABLE IF NOT EXISTS parte (i INTEGER PRIMARY KEY, b BLOB)"); this.sql.exec("CREATE TABLE IF NOT EXISTS info (mime TEXT, nombre TEXT, n INTEGER)");
        this.sql.exec("DELETE FROM parte"); this.sql.exec("DELETE FROM info");
        for (let i = 0; i * PARTE < b.length; i++) this.sql.exec("INSERT INTO parte VALUES (?,?)", i, b.slice(i * PARTE, (i + 1) * PARTE));
        this.sql.exec("INSERT INTO info VALUES (?,?,?)", req.headers.get("x-mime") || "", decodeURIComponent(req.headers.get("x-nombre") || ""), b.length);
      });
      if (+req.headers.get("x-horas")) await this.st.storage.setAlarm(Date.now() + req.headers.get("x-horas") * 36e5);
      return new Response("ok");
    }
    if (req.method === "DELETE") { await this.st.storage.deleteAll(); return new Response("ok"); }
    let d; try { d = [...this.sql.exec("SELECT * FROM info")][0]; } catch { /* todavía vacío */ }
    if (!d) return new Response("no", { status: 404 });
    const o = new Uint8Array(d.n); let p = 0; for (const x of this.sql.exec("SELECT b FROM parte ORDER BY i")) { o.set(new Uint8Array(x.b), p); p += x.b.byteLength; }
    return new Response(o, { headers: { "x-mime": d.mime, "x-nombre": encodeURIComponent(d.nombre) } });
  }
}
const casa = (env, id) => env.ARCHIVO.get(env.ARCHIVO.idFromName((env.ESP ? env.ESP + "|" : "") + id));
// horas: si se pasa, la copia se borra sola.
export const guardaArchivo = (env, id, bytes, mime, nombre = "", horas = 0) => casa(env, id).fetch("https://a/", { method: "PUT", body: bytes, headers: { "x-mime": mime, "x-nombre": encodeURIComponent(nombre), ...(horas ? { "x-horas": String(horas) } : {}) } });
export const borraArchivo = (env, id) => casa(env, id).fetch("https://a/", { method: "DELETE" });
export async function leeArchivo(env, id) { const r = await casa(env, id).fetch("https://a/"); if (!r.ok) { await r.arrayBuffer(); return null; } return { bytes: new Uint8Array(await r.arrayBuffer()), mime: r.headers.get("x-mime") || "application/octet-stream", nombre: decodeURIComponent(r.headers.get("x-nombre") || "") }; }

// Qué acepta WhatsApp y hasta qué peso.
const VA = [["image", /^image\/(jpeg|png)$/, 5e6], ["sticker", /^image\/webp$/, 5e5], ["video", /^video\/(mp4|3gpp)$/, 16e6], ["audio", /^audio\/(aac|mp4|mpeg|amr|ogg)$/, 16e6]];
export function tipoDe(mime, peso) {
  const m = String(mime || "").split(";")[0].trim().toLowerCase(), x = VA.find((v) => v[1].test(m));
  if (x) return { k: x[0], mime: m, pesado: peso > x[2] };
  return { k: "document", mime: m || "application/octet-stream", pesado: peso > TOPE_ARCHIVO, raro: /^(image|video|audio)\//.test(m) };
}
const b64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
// Pasa un audio a texto. Si no se puede, el audio igual queda para escucharlo.
export async function transcribe(env, bytes) {
  if (!env.AI || bytes.length > 6e6) return "";
  try { const r = await Promise.race([env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio: b64(bytes) }), new Promise((_, n) => setTimeout(() => n(new Error("tardó")), 12000))]); return String(r?.text || "").trim().slice(0, 4000); }
  catch (e) { console.error("audio", String(e.message).slice(0, 160)); return ""; }
}
