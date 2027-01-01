// Servidor de la app de Habitat. Todo vive en un solo objeto («Sala») con su base SQLite: avisos, Comunidad, llamadas e intercesión.
// El navegador entra con el pase de Wix (se confirma con Wix y se controla que sea de ESTE sitio) y recibe un pase propio de 12 horas.
import { DurableObject, WorkerEntrypoint } from "cloudflare:workers";
import { b64u, deB64u, claves, mandar, esPush } from "./push.js";
import { conCopia, pide } from "./copia.js";

const te = new TextEncoder(), DIA = 864e5, HORA = 36e5;
const s = (v, n = 200) => (typeof v === "string" ? v : v == null ? "" : String(v)).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "").trim().slice(0, n);
const nrm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
// iglesia o pastor que no dicen nada («ninguna», «-», «no tengo») no sirven para emparejar a un líder con un adolescente
const dice = (t) => { const n = nrm(t); return /^(ningun[oa]?|no|na|n a|no tengo|sin iglesia|sin pastor|nada|nadie|x+)$/.test(n) ? "" : n; };
const OCULTOS = " AND de NOT IN (SELECT a FROM bloq WHERE de=? UNION SELECT de FROM bloq WHERE a=?)";
const idc = (n = 16) => b64u(crypto.getRandomValues(new Uint8Array(n)));
const parse = (t, d) => { try { return t ? JSON.parse(t) : d; } catch { return d; } };
class Mal extends Error { constructor(m, c = 400, x) { super(m); this.c = c; this.x = x; } }
const MIME = { "image/jpeg": "foto", "image/png": "foto", "image/webp": "foto", "image/gif": "gif", "audio/webm": "audio", "audio/mp4": "audio", "audio/ogg": "audio", "audio/mpeg": "audio", "audio/aac": "audio", "video/mp4": "video", "video/webm": "video", "video/quicktime": "video" };
const TOPE = { foto: 4e6, gif: 8e6, audio: 8e6, video: 45e6 };

const origenOk = (o, env) => !o || o === env.WEB || o === "https://habitat-cfm.org" || (env.LOCAL && /^http:\/\/localhost:\d+$/.test(o));
export default {
  async fetch(req, env) {
    // El vigía pregunta si la base contesta. No dice nada más.
    if (new URL(req.url).pathname === "/salud") return new Response(await env.SALA.get(env.SALA.idFromName("habitat")).salud());
    const o = req.headers.get("origin"), cors = { "Access-Control-Allow-Origin": o && origenOk(o, env) ? o : env.WEB, "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS", "Access-Control-Max-Age": "86400", Vary: "Origin" };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (o && !origenOk(o, env)) return new Response("no", { status: 403 });
    const r = await env.SALA.get(env.SALA.idFromName("habitat")).fetch(req);
    if (r.webSocket) return r;
    const h = new Headers(r.headers); for (const k in cors) h.set(k, cors[k]);
    return new Response(r.body, { status: r.status, headers: h });
  },
};

const ESQUEMA = `
CREATE TABLE IF NOT EXISTS conf(k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS avisos(per TEXT PRIMARY KEY, prefs TEXT, tz TEXT, hoy TEXT, clases TEXT, nom TEXT);
CREATE TABLE IF NOT EXISTS prog(per TEXT, k TEXT, prox INTEGER, PRIMARY KEY(per,k));
CREATE TABLE IF NOT EXISTS push(ep TEXT PRIMARY KEY, per TEXT, sub TEXT, t INTEGER);
CREATE INDEX IF NOT EXISTS push_per ON push(per);
CREATE TABLE IF NOT EXISTS per(id TEXT PRIMARY KEY, cod TEXT UNIQUE, nom TEXT, foto TEXT, nac TEXT, cel TEXT, pais TEXT, prov TEXT, loc TEXT, igl TEXT, pas TEXT, bio TEXT, lider INTEGER DEFAULT 0, dirige INTEGER DEFAULT 0, estado TEXT DEFAULT 'ok', vis INTEGER DEFAULT 1, visto INTEGER, alta INTEGER);
CREATE TABLE IF NOT EXISTS lazo(a TEXT, b TEXT, de TEXT, estado TEXT, t INTEGER, PRIMARY KEY(a,b));
CREATE INDEX IF NOT EXISTS lazo_b ON lazo(b);
CREATE TABLE IF NOT EXISTS bloq(de TEXT, a TEXT, PRIMARY KEY(de,a));
CREATE TABLE IF NOT EXISTS chat(id TEXT PRIMARY KEY, tipo TEXT, nom TEXT, foto TEXT, t INTEGER, ult INTEGER);
CREATE TABLE IF NOT EXISTS miem(chat TEXT, per TEXT, adm INTEGER DEFAULT 0, leido INTEGER DEFAULT 0, llego INTEGER DEFAULT 0, desde INTEGER DEFAULT 0, mudo INTEGER DEFAULT 0, PRIMARY KEY(chat,per));
CREATE INDEX IF NOT EXISTS miem_per ON miem(per);
CREATE TABLE IF NOT EXISTS msj(id INTEGER PRIMARY KEY AUTOINCREMENT, chat TEXT, de TEXT, t INTEGER, tipo TEXT, txt TEXT, arch TEXT, dur INTEGER, resp INTEGER, cid TEXT, x TEXT);
CREATE TABLE IF NOT EXISTS reac(msj INTEGER, per TEXT, e TEXT, PRIMARY KEY(msj,per));
CREATE TABLE IF NOT EXISTS carta(msj INTEGER PRIMARY KEY, abre INTEGER);
CREATE TABLE IF NOT EXISTS llama(chat TEXT, dia TEXT, min REAL, PRIMARY KEY(chat,dia));
CREATE INDEX IF NOT EXISTS msj_chat ON msj(chat,id);
CREATE UNIQUE INDEX IF NOT EXISTS msj_cid ON msj(de,cid);
CREATE TABLE IF NOT EXISTS hist(id TEXT PRIMARY KEY, de TEXT, t INTEGER, vence INTEGER, tipo TEXT, txt TEXT, arch TEXT, fondo TEXT);
CREATE TABLE IF NOT EXISTS hvis(hist TEXT, per TEXT, t INTEGER, PRIMARY KEY(hist,per));
CREATE TABLE IF NOT EXISTS arch(id TEXT PRIMARY KEY, de TEXT, uso TEXT, mime TEXT, tam INTEGER, t INTEGER);
CREATE TABLE IF NOT EXISTS denu(id TEXT PRIMARY KEY, de TEXT, contra TEXT, motivo TEXT, txt TEXT, t INTEGER, copia TEXT, res TEXT, por TEXT, tr INTEGER);
CREATE TABLE IF NOT EXISTS verif(per TEXT PRIMARY KEY, cel TEXT, nom TEXT, a1 TEXT, a2 TEXT, t INTEGER);
CREATE TABLE IF NOT EXISTS ora(id TEXT PRIMARY KEY, de TEXT, nom TEXT, pais TEXT, prov TEXT, loc TEXT, zona TEXT, txt TEXT, t INTEGER, vence INTEGER, estado TEXT, n INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS oran(ora TEXT, per TEXT, k TEXT, PRIMARY KEY(ora,per,k));
CREATE TABLE IF NOT EXISTS ayu(per TEXT, fecha TEXT, tipo TEXT, pais TEXT, zona TEXT, PRIMARY KEY(per,fecha));
CREATE INDEX IF NOT EXISTS ayu_f ON ayu(fecha);
`;
const ORAR = ["Dios te espera. Un rato a solas con Él cambia el día.", "Cerrá la puerta y quedate con el Padre.", "Hoy también te está llamando por tu nombre.", "Tu devocional de hoy ya está listo.", "Una sola cosa es necesaria. Vení a Sus pies.", "Empezá con una canción, seguí con la Palabra."];
const MOTIVOS = { ofensa: 0, spam: 0, falso: 0, plata: 1, amenaza: 1, sexual: 1, menor: 1, otro: 0 };

