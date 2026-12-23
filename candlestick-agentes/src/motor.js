// Lo que pasa solo: envíos masivos en cola, respuestas automáticas, reglas y números para los reportes.
// Vive dentro del Durable Object de mensajes, así funciona aunque nadie tenga la web abierta.
import { MIN, HORA, DIA, llano, js, AR, CLAVE, armar, HUMANO, corre, compara } from "./comun.js";
import { conGente, tablasGente } from "./gente.js";
import { conBots, tablasBots } from "./bots.js";
import { conAgente, tablasAp } from "./aprende.js";
export { armar };
const TANDA = 15, SINR = /sin respuesta$/;
const BAJA = /^(baja|stop|no recibir mas|darme de baja|quiero la baja)[.! ]*$/;

export function tablas(sql) {
  for (const t of [
    "CREATE TABLE IF NOT EXISTS camp (id INTEGER PRIMARY KEY, linea TEXT, nombre TEXT, plantilla TEXT, valores TEXT, audiencia TEXT, equipo TEXT, estado TEXT, falla TEXT, cuando INTEGER, creada INTEGER, quien TEXT)",
    "CREATE TABLE IF NOT EXISTS envio (camp INTEGER, tel TEXT, msj TEXT, estado TEXT DEFAULT '', error TEXT DEFAULT '', ts INTEGER, PRIMARY KEY (camp, tel))",
    "CREATE INDEX IF NOT EXISTS i_envio ON envio (tel, ts)",
    "CREATE TABLE IF NOT EXISTS veces (linea TEXT, k TEXT, n INTEGER, PRIMARY KEY (linea, k))",
    "CREATE TABLE IF NOT EXISTS ya (k TEXT PRIMARY KEY, ts INTEGER)",
    "CREATE TABLE IF NOT EXISTS agenda (id INTEGER PRIMARY KEY, linea TEXT, tel TEXT, ts INTEGER, desde INTEGER)",
    "CREATE TABLE IF NOT EXISTS evento (id INTEGER PRIMARY KEY, linea TEXT, tel TEXT, k TEXT, quien TEXT, ts INTEGER)",
    "CREATE INDEX IF NOT EXISTS i_evento ON evento (linea, ts)",
    "CREATE TABLE IF NOT EXISTS cobro (id TEXT PRIMARY KEY, linea TEXT, cat TEXT, paga INTEGER, ts INTEGER)",
    "CREATE INDEX IF NOT EXISTS i_msj_ts ON msj (linea, ts)",
  ]) sql.exec(t);
  tablasBots(sql); tablasGente(sql); tablasAp(sql);
}

export class Motor {
  // x = { sql, manda(linea, tel, envio) → {id, tel}, plantillas() , despierta(ts) }
  constructor(x) { Object.assign(this, x); this.q = (s, ...a) => [...this.sql.exec(s, ...a)]; }
  cfg(linea) { return { ...js(this.q("SELECT v FROM dato WHERE k=?", "bandeja:" + linea)[0]?.v, {}), equipo: this.equipo(linea) }; }
  zona(linea) { return this.cfg(linea).cu?.z || undefined; }
  ficha(linea, tel) { const c = this.cfg(linea); return { st: "Nuevo", w: null, g: (c.grp || ["Comercial"])[0], et: 0, tags: [], opt: true, src: { ig: "Instagram", fb: "Messenger", wb: "Chat web", em: "Correo" }[tel.slice(0, 2)] || "WhatsApp", city: "", ...js(this.q("SELECT v FROM ficha WHERE linea=? AND tel=?", linea, tel)[0]?.v, {}) }; }
  nombre(linea, tel) { return this.q("SELECT nombre FROM gente WHERE linea=? AND tel=?", linea, tel)[0]?.nombre || ""; }
  nota(linea, tel, texto) { this.q("INSERT INTO nota (linea, tel, k, texto, quien, ts) VALUES (?,?,?,?,?,?)", linea, tel, "e", texto, "", Date.now()); }
  suma(linea, k) { this.q("INSERT INTO veces VALUES (?,?,1) ON CONFLICT(linea, k) DO UPDATE SET n=n+1", linea, k); if (/^(r|k|f|s|lk):/.test(k)) this.q("INSERT INTO pordia VALUES (?,?,?,1) ON CONFLICT(linea, d, k) DO UPDATE SET n=n+1", linea, Math.floor((Date.now() + corre(Date.now(), this.zona(linea))) / DIA), k); }
  // Una vez cada tanto: devuelve true si ya pasó el tiempo.
  cada(k, ms) { const a = this.q("SELECT ts FROM ya WHERE k=?", k)[0]; if (a && Date.now() - a.ts < ms) return false; this.q("INSERT INTO ya VALUES (?,?) ON CONFLICT(k) DO UPDATE SET ts=excluded.ts", k, Date.now()); return true; }

