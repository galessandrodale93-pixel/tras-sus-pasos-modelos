// WhatsApp de Candlestick: Meta entrega acá los mensajes (firmados) y los directores los leen y contestan desde el panel.
// Secretos en Cloudflare, nunca en este repo: META_APP_SECRET (clave secreta de la app) y META_TOKEN (token del usuario del sistema).
import { Motor, tablas, armar } from "./motor.js";
import { js, llano } from "./comun.js";
import { urlBuena } from "./bots.js";
import { atiende, sugiere, pregunta } from "./ia.js";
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
  if (m.type === "interactive" && m.interactive?.nfm_reply) return "Completó el formulario";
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
    this.motor = new Motor({ sql: this.sql, env: this.env, espera: (p) => st.waitUntil(p.catch((e) => console.error("fondo", e.message))), plantillas: () => plantillas(this.env), manda: (linea, tel, envio) => despacha(this.env, M, linea, tel, envio),
      despierta: async (ts) => { const a = await st.storage.getAlarm(); if (!a || ts < a) await st.storage.setAlarm(Math.max(ts, Date.now() + 200)); } });
  }
  async alarm() { await this.motor.pasa(); }
  async fetch(req) { try { return Response.json(await this.op(await req.json())); } catch (e) { if (!e?.wa) throw e; return Response.json({ falla: e.message, codigo: e.wa, extra: e.extra }); } }
  async op(b) {
    const q = (s, ...a) => [...this.sql.exec(s, ...a)], X = this.motor;
    const R = (o) => o;
    if (b.op === "lee") return R({ v: q("SELECT v FROM dato WHERE k=?", b.k)[0]?.v || "" });
    if (b.op === "pone") { q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", b.k, b.v); return R({ ok: 1 }); }
    if (b.op === "guarda") {
      const nuevos = [];
      for (const m of b.msjs) {
        if (!m.yo && !q("SELECT 1 FROM msj WHERE id=?", m.id).length) nuevos.push({ ...m, primera: !q("SELECT 1 FROM msj WHERE linea=? AND tel=? AND yo=0 LIMIT 1", m.linea, m.tel).length });
        // Escribió una persona del equipo: el bot y la IA le dejan el chat.
        if (m.yo && /^(guido|adri)$/.test(m.quien)) X.paraBot(m.linea, m.tel);
        if (m.yo) X.gancho(m.linea, "Mensaje enviado", m.tel, { mensaje: m.texto, mensaje_id: m.id, quien: m.quien || "" });
        q("INSERT OR IGNORE INTO msj VALUES (?,?,?,?,?,?,?,?,?)", m.id, m.linea, m.tel, m.yo ? 1 : 0, m.quien || "", m.texto, m.ts, m.estado || "", "");
        q("INSERT INTO gente (linea, tel, nombre) VALUES (?,?,?) ON CONFLICT(linea, tel) DO UPDATE SET nombre=CASE WHEN excluded.nombre='' THEN nombre ELSE excluded.nombre END", m.linea, m.tel, m.nombre || "");
      }
      // Los avisos de Meta pueden llegar desordenados: "leído" no vuelve a "entregado".
      const o = { sent: 1, delivered: 2, read: 3, failed: 4 };
      for (const e of b.estados || []) { const a = q("SELECT estado, tel FROM msj WHERE id=?", e.id)[0]; if (a && (o[e.estado] || 0) > (o[a.estado] || 0)) { q("UPDATE msj SET estado=?, error=? WHERE id=?", e.estado, e.error || "", e.id); if (o[e.estado] > 1) X.gancho(e.linea || "", ["Mensaje entregado", "Mensaje leído", "Mensaje no entregado"][o[e.estado] - 2], a.tel, { mensaje_id: e.id, ...(e.error ? { motivo: e.error } : {}) }); } if (e.cat && (o[e.estado] === 2 || o[e.estado] === 3)) q("INSERT OR IGNORE INTO cobro VALUES (?,?,?,?,?)", e.id, e.linea || "", e.cat, e.paga ? 1 : 0, Date.now()); }
      // Lo automático corre después de guardar: si falla, el mensaje igual quedó.
      for (const m of nuevos) try { await X.llega(m); } catch (e) { console.error("auto", e.message); }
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
    const nuevoId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    if (b.op === "cosas") return R(Object.fromEntries(COSAS.map((k) => [k, X.cosas(b.linea, k)])));
    if (b.op === "cosa") {
      if (b.k === "ped" && b.v) { const a = q("SELECT v FROM cosa WHERE linea=? AND k='ped' AND id=?", b.linea, b.id)[0], n = js(b.v, {}); if (!a || js(a.v, {}).st !== n.st) X.gancho(b.linea, a ? "Pedido actualizado" : "Pedido creado", n.tel || "", { pedido: { id: b.id, ...n } }); }
      if (b.v === null) { q("DELETE FROM cosa WHERE linea=? AND k=? AND id=?", b.linea, b.k, b.id); if (b.k === "agente") q("DELETE FROM fuente WHERE linea=? AND agente=?", b.linea, b.id); }
      else q("INSERT INTO cosa VALUES (?,?,?,?,?) ON CONFLICT(linea, k, id) DO UPDATE SET v=excluded.v, ts=excluded.ts", b.linea, b.k, b.id, b.v, Date.now());
      const rev = nuevoId(); q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", "rev:" + b.linea, rev); return R({ rev });
    }
    if (b.op === "botinicia") { const t = X.cosas(b.linea, "bot").find((x) => x.id === b.id); if (!t?.on || !t.pub) return R({ error: "sin_bot" }); await X.iniciaBot(b.linea, b.tel, t); return R({ ok: 1 }); }
    if (b.op === "fuentes") return R({ fuentes: q("SELECT id, nombre, LENGTH(texto) AS largo, ts FROM fuente WHERE linea=? AND agente=? ORDER BY ts", b.linea, b.agente) });
    if (b.op === "fuente") {
      if (b.borra) { q("DELETE FROM fuente WHERE linea=? AND id=?", b.linea, b.borra); return R({ ok: 1 }); }
      if (q("SELECT COALESCE(SUM(LENGTH(texto)),0) AS n FROM fuente WHERE linea=? AND agente=?", b.linea, b.agente)[0].n + b.texto.length > 120000) return R({ error: "fuente_larga" });
      q("INSERT INTO fuente VALUES (?,?,?,?,?,?)", nuevoId(), b.linea, b.agente, b.nombre, b.texto, Date.now()); return R({ ok: 1 });
    }
    if (b.op === "probar") {
      const ag = X.cosas(b.linea, "agente").find((a) => a.id === b.id); if (!ag) return R({ error: "no_existe" });
      return R(await atiende(this.env, { ...X.contexto(b.linea, ag), historia: b.mensajes, contacto: { nombre: "", et: 0, tags: [] }, quien: b.quien }));
    }
    if (b.op === "sugerir") { const ag = X.agentePuerta(b.linea) || X.cosas(b.linea, "agente")[0]; return R(await sugiere(this.env, { modo: b.modo, borrador: b.texto, historia: b.tel ? X.charla(b.linea, b.tel, 24) : "", org: X.cfg(b.linea).cu?.n || "Candlestick", quien: b.quien, fuentes: ag ? X.fuentes(b.linea, ag.id).slice(0, 40000) : "" })); }
    if (b.op === "analizar") return R(await X.analizar(b.linea, b.tel, b.quien));
    if (b.op === "analisis") return R(js(q("SELECT v FROM analisis WHERE linea=? AND tel=?", b.linea, b.tel)[0]?.v, {}));
    if (b.op === "preguntar") {
      const cfg = X.cfg(b.linea), hace = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 60 ? m + " min" : m < 1440 ? Math.round(m / 60) + " h" : Math.round(m / 1440) + " días"; }, s = (a) => a.reduce((x, y) => x + y, 0), r7 = X.reporte(b.linea, 7), v = Object.fromEntries(q("SELECT k, n FROM veces WHERE linea=?", b.linea).map((x) => [x.k, x.n]));
      const g = q("SELECT g.tel, g.nombre, m.texto, m.yo, m.ts FROM gente g LEFT JOIN msj m ON m.id=(SELECT id FROM msj z WHERE z.linea=g.linea AND z.tel=g.tel ORDER BY z.ts DESC, z.rowid DESC LIMIT 1) WHERE g.linea=? ORDER BY COALESCE(m.ts,0) DESC LIMIT 300", b.linea);
      const datos = ["Contactos (teléfono | nombre | estado | etapa | responsable | etiquetas | valor en pesos | último mensaje):", ...g.map((c) => { const f = X.ficha(b.linea, c.tel); return `${c.tel} | ${c.nombre} | ${f.st} | ${(cfg.stg || [])[f.et] || ""} | ${f.w || "sin asignar"} | ${f.tags.join(", ") || "-"} | ${f.val || 0} | ${c.ts ? `${c.yo ? "del equipo" : "de la persona, espera respuesta"}, hace ${hace(c.ts)}: ${String(c.texto).slice(0, 140).replace(/\s+/g, " ")}` : "sin mensajes"}`; }),
        "Difusiones:", ...X.lista(b.linea).slice(0, 20).map((d) => `${d.nombre} | ${d.estado} | ${d.total} contactos | enviados ${d.n[0]}, entregados ${d.n[1]}, leídos ${d.n[2]}, respondieron ${d.n[3]}`),
        `Últimos 7 días: ${s(r7.rec)} charlas recibidas, ${s(r7.env)} mensajes enviados, ${s(r7.res)} chats resueltos.`, ...r7.equipo.map((p) => `${p.quien}: ${p.env} mensajes, ${p.chats} personas, ${p.res} resueltos`),
        "Reglas:", ...(cfg.rules || []).map((x) => `${x.n} | ${x.on ? "activa" : "apagada"} | ${x.tr} | se ejecutó ${v["r:" + x.id] || 0} veces`), "Bots:", ...X.cosas(b.linea, "bot").map((x) => `${x.n} | ${x.on ? "activo" : "pausado"}`), "Agentes de IA:", ...X.cosas(b.linea, "agente").map((x) => `${x.n} | ${x.on ? "atiende los chats sin responsable" : "en pausa"}`)].join("\n");
      return R(await pregunta(this.env, { mensajes: b.mensajes, datos, quien: b.quien, tags: cfg.tags || [], etapas: cfg.stg || [], equipo: cfg.equipo || ["Guido", "Adri"], estados: ["Nuevo", "Abierto", "Pendiente", "Resuelto"] }));
    }
    if (b.op === "visto") { q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", `visto:${b.linea}:${b.quien}`, String(Date.now())); return R({ ok: 1 }); }
    if (b.op === "usos") return R(X.usos(b.linea, b.dias));
    if (b.op === "ganchos") return R({ ganchos: q("SELECT id, url, ev, prendido, fallas, ultimo FROM gancho WHERE linea=? ORDER BY rowid", b.linea).map((g) => ({ ...g, ev: js(g.ev, []) })) });
    if (b.op === "gancho") {
      if (b.a === "crea") { if (q("SELECT COUNT(*) AS n FROM gancho WHERE linea=?", b.linea)[0].n >= 20) return R({ error: "muchos" }); const secreto = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, ""); q("INSERT INTO gancho (id, linea, url, ev, prendido, secreto) VALUES (?,?,?,?,1,?)", nuevoId(), b.linea, b.url, JSON.stringify(b.ev), secreto); return R({ secreto }); }
      if (b.a === "cambia") q("UPDATE gancho SET prendido=1-prendido, fallas=0 WHERE linea=? AND id=?", b.linea, b.id);
      if (b.a === "borra") q("DELETE FROM gancho WHERE linea=? AND id=?", b.linea, b.id);
      return R({ ok: 1 });
    }
    if (b.op === "claves") return R({ claves: q("SELECT h, nombre, permiso, ts, usada FROM clave WHERE linea=? ORDER BY ts", b.linea) });
    if (b.op === "clave") { if (b.borra) q("DELETE FROM clave WHERE linea=? AND h=?", b.linea, b.borra); else { if (q("SELECT COUNT(*) AS n FROM clave WHERE linea=?", b.linea)[0].n >= 20) return R({ error: "muchos" }); q("INSERT INTO clave VALUES (?,?,?,?,?,0)", b.h, b.linea, b.nombre, b.permiso, Date.now()); } return R({ ok: 1 }); }
    if (b.op === "abre") { const c = q("SELECT linea, nombre, permiso FROM clave WHERE h=?", b.h)[0]; if (!c) return R({}); q("UPDATE clave SET usada=? WHERE h=?", Date.now(), b.h); const k = "u:" + b.h.slice(0, 20) + ":" + Math.floor(Date.now() / 6e4); X.suma("api", k); const n = q("SELECT n FROM veces WHERE linea='api' AND k=?", k)[0].n; if (n === 1) q("DELETE FROM veces WHERE linea='api' AND k!=?", k); return R({ ...c, mucho: n > 120 }); }
    if (b.op === "contactos") return R({ contactos: q("SELECT tel, nombre FROM gente WHERE linea=? ORDER BY rowid DESC LIMIT 1000", b.linea).filter((g) => !b.q || (llano(g.nombre) + " " + g.tel).includes(llano(b.q))).slice(0, 200).map((g) => X.para(b.linea, g.tel)) });
    if (b.op === "respuestas") return R({ respuestas: q("SELECT r.id, r.form, r.tel, r.v, r.ts, g.nombre FROM respuesta r LEFT JOIN gente g ON g.linea=r.linea AND g.tel=r.tel WHERE r.linea=? ORDER BY r.ts DESC LIMIT 500", b.linea).map((x) => ({ ...x, v: js(x.v, {}) })) });
    if (b.op === "formenvia") { const f = X.cosas(b.linea, "form").find((x) => x.id === b.id); if (!f?.meta) return R({ error: "no_existe" }); if (!X.abierta(b.linea, b.tel)) return R({ error: "ventana" }); await X.mandaForm(b.linea, b.tel, f, b.quien); return R({ ok: 1 }); }
    if (b.op === "secsuma") { const s = X.cosas(b.linea, "sec").find((x) => x.id === b.id); if (!s?.on) return R({ error: "sin_sec" }); let n = 0; for (const t of b.tels) if (X.ficha(b.linea, t).opt !== false && q("SELECT 1 FROM gente WHERE linea=? AND tel=?", b.linea, t).length) { await X.entraSec(b.linea, t, s); n++; } return R({ n }); }
    if (b.op === "bandeja") await X.proximoTic(b.linea);
    if (b.op === "bandeja") return R({ rev: q("SELECT v FROM dato WHERE k=?", "rev:" + b.linea)[0]?.v || "0", avisos: q("SELECT id, texto, tel, ts FROM aviso WHERE linea=? ORDER BY id DESC LIMIT 30", b.linea), visto: +q("SELECT v FROM dato WHERE k=?", `visto:${b.linea}:${b.quien}`)[0]?.v || 0, veces: Object.fromEntries(q("SELECT k, n FROM veces WHERE linea=?", b.linea).map((x) => [x.k, x.n])), ajustes: q("SELECT v FROM dato WHERE k=?", "bandeja:" + b.linea)[0]?.v || "", chats: q("SELECT g.tel, g.nombre, f.v AS ficha, m.texto, m.yo, m.ts, m.estado, (SELECT MAX(ts) FROM msj x WHERE x.linea=g.linea AND x.tel=g.tel AND x.yo=0) AS ultima, (SELECT COUNT(*) FROM msj n WHERE n.linea=g.linea AND n.tel=g.tel AND n.yo=0 AND n.ts>g.leido) AS nuevos, (SELECT COUNT(*) FROM nota t WHERE t.linea=g.linea AND t.tel=g.tel) AS notas FROM gente g LEFT JOIN ficha f ON f.linea=g.linea AND f.tel=g.tel LEFT JOIN msj m ON m.id=(SELECT id FROM msj z WHERE z.linea=g.linea AND z.tel=g.tel ORDER BY z.ts DESC, z.rowid DESC LIMIT 1) WHERE g.linea=? ORDER BY COALESCE(m.ts,0) DESC LIMIT 500", b.linea) });
    if (b.op === "ficha") {
      // Se guarda solo lo que cambió, para que dos personas a la vez no se pisen.
      if (/^(Guido|Adri)$/.test(b.cambios.w || "")) X.paraBot(b.linea, b.tel);
      await X.cambia(b.linea, b.tel, b.cambios, b.quien);
      // Le devolvieron el chat a la IA y la persona espera respuesta: contesta ya.
      if (b.cambios.w === "Agente de IA") await X.cita(Date.now() + 500, "ia", b.linea, b.tel, {});
      return R({ ok: 1 });
    }
    if (b.op === "nota") { q("INSERT INTO nota (linea, tel, k, texto, quien, ts) VALUES (?,?,?,?,?,?)", b.linea, b.tel, b.k, b.texto, b.quien, b.ts); return R({ ok: 1 }); }
    if (b.op === "contacto") { q("INSERT INTO gente (linea, tel, nombre) VALUES (?,?,?) ON CONFLICT(linea, tel) DO UPDATE SET nombre=CASE WHEN excluded.nombre='' THEN nombre ELSE excluded.nombre END", b.linea, b.tel, b.nombre); return R({ ok: 1 }); }
    if (b.op === "chat") return R({ notas: q("SELECT k, texto, quien, ts FROM (SELECT * FROM nota WHERE linea=? AND tel=? ORDER BY ts DESC LIMIT 200) ORDER BY ts", b.linea, b.tel), msjs: q("SELECT * FROM (SELECT id, yo, quien, texto, ts, estado, error, rowid AS r FROM msj WHERE linea=? AND tel=? ORDER BY ts DESC, rowid DESC LIMIT 200) ORDER BY ts, r", b.linea, b.tel), ultima: this.ultima(b), nombre: q("SELECT nombre FROM gente WHERE linea=? AND tel=?", b.linea, b.tel)[0]?.nombre || "" });
    if (b.op === "ultima") return R({ ultima: this.ultima(b) });
    if (b.op === "leido") { q("UPDATE gente SET leido=MAX(leido,?) WHERE linea=? AND tel=?", b.ts, b.linea, b.tel); return R({ ok: 1 }); }
    if (b.op === "borra") { q("DELETE FROM msj WHERE linea=? AND tel=?", b.linea, b.tel); q("DELETE FROM dato WHERE k=?", `su:${b.linea}:${b.tel}`); q("DELETE FROM envio WHERE tel=?", b.tel); for (const t of ["gente", "ficha", "nota", "corre", "cita", "uso", "aviso", "analisis", "respuesta", "anuncio", "agenda", "evento"]) q(`DELETE FROM ${t} WHERE linea=? AND tel=?`, b.linea, b.tel); return R({ ok: 1 }); }
    return R({});
  }
  ultima(b) { return [...this.sql.exec("SELECT MAX(ts) AS t FROM msj WHERE linea=? AND tel=? AND yo=0", b.linea, b.tel)][0]?.t || 0; }
}
const COSAS = ["bot", "agente", "sec", "prod", "ped", "form", "atr"];
export const caja = (env) => { const s = env.MENSAJES.get(env.MENSAJES.idFromName("candlestick")); return async (b) => { const j = await (await s.fetch("https://m/", { method: "POST", body: JSON.stringify(b) })).json(); if (j?.falla) throw falla(j.falla, j.codigo, j.extra); return j; }; };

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
    for (const m of v.messages || []) if (m.id && m.from) msjs.push({ id: m.id, linea, tel: m.from, nombre: (nom[m.from] || "").slice(0, 120), texto: textoDe(m).slice(0, 5000), muda: m.type === "reaction", ...(m.interactive?.nfm_reply ? { form: js(m.interactive.nfm_reply.response_json, {}) } : {}), ...(m.referral?.source_id ? { anuncio: { id: String(m.referral.source_id).slice(0, 60), titulo: String(m.referral.headline || "").slice(0, 200), url: String(m.referral.source_url || "").slice(0, 300) } } : {}), ts: +m.timestamp * 1000 || Date.now() });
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
  const quien = cuerpo?.api ? "api" : cuerpo?.quien === "adri" ? "adri" : "guido", corta = (v, n) => String(v ?? "").trim().slice(0, n);
  if (ruta === "/wa/bandeja" && metodo === "GET") return M({ op: "bandeja", linea, quien: u.searchParams.get("quien") === "adri" ? "adri" : "guido" });
  if (ruta === "/wa/ajustes" && metodo === "POST") { const v = JSON.stringify(cuerpo.v || {}); if (v.length > 19000) throw falla("muy_largo", 413); return M({ op: "pone", k: "bandeja:" + linea, v }); }
  if (ruta === "/wa/ficha" && metodo === "POST") {
    const FI = { w: 40, st: 20, g: 40, et: 0, val: 0, tags: [], fav: 1, opt: 1, mail: 120, city: 80, src: 40 }, cambios = {};
    if (cuerpo.cambios?.at && typeof cuerpo.cambios.at === "object") cambios.at = Object.fromEntries(Object.entries(cuerpo.cambios.at).slice(0, 40).filter(([k]) => /^[a-z0-9_]{1,40}$/.test(k)).map(([k, v]) => [k, corta(v, 200)]));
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
  /* Bots, agentes, comercio, secuencias y formularios: cada cosa se guarda por separado */
  const id = (v) => { if (!/^[\w-]{1,40}$/.test(v || "")) throw falla("no_existe", 404); return v; }, bien = (r) => { if (r.error) throw falla(r.error, r.error === "ventana" ? 409 : 400); return r; };
  const charla = (l) => { const o = []; for (const m of (Array.isArray(l) ? l : []).slice(-14)) { const role = m.yo ? "user" : "assistant", content = corta(m.t, 3000); if (!content || (!o.length && !m.yo)) continue; const z = o.at(-1); if (z?.role === role) z.content += "\n" + content; else o.push({ role, content }); } if (o.at(-1)?.role !== "user") throw falla("vacio"); return o; };
  if (ruta === "/wa/cosas" && metodo === "GET") return M({ op: "cosas", linea });
  if (ruta === "/wa/cosa" && metodo === "POST") {
    if (!COSAS.includes(cuerpo.k)) throw falla("no_existe", 404);
    const v = cuerpo.v === null ? null : JSON.stringify(cuerpo.v || {}); if (v && v.length > 150000) throw falla("muy_largo", 413);
    return M({ op: "cosa", linea, k: cuerpo.k, id: id(cuerpo.id), v });
  }
  if (ruta === "/wa/bot-iniciar" && metodo === "POST") return bien(await M({ op: "botinicia", linea, tel: tel(cuerpo.tel), id: id(cuerpo.id) }));
  if (ruta === "/wa/fuentes" && metodo === "GET") return M({ op: "fuentes", linea, agente: id(u.searchParams.get("agente")) });
  if (ruta === "/wa/fuente" && metodo === "POST") {
    if (cuerpo.borra) return M({ op: "fuente", linea, borra: id(cuerpo.borra) });
    let nombre = corta(cuerpo.nombre, 120), texto = corta(cuerpo.texto, 100000);
    if (cuerpo.url) { const d = /^https?:/i.test(cuerpo.url) ? String(cuerpo.url).replace(/^http:/i, "https:") : "https://" + String(cuerpo.url).trim(); let l; try { l = urlBuena(d); } catch { throw falla("url"); } texto = await leeWeb(l); nombre = l.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "").slice(0, 120); }
    if (texto.length < 20) throw falla("fuente_vacia"); return bien(await M({ op: "fuente", linea, agente: id(cuerpo.agente), nombre: nombre || "Texto", texto: texto.slice(0, 60000) }));
  }
  if (ruta === "/wa/agente-probar" && metodo === "POST") return bien(await M({ op: "probar", linea, id: id(cuerpo.id), mensajes: charla(cuerpo.mensajes), quien }));
  if (ruta === "/wa/sugerir" && metodo === "POST") return M({ op: "sugerir", linea, tel: cuerpo.tel ? tel(cuerpo.tel) : "", modo: corta(cuerpo.modo, 3), texto: corta(cuerpo.texto, 3000), quien });
  if (ruta === "/wa/analizar" && metodo === "POST") return bien(await M({ op: "analizar", linea, tel: tel(cuerpo.tel), quien }));
  if (ruta === "/wa/analisis" && metodo === "GET") return M({ op: "analisis", linea, tel: tel(u.searchParams.get("tel")) });
  if (ruta === "/wa/preguntar" && metodo === "POST") return M({ op: "preguntar", linea, mensajes: charla(cuerpo.mensajes), quien });
  if (ruta === "/wa/visto" && metodo === "POST") return M({ op: "visto", linea, quien });
  if (ruta === "/wa/usos" && metodo === "GET") return M({ op: "usos", linea, dias: [7, 30, 90].includes(+u.searchParams.get("dias")) ? +u.searchParams.get("dias") : 30 });
  if (ruta === "/wa/ganchos" && metodo === "GET") return M({ op: "ganchos", linea });
  if (ruta === "/wa/gancho" && metodo === "POST") {
    if (cuerpo.a !== "crea") return M({ op: "gancho", linea, a: cuerpo.a, id: id(cuerpo.id) });
    let l; try { l = urlBuena(cuerpo.url); } catch { throw falla("url"); }
    const ev = (Array.isArray(cuerpo.ev) ? cuerpo.ev : []).filter((e) => EVENTOS.includes(e)); if (!ev.length) throw falla("faltan_datos"); return bien(await M({ op: "gancho", linea, a: "crea", url: l, ev }));
  }
  if (ruta === "/wa/claves" && metodo === "GET") return M({ op: "claves", linea });
  if (ruta === "/wa/clave" && metodo === "POST") {
    if (cuerpo.borra) return M({ op: "clave", linea, borra: String(cuerpo.borra).slice(0, 64) });
    const nombre = corta(cuerpo.nombre, 60), permiso = (Array.isArray(cuerpo.permiso) ? cuerpo.permiso : []).filter((x) => PERMISOS.includes(x)).join(","); if (!nombre) throw falla("vacio"); if (!permiso) throw falla("faltan_datos");
    // Se muestra una sola vez: acá queda solo su huella.
    const clave = "cs_" + (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, "").slice(0, 44); bien(await M({ op: "clave", linea, h: await huella(clave), nombre, permiso })); return { clave };
  }
  if (ruta === "/wa/formulario" && metodo === "POST") {
    const f = (await M({ op: "cosas", linea })).form.find((x) => x.id === cuerpo.id); if (!f) throw falla("no_existe", 404);
    const c = (f.c || []).slice(0, 12); if (!corta(f.n, 60) || !c.length || c.some((x) => !corta(x.n, 30))) throw falla("faltan_datos");
    const campo = (x, i) => { const b = { name: "c" + i, label: corta(x.n, x.t === "Opciones" ? 30 : 20), required: !x.op }; return x.t === "Texto largo" ? { type: "TextArea", ...b } : x.t === "Fecha" ? { type: "DatePicker", ...b } : x.t === "Opciones" ? { type: "Dropdown", ...b, "data-source": String(x.l || "").split(",").map((t) => t.trim().slice(0, 30)).filter(Boolean).slice(0, 50).map((t) => ({ id: t, title: t })) } : { type: "TextInput", ...b, "input-type": { Correo: "email", Número: "number", Teléfono: "phone" }[x.t] || "text" }; };
    if (c.some((x) => x.t === "Opciones" && !String(x.l || "").split(",").some((t) => t.trim()))) throw falla("faltan_opciones");
    const j = await meta(env, `/${env.WA_CUENTA}/flows`, { metodo: "POST", cuerpo: { name: corta(f.n, 50) + " " + Date.now().toString(36), categories: ["LEAD_GENERATION"], publish: true, flow_json: JSON.stringify({ version: "7.3", screens: [{ id: "DATOS", title: corta(f.n, 30), terminal: true, success: true, data: {}, layout: { type: "SingleColumnLayout", children: [{ type: "Form", name: "datos", children: [...c.map(campo), { type: "Footer", label: "Enviar", "on-click-action": { name: "complete", payload: Object.fromEntries(c.map((_, i) => ["c" + i, "${form.c" + i + "}"])) } }] }] } }] }) } }).catch(async (e) => {
      // Meta lo crea y después no lo deja publicar: se borra el borrador que quedó y se explica.
      const n = /Flow ID:\s*(\d+)/.exec(e.extra?.detalle || "")?.[1]; if (!n) throw e;
      await meta(env, "/" + n, { metodo: "DELETE" }).catch(() => {}); throw falla("form_requisitos", 409);
    });
    if (j.validation_errors?.length) throw falla("meta", 502, { detalle: String(j.validation_errors[0].message || "").slice(0, 200) });
    const v = { ...f, meta: String(j.id) }; delete v.id; await M({ op: "cosa", linea, k: "form", id: f.id, v: JSON.stringify(v) }); return { meta: String(j.id) };
  }
  if (ruta === "/wa/form-enviar" && metodo === "POST") return bien(await M({ op: "formenvia", linea, tel: tel(cuerpo.tel), id: id(cuerpo.id), quien }));
  if (ruta === "/wa/respuestas" && metodo === "GET") return M({ op: "respuestas", linea });
  if (ruta === "/wa/sec-sumar" && metodo === "POST") return bien(await M({ op: "secsuma", linea, id: id(cuerpo.id), tels: (Array.isArray(cuerpo.tels) ? cuerpo.tels : []).slice(0, 500).map((t) => String(t).replace(/\D/g, "")) }));
  throw falla("no_existe", 404);
}
export const EVENTOS = ["Mensaje recibido", "Mensaje enviado", "Mensaje entregado", "Mensaje leído", "Mensaje no entregado", "Contacto creado", "Contacto actualizado", "Etiqueta agregada", "Etiqueta quitada", "Etapa cambiada", "Pidió la baja", "Chat asignado", "Estado cambiado", "Chat resuelto", "Pidió una persona", "Respondió una difusión", "Difusión terminada", "Bot iniciado", "Bot terminado", "Formulario completado", "Llegó desde un anuncio", "Pedido creado", "Pedido actualizado"];
export const PERMISOS = ["contactos:leer", "contactos:escribir", "mensajes:leer", "mensajes:enviar", "difusiones:leer", "reportes:leer", "comercio:leer", "comercio:escribir"];
export const huella = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", cod.encode(t)))].map((x) => x.toString(16).padStart(2, "0")).join("");
// Lee una página pública y se queda con el texto.
async function leeWeb(url) {
  let r; try { r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { "User-Agent": "CandlestickBot/1.0 (+https://www.somoscandlestick.com)", Accept: "text/html,text/plain" } }); } catch { throw falla("url_cerrada"); }
  if (!r.ok || !/text\/|json|xml/.test(r.headers.get("content-type") || "")) throw falla("url_cerrada");
  const t = (await r.text()).slice(0, 2e6), E = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ" };
  return t.replace(/<(script|style|noscript|svg|template|nav)[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<(br|\/p|\/div|\/li|\/h\d|\/tr|\/section)[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(+n, 0x10ffff))).replace(/&(\w+);/g, (m, k) => E[k] || " ").replace(/[ \t]+/g, " ").replace(/ *\n[\s]*/g, "\n").trim();
}
