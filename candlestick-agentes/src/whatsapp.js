// WhatsApp de Candlestick: Meta entrega acá los mensajes (firmados) y los directores los leen y contestan desde el panel.
// Secretos en Cloudflare, nunca en este repo: META_APP_SECRET (clave secreta de la app) y META_TOKEN (token del usuario del sistema).
import { Motor, tablas, armar } from "./motor.js";
import { js, llano, HUMANO, corre } from "./comun.js";
import { urlBuena } from "./bots.js";
import { atiende, sugiere, pregunta, traduce, armaSegmento, mejora } from "./ia.js";
import { puede, ve, ROLES } from "./gente.js";
import { paso, tablasPaso } from "./paso.js";
import { tablasWeb, opWeb, dominios } from "./web.js";
import { tablasInc, opInc } from "./incrusta.js";
import { tablasEspacio, opEspacio, conLlaves, envDe, conexion, base } from "./espacios.js";
import { tablasLlam, opLlam, suenan, llegaLlam, llamada, permisoLlam, PEDIDO, respondePermiso } from "./llamadas.js";
import { RED, despachaRed, gesto, subeRed, leeRed, bajaRed, quienEs, redes, conectaRed, conectadas } from "./redes.js";
import { tablasCorreo, opCorreo, conectaCorreo, revisaCorreo, cuenta, CASAS } from "./correo.js";
import { tablasPush, opPush, avisaPush, llavePush } from "./push.js";
import { tablasCnx, opCnx, conectores, cobra, libres, agendaT, importaProductos, pedidosDe, pasaCnx } from "./conectores.js";
import { habla, voces } from "./voz.js";
import { guardaArchivo, leeArchivo, borraArchivo, tipoDe, transcribe, TOPE_ARCHIVO } from "./archivo.js";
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
  if (m.type === "interactive" && m.interactive?.call_permission_reply) return respondePermiso(m.interactive.call_permission_reply);
  if (m.type === "interactive" && m.interactive?.nfm_reply) return "Completó el formulario";
  if (m.type === "interactive") return m.interactive?.button_reply?.title || m.interactive?.list_reply?.title || "Respondió un botón";
  if (m.type === "reaction") return m.reaction?.emoji ? "Reaccionó con " + m.reaction.emoji : "Sacó su reacción";
  const q = QUE[m.type] || "Mensaje que todavía no podemos mostrar", x = m[m.type] || {};
  return "[" + q + "]" + (x.caption || x.filename ? " " + (x.caption || x.filename) : "");
}