  /* La ficha cambia: se guarda solo lo que cambió y se avisa a las reglas */
  async cambia(linea, tel, cambios, quien, reglas = true) {
    const a = this.ficha(linea, tel), crudo = js(this.q("SELECT v FROM ficha WHERE linea=? AND tel=?", linea, tel)[0]?.v, {}), d = { ...a, ...cambios };
    this.q("INSERT INTO ficha VALUES (?,?,?) ON CONFLICT(linea, tel) DO UPDATE SET v=excluded.v", linea, tel, JSON.stringify({ ...crudo, ...cambios }));
    if (d.st === "Resuelto" && a.st !== "Resuelto") this.q("INSERT INTO evento (linea, tel, k, quien, ts) VALUES (?,?,?,?,?)", linea, tel, "resuelto", quien || "", Date.now());
    const nt = d.tags.filter((x) => !a.tags.includes(x)), etapa = d.et !== a.et ? (this.cfg(linea).stg || [])[d.et] : "";
    if (nt.length || etapa) for (const s of this.cosas(linea, "sec")) if (s.on && s.tr !== "mano" && (s.tr === "etapa" ? etapa && s.pal === etapa : nt.includes(s.pal))) await this.entraSec(linea, tel, s);
    if (etapa) this.q("INSERT INTO evento (linea, tel, k, quien, ts) VALUES (?,?,?,?,?)", linea, tel, "etapa", etapa, Date.now());
    if (etapa) this.gancho(linea, "Etapa cambiada", tel, { etapa, antes: (this.cfg(linea).stg || [])[a.et] || "" });
    for (const x of nt) this.gancho(linea, "Etiqueta agregada", tel, { etiqueta: x }); for (const x of a.tags.filter((x) => !d.tags.includes(x))) this.gancho(linea, "Etiqueta quitada", tel, { etiqueta: x });
    if (d.st !== a.st) { this.gancho(linea, "Estado cambiado", tel, { estado: d.st, antes: a.st }); if (d.st === "Resuelto") this.gancho(linea, "Chat resuelto", tel); }
    if (d.w && d.w !== a.w) this.gancho(linea, "Chat asignado", tel, { responsable: d.w }); if (d.opt === false && a.opt !== false) this.gancho(linea, "Pidió la baja", tel);
    if (["mail", "city", "src", "val", "at"].some((k) => JSON.stringify(d[k] ?? "") !== JSON.stringify(a[k] ?? ""))) this.gancho(linea, "Contacto actualizado", tel);
    // Al cerrar un chat, la IA puede puntuarlo sola (se prende en Ajustes).
    if (d.st === "Resuelto" && a.st !== "Resuelto" && this.cfg(linea).ia?.cal) this.espera(this.analizar(linea, tel, "contacto"));
    if (!reglas) return;
    const t = [];
    if (d.tags.some((x) => !a.tags.includes(x))) t.push("Se agrega una etiqueta");
    if (d.et !== a.et) t.push("Cambia la etapa");
    if (["mail", "city", "src", "val"].some((k) => (d[k] ?? "") !== (a[k] ?? ""))) t.push("Cambia un dato del contacto");
    if (d.st === "Resuelto" && a.st !== "Resuelto") t.push("Un chat pasa a Resuelto");
    if (!d.w && a.w) t.push("Un chat queda sin asignar");
    if (d.w && d.w !== a.w) t.push("Cambia el responsable");
    const ca = Object.keys({ ...(a.at || {}), ...(d.at || {}) }).filter((k) => (a.at?.[k] ?? "") !== (d.at?.[k] ?? "")); if (ca.length) t.push("Cambia un atributo");
    for (const k of t) await this.reglas(linea, tel, k, k === "Cambia un atributo" ? ca.join(",") : "");
    if (!this.q("SELECT 1 FROM corre WHERE linea=? AND tel=?", linea, tel).length) { const nt = d.tags.filter((x) => !a.tags.includes(x)), b = this.cosas(linea, "bot").find((b) => b.on && b.pub?.length && ((nt.length && /agrega una etiqueta/.test(b.pub[0].tx) && nt.includes(b.pub[0].pal)) || (t.includes("Un chat pasa a Resuelto") && /pasa a Resuelto/.test(b.pub[0].tx)))); if (b) await this.cita(Date.now() + 500, "bot", linea, tel, { b: b.id }); }
  }