class Sala0 extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.env = env; this.freno = new Map(); this.llam = new Map(); ctx.blockConcurrencyWhile(async () => { this.sql.exec(ESQUEMA); for (const [k, l] of parse(this.conf("llam"), [])) if (Date.now() - l.t < 6 * HORA) this.llam.set(k, { ...l, en: new Set(l.en) }); }); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("p", "p")); }
  salud() { this.sql.exec("SELECT 1 FROM per LIMIT 1").toArray(); return "ok"; }
  q(t, ...a) { return this.sql.exec(t, ...a).toArray(); }
  u(t, ...a) { return this.q(t, ...a)[0]; }
  conf(k, v) { if (v !== undefined) this.sql.exec("INSERT OR REPLACE INTO conf VALUES(?,?)", k, v); const r = this.u("SELECT v FROM conf WHERE k=?", k); return r ? r.v : null; }
  limite(k, n, ms) { const a = Date.now(), L = (this.freno.get(k) || []).filter((t) => a - t < ms); if (L.length >= n) throw new Mal("Vas muy rápido. Esperá un ratito y probá de nuevo.", 429); L.push(a); this.freno.set(k, L); if (this.freno.size > 5000) this.freno.clear(); }

  /* ---------- pases ---------- */
  async hmac() { if (!this.hk) { let c = this.conf("clave"); if (!c) c = this.conf("clave", idc(32)); this.hk = await crypto.subtle.importKey("raw", deB64u(c), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]); } return this.hk; }
  async firma(t) { return b64u(await crypto.subtle.sign("HMAC", await this.hmac(), te.encode(t))); }
  async vale(t, f) { try { return await crypto.subtle.verify("HMAC", await this.hmac(), deB64u(f), te.encode(t)); } catch { return false; } }
  async vapid() { if (!this.vp) { let c = this.conf("vapid"); if (!c) c = this.conf("vapid", JSON.stringify(await claves())); this.vp = JSON.parse(c); } return this.vp; }
  async pase(x) { const c = b64u(te.encode(JSON.stringify(x))); return c + "." + await this.firma("p" + c); }
  async leer(t) { const [c, f] = String(t || "").split("."); if (!c || !f || !(await this.vale("p" + c, f))) return null; const x = parse(new TextDecoder().decode(deB64u(c)), null); return x && x.e > Date.now() ? x : null; }
  async url(a) { if (!a) return ""; const e = Math.ceil(Date.now() / HORA) * HORA + 24 * HORA; return "/arch/" + a + "?e=" + e + "&f=" + await this.firma("a" + a + e); }
  async entrar(tk) {
    tk = s(tk, 6000); let sitio = "";
    try { const p = JSON.parse(new TextDecoder().decode(deB64u(tk.split(".")[3]))), d = typeof p.data === "string" ? JSON.parse(p.data) : p.data; sitio = d.instance.metaSiteId; } catch {}
    if (sitio !== this.env.SITIO) throw new Mal("Ingresá de nuevo a tu cuenta.", 401);
    const r = await fetch(this.env.WIX + "/members/v1/members/my?fieldsets=FULL", { headers: { authorization: tk } });
    if (!r.ok) throw new Mal("Ingresá de nuevo a tu cuenta.", 401);
    const m = (await r.json()).member || {}; if (!m.id) throw new Mal("Ingresá de nuevo a tu cuenta.", 401);
    let rol = {}; try { rol = await (await fetch(this.env.WEB + "/api/rol", { headers: { "x-habitat-auth": tk } })).json(); } catch {}
    const dirige = rol.tutor === "director", equipo = !!(rol.tutor || rol.voluntario || rol.profe || rol.org), c = m.contact || {}, nom = [c.firstName, c.lastName].filter(Boolean).join(" ") || (m.profile && m.profile.nickname) || "";
    if (this.u("SELECT id FROM per WHERE id=?", m.id)) this.sql.exec("UPDATE per SET dirige=? WHERE id=?", dirige ? 1 : 0, m.id);
    return { s: await this.pase({ i: m.id, e: Date.now() + 12 * HORA, d: dirige ? 1 : 0, q: equipo ? 1 : 0, n: s(nom, 60) }), nom, dirige, equipo };
  }

  /* ---------- entrada ---------- */
  async fetch(req) {
    const U = new URL(req.url), J = (b, c = 200, h = {}) => new Response(JSON.stringify(b), { status: c, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...h } });
    try {
      if (U.pathname.startsWith("/arch/") && (req.method === "GET" || req.method === "HEAD")) return await this.bajar(U, req);
      if (U.pathname === "/zona") return J(this.zona(U.searchParams));
      if (U.pathname === "/estado") return J({ abierto: this.abierto() }, 200, { "Cache-Control": "public, max-age=120" });
      if (U.pathname === "/vapid") return J({ k: (await this.vapid()).pub }, 200, { "Cache-Control": "public, max-age=86400" });
      if (U.pathname === "/ws") return await this.enchufe(req);
      if (U.pathname === "/entrar" && req.method === "POST") { if (+req.headers.get("content-length") > 20000) throw new Mal("Es demasiado largo.", 413); this.limite("in" + (req.headers.get("cf-connecting-ip") || ""), 40, 6e5); return J(await this.entrar((await req.json()).t)); }
      const yo = await this.leer((req.headers.get("authorization") || "").replace(/^Bearer /, "")); if (!yo) throw new Mal("sesion", 401);
      if (U.pathname === "/subir" && req.method === "PUT") return J(await this.subir(yo, U, req));
      if (U.pathname !== "/api" || req.method !== "POST") return J({ error: "no" }, 404);
      const t = await req.text(); if (t.length > 60000) throw new Mal("Es demasiado largo.");
      const x = parse(t, {}), f = "op_" + s(x.op, 30); if (!/^op_[a-zA-Z]+$/.test(f) || typeof this[f] !== "function") throw new Mal("no", 404);
      return J((await this[f](yo, x)) || { ok: true });
    } catch (e) { if (e instanceof Mal) return J({ error: e.message, ...(e.x || {}) }, e.c); console.error(e.stack || e); return J({ error: "Algo falló. Probá de nuevo." }, 500); }
  }

  /* ---------- archivos: privados, se bajan solo con un link firmado que vence ---------- */
  async subir(yo, U, req) {
    const mime = s(req.headers.get("content-type"), 60).split(";")[0].toLowerCase(), clase = MIME[mime], uso = U.searchParams.get("uso"), tam = +req.headers.get("content-length") || 0;
    if (!clase) throw new Mal("Ese tipo de archivo no se puede mandar."); if (!["msj", "hist", "dni"].includes(uso)) throw new Mal("uso");
    if (uso === "dni" ? clase !== "foto" : !this.activo(yo)) throw new Mal("No se puede ahora.", 403);
    if (!tam || tam > TOPE[clase]) throw new Mal(clase === "video" ? "El video puede pesar hasta 45 MB. Mandá uno más corto." : "El archivo es demasiado pesado.");
    this.limite("su" + yo.i, 60, HORA); const id = idc(18);
    await this.env.ARCH.put(id, req.body, { httpMetadata: { contentType: mime } });
    this.sql.exec("INSERT INTO arch VALUES(?,?,?,?,?,?)", id, yo.i, uso, mime, tam, Date.now()); return { id, tipo: clase };
  }
  async bajar(U, req) {
    const id = U.pathname.slice(6), e = +U.searchParams.get("e"); if (!(e > Date.now()) || !(await this.vale("a" + id + e, U.searchParams.get("f") || ""))) return new Response("venció", { status: 403 });
    const ran = req.headers.get("range"), o = await this.env.ARCH.get(id, ran ? { range: req.headers } : {}); if (!o) return new Response("no está", { status: 404 });
    const h = new Headers({ "Content-Type": (o.httpMetadata && o.httpMetadata.contentType) || "application/octet-stream", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'", "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=86400" });
    if (ran && o.range) { const a = o.range.offset || 0, n = o.range.length ?? o.size - a; h.set("Content-Range", `bytes ${a}-${a + n - 1}/${o.size}`); h.set("Content-Length", String(n)); return new Response(o.body, { status: 206, headers: h }); }
    h.set("Content-Length", String(o.size)); return new Response(o.body, { headers: h });
  }
  async borrar(L) { L = L.filter(Boolean); if (!L.length) return; for (const a of L) this.sql.exec("DELETE FROM arch WHERE id=?", a); for (let i = 0; i < L.length; i += 500) await this.env.ARCH.delete(L.slice(i, i + 500)); }
  miArch(yo, id, uso) { const a = this.u("SELECT * FROM arch WHERE id=? AND de=? AND uso=?", s(id, 40), yo.i, uso); if (!a) throw new Mal("Falta el archivo."); return a; }

  /* ---------- avisos ---------- */
  async aviso(per, d, op) {
    const L = this.q("SELECT * FROM push WHERE per=?", per); if (!L.length) return 0; const v = await this.vapid(); let n = 0;
    await Promise.all(L.map(async (p) => { try { const c = await mandar(JSON.parse(p.sub), d, v, op); if (c === 404 || c === 410) this.sql.exec("DELETE FROM push WHERE ep=?", p.ep); else if (c < 300) n++; else console.warn("push", c); } catch (e) { console.warn("push", e.message); } })); return n;
  }
  op_avisos(yo) { const a = this.u("SELECT * FROM avisos WHERE per=?", yo.i); return { prefs: a ? parse(a.prefs, null) : null, aparatos: this.u("SELECT COUNT(*) n FROM push WHERE per=?", yo.i).n }; }
  async op_avisosGuardar(yo, x) {
    if (x.sub) { const b = x.sub; if (!b.keys || !esPush(b.endpoint) && !this.env.LOCAL) throw new Mal("Este navegador no permite avisos."); const sub = { endpoint: s(b.endpoint, 900), keys: { p256dh: s(b.keys.p256dh, 120), auth: s(b.keys.auth, 60) } }; this.sql.exec("INSERT OR REPLACE INTO push VALUES(?,?,?,?)", sub.endpoint, yo.i, JSON.stringify(sub), Date.now()); this.sql.exec("DELETE FROM push WHERE per=? AND ep NOT IN (SELECT ep FROM push WHERE per=? ORDER BY t DESC LIMIT 6)", yo.i, yo.i); }
    if (x.prefs) {
      const p = x.prefs, hr = (h, d) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(h) ? h : d), ds = (L) => (Array.isArray(L) ? [...new Set(L.map(Number).filter((n) => n >= 0 && n <= 6))] : [0, 1, 2, 3, 4, 5, 6]);
      const P = { orar: { on: !!(p.orar && p.orar.on), h: hr(p.orar && p.orar.h, "07:00"), d: ds(p.orar && p.orar.d) }, meta: { on: !!(p.meta && p.meta.on), h: hr(p.meta && p.meta.h, "21:00") }, clases: { on: !!(p.clases && p.clases.on) }, com: { on: !(p.com && p.com.on === false) } };
      // recordatorio de Mi año: solo días y hora, nunca qué dice la meta. Un aparato que todavía no lo conoce no lo manda, y queda como estaba
      const q = p.pasos || parse((this.u("SELECT prefs FROM avisos WHERE per=?", yo.i) || {}).prefs, {}).pasos; if (q) P.pasos = { on: !!q.on, h: hr(q.h, "09:00"), d: Array.isArray(q.d) ? ds(q.d) : [], m: q.m ? 1 : 0 };
      let tz = s(x.tz, 60); try { new Intl.DateTimeFormat("es", { timeZone: tz }); } catch { tz = "America/Argentina/Buenos_Aires"; }
      const c = (Array.isArray(x.carreras) ? x.carreras : []).map((k) => s(k, 30)).slice(0, 6);
      this.sql.exec("INSERT INTO avisos(per,prefs,tz,clases,nom) VALUES(?,?,?,?,?) ON CONFLICT(per) DO UPDATE SET prefs=excluded.prefs, tz=excluded.tz, clases=excluded.clases, nom=excluded.nom", yo.i, JSON.stringify(P), tz, JSON.stringify(c), s(yo.n, 60));
      this.programar(yo.i); await this.despertar();
    } return this.op_avisos(yo);
  }
  op_avisosQuitar(yo, x) { this.sql.exec("DELETE FROM push WHERE ep=? AND per=?", s(x.ep, 900), yo.i); }
  async op_avisosProbar(yo) { this.limite("pr" + yo.i, 5, 6e5); const n = await this.aviso(yo.i, { t: "Los avisos andan 🙌🏽", b: "Así te van a llegar los de Habitat.", u: "/intimidad.html?app=1#tiempo", k: "prueba" }, { urgente: true }); return { n }; }
  op_hoy(yo, x) { this.sql.exec("UPDATE avisos SET hoy=? WHERE per=?", JSON.stringify({ d: s(x.d, 10), s: Math.max(0, +x.s || 0), m: Math.max(1, +x.m || 20) }), yo.i); }
  local(tz, ms = Date.now()) { const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(ms).map((x) => [x.type, x.value])); return { d: p.year + "-" + p.month + "-" + p.day, des: Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000 }; }
  proxima(tz, h, dias, mes) { const hoy = this.local(tz).d; for (let i = 0; i < (mes ? 33 : 9); i++) { const base = Date.parse(hoy + "T" + h + ":00Z") + i * DIA; if (!dias.includes(new Date(base).getUTCDay()) && !(mes && new Date(base).getUTCDate() === 1)) continue; let ms = base - this.local(tz, base).des; ms = base - this.local(tz, ms).des; if (ms > Date.now() + 5000) return ms; } return null; }
  programar(per) {
    const a = this.u("SELECT * FROM avisos WHERE per=?", per); this.sql.exec("DELETE FROM prog WHERE per=? AND k IN ('orar','meta','pasos')", per); if (!a) return; const P = parse(a.prefs, {}), T = [0, 1, 2, 3, 4, 5, 6];
    for (const [k, on, h, d, mes] of [["orar", P.orar.on, P.orar.h, P.orar.d], ["meta", P.meta.on, P.meta.h, T], ...(P.pasos ? [["pasos", P.pasos.on, P.pasos.h, P.pasos.d, P.pasos.m]] : [])]) { const t = on && (d.length || mes) ? this.proxima(a.tz, h, d, mes) : null; if (t) this.sql.exec("INSERT OR REPLACE INTO prog VALUES(?,?,?)", per, k, t); }
  }
  async despertar() { const r = this.u("SELECT MIN(p) p FROM (SELECT MIN(prox) p FROM prog UNION ALL SELECT MIN(abre) FROM carta)"), l = +this.conf("limpieza") || 0, c = Math.min(r && r.p || Infinity, l || Date.now() + HORA), ya = await this.ctx.storage.getAlarm(); const t = Math.max(Date.now() + 500, c); if (!ya || ya > t) await this.ctx.storage.setAlarm(t); if (!l) this.conf("limpieza", String(Date.now() + HORA)); }
  async alarm() {
    const ya = Date.now();
    for (const r of this.q("SELECT p.*, a.prefs, a.tz, a.hoy FROM prog p JOIN avisos a ON a.per=p.per WHERE p.prox<=? ORDER BY p.prox LIMIT 400", ya)) {
      this.sql.exec("DELETE FROM prog WHERE per=? AND k=?", r.per, r.k); const tarde = ya - r.prox > 2 * HORA;
      try {
        if (r.k === "orar") { if (!tarde) await this.aviso(r.per, { t: "Es tu hora con Dios 🔥", b: ORAR[Math.floor(ya / DIA) % ORAR.length], u: "/intimidad.html?app=1#devocional", k: "orar" }, { ttl: 5400, urgente: true }); this.programar(r.per); }
        else if (r.k === "meta") { const h = parse(r.hoy, {}), f = h.d === this.local(r.tz).d ? h.m * 60 - h.s : 1; if (!tarde && f > 0) await this.aviso(r.per, { t: "¿Un rato más con Él?", b: h.s && h.d === this.local(r.tz).d ? "Te faltan " + Math.ceil(f / 60) + " minutos para tu meta de hoy." : "Todavía estás a tiempo de apartar un momento hoy.", u: "/intimidad.html?app=1#tiempo", k: "meta" }, { ttl: 5400 }); this.programar(r.per); }
        else if (r.k === "pasos") { if (!tarde) await this.aviso(r.per, { t: "Tu paso te espera 🌱", b: "Un paso chico también cuenta. Abrí Mi año y marcalo cuando lo hagas.", u: "/mi-anio.html?app=1", k: "pasos" }, { ttl: 21600 }); this.programar(r.per); }
        else if (r.k.startsWith("cl|") && !tarde) { const c = parse(this.conf(r.k), null); if (c) await this.aviso(r.per, { t: c.t, b: "Empieza a las " + new Intl.DateTimeFormat("es-AR", { timeZone: r.tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(c.i) + (c.l ? " · " + c.l : ""), u: "/campus.html", k: r.k }, { ttl: 3600, urgente: true }); }
      } catch (e) { console.error("alarma", e.message); }
    }
    for (const c of this.q("SELECT * FROM carta WHERE abre<=? LIMIT 100", ya)) { this.sql.exec("DELETE FROM carta WHERE msj=?", c.msj); const k = this.u("SELECT * FROM msj WHERE id=? AND tipo='carta'", c.msj); if (!k) continue; if (!this.vale2(k.chat, k.de)) { this.sql.exec("UPDATE msj SET x=? WHERE id=?", JSON.stringify({ ...parse(k.x, {}), ret: 1 }), k.id); continue; } try { await this.difundir(k.chat, k.id); const n = (this.u("SELECT nom FROM per WHERE id=?", k.de) || {}).nom || "alguien"; await Promise.all(this.reciben(k.chat, k.de).filter((g) => g !== k.de).map((g) => this.avisoCom(g, { t: "Se abrió una carta para vos 💌", b: n + " te la escribió hace un tiempo.", u: "/comunidad.html?app=1#c=" + k.chat, k: "ca" + k.id }, { urgente: true }))); } catch (e) { console.error("carta", e.message); } }
    if (ya >= (+this.conf("limpieza") || 0)) { this.conf("limpieza", String(ya + HORA)); try { await this.limpiar(ya); } catch (e) { console.error("limpieza", e.message); } }
    await this.despertar();
  }
  async limpiar(ya) {
    const H = this.q("SELECT id,arch FROM hist WHERE vence<?", ya); for (const h of H) { this.sql.exec("DELETE FROM hist WHERE id=?", h.id); this.sql.exec("DELETE FROM hvis WHERE hist=?", h.id); } await this.borrar(H.map((h) => h.arch));
    // archivos que se subieron y no se usaron, y documentos de más de 30 días
    await this.borrar(this.q("SELECT id FROM arch WHERE (uso<>'dni' AND t<? AND id NOT IN (SELECT arch FROM msj WHERE arch IS NOT NULL) AND id NOT IN (SELECT arch FROM hist WHERE arch IS NOT NULL) AND id NOT IN (SELECT value FROM denu, json_each(denu.copia,'$.arch'))) OR (uso='dni' AND t<?)", ya - DIA, ya - 30 * DIA).map((a) => a.id));
    this.sql.exec("DELETE FROM verif WHERE t<?", ya - 30 * DIA); this.sql.exec("DELETE FROM ora WHERE vence<?", ya); this.sql.exec("DELETE FROM oran WHERE ora NOT IN (SELECT id FROM ora)"); this.sql.exec("DELETE FROM ayu WHERE fecha<?", new Date(ya - 3 * DIA).toISOString().slice(0, 10));
    this.sql.exec("DELETE FROM conf WHERE k LIKE 'cl|%' AND json_extract(v,'$.i')<?", ya); this.sql.exec("DELETE FROM denu WHERE res IS NOT NULL AND tr<?", ya - 180 * DIA);
    await this.clases(ya);
  }
  // una hora antes de cada clase, según las carreras de cada uno (la agenda pública del Campus)
  async clases(ya) {
    const G = {}; for (const a of this.q("SELECT per,prefs,clases FROM avisos")) { const c = parse(a.clases, []); if (c.length && parse(a.prefs, {}).clases && parse(a.prefs, {}).clases.on) (G[[...c].sort().join(",")] ||= []).push(a.per); }
    for (const c in G) { const r = await fetch(this.env.WEB + "/api/agenda?c=" + encodeURIComponent(c)); if (!r.ok) continue; for (const e of (await r.json()).eventos || []) { const i = Date.parse(e.inicio && e.inicio.$date || e.inicio); if (!(i > ya + 55 * 6e4) || i > ya + 30 * HORA || /aviso/i.test(e.tipo || "")) continue; const k = "cl|" + s(e._id || e.title, 60) + "|" + i; this.conf(k, JSON.stringify({ t: s(e.title || "Clase en Habitat", 80), i, l: s(e.lugar, 50) })); for (const p of G[c]) this.sql.exec("INSERT OR IGNORE INTO prog VALUES(?,?,?)", p, k, i - HORA); } }
  }

  /* ---------- perfil ---------- */
  yoPer(yo) { return this.u("SELECT * FROM per WHERE id=?", yo.i); }
  activo(yo) { const p = this.yoPer(yo); return !!p && p.estado === "ok"; }
  debo(yo) { const p = this.yoPer(yo); if (!p) throw new Mal("perfil", 403); if (p.estado === "verificar") throw new Mal("Tu cuenta está en pausa hasta verificar tus datos.", 403, { verificar: 1 }); if (p.estado !== "ok") throw new Mal("Tu cuenta de Comunidad está cerrada.", 403, { cerrado: 1 }); return p; }
  edad(nac) { const h = new Date(Date.now() - 3 * HORA).toISOString().slice(0, 10); return +h.slice(0, 4) - +nac.slice(0, 4) - (h.slice(5) < nac.slice(5) ? 1 : 0); }
  abierto() { return this.conf("abierto") === "1"; }
  /* ---------- la puerta: quién puede hablar con quién ----------
     Se consulta en CADA operación (al mandar y al recibir), nunca se da por sabida: un permiso cambia cuando alguien cumple años,
     deja de ser líder, cambia de iglesia, queda en pausa, se cierra o bloquea. */
  // entre menores y adultos: solo un líder aprobado por la dirección, de la misma iglesia, pastor y localidad
  trato(a, b, lazo) {
    const x = this.edad(a.nac), y = this.edad(b.nac); if ((x < 18) === (y < 18)) return true;
    const g = x < 18 ? b : a, m = x < 18 ? a : b; if (g.lider === 2 && dice(g.igl) && dice(g.pas) && nrm(g.loc) && nrm(g.igl) === nrm(m.igl) && nrm(g.pas) === nrm(m.pas) && nrm(g.loc) === nrm(m.loc)) return true;
    if (Math.abs(x - y) > 2) return false; const l = lazo === undefined ? this.lazo(a.id, b.id) : lazo; return !!l && l.estado === "ok"; // ya eran amigos cuando uno cumplió 18
  }
  bloqueados(a, b) { return !!this.u("SELECT 1 FROM bloq WHERE (de=? AND a=?) OR (de=? AND a=?)", a, b, b, a); }
  puede(a, b, lazo) {
    if (!a || !b || a.estado === "cerrado" || b.estado === "cerrado" || this.bloqueados(a.id, b.id)) return false; return this.trato(a, b, lazo || null);
  }
  // los que hoy pueden leer y escribir en un chat: cuentas activas y, si en el grupo hay menores, solo los adultos que pueden tratar con todos ellos
  aptos(chat) {
    const L = this.q("SELECT p.* FROM miem m JOIN per p ON p.id=m.per WHERE m.chat=?", chat), men = chat[0] === "g" ? L.filter((p) => p.estado !== "cerrado" && this.edad(p.nac) < 18) : [];
    return new Set(L.filter((p) => p.estado === "ok" && (!men.length || this.edad(p.nac) < 18 || men.every((m) => this.trato(p, m)))).map((p) => p.id));
  }
  // a quiénes les llega algo que hizo «de» en un chat
  reciben(chat, de) { return [...this.aptos(chat)].filter((g) => g === de || !this.bloqueados(g, de)); }
  // el otro de un chat de a dos, solo si hoy se pueden escribir
  par(chat, id) { const p = this.u("SELECT * FROM per WHERE id=?", id), i = this.gente(chat).find((g) => g !== id), o = i && this.u("SELECT * FROM per WHERE id=?", i), l = o && this.lazo(id, i); return p && p.estado === "ok" && l && l.estado === "ok" && this.puede(p, o, l) ? o : null; }
  vale2(chat, id) { return chat[0] === "g" ? this.aptos(chat).has(id) : !!this.par(chat, id); }
  // cuando cambia lo que alguien puede: se lo saca de las llamadas y de «orar juntos» donde ya no corresponde
  async revisa(id) { for (const [k, l] of [...this.llam]) if (l.en.has(id) && !this.vale2(l.chat, id)) { await this.colgar(id, k); this.avisarA([id], { k: "ll", a: "fin", id: k }); } for (const [c, j] of [...this.junt()]) if (j.en[id] && !this.vale2(c, id)) await this.juntos(id, { a: "salir", chat: c }); }
  // cuenta en pausa o cerrada: se corta todo en el momento. Si se cierra, sale de los grupos y de las listas de amigos
  async corta(id, cierra) {
    await this.revisa(id); if (cierra) { const A = this.amigos(id); for (const m of this.q("SELECT chat,adm FROM miem WHERE per=? AND chat LIKE 'g%'", id)) { this.sql.exec("DELETE FROM miem WHERE chat=? AND per=?", m.chat, id); if (m.adm) this.heredar(m.chat); } this.sql.exec("DELETE FROM lazo WHERE a=? OR b=?", id, id); this.sql.exec("DELETE FROM hist WHERE de=?", id); this.avisarA(A, { k: "lista" }); }
    this.avisarA([id], { k: "estado" }); for (const w of this.ctx.getWebSockets(id)) try { w.close(4001, "pausa"); } catch {}
  }
  heredar(chat) { if (this.u("SELECT 1 FROM miem WHERE chat=? AND adm=1", chat)) return; const A = this.aptos(chat), r = this.q("SELECT per FROM miem WHERE chat=? ORDER BY rowid", chat).find((m) => A.has(m.per)); if (r) this.sql.exec("UPDATE miem SET adm=1 WHERE chat=? AND per=?", chat, r.per); }
  lazo(a, b) { const [x, y] = [a, b].sort(); return this.u("SELECT * FROM lazo WHERE a=? AND b=?", x, y); }
  ficha(p, yoId) { const c = this.enLinea(p.id), v = p.id === yoId || (p.vis && p.estado === "ok" && (!yoId || !this.bloqueados(p.id, yoId))); return { id: p.id, nom: p.nom, foto: p.foto || "", loc: p.loc, igl: p.igl, bio: p.bio || "", lider: p.lider === 2, linea: v ? c : false, visto: v ? p.visto || 0 : 0 }; }
  async op_yo(yo) {
    const p = this.yoPer(yo), b = { abierto: this.abierto(), entra: this.abierto() || !!yo.q, dirige: !!yo.d, nom: yo.n };
    if (!p) return b; const { dirige, alta, ...m } = p; const ve = p.estado === "verificar" ? { menor: this.edad(p.nac) < 18, enviado: !!this.u("SELECT 1 FROM verif WHERE per=?", p.id) } : null;
    return { ...b, per: { ...m, edad: this.edad(p.nac) }, verificar: ve, pend: yo.d ? this.u("SELECT COUNT(*) n FROM denu WHERE res IS NULL").n + this.u("SELECT COUNT(*) n FROM per WHERE lider=1").n : 0 };
  }
  async op_perfil(yo, x) {
    let p = this.yoPer(yo); if (!p && !this.abierto() && !yo.q) throw new Mal("Comunidad todavía está en prueba con el equipo de Habitat.", 403); if (p && p.estado === "cerrado") this.debo(yo);
    // quien borró su cuenta y vuelve: sigue valiendo la fecha de nacimiento que cargó la primera vez, y si la dirección la cerró, sigue cerrada
    const antes = p ? null : parse(this.conf("antes:" + yo.i), null); if (antes && antes.cerrado) throw new Mal("Tu cuenta de Comunidad está cerrada.", 403, { cerrado: 1 });
    if (antes && antes.nac && s(x.nac, 10) !== antes.nac) throw new Mal("Esa fecha de nacimiento es distinta de la que cargaste la primera vez. Si hubo un error, escribinos a info@habitat-cfm.org.", 409);
    const nom = s(x.nom, 50), foto = s(x.foto, 40000), cel = s(x.cel, 24).replace(/[^\d+]/g, ""), loc = s(x.loc, 60), igl = s(x.igl, 80), pas = s(x.pas, 60), nac = p ? p.nac : s(x.nac, 10);
    if (nom.length < 2) throw new Mal("Falta tu nombre."); if (foto && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(foto)) throw new Mal("No pudimos leer la foto.");
    const tope = +this.conf("chico:" + yo.i) || 0; if (tope > Date.now()) throw new Mal("Comunidad es desde los 13 años. El resto de la app la podés usar igual.", 403, { chico: 1 });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nac) || isNaN(Date.parse(nac)) || this.edad(nac) > 110 || this.edad(nac) < 0) throw new Mal("Revisá tu fecha de nacimiento.");
    if (this.edad(nac) < 13) { this.conf("chico:" + yo.i, String(Date.parse(+nac.slice(0, 4) + 13 + nac.slice(4)))); throw new Mal("Comunidad es desde los 13 años. El resto de la app la podés usar igual.", 403, { chico: 1 }); }
    if (cel.replace(/\D/g, "").length < 8) throw new Mal("Revisá tu celular, con código de área."); if (!loc) throw new Mal("Falta tu barrio o localidad."); if (!igl) throw new Mal("Contanos de qué iglesia venís."); if (!pas) throw new Mal("Falta el nombre de tu pastor o líder.");
    const V = [nom, foto, cel, s(x.pais, 40), s(x.prov, 60), loc, igl, pas, s(x.bio, 140), x.vis === false ? 0 : 1];
    if (!p) { let cod; do cod = [...crypto.getRandomValues(new Uint8Array(8))].map((n) => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[n % 31]).join(""); while (this.u("SELECT 1 FROM per WHERE cod=?", cod)); this.sql.exec("INSERT INTO per(nom,foto,cel,pais,prov,loc,igl,pas,bio,vis,id,cod,nac,lider,dirige,alta,visto) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", ...V, yo.i, cod, nac, 0, yo.d ? 1 : 0, Date.now(), Date.now()); }
    else { // si un líder cambia de iglesia, la aprobación se pide de nuevo
      const l = p.lider === 2 && (nrm(p.igl) !== nrm(igl) || nrm(p.pas) !== nrm(pas) || nrm(p.loc) !== nrm(loc)) ? 1 : p.lider; this.sql.exec("UPDATE per SET nom=?,foto=?,cel=?,pais=?,prov=?,loc=?,igl=?,pas=?,bio=?,vis=?,lider=? WHERE id=?", ...V, l, yo.i); }
    p = this.yoPer(yo); if (this.edad(p.nac) >= 18 && p.lider !== 2) { const l = x.lider ? 1 : 0; if (l && !p.lider) this.ctx.waitUntil(this.alaDireccion("Un líder pide aprobación", p.nom + " · " + p.igl)); this.sql.exec("UPDATE per SET lider=? WHERE id=?", l, yo.i); }
    await this.revisa(yo.i); return this.op_yo(yo);
  }
  async op_borrarCuenta(yo, x) {
    if (x.seguro !== "BORRAR") throw new Mal("Falta confirmar."); const A = this.q("SELECT arch FROM msj WHERE de=? AND arch IS NOT NULL UNION SELECT arch FROM hist WHERE de=? AND arch IS NOT NULL UNION SELECT id FROM arch WHERE de=? AND uso='dni'", yo.i, yo.i, yo.i).map((a) => a.arch), amigos = this.amigos(yo.i);
    const ab = this.u("SELECT 1 FROM denu WHERE contra=? AND res IS NULL", yo.i); if (ab) throw new Mal("Tenés una denuncia en revisión. Cuando se resuelva vas a poder borrar la cuenta. Escribinos a info@habitat-cfm.org.", 409);
    const p = this.yoPer(yo); if (p) this.conf("antes:" + yo.i, JSON.stringify({ nac: p.nac, ...(p.estado === "cerrado" ? { cerrado: 1 } : {}) }));
    // los bloqueos que otros le pusieron quedan: borrar la cuenta y volver a entrar no los saltea
    for (const t of ["DELETE FROM carta WHERE msj IN (SELECT id FROM msj WHERE de=?)", "UPDATE msj SET tipo='borrado',txt='',arch=NULL WHERE de=?", "UPDATE msj SET x=NULL WHERE de=?", "DELETE FROM reac WHERE per=?", "DELETE FROM hist WHERE de=?", "DELETE FROM hvis WHERE per=?", "DELETE FROM miem WHERE per=?", "DELETE FROM bloq WHERE de=?", "DELETE FROM lazo WHERE a=?", "DELETE FROM lazo WHERE b=?", "DELETE FROM verif WHERE per=?", "DELETE FROM ora WHERE de=?", "DELETE FROM oran WHERE per=?", "DELETE FROM ayu WHERE per=?", "DELETE FROM per WHERE id=?", ...(x.avisos ? ["DELETE FROM push WHERE per=?", "DELETE FROM avisos WHERE per=?", "DELETE FROM prog WHERE per=?"] : [])]) this.sql.exec(t, yo.i);
    for (const k of this.q("SELECT id,tipo,x FROM msj WHERE x LIKE ?", "%" + yo.i + "%")) { const d = parse(k.x, {}); if (d.r) delete d.r[yo.i]; if (d.oran) d.oran = d.oran.filter((i) => i !== yo.i); this.sql.exec("UPDATE msj SET x=? WHERE id=?", JSON.stringify(d), k.id); }
    await this.borrar(A); this.avisarA(amigos, { k: "lista" }); for (const w of this.ctx.getWebSockets(yo.i)) try { w.close(4001, "borrada"); } catch {}
  }

  /* ---------- amigos ---------- */
  amigos(id) { return this.q("SELECT CASE WHEN a=? THEN b ELSE a END x FROM lazo WHERE (a=? OR b=?) AND estado='ok'", id, id, id).map((r) => r.x); }
  op_gente(yo) {
    this.debo(yo); const A = [], P = [], M = [];
    for (const l of this.q("SELECT * FROM lazo WHERE a=? OR b=?", yo.i, yo.i)) { const o = this.u("SELECT * FROM per WHERE id=?", l.a === yo.i ? l.b : l.a); if (!o) continue; const f = this.ficha(o, yo.i); if (l.estado === "ok") A.push(f); else if (l.de !== yo.i) P.push(f); else M.push(f); }
    return { amigos: A.sort((a, b) => a.nom.localeCompare(b.nom)), piden: P, pedi: M, bloq: this.q("SELECT p.id,p.nom FROM bloq b JOIN per p ON p.id=b.a WHERE b.de=?", yo.i) };
  }
  op_ver(yo, x) { const p = this.debo(yo); this.limite("ve" + yo.i, 40, HORA); const o = this.u("SELECT * FROM per WHERE cod=?", s(x.cod, 12).toUpperCase()); if (!o || o.id === yo.i || !this.puede(p, o, this.lazo(yo.i, o.id))) throw new Mal(o && o.id === yo.i ? "Ese es tu propio código 🙂" : "No encontramos a nadie con ese código.", 404); const l = this.lazo(yo.i, o.id); return { per: { ...this.ficha(o), linea: false, visto: 0 }, lazo: l ? (l.estado === "ok" ? "ok" : l.de === yo.i ? "pedi" : "pide") : "" }; }
  async op_pedir(yo, x) {
    const p = this.debo(yo); this.limite("pe" + yo.i, 25, DIA); let L = [];
    if (x.cod) L = this.q("SELECT * FROM per WHERE cod=?", s(x.cod, 12).toUpperCase()); else { const d = s(x.cel, 24).replace(/\D/g, ""); if (d.length < 8) throw new Mal("Escribí el celular completo, con código de área."); L = this.q("SELECT * FROM per WHERE cel<>''").filter((o) => { const c = o.cel.replace(/\D/g, ""); return c.slice(-10) === d.slice(-10) && Math.min(c.length, d.length) >= 8; }); }
    for (const o of L) { if (o.id === yo.i) continue; const l = this.lazo(yo.i, o.id); if (!this.puede(p, o, l)) { if (x.cod) throw new Mal("No encontramos a nadie con ese código.", 404); continue; } if (l) { if (l.estado === "p" && l.de !== yo.i) await this.op_aceptar(yo, { id: o.id }); continue; } const [a, b] = [yo.i, o.id].sort(); this.sql.exec("INSERT INTO lazo VALUES(?,?,?,?,?)", a, b, yo.i, "p", Date.now()); this.avisarA([o.id], { k: "lista" }); this.ctx.waitUntil(this.avisoCom(o.id, { t: p.nom + " quiere ser tu amigo en Habitat", b: p.igl + " · " + p.loc, u: "/comunidad.html?app=1#gente", k: "am" + yo.i })); }
    return { ok: true, msg: x.cod ? "Pedido enviado." : "Si esa persona está en Comunidad, le llega tu pedido." };
  }
  async op_aceptar(yo, x) { const p = this.debo(yo), o = this.u("SELECT * FROM per WHERE id=?", s(x.id, 60)), l = o && this.lazo(yo.i, o.id); if (!l || l.de === yo.i) throw new Mal("Ese pedido ya no está."); if (!this.puede(p, o, l)) throw new Mal("No se puede agregar a esa persona.", 403); this.sql.exec("UPDATE lazo SET estado='ok',t=? WHERE a=? AND b=?", Date.now(), l.a, l.b); this.avisarA([o.id, yo.i], { k: "lista" }); this.ctx.waitUntil(this.avisoCom(o.id, { t: p.nom + " aceptó tu pedido 🙌🏽", b: "Ya se pueden escribir.", u: "/comunidad.html?app=1", k: "am" + yo.i })); return { ok: true }; }
  async op_sacar(yo, x) { const [a, b] = [yo.i, s(x.id, 60)].sort(); this.sql.exec("DELETE FROM lazo WHERE a=? AND b=?", a, b); this.avisarA([a, b], { k: "lista" }); await this.revisa(a); }
  async op_bloquear(yo, x) { const o = s(x.id, 60); if (o === yo.i) return; if (x.no) this.sql.exec("DELETE FROM bloq WHERE de=? AND a=?", yo.i, o); else { this.sql.exec("INSERT OR IGNORE INTO bloq VALUES(?,?)", yo.i, o); await this.op_sacar(yo, x); } }

  /* ---------- chats y mensajes ---------- */
  // «libre»: solo para irse, colgar o denunciar. Todo lo demás exige estar habilitado HOY en ese chat
  miembro(chat, id, libre) { const m = this.u("SELECT m.*, c.tipo, c.nom, c.foto FROM miem m JOIN chat c ON c.id=m.chat WHERE m.chat=? AND m.per=?", s(chat, 130), id); if (!m) throw new Mal("Ya no estás en este chat.", 404); if (!libre) { this.debo({ i: id }); if (m.tipo === "g" && !this.aptos(m.chat).has(id)) throw new Mal("En este grupo hay menores de 18: solo pueden estar los adultos que sean líderes aprobados de su misma iglesia.", 403); } return m; }
  // para escribir, llamar, contestar, reaccionar u orar juntos
  escribe(chat, id) { const m = this.miembro(chat, id); if (m.tipo === "d" && !this.par(m.chat, id)) throw new Mal("Ya no le podés escribir a esta persona.", 403); return m; }
  gente(chat) { return this.q("SELECT per FROM miem WHERE chat=?", chat).map((r) => r.per); }
  async msj(m, yo) {
    if (!m) return m; const o = { id: m.id, chat: m.chat, de: m.de, t: m.t, tipo: m.tipo, txt: m.txt, u: await this.url(m.arch), dur: m.dur || 0, resp: m.resp || 0, cid: m.cid }, R = this.q("SELECT per,e FROM reac WHERE msj=?", m.id); if (R.length) o.r = R;
    if (m.x) { const x = parse(m.x, {}); if (m.tipo === "carta" && m.de !== yo) { if (x.ret) return { ...o, tipo: "borrado", txt: "" }; if (x.abre > Date.now() || this.u("SELECT 1 FROM carta WHERE msj=?", m.id)) o.txt = ""; } if (yo && x.r) for (const i of Object.keys(x.r)) if (i !== yo && this.bloqueados(i, yo)) delete x.r[i]; if (m.tipo === "preg") { const ya = yo && x.r[yo]; o.x = { n: Object.keys(x.r), r: ya ? x.r : {} }; } else o.x = x; } return o;
  }
  async difundir(chat, id) { const m = this.u("SELECT * FROM msj WHERE id=?", id); for (const g of this.reciben(chat, m.de)) if (this.ctx.getWebSockets(g).length) this.avisarA([g], { k: "msj", m: await this.msj(m, g) }); }
  corto(m) { return m.tipo === "txt" ? m.txt : { foto: "📷 Foto", gif: "GIF", video: "🎥 Video", audio: "🎤 Audio", sticker: "Sticker", borrado: "Mensaje eliminado", sis: m.txt, llamada: "📞 " + m.txt, pedido: "🙏 " + m.txt, preg: "💬 " + m.txt, carta: "💌 Una carta para abrir más adelante", juntos: "🔥 " + m.txt }[m.tipo] || ""; }
  async op_chats(yo) {
    this.debo(yo); const L = [];
    for (const m of this.q("SELECT m.*, c.tipo, c.nom, c.foto, c.ult FROM miem m JOIN chat c ON c.id=m.chat WHERE m.per=? ORDER BY c.ult DESC LIMIT 200", yo.i)) {
      if (m.tipo === "g" && !this.aptos(m.chat).has(yo.i)) continue; const oc = m.tipo === "g" ? OCULTOS : "", ob = oc ? [yo.i, yo.i] : [], u = this.u("SELECT * FROM msj WHERE chat=? AND id>?" + oc + " ORDER BY id DESC LIMIT 1", m.chat, m.desde, ...ob); let o = null; if (m.tipo === "d") { const i = this.gente(m.chat).find((p) => p !== yo.i), q = i && this.u("SELECT * FROM per WHERE id=?", i); if (!u) continue; o = q ? this.ficha(q, yo.i) : { id: "", nom: "Cuenta borrada", foto: "" }; }
      L.push({ id: m.chat, tipo: m.tipo, nom: o ? o.nom : m.nom, foto: o ? o.foto : m.foto || "", otro: o, mudo: m.mudo, sin: this.u("SELECT COUNT(*) n FROM msj WHERE chat=? AND id>? AND id>? AND de<>?" + oc, m.chat, m.leido, m.desde, yo.i, ...ob).n, ult: u ? { t: u.t, de: u.de, txt: this.corto(u).slice(0, 90), id: u.id, dn: m.tipo === "g" && u.de !== yo.i ? ((this.u("SELECT nom FROM per WHERE id=?", u.de) || {}).nom || "").split(" ")[0] : "" } : { t: m.ult || 0, txt: "" } });
    } return { chats: L, hist: await this.historias(yo) };
  }
  op_directo(yo, x) {
    const p = this.debo(yo), o = this.u("SELECT * FROM per WHERE id=?", s(x.id, 60)), l = o && this.lazo(yo.i, o.id); if (!l || l.estado !== "ok" || !this.puede(p, o, l)) throw new Mal("Primero tienen que ser amigos.", 403);
    const id = "d" + [yo.i, o.id].sort().join("_"); if (!this.u("SELECT 1 FROM chat WHERE id=?", id)) this.sql.exec("INSERT INTO chat VALUES(?,?,?,?,?,?)", id, "d", "", "", Date.now(), Date.now()); for (const i of [yo.i, o.id]) this.sql.exec("INSERT OR IGNORE INTO miem(chat,per) VALUES(?,?)", id, i); return { id };
  }
  async op_abrir(yo, x) {
    this.debo(yo); const m = this.miembro(x.chat, yo.i), antes = +x.antes || 9e15, oc = m.tipo === "g" ? OCULTOS : "", L = this.q("SELECT * FROM msj WHERE chat=? AND id>? AND id<?" + oc + " ORDER BY id DESC LIMIT 50", m.chat, m.desde, antes, ...(oc ? [yo.i, yo.i] : [])).reverse();
    const G = this.q("SELECT m.adm,m.leido,m.llego,p.* FROM miem m JOIN per p ON p.id=m.per WHERE m.chat=?", m.chat).map((p) => ({ ...this.ficha(p, yo.i), adm: p.adm, leido: p.leido, llego: p.llego })), ot = m.tipo === "d" && this.u("SELECT * FROM per WHERE id=?", (G.find((g) => g.id !== yo.i) || {}).id || "");
    return { id: m.chat, tipo: m.tipo, nom: m.nom, foto: m.foto || "", adm: m.adm, mudo: m.mudo, gente: G, fuego: this.fuego(m.chat), juntos: this.junt().has(m.chat) ? { t: this.junt().get(m.chat).t, en: Object.keys(this.junt().get(m.chat).en) } : null, escribir: m.tipo === "g" || !!(ot && (this.lazo(yo.i, ot.id) || {}).estado === "ok" && this.puede(this.yoPer(yo), ot, this.lazo(yo.i, ot.id))), msjs: await Promise.all(L.map((k) => this.msj(k, yo.i))), mas: L.length === 50 };
  }
  async op_mandar(yo, x) {
    const m = this.escribe(x.chat, yo.i); this.limite("ms" + yo.i, 60, 6e4); const cid = s(x.cid, 40) || idc(8), ya = this.u("SELECT * FROM msj WHERE de=? AND cid=?", yo.i, cid); if (ya) return { msj: await this.msj(ya, yo.i) };
    let tipo = s(x.tipo, 10), txt = s(x.txt, 4000), arch = null, dur = Math.max(0, Math.min(3600, Math.round(+x.dur || 0)));
    let ex = null; if (tipo === "pedido") { txt = txt.slice(0, 400); if (txt.length < 3) throw new Mal("Contanos por qué oramos."); ex = { oran: [] }; } else if (tipo === "preg") { txt = txt.slice(0, 200); if (txt.length < 5) throw new Mal("Escribí la pregunta."); ex = { r: {} }; }
    else if (tipo === "carta") { const ab = +x.abre; if (!txt) throw new Mal("Escribí la carta."); if (!(ab > Date.now() + 5 * 6e4) || ab > Date.now() + 400 * DIA) throw new Mal("Elegí una fecha desde hoy hasta un año."); ex = { abre: ab, para: s(x.para, 60) }; }
    else if (tipo === "txt") { if (!txt) throw new Mal("Vacío."); } else if (tipo === "sticker") { if (!/^[a-z0-9-]{2,30}$/.test(txt)) throw new Mal("sticker"); } else if (tipo === "gif" && x.giphy) { if (!/^https:\/\/media\d*\.giphy\.com\/media\/[\w./-]+\.(gif|webp)$/.test(x.giphy)) throw new Mal("gif"); txt = x.giphy; } else if (["foto", "gif", "video", "audio"].includes(tipo)) { const a = this.miArch(yo, x.arch, "msj"); arch = a.id; tipo = MIME[a.mime]; } else throw new Mal("tipo");
    return { msj: await this.msj(await this.poner(m.chat, yo.i, tipo, txt, { arch, dur, cid, x: ex, resp: +x.resp && this.u("SELECT 1 FROM msj WHERE id=? AND chat=?", +x.resp, m.chat) ? +x.resp : null }), yo.i) };
  }
  async poner(chat, de, tipo, txt, { arch = null, dur = 0, cid = idc(8), resp = null, callado = false, x = null } = {}) {
    const t = Date.now(); this.sql.exec("INSERT INTO msj(chat,de,t,tipo,txt,arch,dur,resp,cid,x) VALUES(?,?,?,?,?,?,?,?,?,?)", chat, de, t, tipo, txt, arch, dur, resp, cid, x ? JSON.stringify(x) : null); const k = this.u("SELECT * FROM msj WHERE de=? AND cid=?", de, cid);
    this.sql.exec("UPDATE chat SET ult=? WHERE id=?", t, chat); this.sql.exec("UPDATE miem SET leido=?,llego=? WHERE chat=? AND per=?", k.id, k.id, chat, de); const G = this.reciben(chat, de); await this.difundir(chat, k.id);
    if (!callado) { const c = this.u("SELECT * FROM chat WHERE id=?", chat), q = this.u("SELECT nom FROM per WHERE id=?", de) || { nom: "Habitat" }; this.ctx.waitUntil(Promise.all(G.filter((g) => g !== de && !this.mirando(g, chat) && !this.u("SELECT mudo FROM miem WHERE chat=? AND per=?", chat, g).mudo).map((g) => this.avisoCom(g, { t: c.tipo === "g" ? q.nom + " · " + c.nom : q.nom, b: this.corto(k).slice(0, 140), u: "/comunidad.html?app=1#c=" + chat, k: "c" + chat }, { urgente: true })))); }
    if (tipo === "carta") { this.sql.exec("INSERT INTO carta VALUES(?,?)", k.id, x.abre); await this.despertar(); } return k;
  }
  async avisoCom(per, d, op) { const a = this.u("SELECT prefs FROM avisos WHERE per=?", per); if (a && parse(a.prefs, {}).com && parse(a.prefs, {}).com.on === false) return; return this.aviso(per, d, op); }
  op_leido(yo, x) { const m = this.miembro(x.chat, yo.i), id = Math.max(m.leido, +x.id || 0); this.sql.exec("UPDATE miem SET leido=?,llego=MAX(llego,?) WHERE chat=? AND per=?", id, id, m.chat, yo.i); if (id > m.leido) this.avisarA(this.reciben(m.chat, yo.i), { k: "leido", chat: m.chat, per: yo.i, id, llego: id }); }
  async op_eliminar(yo, x) { const k = this.u("SELECT * FROM msj WHERE id=? AND de=?", +x.id, yo.i); if (!k || k.tipo === "sis") throw new Mal("No se puede."); const guarda = this.q("SELECT 1 FROM denu WHERE res IS NULL AND (contra=? OR de=?)", yo.i, yo.i).length; this.sql.exec("UPDATE msj SET tipo='borrado',txt='',arch=NULL WHERE id=?", k.id); if (k.arch && !guarda) await this.borrar([k.arch]); this.sql.exec("DELETE FROM reac WHERE msj=?", k.id); this.sql.exec("DELETE FROM carta WHERE msj=?", k.id); this.sql.exec("UPDATE msj SET x=NULL WHERE id=?", k.id); await this.difundir(k.chat, k.id); }
  op_vaciar(yo, x) { const m = this.miembro(x.chat, yo.i), u = this.u("SELECT MAX(id) n FROM msj WHERE chat=?", m.chat).n || 0; this.sql.exec("UPDATE miem SET desde=?,leido=? WHERE chat=? AND per=?", u, u, m.chat, yo.i); }
  op_mudo(yo, x) { const m = this.miembro(x.chat, yo.i); this.sql.exec("UPDATE miem SET mudo=? WHERE chat=? AND per=?", x.on ? 1 : 0, m.chat, yo.i); }

  /* ---------- lo propio de Habitat: reacciones, pedidos que se celebran, preguntas, cartas y orar juntos ---------- */
  mens(yo, id, tipo) { this.debo(yo); const k = this.u("SELECT * FROM msj WHERE id=?", +id); if (!k || (tipo && k.tipo !== tipo)) throw new Mal("Ese mensaje ya no está.", 404); this.escribe(k.chat, yo.i); if (k.de !== yo.i && this.bloqueados(k.de, yo.i)) throw new Mal("Ese mensaje ya no está.", 404); return k; }
  async op_reaccion(yo, x) { const k = this.mens(yo, x.id); this.limite("re" + yo.i, 80, 6e4); if (k.tipo === "borrado" || k.tipo === "sis") return; const a = this.u("SELECT e FROM reac WHERE msj=? AND per=?", k.id, yo.i), e = ["🔥", "🙏", "❤️", "🙌", "😂", "😮", "😢", "🕊️"].includes(x.e) ? x.e : ""; if (!e || (a && a.e === e)) this.sql.exec("DELETE FROM reac WHERE msj=? AND per=?", k.id, yo.i); else { this.sql.exec("INSERT OR REPLACE INTO reac VALUES(?,?,?)", k.id, yo.i, e); if (!a && k.de !== yo.i && !this.mirando(k.de, k.chat) && !(this.u("SELECT mudo FROM miem WHERE chat=? AND per=?", k.chat, k.de) || { mudo: 1 }).mudo) this.ctx.waitUntil(this.avisoCom(k.de, { t: this.yoPer(yo).nom + " reaccionó " + e, b: this.corto(k).slice(0, 80), u: "/comunidad.html?app=1#c=" + k.chat, k: "c" + k.chat })); } await this.difundir(k.chat, k.id); }
  async op_orarMsj(yo, x) { const k = this.mens(yo, x.id, "pedido"), d = parse(k.x, { oran: [] }); if (d.oran.includes(yo.i) || k.de === yo.i) return; d.oran.push(yo.i); this.sql.exec("UPDATE msj SET x=? WHERE id=?", JSON.stringify(d), k.id); await this.difundir(k.chat, k.id); if (!this.mirando(k.de, k.chat)) this.ctx.waitUntil(this.avisoCom(k.de, { t: this.yoPer(yo).nom + " está orando por vos 🙏", b: k.txt.slice(0, 100), u: "/comunidad.html?app=1#c=" + k.chat, k: "c" + k.chat })); }
  async op_respondio(yo, x) { const k = this.mens(yo, x.id, "pedido"), d = parse(k.x, { oran: [] }); if (k.de !== yo.i || d.resp) throw new Mal("Solo lo puede marcar quien hizo el pedido."); d.resp = Date.now(); d.como = s(x.txt, 300); this.sql.exec("UPDATE msj SET x=? WHERE id=?", JSON.stringify(d), k.id); await this.difundir(k.chat, k.id); this.avisarA(this.reciben(k.chat, yo.i), { k: "fiesta", chat: k.chat, id: k.id }); const n = this.yoPer(yo).nom; this.ctx.waitUntil(Promise.all(this.reciben(k.chat, yo.i).filter((g) => g !== yo.i && !this.mirando(g, k.chat)).map((g) => this.avisoCom(g, { t: "¡Dios respondió! 🙌🏽", b: n + ": " + (d.como || k.txt).slice(0, 110), u: "/comunidad.html?app=1#c=" + k.chat, k: "c" + k.chat }, { urgente: true })))); }
  async op_responder(yo, x) { const k = this.mens(yo, x.id, "preg"), d = parse(k.x, { r: {} }), t = s(x.txt, 500); if (!t) throw new Mal("Escribí tu respuesta."); const nuevo = !d.r[yo.i]; d.r[yo.i] = t; this.sql.exec("UPDATE msj SET x=? WHERE id=?", JSON.stringify(d), k.id); await this.difundir(k.chat, k.id); if (nuevo) { const n = this.yoPer(yo).nom; this.ctx.waitUntil(Promise.all(this.reciben(k.chat, yo.i).filter((g) => g !== yo.i && !this.mirando(g, k.chat) && !this.u("SELECT mudo FROM miem WHERE chat=? AND per=?", k.chat, g).mudo).map((g) => this.avisoCom(g, { t: n + " contestó la pregunta", b: d.r[g] ? "Mirá qué dijo." : "Contestá para ver su respuesta.", u: "/comunidad.html?app=1#c=" + k.chat, k: "c" + k.chat })))); } }
  op_memorial(yo, x) { const m = this.miembro(x.chat, yo.i); return { llama: this.fuego(m.chat), resp: this.q("SELECT id,de,txt,x,t FROM msj WHERE chat=? AND id>? AND tipo='pedido' AND json_extract(x,'$.resp')>0 ORDER BY id DESC LIMIT 50", m.chat, m.desde).map((k) => { const d = parse(k.x, {}); return { de: k.de, txt: k.txt, como: d.como, t: d.resp, n: d.oran.length }; }) }; }
  // el fuego de un chat: minutos juntos en las últimas 4 semanas. Crece y baja de a poco; nunca se «pierde» de un día para el otro
  fuego(chat) { const n = Math.round((this.u("SELECT SUM(min) n FROM llama WHERE chat=? AND dia>?", chat, this.hoyAR(-28)) || {}).n || 0); return { min: n, niv: [10, 30, 60, 120].filter((k) => n >= k).length }; }
  junt() { if (!this.jun) this.jun = new Map(parse(this.conf("jun"), [])); return this.jun; }
  guardaJ() { this.conf("jun", JSON.stringify([...this.junt()])); }
  async juntos(i, x) {
    const J = this.junt(), chat = s(x.chat, 130), p = this.u("SELECT * FROM per WHERE id=?", i); let j = J.get(chat); const m = this.miembro(chat, i, true); if (j && Date.now() - j.t > 6 * HORA) { J.delete(chat); j = null; }
    if (x.a === "entrar") { if (!p || p.estado !== "ok") return; this.escribe(chat, i);
      if (!j) { this.limite("ju" + i, 20, HORA); j = { t: Date.now(), en: {}, dos: 0, min: 0, fue: [] }; J.set(chat, j); const k = await this.poner(chat, i, "juntos", p.nom + " empezó a orar", { callado: true, x: { viva: 1 } }); j.msj = k.id; this.ctx.waitUntil(Promise.all(this.reciben(chat, i).filter((g) => g !== i && !this.u("SELECT mudo FROM miem WHERE chat=? AND per=?", chat, g).mudo).map((g) => this.avisoCom(g, { t: p.nom + " está orando ahora 🔥", b: (m.tipo === "g" ? m.nom + ". " : "") + "¿Te sumás un rato?", u: "/comunidad.html?app=1#j=" + chat, k: "j" + chat }, { ttl: 900, urgente: true })))); }
      if (!j.en[i]) j.en[i] = Date.now(); if (!j.fue.includes(i)) j.fue.push(i); if (Object.keys(j.en).length === 2) j.dos = Date.now();
    } else if (j && j.en[i]) {
      delete j.en[i]; const n = Object.keys(j.en).length; if (n < 2 && j.dos) { j.min += (Date.now() - j.dos) / 6e4; j.dos = 0; }
      if (!n) { J.delete(chat); if (j.min >= .5) this.sql.exec("INSERT INTO llama VALUES(?,?,?) ON CONFLICT(chat,dia) DO UPDATE SET min=min+excluded.min", chat, this.hoyAR(), Math.min(j.min, 360)); const N = j.fue.map((f) => ((this.u("SELECT nom FROM per WHERE id=?", f) || {}).nom || "").split(" ")[0]), to = Math.max(1, Math.round((Date.now() - j.t) / 6e4)); this.sql.exec("UPDATE msj SET txt=?,x=? WHERE id=?", (N.length > 1 ? N.slice(0, -1).join(", ") + " y " + N.at(-1) + " oraron juntos" : N[0] + " oró") + " · " + to + " min", JSON.stringify({ min: to, n: N.length }), j.msj); await this.difundir(chat, j.msj); }
    } else return; this.guardaJ(); this.avisarA(this.reciben(chat, i), { k: "jun", chat, t: j.t, en: Object.keys(j.en), fuego: this.fuego(chat) });
  }

  /* ---------- grupos ---------- */
  ensambla(ids) { const L = ids.map((i) => this.u("SELECT * FROM per WHERE id=?", i)).filter(Boolean); const m = L.filter((p) => this.edad(p.nac) < 18), g = L.filter((p) => this.edad(p.nac) >= 18); for (const a of m) for (const b of g) if (!this.puede(a, b, this.lazo(a.id, b.id))) throw new Mal("En un grupo con menores de 18 solo pueden estar adultos que sean líderes aprobados de su misma iglesia.", 403); }
  async op_grupo(yo, x) {
    const p = this.debo(yo), A = new Set(this.amigos(yo.i)), ids = [...new Set((Array.isArray(x.ids) ? x.ids : []).map((i) => s(i, 60)))].filter((i) => A.has(i)), nom = s(x.nom, 40), foto = s(x.foto, 40000); if (foto && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(foto)) throw new Mal("No pudimos leer la foto.");
    if (!x.chat) { if (!nom) throw new Mal("Ponele un nombre al grupo."); if (!ids.length) throw new Mal("Elegí al menos a un amigo."); if (ids.length > 99) throw new Mal("Un grupo puede tener hasta 100 personas."); this.limite("gr" + yo.i, 10, DIA); this.ensambla([yo.i, ...ids]); const id = "g" + idc(12); this.sql.exec("INSERT INTO chat VALUES(?,?,?,?,?,?)", id, "g", nom, foto, Date.now(), Date.now()); for (const i of [yo.i, ...ids]) this.sql.exec("INSERT INTO miem(chat,per,adm) VALUES(?,?,?)", id, i, i === yo.i ? 1 : 0); await this.poner(id, yo.i, "sis", p.nom + " creó el grupo"); return { id }; }
    const m = this.miembro(x.chat, yo.i), hoy = m.tipo === "g" ? this.aptos(m.chat) : new Set(); if (m.tipo === "g" && !m.adm && !this.q("SELECT per FROM miem WHERE chat=? AND adm=1", m.chat).some((a) => hoy.has(a.per))) m.adm = 1; if (m.tipo !== "g" || !m.adm) throw new Mal("Solo lo puede cambiar quien administra el grupo.", 403); const G = this.gente(m.chat), nuevos = ids.filter((i) => !G.includes(i));
    if (nuevos.length) { if (G.length + nuevos.length > 100) throw new Mal("Un grupo puede tener hasta 100 personas."); this.ensambla([...G.filter((g) => hoy.has(g) || this.edad((this.u("SELECT nac FROM per WHERE id=?", g) || { nac: "1900-01-01" }).nac) < 18), ...nuevos]); const u = this.u("SELECT MAX(id) n FROM msj WHERE chat=?", m.chat).n || 0; for (const i of nuevos) this.sql.exec("INSERT INTO miem(chat,per,desde,leido) VALUES(?,?,?,?)", m.chat, i, u, u); await this.poner(m.chat, yo.i, "sis", p.nom + " sumó a " + nuevos.map((i) => this.u("SELECT nom FROM per WHERE id=?", i).nom).join(", ")); }
    if (nom && nom !== m.nom) { this.sql.exec("UPDATE chat SET nom=? WHERE id=?", nom, m.chat); await this.poner(m.chat, yo.i, "sis", p.nom + " cambió el nombre a «" + nom + "»", { callado: true }); } if (x.foto !== undefined) this.sql.exec("UPDATE chat SET foto=? WHERE id=?", foto, m.chat);
    const q = s(x.quitar, 60); if (q && q !== yo.i && G.includes(q)) { const n = (this.u("SELECT nom FROM per WHERE id=?", q) || {}).nom || ""; this.sql.exec("DELETE FROM miem WHERE chat=? AND per=?", m.chat, q); this.avisarA([q], { k: "lista" }); await this.poner(m.chat, yo.i, "sis", p.nom + " sacó a " + n, { callado: true }); } const ad = s(x.admin, 60); if (ad && G.includes(ad)) this.sql.exec("UPDATE miem SET adm=1 WHERE chat=? AND per=?", m.chat, ad);
    this.avisarA(this.gente(m.chat), { k: "lista" }); return { id: m.chat };
  }
  async op_salir(yo, x) { const m = this.miembro(x.chat, yo.i, true); if (m.tipo !== "g") throw new Mal("no"); const p = this.yoPer(yo); await this.poner(m.chat, yo.i, "sis", (p ? p.nom : "Alguien") + " salió del grupo", { callado: true }); this.sql.exec("DELETE FROM miem WHERE chat=? AND per=?", m.chat, yo.i); this.heredar(m.chat); }

  /* ---------- historias: 24 horas, las ven solo los amigos ---------- */
  async historias(yo) {
    const R = [], p = this.yoPer(yo); for (const i of [yo.i, ...this.amigos(yo.i)]) { const o = this.u("SELECT * FROM per WHERE id=?", i); if (!o || o.estado !== "ok" || (i !== yo.i && !this.puede(p, o, this.lazo(yo.i, i)))) continue; const H = this.q("SELECT h.*, (SELECT 1 FROM hvis v WHERE v.hist=h.id AND v.per=?) ya, (SELECT COUNT(*) FROM hvis v WHERE v.hist=h.id) n FROM hist h WHERE de=? AND vence>? ORDER BY t", yo.i, i, Date.now()); if (H.length) R.push({ per: { id: o.id, nom: o.nom, foto: o.foto || "" }, mio: i === yo.i, h: await Promise.all(H.map(async (h) => ({ id: h.id, t: h.t, tipo: h.tipo, txt: h.txt, fondo: h.fondo, u: await this.url(h.arch), ya: !!h.ya || i === yo.i, ...(i === yo.i ? { n: h.n } : {}) }))) }); }
    return R.sort((a, b) => b.mio - a.mio || a.h.every((h) => h.ya) - b.h.every((h) => h.ya) || b.h.at(-1).t - a.h.at(-1).t);
  }
  op_historia(yo, x) { this.debo(yo); this.limite("hi" + yo.i, 30, DIA); let tipo = "texto", arch = null; const txt = s(x.txt, 300), fondo = /^[a-z]{2,12}$/.test(x.fondo) ? x.fondo : "mar"; if (x.arch) { const a = this.miArch(yo, x.arch, "hist"); arch = a.id; tipo = MIME[a.mime] === "video" ? "video" : "foto"; if (MIME[a.mime] === "audio") throw new Mal("no"); } else if (!txt) throw new Mal("Escribí algo."); const t = Date.now(); this.sql.exec("INSERT INTO hist VALUES(?,?,?,?,?,?,?,?)", idc(12), yo.i, t, t + DIA, tipo, txt, arch, fondo); this.avisarA(this.amigos(yo.i), { k: "lista" }); }
  op_historiaVista(yo, x) { this.debo(yo); const h = this.u("SELECT * FROM hist WHERE id=?", s(x.id, 40)); if (h && h.de !== yo.i && (this.lazo(yo.i, h.de) || {}).estado === "ok") this.sql.exec("INSERT OR IGNORE INTO hvis VALUES(?,?,?)", h.id, yo.i, Date.now()); }
  op_historiaQuien(yo, x) { const h = this.u("SELECT * FROM hist WHERE id=? AND de=?", s(x.id, 40), yo.i); return { per: h ? this.q("SELECT p.id,p.nom,p.foto,v.t FROM hvis v JOIN per p ON p.id=v.per WHERE v.hist=? ORDER BY v.t DESC", h.id) : [] }; }
  async op_historiaBorrar(yo, x) { const h = this.u("SELECT * FROM hist WHERE id=? AND de=?", s(x.id, 40), yo.i); if (!h) return; this.sql.exec("DELETE FROM hist WHERE id=?", h.id); this.sql.exec("DELETE FROM hvis WHERE hist=?", h.id); await this.borrar([h.arch]); this.avisarA(this.amigos(yo.i), { k: "lista" }); }
  async op_gifs(yo, x) { this.debo(yo); if (!this.env.GIPHY_KEY) return { listo: false, gifs: [] }; this.limite("gi" + yo.i, 60, HORA); const t = s(x.q, 50), r = await fetch("https://api.giphy.com/v1/gifs/" + (t ? "search" : "trending") + "?limit=24&rating=g&lang=es&api_key=" + this.env.GIPHY_KEY + (t ? "&q=" + encodeURIComponent(t) : "")); if (!r.ok) throw new Mal("No pudimos buscar gifs ahora."); return { listo: true, gifs: ((await r.json()).data || []).map((g) => ({ p: (g.images.fixed_width_small || g.images.fixed_width).url.split("?")[0], u: g.images.fixed_width.url.split("?")[0] })) }; }

  /* ---------- cuidado: denuncias y verificación ---------- */
  async alaDireccion(t, b, menos = []) { await Promise.all(this.q("SELECT id FROM per WHERE dirige=1").filter((p) => !menos.includes(p.id)).map((p) => this.aviso(p.id, { t, b, u: "/comunidad-panel.html", k: "dir" }, { urgente: true }))); }
  async op_denunciar(yo, x) {
    const p = this.yoPer(yo); if (!p || p.estado === "cerrado") this.debo(yo); const o = this.u("SELECT * FROM per WHERE id=?", s(x.contra, 60)), motivo = s(x.motivo, 12); if (!o || o.id === yo.i || !(motivo in MOTIVOS)) throw new Mal("Elegí el motivo."); if (this.u("SELECT 1 FROM denu WHERE de=? AND contra=? AND res IS NULL", yo.i, o.id)) throw new Mal("Ya la recibimos y la estamos mirando.");
    const juntos = this.q("SELECT m.chat FROM miem m JOIN miem n ON n.chat=m.chat WHERE m.per=? AND n.per=?", yo.i, o.id).map((r) => r.chat); if (!juntos.length && !this.lazo(yo.i, o.id)) throw new Mal("No encontramos a esa persona."); this.limite("de" + yo.i, 10, DIA);
    const chat = juntos.includes(s(x.chat, 130)) ? s(x.chat, 130) : "", K = chat ? this.q("SELECT * FROM msj WHERE chat=? AND id>? ORDER BY id DESC LIMIT 40", chat, this.miembro(chat, yo.i, true).desde).reverse() : [];
    const copia = { msjs: K.map((k) => ({ de: k.de === o.id ? "denunciado" : k.de === yo.i ? "denunciante" : "otro", t: k.t, tipo: k.tipo, txt: k.txt, arch: k.arch })), arch: K.map((k) => k.arch).filter(Boolean) };
    this.sql.exec("INSERT INTO denu(id,de,contra,motivo,txt,t,copia) VALUES(?,?,?,?,?,?,?)", idc(10), yo.i, o.id, motivo, s(x.txt, 800), Date.now(), JSON.stringify(copia)); const abuso = this.u("SELECT COUNT(*) n FROM denu WHERE de=? AND res='sinlugar'", yo.i).n >= 3;
    if (o.estado === "ok" && (!abuso || MOTIVOS[motivo])) { this.sql.exec("UPDATE per SET estado='verificar' WHERE id=?", o.id); await this.corta(o.id); this.ctx.waitUntil(this.aviso(o.id, { t: "Necesitamos verificar tu cuenta", b: "Entrá a Comunidad para completar tus datos.", u: "/comunidad.html?app=1", k: "ver" })); }
    if (x.bloquear !== false) await this.op_bloquear(yo, { id: o.id }); this.ctx.waitUntil(this.alaDireccion("Nueva denuncia en Comunidad", "Motivo: " + motivo + (this.edad(p.nac) < 18 || this.edad(o.nac) < 18 ? " · hay un menor" : ""), [o.id]));
  }
  async op_verificar(yo, x) {
    const p = this.yoPer(yo); if (!p || p.estado !== "verificar") throw new Mal("Tu cuenta no necesita verificación."); const cel = s(x.cel, 24).replace(/[^\d+]/g, ""), nom = s(x.nom, 60), chico = this.edad(p.nac) < 18; if (cel.replace(/\D/g, "").length < 8 || nom.length < 3) throw new Mal(chico ? "Falta el nombre y el celular de un adulto de tu familia." : "Falta el nombre y el celular de tu pastor."); let a1 = null, a2 = null; if (!chico) { a1 = this.miArch(yo, x.a1, "dni").id; a2 = this.miArch(yo, x.a2, "dni").id; }
    const v = this.u("SELECT * FROM verif WHERE per=?", yo.i); if (v) await this.borrar([v.a1, v.a2]); this.sql.exec("INSERT OR REPLACE INTO verif VALUES(?,?,?,?,?,?)", yo.i, cel, nom, a1, a2, Date.now()); this.ctx.waitUntil(this.alaDireccion("Datos para verificar", p.nom + " ya los mandó.")); return this.op_yo(yo);
  }
  dir(yo) { if (!yo.d) throw new Mal("Esta parte es de la dirección.", 403); }
  async op_panel(yo) {
    this.dir(yo); const f = (i) => { const p = this.u("SELECT * FROM per WHERE id=?", i); return p ? { id: p.id, nom: p.nom, foto: p.foto, edad: this.edad(p.nac), cel: p.cel, igl: p.igl, pas: p.pas, loc: p.loc, prov: p.prov, pais: p.pais, estado: p.estado, antes: this.u("SELECT COUNT(*) n FROM denu WHERE contra=?", i).n } : { id: i, nom: "Cuenta borrada" }; }; const D = [];
    for (const d of this.q("SELECT * FROM denu WHERE contra<>? ORDER BY res IS NOT NULL, t DESC LIMIT 60", yo.i)) { const c = parse(d.copia, { msjs: [] }), v = this.u("SELECT * FROM verif WHERE per=?", d.contra), ab = !d.res; D.push({ id: d.id, motivo: d.motivo, txt: d.txt, t: d.t, res: d.res, por: d.por, de: f(d.de), contra: f(d.contra), msjs: ab ? await Promise.all(c.msjs.map(async (m) => ({ ...m, arch: undefined, u: await this.url(m.arch) }))) : [], ver: v && ab ? { cel: v.cel, nom: v.nom, t: v.t, a1: await this.url(v.a1), a2: await this.url(v.a2) } : null }); }
    return { abierto: this.abierto(), n: { per: this.u("SELECT COUNT(*) n FROM per").n, men: this.q("SELECT nac FROM per").filter((p) => this.edad(p.nac) < 18).length, avisos: this.u("SELECT COUNT(DISTINCT per) n FROM push").n, ora: this.u("SELECT COUNT(*) n FROM ora").n }, denu: D, aparte: this.u("SELECT COUNT(*) n FROM denu WHERE contra=? AND res IS NULL", yo.i).n, lideres: this.q("SELECT id FROM per WHERE lider=1 AND id<>?", yo.i).map((p) => f(p.id)), aprobados: this.q("SELECT id,nom,igl FROM per WHERE lider=2"), ora: this.q("SELECT * FROM ora WHERE estado='revisar'") };
  }
  op_panelAbrir(yo, x) { this.dir(yo); this.conf("abierto", x.on ? "1" : "0"); }
  async op_panelLider(yo, x) {
    this.dir(yo); const i = s(x.id, 60), p = this.u("SELECT * FROM per WHERE id=?", i); if (!p) throw new Mal("Esa cuenta ya no está."); if (x.si && i === yo.i) throw new Mal("Tu propio pedido lo tiene que aprobar otra persona de la dirección.", 403);
    // se aprueba lo que la dirección vio en pantalla: si la persona cambió de iglesia, pastor o barrio en el medio, hay que mirarlo de nuevo
    if (x.si) { if (p.lider !== 1) throw new Mal("Ese pedido ya no está."); if (s(x.v, 250) !== [p.igl, p.pas, p.loc].join("|")) throw new Mal("Esta persona cambió sus datos. Actualizá la página y revisalos de nuevo.", 409); if (!dice(p.igl) || !dice(p.pas)) throw new Mal("Le falta cargar bien su iglesia o su pastor."); }
    this.sql.exec("UPDATE per SET lider=? WHERE id=?", x.si ? 2 : 0, i); await this.revisa(i); if (x.si) this.ctx.waitUntil(this.avisoCom(s(x.id, 60), { t: "Ya figurás como líder 🙌🏽", b: "Podés acompañar a los adolescentes de tu iglesia.", u: "/comunidad.html?app=1", k: "lid" }));
  }
  // la dirección corrige una fecha de nacimiento mal cargada (también la de quien borró su cuenta)
  op_panelNac(yo, x) {
    this.dir(yo); const i = s(x.id, 60), nac = s(x.nac, 10); if (i === yo.i) throw new Mal("Tu fecha la tiene que corregir otra persona de la dirección.", 403); if (!/^\d{4}-\d{2}-\d{2}$/.test(nac) || isNaN(Date.parse(nac)) || this.edad(nac) < 13 || this.edad(nac) > 110) throw new Mal("Revisá la fecha.");
    const a = parse(this.conf("antes:" + i), null); if (a) this.conf("antes:" + i, JSON.stringify({ ...a, nac })); this.sql.exec("UPDATE per SET nac=? WHERE id=?", nac, i);
  }
  op_panelOra(yo, x) { this.dir(yo); this.sql.exec(x.quitar ? "DELETE FROM ora WHERE id=?" : "UPDATE ora SET estado='ok' WHERE id=?", s(x.id, 40)); }
  async op_panelResolver(yo, x) {
    this.dir(yo); const d = this.u("SELECT * FROM denu WHERE id=?", s(x.id, 40)), r = s(x.res, 12); if (!d || d.res || !["sinlugar", "aviso", "cerrar"].includes(r)) throw new Mal("no"); if (d.contra === yo.i || d.de === yo.i) throw new Mal("Esta denuncia te involucra. La tiene que resolver otra persona de la dirección.", 403); const ya = Date.now(), T = r === "cerrar" ? this.q("SELECT * FROM denu WHERE contra=? AND res IS NULL", d.contra) : [d]; let B = [];
    for (const k of T) { const c = parse(k.copia, {}); B = B.concat((c.arch || []).filter((a) => !this.u("SELECT 1 FROM msj WHERE arch=?", a))); this.sql.exec("UPDATE denu SET res=?,por=?,tr=?,copia='{}' WHERE id=?", r, yo.n, ya, k.id); }
    if (!this.u("SELECT 1 FROM denu WHERE contra=? AND res IS NULL", d.contra)) { const v = this.u("SELECT * FROM verif WHERE per=?", d.contra); if (v) { B.push(v.a1, v.a2); this.sql.exec("DELETE FROM verif WHERE per=?", d.contra); } this.sql.exec("UPDATE per SET estado=? WHERE id=? AND estado<>'cerrado'", r === "cerrar" ? "cerrado" : "ok", d.contra); }
    await this.borrar(B); if (r === "cerrar") await this.corta(d.contra, true); else this.avisarA([d.contra], { k: "estado" }); if (r !== "cerrar") this.ctx.waitUntil(this.aviso(d.contra, { t: "Tu cuenta está activa de nuevo", b: r === "aviso" ? "Te pedimos cuidar el trato con los demás." : "Gracias por tu paciencia.", u: "/comunidad.html?app=1", k: "ver" }));
  }

  /* ---------- intercesión y ayuno por barrio ---------- */
  zonaDe(x) { const pais = s(x.pais, 40) || "Argentina", prov = s(x.prov, 60), loc = s(x.loc, 60); return { pais, prov, loc, zona: [nrm(pais), nrm(prov), nrm(loc)].join("|") }; }
  hoyAR(d = 0) { return new Date(Date.now() - 3 * HORA + d * DIA).toISOString().slice(0, 10); }
  zona(P, yo) {
    const z = this.zonaDe({ pais: P.get("pais"), prov: P.get("prov"), loc: P.get("loc") }), [pa, pr] = z.zona.split("|"), yi = yo ? yo.i : "", h = this.hoyAR(), v = (o) => ({ id: o.id, nom: o.nom, loc: o.loc, prov: o.prov, pais: o.pais, txt: o.txt, t: o.t, n: o.n, resp: o.estado === "resp", mio: !!yi && o.de === yi, ya: !!yi && !!this.u("SELECT 1 FROM oran WHERE ora=? AND per=? AND k=?", o.id, yi, "o" + h) });
    const L = this.q("SELECT * FROM ora WHERE estado IN ('ok','resp') AND vence>? ORDER BY (zona=?) DESC, (zona LIKE ?) DESC, (zona LIKE ?) DESC, t DESC LIMIT 40", Date.now(), z.zona, pa + "|" + pr + "|%", pa + "|%"); const D = [];
    for (let i = 0; i < 7; i++) { const f = this.hoyAR(i); D.push({ f, n: this.u("SELECT COUNT(*) n FROM ayu WHERE fecha=?", f).n, p: this.u("SELECT COUNT(*) n FROM ayu WHERE fecha=? AND zona LIKE ?", f, pa + "|" + pr + "|%").n, b: this.u("SELECT COUNT(*) n FROM ayu WHERE fecha=? AND zona=?", f, z.zona).n, yo: yi ? (this.u("SELECT tipo FROM ayu WHERE fecha=? AND per=?", f, yi) || {}).tipo || "" : "" }); } return { pedidos: L.map(v), ayuno: D };
  }
  op_zona(yo, x) { return this.zona(new Map(Object.entries({ pais: x.pais, prov: x.prov, loc: x.loc })), yo); }
  op_pedido(yo, x) { this.limite("or" + yo.i, 5, DIA); const z = this.zonaDe(x); let t = s(x.txt, 280).replace(/\n{2,}/g, "\n"); if (t.length < 8) throw new Mal("Contanos un poco más."); if (!z.loc) throw new Mal("Elegí tu barrio primero."); if (/https?:|www\.|\.com|@|(\d[\s.-]?){7,}/i.test(t)) throw new Mal("Por cuidado, los pedidos van sin links, teléfonos, mails ni alias."); this.sql.exec("INSERT INTO ora VALUES(?,?,?,?,?,?,?,?,?,?,?,0)", idc(10), yo.i, x.nombre ? s(yo.n, 40).split(" ")[0] : "", z.pais, z.prov, z.loc, z.zona, t, Date.now(), Date.now() + 30 * DIA, "ok"); }
  op_orar(yo, x) { const o = this.u("SELECT * FROM ora WHERE id=?", s(x.id, 40)), h = "o" + this.hoyAR(); if (!o) throw new Mal("Ese pedido ya no está.", 404); if (o.de !== yo.i && !this.u("SELECT 1 FROM oran WHERE ora=? AND per=? AND k=?", o.id, yo.i, h)) { this.sql.exec("INSERT INTO oran VALUES(?,?,?)", o.id, yo.i, h); this.sql.exec("UPDATE ora SET n=n+1 WHERE id=?", o.id); if (o.n === 0 || o.n === 4 || o.n === 19) this.ctx.waitUntil(this.avisoCom(o.de, { t: "Están orando por vos 🙏", b: o.n ? o.n + 1 + " veces oraron por tu pedido." : "Alguien oró por tu pedido.", u: "/intimidad.html?app=1#intercesion", k: "or" + o.id })); } return { n: this.u("SELECT n FROM ora WHERE id=?", o.id).n }; }
  op_pedidoMio(yo, x) { const id = s(x.id, 40); if (x.resp) this.sql.exec("UPDATE ora SET estado='resp',vence=? WHERE id=? AND de=?", Date.now() + 7 * DIA, id, yo.i); else this.sql.exec("DELETE FROM ora WHERE id=? AND de=?", id, yo.i); }
  op_pedidoMal(yo, x) { const id = s(x.id, 40); this.limite("om" + yo.i, 10, DIA); this.sql.exec("INSERT OR IGNORE INTO oran SELECT id,?,'mal' FROM ora WHERE id=?", yo.i, id); if (this.u("SELECT COUNT(*) n FROM oran WHERE ora=? AND k='mal'", id).n >= 2) { this.sql.exec("UPDATE ora SET estado='revisar' WHERE id=?", id); this.ctx.waitUntil(this.alaDireccion("Pedido de oración para revisar", "Lo marcaron 2 personas.")); } }
  op_ayuno(yo, x) { const f = s(x.f, 10), t = s(x.tipo, 12); if (f < this.hoyAR() || f > this.hoyAR(14) || !/^\d{4}-\d\d-\d\d$/.test(f)) throw new Mal("Elegí un día de las próximas dos semanas."); if (!t) { this.sql.exec("DELETE FROM ayu WHERE per=? AND fecha=?", yo.i, f); return; } if (!["pantallas", "daniel", "parcial", "sol"].includes(t)) throw new Mal("tipo"); const z = this.zonaDe(x); this.sql.exec("INSERT OR REPLACE INTO ayu VALUES(?,?,?,?,?)", yo.i, f, t, z.pais, z.zona); }

  /* ---------- en vivo ---------- */
  async enchufe(req) {
    const P = (req.headers.get("sec-websocket-protocol") || "").split(",").map((x) => x.trim()), yo = await this.leer(P[1]); if (!yo || P[0] !== "habitat") return new Response("no", { status: 401 }); const p = this.yoPer(yo); if (!p || p.estado !== "ok") return new Response("no", { status: 403 });
    const [c, w] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(w, [yo.i]); w.serializeAttachment({ i: yo.i, chat: "", t: Date.now() }); const E = this.ctx.getWebSockets(yo.i); if (E.length > 6) try { E[0].close(4000, "muchas"); } catch {}
    this.presencia(yo.i, true); for (const m of this.q("SELECT chat,llego,(SELECT MAX(id) FROM msj WHERE chat=miem.chat) u FROM miem WHERE per=?", yo.i)) if (m.u > m.llego) { this.sql.exec("UPDATE miem SET llego=? WHERE chat=? AND per=?", m.u, m.chat, yo.i); this.avisarA(this.reciben(m.chat, yo.i), { k: "leido", chat: m.chat, per: yo.i, llego: m.u }); }
    return new Response(null, { status: 101, webSocket: c, headers: { "Sec-WebSocket-Protocol": "habitat" } });
  }
  enLinea(id) { return this.ctx.getWebSockets(id).some((w) => w.readyState === 1); }
  mirando(id, chat) { return this.ctx.getWebSockets(id).some((w) => (w.deserializeAttachment() || {}).chat === chat); }
  avisarA(ids, d) { const t = JSON.stringify(d); for (const i of new Set(ids)) { const W = this.ctx.getWebSockets(i); for (const w of W) try { w.send(t); } catch {} if (W.length && d.k === "msj" && d.m.de !== i) { this.sql.exec("UPDATE miem SET llego=MAX(llego,?) WHERE chat=? AND per=?", d.m.id, d.m.chat, i); for (const w of this.ctx.getWebSockets(d.m.de)) try { w.send(JSON.stringify({ k: "leido", chat: d.m.chat, per: i, llego: d.m.id })); } catch {} } } }
  presencia(id, on) { const p = this.u("SELECT vis FROM per WHERE id=?", id); this.sql.exec("UPDATE per SET visto=? WHERE id=?", Date.now(), id); if (p && p.vis) this.avisarA(this.amigos(id), { k: "linea", per: id, on, t: Date.now() }); }
  async webSocketMessage(w, t) {
    if (typeof t !== "string" || t.length > 20000) return; const a = w.deserializeAttachment() || {}, x = parse(t, {}); if (!a.i) return;
    try {
      if (x.k === "miro") { w.serializeAttachment({ ...a, chat: s(x.chat, 130) }); return; }
      if (x.k === "escribe") { this.escribe(x.chat, a.i); this.avisarA(this.reciben(s(x.chat, 130), a.i).filter((g) => g !== a.i), { k: "escribe", chat: s(x.chat, 130), per: a.i, q: x.q === "audio" ? "audio" : "" }); return; }
      if (x.k === "ll") await this.llamada(a.i, x); else if (x.k === "jun") await this.juntos(a.i, x);
    } catch (e) { if (!(e instanceof Mal)) console.error(e.message); else try { w.send(JSON.stringify({ k: "mal", e: e.message })); } catch {} }
  }
  async webSocketClose(w, c) { try { w.close(c === 1005 || c === 1006 ? 1000 : c); } catch {} this.chau(w); }
  async webSocketError(w) { this.chau(w); }
  chau(w) { const a = w.deserializeAttachment() || {}; if (a.i && !this.ctx.getWebSockets(a.i).some((z) => z !== w && z.readyState === 1)) { this.presencia(a.i, false); for (const [id, l] of this.llam) if (l.en.has(a.i)) this.ctx.waitUntil(this.colgar(a.i, id)); for (const [c, j] of this.junt()) if (j.en[a.i]) this.ctx.waitUntil(new Promise((r) => setTimeout(r, 20000)).then(() => { if (!this.enLinea(a.i)) return this.juntos(a.i, { a: "salir", chat: c }); }).catch(() => {})); } }

  /* ---------- llamadas (WebRTC): el servidor solo presenta a las personas; la voz y la imagen van directo entre ellas ---------- */
  async op_hielo(yo) { this.debo(yo); const ice = [{ urls: "stun:stun.cloudflare.com:3478" }, { urls: "stun:stun.l.google.com:19302" }]; if (this.env.TURN_ID && this.env.TURN_TOKEN) try { const r = await fetch("https://rtc.live.cloudflare.com/v1/turn/keys/" + this.env.TURN_ID + "/credentials/generate-ice-servers", { method: "POST", headers: { authorization: "Bearer " + this.env.TURN_TOKEN, "content-type": "application/json" }, body: '{"ttl":14400}' }); if (r.ok) ice.push(...[].concat((await r.json()).iceServers)); } catch {} return { ice }; }
  async llamada(i, x) {
    const p = this.u("SELECT * FROM per WHERE id=?", i); if (!p || p.estado !== "ok") throw new Mal("No se puede ahora.");
    if (x.a === "llamar") {
      const m = this.escribe(x.chat, i), G = this.reciben(m.chat, i); if (m.tipo === "d" && G.length < 2) throw new Mal("No le podés hacer una llamada a esta persona.");
      this.limite("ll" + i, 20, HORA); for (const [id, l] of this.llam) if (l.chat === m.chat) return this.entrarLl(i, id, l); const id = idc(10), l = { chat: m.chat, de: i, video: !!x.video, en: new Set([i]), hubo: false, t: Date.now() }; this.llam.set(id, l); this.guardarLl();
      this.avisarA([i], { k: "ll", a: "lista", id, chat: m.chat, en: [] }); const O = G.filter((g) => g !== i), nom = m.tipo === "g" ? p.nom + " · " + m.nom : p.nom; this.avisarA(O, { k: "ll", a: "suena", id, chat: m.chat, video: l.video, de: { id: i, nom, foto: p.foto || "" } });
      this.ctx.waitUntil(Promise.all(O.map((g) => this.avisoCom(g, { t: nom + " te está llamando", b: l.video ? "Videollamada de Habitat" : "Llamada de Habitat", u: "/comunidad.html?app=1#ll=" + id + "&c=" + m.chat, k: "ll" + id, ll: 1 }, { ttl: 40, urgente: true })))); this.ctx.waitUntil(new Promise((r) => setTimeout(r, 45000)).then(() => { const k = this.llam.get(id); if (k && !k.hubo) return this.colgar(i, id); })); return;
    }
    const id = s(x.id, 40), l = this.llam.get(id); if (!l) { this.avisarA([i], { k: "ll", a: "fin", id }); return; } if (x.a === "colgar" || x.a === "no") this.miembro(l.chat, i, true); else this.escribe(l.chat, i);
    if (x.a === "entrar") return this.entrarLl(i, id, l); if (x.a === "colgar") return this.colgar(i, id); if (x.a === "no") { if (l.chat[0] === "d") return this.colgar(l.de, id, "No pudo atender"); return; }
    if (x.a === "sen" && l.en.has(i) && l.en.has(x.para)) this.avisarA([x.para], { k: "ll", a: "sen", id, de: i, d: x.d });
  }
  guardarLl() { this.conf("llam", JSON.stringify([...this.llam].map(([k, l]) => [k, { ...l, en: [...l.en] }]))); } // por si el servidor se duerme en el medio
  entrarLl(i, id, l) { if (l.en.has(i) && l.en.size === 1) return; if (l.en.size >= 4 && !l.en.has(i)) throw new Mal("La llamada ya tiene 4 personas, que es el máximo."); const ya = [...l.en].filter((e) => e !== i); l.en.add(i); if (l.en.size > 1) l.hubo = true; this.guardarLl(); const n = (e) => { const p = this.u("SELECT id,nom,foto FROM per WHERE id=?", e); return p; }; this.avisarA([i], { k: "ll", a: "lista", id, chat: l.chat, video: l.video, en: ya.map(n) }); this.avisarA(ya, { k: "ll", a: "entro", id, per: n(i) }); }
  async colgar(i, id, txt) { const l = this.llam.get(id); if (!l) return; l.en.delete(i); this.guardarLl(); this.avisarA([...l.en], { k: "ll", a: "salio", id, per: i }); if (l.en.size > 1 || (l.en.size === 1 && l.hubo && l.chat[0] === "g")) return; this.llam.delete(id); this.guardarLl(); this.avisarA(this.gente(l.chat), { k: "ll", a: "fin", id, txt: txt || "" }); const m = Math.round((Date.now() - l.t) / 6e4); await this.poner(l.chat, l.de, "llamada", l.hubo ? (l.video ? "Videollamada" : "Llamada") + " · " + (m < 1 ? "menos de 1 min" : m + " min") : (l.video ? "Videollamada" : "Llamada") + " sin respuesta", { callado: l.hubo, cid: "ll" + id }); }
}

// La base entrega su copia de seguridad ya cifrada. «Copia» es una puerta interna: solo la llama otro servidor de la misma cuenta.
export const Sala = conCopia(Sala0, "Sala");
export class Copia extends WorkerEntrypoint {
  async lista() { return ["Sala|habitat"]; }
  async pieza(p) { return p === "Sala|habitat" ? pide(this.env.SALA, "habitat") : new Response("no", { status: 404 }); }
}