// Lo que hace falta para mostrar un archivo, una ubicación o un contacto dentro del chat.
export function mediaDe(m) {
  const x = m[m.type] || {}, c = (v, n) => String(v ?? "").slice(0, n);
  if (["image", "video", "audio", "document", "sticker"].includes(m.type) && x.id) return { k: m.type, id: c(x.id, 60), mime: c(x.mime_type, 80), nom: c(x.filename, 120), cap: c(x.caption, 1000), ...(x.voice ? { voz: 1 } : {}) };
  if (m.type === "location") return { k: "location", lat: +x.latitude || 0, lng: +x.longitude || 0, nom: c(x.name || x.address, 200) };
  if (m.type === "contacts") return { k: "contacts", l: (Array.isArray(m.contacts) ? m.contacts : []).slice(0, 10).map((p) => ({ n: c(p.name?.formatted_name, 100), t: c(p.phones?.[0]?.wa_id || p.phones?.[0]?.phone, 30) })) };
  return null;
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
    tablas(this.sql); tablasEspacio(this.sql); tablasLlam(this.sql); tablasWeb(this.sql); tablasInc(this.sql); tablasCorreo(this.sql); tablasPush(this.sql); tablasCnx(this.sql);
    const M = (b) => this.op(b);
    tablasPaso(this.sql); this.motor = new Motor({ sql: this.sql, env: this.env, espera: (p) => st.waitUntil(p.catch((e) => console.error("fondo", e.message))), plantillas: () => plantillas(this.env, M), manda: (linea, tel, envio) => despacha(this.env, M, linea, tel, envio),
      opm: M, afuera: { cnx: (linea, tel, v) => pasaCnx(this.env, M, this.motor, linea, tel, v), voz: (linea, tel, texto, voz, quien) => mandaVoz(this.env, M, linea, tel, texto, voz, quien), mail: (linea) => revisaCorreo(this.env, M, this.motor, this.linea()) },
      despierta: async (ts) => { const a = await st.storage.getAlarm(); if (!a || ts < a) await st.storage.setAlarm(Math.max(ts, Date.now() + 200)); } });
    st.blockConcurrencyWhile(() => this.llaves().catch((e) => console.error("llaves", e.message)));
  }
  // Si esta base es la de un cliente, trabaja con las llaves de ese cliente.
  async llaves() { const v = (k) => [...this.sql.exec("SELECT v FROM dato WHERE k=?", k)][0]?.v || "", e = v("esp"); if (e) Object.assign(this.env, await conLlaves(this.env, e, js(v("conexion"), {}))); }
  linea() { return this.env.LINEA || this.env.WA_NUMERO; }
  // Avisos en el celular: nunca frenan lo que se está haciendo.
  avisa(...a) { this.st.waitUntil(avisaPush(this.env, this.motor, ...a).catch((e) => console.error("push", e.message))); }
  async alarm() { await this.motor.pasa(); }
  async fetch(req) { try { return Response.json(await this.op(await req.json())); } catch (e) { if (!e?.wa) throw e; return Response.json({ falla: e.message, codigo: e.wa, extra: e.extra }); } }
  async op(b) {
    const q = (s, ...a) => [...this.sql.exec(s, ...a)], X = this.motor;
    const R = (o) => o, G = X.opGente(b) || opLlam(q, X, b) || opWeb(q, X, b) || opInc(q, X, b) || opEspacio(q, b) || opCorreo(q, X, { linea: this.linea(), ...b }) || opPush(q, X, b) || opCnx(q, X, b) || (/^propio/.test(b.op) && (await X.opAgente(b))); if (G && b.op === "llam-llega") this.avisa(b.linea, "llam", b.tel); if (G) return G;
    if (b.op === "nace") { q("INSERT OR REPLACE INTO dato VALUES ('esp',?)", b.esp); await this.llaves(); return R({ ok: 1 }); }
    if (b.op === "conexion") { q("INSERT INTO dato VALUES ('conexion',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", b.v); await this.llaves(); return R({ ok: 1 }); }
    if (b.op === "lee") return R({ v: q("SELECT v FROM dato WHERE k=?", b.k)[0]?.v || "" });
    if (b.op === "pone") { q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", b.k, b.v); return R({ ok: 1 }); }
    if (b.op === "alerta") { this.avisa(this.linea(), b.ev === "solicitud" ? "solicitud" : "alerta", "", b.texto); return R({ ok: 1 }); }
    if (b.op === "nombrede") return R({ n: q("SELECT nombre FROM gente WHERE linea=? AND tel=?", b.linea, b.tel)[0]?.nombre || "" });
    if (b.op === "guarda") {
      const nuevos = [];
      for (const m of b.msjs) {
        if (!m.yo && !q("SELECT 1 FROM msj WHERE id=?", m.id).length) nuevos.push({ ...m, primera: !q("SELECT 1 FROM msj WHERE linea=? AND tel=? AND yo=0 LIMIT 1", m.linea, m.tel).length });
        // Escribió una persona del equipo: el bot y la IA le dejan el chat.
        if (m.yo && HUMANO.test(m.quien)) { X.paraBot(m.linea, m.tel); X.compara9(m.tel, m.texto); }
        if (m.yo) X.gancho(m.linea, "Mensaje enviado", m.tel, { mensaje: m.texto, mensaje_id: m.id, quien: m.quien || "" });
        q("INSERT OR IGNORE INTO msj (id, linea, tel, yo, quien, texto, ts, estado, error, med, ref) VALUES (?,?,?,?,?,?,?,?,'',?,?)", m.id, m.linea, m.tel, m.yo ? 1 : 0, m.quien || "", m.texto, m.ts, m.estado || "", m.med ? JSON.stringify(m.med) : null, m.ref || null);
        q("INSERT INTO gente (linea, tel, nombre) VALUES (?,?,?) ON CONFLICT(linea, tel) DO UPDATE SET nombre=CASE WHEN excluded.nombre='' THEN nombre ELSE excluded.nombre END", m.linea, m.tel, m.nombre || "");
      }
      // Los avisos de Meta pueden llegar desordenados: "leído" no vuelve a "entregado".
      const o = { sent: 1, delivered: 2, read: 3, failed: 4 };
      for (const e of b.estados || []) { const a = q("SELECT estado, tel FROM msj WHERE id=?", e.id)[0]; if (a && (o[e.estado] || 0) > (o[a.estado] || 0)) { q("UPDATE msj SET estado=?, error=? WHERE id=?", e.estado, e.error || "", e.id); if (o[e.estado] > 1) X.gancho(e.linea || "", ["Mensaje entregado", "Mensaje leído", "Mensaje no entregado"][o[e.estado] - 2], a.tel, { mensaje_id: e.id, ...(e.error ? { motivo: e.error } : {}) }); } if (e.cat && (o[e.estado] === 2 || o[e.estado] === 3)) q("INSERT OR IGNORE INTO cobro VALUES (?,?,?,?,?)", e.id, e.linea || "", e.cat, e.paga ? 1 : 0, Date.now()); }
      for (const e of b.leidos || []) q("UPDATE msj SET estado='read' WHERE linea=? AND tel=? AND yo=1 AND ts<=? AND estado!='failed'", e.linea, e.tel, e.ts);
      for (const id of b.borrados || []) q("UPDATE msj SET texto='[Eliminó este mensaje]', med=NULL WHERE id=? OR id LIKE ? ESCAPE '!'", id, id.replace(/[!%_]/g, "!$&") + "#%");
      // Lo automático corre después de guardar: si falla, el mensaje igual quedó.
      for (const m of nuevos) try { await X.llega(m); if (!m.id.includes("#") && (!m.muda || /^em/.test(m.tel)) && Date.now() - m.ts < 36e5) this.avisa(m.linea, m.primera ? "chat" : "nuevo", m.tel, m.texto); } catch (e) { console.error("auto", e.message); }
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
      if (b.a === "mueve" && c.estado === "Programada" && b.cuando > Date.now()) { q("UPDATE camp SET cuando=? WHERE id=?", b.cuando, b.id); await X.despierta(b.cuando); }
      if (b.a === "borra" && !/Enviando/.test(c.estado)) { q("DELETE FROM envio WHERE camp=?", b.id); q("DELETE FROM camp WHERE id=?", b.id); }
      return R({ ok: 1 });
    }
    if (b.op === "reporte") return R(X.reporte(b.linea, b.dias, b.antes ? 1 : 0));
    const nuevoId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    if (b.op === "cosas") return R(Object.fromEntries(COSAS.map((k) => [k, X.cosas(b.linea, k)])));
    if (b.op === "cosa") {
      if (b.k === "ped" && b.v) { const a = q("SELECT v FROM cosa WHERE linea=? AND k='ped' AND id=?", b.linea, b.id)[0], n = js(b.v, {}); if (!a || js(a.v, {}).st !== n.st) X.gancho(b.linea, a ? "Pedido actualizado" : "Pedido creado", n.tel || "", { pedido: { id: b.id, ...n } }); }
      if (b.v === null) { q("DELETE FROM cosa WHERE linea=? AND k=? AND id=?", b.linea, b.k, b.id); if (b.k === "agente") q("DELETE FROM fuente WHERE linea=? AND agente=?", b.linea, b.id); }
      else q("INSERT INTO cosa VALUES (?,?,?,?,?) ON CONFLICT(linea, k, id) DO UPDATE SET v=excluded.v, ts=excluded.ts", b.linea, b.k, b.id, b.v, Date.now());
      const rev = nuevoId(); q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", "rev:" + b.linea, rev); return R({ rev });
    }
    if (b.op === "anotapl") { X.anotaPl(b.linea, b.tel, b.id, b.tpl, b.via); return R({ ok: 1 }); }
    if (b.op === "recorridos") return R(X.recorridos(b.linea, b.dias));
    if (b.op === "viajes") return R({ v: X.viajes(b.linea, b) });
    if (b.op === "etiqueta") return R(X.etiqueta(b.linea, b.de, b.a));
    if (b.op === "etapas") return R(X.etapas(b.linea, b.l, b.a, b.tipo));
    if (b.op === "botregistros") return R(X.registrosBot(b.linea, b.id, b.dias));
    if (b.op === "material") { if (!X.abierta(b.linea, b.tel)) return R({ error: "ventana" }); await X.mandaArchivo(b.linea, b.tel, b.a, b.texto, b.quien); return R({ ok: 1 }); }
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
    if (b.op === "sugerir") { const ag = X.agentePuerta(b.linea) || X.cosas(b.linea, "agente")[0]; return R(await sugiere(this.env, { modo: b.modo, borrador: b.texto, historia: b.tel ? X.charla(b.linea, b.tel, 24) : "", org: X.cfg(b.linea).cu?.n || "Candlestick", tono: X.cfg(b.linea).ia?.tono || "", quien: b.quien, fuentes: ag ? X.fuentes(b.linea, ag.id).slice(0, 40000) : "" })); }
    if (b.op === "analizar") return R(await X.analizar(b.linea, b.tel, b.quien));
    if (b.op === "analisis") return R(js(q("SELECT v FROM analisis WHERE linea=? AND tel=?", b.linea, b.tel)[0]?.v, {}));
    if (b.op === "preguntar") {
      const cfg = X.cfg(b.linea), hace = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 60 ? m + " min" : m < 1440 ? Math.round(m / 60) + " h" : Math.round(m / 1440) + " días"; }, s = (a) => a.reduce((x, y) => x + y, 0), r7 = X.reporte(b.linea, 7), v = Object.fromEntries(q("SELECT k, n FROM veces WHERE linea=?", b.linea).map((x) => [x.k, x.n]));
      const g = q("SELECT g.tel, g.nombre, m.texto, m.yo, m.ts FROM gente g LEFT JOIN msj m ON m.id=(SELECT id FROM msj z WHERE z.linea=g.linea AND z.tel=g.tel ORDER BY z.ts DESC, z.rowid DESC LIMIT 1) WHERE g.linea=? ORDER BY COALESCE(m.ts,0) DESC LIMIT 300", b.linea);
      const datos = ["Contactos (teléfono | nombre | estado | etapa | responsable | etiquetas | valor en pesos | último mensaje):", ...g.map((c) => { const f = X.ficha(b.linea, c.tel); return `${c.tel} | ${c.nombre} | ${f.st} | ${(cfg.stg || [])[f.et] || ""} | ${f.w || "sin asignar"} | ${f.tags.join(", ") || "-"} | ${f.val || 0} | ${c.ts ? `${c.yo ? "del equipo" : "de la persona, espera respuesta"}, hace ${hace(c.ts)}: ${String(c.texto).slice(0, 140).replace(/\s+/g, " ")}` : "sin mensajes"}`; }),
        "Difusiones:", ...X.lista(b.linea).slice(0, 20).map((d) => `${d.nombre} | ${d.estado} | ${d.total} contactos | enviados ${d.n[0]}, entregados ${d.n[1]}, leídos ${d.n[2]}, respondieron ${d.n[3]}`),
        `Últimos 7 días: ${s(r7.rec)} charlas recibidas, ${s(r7.env)} mensajes enviados, ${s(r7.res)} chats resueltos.`, ...r7.equipo.map((p) => `${p.quien}: ${p.env} mensajes, ${p.chats} personas, ${p.res} resueltos`),
        "Reglas:", ...(cfg.rules || []).map((x) => `${x.n} | ${x.on ? "activa" : "apagada"} | ${x.tr} | se ejecutó ${v["r:" + x.id] || 0} veces`), "Bots:", ...X.cosas(b.linea, "bot").map((x) => `${x.n} | ${x.on ? "activo" : "pausado"}`), "Agentes de IA:", ...X.cosas(b.linea, "agente").map((x) => `${x.n} | ${x.on ? "atiende los chats sin responsable" : "en pausa"}`)].join("\n");
      return R(await pregunta(this.env, { mensajes: b.mensajes, datos, quien: b.quien, nombre: b.nombre, tags: cfg.tags || [], etapas: cfg.stg || [], equipo: cfg.equipo || ["Guido", "Adri"], estados: ["Nuevo", "Abierto", "Pendiente", "Resuelto"] }));
    }
    if (b.op === "visto") { q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", `visto:${b.linea}:${b.quien}`, String(Date.now())); return R({ ok: 1 }); }
    if (b.op === "usos") return R(X.usos(b.linea, b.dias));
    if (b.op === "paso") { try { return R(await paso(this.sql, b)); } catch (e) { if (e.paso) return R({ error: e.paso }); throw e; } }
    if (b.op === "persona-paso") { const p = q("SELECT mid FROM persona WHERE id=? AND linea=?", b.id, b.linea)[0]; if (!p?.mid) return R({ error: "no_existe" }); return R(await paso(this.sql, { que: "limpia", mid: p.mid })); }
    if (b.op === "entregas") return R({ entregas: q("SELECT id, url, ev, ok, st, cuerpo, ts FROM entrega WHERE linea=? ORDER BY id DESC LIMIT 100", b.linea) });
    if (b.op === "reenviar") { const e = q("SELECT * FROM entrega WHERE id=? AND linea=?", b.id, b.linea)[0], g = e && q("SELECT * FROM gancho WHERE id=? AND linea=?", e.gid, b.linea)[0]; if (!g) return R({ error: "no_existe" }); return R(await X.entrega(b.linea, g, e.ev, e.cuerpo)); }
    if (b.op === "reporte-auto") { const of = corre(Date.now(), X.zona(b.linea)), hoy = Math.floor((Date.now() + of) / DIA), d0 = hoy - b.dias + 1; q("DELETE FROM pordia WHERE d<?", hoy - 100); return R({ desde: d0 * DIA - of, filas: q("SELECT d, k, n FROM pordia WHERE linea=? AND d>=?", b.linea, d0).map((x) => [x.d - d0, x.k, x.n]), usos: q("SELECT ts, k, cual, fin FROM uso WHERE linea=? AND ts>=? LIMIT 20000", b.linea, d0 * DIA - of).map((x) => [Math.floor((x.ts + of) / DIA) - d0, x.k, x.cual, x.fin]) }); }
    if (b.op === "ventas") return R({ pasos: q("SELECT e.tel, e.quien AS etapa, e.ts, (SELECT MIN(ts) FROM msj m WHERE m.linea=e.linea AND m.tel=e.tel) AS desde FROM evento e WHERE e.linea=? AND e.k='etapa' AND e.ts>=? ORDER BY e.ts DESC LIMIT 3000", b.linea, Date.now() - b.dias * DIA) });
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
    if (b.op === "secsuma") { const s = X.cosas(b.linea, "sec").find((x) => x.id === b.id); if (!s?.on) return R({ error: "sin_sec" }); let n = 0; for (const t of b.tels) if (X.ficha(b.linea, t).opt !== false && q("SELECT 1 FROM gente WHERE linea=? AND tel=?", b.linea, t).length) { if (await X.entraSec(b.linea, t, s, b.cuando)) n++; } return R({ n }); }
    if (b.op === "secfrena") { const l = q("SELECT id, tel, v FROM cita WHERE k='seq' AND linea=?", b.linea).filter((x) => js(x.v, {}).s === b.id); for (const x of l) { q("DELETE FROM cita WHERE id=?", x.id); X.nota(b.linea, x.tel, "El equipo frenó la campaña por goteo"); } return R({ n: l.length }); }
    if (b.op === "secestado") { const o = {}; for (const x of q("SELECT ts, v FROM cita WHERE k='seq' AND linea=?", b.linea)) { const v = js(x.v, {}), e = (o[v.s] ??= { n: 0, prox: x.ts, paso: {} }); e.n++; e.prox = Math.min(e.prox, x.ts); e.paso[v.i] = (e.paso[v.i] || 0) + 1; } return R({ sec: o }); }
    if (b.op === "opciones") return R(X.opciones(b.linea, b.id, b.at, b.l, b.a));
    if (b.op === "bandeja") await X.proximoTic(b.linea);
    if (b.op === "bandeja") return R({ llam: suenan(q, b.linea), gente: X.gente(b.linea), pref: js(X.dato("pref:" + b.quien), null), rev: q("SELECT v FROM dato WHERE k=?", "rev:" + b.linea)[0]?.v || "0", avisos: q("SELECT id, texto, tel, ts FROM aviso WHERE linea=? ORDER BY id DESC LIMIT 30", b.linea), visto: +q("SELECT v FROM dato WHERE k=?", `visto:${b.linea}:${b.quien}`)[0]?.v || 0, veces: Object.fromEntries(q("SELECT k, n FROM veces WHERE linea=?", b.linea).map((x) => [x.k, x.n])), ajustes: q("SELECT v FROM dato WHERE k=?", "bandeja:" + b.linea)[0]?.v || "", chats: q("SELECT g.tel, g.nombre, f.v AS ficha, (SELECT ts FROM borrador b WHERE b.tel=g.tel) AS sg, m.texto, m.yo, m.ts, m.estado, (SELECT MAX(ts) FROM msj x WHERE x.linea=g.linea AND x.tel=g.tel AND x.yo=0) AS ultima, (SELECT COUNT(*) FROM msj n WHERE n.linea=g.linea AND n.tel=g.tel AND n.yo=0 AND n.ts>g.leido) AS nuevos, (SELECT COUNT(*) FROM nota t WHERE t.linea=g.linea AND t.tel=g.tel) AS notas FROM gente g LEFT JOIN ficha f ON f.linea=g.linea AND f.tel=g.tel LEFT JOIN msj m ON m.id=(SELECT id FROM msj z WHERE z.linea=g.linea AND z.tel=g.tel ORDER BY z.ts DESC, z.rowid DESC LIMIT 1) WHERE g.linea=? ORDER BY COALESCE(m.ts,0) DESC LIMIT 500", b.linea).filter((c) => !b.solo || ve(b.solo, X.ficha(b.linea, c.tel))) });
    if (b.op === "ve") return R({ ok: ve(b.solo, X.ficha(b.linea, b.tel)) ? 1 : 0 });
    if (b.op === "ficha-ve") return R({ f: X.ficha(b.linea, b.tel), nombre: X.nombre(b.linea, b.tel), z: X.zona(b.linea) || "America/Argentina/Buenos_Aires" });
    if (b.op === "ficha") {
      // Se guarda solo lo que cambió, para que dos personas a la vez no se pisen.
      // Sin el permiso para crear, solo se eligen etiquetas, datos y opciones que ya existen (o que el contacto ya tenía).
      if (b.limita) {
        const f = X.ficha(b.linea, b.tel), hay = new Set([...(X.cfg(b.linea).tags || []), ...(f.tags || [])]), A = Object.fromEntries(X.cosas(b.linea, "atr").map((a) => [a.n, a]));
        if (b.cambios.tags) b.cambios.tags = b.cambios.tags.filter((t) => hay.has(t));
        if (b.cambios.at) b.cambios.at = Object.fromEntries(Object.entries(b.cambios.at).map(([k, v]) => [k, A[k] && (!A[k].op || !v || A[k].op.includes(v)) ? v : f.at?.[k]]).filter(([, v]) => v != null));
      }
      if (b.cambios.w && X.equipo(b.linea).includes(b.cambios.w)) X.paraBot(b.linea, b.tel);
      const w0 = X.ficha(b.linea, b.tel).w; await X.cambia(b.linea, b.tel, b.cambios, b.quien);
      if (b.cambios.w && b.cambios.w !== w0) this.avisa(b.linea, "mio", b.tel, "", { para: b.cambios.w, sin: String(b.quien || "").toLowerCase() });
      // Le devolvieron el chat a la IA y la persona espera respuesta: contesta ya.
      if (b.cambios.w === "Agente de IA") await X.cita(Date.now() + 500, "ia", b.linea, b.tel, {});
      return R({ ok: 1 });
    }
    if (b.op === "nota") { q("INSERT INTO nota (linea, tel, k, texto, quien, ts) VALUES (?,?,?,?,?,?)", b.linea, b.tel, b.k, b.texto, b.quien, b.ts); if (b.k === "n") await X.menciona(b.linea, b.tel, b.texto, b.quien); return R({ ok: 1 }); }
    if (b.op === "contacto") { q("INSERT INTO gente (linea, tel, nombre) VALUES (?,?,?) ON CONFLICT(linea, tel) DO UPDATE SET nombre=CASE WHEN excluded.nombre='' THEN nombre ELSE excluded.nombre END", b.linea, b.tel, b.nombre); return R({ ok: 1 }); }
    if (b.op === "chat") return R({ notas: q("SELECT k, texto, quien, ts FROM (SELECT * FROM nota WHERE linea=? AND tel=? ORDER BY ts DESC LIMIT 200) ORDER BY ts", b.linea, b.tel), msjs: q("SELECT * FROM (SELECT id, yo, quien, texto, ts, estado, error, med, ref, rowid AS r FROM msj WHERE linea=? AND tel=? ORDER BY ts DESC, rowid DESC LIMIT 200) ORDER BY ts, r", b.linea, b.tel), ultima: this.ultima(b), nombre: q("SELECT nombre FROM gente WHERE linea=? AND tel=?", b.linea, b.tel)[0]?.nombre || "", sug: X.sugerido(b.linea, b.tel) });
    if (b.op === "ultima") return R({ ultima: this.ultima(b), id: X.ultimo(b.linea, b.tel) || "", ban: X.cfg(b.linea).ban || {} });
    if (b.op === "msj") return R({ m: q("SELECT id, tel, yo, texto, med FROM msj WHERE linea=? AND id=?", b.linea, b.id)[0] || null });
    if (b.op === "oido") { q("UPDATE msj SET texto=? WHERE id=?", b.texto, b.id); return R({ ok: 1 }); }
    if (b.op === "noleido") { const u = this.ultima(b); if (u) q("UPDATE gente SET leido=? WHERE linea=? AND tel=?", u - 1, b.linea, b.tel); return R({ ok: 1 }); }
    if (b.op === "tplm") return R({ m: Object.fromEntries(q("SELECT k, v FROM dato WHERE k LIKE 'tplm:%'").map((x) => [x.k.slice(5), js(x.v, {})])) });
    if (b.op === "plataforma") { if (b.v) { X.ponDato("plataforma", JSON.stringify(b.v)); return R({ ok: 1 }); } return R({ v: js(X.dato("plataforma"), null) }); }
    if (b.op === "exporta") return R({ contactos: q("SELECT g.tel, g.nombre, f.v AS ficha FROM gente g LEFT JOIN ficha f ON f.linea=g.linea AND f.tel=g.tel WHERE g.linea=?", b.linea), notas: q("SELECT tel, k, texto, quien, ts FROM nota WHERE linea=? ORDER BY ts DESC LIMIT 20000", b.linea), mensajes: q("SELECT id, tel, yo, quien, texto, ts, estado FROM msj WHERE linea=? ORDER BY ts DESC LIMIT 40000", b.linea) });
    if (b.op === "importa") {
      // Una copia que se vuelve a cargar no pisa lo que ya está ni dispara reglas.
      let n = 0;
      for (const c of b.contactos) { q("INSERT INTO gente (linea, tel, nombre, leido) VALUES (?,?,?,?) ON CONFLICT(linea, tel) DO NOTHING", b.linea, c.tel, c.nombre, Date.now()); if (c.ficha) q("INSERT INTO ficha VALUES (?,?,?) ON CONFLICT(linea, tel) DO NOTHING", b.linea, c.tel, c.ficha); n++; }
      for (const m of b.mensajes) { q("INSERT OR IGNORE INTO msj (id, linea, tel, yo, quien, texto, ts, estado, error) VALUES (?,?,?,?,?,?,?,?,'')", m.id, b.linea, m.tel, m.yo ? 1 : 0, m.quien, m.texto, m.ts, m.estado); q("INSERT INTO gente (linea, tel, nombre, leido) VALUES (?,?,'',?) ON CONFLICT(linea, tel) DO NOTHING", b.linea, m.tel, Date.now()); }
      return R({ contactos: n, mensajes: b.mensajes.length });
    }
    if (b.op === "leido") { q("UPDATE gente SET leido=MAX(leido,?) WHERE linea=? AND tel=?", b.ts, b.linea, b.tel); return R({ ok: 1 }); }
    if (b.op === "borra") { for (const x of q("SELECT id FROM msj WHERE linea=? AND tel=? AND med IS NOT NULL", b.linea, b.tel)) this.st.waitUntil(borraArchivo(this.env, x.id).catch(() => {})); q("DELETE FROM msj WHERE linea=? AND tel=?", b.linea, b.tel); q("DELETE FROM dato WHERE k=?", `su:${b.linea}:${b.tel}`); q("DELETE FROM envio WHERE tel=?", b.tel); for (const t of ["leyo", "borrador", "practica", "buzon", "cnxid", "cobro9"]) q(`DELETE FROM ${t} WHERE tel=?`, b.tel); for (const t of ["gente", "ficha", "nota", "corre", "cita", "uso", "aviso", "analisis", "respuesta", "anuncio", "agenda", "evento"]) q(`DELETE FROM ${t} WHERE linea=? AND tel=?`, b.linea, b.tel); return R({ ok: 1 }); }
    return R({});
  }
  ultima(b) { if (/^(wb|em)/.test(b.tel)) return Date.now(); return [...this.sql.exec("SELECT MAX(ts) AS t FROM msj WHERE linea=? AND tel=? AND yo=0", b.linea, b.tel)][0]?.t || 0; }
}
const bien9 = (r) => { if (r?.error) throw falla(r.error); return r; };
const charla9 = (l) => { const o = []; for (const m of (Array.isArray(l) ? l : []).slice(-14)) { const role = m.yo ? "user" : "assistant", content = corta(m.t, 3000); if (!content || (!o.length && !m.yo)) continue; const z = o.at(-1); if (z?.role === role) z.content += "\n" + content; else o.push({ role, content }); } if (o.at(-1)?.role !== "user") throw falla("vacio"); return o; };
const corta = (v, n) => String(v ?? "").trim().slice(0, n);
const COSAS = ["bot", "agente", "sec", "prod", "ped", "form", "atr", "rep"];
export const caja = (env) => { const s = env.MENSAJES.get(env.MENSAJES.idFromName(env.ESP ? "esp:" + env.ESP : "candlestick")); return async (b) => { const j = await (await s.fetch("https://m/", { method: "POST", body: JSON.stringify(b) })).json(); if (j?.falla) throw falla(j.falla, j.codigo, j.extra); return j; }; };