  // c = { m: "Y"|"O", r: condiciones, g: otros grupos }. Se cumple si vale el primero o cualquiera de los otros grupos.
  cumple(f, c, cfg, x = {}) {
    const g = (c?.g || []).filter((l) => l.length), r = c?.r || []; if (!g.length && !r.length) return true;
    const u = () => (x.tel && this.q("SELECT yo, ts FROM msj WHERE linea=? AND tel=? ORDER BY ts DESC, rowid DESC LIMIT 1", x.linea, x.tel)[0]) || null, si = (v) => [v ? "Sí" : "No"];
    const V = { Estado: () => [f.st], Etiqueta: () => f.tags, Responsable: () => [f.w || "Sin asignar"], Equipo: () => [f.g], Etapa: () => [(cfg.stg || [])[f.et]], Origen: () => [f.src], Canal: () => [{ ig: "Instagram", fb: "Messenger", wb: "Chat web" }[x.tel?.slice(0, 2)] || "WhatsApp"], Ciudad: () => [f.city], Correo: () => [f.mail], Valor: () => [f.val || 0], Favorito: () => si(f.fav), "Acepta difusiones": () => si(f.opt !== false), "Respuesta al bot": () => [x.resp],
      "Estado de respuesta": () => { const m = u(); return [m ? (m.yo ? "Respondido" : "Espera respuesta") : "Sin mensajes"]; }, "Días sin mensajes": () => { const m = u(); return [m ? Math.floor((Date.now() - m.ts) / DIA) : ""]; }, "Ventana de 24 h": () => [x.tel && this.abierta(x.linea, x.tel) ? "Abierta" : "Cerrada"] };
    const uno = ([k, o, v]) => compara(k.startsWith("at:") ? [f.at?.[k.slice(3)]] : V[k]?.() || [], o, v);
    return (r.length > 0 && r[c.m === "O" ? "some" : "every"](uno)) || g.some((l) => l.every(uno));
  }
  async escribe(linea, tel, texto, quien = "auto") {
    const t = this.llena(linea, tel, texto);
    if (!t) return false;
    const r = await this.manda(linea, tel, { type: "text", text: { body: t } });
    this.guardaMio(linea, r.tel, r.id, t, quien); return true;
  }
  guardaMio(linea, tel, id, texto, quien, med = null) {
    this.gancho(linea, "Mensaje enviado", tel, { mensaje: texto, mensaje_id: id, quien });
    this.q("INSERT OR IGNORE INTO msj (id, linea, tel, yo, quien, texto, ts, estado, error, med) VALUES (?,?,?,1,?,?,?,'','',?)", id, linea, tel, quien, texto, Date.now(), med ? JSON.stringify(med) : null);
    this.q("INSERT INTO gente (linea, tel, nombre) VALUES (?,?,'') ON CONFLICT(linea, tel) DO NOTHING", linea, tel);
  }
  async reglas(linea, tel, cuando, texto) {
    const cfg = this.cfg(linea), t = " " + llano(texto) + " "; let contesto = false;
    for (const r of cfg.rules || []) {
      if (!r.on || r.tr !== cuando) continue;
      if (cuando === "El mensaje contiene una palabra" && !llano(r.pal).split(",").map((x) => x.trim()).filter(Boolean).some((p) => t.includes(p))) continue;
      if (cuando === "Cambia un atributo" && r.atr && !texto.split(",").includes(r.atr)) continue;
      const f = this.ficha(linea, tel); if (!this.cumple(f, r.f, cfg, { linea, tel })) continue;
      contesto = (await this.aplica(linea, tel, r)) || contesto;
      if (contesto && cfg.ord?.uno) break;  // en Ajustes de reglas: frenar en la primera que contesta
    }
    return contesto;
  }
  async aplica(linea, tel, r) {
    const cfg = this.cfg(linea); let contesto = false;
    for (const [a, v] of r.a || []) try {
      const pone = (c, n) => { this.nota(linea, tel, n + " (regla: " + r.n + ")"); return this.cambia(linea, tel, c, "", false); }, h = this.ficha(linea, tel);
      if (a === "Asignar a equipo" && h.g !== v) await pone({ g: v }, "Pasó al equipo " + v);
      else if (a === "Asignar a persona" && h.w !== v) await pone({ w: v }, "Chat asignado a " + v);
      else if (a === "Poner etiqueta" && !h.tags.includes(v)) await pone({ tags: [...h.tags, v] }, "Etiqueta " + v);
      else if (a === "Quitar etiqueta" && h.tags.includes(v)) await pone({ tags: h.tags.filter((x) => x !== v) }, "Sin la etiqueta " + v);
      else if ((a === "Guardar atributo" || a === "Elegir en un campo") && /=/.test(v)) { const [k, ...z] = v.split("="); await pone({ at: { ...(h.at || {}), [k.trim()]: this.llena(linea, tel, z.join("=").trim()).slice(0, 200) } }, "Guardó " + k.trim()); }
      else if (a === "Empezar secuencia") { const s = this.cosas(linea, "sec").find((x) => x.n === v && x.on); if (s) await this.entraSec(linea, tel, s); }
      else if (a === "Enviar respuesta guardada") { const m = (cfg.qr || []).find((x) => x[0] === v); if (m && this.abierta(linea, tel)) { if (m[2]) await this.mandaArchivo(linea, tel, m[2], this.llena(linea, tel, m[1]), "auto"); else await this.escribe(linea, tel, m[1]); contesto = true; } }
      else if (a === "Cambiar estado" && h.st !== v) await pone({ st: v }, "Estado: " + v);
      else if (a === "Mover etapa" && (cfg.stg || []).includes(v) && h.et !== cfg.stg.indexOf(v)) await pone({ et: cfg.stg.indexOf(v) }, "Etapa: " + v);
      else if (a === "Quitar de difusiones" && h.opt) await pone({ opt: false }, "No recibe más difusiones");
      else if (a === "Avisar al coordinador") { this.nota(linea, tel, "Aviso para " + v + ": " + r.n); this.aviso(linea, `${v}: ${r.n}, por ${this.nombre(linea, tel) || "+" + tel}`, tel); }
      else if (a === "Enviar mensaje" && v) { if (this.abierta(linea, tel)) contesto = (await this.escribe(linea, tel, v)) || contesto; }
      else if (a === "Enviar plantilla") { await this.mandaPlantilla(linea, tel, v, "auto"); contesto = true; }
      else if (a === "Iniciar bot") { const b = this.cosas(linea, "bot").find((x) => x.n === v && x.on); if (b) contesto = (await this.iniciaBot(linea, tel, b)) || contesto; }
      else if (a === "Enviar formulario") { const f = this.cosas(linea, "form").find((x) => x.n === v); if (f && this.abierta(linea, tel)) { await this.mandaForm(linea, tel, f, "auto"); contesto = true; } }
    } catch (e) { console.error("regla", e.message); this.suma(linea, "f:regla"); this.nota(linea, tel, "Una acción de la regla " + r.n + " no se pudo hacer"); }
    this.suma(linea, "r:" + r.id); return contesto;
  }
  abierta(linea, tel) { if (/^(wb|em)/.test(tel)) return true; const u = this.q("SELECT MAX(ts) AS t FROM msj WHERE linea=? AND tel=? AND yo=0", linea, tel)[0]?.t || 0; return Date.now() - u < DIA; }

