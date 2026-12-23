// Instagram y Messenger. Los contactos viven en la misma bandeja que WhatsApp, con el identificador de Meta y dos letras adelante: ig123… o fb123….
// Todo sale con el token del usuario del sistema: de ahí se pide el de la página, que nunca se guarda ni se muestra.
import { js } from "./comun.js";
import { despachaWeb } from "./web.js";
import { mandaCorreo } from "./correo.js";
import { guardaArchivo, leeArchivo, TOPE_ARCHIVO } from "./archivo.js";
export const RED = /^(ig|fb|wb|em)\d{5,25}$/;
export const NOMBRE = { ig: "Instagram", fb: "Messenger", wb: "Chat web" };
const falla = (m, c = 400, extra) => Object.assign(new Error(m), { wa: c, extra });
const cod = new TextEncoder(), hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const firma = async (env, t) => hex(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", cod.encode("archivo:" + env.META_APP_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), cod.encode(t)));
const c = (v, n) => String(v ?? "").slice(0, n);

/* Meta baja los archivos de una dirección: se le da una firmada, que vence en una hora */
export const puerta = async (env, id) => { const v = Date.now() + 36e5; return `${env.CASA}/meta/archivo?id=${encodeURIComponent(id)}&v=${v}&e=${env.ESP || ""}&f=${await firma(env, id + "|" + v + "|" + (env.ESP || ""))}`; };
export async function archivoRed(req, env) {
  const u = new URL(req.url), id = u.searchParams.get("id") || "", v = u.searchParams.get("v") || "", f = u.searchParams.get("f") || "", e = u.searchParams.get("e") || "", b = await firma(env, id + "|" + v + "|" + e);
  let d = f.length ^ b.length; for (let i = 0; i < b.length; i++) d |= b.charCodeAt(i) ^ f.charCodeAt(i);
  if (!env.META_APP_SECRET || d || !(+v > Date.now()) || !/^(red|bib):/.test(id)) return new Response("no", { status: 403 });
  const a = await leeArchivo({ ...env, ESP: e }, id); if (!a) return new Response("no", { status: 404 });
  return new Response(a.bytes, { headers: { "Content-Type": a.mime, "X-Content-Type-Options": "nosniff", "Content-Disposition": "attachment", "Cache-Control": "no-store" } });
}

// En el espacio de un cliente, las páginas salen de lo que autorizó ese cliente.
const delCliente = (env) => (env.ESP ? { ...env, META_TOKEN: env.RED_TOKEN } : env);
const llaves = new Map();
async function comoPagina(env, meta, pag) {
  const k = (env.ESP || "") + "|" + pag, y = llaves.get(k); if (y && y.v > Date.now()) return { ...env, META_TOKEN: y.t };
  const t = (await meta(delCliente(env), `/${pag}?fields=access_token`)).access_token; if (!t) throw falla("sin_permiso", 502);
  llaves.set(k, { t, v: Date.now() + 6e5 }); return { ...env, META_TOKEN: t };
}
export const conectadas = async (M) => js((await M({ op: "lee", k: "redes" })).v, {});
const abre = async (env, M, meta, para) => { const r = (await conectadas(M))[para.slice(0, 2)]; if (!r) throw falla("red_sin_conectar", 409); return { pag: r.pag, e: await comoPagina(env, meta, r.pag) }; };

/* Lo que el panel y los bots arman para WhatsApp, traducido a Instagram y Messenger */
const partir = (t, n) => { const o = []; let s = String(t).trim(); while (s.length > n) { let i = Math.max(s.lastIndexOf("\n", n), s.lastIndexOf(" ", n)); if (i < n / 2) i = n; o.push(s.slice(0, i).trim()); s = s.slice(i).trim(); } if (s) o.push(s); return o; };
async function traducir(env, envio) {
  const y = envio[envio.type] || {}, T = (t) => partir(t, 950).map((text) => ({ text }));
  if (envio.type === "text") return T(y.body);
  if (["image", "video", "audio", "document", "sticker"].includes(envio.type)) {
    const url = y.link || (await puerta(env, String(y.id || "").replace(/^@/, "")));
    return [{ attachment: { type: { document: "file", sticker: "image" }[envio.type] || envio.type, payload: { url } } }, ...(y.caption ? T(y.caption) : [])];
  }
  if (envio.type === "interactive") {
    const a = y.action || {}, tx = [y.header?.text, y.body?.text, y.footer?.text].filter(Boolean).join("\n\n");
    const op = y.type === "button" ? (a.buttons || []).map((b) => [b.reply?.id, b.reply?.title]) : y.type === "list" ? (a.sections || []).flatMap((s) => s.rows || []).map((r) => [r.id, r.title]) : null;
    const foto = y.header?.image?.link || (y.header?.image?.id?.startsWith("@") ? await puerta(env, y.header.image.id.slice(1)) : ""), F = foto ? [{ attachment: { type: "image", payload: { url: foto } } }] : [];
    if (op?.length) { const p = T(tx || "Elegí una opción"); p.at(-1).quick_replies = op.slice(0, 13).map(([id, t]) => ({ content_type: "text", title: c(t, 20), payload: c(t, 900) })); return [...F, ...p]; }
    if (y.type === "cta_url") return [...F, ...T(`${tx}\n\n${a.parameters?.url || ""}`)];
  }
  throw falla("solo_whatsapp", 409);
}
export async function despachaRed(env, M, meta, para, envio) {
  if (envio.type === "template") throw falla("solo_whatsapp", 409);
  if (para.startsWith("wb")) return despachaWeb(M, para, envio);
  if (para.startsWith("em")) return mandaCorreo(env, M, para, envio);
  const { pag, e } = await abre(env, M, meta, para), recipient = { id: para.slice(2) }, va = (cuerpo) => meta(e, `/${pag}/messages`, { metodo: "POST", cuerpo: { recipient, ...cuerpo } });
  if (envio.type === "reaction") { const r = envio.reaction; await va({ sender_action: r.emoji ? "react" : "unreact", payload: { message_id: r.message_id, ...(r.emoji ? { reaction: r.emoji } : {}) } }); return { id: "reac." + crypto.randomUUID(), tel: para }; }
  let id = "";
  for (const [i, message] of (await traducir(env, envio)).entries()) {
    const cita = !i && envio.context?.message_id ? { reply_to: { mid: envio.context.message_id } } : {};
    let r; try { r = await va({ messaging_type: "RESPONSE", message, ...cita }); } catch (x) { if (!cita.reply_to || x.extra?.c !== 100) throw x; r = await va({ messaging_type: "RESPONSE", message }); }
    id ||= r.message_id;
  }
  return { id: id || "red." + crypto.randomUUID(), tel: para };
}
export const gesto = async (env, M, meta, para, sender_action) => { if (/^(wb|em)/.test(para)) return; const { pag, e } = await abre(env, M, meta, para); await meta(e, `/${pag}/messages`, { metodo: "POST", cuerpo: { recipient: { id: para.slice(2) }, sender_action } }); };
export async function subeRed(env, a, para = "") { const id = "red:" + crypto.randomUUID(); await guardaArchivo(env, id, a.bytes, a.mime, a.nombre, /^(wb|em)/.test(para) ? 0 : 2); return id; }

/* Lo que llega */
const QUE = { image: "Foto", video: "Video", audio: "Audio", file: "Archivo", ig_reel: "Reel", reel: "Reel", share: "Publicación compartida", story_mention: "Te mencionó en su historia", ig_post: "Publicación compartida", fallback: "Link compartido", template: "Tarjeta" };
const K = { image: "image", video: "video", audio: "audio", file: "document", story_mention: "image", ig_reel: "video", reel: "video" };
export function leeRed(d, linea, app) {
  const red = d.object === "instagram" ? "ig" : "fb", msjs = [], estados = [], leidos = [], borrados = [];
  for (const e of d.entry || []) for (const x of e.messaging || []) {
    const eco = !!x.message?.is_echo, otro = eco ? x.recipient?.id : x.sender?.id, tel = red + otro, ts = +x.timestamp || Date.now(); if (!RED.test(tel)) continue;
    const base = { linea, tel, ts, nombre: "", cuenta: String(e.id || ""), ...(eco ? { yo: 1, quien: "Desde " + NOMBRE[red], estado: "sent" } : {}) };
    if (x.message?.is_deleted) borrados.push(c(x.message.mid, 300));
    else if (x.message?.mid) {
      const m = x.message; if (eco && String(m.app_id || "") === app) continue;  // lo mandamos nosotros: ya está guardado
      const mid = c(m.mid, 300), ad = m.referral || x.referral, A = (m.attachments || []).slice(0, 10), h = m.reply_to?.story ? "[Respondió tu historia] " : "";
      const mas = { ref: c(m.reply_to?.mid, 300), ...(ad?.ad_id ? { anuncio: { id: c(ad.ad_id, 60), titulo: c(ad.ads_context_data?.ad_title, 200), url: "" } } : {}) };
      if (m.text || !A.length) msjs.push({ ...base, ...mas, id: mid, texto: c(m.text ? h + m.text : "[Mensaje que todavía no podemos mostrar]", 5000) });
      A.forEach((a, i) => { const k = K[a.type], link = !k && /^https:\/\//.test(a.payload?.url || "") ? " " + a.payload.url : ""; msjs.push({ ...base, ...(i || m.text ? {} : mas), id: i || m.text ? mid + "#" + i : mid, texto: c(`${h}[${QUE[a.type] || "Mensaje que todavía no podemos mostrar"}]${a.payload?.title ? " " + a.payload.title : ""}${link}`, 5000), med: k && a.payload?.url ? { k, mime: "", nom: "" } : null, baja: k ? a.payload?.url : "" }); });
    } else if (x.postback) msjs.push({ ...base, id: c(x.postback.mid || `pb.${tel}.${ts}`, 300), texto: c(x.postback.title || "Tocó un botón", 5000), ...(x.postback.referral?.ad_id ? { anuncio: { id: c(x.postback.referral.ad_id, 60), titulo: "", url: "" } } : {}) });
    else if (x.reaction) msjs.push({ ...base, id: `rc.${c(x.reaction.mid, 200)}.${ts}`, muda: true, ref: c(x.reaction.mid, 300), texto: x.reaction.action === "react" ? "Reaccionó con " + c(x.reaction.emoji || "❤️", 12) : "Sacó su reacción" });
    else if (x.delivery) for (const i of x.delivery.mids || []) estados.push({ id: i, linea, estado: "delivered" });
    else if (x.read) x.read.mid ? estados.push({ id: x.read.mid, linea, estado: "read" }) : leidos.push({ linea, tel, ts: +x.read.watermark || ts });
  }
  return { msjs, estados, leidos, borrados };
}
const DE_META = /(^|\.)(fbcdn\.net|cdninstagram\.com|fbsbx\.com|facebook\.com|instagram\.com)$/;
export async function bajaRed(env, id, url) {
  const u = new URL(url); if (!env.PRUEBA && (u.protocol !== "https:" || !DE_META.test(u.hostname))) throw new Error("dirección rara");
  const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok || +r.headers.get("content-length") > TOPE_ARCHIVO) { await r.body?.cancel(); throw new Error("archivo " + r.status); }
  const a = { bytes: new Uint8Array(await r.arrayBuffer()), mime: c(r.headers.get("content-type"), 80).split(";")[0] || "application/octet-stream", nombre: "" }; if (a.bytes.length > TOPE_ARCHIVO) throw new Error("archivo grande");
  await guardaArchivo(env, id, a.bytes, a.mime, ""); return a;
}
export async function quienEs(env, M, meta, tel) {
  try { const { e } = await abre(env, M, meta, tel), ig = tel.startsWith("ig"), p = await meta(e, `/${tel.slice(2)}?fields=${ig ? "name,username" : "first_name,last_name"}`); return c(ig ? p.name || (p.username ? "@" + p.username : "") : [p.first_name, p.last_name].filter(Boolean).join(" "), 120); } catch { return ""; }
}

/* Conectar y cortar desde Canales */
export async function redes(env, M, meta) {
  const con = await conectadas(M); let paginas = [], mal = "";
  if (env.ESP && !env.RED_TOKEN) return { conectadas: {}, paginas: [], mal: "sin_facebook" };
  try { paginas = ((await meta(delCliente(env), "/me/accounts?fields=id,name,instagram_business_account{id,username}&limit=50")).data || []).map((p) => ({ id: p.id, n: p.name, ig: p.instagram_business_account ? { id: p.instagram_business_account.id, n: p.instagram_business_account.username || "" } : null })); } catch (e) { mal = e.message; }
  return { conectadas: Object.fromEntries(Object.entries(con).map(([k, v]) => [k, { id: v.id, n: v.n }])), paginas, mal };
}
const CAMPOS = { page: "messages,messaging_postbacks,messaging_referrals,message_deliveries,message_reads,message_reactions,message_echoes", instagram: "messages,messaging_postbacks,messaging_seen,message_reactions,messaging_referral" };
export async function conectaRed(env, M, meta, b, M0) {
  const con = await conectadas(M), red = b.red === "ig" ? "ig" : "fb";
  if (b.a === "corta") { const v = con[red]; delete con[red]; if (v && M0) await M0({ op: "esp-saca", k: red + ":" + v.id, esp: env.ESP }); await M({ op: "pone", k: "redes", v: JSON.stringify(con) }); if (v && !Object.values(con).some((x) => x.pag === v.pag)) await comoPagina(env, meta, v.pag).then((e) => meta(e, `/${v.pag}/subscribed_apps`, { metodo: "DELETE" })).catch(() => {}); return { ok: 1 }; }
  const p = (await redes(env, M, meta)).paginas.find((x) => x.id === String(b.pagina)); if (!p) throw falla("no_existe", 404); if (red === "ig" && !p.ig) throw falla("sin_instagram", 409);
  const T = M0 || M; let { v: palabra } = await T({ op: "lee", k: "palabra" }); if (!palabra) { palabra = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, ""); await T({ op: "pone", k: "palabra", v: palabra }); }
  const cual = red === "ig" ? p.ig.id : p.id; if (M0) { const r = await M0({ op: "esp-pon", k: red + ":" + cual, esp: env.ESP }); if (r.error) throw falla(r.error, 409); if (con[red] && con[red].id !== cual) await M0({ op: "esp-saca", k: red + ":" + con[red].id, esp: env.ESP }); }
  const object = red === "ig" ? "instagram" : "page";
  await meta(env, `/${env.WA_APP}/subscriptions`, { metodo: "POST", form: { object, callback_url: env.CASA + "/meta", verify_token: palabra, fields: CAMPOS[object], access_token: env.WA_APP + "|" + env.META_APP_SECRET } });
  await meta(await comoPagina(env, meta, p.id), `/${p.id}/subscribed_apps?subscribed_fields=${CAMPOS.page}`, { metodo: "POST" });
  con[red] = { pag: p.id, id: red === "ig" ? p.ig.id : p.id, n: red === "ig" ? "@" + p.ig.n : p.n }; await M({ op: "pone", k: "redes", v: JSON.stringify(con) });
  return { ok: 1 };
}
