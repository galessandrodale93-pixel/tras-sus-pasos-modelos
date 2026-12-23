// WhatsApp de Candlestick: Meta entrega acá los mensajes (firmados) y los directores los leen y contestan desde el panel.
// Secretos en Cloudflare, nunca en este repo: META_APP_SECRET (clave secreta de la app) y META_TOKEN (token del usuario del sistema).
import { Motor, tablas, armar } from "./motor.js";
const cod = new TextEncoder();
const falla = (m, c = 400, extra) => Object.assign(new Error(m), { wa: c, extra });
const DIA = 864e5;

// Un espacio o un salto de línea al pegar no rompe nada.
const limpio = (env) => ({ ...env, META_APP_SECRET: (env.META_APP_SECRET || "").trim(), META_TOKEN: (env.META_TOKEN || "").trim() });
export async function firmaBuena(secreto, crudo, firma) {
  const hex = /^sha256=([0-9a-f]{64})$/.exec(firma || "");
  if (!hex) return false;
  const k = await crypto.subtle.importKey("raw", cod.encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", k, Uint8Array.from(hex[1].match(/../g), (x) => parseInt(x, 16)), crudo);
}
// Lo que no es texto se guarda con una palabra que dice qué llegó.
const QUE = { image: "Foto", video: "Video", audio: "Audio", voice: "Audio", document: "Archivo", sticker: "Sticker", location: "Ubicación", contacts: "Contacto" };
export function textoDe(m) {
  if (m.type === "text") return m.text?.body || "";
  if (m.type === "button") return m.button?.text || "";
  if (m.type === "interactive") return m.interactive?.button_reply?.title || m.interactive?.list_reply?.title || "Respondió un botón";
  if (m.type === "reaction") return m.reaction?.emoji ? "Reaccionó con " + m.reaction.emoji : "Sacó su reacción";
  const q = QUE[m.type] || "Mensaje que todavía no podemos mostrar", x = m[m.type] || {};
  return "[" + q + "]" + (x.caption || x.filename ? " " + (x.caption || x.filename) : "");
}

export class Mensajes {
  constructor(st, env) {
    this.st = st; this.env = limpio(env);
    this.sql = st.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS msj (id TEXT PRIMARY KEY, linea TEXT, tel TEXT, yo INTEGER, quien TEXT, texto TEXT, ts INTEGER, estado TEXT, error TEXT)");
    this.sql.exec("CREATE INDEX IF NOT EXISTS i_tel ON msj (linea, tel, ts)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS gente (linea TEXT, tel TEXT, nombre TEXT, leido INTEGER DEFAULT 0, PRIMARY KEY (linea, tel))");
    this.sql.exec("CREATE TABLE IF NOT EXISTS dato (k TEXT PRIMARY KEY, v TEXT)");
    // Lo que el equipo anota de cada contacto: ficha (etapa, etiquetas, responsable…) y notas internas. Nunca sale por WhatsApp.
    this.sql.exec("CREATE TABLE IF NOT EXISTS ficha (linea TEXT, tel TEXT, v TEXT, PRIMARY KEY (linea, tel))");
    this.sql.exec("CREATE TABLE IF NOT EXISTS nota (id INTEGER PRIMARY KEY, linea TEXT, tel TEXT, k TEXT, texto TEXT, quien TEXT, ts INTEGER)");
    this.sql.exec("CREATE INDEX IF NOT EXISTS i_nota ON nota (linea, tel, ts)");
    tablas(this.sql);
    const M = (b) => this.op(b);
    this.motor = new Motor({ sql: this.sql, plantillas: () => plantillas(this.env), manda: (linea, tel, envio) => despacha(this.env, M, linea, tel, envio),
      despierta: async (ts) => { const a = await st.storage.getAlarm(); if (!a || ts < a) await st.storage.setAlarm(Math.max(ts, Date.now() + 200)); } });
  }
  async alarm() { await this.motor.pasa(); }
  async fetch(req) { return Response.json(await this.op(await req.json())); }
  async op(b) {
    const q = (s, ...a) => [...this.sql.exec(s, ...a)], X = this.motor;
    const R = (o) => o;
    if (b.op === "lee") return R({ v: q("SELECT v FROM dato WHERE k=?", b.k)[0]?.v || "" });
    if (b.op === "pone") { q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", b.k, b.v); return R({ ok: 1 }); }
    if (b.op === "guarda") {
      const nuevos = [];
      for (const m of b.msjs) {
        if (!m.yo && !q("SELECT 1 FROM msj WHERE id=?", m.id).length) nuevos.push(m);
        q("INSERT OR IGNORE INTO msj VALUES (?,?,?,?,?,?,?,?,?)", m.id, m.linea, m.tel, m.yo ? 1 : 0, m.quien || "", m.texto, m.ts, m.estado || "", "");
        q("INSERT INTO gente (linea, tel, nombre) VALUES (?,?,?) ON CONFLICT(linea, tel) DO UPDATE SET nombre=CASE WHEN excluded.nombre='' THEN nombre ELSE excluded.nombre END", m.linea, m.tel, m.nombre || "");
      }
      // Los avisos de Meta pueden llegar desordenados: "leído" no vuelve a "entregado".
      const o = { sent: 1, delivered: 2, read: 3, failed: 4 };
      for (const e of b.estados || []) { const a = q("SELECT estado FROM msj WHERE id=?", e.id)[0]; if (a && (o[e.estado] || 0) > (o[a.estado] || 0)) q("UPDATE msj SET estado=?, error=? WHERE id=?", e.estado, e.error || "", e.id); if (e.cat && (o[e.estado] === 2 || o[e.estado] === 3)) q("INSERT OR IGNORE INTO cobro VALUES (?,?,?,?,?)", e.id, e.linea || "", e.cat, e.paga ? 1 : 0, Date.now()); }
      // Lo automático corre después de guardar: si falla, el mensaje igual quedó.
      for (const m of nuevos) try { await X.llega(m.linea, m.tel, m.texto, m.ts); } catch (e) { console.error("auto", e.message); }
      return R({ ok: 1 });
    }
    if (b.op === "chats") return R({ chats: q("SELECT g.tel, g.nombre, m.texto, m.yo, m.ts, (SELECT COUNT(*) FROM msj n WHERE n.linea=g.linea AND n.tel=g.tel AND n.yo=0 AND n.ts>g.leido) AS nuevos FROM gente g JOIN msj m ON m.id=(SELECT id FROM msj z WHERE z.linea=g.linea AND z.tel=g.tel ORDER BY z.ts DESC, z.rowid DESC LIMIT 1) WHERE g.linea=? ORDER BY m.ts DESC LIMIT 200", b.linea) });
    if (b.op === "difunde") return R(await X.crea(b));
    if (b.op === "difusiones") return R({ difusiones: X.lista(b.linea) });
    if (b.op === "grupo") return R({ tels: X.grupo(b.linea, b.id, b.cual) });
    if (b.op === "difcambia") {
      const c = q("SELECT estado FROM camp WHERE id=? AND linea=?", b.id, b.linea)[0]; if (!c) return R({ error: "no_existe" });
      if (b.a === "cancela" && /Programada|Enviando|Detenida/.test(c.estado)) q("UPDATE camp SET estado='Cancelada' WHERE id=?", b.id);
      if (b.a === "sigue" && c.estado === "Detenida") { q("UPDATE camp SET estado='Programada', falla='', cuando=? WHERE id=?", Date.now(), b.id); await X.despierta(Date.now()); }
      if (b.a === "borra" && !/Enviando/.test(c.estado)) { q("DELETE FROM envio WHERE camp=?", b.id); q("DELETE FROM camp WHERE id=?", b.id); }
      return R({ ok: 1 });
    }
    if (b.op === "reporte") return R(X.reporte(b.linea, b.dias));
    if (b.op === "bandeja") return R({ veces: Object.fromEntries(q("SELECT k, n FROM veces WHERE linea=?", b.linea).map((x) => [x.k, x.n])), ajustes: q("SELECT v FROM dato WHERE k=?", "bandeja:" + b.linea)[0]?.v || "", chats: q("SELECT g.tel, g.nombre, f.v AS ficha, m.texto, m.yo, m.ts, m.estado, (SELECT MAX(ts) FROM msj x WHERE x.linea=g.linea AND x.tel=g.tel AND x.yo=0) AS ultima, (SELECT COUNT(*) FROM msj n WHERE n.linea=g.linea AND n.tel=g.tel AND n.yo=0 AND n.ts>g.leido) AS nuevos, (SELECT COUNT(*) FROM nota t WHERE t.linea=g.linea AND t.tel=g.tel) AS notas FROM gente g LEFT JOIN ficha f ON f.linea=g.linea AND f.tel=g.tel LEFT JOIN msj m ON m.id=(SELECT id FROM msj z WHERE z.linea=g.linea AND z.tel=g.tel ORDER BY z.ts DESC, z.rowid DESC LIMIT 1) WHERE g.linea=? ORDER BY COALESCE(m.ts,0) DESC LIMIT 500", b.linea) });
    if (b.op === "ficha") {
      // Se guarda solo lo que cambió, para que dos personas a la vez no se pisen.
      await X.cambia(b.linea, b.tel, b.cambios, b.quien);
      return R({ ok: 1 });
    }
    if (b.op === "nota") { q("INSERT INTO nota (linea, tel, k, texto, quien, ts) VALUES (?,?,?,?,?,?)", b.linea, b.tel, b.k, b.texto, b.quien, b.ts); return R({ ok: 1 }); }
    if (b.op === "contacto") { q("INSERT INTO gente (linea, tel, nombre) VALUES (?,?,?) ON CONFLICT(linea, tel) DO UPDATE SET nombre=excluded.nombre", b.linea, b.tel, b.nombre); return R({ ok: 1 }); }
    if (b.op === "chat") return R({ notas: q("SELECT k, texto, quien, ts FROM (SELECT * FROM nota WHERE linea=? AND tel=? ORDER BY ts DESC LIMIT 200) ORDER BY ts", b.linea, b.tel), msjs: q("SELECT * FROM (SELECT id, yo, quien, texto, ts, estado, error, rowid AS r FROM msj WHERE linea=? AND tel=? ORDER BY ts DESC, rowid DESC LIMIT 200) ORDER BY ts, r", b.linea, b.tel), ultima: this.ultima(b), nombre: q("SELECT nombre FROM gente WHERE linea=? AND tel=?", b.linea, b.tel)[0]?.nombre || "" });
    if (b.op === "ultima") return R({ ultima: this.ultima(b) });
    if (b.op === "leido") { q("UPDATE gente SET leido=MAX(leido,?) WHERE linea=? AND tel=?", b.ts, b.linea, b.tel); return R({ ok: 1 }); }
    if (b.op === "borra") { q("DELETE FROM msj WHERE linea=? AND tel=?", b.linea, b.tel); for (const t of ["gente", "ficha", "nota"]) q(`DELETE FROM ${t} WHERE linea=? AND tel=?`, b.linea, b.tel); return R({ ok: 1 }); }
    return R({});
  }
  ultima(b) { return [...this.sql.exec("SELECT MAX(ts) AS t FROM msj WHERE linea=? AND tel=? AND yo=0", b.linea, b.tel)][0]?.t || 0; }
}
const caja = (env) => { const s = env.MENSAJES.get(env.MENSAJES.idFromName("candlestick")); return async (b) => (await s.fetch("https://m/", { method: "POST", body: JSON.stringify(b) })).json(); };

async function meta(env, ruta, { metodo = "GET", cuerpo, form } = {}) {
  const r = await fetch(env.META + ruta, { method: metodo, headers: form ? {} : { Authorization: "Bearer " + env.META_TOKEN, ...(cuerpo ? { "Content-Type": "application/json" } : {}) }, body: form ? new URLSearchParams(form) : cuerpo ? JSON.stringify(cuerpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const e = j.error || {}, c = e.code;
  console.error("meta", r.status, c, String(e.message || "").slice(0, 200));
  throw falla(c === 190 ? (form ? "secreto_malo" : "token_malo") : c === 131030 ? "no_autorizado" : c === 131047 ? "ventana" : c === 10 || c === 200 ? "sin_permiso" : c === 133010 ? "sin_registrar" : c === 131042 ? "sin_pago" : c === 130429 || c === 131056 ? "ocupado" : "meta", 502, { c, sub: e.error_subcode, ruta: ruta.split("/").pop().split("?")[0], detalle: String((e.error_user_msg ? e.error_user_msg + " · " : "") + (e.message || "")).replace(/EAA\w+|[0-9a-f]{32}/g, "…").slice(0, 300) });
}

// Un número nuevo se registra una vez en la nube de WhatsApp. El PIN queda guardado: Meta lo pide si hay que registrarlo de nuevo.
async function registrar(env, M) {
  const k = "pin:" + env.WA_NUMERO;
  let { v } = await M({ op: "lee", k });
  if (!v) { v = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, "0"); await M({ op: "pone", k, v }); }
  await meta(env, `/${env.WA_NUMERO}/register`, { metodo: "POST", cuerpo: { messaging_product: "whatsapp", pin: v } });
}

// Manda y resuelve dos cosas de Meta: un número recién agregado que falta registrar, y los celulares argentinos de la lista de prueba.
async function despacha(env, M, linea, para, envio) {
  const pide = (to) => meta(env, `/${linea}/messages`, { metodo: "POST", cuerpo: { messaging_product: "whatsapp", to, ...envio } });
  const manda = async (to) => { try { return await pide(to); } catch (e) { if (e.message !== "sin_registrar") throw e; await registrar(env, M); return pide(to); } };
  let r;
  try { r = await manda(para); } catch (e) {
    // Celulares de Buenos Aires: la lista de prueba de Meta los guarda con 15 en lugar de 9.
    if (e.message !== "no_autorizado" || !/^54911\d{8}$/.test(para)) throw e;
    r = await manda("541115" + para.slice(5));
  }
  return { id: r.messages?.[0]?.id, tel: r.contacts?.[0]?.wa_id || para };
}

/* Plantillas: mensajes que Meta aprueba antes de usarse */
const CLAVE = /\{\{\s*([a-z0-9_]+)\s*\}\}/gi;
const datosDe = (t) => [...new Set([...String(t).matchAll(CLAVE)].map((m) => m[1].toLowerCase()))];
async function plantillas(env) {
  const d = (await meta(env, `/${env.WA_CUENTA}/message_templates?fields=name,language,status,category,rejected_reason,components&limit=200`)).data || [];
  return d.map((t) => {
    const c = Object.fromEntries((t.components || []).map((x) => [x.type, x])), h = c.HEADER, texto = c.BODY?.text || "";
    // Por ahora se mandan las de texto: sin foto ni video arriba, y sin botones que pidan un dato.
    const simple = !!texto && (!h || (h.format === "TEXT" && !datosDe(h.text).length)) && !c.CAROUSEL && !(c.BUTTONS?.buttons || []).some((x) => /\{\{/.test(x.url || "") || ["COPY_CODE", "FLOW", "CATALOG", "MPM", "OTP", "SPM"].includes(x.type));
    return { nombre: t.name, idioma: t.language, estado: t.status, tipo: t.category, motivo: t.rejected_reason && t.rejected_reason !== "NONE" ? t.rejected_reason : "", titulo: h?.format === "TEXT" ? h.text : "", texto, pie: c.FOOTER?.text || "", datos: datosDe(texto), simple };
  });
}
async function creaPlantilla(env, b) {
  const nombre = String(b.nombre || "").trim(), texto = String(b.texto || "").trim().replace(CLAVE, (_, k) => "{{" + k.toLowerCase() + "}}"), pie = String(b.pie || "").trim(), datos = datosDe(texto);
  if (!/^[a-z][a-z0-9_]{2,60}$/.test(nombre)) throw falla("nombre_plantilla");
  if (texto.length < 10 || texto.length > 1024) throw falla("largo_plantilla");
  if (pie.length > 60 || /\{\{/.test(pie)) throw falla("pie_plantilla");
  if (/^\{\{|\}\}[\s.!?]*$/.test(texto)) throw falla("borde_plantilla");
  if (datos.some((k) => !/^[a-z][a-z_]*$/.test(k))) throw falla("dato_plantilla");
  const ej = datos.map((k) => ({ param_name: k, example: String(b.ejemplos?.[k] || "").trim().slice(0, 100) }));
  if (ej.some((e) => !e.example)) throw falla("faltan_datos");
  const j = await meta(env, `/${env.WA_CUENTA}/message_templates`, { metodo: "POST", cuerpo: { name: nombre, language: "es_AR", category: b.tipo === "MARKETING" ? "MARKETING" : "UTILITY", ...(datos.length ? { parameter_format: "named" } : {}),
    components: [{ type: "BODY", text: texto, ...(datos.length ? { example: { body_text_named_params: ej } } : {}) }, ...(pie ? [{ type: "FOOTER", text: pie }] : [])] } });
  return { nombre, estado: j.status || "PENDING", tipo: j.category || "" };
}

/* Lo llama Meta: sin sesión, pero con firma */
export async function webhook(req, env) {
  env = limpio(env);
  const u = new URL(req.url), M = caja(env);
  if (req.method === "GET") {
    const { v } = await M({ op: "lee", k: "palabra" });
    return v && u.searchParams.get("hub.mode") === "subscribe" && u.searchParams.get("hub.verify_token") === v
      ? new Response(u.searchParams.get("hub.challenge") || "", { headers: { "Content-Type": "text/plain" } }) : new Response("no", { status: 403 });
  }
  if (req.method !== "POST") return new Response("no", { status: 405 });
  if (!env.META_APP_SECRET) return new Response("falta configurar", { status: 503 });
  const crudo = await req.arrayBuffer();
  if (crudo.byteLength > 4e6 || !(await firmaBuena(env.META_APP_SECRET, crudo, req.headers.get("X-Hub-Signature-256")))) return new Response("no", { status: 403 });
  let d = {}; try { d = JSON.parse(new TextDecoder().decode(crudo)); } catch { return new Response("no", { status: 400 }); }
  const msjs = [], estados = [];
  for (const e of d.entry || []) for (const c of e.changes || []) {
    if (c.field !== "messages") continue;
    const v = c.value || {}, linea = v.metadata?.phone_number_id || "";
    const nom = Object.fromEntries((v.contacts || []).map((k) => [k.wa_id, k.profile?.name || ""]));
    for (const m of v.messages || []) if (m.id && m.from) msjs.push({ id: m.id, linea, tel: m.from, nombre: (nom[m.from] || "").slice(0, 120), texto: textoDe(m).slice(0, 5000), ts: +m.timestamp * 1000 || Date.now() });
    for (const s of v.statuses || []) estados.push({ id: s.id, linea, estado: s.status, error: s.errors?.[0]?.title || "", cat: s.pricing?.category || "", paga: s.pricing?.billable });
  }
  if (msjs.length || estados.length) await M({ op: "guarda", msjs, estados });
  return new Response("ok");
}

/* Lo llaman los directores: index.js ya revisó la sesión */
export async function panel(ruta, req, env, cuerpo) {
  env = limpio(env);
  const M = caja(env), linea = env.WA_NUMERO, metodo = req.method, u = new URL(req.url);
  const tel = (v) => { const t = String(v || "").replace(/\D/g, ""); if (t.length < 8 || t.length > 15) throw falla("telefono"); return t; };
  if (ruta === "/wa/estado" && metodo === "GET") {
    const o = { secreto: !!env.META_APP_SECRET, token: !!env.META_TOKEN,
      // Solo si tienen la forma que usa Meta, nunca el valor: sirve para saber cuál se pegó mal.
      forma: { secreto: /^[0-9a-f]{32}$/.test(env.META_APP_SECRET), token: /^EAA[0-9A-Za-z]{40,}$/.test(env.META_TOKEN), cruzadas: /^EAA/.test(env.META_APP_SECRET) }, conectado: (await M({ op: "lee", k: "conectado" })).v };
    if (o.token) try { const n = await meta(env, `/${linea}?fields=display_phone_number,verified_name,quality_rating`); o.numero = n.display_phone_number; o.nombre = n.verified_name; } catch (e) { o.falla = e.message; }
    return o;
  }
  if (ruta === "/wa/conectar" && metodo === "POST") {
    if (!env.META_APP_SECRET || !env.META_TOKEN) throw falla("faltan_claves", 503);
    const palabra = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, "");  // 64 letras: el máximo de Meta
    await M({ op: "pone", k: "palabra", v: palabra });
    await meta(env, `/${env.WA_APP}/subscriptions`, { metodo: "POST", form: { object: "whatsapp_business_account", callback_url: u.origin + "/meta", verify_token: palabra, fields: "messages", access_token: env.WA_APP + "|" + env.META_APP_SECRET } });
    await meta(env, `/${env.WA_CUENTA}/subscribed_apps`, { metodo: "POST" });
    const v = new Date().toISOString(); await M({ op: "pone", k: "conectado", v });
    return { conectado: v };
  }
  if (ruta === "/wa/plantillas" && metodo === "GET") return { plantillas: await plantillas(env) };
  if (ruta === "/wa/plantilla" && metodo === "POST") return creaPlantilla(env, cuerpo);
  if (ruta === "/wa/plantilla-borrar" && metodo === "POST") {
    if (!/^[a-z0-9_]{1,512}$/.test(cuerpo.nombre || "")) throw falla("nombre_plantilla");
    await meta(env, `/${env.WA_CUENTA}/message_templates?name=${cuerpo.nombre}`, { metodo: "DELETE" });
    return { ok: 1 };
  }
  if (ruta === "/wa/borrar" && metodo === "POST") return M({ op: "borra", linea, tel: tel(cuerpo.tel) });
  /* La bandeja de la plataforma: lo mismo, más lo que anota el equipo */
  const quien = cuerpo?.quien === "adri" ? "adri" : "guido", corta = (v, n) => String(v ?? "").trim().slice(0, n);
  if (ruta === "/wa/bandeja" && metodo === "GET") return M({ op: "bandeja", linea });
  if (ruta === "/wa/ajustes" && metodo === "POST") { const v = JSON.stringify(cuerpo.v || {}); if (v.length > 19000) throw falla("muy_largo", 413); return M({ op: "pone", k: "bandeja:" + linea, v }); }
  if (ruta === "/wa/ficha" && metodo === "POST") {
    const FI = { w: 40, st: 20, g: 40, et: 0, val: 0, tags: [], fav: 1, opt: 1, mail: 120, city: 80, src: 40 }, cambios = {};
    for (const [k, f] of Object.entries(FI)) if (Object.hasOwn(cuerpo.cambios || {}, k)) { const v = cuerpo.cambios[k]; cambios[k] = Array.isArray(f) ? (Array.isArray(v) ? v : []).slice(0, 30).map((x) => corta(x, 40)).filter(Boolean) : f === 0 ? Math.max(0, Math.min(+v || 0, 1e12)) : f === 1 ? !!v : v === null ? null : corta(v, f); }
    return Object.keys(cambios).length ? M({ op: "ficha", linea, tel: tel(cuerpo.tel), cambios, quien }) : { ok: 1 };
  }
  if (ruta === "/wa/nota" && metodo === "POST") { const texto = corta(cuerpo.texto, 4000); if (!texto) throw falla("vacio"); return M({ op: "nota", linea, tel: tel(cuerpo.tel), k: cuerpo.k === "e" ? "e" : "n", texto, quien, ts: Date.now() }); }
  if (ruta === "/wa/contacto" && metodo === "POST") { const nombre = corta(cuerpo.nombre, 120); if (!nombre) throw falla("vacio"); return M({ op: "contacto", linea, tel: tel(cuerpo.tel), nombre }); }
  if (ruta === "/wa/chats" && metodo === "GET") return M({ op: "chats", linea });
  if (ruta === "/wa/chat" && metodo === "GET") return M({ op: "chat", linea, tel: tel(u.searchParams.get("tel")) });
  if (ruta === "/wa/leido" && metodo === "POST") return M({ op: "leido", linea, tel: tel(cuerpo.tel), ts: Math.min(+cuerpo.ts || 0, Date.now() + 3e5) });
  if (ruta === "/wa/enviar" && metodo === "POST") {
    if (!env.META_TOKEN) throw falla("faltan_claves", 503);
    const para = tel(cuerpo.tel);
    let texto = String(cuerpo.texto || "").trim().slice(0, 4000), envio = { type: "text", text: { body: texto } };
    if (cuerpo.plantilla) {
      const p = (await plantillas(env)).find((x) => x.nombre === cuerpo.plantilla && x.idioma === cuerpo.idioma && x.estado === "APPROVED" && x.simple);
      if (!p) throw falla("sin_plantilla", 404);
      const v = Object.fromEntries(p.datos.map((k) => [k, String(cuerpo.valores?.[k] || "").replace(/\s+/g, " ").trim().slice(0, 300)]));
      if (p.datos.some((k) => !v[k])) throw falla("faltan_datos");
      ({ envio, texto } = armar(p, v));
    } else {
      if (!texto) throw falla("vacio");
      // Regla de WhatsApp: texto libre solo dentro de las 24 h desde el último mensaje de la persona.
      if (Date.now() - (await M({ op: "ultima", linea, tel: para })).ultima > DIA) throw falla("ventana", 409);
    }
    const r = await despacha(env, M, linea, para, envio), ts = Date.now();
    await M({ op: "guarda", msjs: [{ ...r, linea, yo: 1, quien, texto, ts, estado: "" }] });
    return { ...r, ts };
  }
  /* Difusiones y reportes */
  if (ruta === "/wa/difusiones" && metodo === "GET") return M({ op: "difusiones", linea });
  if (ruta === "/wa/difundir" && metodo === "POST") {
    const nombre = corta(cuerpo.nombre, 80); if (!nombre) throw falla("vacio");
    const p = (await plantillas(env)).find((x) => x.nombre === cuerpo.plantilla && x.idioma === cuerpo.idioma && x.estado === "APPROVED" && x.simple); if (!p) throw falla("sin_plantilla", 404);
    const valores = Object.fromEntries(p.datos.map((k) => { const o = cuerpo.valores?.[k] || {}; return [k, { t: ["nombre", "ciudad"].includes(o.t) ? o.t : "fijo", v: corta(o.v, 300) }]; }));
    if (p.datos.some((k) => valores[k].t === "fijo" && !valores[k].v)) throw falla("faltan_datos");
    const tels = (Array.isArray(cuerpo.tels) ? cuerpo.tels : []).map((t) => String(t).replace(/\D/g, "")).filter((t) => t.length >= 8 && t.length <= 15), cuando = +cuerpo.cuando || Date.now();
    if (cuando > Date.now() + 366 * DIA) throw falla("fecha");
    const r = await M({ op: "difunde", linea, nombre, plantilla: p, valores, tels, audiencia: corta(cuerpo.audiencia, 200), equipo: corta(cuerpo.equipo, 40), cuando: Math.max(cuando, Date.now()), quien });
    if (r.error) throw falla(r.error); return r;
  }
  if (ruta === "/wa/difusion" && metodo === "POST") { const r = await M({ op: "difcambia", linea, id: +cuerpo.id || 0, a: cuerpo.a }); if (r.error) throw falla(r.error, 404); return r; }
  if (ruta === "/wa/grupo" && metodo === "GET") return M({ op: "grupo", linea, id: +u.searchParams.get("id") || 0, cual: u.searchParams.get("cual") });
  if (ruta === "/wa/reporte" && metodo === "GET") return M({ op: "reporte", linea, dias: [7, 30, 90].includes(+u.searchParams.get("dias")) ? +u.searchParams.get("dias") : 7 });
  throw falla("no_existe", 404);
}