  /* Llegó un mensaje nuevo */
  async llega(m) {
    const { linea, tel, texto, ts } = m;
    this.gancho(linea, "Mensaje recibido", tel, { mensaje: texto });
    if (m.primera) this.gancho(linea, "Contacto creado", tel);
    // Escribió desde un link con origen: el texto que trae cargado dice de cuál.
    const lk = (this.cfg(linea).lks || []).find((x) => x.t && llano(texto).trim().startsWith(llano(x.t).trim())); if (lk) { this.suma(linea, "lk:" + lk.id); const f = this.ficha(linea, tel); if (m.primera || lk.tag) await this.cambia(linea, tel, { ...(m.primera ? { src: lk.n } : {}), ...(lk.tag && !f.tags.includes(lk.tag) ? { tags: [...f.tags, lk.tag] } : {}) }, ""); if (m.primera) this.nota(linea, tel, "Llegó desde el link " + lk.n); }
    if (m.anuncio) this.gancho(linea, "Llegó desde un anuncio", tel, { anuncio: m.anuncio });
    if (m.anuncio) { this.q("INSERT OR IGNORE INTO anuncio VALUES (?,?,?,?,?,?)", linea, tel, m.anuncio.id, m.anuncio.titulo, m.anuncio.url, ts); this.nota(linea, tel, "Llegó desde un anuncio: " + (m.anuncio.titulo || m.anuncio.id)); if (m.primera) await this.cambia(linea, tel, { src: "Anuncio de Meta" }, "", false); }
    if (m.form) await this.llegaForm(linea, tel, m.id, m.form);
    if (Date.now() - ts > HORA) return;  // Meta puede reenviar cosas viejas: no se contestan solas
    const cfg = this.cfg(linea), f = this.ficha(linea, tel), t = llano(texto).trim();
    this.respondeSec(linea, tel);
    if (BAJA.test(t)) {
      this.paraBot(linea, tel);
      if (f.opt !== false) { await this.cambia(linea, tel, { opt: false }, "", false); this.nota(linea, tel, "Pidió la baja: no recibe más difusiones"); await this.escribe(linea, tel, "Listo, no vas a recibir más novedades nuestras. Si necesitás algo, escribinos por acá."); }
      return;
    }
    if (f.st === "Bloqueado") return;
    if (f.st === "Resuelto") await this.cambia(linea, tel, { st: "Abierto" }, "", false);
    // Respondió una difusión: pasa al equipo que se eligió.
    const d = this.q("SELECT c.id, c.equipo, c.nombre FROM envio e JOIN camp c ON c.id=e.camp WHERE e.tel=? AND c.linea=? AND e.msj!='' AND e.ts>? ORDER BY e.ts DESC LIMIT 1", tel, linea, Date.now() - 7 * DIA)[0];
    if (d && this.cada("dif:" + d.id + ":" + tel, 3650 * DIA)) { this.nota(linea, tel, "Respondió la difusión " + d.nombre); this.gancho(linea, "Respondió una difusión", tel, { difusion: d.nombre, mensaje: texto }); if (d.equipo) await this.cambia(linea, tel, { g: d.equipo }, "", false); }
    // El agente propio: con el paso "atiende" contesta él; los bots y las respuestas automáticas esperan.
    const P9 = this.propio(), w9 = this.ficha(linea, tel).w, suyo = !w9 || w9 === "Agente de IA"; if (P9.paso >= 2 && (!m.muda || /^em/.test(tel)) && !m.form && !m.id?.includes("#") && !(P9.paso === 3 && P9.como !== "suplente" && suyo && !m.muda)) { this.sinCitas(linea, tel, ["sug"]); await this.cita(Date.now() + 4000, "sug", linea, tel, {}); }
    if (P9.paso === 3 && P9.como === "suplente" && !m.muda && !m.form) { if (await this.suple(linea, tel, cfg, P9)) return; }
    else if (P9.paso === 3 && suyo && !m.muda && !m.form) { this.paraBot(linea, tel); await this.cita(Date.now() + 3000, "ia", linea, tel, {}); return; }
    if (m.muda || m.form) return;  // una reacción o un formulario ya completado no piden respuesta
    if (await this.sigueBot(linea, tel, texto)) return;
    let ya = false; const ord = cfg.ord || {}, porReglas = async () => { for (const k of [...(m.primera ? ["Alguien escribe por primera vez"] : []), "Llega un mensaje nuevo", "El mensaje contiene una palabra"]) { if (ya && ord.uno) return; ya = (await this.reglas(linea, tel, k, texto)) || ya; } };
    if (!ord.kw) await porReglas();
    if (!ya) for (const [pal, resp, on] of cfg.kw || []) if (on && llano(pal).split(",").map((x) => x.trim()).filter(Boolean).some((p) => (" " + t.replace(/[^\p{L}\p{N}]+/gu, " ") + " ").includes(" " + p + " "))) { ya = await this.escribe(linea, tel, resp); this.suma(linea, "k:" + pal); break; }
    if (ord.kw && !ya) await porReglas();
    if (!ya && m.primera && cfg.bv?.on && cfg.bv.t) ya = await this.escribe(linea, tel, cfg.bv.t);
    // Contestó una plantilla que tiene su propio bot: arranca aunque el chat ya tenga responsable.
    if (!ya) { const b = this.botDePlantilla(linea, this.plRespondida(linea, tel, m.id), texto); if (b && (await this.iniciaBot(linea, tel, b))) return; }
    const w = this.ficha(linea, tel).w, solo = !w || w === "Agente de IA";
    if (!ya && solo) { const b = this.botPara(linea, tel, texto, m.primera); if (b && (await this.iniciaBot(linea, tel, b))) return; }
    // Unos segundos de espera: la gente suele mandar varios mensajes seguidos.
    if (!ya && solo && this.agentePuerta(linea)) { this.sinCitas(linea, tel, ["ia"]); await this.cita(Date.now() + 3000, "ia", linea, tel, {}); return; }
    if (!ya && cfg.fh?.on && cfg.fh.t && !this.atiende(cfg.hrs, cfg.cu?.z) && this.cada("fh:" + linea + tel, 12 * HORA)) ya = await this.escribe(linea, tel, cfg.fh.t);
    if (!ya && cfg.nd?.on && cfg.nd.t && this.atiende(cfg.hrs, cfg.cu?.z) && !this.libres(linea).length && this.cada("nd:" + linea + tel, 12 * HORA)) ya = await this.escribe(linea, tel, cfg.nd.t);
    if (!ya && cfg.df?.on && cfg.df.t && !this.q("SELECT 1 FROM msj WHERE linea=? AND tel=? AND yo=1 AND ts>? LIMIT 1", linea, tel, Date.now() - DIA).length && this.cada("df:" + linea + tel, DIA)) await this.escribe(linea, tel, cfg.df.t);
    if (cfg.rep) { const h = this.ficha(linea, tel); if (!h.w) { const p = this.turno(linea, cfg, h.g); if (p) { await this.cambia(linea, tel, { w: p }, "", false); this.nota(linea, tel, "Chat asignado a " + p); } } }
    this.sinCitas(linea, tel, ["sinr", "vent"]);
    for (const r of cfg.rules || []) if (r.on && SINR.test(r.tr)) await this.cita(Date.now() + Math.max(1, Math.min(+r.min || 15, 1380)) * MIN, "sinr", linea, tel, { r: r.id, desde: ts });
    if ((cfg.rules || []).some((r) => r.on && r.tr === "Faltan 2 horas para que cierre la ventana")) await this.cita(ts + 22 * HORA, "vent", linea, tel, {});
  }
  atiende(hrs, z) { if (!hrs) return true; const d = AR(Date.now(), z), h = hrs[(d.getUTCDay() + 6) % 7], m = d.toISOString().slice(11, 16); return !!h[1] && m >= h[2] && m < h[3]; }
  turno(linea, cfg, g) {
    const eq = this.libres(linea, g); if (!eq.length) return null;
    const n = Object.fromEntries(eq.map((p) => [p, 0])); for (const x of this.q("SELECT v FROM ficha WHERE linea=?", linea)) { const f = js(x.v, {}); if (f.w in n && !/Resuelto|Bloqueado/.test(f.st)) n[f.w]++; }
    const libres = eq.filter((p) => n[p] < (cfg.max || 12)); if (!libres.length) return null;
    if (cfg.route === "Por carga") return libres.sort((a, b) => n[a] - n[b])[0];
    const u = this.q("SELECT v FROM dato WHERE k=?", "turno:" + linea)[0]?.v, i = eq.indexOf(u); let p; for (let j = 1; j <= eq.length; j++) if (libres.includes(p = eq[(i + j) % eq.length])) break;
    this.q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", "turno:" + linea, p); return p;
  }

