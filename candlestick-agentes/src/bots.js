// Bots, agentes de IA, secuencias, formularios, avisos y ganchos. Se suma al Motor: corre dentro del mismo Durable Object.
import { tocaCnx, nodoCobro, nodoTurno, eligeTurno } from "./conectores.js";
import { armar, llano, js, AR, MIN, HORA, DIA } from "./comun.js";
import { atiende, analiza } from "./ia.js";
const corta = (t, n) => String(t ?? "").trim().slice(0, n);
const IA = "Agente de IA";
const CORREO = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

export function tablasBots(sql) {
  for (const t of [
    "CREATE TABLE IF NOT EXISTS cosa (linea TEXT, k TEXT, id TEXT, v TEXT, ts INTEGER, PRIMARY KEY (linea, k, id))",
    "CREATE TABLE IF NOT EXISTS corre (linea TEXT, tel TEXT, bot TEXT, paso TEXT, v TEXT, uso INTEGER, PRIMARY KEY (linea, tel))",
    "CREATE TABLE IF NOT EXISTS uso (id INTEGER PRIMARY KEY, linea TEXT, k TEXT, cual TEXT, tel TEXT, ts INTEGER, fin INTEGER DEFAULT 0)",
    "CREATE INDEX IF NOT EXISTS i_uso ON uso (linea, k, ts)",
    "CREATE TABLE IF NOT EXISTS cita (id INTEGER PRIMARY KEY, ts INTEGER, k TEXT, linea TEXT, tel TEXT, v TEXT)",
    "CREATE INDEX IF NOT EXISTS i_cita ON cita (ts)",
    "CREATE TABLE IF NOT EXISTS aviso (id INTEGER PRIMARY KEY, linea TEXT, texto TEXT, tel TEXT, ts INTEGER)",
    "CREATE TABLE IF NOT EXISTS fuente (id TEXT PRIMARY KEY, linea TEXT, agente TEXT, nombre TEXT, texto TEXT, ts INTEGER)",
    "CREATE TABLE IF NOT EXISTS analisis (linea TEXT, tel TEXT, v TEXT, ts INTEGER, PRIMARY KEY (linea, tel))",
    "CREATE TABLE IF NOT EXISTS respuesta (id TEXT PRIMARY KEY, linea TEXT, form TEXT, tel TEXT, v TEXT, ts INTEGER)",
    "CREATE TABLE IF NOT EXISTS anuncio (linea TEXT, tel TEXT, aviso TEXT, titulo TEXT, url TEXT, ts INTEGER, PRIMARY KEY (linea, tel, aviso))",
    "CREATE TABLE IF NOT EXISTS gancho (id TEXT PRIMARY KEY, linea TEXT, url TEXT, ev TEXT, prendido INTEGER, secreto TEXT, fallas INTEGER DEFAULT 0, ultimo TEXT DEFAULT '')",
    "CREATE TABLE IF NOT EXISTS clave (h TEXT PRIMARY KEY, linea TEXT, nombre TEXT, permiso TEXT, ts INTEGER, usada INTEGER)",
  ]) sql.exec(t);
  // Qué plantilla recibió cada persona y por dónde pasó en cada bot: de acá salen los recorridos.
  for (const t of ["CREATE TABLE IF NOT EXISTS envpl (msj TEXT PRIMARY KEY, linea TEXT, tel TEXT, tpl TEXT, via TEXT, ref TEXT, ts INTEGER)", "CREATE INDEX IF NOT EXISTS i_envpl ON envpl (linea, tel, ts)", "CREATE INDEX IF NOT EXISTS i_envpl_t ON envpl (linea, tpl, ts)", "CREATE TABLE IF NOT EXISTS pisada (uso INTEGER, nodo TEXT, r TEXT DEFAULT '', ts INTEGER)", "CREATE INDEX IF NOT EXISTS i_pisada ON pisada (uso)", "CREATE INDEX IF NOT EXISTS i_msj_tel ON msj (linea, tel, ts)", "CREATE INDEX IF NOT EXISTS i_uso_tel ON uso (linea, tel, ts)"]) sql.exec(t);
  if (![...sql.exec("SELECT 1 FROM ya WHERE k='envpl0'")].length) { sql.exec("INSERT OR IGNORE INTO envpl SELECT e.msj, c.linea, e.tel, json_extract(c.plantilla, '$.nombre'), 'dif', c.id, e.ts FROM envio e JOIN camp c ON c.id=e.camp WHERE e.msj!=''"); sql.exec("INSERT OR IGNORE INTO ya VALUES ('envpl0', 1)"); }
  for (const c of ["paso TEXT DEFAULT ''", "n INTEGER DEFAULT 0"]) try { sql.exec("ALTER TABLE uso ADD COLUMN " + c); } catch { /* ya existe */ }
}

