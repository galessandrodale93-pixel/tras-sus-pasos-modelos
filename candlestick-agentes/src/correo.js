// Correo dentro de la bandeja: lee por IMAP y responde por SMTP con la cuenta que conectó cada cliente. Solo mira la bandeja de entrada y no borra ni marca nada.
import { connect } from "cloudflare:sockets";
import PostalMime from "./vendor/postal-mime.js";
import { js } from "./comun.js";
import { cifra, descifra } from "./espacios.js";
import { guardaArchivo, leeArchivo, tipoDe } from "./archivo.js";
const falla = (m, c = 400, extra) => Object.assign(new Error(m), { wa: c, extra }), cod = new TextEncoder(), lat = new TextDecoder("latin1"), b64 = (t) => { const u = typeof t === "string" ? cod.encode(t) : t; let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const c = (v, n) => String(v ?? "").trim().slice(0, n), ren = (t) => t.replace(/.{76}/g, "$&\r\n"), limpia = (t) => String(t || "").replace(/[\r\n]+/g, " ").trim();
export const CASAS = { "gmail.com": ["imap.gmail.com", "smtp.gmail.com"], "googlemail.com": ["imap.gmail.com", "smtp.gmail.com"], "outlook.com": ["outlook.office365.com", "smtp-mail.outlook.com", 587], "hotmail.com": ["outlook.office365.com", "smtp-mail.outlook.com", 587], "yahoo.com": ["imap.mail.yahoo.com", "smtp.mail.yahoo.com"], "icloud.com": ["imap.mail.me.com", "smtp.mail.me.com", 587] };
export function tablasCorreo(sql) { sql.exec("CREATE TABLE IF NOT EXISTS buzon (tel TEXT PRIMARY KEY, dir TEXT UNIQUE, asunto TEXT, mid TEXT, refs TEXT)"); }

class Hilo {
  constructor(s) { this.s = s; this.abre(); this.b = new Uint8Array(0); }
  abre() { this.r = this.s.readable.getReader(); this.w = this.s.writable.getWriter(); }
  async mas() { const { value, done } = await Promise.race([this.r.read(), new Promise((_, n) => setTimeout(() => n(falla("correo_lento", 502)), 15000))]); if (done) throw falla("correo_cortado", 502); const n = new Uint8Array(this.b.length + value.length); n.set(this.b); n.set(value, this.b.length); this.b = n; }
  async linea() { for (let i = 0; ;) { const j = this.b.indexOf(10, i); if (j >= 0) { const l = lat.decode(this.b.subarray(0, j)).replace(/\r$/, ""); this.b = this.b.slice(j + 1); return l; } i = this.b.length; if (i > 2e6) throw falla("correo", 502); await this.mas(); } }
  async bytes(n) { while (this.b.length < n) await this.mas(); const o = this.b.slice(0, n); this.b = this.b.slice(n); return o; }
  di(t) { return this.w.write(typeof t === "string" ? cod.encode(t) : t); }
  async cierra() { try { await this.w.close(); } catch { /* ya cerrado */ } try { await this.s.close(); } catch { /* ya cerrado */ } }
}
const abre = (env, host, port, st = false) => new Hilo(connect({ hostname: host, port }, { secureTransport: env.PRUEBA ? "off" : st ? "starttls" : "on", allowHalfOpen: false }));
const comi = (t) => '"' + String(t).replace(/["\\]/g, "\\$&") + '"';
const publico = (h) => /^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(h) && !/\.(local|internal|localhost)$/i.test(h);

async function imap(env, k, f) {
  const h = abre(env, k.imap, k.pimap || 993); let n = 0;
  const pide = async (q) => { const t = "a" + ++n; await h.di(`${t} ${q}\r\n`); const o = []; for (;;) { let l = await h.linea(), lit = []; for (let m; (m = /\{(\d+)\}$/.exec(l));) { const z = +m[1]; if (z > 26e6) throw falla("archivo_pesado", 413); lit.push(await h.bytes(z)); l += await h.linea(); } if (l.startsWith(t + " ")) { if (!/^\S+ OK/i.test(l)) throw falla(/LOGIN/.test(q) ? "correo_clave" : "correo", 502, { detalle: l.slice(0, 160) }); return o; } o.push({ l, lit }); } };
  try { await h.linea(); await pide(`LOGIN ${comi(k.usuario)} ${comi(k.clave)}`); const S = await pide("SELECT INBOX"), v = (r) => +(S.map((x) => r.exec(x.l)?.[1]).find(Boolean) || 0); const z = await f(pide, v(/UIDNEXT (\d+)/i), v(/UIDVALIDITY (\d+)/i)); await pide("LOGOUT").catch(() => {}); return z; } finally { await h.cierra(); }
}
async function smtp(env, k, sobre) {
  const p = k.psmtp || 465; let h = abre(env, k.smtp, p, p === 587), l;
  const lee = async (bien) => { let t; do { l = await h.linea(); t = l; } while (/^\d{3}-/.test(t)); if (!bien.includes(+t.slice(0, 3))) throw falla(/^53/.test(t) ? "correo_clave" : "correo_rechazado", 502, { detalle: t.slice(0, 200) }); }, di = async (t, b) => { await h.di(t + "\r\n"); await lee(b); };
  try {
    await lee([220]); await di("EHLO candlestick", [250]);
    if (p === 587 && !env.PRUEBA) { await di("STARTTLS", [220]); h.r.releaseLock(); h.w.releaseLock(); h = new Hilo(h.s.startTls()); await di("EHLO candlestick", [250]); }
    await di("AUTH PLAIN " + b64("\0" + k.usuario + "\0" + k.clave), [235]); if (!sobre) { await di("QUIT", [221]).catch(() => {}); return; }
    await di(`MAIL FROM:<${k.dir}>`, [250]); await di(`RCPT TO:<${sobre.para}>`, [250, 251]); await di("DATA", [354]); await h.di(sobre.cuerpo.replace(/\r?\n/g, "\r\n").replace(/^\./gm, "..")); await di("\r\n.", [250]); await di("QUIT", [221]).catch(() => {});
  } finally { await h.cierra(); }
}
const Q = (t) => (/^[\x20-\x7e]*$/.test(t) ? t : "=?UTF-8?B?" + b64(t) + "?=");
const azar = () => crypto.randomUUID();

const saca = async (env, v) => ({ ...v, clave: await descifra(env, v.tk, env.ESP || "main") });
export const cuenta = (M) => M({ op: "lee", k: "correo" }).then((r) => js(r.v, null));
// Se prueba leer y mandar antes de guardar: si algo está mal, se sabe en el momento.
export async function conectaCorreo(env, M, b) {
  if (b.a === "corta") { await M({ op: "correo-pone", v: "" }); return { ok: 1 }; }
  if (b.a === "cambia") { const v = await cuenta(M); if (!v) throw falla("no_existe", 404); await M({ op: "correo-pone", v: JSON.stringify({ ...v, auto: !!b.auto, firma: c(b.firma, 600) }) }); return { ok: 1 }; }
  const dir = c(b.dir, 120).toLowerCase(), z = CASAS[dir.split("@")[1]] || [], k = { dir, usuario: c(b.usuario, 120) || dir, clave: String(b.clave || "").replace(/^\s+|\s+$/g, "").slice(0, 200), imap: c(b.imap, 120) || z[0] || "", smtp: c(b.smtp, 120) || z[1] || "", pimap: +b.pimap || 993, psmtp: [465, 587].includes(+b.psmtp) ? +b.psmtp : z[2] || 465 };
  if (env.PRUEBA) Object.assign(k, { pimap: +b.pimap, psmtp: +b.psmtp });
  if (!/^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/.test(dir) || !k.clave || /[\r\n]/.test(k.clave + k.usuario) || (!env.PRUEBA && (!publico(k.imap) || !publico(k.smtp)))) throw falla("faltan_datos");
  if (/gmail/.test(k.imap)) k.clave = k.clave.replace(/\s/g, "");
  let uid, val; try { [uid, val] = await imap(env, k, async (_, n, v) => [n, v]); await smtp(env, k); } catch (e) { throw e.wa ? e : falla("correo_servidor", 502, { detalle: String(e.message).slice(0, 160) }); }
  const { clave, ...v } = k; await M({ op: "correo-pone", v: JSON.stringify({ ...v, tk: await cifra(env, clave, env.ESP || "main"), uid: uid || 1, val, n: c(b.nombre, 80), auto: false, firma: "", ts: Date.now() }) }); return { ok: 1, dir };
}
// Lo que la persona escribió, sin el correo anterior citado abajo.
export const sinCita = (t) => { const L = String(t || "").replace(/\r/g, "").split("\n"), i = L.findIndex((l, j) => /^\s*(El .{6,120}(escribió|wrote):?|On .{6,160}wrote:|-{2,}\s*(Mensaje original|Original Message|Forwarded message|Mensaje reenviado).*|_{20,})\s*$/i.test(l) || (/^\s*(El|On) .{4,120}$/i.test(l) && /(escribió|wrote):\s*$/i.test(L[j + 1] || "")) || (/^\s*(De|From):\s.+/i.test(l) && /^\s*(Enviado|Sent|Fecha|Date):/i.test(L[j + 1] || ""))); let r = (i > 0 ? L.slice(0, i) : L).filter((l) => !/^\s*>/.test(l)).join("\n").replace(/\n{3,}/g, "\n\n").trim(); return r || String(t || "").trim(); };
const texto = (m) => m.text || String(m.html || "").replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, "").replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
export async function idCorreo(dir) { const h = new Uint8Array(await crypto.subtle.digest("SHA-256", cod.encode("correo|" + dir.toLowerCase()))); let n = 0n; for (const x of h.subarray(0, 8)) n = n * 256n + BigInt(x); return "em" + String(n).padStart(20, "0").slice(-16); }

export async function traeCorreo(env, v, listo) {
  const k = await saca(env, v); if (!k.clave) throw falla("correo_clave", 502);
  return imap(env, k, async (pide, sig, val) => {
    if (val !== v.val) return { uid: sig || 1, val, l: [] };
    const U = (await pide(`UID SEARCH UID ${v.uid}:*`)).flatMap((x) => (/^\* SEARCH/i.test(x.l) ? x.l.slice(8).trim().split(/\s+/).map(Number) : [])).filter((n) => n >= v.uid).sort((a, b) => a - b).slice(0, 15), l = []; let uid = v.uid;
    for (const n of U) {
      uid = n + 1; const t = (await pide(`UID FETCH ${n} (RFC822.SIZE)`)).map((x) => /RFC822\.SIZE (\d+)/i.exec(x.l)?.[1]).find(Boolean); const gr = +t > 15e6, r = (await pide(`UID FETCH ${n} (${gr ? "BODY.PEEK[HEADER]" : "BODY.PEEK[]"})`)).find((x) => x.lit.length)?.lit[0]; if (!r) continue;
      let m; try { m = await PostalMime.parse(r); } catch { continue; } const de = String(m.from?.address || "").toLowerCase(), H = Object.fromEntries((m.headers || []).map((h) => [h.key, h.value]));
      // Boletines, rebotes y respuestas automáticas quedan en el correo: acá entran solo personas.
      if (!/^[^\s@]+@[^\s@]+$/.test(de) || de === v.dir || H["list-unsubscribe"] || H["list-id"] || /bulk|list|junk/i.test(H.precedence || "") || (H["auto-submitted"] && !/^no/i.test(H["auto-submitted"])) || /^(mailer-daemon|postmaster|no-?reply|noresponder)/.test(de)) continue;
      l.push({ de, resp: String(m.replyTo?.[0]?.address || de).toLowerCase(), nombre: c(m.from?.name, 120), asunto: c(limpia(m.subject), 300), mid: c(m.messageId, 500), refs: c([m.references, m.messageId].filter(Boolean).join(" "), 4000), texto: c(gr ? "[Correo muy pesado: abrilo desde tu casilla]" : sinCita(texto(m)), 5000), ts: Date.parse(m.date) || Date.now(), adj: (m.attachments || []).filter((a) => a.disposition !== "inline" || !a.related).slice(0, 5).map((a) => ({ nombre: c(a.filename || "archivo", 100), mime: c(a.mimeType, 80), bytes: new Uint8Array(a.content instanceof ArrayBuffer ? a.content : a.content?.buffer || a.content) })).filter((a) => a.bytes.length && a.bytes.length < 15e6) });
    }
    await listo?.(l); return { uid, val, l };
  });
}
export function opCorreo(q, X, b) {
  if (b.op === "correo-pone") { q("INSERT INTO dato VALUES ('correo',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", b.v); X.sinCitas(b.linea || "", "", ["mail"]); if (b.v) X.cita(Date.now() + 1000, "mail", "", "", {}); return { ok: 1 }; }
  if (b.op === "buzon") return { b: q("SELECT * FROM buzon WHERE tel=?", b.tel)[0] || null };
  if (b.op === "buzon-pone") { q("INSERT INTO buzon VALUES (?,?,?,?,?) ON CONFLICT(tel) DO UPDATE SET asunto=CASE WHEN excluded.asunto='' THEN asunto ELSE excluded.asunto END, mid=excluded.mid, refs=excluded.refs, dir=excluded.dir", b.tel, b.dir, b.asunto || "", b.mid || "", b.refs || ""); return { ok: 1 }; }
  return null;
}
// Corre solo, cada minuto y medio, dentro de la base del espacio.
export async function revisaCorreo(env, op, X, linea) {
  const v = js(X.dato("correo"), null); if (!v) return;
  let mal = ""; try {
    const r = await traeCorreo(env, v);
    for (const m of r.l) {
      const tel = await idCorreo(m.de), nuevo = !X.q("SELECT 1 FROM gente WHERE linea=? AND tel=?", linea, tel).length; await op({ op: "buzon-pone", tel, dir: m.resp, asunto: m.asunto, mid: m.mid, refs: m.refs });
      const id = "mail." + (await idCorreo(m.mid || m.de + m.ts)).slice(2) + m.ts, A = []; for (const [i, a] of m.adj.entries()) { const t = tipoDe(a.mime, 0); await guardaArchivo(env, id + "#" + i, a.bytes, a.mime, a.nombre); A.push({ id: id + "#" + i, texto: "[" + { image: "Foto", video: "Video", audio: "Audio" }[t.k] || "Archivo", med: { k: t.raro ? "document" : t.k === "sticker" ? "image" : t.k, mime: a.mime, nom: a.nombre } }); }
      const base = { linea, tel, nombre: m.nombre || m.de, ts: Date.now(), estado: "", muda: !v.auto }, cab = m.asunto ? "Asunto: " + m.asunto + "\n\n" : "";
      if (nuevo) await op({ op: "ficha", linea, tel, cambios: { mail: m.de }, quien: "" });
      await op({ op: "guarda", msjs: [{ ...base, id, texto: cab + m.texto }, ...A.map((a) => ({ ...base, muda: true, id: a.id, texto: "[Archivo] " + a.med.nom, med: a.med }))], estados: [] });
    }
    X.ponDato("correo", JSON.stringify({ ...js(X.dato("correo"), v), uid: r.uid, val: r.val, mal: "", rev: Date.now() }));
  } catch (e) { mal = e.message; const a = js(X.dato("correo"), v), f = (a.f || 0) + 1; X.ponDato("correo", JSON.stringify({ ...a, mal, f })); if (mal === "correo_clave" && a.mal !== "correo_clave") X.aviso(linea, "El correo dejó de conectar: hay que volver a cargar la clave en Canales"); console.error("correo", mal); }
  if (X.dato("correo")) { const a = js(X.dato("correo"), {}); if (!mal && a.f) X.ponDato("correo", JSON.stringify({ ...a, f: 0 })); await X.cita(Date.now() + (mal ? Math.min(60, 2 ** Math.min(a.f || 1, 6)) * 6e4 : 9e4), "mail", linea, "", {}); }
}
export async function mandaCorreo(env, M, tel, envio) {
  const v = await cuenta(M); if (!v) throw falla("correo_sin_conectar", 409); const { b } = await M({ op: "buzon", tel }); if (!b?.dir) throw falla("no_existe", 404);
  const y = envio[envio.type] || {}, k = await saca(env, v); if (["template", "reaction"].includes(envio.type)) throw falla("solo_whatsapp", 409);
  let t = envio.type === "text" ? y.body : envio.type === "interactive" ? [y.header?.text, y.body?.text, ...(y.action?.buttons || []).map((x) => "• " + x.reply?.title), ...(y.action?.sections || []).flatMap((s) => s.rows || []).map((r) => "• " + r.title), y.action?.parameters?.url].filter(Boolean).join("\n") : y.caption || "";
  let a = null; if (["image", "video", "audio", "document", "sticker"].includes(envio.type)) { const id = String(y.id || "").replace(/^@/, ""); a = id ? await leeArchivo(env, id) : null; if (!a && y.link) t = (t + "\n" + y.link).trim(); }
  if (v.firma) t += "\n\n--\n" + v.firma; const id = `<${azar()}@${v.dir.split("@")[1]}>`, lim = "cs" + azar().replace(/-/g, ""), nom = Q(limpia(y.filename || a?.nombre || "archivo").replace(/"/g, ""));
  const asunto = b.asunto ? (/^re:/i.test(b.asunto) ? b.asunto : "Re: " + b.asunto) : "Hola", cue = ren(b64(t || " "));
  const cuerpo = [`From: ${v.n ? Q(limpia(v.n).replace(/[<>"]/g, "")) + " " : ""}<${v.dir}>`, `To: <${b.dir}>`, `Subject: ${Q(limpia(asunto))}`, `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`, `Message-ID: ${id}`, ...(b.mid ? [`In-Reply-To: ${limpia(b.mid)}`, `References: ${limpia(b.refs).slice(-900).replace(/^[^<]*/, "")}`] : []), "MIME-Version: 1.0",
    ...(a ? [`Content-Type: multipart/mixed; boundary="${lim}"`, "", "--" + lim, "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", cue, "--" + lim, `Content-Type: ${a.mime}; name="${nom}"`, "Content-Transfer-Encoding: base64", `Content-Disposition: attachment; filename="${nom}"`, "", ren(b64(a.bytes)), "--" + lim + "--"] : ["Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", cue])].join("\r\n");
  await smtp(env, k, { para: b.dir, cuerpo }); await M({ op: "buzon-pone", tel, dir: b.dir, asunto: "", mid: id, refs: c(limpia(b.refs + " " + id).slice(-3500), 4000) }); return { id: "mail." + azar(), tel };
}