  /* Difusiones */
  async crea(b) {
    const tels = [...new Set(b.tels)].filter((t) => { const f = this.ficha(b.linea, t); return /^\d/.test(t) && f.opt !== false && f.st !== "Bloqueado" && this.q("SELECT 1 FROM gente WHERE linea=? AND tel=?", b.linea, t).length; });
    if (!tels.length) return { error: "sin_gente" };
    this.q("INSERT INTO camp (linea, nombre, plantilla, valores, audiencia, equipo, estado, falla, cuando, creada, quien) VALUES (?,?,?,?,?,?,'Programada','',?,?,?)", b.linea, b.nombre, JSON.stringify(b.plantilla), JSON.stringify(b.valores), b.audiencia, b.equipo || "", b.cuando, Date.now(), b.quien);
    const id = this.q("SELECT last_insert_rowid() AS id")[0].id;
    for (const t of tels) this.q("INSERT INTO envio (camp, tel, ts) VALUES (?,?,0)", id, t);
    await this.despierta(b.cuando);
    return { id, n: tels.length };
  }
  lista(linea) {
    return this.q("SELECT * FROM camp WHERE linea=? ORDER BY id DESC LIMIT 100", linea).map((c) => {
      const [s] = this.q("SELECT COUNT(*) AS total, SUM(msj!='') AS salio, SUM(est IN ('delivered','read') OR r) AS llego, SUM(est='read' OR r) AS leyo, SUM(r) AS resp FROM (SELECT e.msj, m.estado AS est, (e.msj!='' AND EXISTS(SELECT 1 FROM msj r WHERE r.linea=? AND r.tel=e.tel AND r.yo=0 AND r.ts>e.ts AND r.ts<e.ts+604800000)) AS r FROM envio e LEFT JOIN msj m ON m.id=e.msj AND e.msj!='' WHERE e.camp=?)", linea, c.id);
      const err = this.q("SELECT COALESCE(NULLIF(e.error,''), m.error) AS e, COUNT(*) AS n FROM envio e LEFT JOIN msj m ON m.id=e.msj AND e.msj!='' WHERE e.camp=? AND (e.error!='' OR m.estado='failed') GROUP BY 1 ORDER BY 2 DESC LIMIT 8", c.id);
      const p = js(c.plantilla, {});
      return { id: c.id, nombre: c.nombre, plantilla: p.nombre, tipo: p.tipo, audiencia: c.audiencia, estado: c.estado, falla: c.falla, cuando: c.cuando, quien: c.quien, total: s.total, n: [s.salio || 0, s.llego || 0, s.leyo || 0, s.resp || 0], errores: err.map((x) => [x.e || "Meta no pudo entregarlo", x.n]) };
    });
  }
  grupo(linea, id, cual) {
    if (!this.q("SELECT 1 FROM camp WHERE id=? AND linea=?", id, linea).length) return [];
    if (cual === "No llegaron") return this.q("SELECT e.tel FROM envio e LEFT JOIN msj m ON m.id=e.msj AND e.msj!='' WHERE e.camp=? AND (e.error!='' OR m.estado='failed')", id).map((x) => x.tel);
    return this.q("SELECT e.tel, m.estado, EXISTS(SELECT 1 FROM msj r WHERE r.linea=? AND r.tel=e.tel AND r.yo=0 AND r.ts>e.ts AND r.ts<e.ts+604800000) AS resp FROM envio e JOIN msj m ON m.id=e.msj WHERE e.camp=? AND e.msj!=''", linea, id).filter((x) => cual === "Respondieron" ? x.resp : cual === "Leyeron sin responder" ? x.estado === "read" && !x.resp : x.estado === "delivered" && !x.resp).map((x) => x.tel);
  }
  async pasa() {
    const ahora = Date.now();
    await this.citas();
    for (const a of this.q("SELECT * FROM agenda WHERE ts<=? LIMIT 20", ahora)) {
      this.q("DELETE FROM agenda WHERE id=?", a.id);
    }
    let espera = 0;
    const c = this.q("SELECT * FROM camp WHERE estado IN ('Programada','Enviando') AND cuando<=? ORDER BY cuando LIMIT 1", ahora)[0];
    if (c) {
      if (c.estado === "Programada") this.q("UPDATE camp SET estado='Enviando' WHERE id=?", c.id);
      // Si el servidor se cortó justo al mandar, no se repite: es mejor un mensaje menos que uno doble.
      this.q("UPDATE envio SET estado='listo', error='No sabemos si salió' WHERE camp=? AND estado='va'", c.id);
      const p = js(c.plantilla, {}), val = js(c.valores, {});
      // Antes de empezar se vuelve a mirar que Meta no haya pausado la plantilla.
      if (c.estado === "Programada" && (this.cfg(c.linea).agi || [1, 1])[1]) try { const a = (await this.plantillas()).find((x) => x.nombre === p.nombre && x.idioma === p.idioma); if (a?.estado !== "APPROVED") { this.q("UPDATE camp SET estado='Detenida', falla='sin_plantilla' WHERE id=?", c.id); this.aviso(c.linea, `La difusión ${c.nombre} no salió: la plantilla ya no está aprobada`); } } catch (e) { console.error("plantilla", e.message); }
      for (const e of this.q("SELECT tel FROM envio WHERE camp=? AND estado='' LIMIT ?", c.id, TANDA)) {
        if (this.q("SELECT estado FROM camp WHERE id=?", c.id)[0]?.estado !== "Enviando") break;  // la cancelaron en el medio
        const f = this.ficha(c.linea, e.tel), fin = (msj, error) => this.q("UPDATE envio SET estado='listo', msj=?, error=?, ts=? WHERE camp=? AND tel=?", msj, error, Date.now(), c.id, e.tel);
        if (f.opt === false || f.st === "Bloqueado") { fin("", "Pidió la baja antes del envío"); continue; }
        const v = {}, n = this.nombre(c.linea, e.tel).split(" ")[0];
        for (const k of p.datos) { const o = val[k] || {}; v[k] = String(o.t === "nombre" ? n || o.v || "" : o.t === "ciudad" ? f.city || o.v || "" : o.v || "").replace(/\s+/g, " ").trim().slice(0, 300); }
        const falta = p.datos.find((k) => !v[k]); if (falta) { fin("", "Le falta el dato " + falta); continue; }
        this.q("UPDATE envio SET estado='va' WHERE camp=? AND tel=?", c.id, e.tel);
        try { const m = armar(p, v), r = await this.manda(c.linea, e.tel, m.envio); fin(r.id, ""); this.guardaMio(c.linea, r.tel, r.id, m.texto, c.quien); this.anotaPl(c.linea, r.tel, r.id, p.nombre, "dif", c.id); if (val.__tag && !f.tags.includes(val.__tag)) await this.cambia(c.linea, e.tel, { tags: [...f.tags, val.__tag] }, "", false); }
        catch (x) {
          const m = x.message, vuelve = () => this.q("UPDATE envio SET estado='' WHERE camp=? AND tel=?", c.id, e.tel);
          if (m === "ocupado") { vuelve(); espera = MIN; break; }
          if (["token_malo", "sin_permiso", "sin_pago", "faltan_claves"].includes(m)) { vuelve(); this.q("UPDATE camp SET estado='Detenida', falla=? WHERE id=?", m, c.id); this.aviso(c.linea, `La difusión ${c.nombre} se detuvo`); break; }
          fin("", m === "no_autorizado" ? "El número de prueba no puede escribirle" : (x.extra?.detalle || "Meta no lo aceptó").slice(0, 160));
        }
      }
      if (!this.q("SELECT 1 FROM envio WHERE camp=? AND estado='' LIMIT 1", c.id).length) { if (this.q("UPDATE camp SET estado='Enviada' WHERE id=? AND estado='Enviando' RETURNING id", c.id).length) { this.aviso(c.linea, `Terminó la difusión ${c.nombre}`); this.gancho(c.linea, "Difusión terminada", "", { difusion: c.nombre }); } }
    }
    const s = [this.q("SELECT MIN(cuando) AS t FROM camp WHERE estado IN ('Programada','Enviando')")[0]?.t, this.q("SELECT MIN(ts) AS t FROM agenda")[0]?.t, this.q("SELECT MIN(ts) AS t FROM cita")[0]?.t].filter(Boolean);
    if (s.length) await this.despierta(Math.max(Math.min(...s), Date.now() + (espera || 400)));
  }