async function meta(env, ruta, { metodo = "GET", cuerpo, form } = {}) {
  const cru = cuerpo instanceof FormData, r = await fetch(env.META + ruta, { method: metodo, headers: form ? {} : { Authorization: "Bearer " + env.META_TOKEN, ...(cuerpo && !cru ? { "Content-Type": "application/json" } : {}) }, body: form ? new URLSearchParams(form) : cru ? cuerpo : cuerpo ? JSON.stringify(cuerpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const e = j.error || {}, c = e.code;
  console.error("meta", r.status, c, String(e.message || "").slice(0, 200));
  throw falla(c === 190 ? (form ? "secreto_malo" : "token_malo") : c === 131030 ? "no_autorizado" : c === 131047 || e.error_subcode === 2534022 || e.error_subcode === 2018278 ? "ventana" : c === 10 || c === 200 ? "sin_permiso" : c === 133010 ? "sin_registrar" : c === 131042 ? "sin_pago" : c === 130429 || c === 131056 ? "ocupado" : "meta", 502, { c, sub: e.error_subcode, ruta: ruta.split("/").pop().split("?")[0], detalle: String((e.error_user_msg ? e.error_user_msg + " · " : "") + (e.message || "")).replace(/EAA\w+|[0-9a-f]{32}/g, "…").slice(0, 300) });
}

/* Archivos: se copian de Meta apenas llegan, y se suben a Meta para mandarlos */
async function subeMeta(env, linea, a) {
  if (!env.WA_NUMERO) throw falla("sin_whatsapp", 409);
  const f = new FormData(); f.set("messaging_product", "whatsapp"); f.set("type", a.mime); f.set("file", new File([a.bytes], a.nombre || "archivo", { type: a.mime }));
  return (await meta(env, `/${env.WA_NUMERO}/media`, { metodo: "POST", cuerpo: f })).id;
}
async function bajaMeta(env, id, med) {
  const i = await meta(env, "/" + med.id); if (+i.file_size > TOPE_ARCHIVO) return null;
  const r = await fetch(i.url, { headers: { Authorization: "Bearer " + env.META_TOKEN, "User-Agent": "Candlestick/1.0" }, signal: AbortSignal.timeout(25000) }); if (!r.ok) throw new Error("archivo " + r.status);
  const a = { bytes: new Uint8Array(await r.arrayBuffer()), mime: String(i.mime_type || med.mime || "").split(";")[0], nombre: med.nom || "" };
  await guardaArchivo(env, id, a.bytes, a.mime, a.nombre); return a;
}
// Las plantillas y el perfil piden el archivo por otra puerta: devuelve una referencia para revisarlo.
async function subeRef(env, a) {
  const s = await meta(env, `/${env.WA_APP}/uploads?file_length=${a.bytes.length}&file_type=${encodeURIComponent(a.mime)}&file_name=archivo`, { metodo: "POST" });
  const r = await fetch(`${env.META}/${s.id}`, { method: "POST", headers: { Authorization: "OAuth " + env.META_TOKEN, file_offset: "0" }, body: a.bytes }), j = await r.json().catch(() => ({}));
  if (!j.h) { console.error("subeRef", r.status, String(j?.error?.message || "").slice(0, 200)); throw falla("meta", 502, { detalle: String(j?.error?.message || "").slice(0, 200) }); } return j.h;
}
const deForm = async (f) => { const u = new Uint8Array(await f.arrayBuffer()); return { bytes: u, mime: String(f.type || "application/octet-stream").split(";")[0].toLowerCase(), nombre: String(f.name || "archivo").replace(/[^\p{L}\p{N}._ ()-]+/gu, "_").slice(0, 100) }; };

// Un número nuevo se registra una vez en la nube de WhatsApp. El PIN queda guardado: Meta lo pide si hay que registrarlo de nuevo.
async function registrar(env, M) {
  const k = "pin:" + env.WA_NUMERO;
  let { v } = await M({ op: "lee", k });
  if (!v) { v = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, "0"); await M({ op: "pone", k, v }); }
  await meta(env, `/${env.WA_NUMERO}/register`, { metodo: "POST", cuerpo: { messaging_product: "whatsapp", pin: v } });
}

// Manda y resuelve dos cosas de Meta: un número recién agregado que falta registrar, y los celulares argentinos de la lista de prueba.
async function despacha(env, M, linea, para, envio) {
  if (RED.test(para)) return despachaRed(env, M, meta, para, envio);
  if (!env.WA_NUMERO) throw falla("sin_whatsapp", 409);
  // Plantilla con foto, video o documento: Meta guarda el archivo 30 días, así que se vuelve a subir cuando hace falta.
  for (const r of envio.template ? [...new Set(JSON.stringify(envio).match(/"@tpl:[^"]+"/g) || [])] : []) {
    const n = JSON.parse(r).slice(5), k = `tplid:${linea}:${n}`, a = js((await M({ op: "lee", k })).v, {}); let id = a.id;
    if (!id || Date.now() - a.ts > 20 * DIA) { const f = await leeArchivo(env, "tpl:" + n); if (!f) throw falla("sin_plantilla", 404); id = await subeMeta(env, linea, f); await M({ op: "pone", k, v: JSON.stringify({ id, ts: Date.now() }) }); }
    envio = JSON.parse(JSON.stringify(envio).replaceAll(r, JSON.stringify(id)));
  }
  // Archivos de los bots y de las respuestas guardadas: igual que las plantillas, se vuelven a subir cada tanto.
  const y = envio[envio.type];
  if (typeof y?.id === "string" && y.id.startsWith("@bib:")) {
    const n = y.id.slice(5), k = `bibid:${linea}:${n}`, a = js((await M({ op: "lee", k })).v, {}); let id = a.id;
    if (!id || Date.now() - a.ts > 20 * DIA) { const f = await leeArchivo(env, "bib:" + n); if (!f) throw falla("archivo_vencido", 404); id = await subeMeta(env, linea, f); await M({ op: "pone", k, v: JSON.stringify({ id, ts: Date.now() }) }); }
    envio = { ...envio, [envio.type]: { ...y, id } };
  }
  const pide = (to) => meta(env, `/${env.WA_NUMERO}/messages`, { metodo: "POST", cuerpo: { messaging_product: "whatsapp", to, ...envio } });
  const manda = async (to) => { try { return await pide(to); } catch (e) { if (e.message !== "sin_registrar") throw e; await registrar(env, M); return pide(to); } };
  let r;
  try { r = await manda(para); } catch (e) {
    // Celulares de Buenos Aires: la lista de prueba de Meta los guarda con 15 en lugar de 9.
    if (e.message !== "no_autorizado" || !/^54911\d{8}$/.test(para)) throw e;
    r = await manda("541115" + para.slice(5));
  }
  return { id: r.messages?.[0]?.id, tel: r.contacts?.[0]?.wa_id || para };
}

// Un mensaje de voz: se genera, se manda y queda guardado con lo que dice, para leerlo de un vistazo.
async function mandaVoz(env, M, linea, tel, texto, voz, quien) {
  if (/^(ig|fb|em)/.test(tel)) throw falla("solo_whatsapp", 409); const a = await habla(env, M, voz, texto), id = RED.test(tel) ? "@" + (await subeRed(env, a, tel)) : await subeMeta(env, linea, a);
  const r = await despacha(env, M, linea, tel, { type: "audio", audio: RED.test(tel) ? { id } : { id, voice: true } }); await guardaArchivo(env, r.id, a.bytes, a.mime, a.nombre);
  await M({ op: "guarda", msjs: [{ ...r, linea, yo: 1, quien, texto: "[Audio] " + texto, ts: Date.now(), med: { k: "audio", mime: a.mime, voz: 1, oido: 1 } }] }); return r;
}
/* Plantillas: mensajes que Meta aprueba antes de usarse */
const CLAVE = /\{\{\s*([a-z0-9_]+)\s*\}\}/gi;
const datosDe = (t) => [...new Set([...String(t).matchAll(CLAVE)].map((m) => m[1].toLowerCase()))];
const BOT = { QUICK_REPLY: "rapida", URL: "web", PHONE_NUMBER: "tel", COPY_CODE: "codigo" };
async function plantillas(env, M) {
  if (!env.WA_CUENTA) return [];
  const { m: arch } = await M({ op: "tplm" });
  const d = (await meta(env, `/${env.WA_CUENTA}/message_templates?fields=name,language,status,category,rejected_reason,components&limit=200`)).data || [];
  return d.map((t) => {
    const c = Object.fromEntries((t.components || []).map((x) => [x.type, x])), h = c.HEADER, texto = c.BODY?.text || "";
    const cab = { IMAGE: "image", VIDEO: "video", DOCUMENT: "document" }[h?.format] || "", botones = (c.BUTTONS?.buttons || []).map((x) => ({ t: BOT[x.type] || x.type, x: x.text || "", u: String(x.url || x.phone_number || (Array.isArray(x.example) ? x.example[0] : x.example) || "") }));
    // Se pueden mandar las que arman todo solas: si llevan archivo, tiene que estar cargado acá.
    const simple = !!texto && (!h || (h.format === "TEXT" && !datosDe(h.text).length) || (cab && !!arch[t.name])) && (!c.CAROUSEL || !!arch[t.name]) && !c.LIMITED_TIME_OFFER && !(c.BUTTONS?.buttons || []).some((x) => /\{\{/.test(x.url || "") || !BOT[x.type]);
    return { nombre: t.name, idioma: t.language, estado: t.status, tipo: t.category, motivo: t.rejected_reason && t.rejected_reason !== "NONE" ? t.rejected_reason : "", titulo: h?.format === "TEXT" ? h.text : "", texto, pie: c.FOOTER?.text || "", datos: datosDe(texto), simple, cab, falta: (!!cab || !!c.CAROUSEL) && !arch[t.name], botones, ...(c.CAROUSEL ? { tarjetas: (c.CAROUSEL.cards || []).map((k) => { const z = Object.fromEntries((k.components || []).map((x) => [x.type, x])); return { texto: z.BODY?.text || "", botones: (z.BUTTONS?.buttons || []).map((x) => ({ t: BOT[x.type] || x.type, x: x.text || "" })) }; }) } : {}) };
  });
}
async function creaPlantilla(env, M, b) {
  const nombre = String(b.nombre || "").trim(), texto = String(b.texto || "").trim().replace(CLAVE, (_, k) => "{{" + k.toLowerCase() + "}}"), pie = String(b.pie || "").trim(), datos = datosDe(texto);
  if (!/^[a-z][a-z0-9_]{2,60}$/.test(nombre)) throw falla("nombre_plantilla");
  if (texto.length < 10 || texto.length > 1024) throw falla("largo_plantilla");
  if (pie.length > 60 || /\{\{/.test(pie)) throw falla("pie_plantilla");
  if (/^\{\{|\}\}[\s.!?]*$/.test(texto)) throw falla("borde_plantilla");
  if (datos.some((k) => !/^[a-z][a-z_]*$/.test(k))) throw falla("dato_plantilla");
  const ej = datos.map((k) => ({ param_name: k, example: String(b.ejemplos?.[k] || "").trim().slice(0, 100) }));
  if (ej.some((e) => !e.example)) throw falla("faltan_datos");
  const comp = [], tit = String(b.titulo || "").trim();
  if (b.cab) {
    const F = { image: "IMAGE", video: "VIDEO", document: "DOCUMENT" }[b.cab], f = F && /^[\w-]{36}$/.test(b.archivo || "") && (await leeArchivo(env, "sub:" + b.archivo)); if (!f) throw falla("falta_archivo");
    if (tipoDe(f.mime, f.bytes.length).k !== b.cab || (b.cab === "document" && f.mime !== "application/pdf")) throw falla("tipo_archivo");
    comp.push({ type: "HEADER", format: F, example: { header_handle: [await subeRef(env, f)] } });
    await guardaArchivo(env, "tpl:" + nombre, f.bytes, f.mime, f.nombre); await borraArchivo(env, "sub:" + b.archivo); await M({ op: "pone", k: "tplm:" + nombre, v: JSON.stringify({ mime: f.mime }) });
  } else if (tit) { if (tit.length > 60 || /\{\{/.test(tit)) throw falla("titulo_plantilla"); comp.push({ type: "HEADER", format: "TEXT", text: tit }); }
  // Carrusel: entre 2 y 10 tarjetas iguales en forma, cada una con su foto, un texto corto y sus botones.
  const T = (Array.isArray(b.tarjetas) ? b.tarjetas : []).slice(0, 10), carr = [];
  if (T.length) {
    if (T.length < 2 || b.cab || tit || pie || b.tipo !== "MARKETING") throw falla("carrusel_mal");
    const forma = (t) => (t.botones || []).map((x) => x.t).join(); if (T.some((t) => forma(t) !== forma(T[0]) || !/^(web|rapida|tel)(,(web|rapida|tel))?$/.test(forma(t)))) throw falla("carrusel_mal");
    for (const [i, t] of T.entries()) {
      const tx = corta(t.texto, 160), f = /^[\w-]{36}$/.test(t.archivo || "") && (await leeArchivo(env, "sub:" + t.archivo)); if (!f || !/^image\/(jpeg|png)$/.test(f.mime)) throw falla("falta_archivo"); if (!tx || /\{\{/.test(tx)) throw falla("carrusel_mal");
      const bs = t.botones.map((x) => { const n = corta(x.x, 25); if (!n) throw falla("botones_plantilla"); if (x.t === "rapida") return { type: "QUICK_REPLY", text: n }; if (x.t === "tel") return { type: "PHONE_NUMBER", text: n, phone_number: "+" + String(x.u || "").replace(/\D/g, "") }; let u; try { u = urlBuena(x.u); } catch { throw falla("url"); } return { type: "URL", text: n, url: u }; });
      carr.push({ components: [{ type: "HEADER", format: "IMAGE", example: { header_handle: [await subeRef(env, f)] } }, { type: "BODY", text: tx }, { type: "BUTTONS", buttons: bs }] }); await guardaArchivo(env, `tpl:${nombre}:${i}`, f.bytes, f.mime, f.nombre);
    }
    await M({ op: "pone", k: "tplm:" + nombre, v: JSON.stringify({ n: T.length }) });
  }
  // Meta pide las respuestas rápidas juntas, antes que los demás botones.
  const B = (Array.isArray(b.botones) ? b.botones : []).slice(0, 10).map((x) => ({ t: x.t, x: String(x.x || "").trim().slice(0, 25), u: String(x.u || "").trim().slice(0, 500) })), cu = (t) => B.filter((x) => x.t === t);
  if (cu("web").length > 2 || cu("tel").length > 1 || cu("codigo").length > 1) throw falla("botones_plantilla");
  const bot = [...cu("rapida").map((x) => ({ type: "QUICK_REPLY", text: x.x })), ...cu("web").map((x) => { let u; try { u = urlBuena(x.u); } catch { throw falla("url"); } return { type: "URL", text: x.x, url: u }; }), ...cu("tel").map((x) => ({ type: "PHONE_NUMBER", text: x.x, phone_number: "+" + x.u.replace(/\D/g, "") })), ...cu("codigo").map((x) => ({ type: "COPY_CODE", example: x.u.slice(0, 15) }))];
  if (bot.some((x) => (x.type !== "COPY_CODE" && !x.text) || (x.type === "PHONE_NUMBER" && x.phone_number.length < 9) || (x.type === "COPY_CODE" && !x.example))) throw falla("botones_plantilla");
  const j = await meta(env, `/${env.WA_CUENTA}/message_templates`, { metodo: "POST", cuerpo: { name: nombre, language: "es_AR", category: b.tipo === "MARKETING" ? "MARKETING" : "UTILITY", ...(datos.length ? { parameter_format: "named" } : {}),
    components: [...comp, { type: "BODY", text: texto, ...(datos.length ? { example: { body_text_named_params: ej } } : {}) }, ...(pie ? [{ type: "FOOTER", text: pie }] : []), ...(bot.length && !carr.length ? [{ type: "BUTTONS", buttons: bot }] : []), ...(carr.length ? [{ type: "CAROUSEL", cards: carr }] : [])] } });
  return { nombre, estado: j.status || "PENDING", tipo: j.category || "" };
}

async function redesLlega(env, M, d, ctx) {
  const L = leeRed(d, env.LINEA || env.WA_NUMERO, env.WA_APP), con = await conectadas(M), red = d.object === "instagram" ? "ig" : "fb";
  // Solo lo de la cuenta conectada: si se cortó el canal, lo que siga llegando no entra.
  if (!con[red]) return; const msjs = L.msjs.filter((m) => m.cuenta === con[red].id || m.cuenta === con[red].pag), falta = [];
  for (const m of msjs) {
    if (!(await M({ op: "nombrede", linea: m.linea, tel: m.tel })).n) m.nombre = (await quienEs(env, M, meta, m.tel)) || "Contacto de " + { ig: "Instagram", fb: "Messenger" }[red];
    if (m.baja) {
      const b = bajaRed(env, m.id, m.baja).catch((e) => { console.error("baja", e.message); return null; });
      if (m.med?.k === "audio" && !m.yo && !js((await M({ op: "lee", k: "bandeja:" + m.linea })).v, {}).ia?.sinAudio) { const a = await Promise.race([b, new Promise((r) => setTimeout(() => r(null), 8000))]), t = a && (await transcribe(env, a.bytes)); if (t) { m.texto = t; m.med.oido = 1; } }
      falta.push(b);
    }
    delete m.baja; delete m.cuenta;
  }
  if (msjs.length || L.estados.length || L.leidos.length || L.borrados.length) await M({ op: "guarda", msjs, estados: L.estados, leidos: L.leidos, borrados: L.borrados });
  for (const id of L.borrados) falta.push(borraArchivo(env, id));
  if (falta.length) ctx?.waitUntil(Promise.all(falta));
}

/* Lo llama Meta: sin sesión, pero con firma */
export async function webhook(req, env, ctx) {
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
  // Un aviso puede traer cosas de varios clientes: cada una va a su espacio, y ninguno ve la de otro.
  const G = new Map(), pone = async (k, propio, e) => { const x = propio ? null : (await M({ op: "esp-de", k })).e; if (!propio && !x) { console.log("sin dueño", k); return; } const id = x?.id || ""; if (!G.has(id)) G.set(id, []); G.get(id).push(e); };
  const red = { instagram: "ig", page: "fb" }[d.object], mias = red ? await conectadas(M) : {};
  for (const e of d.entry || []) if (red) await pone(red + ":" + e.id, mias[red]?.id === String(e.id) || mias[red]?.pag === String(e.id), e); else for (const c of e.changes || []) { const n = c.value?.metadata?.phone_number_id || ""; if (n) await pone("wa:" + n, n === env.WA_NUMERO, { id: e.id, changes: [c] }); }
  for (const [esp, entry] of G) try { const e = esp ? limpio(await envDe(env, caja, esp)) : env; await llega(e, caja(e), { object: d.object, entry }, ctx); } catch (x) { console.error("llega", esp, x.message); if (G.size === 1) throw x; }
  return new Response("ok");
}
async function llega(env, M, d, ctx) {
  if (d.object === "instagram" || d.object === "page") return redesLlega(env, M, d, ctx);
  const msjs = [], estados = [];
  for (const e of d.entry || []) for (const c of e.changes || []) {
    const v = c.value || {}, linea = env.LINEA || v.metadata?.phone_number_id || "";
    if (c.field === "calls") { await llegaLlam(M, linea, v); continue; }
    if (c.field !== "messages") continue;
    const nom = Object.fromEntries((v.contacts || []).map((k) => [k.wa_id, k.profile?.name || ""]));
    for (const m of v.messages || []) if (m.id && m.from) msjs.push({ id: m.id, linea, tel: m.from, nombre: (nom[m.from] || "").slice(0, 120), texto: textoDe(m).slice(0, 5000), muda: m.type === "reaction", med: mediaDe(m), ref: m.context?.id ? String(m.context.id).slice(0, 200) : "", ...(m.interactive?.nfm_reply ? { form: js(m.interactive.nfm_reply.response_json, {}) } : {}), ...(m.referral?.source_id ? { anuncio: { id: String(m.referral.source_id).slice(0, 60), titulo: String(m.referral.headline || "").slice(0, 200), url: String(m.referral.source_url || "").slice(0, 300) } } : {}), ts: +m.timestamp * 1000 || Date.now() });
    for (const s of v.statuses || []) estados.push({ id: s.id, linea, estado: s.status, error: s.errors?.[0]?.title || "", cat: s.pricing?.category || "", paga: s.pricing?.billable });
  }
  // Un audio se pasa a texto antes de guardarlo: así lo entienden las reglas, los bots y la IA. Si tarda, entra igual.
  const falta = [];
  for (const m of msjs) if (m.med?.id) {
    const baja = bajaMeta(env, m.id, m.med).catch((e) => { console.error("baja", e.message); return null; });
    if (m.med.k === "audio" && !js((await M({ op: "lee", k: "bandeja:" + m.linea })).v, {}).ia?.sinAudio) { const a = await Promise.race([baja, new Promise((r) => setTimeout(() => r(null), 8000))]), t = a && (await transcribe(env, a.bytes)); if (t) { m.texto = t; m.med.oido = 1; } }
    falta.push(baja);
  }
  if (msjs.length || estados.length) await M({ op: "guarda", msjs, estados });
  if (falta.length) ctx?.waitUntil(Promise.all(falta));
}

/* Lo llaman los directores: index.js ya revisó la sesión */
export async function panel(ruta, req, env, cuerpo, P = { dir: true }) {
  env = limpio(env);
  if (!puede(P, ruta, cuerpo)) throw falla("sin_permiso", 403);
  const N = P.dir ? (cuerpo?.quien === "adri" || new URL(req.url).searchParams.get("quien") === "adri" ? "Adri" : "Guido") : P.n, r = await rutas(ruta, req, env, cuerpo, P, N);
  const que = req.method === "POST" && !cuerpo?.api && QUEHIZO(ruta, cuerpo || {}); if (que) await caja(env)({ op: "anota", linea: env.LINEA || env.WA_NUMERO, quien: N, que });
  return r;
}
// Lo que queda anotado en Ajustes, Registro: cambios de configuración y acciones que no se deshacen.
const QUEHIZO = (r, c) => { const n = (v) => String(v || "").slice(0, 80); return {
  "/wa/ajustes": () => "Cambió la configuración", "/wa/perfil": () => "Cambió el perfil del negocio", "/wa/conexion": () => (c.a === "corta" ? "Desconectó " : "Conectó ") + ((c.que || c.a) === "wa" ? "WhatsApp" : "Facebook"), "/wa/espacio": () => (c.a === "crea" ? "Abrió el espacio " + n(c.n) : "Cambió un espacio"), "/wa/llamadas-ajuste": () => (c.on ? "Activó" : "Apagó") + " las llamadas", "/wa/redes": () => (c.a === "corta" ? "Desconectó " : "Conectó ") + (c.red === "ig" ? "Instagram" : "Messenger"), "/wa/plantilla": () => "Mandó a aprobar la plantilla " + n(c.nombre), "/wa/plantilla-borrar": () => "Borró la plantilla " + n(c.nombre), "/wa/borrar": () => "Eliminó un contacto y su chat",
  "/wa/difundir": () => "Creó la difusión " + n(c.nombre), "/wa/difusion": () => ({ cancela: "Canceló una difusión", borra: "Borró una difusión", mueve: "Cambió la fecha de una difusión", sigue: "Retomó una difusión" }[c.a]),
  "/wa/cosa": () => c.v === null ? "Eliminó " + COSAN[c.k] : "Cambió " + COSAN[c.k] + (c.v?.n ? " " + n(c.v.n) : ""), "/wa/clave": () => c.borra ? "Revocó una clave de API" : "Creó la clave de API " + n(c.nombre), "/wa/gancho": () => ({ crea: "Sumó un webhook", borra: "Eliminó un webhook", cambia: "Prendió o apagó un webhook" }[c.a]),
  "/wa/propio": () => c.a === "paso" ? ["Apagó el agente", "Puso al agente a mirar y aprender", "Puso al agente a sugerir respuestas", "Dejó al agente atendiendo solo"][c.paso] : c.a === "sabe" ? { ok: "Confirmó una enseñanza del agente", no: "Descartó una enseñanza del agente", suma: "Le enseñó algo al agente" }[c.que] : undefined,
  "/wa/persona": () => ({ crea: "Invitó a " + n(c.v?.n), cambia: "Cambió los datos de " + n(c.v?.n), link: "Hizo un link de ingreso nuevo", activa: "Cambió el acceso de una persona", borra: "Quitó a una persona" }[c.a]), "/wa/importar": () => "Importó una copia de los chats",
}[r]?.(); };
const COSAN = { bot: "el bot", agente: "el agente de IA", sec: "la secuencia", prod: "el producto", ped: "un pedido", form: "el formulario", atr: "el atributo", rep: "el reporte" };
async function rutas(ruta, req, env, cuerpo, P, yo) {
  const M = caja(env), linea = env.LINEA || env.WA_NUMERO, metodo = req.method, u = new URL(req.url);
  const tel = (v) => { if (RED.test(v)) return v; const t = String(v || "").replace(/\D/g, ""); if (t.length < 8 || t.length > 15) throw falla("telefono"); return t; };
  // Quien ve solo sus chats no llega a los demás por ninguna puerta.
  if (P.solo) { const t = cuerpo?.tel || u.searchParams.get("tel"); if (t && !(await M({ op: "ve", linea, tel: tel(t), solo: P })).ok) throw falla("sin_permiso", 403); }
  if (ruta === "/wa/estado" && metodo === "GET") {
    const o = { secreto: !!env.META_APP_SECRET, token: !!env.META_TOKEN,
      // Solo si tienen la forma que usa Meta, nunca el valor: sirve para saber cuál se pegó mal.
      forma: { secreto: /^[0-9a-f]{32}$/.test(env.META_APP_SECRET), token: /^EAA[0-9A-Za-z]{40,}$/.test(env.META_TOKEN), cruzadas: /^EAA/.test(env.META_APP_SECRET) }, conectado: (await M({ op: "lee", k: "conectado" })).v };
    if (o.token) try { const n = await meta(env, `/${env.WA_NUMERO}?fields=display_phone_number,verified_name,quality_rating,name_status,throughput,health_status`).catch(() => meta(env, `/${env.WA_NUMERO}?fields=display_phone_number,verified_name,quality_rating`)); o.numero = n.display_phone_number; o.nombre = n.verified_name; o.calidad = n.quality_rating || ""; o.nombreEstado = n.name_status || ""; o.ritmo = n.throughput?.level || ""; o.salud = n.health_status?.can_send_message || ""; o.trabas = (n.health_status?.entities || []).flatMap((e) => (e.errors || []).map((x) => String(x.error_description || "").slice(0, 200)))
      // Lo de SIP es para centrales telefónicas: no afecta los mensajes.
      .filter((t) => !/\bSIP\b/.test(t)).map((t) => (/payment method/i.test(t) ? "Falta un medio de pago válido en Meta. Podés responder a quien te escribe, pero no iniciar conversaciones con plantillas." : t)).slice(0, 4);
      if (o.salud === "BLOCKED" && o.trabas.length && o.trabas.every((t) => t.startsWith("Falta un medio de pago"))) o.salud = "LIMITED"; } catch (e) { o.falla = e.message; }
    return o;
  }
  if (ruta === "/wa/conectar" && metodo === "POST") {
    if (env.ESP) throw falla("no_existe", 404);
    if (!env.META_APP_SECRET || !env.META_TOKEN) throw falla("faltan_claves", 503);
    const palabra = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, "");  // 64 letras: el máximo de Meta
    await M({ op: "pone", k: "palabra", v: palabra });
    await meta(env, `/${env.WA_APP}/subscriptions`, { metodo: "POST", form: { object: "whatsapp_business_account", callback_url: u.origin + "/meta", verify_token: palabra, fields: "messages,calls", access_token: env.WA_APP + "|" + env.META_APP_SECRET } });
    await meta(env, `/${env.WA_CUENTA}/subscribed_apps`, { metodo: "POST" });
    const v = new Date().toISOString(); await M({ op: "pone", k: "conectado", v });
    return { conectado: v };
  }
  const M0 = env.ESP ? caja({ ...env, ESP: "" }) : null;
  if (ruta === "/wa/redes") return metodo === "GET" ? redes(env, M, meta) : conectaRed(env, M, meta, cuerpo, M0);
  if (ruta === "/wa/conexion") return conexion(env, M, M0, meta, metodo, cuerpo || {}, { registra: (e) => registrar(e, M), cortaRed: (red) => conectaRed(env, M, meta, { a: "corta", red }, M0) });
  /* Espacios de clientes: los abren y los pausan los directores */
  if (ruta === "/wa/espacios" && metodo === "GET") return (M0 || M)({ op: "esp-lista" });
  if (ruta === "/wa/espacio" && metodo === "POST") {
    const T = M0 || M, n = corta(cuerpo.n, 60).replace(/[<>|]/g, ""), ok = (r) => { if (r.error) throw falla(r.error); return r; };
    if (cuerpo.a === "crea") { if (n.length < 2) throw falla("vacio"); const e = "e" + crypto.randomUUID().replace(/-/g, "").slice(0, 12); ok(await T({ op: "esp-crea", id: e, n })); const N = caja(base(env, e)); await N({ op: "nace", esp: e }); await N({ op: "pone", k: "bandeja:" + e, v: JSON.stringify({ cu: { n } }) }); return { id: e }; }
    if (cuerpo.a === "cambia") { if (!(await T({ op: "esp-ve", id: corta(cuerpo.id, 20) })).e) throw falla("no_existe", 404); return T({ op: "esp-cambia", id: cuerpo.id, n: n.length > 1 ? n : "", activo: typeof cuerpo.activo === "boolean" ? cuerpo.activo : undefined }); }
    throw falla("no_existe", 404);
  }
  /* Correo, avisos en el celular, conexiones y cobros */
  if (ruta === "/wa/correo") {
    if (metodo === "POST") return conectaCorreo(env, M, cuerpo);
    const v = await cuenta(M); return { casas: Object.keys(CASAS), v: v ? { dir: v.dir, n: v.n, auto: !!v.auto, firma: v.firma || "", mal: v.mal || "", rev: v.rev || 0 } : null };
  }
  if (ruta === "/wa/push") {
    const T = M0 || M, ll = await llavePush(env, T); if (metodo === "GET") return { p: ll.p };
    const s = cuerpo.s || {}, k = P.dir ? yo.toLowerCase() : P.id; if (cuerpo.a === "saca") return M({ op: "push-saca", ep: corta(cuerpo.ep, 1000), quien: k });
    if (!/^https?:\/\//.test(s.ep || "") || !/^[\w-]{80,100}$/.test(s.p256dh || "") || !/^[\w-]{20,30}$/.test(s.auth || "")) throw falla("faltan_datos");
    await M({ op: "pone", k: "push-llave", v: JSON.stringify(ll) }); return bien9(await M({ op: "push-pone", quien: k, s: { ep: corta(s.ep, 1000), p256dh: s.p256dh, auth: s.auth } }));
  }
  if (ruta === "/wa/propio" && metodo === "GET") return M({ op: "propio", linea });
  if (ruta === "/wa/propio" && metodo === "POST") {
    const a = cuerpo.a, q9 = P.dir ? yo.toLowerCase() : P.id; if (a === "prueba") return M({ op: "propio-prueba", linea, mensajes: charla9(cuerpo.mensajes), quien: q9 });
    if (!["cfg", "paso", "sabe", "examen"].includes(a)) throw falla("no_existe", 404);
    if (a === "paso" && ![0, 1, 2, 3].includes(cuerpo.paso)) throw falla("faltan_datos");
    return bien9(await M({ op: "propio-" + a, linea, quien: q9, paso: cuerpo.paso, v: cuerpo.v, id: corta(cuerpo.id, 20), a: cuerpo.que, tipo: cuerpo.tipo, cuando: cuerpo.cuando, hacer: cuerpo.hacer, borra: !!cuerpo.borra }));
  }
  if (ruta === "/wa/voces") return voces(env, M);
  if (ruta === "/wa/voz-prueba" && metodo === "POST") { const v = cuerpo.voz || {}, a = await habla(env, M, { de: v.de === "eleven" ? "eleven" : "cf", id: corta(v.id, 60) }, corta(cuerpo.texto, 300) || "¡Hola! Gracias por escribirnos. ¿En qué te puedo ayudar?"); return { crudo: { bytes: a.bytes, mime: a.mime } }; }
  if (ruta === "/wa/voz" && metodo === "POST") { const t = tel(cuerpo.tel), tx = corta(cuerpo.texto, 700), v = js((await M({ op: "lee", k: "propio" })).v, {}).voz; if (!tx) throw falla("vacio"); if (!v?.id) throw falla("voz_falta", 409); if (Date.now() - (await M({ op: "ultima", linea, tel: t })).ultima > DIA) throw falla("ventana", 409); await mandaVoz(env, M, linea, t, tx, v, P.dir ? yo.toLowerCase() : P.id); return { ok: 1 }; }
  if (ruta === "/wa/conectores") return conectores(env, M, "GET");
  if (ruta === "/wa/conector" && metodo === "POST") return conectores(env, M, "POST", cuerpo);
  if (ruta === "/wa/shopify" && metodo === "POST") return importaProductos(env, M, linea);
  if (ruta === "/wa/shopify-pedidos") { const t = tel(u.searchParams.get("tel")); return pedidosDe(env, M, t, (await M({ op: "ficha-ve", linea, tel: t })).f.mail); }
  if (ruta === "/wa/turnos" && metodo === "GET") return libres(env, M, js((await M({ op: "lee", k: "bandeja:" + linea })).v, {}).cu?.z);
  if (ruta === "/wa/cobros" && metodo === "GET") return M({ op: "cobro-lista", linea });
  if ((ruta === "/wa/turno" || ruta === "/wa/cobro") && metodo === "POST") {
    const t = tel(cuerpo.tel), F = await M({ op: "ficha-ve", linea, tel: t }), q9 = P.dir ? yo.toLowerCase() : P.id, x = await M({ op: "ultima", linea, tel: t }); if (Date.now() - x.ultima > DIA) throw falla("ventana", 409);
    const va = async (envio, texto) => { const r = await despacha(env, M, linea, t, envio); await M({ op: "guarda", msjs: [{ ...r, linea, yo: 1, quien: q9, texto, ts: Date.now() }] }); };
    if (ruta === "/wa/cobro") { const r = await cobra(env, M, { tel: t, desc: cuerpo.desc, val: cuerpo.val, linea, quien: q9 }); await va(r.envio, r.texto); return { ok: 1, url: r.url }; }
    const r = await agendaT(env, M, { t: cuerpo.t, tel: t, nombre: F.nombre, correo: cuerpo.invita ? F.f.mail : "", z: F.z }); await M({ op: "nota9", linea, tel: t, texto: "Turno agendado: " + r.texto }); if (cuerpo.avisa) await va({ type: "text", text: { body: `Listo, quedó agendado: ${r.texto} h.` } }, `Listo, quedó agendado: ${r.texto} h.`); return { ok: 1, texto: r.texto };
  }
  if (ruta === "/wa/incrustar") { if (!env.ESP) throw falla("solo_cliente", 409); if (metodo === "POST") await M({ op: "pone", k: "inc", v: JSON.stringify({ dom: dominios(cuerpo.dom) }) }); return { dom: js((await M({ op: "lee", k: "inc" })).v, {}).dom || [] }; }
  /* Llamadas */
  if (ruta === "/wa/llamadas" && metodo === "GET") return M({ op: "llam-lista", linea });
  if (ruta === "/wa/llamadas-ajuste") {
    if (!env.WA_NUMERO) throw falla("sin_whatsapp", 409);
    if (metodo === "POST" && !P.dir && !P.areas.includes("canales")) throw falla("sin_permiso", 403);
    if (metodo === "POST") { await meta(env, `/${env.WA_NUMERO}/settings`, { metodo: "POST", cuerpo: { calling: { status: cuerpo.on ? "ENABLED" : "DISABLED", ...(cuerpo.on ? { call_icon_visibility: "DEFAULT", callback_permission_status: "ENABLED" } : {}) } } }); return { on: !!cuerpo.on }; }
    const j = await meta(env, `/${env.WA_NUMERO}/settings`); return { on: j.calling?.status === "ENABLED" };
  }
  if (ruta === "/wa/llamada" && metodo === "GET" && !u.searchParams.get("id")) { const { l } = await M({ op: "llam-suenan", linea }), v = []; for (const x of l) if (!P.solo || (await M({ op: "ve", linea, tel: x.tel, solo: P })).ok) v.push(x); return { l: v }; }
  if (ruta === "/wa/llamada" && metodo === "GET") { const { l } = await M({ op: "llam-ve", linea, id: corta(u.searchParams.get("id"), 200) }); if (!l) throw falla("no_existe", 404); return { st: l.st, quien: l.quien, dur: l.dur, tel: l.tel, ...(l.quien === (P.dir ? yo.toLowerCase() : P.id) || l.st === "suena" ? { sdp: l.sdp } : {}) }; }
  if (ruta === "/wa/llamada-permiso") {
    const t = tel(metodo === "GET" ? u.searchParams.get("tel") : cuerpo.tel); if (RED.test(t)) throw falla("solo_whatsapp", 409); if (metodo === "GET") return permisoLlam(env, meta, t);
    if (Date.now() - (await M({ op: "ultima", linea, tel: t })).ultima > DIA) throw falla("ventana", 409);
    const texto = corta(cuerpo.texto, 300) || "¿Podemos llamarte por acá?", r = await despacha(env, M, linea, t, PEDIDO(texto)); await M({ op: "guarda", msjs: [{ ...r, linea, yo: 1, quien: P.dir ? yo.toLowerCase() : P.id, texto: texto + "\n[Pedido para llamar]", ts: Date.now() }] }); return { ok: 1 };
  }
  if (ruta === "/wa/llamada" && metodo === "POST") return llamada(env, M, meta, linea, P.dir ? yo.toLowerCase() : P.id, cuerpo, tel);
  if (ruta === "/wa/plantillas" && metodo === "GET") return { plantillas: await plantillas(env, M) };
  if (ruta === "/wa/plantilla" && metodo === "POST") return creaPlantilla(env, M, cuerpo);
  if (ruta === "/wa/plantilla-borrar" && metodo === "POST") {
    if (!/^[a-z0-9_]{1,512}$/.test(cuerpo.nombre || "")) throw falla("nombre_plantilla");
    await meta(env, `/${env.WA_CUENTA}/message_templates?name=${cuerpo.nombre}`, { metodo: "DELETE" });
    return { ok: 1 };
  }
  if (ruta === "/wa/borrar" && metodo === "POST") return M({ op: "borra", linea, tel: tel(cuerpo.tel) });
  /* La bandeja de la plataforma: lo mismo, más lo que anota el equipo */
  const quien = cuerpo?.api ? "api" : P.dir ? yo.toLowerCase() : P.id;
  if (ruta === "/wa/bandeja" && metodo === "GET") {
    await M({ op: "vivo", quien }); const j = await M({ op: "bandeja", linea, quien, solo: P.solo ? P : null });
    if (!P.dir) { const mios = new Set(j.chats.map((c) => c.tel)); if (P.solo) j.avisos = j.avisos.filter((a) => a.tel && mios.has(a.tel)); if (!P.areas.includes("bandeja") && !P.areas.includes("contactos") && !P.areas.includes("difusiones")) { j.chats = []; j.avisos = []; } }
    return { ...j, llam: P.dir || P.areas.includes("bandeja") ? (P.solo ? j.llam.filter((l) => j.chats.some((c) => c.tel === l.tel)) : j.llam) : [], yo: { n: yo, id: quien, dir: !!P.dir, areas: P.areas || null, solo: !!P.solo } };
  }
  /* Quién soy, mi estado y mis avisos */
  if (ruta === "/wa/yo" && metodo === "GET") return { n: yo, id: quien, dir: !!P.dir, areas: P.areas || null, ...(P.esp ? { esp: { id: P.esp, n: P.espN } } : {}) };
  if (ruta === "/wa/mio" && metodo === "POST") { const p = cuerpo.pref && typeof cuerpo.pref === "object" ? cuerpo.pref : null; if (p && JSON.stringify(p).length > 20000) throw falla("muy_largo", 413); return M({ op: "mio", quien, nombre: yo, pausa: typeof cuerpo.pausa === "boolean" ? cuerpo.pausa : undefined, pref: p }); }
  // Quien ve solo sus chats no puede abrir ni tocar los de otros, aunque conozca el número.
  /* Personas */
  if (ruta === "/wa/personas" && metodo === "GET") return { ...(await M({ op: "personas", linea })), roles: ROLES };
  if (ruta === "/wa/persona" && metodo === "POST") {
    const conEsp = (c) => (env.ESP ? env.ESP + "." : "") + c;
    const a = cuerpo.a, clave = () => (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, ""), ok = (r) => { if (r.error) throw falla(r.error); return r; };
    if (a === "crea" || a === "cambia") {
      const x = cuerpo.v || {}, v = { n: corta(x.n, 40).replace(/[<>|]/g, ""), mail: corta(x.mail, 120).toLowerCase(), roles: (Array.isArray(x.roles) ? x.roles : []).filter((r) => Object.hasOwn(ROLES, r)), equipos: (Array.isArray(x.equipos) ? x.equipos : []).slice(0, 30).map((e) => corta(e, 40)).filter(Boolean), solo: !!x.solo };
      if (v.n.length < 2 || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(v.mail) || !v.roles.length) throw falla("faltan_datos");
      if (a === "cambia") return ok(await M({ op: "persona", linea, a, id: corta(cuerpo.id, 40), v }));
      const c = clave(); ok(await M({ op: "persona", linea, a, v, h: await huella(c) })); return { codigo: conEsp(c) };
    }
    if (!["link", "activa", "borra"].includes(a) || cuerpo.id === P.id) throw falla("no_existe", 404);
    const c = a === "link" ? clave() : "", r = ok(await M({ op: "persona", linea, a, id: corta(cuerpo.id, 40), h: c ? await huella(c) : "" })); return c ? { ...r, codigo: conEsp(c) } : r;
  }
  if (ruta === "/wa/registro" && metodo === "GET") return M({ op: "registro", linea });
  /* Soporte: cada persona ve sus pedidos; los directores, todos */
  const mios = P.dir ? "" : P.id;
  if (ruta === "/wa/tickets" && metodo === "GET") return M({ op: "tickets", linea, solo: mios });
  if (ruta === "/wa/ticket" && metodo === "POST") {
    const texto = corta(cuerpo.texto, 4000), asunto = corta(cuerpo.asunto, 100), st = ["Abierto", "Resuelto"].includes(cuerpo.st) ? cuerpo.st : "";
    if (!cuerpo.id && (!texto || !asunto)) throw falla("faltan_datos"); const r = await M({ op: "ticket", linea, id: +cuerpo.id || 0, asunto, texto, st, quien, nombre: yo, solo: mios }); if (r.error) throw falla(r.error, 404); return r;
  }
  /* Perfil del negocio: lo que ve la gente al tocar el nombre en WhatsApp */
  if (ruta === "/wa/perfil" && metodo === "GET") return { perfil: (await meta(env, `/${env.WA_NUMERO}/whatsapp_business_profile?fields=about,address,description,email,profile_picture_url,websites,vertical`)).data?.[0] || {} };
  if (ruta === "/wa/perfil" && metodo === "POST") {
    const c = { messaging_product: "whatsapp", address: corta(cuerpo.address, 256), description: corta(cuerpo.description, 512), email: corta(cuerpo.email, 128), websites: (Array.isArray(cuerpo.websites) ? cuerpo.websites : []).map((w) => corta(w, 256)).filter(Boolean).slice(0, 2) };
    if (corta(cuerpo.about, 139)) c.about = corta(cuerpo.about, 139); if (/^[A-Z_]{3,30}$/.test(cuerpo.vertical || "")) c.vertical = cuerpo.vertical;
    if (cuerpo.archivo) { const f = /^[\w-]{36}$/.test(cuerpo.archivo) && (await leeArchivo(env, "sub:" + cuerpo.archivo)); if (!f || !/^image\/(jpeg|png)$/.test(f.mime)) throw falla("tipo_archivo"); c.profile_picture_handle = await subeRef(env, f); await borraArchivo(env, "sub:" + cuerpo.archivo); }
    await meta(env, `/${env.WA_NUMERO}/whatsapp_business_profile`, { metodo: "POST", cuerpo: c }); return { ok: 1 };
  }
  // Un archivo para una plantilla o para el perfil: queda guardado hasta que se usa.
  if (ruta === "/wa/plantilla-archivo" && metodo === "POST") { const f = cuerpo.archivo; if (!(f instanceof File) || !f.size) throw falla("falta_archivo"); const a = await deForm(f), t = tipoDe(a.mime, a.bytes.length); if (t.pesado) throw falla("archivo_pesado", 413); 
    // Una plantilla que ya existía en Meta y a la que le falta su archivo acá.
    if (cuerpo.nombre) { const n = corta(cuerpo.nombre, 512), p = (await plantillas(env, M)).find((x) => x.nombre === n); if (!p?.cab) throw falla("sin_plantilla", 404); if (p.cab !== t.k) throw falla("tipo_archivo"); await guardaArchivo(env, "tpl:" + n, a.bytes, a.mime, a.nombre); await M({ op: "pone", k: "tplm:" + n, v: JSON.stringify({ mime: a.mime }) }); await M({ op: "pone", k: `tplid:${linea}:${n}`, v: "{}" }); return { ok: 1 }; }
    const i = crypto.randomUUID(); await guardaArchivo(env, "sub:" + i, a.bytes, a.mime, a.nombre); return { id: i, k: t.k };
  }
  // Un archivo para los bots o para las respuestas guardadas: queda en la plataforma.
  if (ruta === "/wa/material" && metodo === "POST") {
    if (cuerpo.archivo instanceof File) { if (!cuerpo.archivo.size) throw falla("falta_archivo"); const a = await deForm(cuerpo.archivo), t = tipoDe(a.mime, a.bytes.length); if (t.raro) throw falla("tipo_archivo"); if (t.pesado) throw falla("archivo_pesado", 413); const i = crypto.randomUUID(); await guardaArchivo(env, "bib:" + i, a.bytes, a.mime, a.nombre); return { id: i, k: t.k, nom: a.nombre, mime: a.mime }; }
    throw falla("falta_archivo");
  }
  if (ruta === "/wa/material" && metodo === "GET") { const a = await leeArchivo(env, "bib:" + corta(u.searchParams.get("id"), 40)); if (!a) throw falla("archivo_vencido", 404); return { crudo: a }; }
  if (ruta === "/wa/material-enviar" && metodo === "POST") {
    const a = cuerpo.a || {}; if (!/^[\w-]{36}$/.test(a.id || "") || !["image", "video", "audio", "document", "sticker"].includes(a.k)) throw falla("falta_archivo");
    const r = await M({ op: "material", linea, tel: tel(cuerpo.tel), a: { id: a.id, k: a.k, nom: corta(a.nom, 100), mime: corta(a.mime, 80) }, texto: corta(cuerpo.texto, 1000), quien }); if (r.error) throw falla(r.error, 409); return r;
  }
  if (ruta === "/wa/etapas" && metodo === "POST") {
    const l = (Array.isArray(cuerpo.l) ? cuerpo.l : []).slice(0, 20).map((x) => ({ de: Number.isInteger(x.de) ? x.de : -1, n: corta(x.n, 40), c: /^#[0-9a-f]{6}$/i.test(x.c || "") ? x.c : "#2f6b53" })); if (l.length < 2 || l.some((x) => !x.n) || new Set(l.map((x) => x.n.toLowerCase())).size !== l.length) throw falla("etapas_mal");
    const z = (n) => Math.max(-1, Math.min(Number.isInteger(n) ? n : -1, l.length - 1)); return M({ op: "etapas", linea, l, a: Math.max(0, z(cuerpo.a)), tipo: { g: z(cuerpo.tipo?.g), p: z(cuerpo.tipo?.p) } });
  }
  if (ruta === "/wa/etiqueta" && metodo === "POST") { const de = corta(cuerpo.de, 40), a = cuerpo.a === null ? null : corta(cuerpo.a, 40); if (a === "" || (!de && !a)) throw falla("vacio"); return M({ op: "etiqueta", linea, de, a }); }
  if (ruta === "/wa/recorridos" && metodo === "GET") return M({ op: "recorridos", linea, dias: [7, 30, 90].includes(+u.searchParams.get("dias")) ? +u.searchParams.get("dias") : 30 });
  if (ruta === "/wa/recorrido" && metodo === "GET") { const g = (k) => corta(u.searchParams.get(k), 512); if (!g("tpl") && !g("camp") && !g("bot")) throw falla("no_existe", 404); return M({ op: "viajes", linea, tpl: g("tpl"), camp: g("camp"), bot: g("bot"), dias: [7, 30, 90].includes(+g("dias")) ? +g("dias") : 30 }); }
  if (ruta === "/wa/bot-registros" && metodo === "GET") return M({ op: "botregistros", linea, id: corta(u.searchParams.get("bot"), 40), dias: Math.max(1, Math.min(+u.searchParams.get("dias") || 30, 90)) });
  /* Archivos dentro del chat */
  if (ruta === "/wa/archivo" && metodo === "GET") {
    const i = corta(u.searchParams.get("id"), 200), { m } = await M({ op: "msj", linea, id: i }), med = js(m?.med, null); if (!med) throw falla("no_existe", 404);
    if (P.solo && !(await M({ op: "ve", linea, tel: m.tel, solo: P })).ok) throw falla("sin_permiso", 403);
    let a = await leeArchivo(env, med.bib ? "bib:" + med.bib : i); if (!a && med.id) a = await bajaMeta(env, i, med).catch(() => null); if (!a) throw falla("archivo_vencido", 404);
    return { crudo: a };
  }
  if (ruta === "/wa/archivo" && metodo === "POST") {
    const f = cuerpo.archivo; if (!(f instanceof File) || !f.size) throw falla("falta_archivo");
    const para = tel(cuerpo.tel), a = await deForm(f), t = tipoDe(a.mime, a.bytes.length); if (t.raro) throw falla("tipo_archivo"); if (t.pesado) throw falla("archivo_pesado", 413);
    if (Date.now() - (await M({ op: "ultima", linea, tel: para })).ultima > DIA) throw falla("ventana", 409);
    const cap = /audio|sticker/.test(t.k) ? "" : corta(cuerpo.texto, 1000), id = RED.test(para) ? "@" + (await subeRed(env, a, para)) : await subeMeta(env, linea, a);
    const r = await despacha(env, M, linea, para, { type: t.k, [t.k]: { id, ...(cap ? { caption: cap } : {}), ...(t.k === "document" ? { filename: a.nombre } : {}) } }), ts = Date.now();
    await guardaArchivo(env, r.id, a.bytes, a.mime, a.nombre);
    await M({ op: "guarda", msjs: [{ ...r, linea, yo: 1, quien, texto: "[" + QUE[t.k] + "]" + (cap || t.k === "document" ? " " + (cap || a.nombre) : ""), ts, med: { k: t.k, mime: a.mime, nom: t.k === "document" ? a.nombre : "", cap } }] }); return { ...r, ts };
  }
  if (ruta === "/wa/reaccionar" && metodo === "POST") {
    const para = tel(cuerpo.tel), emoji = corta(cuerpo.emoji, 12); if (Date.now() - (await M({ op: "ultima", linea, tel: para })).ultima > DIA) throw falla("ventana", 409);
    const r = await despacha(env, M, linea, para, { type: "reaction", reaction: { message_id: corta(cuerpo.id, 200), emoji } }); await M({ op: "guarda", msjs: [{ ...r, linea, yo: 1, quien, texto: emoji ? "Reaccionó con " + emoji : "Sacó su reacción", ts: Date.now(), ref: corta(cuerpo.id, 200) }] }); return { ok: 1 };
  }
  // Le muestra "escribiendo…" a la persona. WhatsApp marca el mensaje como leído al mismo tiempo.
  if (ruta === "/wa/escribiendo" && metodo === "POST") { const x = await M({ op: "ultima", linea, tel: tel(cuerpo.tel) }); if (RED.test(cuerpo.tel)) { if (x.ban.esc && Date.now() - x.ultima < DIA) await gesto(env, M, meta, cuerpo.tel, "typing_on").catch(() => {}); return { ok: 1 }; } if (x.ban.esc && x.id && Date.now() - x.ultima < DIA) await meta(env, `/${env.WA_NUMERO}/messages`, { metodo: "POST", cuerpo: { messaging_product: "whatsapp", status: "read", message_id: x.id, typing_indicator: { type: "text" } } }).catch(() => {}); return { ok: 1 }; }
  if (ruta === "/wa/noleido" && metodo === "POST") return M({ op: "noleido", linea, tel: tel(cuerpo.tel) });
  if (ruta === "/wa/ia-segmento" && metodo === "POST") return armaSegmento(env, { quien, texto: corta(cuerpo.texto, 600), campos: (Array.isArray(cuerpo.campos) ? cuerpo.campos : []).slice(0, 130).map((c) => ({ k: corta(c.k, 60), n: corta(c.n, 60), o: (c.o || []).slice(0, 10).map((x) => corta(x, 30)), v: (c.v || []).slice(0, 60).map((x) => corta(x, 60)) })).filter((c) => c.k) });
  if (ruta === "/wa/ia-plantilla" && metodo === "POST") return mejora(env, { quien, texto: corta(cuerpo.texto, 1024), modo: corta(cuerpo.modo, 3) });
  if (ruta === "/wa/traducir" && metodo === "POST") return traduce(env, { texto: corta(cuerpo.texto, 3000), a: corta(cuerpo.a, 30) || "español", quien });
  /* Copia de los chats */
  if (ruta === "/wa/exportar" && metodo === "GET") return M({ op: "exporta", linea });
  if (ruta === "/wa/importar" && metodo === "POST") {
    const T = (v) => RED.test(v) ? v : String(v || "").replace(/\D/g, "").slice(0, 15), l = (v, n) => (Array.isArray(v) ? v : []).slice(0, n);
    return M({ op: "importa", linea, contactos: l(cuerpo.contactos, 3000).map((c) => ({ tel: T(c.tel), nombre: corta(c.nombre, 120), ficha: c.ficha && js(c.ficha, null) && String(c.ficha).length < 5000 ? String(c.ficha) : "" })).filter((c) => c.tel.length >= 8), mensajes: l(cuerpo.mensajes, 3000).map((m) => ({ id: corta(m.id, 200), tel: T(m.tel), yo: !!m.yo, quien: corta(m.quien, 40), texto: corta(m.texto, 5000), ts: +m.ts || 0, estado: corta(m.estado, 12) })).filter((m) => m.id && m.tel.length >= 8 && m.ts > 0 && m.ts <= Date.now()) });
  }
  if (ruta === "/wa/plataforma" && metodo === "POST") { const v = Object.fromEntries(["codigo", "estilo", "vista", "h"].map((k) => [k, String(cuerpo[k] || "")])); if (!v.codigo || !v.vista) throw falla("faltan_datos"); return M({ op: "plataforma", v }); }
  if (ruta === "/wa/ajustes" && metodo === "POST") { if (cuerpo.v?.cw) cuerpo.v.cw.dom = dominios(cuerpo.v.cw.dom); const v = JSON.stringify(cuerpo.v || {}); if (v.length > 90000) throw falla("muy_largo", 413); return M({ op: "pone", k: "bandeja:" + linea, v }); }
  if (ruta === "/wa/ficha" && metodo === "POST") {
    const FI = { w: 40, st: 20, g: 40, et: 0, val: 0, tags: [], fav: 1, opt: 1, mail: 120, city: 80, src: 40 }, cambios = {};
    if (cuerpo.cambios?.at && typeof cuerpo.cambios.at === "object") cambios.at = Object.fromEntries(Object.entries(cuerpo.cambios.at).slice(0, 40).filter(([k]) => /^[a-z0-9_]{1,40}$/.test(k)).map(([k, v]) => [k, corta(v, 200)]));
    for (const [k, f] of Object.entries(FI)) if (Object.hasOwn(cuerpo.cambios || {}, k)) { const v = cuerpo.cambios[k]; cambios[k] = Array.isArray(f) ? (Array.isArray(v) ? v : []).slice(0, 30).map((x) => corta(x, 40)).filter(Boolean) : f === 0 ? Math.max(0, Math.min(+v || 0, 1e12)) : f === 1 ? !!v : v === null ? null : corta(v, f); }
    if (!Object.keys(cambios).length) return { ok: 1 };
    const r = await M({ op: "ficha", linea, tel: tel(cuerpo.tel), cambios, quien, limita: !P.dir && !P.areas.includes("campos") });
    // Bloquear acá también bloquea en WhatsApp: deja de poder escribir.
    if (!RED.test(cuerpo.tel) && (cambios.st === "Bloqueado" || cuerpo.desbloquea)) r.bloqueo = await meta(env, `/${env.WA_NUMERO}/block_users`, { metodo: cambios.st === "Bloqueado" ? "POST" : "DELETE", cuerpo: { messaging_product: "whatsapp", block_users: [{ user: "+" + tel(cuerpo.tel) }] } }).then(() => 1, () => 0);
    return r;
  }
  if (ruta === "/wa/nota" && metodo === "POST") { const texto = corta(cuerpo.texto, 4000); if (!texto) throw falla("vacio"); return M({ op: "nota", linea, tel: tel(cuerpo.tel), k: cuerpo.k === "e" ? "e" : "n", texto, quien, ts: Date.now() }); }
  if (ruta === "/wa/contacto" && metodo === "POST") { const nombre = corta(cuerpo.nombre, 120); if (!nombre) throw falla("vacio"); return M({ op: "contacto", linea, tel: tel(cuerpo.tel), nombre }); }
  // Queda anotado quién se lleva algo y quién intenta una captura de pantalla.
  if (ruta === "/wa/descargo" && metodo === "POST") { const q = corta(cuerpo.que, 120); if (!q) throw falla("vacio"); await M({ op: "anota", linea, quien: yo, que: q === "captura" ? "Intentó sacar una captura de pantalla" : "Descargó " + q }); return { ok: 1 }; }
  if (ruta === "/wa/chats" && metodo === "GET") return M({ op: "chats", linea });
  if (ruta === "/wa/chat" && metodo === "GET") return M({ op: "chat", linea, tel: tel(u.searchParams.get("tel")) });
  if (ruta === "/wa/leido" && metodo === "POST") {
    const t = tel(cuerpo.tel), x = await M({ op: "ultima", linea, tel: t }); if (x.ban.vis && RED.test(t)) await gesto(env, M, meta, t, "mark_seen").catch(() => {}); else if (x.ban.vis && x.id) await meta(env, `/${env.WA_NUMERO}/messages`, { metodo: "POST", cuerpo: { messaging_product: "whatsapp", status: "read", message_id: x.id } }).catch(() => {});
    return M({ op: "leido", linea, tel: t, ts: Math.min(+cuerpo.ts || 0, Date.now() + 3e5) });
  }
  if (ruta === "/wa/enviar" && metodo === "POST") {
    const para = tel(cuerpo.tel); if (!env.META_TOKEN && !RED.test(para)) throw env.ESP ? falla("sin_whatsapp", 409) : falla("faltan_claves", 503);
    let texto = String(cuerpo.texto || "").trim().slice(0, 4000), envio = { type: "text", text: { body: texto } };
    if (cuerpo.plantilla) {
      if (RED.test(para)) throw falla("solo_whatsapp", 409);
      const p = (await plantillas(env, M)).find((x) => x.nombre === cuerpo.plantilla && x.idioma === cuerpo.idioma && x.estado === "APPROVED" && x.simple);
      if (!p) throw falla("sin_plantilla", 404);
      const v = Object.fromEntries(p.datos.map((k) => [k, String(cuerpo.valores?.[k] || "").replace(/\s+/g, " ").trim().slice(0, 300)]));
      if (p.datos.some((k) => !v[k])) throw falla("faltan_datos");
      ({ envio, texto } = armar(p, v));
    } else {
      if (!texto) throw falla("vacio");
      // Regla de WhatsApp: texto libre solo dentro de las 24 h desde el último mensaje de la persona.
      const x = await M({ op: "ultima", linea, tel: para }); if (Date.now() - x.ultima > DIA) throw falla("ventana", 409);
      if (x.ban.nom && !cuerpo.api) { texto = `*${yo}*\n${texto}`; envio.text.body = texto; }
      if (cuerpo.ref) envio.context = { message_id: corta(cuerpo.ref, 200) };
    }
    const r = await despacha(env, M, linea, para, envio), ts = Date.now();
    await M({ op: "guarda", msjs: [{ ...r, linea, yo: 1, quien, texto, ts, estado: "", ref: cuerpo.plantilla ? "" : corta(cuerpo.ref, 200), med: envio.template?.components?.[0]?.type === "header" ? { k: envio.template.components[0].parameters[0].type, tpl: cuerpo.plantilla } : null }] });
    if (cuerpo.plantilla) await M({ op: "anotapl", linea, tel: r.tel, id: r.id, tpl: cuerpo.plantilla, via: cuerpo.api ? "api" : "chat" });
    return { ...r, ts };
  }
  /* Difusiones y reportes */
  if (ruta === "/wa/difusiones" && metodo === "GET") return M({ op: "difusiones", linea });
  if (ruta === "/wa/difundir" && metodo === "POST") {
    const nombre = corta(cuerpo.nombre, 80); if (!nombre) throw falla("vacio");
    const p = (await plantillas(env, M)).find((x) => x.nombre === cuerpo.plantilla && x.idioma === cuerpo.idioma && x.estado === "APPROVED" && x.simple); if (!p) throw falla("sin_plantilla", 404);
    const valores = Object.fromEntries(p.datos.map((k) => { const o = cuerpo.valores?.[k] || {}; return [k, { t: ["nombre", "ciudad"].includes(o.t) ? o.t : "fijo", v: corta(o.v, 300) }]; }));
    if (p.datos.some((k) => valores[k].t === "fijo" && !valores[k].v)) throw falla("faltan_datos"); if (corta(cuerpo.etiqueta, 40)) valores.__tag = corta(cuerpo.etiqueta, 40);
    const tels = (Array.isArray(cuerpo.tels) ? cuerpo.tels : []).map((t) => String(t).replace(/\D/g, "")).filter((t) => t.length >= 8 && t.length <= 15), cuando = +cuerpo.cuando || Date.now();
    if (cuando > Date.now() + 366 * DIA) throw falla("fecha");
    const r = await M({ op: "difunde", linea, nombre, plantilla: p, valores, tels, audiencia: corta(cuerpo.audiencia, 200), equipo: corta(cuerpo.equipo, 40), cuando: Math.max(cuando, Date.now()), quien });
    if (r.error) throw falla(r.error); return r;
  }
  if (ruta === "/wa/difusion" && metodo === "POST") { const r = await M({ op: "difcambia", linea, id: +cuerpo.id || 0, a: cuerpo.a, cuando: +cuerpo.cuando || 0 }); if (r.error) throw falla(r.error, 404); return r; }
  if (ruta === "/wa/grupo" && metodo === "GET") return M({ op: "grupo", linea, id: +u.searchParams.get("id") || 0, cual: u.searchParams.get("cual") });
  if (ruta === "/wa/reporte" && metodo === "GET") return M({ op: "reporte", linea, dias: [7, 30, 90].includes(+u.searchParams.get("dias")) ? +u.searchParams.get("dias") : 7, antes: u.searchParams.get("antes") === "1" });
  /* Bots, agentes, comercio, secuencias y formularios: cada cosa se guarda por separado */
  const id = (v) => { if (!/^[\w-]{1,40}$/.test(v || "")) throw falla("no_existe", 404); return v; }, bien = (r) => { if (r.error) throw falla(r.error, r.error === "ventana" ? 409 : 400); return r; };
  const charla = charla9;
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
  if (ruta === "/wa/preguntar" && metodo === "POST") return M({ op: "preguntar", linea, mensajes: charla(cuerpo.mensajes), quien, nombre: yo });
  if (ruta === "/wa/visto" && metodo === "POST") return M({ op: "visto", linea, quien });
  if (ruta === "/wa/usos" && metodo === "GET") {
    const r = await M({ op: "usos", linea, dias: [7, 30, 90].includes(+u.searchParams.get("dias")) ? +u.searchParams.get("dias") : 30 });
    // Quien no ve todos los chats recibe los números, sin lo que se habló.
    if (!P.dir && (P.solo || !P.areas.includes("bandeja"))) { r.analisis = r.analisis.map((a) => ({ puntaje: a.puntaje, ts: a.ts })); r.anuncios = r.anuncios.map((a) => ({ ...a, tels: "" })); }
    return r;
  }
  const nd = [7, 30, 90].includes(+u.searchParams.get("dias")) ? +u.searchParams.get("dias") : 30;
  if (ruta === "/wa/entregas" && metodo === "GET") return M({ op: "entregas", linea });
  if (ruta === "/wa/reenviar" && metodo === "POST") return bien(await M({ op: "reenviar", linea, id: +cuerpo.id || 0 }));
  if (ruta === "/wa/reporte-auto" && metodo === "GET") return M({ op: "reporte-auto", linea, dias: nd });
  if (ruta === "/wa/ventas" && metodo === "GET") return M({ op: "ventas", linea, dias: nd });
  if (ruta === "/wa/persona-paso" && metodo === "POST") return bien(await M({ op: "persona-paso", linea, id: id(cuerpo.id) }));
  if (ruta === "/wa/ganchos" && metodo === "GET") return M({ op: "ganchos", linea });
  if (ruta === "/wa/gancho" && metodo === "POST") {
    if (cuerpo.a !== "crea") return M({ op: "gancho", linea, a: cuerpo.a, id: id(cuerpo.id) });
    let l; try { l = urlBuena(cuerpo.url); } catch { throw falla("url"); }
    const ev = (Array.isArray(cuerpo.ev) ? cuerpo.ev : []).filter((e) => EVENTOS.includes(e)); if (!ev.length) throw falla("faltan_datos"); return bien(await M({ op: "gancho", linea, a: "crea", url: l, ev }));
  }
  if (ruta === "/wa/claves" && metodo === "GET") return M({ op: "claves", linea });
  if (ruta === "/wa/clave" && metodo === "POST") {
    if (cuerpo.borra) { const h = String(cuerpo.borra).slice(0, 64); if (M0) await M0({ op: "esp-saca", k: "k:" + h, esp: env.ESP }); await M({ op: "inc-limpia" }); return M({ op: "clave", linea, borra: h }); }
    const nombre = corta(cuerpo.nombre, 60), permiso = (Array.isArray(cuerpo.permiso) ? cuerpo.permiso : []).filter((x) => PERMISOS.includes(x)).join(","); if (!nombre) throw falla("vacio"); if (!permiso) throw falla("faltan_datos");
    // Se muestra una sola vez: acá queda solo su huella.
    const clave = "cs_" + (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, "").slice(0, 44); bien(await M({ op: "clave", linea, h: await huella(clave), nombre, permiso })); if (M0) await M0({ op: "esp-pon", k: "k:" + (await huella(clave)), esp: env.ESP }); return { clave };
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
  if (ruta === "/wa/sec-frenar" && metodo === "POST") return M({ op: "secfrena", linea, id: id(cuerpo.id) });
  if (ruta === "/wa/sec-estado" && metodo === "GET") return M({ op: "secestado", linea });
  if (ruta === "/wa/opciones" && metodo === "POST") {
    const l = (Array.isArray(cuerpo.l) ? cuerpo.l : []).slice(0, 50).map((x) => ({ de: corta(x.de, 60), n: corta(x.n, 60), c: /^#[0-9a-f]{6}$/i.test(x.c || "") ? x.c : "#2f6b53" })), a = corta(cuerpo.a, 60), z = cuerpo.at || {};
    if (l.length < 2 || l.some((x) => !x.n) || new Set(l.map((x) => x.n.toLowerCase())).size !== l.length || !/^[a-z0-9_]{1,40}$/.test(z.n || "") || !corta(z.l, 60)) throw falla("etapas_mal");
    return bien(await M({ op: "opciones", linea, id: id(cuerpo.id), at: { n: z.n, l: corta(z.l, 60), t: "Lista de opciones", ...(z.oc ? { oc: 1 } : {}) }, l, a: l.some((x) => x.n === a) ? a : "" }));
  }
  if (ruta === "/wa/sec-sumar" && metodo === "POST") return bien(await M({ op: "secsuma", linea, id: id(cuerpo.id), cuando: Math.max(Date.now(), Math.min(+cuerpo.cuando || 0, Date.now() + 90 * DIA)), tels: (Array.isArray(cuerpo.tels) ? cuerpo.tels : []).slice(0, 500).map((t) => String(t).replace(/\D/g, "")) }));
  throw falla("no_existe", 404);
}
export const EVENTOS = ["Mensaje recibido", "Mensaje enviado", "Mensaje entregado", "Mensaje leído", "Mensaje no entregado", "Contacto creado", "Contacto actualizado", "Etiqueta agregada", "Etiqueta quitada", "Etapa cambiada", "Pidió la baja", "Chat asignado", "Estado cambiado", "Chat resuelto", "Pidió una persona", "Respondió una difusión", "Difusión terminada", "Bot iniciado", "Bot terminado", "Formulario completado", "Llegó desde un anuncio", "Pedido creado", "Pedido actualizado"];
export const PERMISOS = ["contactos:leer", "contactos:escribir", "mensajes:leer", "mensajes:enviar", "difusiones:leer", "reportes:leer", "comercio:leer", "comercio:escribir", "plataforma:abrir"];
export const huella = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", cod.encode(t)))].map((x) => x.toString(16).padStart(2, "0")).join("");
// Lee una página pública y se queda con el texto.
async function leeWeb(url) {
  let r; try { r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { "User-Agent": "CandlestickBot/1.0 (+https://www.somoscandlestick.com)", Accept: "text/html,text/plain" } }); } catch { throw falla("url_cerrada"); }
  if (!r.ok || !/text\/|json|xml/.test(r.headers.get("content-type") || "")) throw falla("url_cerrada");
  const t = (await r.text()).slice(0, 2e6), E = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ" };
  return t.replace(/<(script|style|noscript|svg|template|nav)[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<(br|\/p|\/div|\/li|\/h\d|\/tr|\/section)[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(+n, 0x10ffff))).replace(/&(\w+);/g, (m, k) => E[k] || " ").replace(/[ \t]+/g, " ").replace(/ *\n[\s]*/g, "\n").trim();
}