export const conBots = {
  cosas(linea, k) { return this.q("SELECT id, v FROM cosa WHERE linea=? AND k=? ORDER BY rowid", linea, k).map((x) => ({ ...js(x.v, {}), id: x.id })); },
  aviso(linea, texto, tel = "") { this.q("INSERT INTO aviso (linea, texto, tel, ts) VALUES (?,?,?,?)", linea, corta(texto, 300), tel, Date.now()); this.q("DELETE FROM aviso WHERE linea=? AND id<=(SELECT MAX(id) FROM aviso)-300", linea); },
  async cita(ts, k, linea, tel, v = {}) { this.q("INSERT INTO cita (ts, k, linea, tel, v) VALUES (?,?,?,?,?)", ts, k, linea, tel, JSON.stringify(v)); await this.despierta(ts); },
  sinCitas(linea, tel, ks) { for (const k of ks) this.q("DELETE FROM cita WHERE linea=? AND tel=? AND k=?", linea, tel, k); },
  usa(linea, k, cual, tel) { this.q("INSERT INTO uso (linea, k, cual, tel, ts) VALUES (?,?,?,?,?)", linea, k, cual, tel, Date.now()); return this.q("SELECT last_insert_rowid() AS id")[0].id; },

  /* ---- Bots ---- */
  llena(linea, tel, t, v = {}) {
    const n = this.nombre(linea, tel).split(" ")[0], f = this.ficha(linea, tel), D = { nombre: n, ciudad: f.city, correo: f.mail, ...(f.at || {}), respuesta: v.r };
    return String(t || "").replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => D[k.toLowerCase()] ?? "").replace(/ +([,.!?])/g, "$1").trim();
  },
  async dice(linea, tel, envio, texto) { const r = await this.manda(linea, tel, envio); this.guardaMio(linea, r.tel, r.id, texto, "bot"); },
  // a = { id, k, nom, mime }: un archivo guardado en la plataforma.
  async mandaArchivo(linea, tel, a, cap = "", quien = "bot") {
    const c = /audio|sticker/.test(a.k) ? "" : corta(cap, 1000), r = await this.manda(linea, tel, { type: a.k, [a.k]: { id: "@bib:" + a.id, ...(c ? { caption: c } : {}), ...(a.k === "document" ? { filename: a.nom || "archivo" } : {}) } });
    this.guardaMio(linea, r.tel, r.id, `[${{ image: "Foto", video: "Video", audio: "Audio", sticker: "Sticker" }[a.k] || "Archivo"}]` + (c || a.k === "document" ? " " + (c || a.nom) : ""), quien, { k: a.k, mime: a.mime || "", nom: a.k === "document" ? a.nom : "", cap: c, bib: a.id });
    if (cap && !c) await this.escribe(linea, tel, cap, quien);
  },
  async iniciaBot(linea, tel, bot) {
    if (!bot?.on || !bot.pub?.length) return false;
    this.paraBot(linea, tel);
    const uso = this.usa(linea, "bot", bot.id, tel);
    this.q("INSERT INTO corre VALUES (?,?,?,?,?,?)", linea, tel, bot.id, "", "{}", uso);
    this.nota(linea, tel, "Empezó el bot " + bot.n); this.gancho(linea, "Bot iniciado", tel, { bot: bot.n });
    await this.anda(linea, tel, bot, bot.pub[0].id); return true;
  },
  paraBot(linea, tel) { this.q("DELETE FROM corre WHERE linea=? AND tel=?", linea, tel); this.sinCitas(linea, tel, ["tmr", "esp", "ia"]); },
  finBot(linea, tel, bien) { const c = this.q("SELECT uso, bot FROM corre WHERE linea=? AND tel=?", linea, tel)[0]; if (c && bien) this.q("UPDATE uso SET fin=1 WHERE id=?", c.uso); if (c) this.gancho(linea, "Bot terminado", tel, { bot: this.cosas(linea, "bot").find((b) => b.id === c.bot)?.n || "", completo: !!bien }); this.paraBot(linea, tel); },
  cumpleCond(linea, tel, n, v = {}) {
    const f = this.ficha(linea, tel), t = n.tx;
    if (/^Según/.test(t)) return this.cumple(f, n.f, this.cfg(linea), { linea, tel, resp: v.r || "" });
    if (/horario/.test(t)) { const c = this.cfg(linea); return this.atiende(c.hrs, c.cu?.z); }
    if (/correo/.test(t)) return !!f.mail;
    if (/etiqueta/.test(t)) return f.tags.includes(n.pal || "");
    if (/responsable/.test(t)) return !!f.w;
    return false;
  },
  async anda(linea, tel, bot, id) {
    const N = new Map(bot.pub.map((n) => [n.id, n])), guardaPaso = (p, v) => this.q("UPDATE corre SET paso=?, v=? WHERE linea=? AND tel=?", p, JSON.stringify(v), linea, tel);
    for (let g = 0; g < 40; g++) {
      const c = this.q("SELECT * FROM corre WHERE linea=? AND tel=?", linea, tel)[0]; if (!c || c.bot !== bot.id) return;
      const n = N.get(id); if (!n) return this.finBot(linea, tel, true);
      const v = js(c.v, {}), tx = this.llena(linea, tel, n.tx, v), op = (n.o || []).filter((o) => !o[2]).map((o) => corta(o[0], n.t === "list" ? 24 : 20)).filter(Boolean);
      guardaPaso(n.id, v); this.suma(linea, `p:${bot.id}:${n.id}`); this.q("UPDATE uso SET paso=?, n=n+1 WHERE id=?", n.id, c.uso); this.q("INSERT INTO pisada (uso, nodo, ts) VALUES (?,?,?)", c.uso, n.id, Date.now());
      let sale = 0;
      try {
        const pone = (cam, t) => { this.nota(linea, tel, t + " (bot: " + bot.n + ")"); return this.cambia(linea, tel, cam, "", false); };
        if (["msg", "med", "url", "prod", "preg", "list", "dato", "cobro", "turno"].includes(n.t) && !this.abierta(linea, tel)) throw new Error("pasaron más de 24 h desde su último mensaje");
        if (n.t === "msg") { if (tx) await this.dice(linea, tel, { type: "text", text: { body: tx.slice(0, 4000), preview_url: /https?:/.test(tx) } }, tx); for (const x of (n.it || []).slice(0, 6)) if (x.k === "texto") { const t = this.llena(linea, tel, x.v, v); if (t) await this.dice(linea, tel, { type: "text", text: { body: t.slice(0, 4000) } }, t); } else await this.mandaArchivo(linea, tel, x, this.llena(linea, tel, x.cap, v)); }
        else if (n.t === "url") { const ur = this.llena(linea, tel, n.url, v), bt = corta(n.bt, 20) || "Abrir"; if (!/^https:\/\//.test(ur)) throw new Error("el botón necesita una dirección https"); await this.dice(linea, tel, { type: "interactive", interactive: { type: "cta_url", body: { text: tx.slice(0, 1000) || bt }, action: { name: "cta_url", parameters: { display_text: bt, url: ur } } } }, tx + `\n[${bt}: ${ur}]`); }
        else if (n.t === "cobro") await nodoCobro(this.env, this.opm, this, linea, tel, n);
        else if (n.t === "turno") { if (!(await nodoTurno(this.env, this.opm, this, linea, tel, n, v))) { this.nota(linea, tel, "No quedaban turnos libres para ofrecer"); sale = 1; } else { guardaPaso(n.id, v); this.sinCitas(linea, tel, ["tmr"]); await this.cita(Date.now() + HORA, "tmr", linea, tel, { p: n.id, z: 1 }); return; } }
        else if (n.t === "prod") { const p = this.cosas(linea, "prod").find((x) => x.n === n.tx); if (!p) throw new Error("no encontré el producto"); const t = `*${p.n}*\n$ ${(+p.v || 0).toLocaleString("es-AR")}${p.d ? "\n" + p.d : ""}`; await this.dice(linea, tel, /^https:\/\/\S+$/.test(p.f || "") ? { type: "image", image: { link: p.f, caption: t.slice(0, 1000) } } : { type: "text", text: { body: t.slice(0, 4000) } }, t); }
        else if (n.t === "med") {
          const u = tx.match(/https:\/\/\S+/)?.[0]; if (!u) throw new Error("el archivo necesita una dirección https");
          const k = /\.(jpe?g|png)(\?|$)/i.test(u) ? "image" : /\.mp4(\?|$)/i.test(u) ? "video" : "document", cap = tx.replace(u, "").trim();
          await this.dice(linea, tel, { type: k, [k]: { link: u, ...(cap ? { caption: cap.slice(0, 1000) } : {}), ...(k === "document" ? { filename: decodeURIComponent(u.split("/").pop().split("?")[0]).slice(0, 100) || "archivo" } : {}) } }, "[Archivo] " + tx);
        } else if (n.t === "tpl") await this.mandaPlantilla(linea, tel, n.tx, "bot");
        else if (n.t === "form") { const f = this.cosas(linea, "form").find((x) => x.n === n.tx); if (!f) throw new Error("no encontré el formulario"); await this.mandaForm(linea, tel, f, "bot"); }
        else if (n.t === "preg" || n.t === "list" || n.t === "dato") {
          const largo = tx.slice(0, 1000) || "Elegí una opción";
          const envio = n.t === "dato" || !op.length ? { type: "text", text: { body: largo } } : n.t === "preg" && op.length <= 3
            ? { type: "interactive", interactive: { type: "button", body: { text: largo }, action: { buttons: op.map((t, i) => ({ type: "reply", reply: { id: "o" + i, title: t } })) } } }
            : { type: "interactive", interactive: { type: "list", body: { text: largo }, action: { button: "Ver opciones", sections: [{ title: "Opciones", rows: op.slice(0, 10).map((t, i) => ({ id: "o" + i, title: t })) }] } } };
          await this.dice(linea, tel, envio, largo + (n.t !== "dato" && op.length ? "\n" + op.map((t) => "• " + t).join("\n") : ""));
          const tm = this.cfg(linea).tm || { on: true, m: 15 }; this.sinCitas(linea, tel, ["tmr"]);
          await this.cita(Date.now() + Math.max(1, +tm.m || 15) * MIN, "tmr", linea, tel, { p: n.id, z: 1 }); return;
        } else if (n.t === "cond") sale = this.cumpleCond(linea, tel, n, v) ? 0 : 1;
        else if (n.t === "esp") { const m = /([\d.,]+)\s*(min|hora|d[ií]a)/i.exec(n.tx), ms = Math.max(MIN, (parseFloat((m?.[1] || "1").replace(",", ".")) || 1) * (/^d/i.test(m?.[2]) ? DIA : /^m/i.test(m?.[2]) ? MIN : HORA)); await this.cita(Date.now() + Math.min(ms, 30 * DIA), "esp", linea, tel, { p: n.id }); return; }
        else if (n.t === "bot") { const b = this.cosas(linea, "bot").find((x) => x.n === n.tx && x.on); this.finBot(linea, tel, true); if (b && b.id !== bot.id) await this.iniciaBot(linea, tel, b); return; }
        else if (n.t === "ia") { await this.cambia(linea, tel, { w: IA }, "", false); await this.cita(Date.now() + 200, "ia", linea, tel, { p: n.id }); return; }
        else if (n.t === "tag") { const f = this.ficha(linea, tel); if (tx && !f.tags.includes(tx)) await pone({ tags: [...f.tags, tx] }, "Etiqueta " + tx); }
        else if (n.t === "tagq") { const f = this.ficha(linea, tel); if (f.tags.includes(tx)) await pone({ tags: f.tags.filter((x) => x !== tx) }, "Sin la etiqueta " + tx); }
        else if (n.t === "opt") { const si = /^Suscribir/.test(n.tx); if ((this.ficha(linea, tel).opt !== false) !== si) await pone({ opt: si }, si ? "Acepta difusiones" : "No recibe más difusiones"); }
        else if (n.t === "per") { const w = n.tx; if (!this.equipo(linea).includes(w)) throw new Error(w + " ya no está en el equipo"); await pone({ w }, "Chat asignado a " + w); this.aviso(linea, `${this.nombre(linea, tel) || "+" + tel} espera a ${w}`, tel); }
        else if (n.t === "sec") { const s = this.cosas(linea, "sec").find((x) => x.n === n.tx); if (s) await this.entraSec(linea, tel, s); }
        else if (n.t === "attr" || n.t === "campo") { const [k, ...r] = n.tx.split("="), nk = llano(k).trim().replace(/\W+/g, "_"), val = this.llena(linea, tel, r.join("=").trim().replace(/^respuesta$/i, "{{respuesta}}"), v).slice(0, 200); if (nk) await pone(nk === "ciudad" ? { city: val } : nk === "correo" ? { mail: val } : { at: { ...(this.ficha(linea, tel).at || {}), [nk]: val } }, "Guardó " + nk); }
        else if (n.t === "asig") { const [g] = n.tx.split(", "); const cfg = this.cfg(linea), sp = this.propio(), fw = this.ficha(linea, tel).w, w = (fw && fw !== IA ? fw : "") || (sp.paso === 3 && this.equipo(linea).includes(sp.sup) ? sp.sup : "") || this.turno(linea, { ...cfg, route: /carga/.test(n.tx) ? "Por carga" : "Por turnos" }, g); await pone({ g, ...(w ? { w } : {}) }, "Pasó a " + g + (w ? ", con " + w : "")); this.aviso(linea, `${this.nombre(linea, tel) || "+" + tel} espera a ${w || g}`, tel); }
        else if (n.t === "est") await pone({ st: n.tx }, "Estado: " + n.tx);
        else if (n.t === "crm") { const e = n.tx.replace(/^Mover a /, ""), i = (this.cfg(linea).stg || []).indexOf(e); if (i >= 0) await pone({ et: i }, "Etapa: " + e); }
        else if (n.t === "hoja") {
          const fila = Object.fromEntries((n.col || []).filter((c) => c[0]).slice(0, 30).map((c) => [corta(c[0], 60), this.llena(linea, tel, c[1], v).slice(0, 1000)])); fila.Fecha ??= AR(Date.now(), this.zona(linea)).toISOString().slice(0, 16).replace("T", " "); fila.Teléfono ??= "+" + tel;
          const ur = urlBuena(n.tx), r = await fetch(ur, { method: "POST", redirect: "manual", signal: AbortSignal.timeout(12000), headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fila }) }); if (!bienWeb(ur, r)) throw new Error("la planilla respondió " + r.status);
        }
        else if (n.t === "web") { const r = await fetch(urlBuena(n.tx), { method: "POST", redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "Content-Type": "application/json" }, body: JSON.stringify({ evento: "bot", bot: bot.n, contacto: this.para(linea, tel), respuesta: v.r || "" }) }).catch((e) => { if ((n.o || []).length > 1) return { ok: false, status: 0 }; throw e; });
          if (!r.ok) { if ((n.o || []).length > 1) sale = 1; else throw new Error("el otro sistema respondió " + r.status); }
          else if (n.mp?.length) { const j = js((await r.text()).slice(0, 200000), {}), at = { ...(this.ficha(linea, tel).at || {}) }; for (const [de, a] of n.mp.slice(0, 10)) { const x = String(de || "").split(".").reduce((o, k) => o?.[k], j); if (a && x != null) at[a] = corta(typeof x === "object" ? JSON.stringify(x) : x, 200); } await this.cambia(linea, tel, { at }, "", false); } }
      } catch (e) {
        console.error("bot", e.message); this.nota(linea, tel, `El bot ${bot.n} se frenó: ${corta(e.wa ? e.extra?.detalle || e.message : e.message, 160)}`); this.suma(linea, "f:bot"); this.aviso(linea, `El bot ${bot.n} se frenó con ${this.nombre(linea, tel) || "+" + tel}`, tel); return this.finBot(linea, tel, false);
      }
      if ((n.o || []).length > 1) this.contesto(c.uso, n.id, n.o[sale]?.[0]);
      id = n.o?.[sale]?.[1]; if (!id) return this.finBot(linea, tel, true);
    }
    this.nota(linea, tel, `El bot ${bot.n} daba vueltas y se frenó`); this.finBot(linea, tel, false);
  },
  // Llegó un mensaje de alguien que está en medio de un bot. Devuelve true si el bot se hizo cargo.
  contesto(uso, nodo, r) { this.q("UPDATE pisada SET r=? WHERE rowid=(SELECT MAX(rowid) FROM pisada WHERE uso=? AND nodo=?)", corta(r, 60) || "Respondió", uso, nodo); },
  async sigueBot(linea, tel, texto) {
    const c = this.q("SELECT * FROM corre WHERE linea=? AND tel=?", linea, tel)[0]; if (!c) return false;
    const bot = this.cosas(linea, "bot").find((b) => b.id === c.bot), n = bot?.on && bot.pub?.find((x) => x.id === c.paso); if (!n) { this.paraBot(linea, tel); return false; }
    const v = js(c.v, {}), pone = () => this.q("UPDATE corre SET v=? WHERE linea=? AND tel=?", JSON.stringify(v), linea, tel), ir = async (d) => { this.sinCitas(linea, tel, ["tmr"]); if (!d) { this.finBot(linea, tel, true); return true; } await this.anda(linea, tel, bot, d); return true; };
    if (n.t === "ia") { this.sinCitas(linea, tel, ["ia"]); await this.cita(Date.now() + 3000, "ia", linea, tel, { p: n.id }); return true; }
    if (n.t === "dato") {
      v.r = corta(texto, 300);
      const B = { Correo: /[^\s@]+@[^\s@]+\.[a-z]{2,}/i, Número: /^\s*-?\d+([.,]\d+)?\s*$/, Teléfono: /^[\s+()-]*(\d[\s()-]*){8,15}$/, Fecha: /^\s*\d{1,2}[/-]\d{1,2}([/-]\d{2,4})?\s*$/, "Foto o archivo": /^\[(Foto|Video|Audio|Archivo)\]/ }[n.va];
      if (B && !B.test(v.r)) { v.mal = (v.mal || 0) + 1; if (v.mal > Math.max(1, Math.min(+n.vi || 2, 5))) { delete v.mal; pone(); if (n.o?.[1]?.[1]) return ir(n.o[1][1]); this.finBot(linea, tel, false); return false; } pone(); await this.escribe(linea, tel, n.ve || "No pude leer esa respuesta. ¿La escribís de nuevo?", "bot"); return true; }
      delete v.mal;
      if (n.gu === "correo") { const m = v.r.match(/[^\s@]+@[^\s@]+\.[a-z]{2,}/i)?.[0]; if (!m && !v.re) { v.re = 1; pone(); await this.escribe(linea, tel, "Ese correo no parece completo. ¿Me lo pasás de nuevo?", "bot"); return true; } if (m) await this.cambia(linea, tel, { mail: m }, "", false); }
      else if (n.gu === "ciudad") await this.cambia(linea, tel, { city: v.r.slice(0, 80) }, "", false);
      else if (n.gu) await this.cambia(linea, tel, { at: { ...(this.ficha(linea, tel).at || {}), [n.gu]: v.r.slice(0, 200) } }, "", false);
      delete v.re; pone(); this.contesto(c.uso, n.id, "Respondió"); return ir(n.o?.[0]?.[1]);
    }
    if (n.t === "turno") {
      let r; try { r = await eligeTurno(this.env, this.opm, this, linea, tel, v, texto); } catch (e) { this.nota(linea, tel, "No se pudo agendar: " + corta(e.extra?.detalle || e.message, 120)); this.aviso(linea, `${this.nombre(linea, tel) || "+" + tel} no pudo agendar su turno`, tel); this.finBot(linea, tel, false); return true; }
      v.r = corta(texto, 300); pone(); if (r === "de nuevo") return ir(n.id); if (r === "si") { this.contesto(c.uso, n.id, "Agendó"); return ir(n.o?.[0]?.[1]); }
      this.contesto(c.uso, n.id, r === "otro" ? "Otro horario" : "Otra respuesta"); if (n.o?.[1]?.[1]) return ir(n.o[1][1]); this.finBot(linea, tel, false); return false;
    }
    if (n.t === "preg" || n.t === "list") {
      const t = llano(texto).trim(), op = (n.o || []).filter((o) => !o[2]), cor = (x) => llano(x).trim().slice(0, n.t === "list" ? 24 : 20).trim();
      const o = op.find((x) => cor(x[0]) === t) || op[/^\d+$/.test(t) ? +t - 1 : -1] || op.find((x) => cor(x[0]).length > 3 && t.includes(cor(x[0])));
      v.r = corta(texto, 300); pone(); this.contesto(c.uso, n.id, o ? o[0] : "Otra respuesta"); if (o) return ir(o[1]);
      const d = (n.o || []).find((x) => x[2]); if (d?.[1]) return ir(d[1]);
      this.finBot(linea, tel, false); return false;
    }
    return false;
  },
  // ¿Algún bot arranca con este mensaje?
  // La última plantilla que recibió, si este mensaje es lo primero que contesta.
  plRespondida(linea, tel, id) { const p = this.q("SELECT tpl, ts FROM envpl WHERE linea=? AND tel=? AND ts>? ORDER BY ts DESC LIMIT 1", linea, tel, Date.now() - 7 * DIA)[0]; return p && !this.q("SELECT 1 FROM msj WHERE linea=? AND tel=? AND yo=0 AND ts>? AND id!=? LIMIT 1", linea, tel, p.ts, id || "").length ? p.tpl : ""; },
  botDePlantilla(linea, tpl, texto) { if (!tpl) return null; const L = this.cosas(linea, "bot").filter((b) => b.on && b.pub?.length && /responden una plantilla/.test(b.pub[0].tx) && b.pub[0].pal === tpl), t = llano(texto).trim(); return L.find((b) => b.pub[0].bo && llano(b.pub[0].bo).trim() === t) || L.find((b) => !b.pub[0].bo) || null; },
  /* Recorridos: de la plantilla a la respuesta y de ahí a cada paso del bot. Una persona cuenta una vez por envío. */
  viajes(linea, { tpl, camp, bot, dias }) {
    const d = Date.now() - dias * DIA, fin = (u) => u && { id: u.id, bot: u.cual, fin: u.fin === 1, viva: !!this.q("SELECT 1 FROM corre WHERE uso=?", u.id).length, p: this.q("SELECT nodo, r FROM pisada WHERE uso=? ORDER BY rowid", u.id) };
    if (bot) return this.q("SELECT * FROM uso WHERE linea=? AND k='bot' AND cual=? AND ts>=? ORDER BY ts DESC LIMIT 4000", linea, bot, d).map((u) => ({ tel: u.tel, s: fin(u) }));
    const E = camp ? this.q("SELECT p.*, m.estado, m.error FROM envpl p LEFT JOIN msj m ON m.id=p.msj WHERE p.linea=? AND p.via='dif' AND p.ref=? ORDER BY p.ts DESC LIMIT 4000", linea, String(camp)) : this.q("SELECT p.*, m.estado, m.error FROM envpl p LEFT JOIN msj m ON m.id=p.msj WHERE p.linea=? AND p.ts>=?" + (tpl ? " AND p.tpl=?" : "") + " ORDER BY p.ts DESC LIMIT 4000", ...[linea, d, ...(tpl ? [tpl] : [])]);
    return E.map((e) => {
      const sig = this.q("SELECT MIN(ts) AS t FROM envpl WHERE linea=? AND tel=? AND ts>?", linea, e.tel, e.ts)[0]?.t || 9e15, lim = Math.min(sig, e.ts + 7 * DIA);
      const r = this.q("SELECT texto FROM msj WHERE linea=? AND tel=? AND yo=0 AND ts>=? AND ts<? AND texto NOT LIKE 'Reaccionó con %' AND texto NOT LIKE 'Sacó su reacción%' ORDER BY ts, rowid LIMIT 1", linea, e.tel, Math.floor(e.ts / 1000) * 1000, lim)[0];
      const u = r && (this.q("SELECT * FROM uso WHERE linea=? AND k='bot' AND tel=? AND ts>=? AND ts<? ORDER BY ts LIMIT 1", linea, e.tel, e.ts, lim)[0] || (e.via === "bot" && this.q("SELECT * FROM uso WHERE linea=? AND k='bot' AND tel=? AND ts<=? ORDER BY ts DESC LIMIT 1", linea, e.tel, e.ts)[0]));
      return { tel: e.tel, tpl: e.tpl, mal: e.estado === "failed", ent: !!r || /delivered|read/.test(e.estado || ""), lei: !!r || e.estado === "read", r: r ? r.texto : null, s: u ? fin(u) : null };
    });
  },
  recorridos(linea, dias) {
    const T = {}, B = {}; for (const v of this.viajes(linea, { dias })) { const o = (T[v.tpl] ??= { n: 0, mal: 0, ent: 0, lei: 0, r: 0, s: 0, fin: 0 }); o.n++; for (const k of ["mal", "ent", "lei"]) if (v[k]) o[k]++; if (v.r != null) o.r++; if (v.s) { o.s++; if (v.s.fin) o.fin++; } }
    for (const u of this.q("SELECT cual, COUNT(*) AS n, SUM(fin=1) AS fin FROM uso WHERE linea=? AND k='bot' AND ts>=? GROUP BY cual", linea, Date.now() - dias * DIA)) B[u.cual] = { n: u.n, fin: u.fin || 0 };
    return { tpl: T, bot: B };
  },
  botPara(linea, tel, texto, primera) {
    const t = " " + llano(texto).replace(/[^\p{L}\p{N}]+/gu, " ") + " ", L = this.cosas(linea, "bot").filter((b) => b.on && b.pub?.length), ini = (b) => b.pub[0];
    return L.find((b) => /contiene una palabra/.test(ini(b).tx) && llano(ini(b).pal).split(",").map((x) => x.trim()).filter(Boolean).some((p) => t.includes(" " + p + " ")))
      || (primera && L.find((b) => /primera vez/.test(ini(b).tx))) || (!this.atiende(this.cfg(linea).hrs, this.zona(linea)) && L.find((b) => /fuera del horario/.test(ini(b).tx) && this.cada("bf:" + b.id + tel, 12 * HORA)));
  },
  /* Las etapas cambian de nombre, de orden o se borran: los contactos y todo lo que las nombra las siguen.
     l = [{ de: posición anterior o -1, n, c }], a = posición nueva para quienes estaban en una borrada. */
  etapas(linea, l, a, tipo) {
    const k = "bandeja:" + linea, cfg = js(this.q("SELECT v FROM dato WHERE k=?", k)[0]?.v, {}), vieja = cfg.stg || [], mapa = vieja.map((_, i) => { const j = l.findIndex((x) => x.de === i); return j < 0 ? a : j; }), N = new Map(vieja.map((n, i) => [n, l[mapa[i]].n]));
    const nom = (v) => {
      if (Array.isArray(v)) { if (typeof v[0] === "string" && /^(Etapa|Mover etapa)$/.test(v[0]) && N.has(v.at(-1))) return [...v.slice(0, -1), N.get(v.at(-1))]; return v.map(nom); }
      if (v && typeof v === "object") { const o = Object.fromEntries(Object.entries(v).map(([q, x]) => [q, nom(x)])); if (o.t === "crm" && N.has(String(o.tx).replace(/^Mover a /, ""))) o.tx = "Mover a " + N.get(o.tx.replace(/^Mover a /, "")); if (o.tr === "etapa" && N.has(o.pal)) o.pal = N.get(o.pal); return o; }
      return v;
    };
    for (const x of this.q("SELECT g.tel, f.v FROM gente g LEFT JOIN ficha f ON f.linea=g.linea AND f.tel=g.tel WHERE g.linea=?", linea)) { const f = js(x.v, {}), e = f.et || 0, n = mapa[e] ?? 0; if (n !== e) this.q("INSERT INTO ficha VALUES (?,?,?) ON CONFLICT(linea, tel) DO UPDATE SET v=excluded.v", linea, x.tel, JSON.stringify({ ...f, et: n })); }
    for (const q of ["rules", "segs", "saved"]) if (cfg[q]) cfg[q] = nom(cfg[q]);
    for (const x of this.q("SELECT k, id, v FROM cosa WHERE linea=? AND k IN ('bot','sec')", linea)) { const v = JSON.stringify(nom(js(x.v, {}))); if (v !== x.v) this.q("UPDATE cosa SET v=?, ts=? WHERE linea=? AND k=? AND id=?", v, Date.now(), linea, x.k, x.id); }
    cfg.stg = l.map((x) => x.n); cfg.stgc = l.map((x) => x.c); cfg.stgt = tipo; const v = JSON.stringify(cfg);
    this.q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, v); this.q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", "rev:" + linea, crypto.randomUUID());
    return { ok: 1, mapa, ajustes: v };
  },
  // Un campo con opciones: si una cambia de nombre o se borra, los contactos, los filtros, las reglas y los bots la siguen.
  opciones(linea, id, at, l, a) {
    const n = at.n, x0 = this.cosas(linea, "atr").find((x) => x.id === id); if (!x0 || x0.n !== n) return { error: "no_existe" };
    const N = new Map((x0.op || []).map((o) => [o, l.find((x) => x.de === o)?.n ?? a])), pr = new RegExp("^\\s*" + n + "\\s*=\\s*(.*)$"), igual = (t) => { const m = pr.exec(String(t ?? "")); return m && N.has(m[1].trim()) ? `${n} = ${N.get(m[1].trim())}` : t; };
    const nom = (v) => {
      if (Array.isArray(v)) { if (v[0] === "at:" + n && v.length === 3 && N.has(v[2])) return [v[0], v[1], N.get(v[2])]; if (/^(Guardar atributo|Elegir en un campo)$/.test(v[0])) return [v[0], igual(v[1])]; return v.map(nom); }
      if (v && typeof v === "object") { const o = Object.fromEntries(Object.entries(v).map(([q, x]) => [q, nom(x)])); if (/^(attr|campo)$/.test(o.t)) o.tx = igual(o.tx); return o; }
      return v;
    };
    for (const x of this.q("SELECT tel, v FROM ficha WHERE linea=?", linea)) { const f = js(x.v, {}), o = f.at?.[n]; if (o && N.has(o) && N.get(o) !== o) { f.at[n] = N.get(o); this.q("UPDATE ficha SET v=? WHERE linea=? AND tel=?", JSON.stringify(f), linea, x.tel); } }
    const k = "bandeja:" + linea, cfg = js(this.q("SELECT v FROM dato WHERE k=?", k)[0]?.v, {}); for (const q of ["rules", "segs", "saved"]) if (cfg[q]) cfg[q] = nom(cfg[q]); this.q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, JSON.stringify(cfg));
    for (const x of this.q("SELECT k, id, v FROM cosa WHERE linea=? AND k='bot'", linea)) { const v = JSON.stringify(nom(js(x.v, {}))); if (v !== x.v) this.q("UPDATE cosa SET v=?, ts=? WHERE linea=? AND k=? AND id=?", v, Date.now(), linea, x.k, x.id); }
    this.q("UPDATE cosa SET v=?, ts=? WHERE linea=? AND k='atr' AND id=?", JSON.stringify({ ...at, op: l.map((x) => x.n), opc: l.map((x) => x.c) }), Date.now(), linea, id);
    this.q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", "rev:" + linea, crypto.randomUUID()); return { ok: 1, cambia: Object.fromEntries(N) };
  },
  // Una etiqueta cambia de nombre o se borra en todos lados a la vez.
  etiqueta(linea, de, a) {
    const k = "bandeja:" + linea, cfg = js(this.q("SELECT v FROM dato WHERE k=?", k)[0]?.v, {}), pon = (l) => [...new Set(l.map((t) => (t === de ? a : t)).filter(Boolean))];
    for (const x of this.q("SELECT tel, v FROM ficha WHERE linea=?", linea)) { const f = js(x.v, {}); if (f.tags?.includes(de)) this.q("UPDATE ficha SET v=? WHERE linea=? AND tel=?", JSON.stringify({ ...f, tags: pon(f.tags) }), linea, x.tel); }
    const nom = (v) => { if (Array.isArray(v)) return a && /^(Etiqueta|Poner etiqueta|Quitar etiqueta)$/.test(v[0]) && v.at(-1) === de ? [...v.slice(0, -1), a] : v.map(nom); if (v && typeof v === "object") { const o = Object.fromEntries(Object.entries(v).map(([q, x]) => [q, nom(x)])); if (a) { if (/^tagq?$/.test(o.t) && o.tx === de) o.tx = a; if (o.pal === de && (/etiqueta/.test(o.tx || "") || o.tr === "etiqueta")) o.pal = a; if (o.tag === de) o.tag = a; } return o; } return v; };
    cfg.tags = pon(cfg.tags || []); if (!de && !cfg.tags.includes(a)) cfg.tags.push(a); for (const q of ["rules", "segs", "saved", "lks"]) if (cfg[q]) cfg[q] = nom(cfg[q]); const v = JSON.stringify(cfg); this.q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, v);
    if (a) for (const x of this.q("SELECT k, id, v FROM cosa WHERE linea=? AND k IN ('bot','sec')", linea)) { const n = JSON.stringify(nom(js(x.v, {}))); if (n !== x.v) this.q("UPDATE cosa SET v=?, ts=? WHERE linea=? AND k=? AND id=?", n, Date.now(), linea, x.k, x.id); }
    this.q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", "rev:" + linea, crypto.randomUUID()); return { ok: 1, ajustes: v };
  },
  registrosBot(linea, id, dias) { return { sesiones: this.q("SELECT u.id, u.tel, u.ts, u.fin, u.paso, u.n, g.nombre, EXISTS(SELECT 1 FROM corre c WHERE c.uso=u.id) AS viva FROM uso u LEFT JOIN gente g ON g.linea=u.linea AND g.tel=u.tel WHERE u.linea=? AND u.k='bot' AND u.cual=? AND u.ts>? ORDER BY u.ts DESC LIMIT 200", linea, id, Date.now() - dias * DIA) }; },
  // Una nota con @Nombre le avisa a esa persona y suma el chat a sus menciones.
  async menciona(linea, tel, texto, quien) {
    const L = this.gente(linea).map((p) => p.n).filter((n) => n && llano(texto).includes("@" + llano(n))); if (!L.length) return;
    const f = this.ficha(linea, tel); await this.cambia(linea, tel, { men: [...new Set([...(f.men || []), ...L])] }, quien, false);
    for (const n of L) this.aviso(linea, `${n}: te mencionaron en el chat de ${this.nombre(linea, tel) || "+" + tel}`, tel);
  },
  anotaPl(linea, tel, msj, tpl, via, ref = "") { this.q("INSERT OR IGNORE INTO envpl VALUES (?,?,?,?,?,?,?)", msj, linea, tel, tpl, via, String(ref), Date.now()); },
  async mandaPlantilla(linea, tel, nombre, quien, fijos = {}) {
    const p = (await this.plantillas()).find((x) => x.nombre === nombre && x.estado === "APPROVED" && x.simple); if (!p) throw new Error("la plantilla " + nombre + " no está aprobada");
    const v = {}; for (const k of p.datos) { v[k] = this.llena(linea, tel, fijos[k] || "{{" + k + "}}").slice(0, 300); if (!v[k]) throw new Error("le falta el dato " + k); }
    const m = armar(p, v), r = await this.manda(linea, tel, m.envio); this.guardaMio(linea, r.tel, r.id, m.texto, quien); this.anotaPl(linea, r.tel, r.id, nombre, quien);
  },

  /* ---- Agentes de IA ---- */
  historia(linea, tel, n = 24) {
    const H = [];
    for (const m of this.q("SELECT yo, texto FROM (SELECT yo, texto, ts, rowid AS r FROM msj WHERE linea=? AND tel=? ORDER BY ts DESC, rowid DESC LIMIT ?) ORDER BY ts, r", linea, tel, n)) {
      const role = m.yo ? "assistant" : "user", content = corta(m.texto, 2000); if (!content || (!H.length && m.yo)) continue;
      const u = H.at(-1); if (u?.role === role) u.content += "\n" + content; else H.push({ role, content });
    }
    return H;
  },
  charla(linea, tel, n = 40) { return this.q("SELECT yo, quien, texto FROM (SELECT yo, quien, texto, ts, rowid AS r FROM msj WHERE linea=? AND tel=? ORDER BY ts DESC, rowid DESC LIMIT ?) ORDER BY ts, r", linea, tel, n).map((m) => (m.yo ? /^(auto|bot|ia)$/.test(m.quien) ? "Automático: " : "Equipo: " : "Persona: ") + corta(m.texto, 1000)).join("\n"); },
  fuentes(linea, agente) { return this.q("SELECT nombre, texto FROM fuente WHERE linea=? AND agente=? ORDER BY ts", linea, agente).map((f) => `## ${f.nombre}\n${f.texto}`).join("\n\n").slice(0, 120000); },
  contexto(linea, ag) { const cfg = this.cfg(linea); return { ag, org: cfg.cu?.n || "Candlestick", fuentes: ag.id === "propio" ? [this.saber(linea), this.fuentes(linea, "propio")].filter(Boolean).join("\n\n") : this.fuentes(linea, ag.id), tags: cfg.tags || [], etapas: cfg.stg || ["Nuevo"] }; },
  agentePuerta(linea) { const p = this.propio(); if (p.paso === 3 && p.como !== "suplente") return this.agPropio(p); return this.cosas(linea, "agente").find((a) => a.on); },
  async pasaAPersona(linea, tel, motivo) {
    const cfg = this.cfg(linea), w = this.turno(linea, cfg, this.ficha(linea, tel).g) || cfg.equipo?.[0] || null;
    this.nota(linea, tel, "El agente de IA pasó el chat" + (w ? " a " + w : "") + ": " + corta(motivo, 160)); await this.cambia(linea, tel, { w, st: "Abierto" }, "", false);
    this.aviso(linea, `${this.nombre(linea, tel) || "+" + tel} necesita una persona: ${corta(motivo, 120)}`, tel); this.gancho(linea, "Pidió una persona", tel, { motivo: corta(motivo, 160) });
    // Un resumen para que quien lo toma no tenga que leer todo (se prende en Ajustes).
    if (cfg.ia?.tras) this.espera(this.analizar(linea, tel, "contacto").then((a) => a.resumen && this.nota(linea, tel, `Resumen para vos: ${a.resumen} Pide: ${a.pide}`)));
  },
  async correIA(linea, tel, v) {
    const c = this.q("SELECT * FROM corre WHERE linea=? AND tel=?", linea, tel)[0], bot = c && this.cosas(linea, "bot").find((b) => b.id === c.bot), n = bot?.pub?.find((x) => x.id === v.p && x.id === c.paso);
    if (v.p && !n) return;
    const f = this.ficha(linea, tel); if (f.w && f.w !== IA && !v.sup) return;  // ya lo tomó una persona
    const L = this.cosas(linea, "agente"), ag = v.sup ? this.agPropio() : n ? L.find((a) => a.n === n.ag) || this.agentePuerta(linea) || L[0] : this.agentePuerta(linea);
    if (!ag) { if (n) await this.pasaAPersona(linea, tel, "no hay ningún agente creado"); this.paraBot(linea, tel); return; }
    const H = this.historia(linea, tel); if (!H.length || H.at(-1).role !== "user") return;
    if (!this.abierta(linea, tel)) return;
    const ultimo = this.ultimo(linea, tel);
    if ((ag.der || []).includes("El contacto es VIP") && f.tags.includes("VIP")) { this.paraBot(linea, tel); return this.pasaAPersona(linea, tel, "es VIP"); }
    // Tope por persona: si alguien da muchas vueltas, lo sigue una persona.
    if (this.q("SELECT COUNT(*) AS n FROM msj WHERE linea=? AND tel=? AND quien='ia' AND ts>?", linea, tel, Date.now() - DIA)[0].n >= 30) { this.paraBot(linea, tel); return this.pasaAPersona(linea, tel, "ya fueron 30 respuestas en un día"); }
    let r; const X = this.contexto(linea, ag);
    try { r = await atiende(this.env, { ...X, historia: H, contacto: { ...f, nombre: this.nombre(linea, tel) }, canal: { ig: "Instagram", fb: "Messenger", wb: "el chat de la web", em: "correo electrónico" }[tel.slice(0, 2)] || "", tarea: n?.tx, manos: ag.id === "propio" ? this.manos(linea, tel, true) : null, salidas: n ? (n.o || []).map((o) => o[0]).filter(Boolean) : [] }); }
    catch (e) { console.error("agente", e.message); this.suma(linea, "f:ia"); this.paraBot(linea, tel); return this.pasaAPersona(linea, tel, { tope: "se llegó al tope de gasto del mes", tope_dia: "se llegó al tope de gasto del día", sin_saldo: "la cuenta de IA no tiene saldo" }[e.message] || "la IA no pudo responder"); }
    // Mientras pensaba pudo escribir de nuevo, o pudo tomarlo una persona.
    const g = this.ficha(linea, tel); if (g.w && g.w !== IA && !v.sup) return; if (v.sup && this.historia(linea, tel).at(-1)?.role !== "user") return;
    if (this.ultimo(linea, tel) !== ultimo) { this.sinCitas(linea, tel, ["ia"]); return this.cita(Date.now() + 1500, "ia", linea, tel, v); }
    if (!this.q("SELECT 1 FROM uso WHERE linea=? AND k='ia' AND tel=? AND cual=? AND fin=0 AND ts>?", linea, tel, ag.id, Date.now() - DIA).length) this.usa(linea, "ia", ag.id, tel);
    let conv = false; if (r.texto && ag.id === "propio" && this.conVoz(this.propio(), H, r.texto)) try { await this.afuera.voz(linea, tel, r.texto, this.propio().voz, "ia"); conv = true; } catch (e) { console.error("voz", e.message); }
    if (r.texto && !conv) { const z = await this.manda(linea, tel, { type: "text", text: { body: r.texto } }); this.guardaMio(linea, z.tel, z.id, r.texto, "ia"); }
    const cam = {}, nt = []; let deriva = "", sale = "";
    for (const [k, x, i] of r.hizo) {
      if (k === "derivar" && ag.id === "propio" && i?.falto) this.duda(linea, tel, i.falto);
      if (k === "derivar") deriva = x || "lo pidió la persona"; else if (k === "terminar") sale = x;
      else if (k === "etiquetar" && X.tags.includes(x) && !g.tags.includes(x)) { cam.tags = [...(cam.tags || g.tags), x]; nt.push("Etiqueta " + x); }
      else if (k === "mover_etapa" && X.etapas.includes(x) && X.etapas.indexOf(x) !== g.et) { cam.et = X.etapas.indexOf(x); nt.push("Etapa: " + x); }
      else if (k === "guardar_correo" && CORREO.test(x)) { cam.mail = x.slice(0, 120); nt.push("Guardó el correo"); }
      else if (k === "marcar_resuelto") { cam.st = "Resuelto"; nt.push("Estado: Resuelto"); }
    }
    for (const t of nt) this.nota(linea, tel, t + " (agente " + ag.n + ")");
    if (!deriva) { if (v.sup) { if (!cam.st && g.st === "Nuevo") cam.st = "Abierto"; } else if (!cam.st) { cam.w = IA; if (g.st === "Nuevo") cam.st = "Abierto"; } else cam.w = null; }
    if (Object.keys(cam).length) await this.cambia(linea, tel, cam, "", false);
    const fin = (b) => this.q("UPDATE uso SET fin=? WHERE id=(SELECT MAX(id) FROM uso WHERE linea=? AND k='ia' AND tel=?)", b, linea, tel);
    if (deriva) { fin(2); const o = n && (n.o || []).find((x) => /persona/i.test(x[0])); if (o?.[1]) { await this.cambia(linea, tel, { w: null }, "", false); return this.anda(linea, tel, bot, o[1]); } this.paraBot(linea, tel); return this.pasaAPersona(linea, tel, deriva); }
    if (cam.st === "Resuelto") fin(1);
    if (n && sale) { fin(1); const o = n.o.find((x) => x[0] === sale); await this.cambia(linea, tel, { w: null }, "", false); return o?.[1] ? this.anda(linea, tel, bot, o[1]) : this.finBot(linea, tel, true); }
  },
  ultimo(linea, tel) { return this.q("SELECT id FROM msj WHERE linea=? AND tel=? AND yo=0 ORDER BY ts DESC, rowid DESC LIMIT 1", linea, tel)[0]?.id; },
  async analizar(linea, tel, quien) { const h = this.charla(linea, tel); if (!h) return { error: "vacio" }; const a = await analiza(this.env, { historia: h, quien, temas: [...new Set(this.q("SELECT v FROM analisis WHERE linea=? ORDER BY ts DESC LIMIT 200", linea).map((x) => js(x.v, {}).tema).filter(Boolean))].slice(0, 25) }); this.q("INSERT INTO analisis VALUES (?,?,?,?) ON CONFLICT(linea, tel) DO UPDATE SET v=excluded.v, ts=excluded.ts", linea, tel, JSON.stringify(a), a.ts); return a; },

  /* ---- Secuencias: plantillas por goteo que se frenan cuando la persona responde ---- */
  async entraSec(linea, tel, s, desde = Date.now()) {
    if (/^\D/.test(tel)) return false;  // las secuencias usan plantillas: solo WhatsApp
    if (!s.on || !s.p?.length || this.ficha(linea, tel).opt === false || this.q("SELECT 1 FROM cita WHERE k='seq' AND linea=? AND tel=? AND v LIKE ?", linea, tel, `%"s":"${s.id}"%`).length || !this.cada(`sq:${s.id}:${tel}`, 30 * DIA)) return false;
    this.usa(linea, "sec", s.id, tel); this.nota(linea, tel, "Entró en la secuencia " + s.n); await this.cita(desde + this.demora(s.p[0]), "seq", linea, tel, { s: s.id, i: 0 }); return true;
  },
  demora(p) { return Math.max(0, Math.min(+p.c || 0, 90)) * (p.u === "días" ? DIA : p.u === "horas" ? HORA : MIN); },
  async pasoSec(linea, tel, v) {
    const s = this.cosas(linea, "sec").find((x) => x.id === v.s), p = s?.p?.[v.i], f = this.ficha(linea, tel); if (!s?.on || !p || f.opt === false || f.st === "Bloqueado") return;
    // Puede esperar al horario de atención para no escribir de madrugada.
    if (s.hor) { const cfg = this.cfg(linea); if (!this.atiende(cfg.hrs, cfg.cu?.z) && (v.e || 0) < 336) return this.cita(Date.now() + 30 * MIN, "seq", linea, tel, { ...v, e: (v.e || 0) + 1 }); }
    try { await this.mandaPlantilla(linea, tel, p.t, "sec", p.v || {}); this.suma(linea, `s:${s.id}:${v.i}`); } catch (e) { this.nota(linea, tel, `La secuencia ${s.n} no pudo escribirle: ${corta(e.extra?.detalle || e.message, 160)}`); this.suma(linea, "f:sec"); return; }
    if (s.p[v.i + 1]) await this.cita(Date.now() + this.demora(s.p[v.i + 1]), "seq", linea, tel, { s: s.id, i: v.i + 1 });
    this.q("INSERT INTO ya VALUES (?,?) ON CONFLICT(k) DO UPDATE SET ts=excluded.ts", `su:${linea}:${tel}`, Date.now()); this.q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", `su:${linea}:${tel}`, `${s.id}:${v.i}`);
  },
  respondeSec(linea, tel) {
    const u = this.q("SELECT ts FROM ya WHERE k=?", `su:${linea}:${tel}`)[0]; if (u && Date.now() - u.ts < 7 * DIA) { const z = this.q("SELECT v FROM dato WHERE k=?", `su:${linea}:${tel}`)[0]?.v; if (z) this.suma(linea, "sr:" + z); }
    if (u) { this.q("DELETE FROM ya WHERE k=?", `su:${linea}:${tel}`); this.q("DELETE FROM dato WHERE k=?", `su:${linea}:${tel}`); }
    const S = this.cosas(linea, "sec"); let n = 0;
    for (const c of this.q("SELECT id, v FROM cita WHERE k='seq' AND linea=? AND tel=?", linea, tel)) if (!S.find((s) => s.id === js(c.v, {}).s)?.sig) { this.q("DELETE FROM cita WHERE id=?", c.id); n++; }
    if (n) this.nota(linea, tel, "Respondió: la secuencia se frenó");
  },

  /* ---- Formularios de WhatsApp ---- */
  async mandaForm(linea, tel, f, quien) {
    if (!f.meta) throw new Error("el formulario no está publicado");
    const cuerpo = this.llena(linea, tel, f.tx) || "Completá estos datos", z = await this.manda(linea, tel, { type: "interactive", interactive: { type: "flow", body: { text: cuerpo.slice(0, 1000) }, action: { name: "flow", parameters: { flow_message_version: "3", flow_token: f.id, flow_id: f.meta, flow_cta: corta(f.cta, 20) || "Completar", flow_action: "navigate", flow_action_payload: { screen: "DATOS" } } } } });
    this.guardaMio(linea, z.tel, z.id, cuerpo + "\n[Formulario: " + f.n + "]", quien); this.suma(linea, "fe:" + f.id);
  },
  async llegaForm(linea, tel, id, r) {
    const f = this.cosas(linea, "form").find((x) => x.id === r.flow_token); if (!f) return;
    const v = {}; for (const [i, c] of (f.c || []).entries()) v[c.n] = corta(r["c" + i], 500);
    this.q("INSERT OR IGNORE INTO respuesta VALUES (?,?,?,?,?,?)", id, linea, f.id, tel, JSON.stringify(v), Date.now());
    const cam = {}; for (const c of f.c || []) if (v[c.n]) { if (c.t === "Correo") cam.mail = v[c.n].slice(0, 120); else if (/^ciudad$/i.test(c.n)) cam.city = v[c.n].slice(0, 80); }
    if (Object.keys(cam).length) await this.cambia(linea, tel, cam, "", false);
    this.nota(linea, tel, `Completó ${f.n}: ` + Object.entries(v).map(([k, x]) => k + ": " + x).join(" · ")); this.aviso(linea, `${this.nombre(linea, tel) || "+" + tel} completó ${f.n}`, tel); this.gancho(linea, "Formulario completado", tel, { formulario: f.n, respuestas: v });
  },

  /* ---- Ganchos: avisan a otros sistemas ---- */
  para(linea, tel) { const f = this.ficha(linea, tel), cfg = this.cfg(linea); return { telefono: "+" + tel, nombre: this.nombre(linea, tel), correo: f.mail || "", ciudad: f.city || "", estado: f.st, etapa: (cfg.stg || [])[f.et] || "", etiquetas: f.tags, responsable: f.w || "", equipo: f.g, valor: +f.val || 0, origen: f.src, atributos: f.at || {} }; },
  gancho(linea, ev, tel, mas = {}) {
    tocaCnx(this, linea, ev, tel);
    const L = this.q("SELECT * FROM gancho WHERE linea=? AND prendido=1", linea).filter((g) => js(g.ev, []).includes(ev)); if (!L.length) return;
    const cuerpo = JSON.stringify({ evento: ev, fecha: new Date().toISOString(), ...(tel ? { contacto: this.para(linea, tel) } : {}), ...mas });
    this.espera(Promise.all(L.map((g) => this.entrega(linea, g, ev, cuerpo))));
  },
  // Cada entrega queda anotada con lo que se mandó, para revisarla o mandarla de nuevo.
  async entrega(linea, g, ev, cuerpo) {
    let ok = false, que = "", st = "";
    try { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(g.secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), s = [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(cuerpo)))].map((x) => x.toString(16).padStart(2, "0")).join(""); const r = await fetch(urlBuena(g.url), { method: "POST", redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "Content-Type": "application/json", "X-Candlestick-Firma": "sha256=" + s }, body: cuerpo }); ok = bienWeb(g.url, r); st = String(r.status); que = ok ? "Funcionó" : "Respondió " + r.status; } catch { que = "No respondió"; }
    this.q("UPDATE gancho SET fallas=?, ultimo=? WHERE id=?", ok ? 0 : g.fallas + 1, que + " · " + new Date().toISOString(), g.id);
    this.q("INSERT INTO entrega (linea, gid, url, ev, ok, st, cuerpo, ts) VALUES (?,?,?,?,?,?,?,?)", linea, g.id, g.url, ev, ok ? 1 : 0, st || que, cuerpo.slice(0, 8000), Date.now()); this.q("DELETE FROM entrega WHERE linea=? AND id<=(SELECT MAX(id) FROM entrega)-500", linea);
    if (!ok && g.fallas + 1 >= 20) { this.q("UPDATE gancho SET prendido=0 WHERE id=?", g.id); this.aviso(linea, "Se apagó un webhook porque falló 20 veces seguidas: " + g.url.slice(0, 80)); }
    return { ok: ok ? 1 : 0, que };
  },

  /* ---- Lo que pasa a su hora ---- */
  async citas() {
    const L = this.q("SELECT * FROM cita WHERE ts<=? ORDER BY ts LIMIT 12", Date.now()); for (const c of L) this.q("DELETE FROM cita WHERE id=?", c.id);
    await Promise.all(L.map(async (c) => { const v = js(c.v, {}); try {
      if (c.k === "ia") await this.correIA(c.linea, c.tel, v);
      else if (c.k === "apr") await this.tandaAp(c.linea);
      else if (c.k === "sug") await this.propone(c.linea, c.tel);
      else if (c.k === "exa") await this.examen(c.linea);
      else if (c.k === "cnx") await this.afuera.cnx(c.linea, c.tel, v);
      else if (c.k === "mail") await this.afuera.mail(c.linea);
      else if (c.k === "seq") await this.pasoSec(c.linea, c.tel, v);
      else if (c.k === "tic") await this.tic(c.linea);
      else if (c.k === "sinr") { const u = this.q("SELECT yo, ts FROM msj WHERE linea=? AND tel=? ORDER BY ts DESC, rowid DESC LIMIT 1", c.linea, c.tel)[0], g = this.cfg(c.linea), r = (g.rules || []).find((x) => x.id === v.r && x.on); if (r && u && !u.yo && u.ts === v.desde && this.cumple(this.ficha(c.linea, c.tel), r.f, g, { linea: c.linea, tel: c.tel })) await this.aplica(c.linea, c.tel, r); }
      else if (c.k === "vent") { if (this.abierta(c.linea, c.tel) && !/Resuelto|Bloqueado/.test(this.ficha(c.linea, c.tel).st)) await this.reglas(c.linea, c.tel, "Faltan 2 horas para que cierre la ventana", ""); }
      else if (c.k === "bot") { const b = this.cosas(c.linea, "bot").find((x) => x.id === v.b); if (b) await this.iniciaBot(c.linea, c.tel, b); }
      else {
        const r = this.q("SELECT * FROM corre WHERE linea=? AND tel=?", c.linea, c.tel)[0], bot = r && this.cosas(c.linea, "bot").find((b) => b.id === r.bot), n = bot?.pub?.find((x) => x.id === v.p); if (!r || r.paso !== v.p || !n) return;
        if (c.k === "esp") { const d = n.o?.[0]?.[1]; return d ? await this.anda(c.linea, c.tel, bot, d) : this.finBot(c.linea, c.tel, true); }
        const sin = n.t === "dato" && n.o?.[1]?.[1], tm = this.cfg(c.linea).tm || { on: true, t: "" };
        if (sin) return await this.anda(c.linea, c.tel, bot, sin);
        if (v.z === 1 && tm.on && tm.t && this.abierta(c.linea, c.tel)) { await this.escribe(c.linea, c.tel, tm.t, "bot"); return await this.cita(Date.now() + 6 * HORA, "tmr", c.linea, c.tel, { p: v.p, z: 2 }); }
        this.finBot(c.linea, c.tel, false);
      }
    } catch (e) { console.error("cita", c.k, e.message); } }));
  },
  async tic(linea) {
    const cfg = this.cfg(linea), d = AR(Date.now(), cfg.cu?.z), h = d.getUTCHours(), dia = (d.getUTCDay() + 6) % 7, agi = cfg.agi || [1, 1, 1, 0], D = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
    await this.proximoTic(linea);
    try {
      const L = await this.plantillas(), a = js(this.q("SELECT v FROM dato WHERE k=?", "pla:" + linea)[0]?.v, null), n = Object.fromEntries(L.map((p) => [p.nombre + "|" + p.idioma, p.estado]));
      if (a) for (const [k, e] of Object.entries(n)) if (a[k] && a[k] !== e && ["APPROVED", "REJECTED", "PAUSED", "DISABLED"].includes(e)) this.aviso(linea, `Meta ${{ APPROVED: "aprobó", REJECTED: "rechazó", PAUSED: "pausó", DISABLED: "desactivó" }[e]} la plantilla ${k.split("|")[0]}`);
      this.q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", "pla:" + linea, JSON.stringify(n));
    } catch (e) { console.error("tic", e.message); }
    if (agi[2] && h % 4 === 0 && h >= 8 && h <= 20) {
      const n = this.q("SELECT g.tel FROM gente g JOIN msj m ON m.id=(SELECT id FROM msj z WHERE z.linea=g.linea AND z.tel=g.tel ORDER BY z.ts DESC, z.rowid DESC LIMIT 1) WHERE g.linea=? AND m.yo=0 AND m.ts<? AND m.ts>?", linea, Date.now() - DIA, Date.now() - 14 * DIA).filter((x) => !/Resuelto|Bloqueado/.test(this.ficha(linea, x.tel).st));
      if (n.length && this.cada("olv:" + linea + n.map((x) => x.tel).sort().join(), 3 * DIA)) this.aviso(linea, `${n.length === 1 ? "Hay 1 chat" : `Hay ${n.length} chats`} sin respuesta hace más de un día`, n.length === 1 ? n[0].tel : "");
    }
    if (agi[0] && h === 8) { const a = js(this.q("SELECT v FROM dato WHERE k=?", "fal:" + linea)[0]?.v, {}), n = Object.fromEntries(this.q("SELECT k, n FROM veces WHERE linea=? AND k LIKE 'f:%'", linea).map((x) => [x.k, x.n])), t = Object.entries({ "f:bot": "bots", "f:ia": "agentes de IA", "f:sec": "secuencias", "f:regla": "reglas" }).map(([k, q]) => [(n[k] || 0) - (a[k] || 0), q]).filter((x) => x[0] > 0); if (t.length) this.aviso(linea, "Fallas de ayer: " + t.map((x) => `${x[0]} en ${x[1]}`).join(", ")); this.q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", "fal:" + linea, JSON.stringify(n)); }
    if (agi[3] && dia === 0 && h === 9) { const r = this.reporte(linea, 7), s = (x) => x.reduce((p, q) => p + q, 0); this.aviso(linea, `Resumen de la semana: ${s(r.rec)} charlas recibidas, ${s(r.env)} mensajes enviados y ${s(r.res)} chats resueltos`); }
    for (const r of cfg.rules || []) if (r.on && (/Todos los días/.test(r.tr) || (/Una vez por semana/.test(r.tr) && D[dia] === (r.dia || "Lunes"))) && +String(r.hora || "09").slice(0, 2) === h) for (const { tel } of this.q("SELECT tel FROM gente WHERE linea=? LIMIT 500", linea)) if (this.cumple(this.ficha(linea, tel), r.f, cfg, { linea, tel })) await this.aplica(linea, tel, r);
  },
  async proximoTic(linea) { const t = Math.floor(Date.now() / HORA) * HORA + HORA + 5000; if (!this.q("SELECT 1 FROM cita WHERE k='tic' AND linea=?", linea).length) await this.cita(t, "tic", linea, "", {}); },

  /* ---- Números de lo automático ---- */
  usos(linea, dias) {
    const d = Date.now() - dias * DIA, L = this.q("SELECT k, cual, COUNT(*) AS n, SUM(fin=1) AS bien, SUM(fin=2) AS der FROM uso WHERE linea=? AND ts>=? GROUP BY k, cual", linea, d);
    return { usos: L, analisis: this.q("SELECT a.tel, a.v FROM analisis a WHERE a.linea=? AND a.ts>=? ORDER BY a.ts DESC LIMIT 200", linea, d).map((x) => ({ tel: x.tel, ...js(x.v, {}) })), anuncios: this.q("SELECT aviso, MAX(titulo) AS titulo, MAX(url) AS url, COUNT(*) AS n, GROUP_CONCAT(tel) AS tels FROM anuncio WHERE linea=? GROUP BY aviso ORDER BY n DESC LIMIT 50", linea) };
  },
};

// Una planilla de Google contesta con una redirección cuando ya guardó la fila.
export const bienWeb = (u, r) => r.ok || (r.status === 302 && /^https:\/\/script\.google\.com\//.test(u));
export function urlBuena(u) {
  const x = new URL(String(u).trim());
  if (x.protocol !== "https:" || !/\.[a-z]{2,}$/i.test(x.hostname) || /(^|\.)(localhost|local|internal)$/i.test(x.hostname) || x.username) throw Object.assign(new Error("url"), { wa: 400 });
  return x.href;
}