  /* Reportes: salen de los mensajes, no se guardan aparte */
  // antes=1 da el período anterior, para comparar.
  reporte(linea, dias, antes = 0) {
    const z = this.zona(linea), of = corre(Date.now(), z), hoy = Math.floor((Date.now() + of) / DIA) - dias * antes, d0 = hoy - dias + 1, desde = d0 * DIA - of, hasta = antes ? desde + dias * DIA : 9e15, cero = () => Array(dias).fill(0), dia = (ts) => Math.floor((ts + of) / DIA) - d0;
    const M = this.q("SELECT tel, yo, CASE WHEN yo=1 AND EXISTS(SELECT 1 FROM envio e WHERE e.tel=msj.tel AND e.msj=msj.id) THEN 'auto' ELSE quien END AS quien, ts FROM msj WHERE linea=? AND ts>=? AND ts<? ORDER BY tel, ts, rowid LIMIT 60000", linea, desde, hasta), rec = cero(), env = cero(), res = cero(), mapa = Array.from({ length: 7 }, () => Array(24).fill(0)), P = {}, per = (k) => (P[k] ??= { env: 0, tel: new Set(), res: 0, resp: [] });
    const vistos = new Set(), prim = []; let tel = "", abre = 0;
    for (const m of M) {
      if (m.tel !== tel) { tel = m.tel; abre = 0; }
      const i = dia(m.ts); if (i < 0 || i >= dias) continue;
      if (!m.yo) { const k = i + m.tel; if (!vistos.has(k)) { vistos.add(k); rec[i]++; } const a = AR(m.ts, z); mapa[(a.getUTCDay() + 6) % 7][a.getUTCHours()]++; if (!abre) abre = m.ts; }
      else { env[i]++; if (HUMANO.test(m.quien)) { const p = per(m.quien); p.env++; p.tel.add(m.tel); if (abre) { prim.push(m.ts - abre); p.resp.push(m.ts - abre); } abre = 0; } }
    }
    for (const e of this.q("SELECT quien, ts FROM evento WHERE linea=? AND k='resuelto' AND ts>=? AND ts<?", linea, desde, hasta)) { res[dia(e.ts)]++; if (e.quien) per(e.quien).res++; }
    const tr = []; for (const e of this.q("SELECT tel, quien, ts FROM evento WHERE linea=? AND k='resuelto' AND ts>=? AND ts<? ORDER BY ts DESC LIMIT 800", linea, desde, hasta)) { const p = this.q("SELECT MAX(ts) AS t FROM evento WHERE linea=? AND tel=? AND k='resuelto' AND ts<?", linea, e.tel, e.ts)[0]?.t || 0, m = this.q("SELECT MIN(ts) AS t FROM msj WHERE linea=? AND tel=? AND yo=0 AND ts>? AND ts<=?", linea, e.tel, p, e.ts)[0]?.t; if (m) { tr.push(e.ts - m); if (e.quien) (per(e.quien).tr ??= []).push(e.ts - m); } }
    const med = (a) => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : null, mes = new Date(Date.now() + of).toISOString().slice(0, 7), m0 = Date.parse(mes + "-01T00:00:00Z") - of;
    return { dias, desde, rec, env, res, mapa, primera: med(prim), resol: med(tr), equipo: Object.entries(P).map(([k, p]) => ({ quien: k, env: p.env, chats: p.tel.size, res: p.res, primera: med(p.resp), resol: med(p.tr || []) })), auto: M.filter((m) => m.yo && !HUMANO.test(m.quien)).length, mes, consumo: this.q("SELECT cat, paga, COUNT(*) AS n FROM cobro WHERE linea=? AND ts>=? GROUP BY cat, paga", linea, m0) };
  }
}
Object.assign(Motor.prototype, conBots, conGente, conAgente);
