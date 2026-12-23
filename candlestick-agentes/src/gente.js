// Personas del equipo: quién entra, qué puede hacer cada una y qué chats ve. Los directores entran con su cuenta y pueden todo.
import { js } from "./comun.js";
export const DIRECTORES = ["Guido", "Adri"];
// Cada rol abre partes de la plataforma. Una persona puede tener varios.
export const ROLES = {
  Administrador: ["bandeja", "contactos", "difusiones", "plantillas", "automatizaciones", "comercio", "anuncios", "reportes", "canales", "integraciones", "ajustes", "personas", "consumo", "campos"],
  Atención: ["bandeja"],
  Contactos: ["bandeja", "contactos"],
  Difusiones: ["contactos", "difusiones"],
  Plantillas: ["plantillas"],
  Automatizaciones: ["automatizaciones"],
  Comercio: ["bandeja", "comercio"],
  Reportes: ["reportes"],
  // Crear y editar las solapas, etiquetas y datos del contacto. Quien no lo tiene, elige entre lo que ya existe.
  "Datos del contacto": ["bandeja", "campos"],
  Desarrollo: ["integraciones"],
  Facturación: ["consumo"],
};
export const areasDe = (roles) => [...new Set((roles || []).flatMap((r) => ROLES[r] || []))];
// Qué parte de la plataforma pide cada ruta. "" = cualquiera que haya entrado; "director" = solo Guido y Adri.
const COSA = { bot: "automatizaciones", agente: "automatizaciones", sec: ["automatizaciones", "difusiones"], form: "automatizaciones", prod: "comercio", ped: "comercio", atr: "campos", rep: "reportes" };
const PIDE = {
  yo: "", mio: "", bandeja: "", visto: "", descargo: "", plantillas: "", cosas: "", estado: "", tickets: "", ticket: "",
  chats: "bandeja", chat: "bandeja", archivo: "bandeja", leido: "bandeja", noleido: "bandeja", escribiendo: "bandeja", reaccionar: "bandeja", enviar: "bandeja", nota: "bandeja", ficha: "bandeja", sugerir: "bandeja", traducir: "bandeja", analizar: "bandeja", analisis: "bandeja", "bot-iniciar": "bandeja", "material-enviar": "bandeja", material: "automatizaciones", "bot-registros": "automatizaciones", etapas: "campos", etiqueta: "campos", recorridos: ["reportes", "difusiones", "automatizaciones"], recorrido: ["reportes", "difusiones", "automatizaciones"], "ia-segmento": "contactos", "ia-plantilla": "plantillas", "form-enviar": "bandeja",
  contacto: "bandeja", borrar: "contactos", importar: "ajustes", exportar: "ajustes",
  difusiones: "difusiones", difundir: "difusiones", difusion: "difusiones", grupo: "difusiones", plantilla: "plantillas", "plantilla-borrar": "plantillas", "plantilla-archivo": "plantillas",
  fuentes: "automatizaciones", fuente: "automatizaciones", "agente-probar": "automatizaciones", formulario: "automatizaciones", respuestas: "automatizaciones", "sec-sumar": ["automatizaciones", "difusiones"], "sec-frenar": ["automatizaciones", "difusiones"], "sec-estado": ["automatizaciones", "difusiones"], opciones: "campos",
  preguntar: "ajustes", reporte: "reportes", usos: "reportes", ganchos: "integraciones", gancho: "integraciones", entregas: "integraciones", reenviar: "integraciones", "reporte-auto": "reportes", ventas: "reportes", "persona-paso": "personas", claves: "integraciones", clave: "integraciones",
  ajustes: "ajustes", perfil: "ajustes", personas: "personas", persona: "personas", registro: "personas", conectar: "director", plataforma: "director", redes: "canales", conexion: "canales", "llamadas-ajuste": ["canales", "bandeja"], llamada: "bandeja", llamadas: ["bandeja", "reportes"], "llamada-permiso": "bandeja", incrustar: "integraciones", propio: ["automatizaciones"], voces: ["automatizaciones"], "voz-prueba": "automatizaciones", voz: "bandeja", correo: "canales", push: "", conectores: ["integraciones", "comercio", "bandeja", "automatizaciones"], conector: "integraciones", shopify: "comercio", "shopify-pedidos": "bandeja", turnos: "bandeja", turno: "bandeja", cobro: "bandeja", cobros: "comercio", espacios: "director", espacio: "director",
};
export function puede(P, ruta, cuerpo) {
  if (P.dir) return true;
  const r = ruta.replace("/wa/", ""), a = r === "cosa" ? COSA[cuerpo?.k] : PIDE[r];
  if (a === undefined || a === "director") return false;
  // Los reportes y el consumo salen del mismo lugar.
  return a === "" || [].concat(a).some((x) => P.areas.includes(x)) || (r === "reporte" && P.areas.includes("consumo"));
}
// ¿Esta persona ve este chat? "solo" = únicamente los suyos y los de sus equipos que todavía no tienen responsable.
export const ve = (P, f) => P.dir || !P.solo || f.w === P.n || (!f.w && (!P.equipos.length || P.equipos.includes(f.g)));

export function tablasGente(sql) {
  for (const t of [
    "CREATE TABLE IF NOT EXISTS persona (id TEXT PRIMARY KEY, linea TEXT, mid TEXT, inv TEXT, v TEXT, visto INTEGER DEFAULT 0, ts INTEGER)",
    "CREATE INDEX IF NOT EXISTS i_mid ON persona (mid)",
    "CREATE TABLE IF NOT EXISTS registro (id INTEGER PRIMARY KEY, linea TEXT, quien TEXT, que TEXT, ts INTEGER)",
    "CREATE TABLE IF NOT EXISTS entrega (id INTEGER PRIMARY KEY, linea TEXT, gid TEXT, url TEXT, ev TEXT, ok INTEGER, st TEXT, cuerpo TEXT, ts INTEGER)",
    "CREATE TABLE IF NOT EXISTS pordia (linea TEXT, d INTEGER, k TEXT, n INTEGER, PRIMARY KEY (linea, d, k))",
    "CREATE TABLE IF NOT EXISTS ticket (id INTEGER PRIMARY KEY, linea TEXT, quien TEXT, asunto TEXT, st TEXT, v TEXT, ts INTEGER)",
  ]) sql.exec(t);
  // Columnas que se sumaron después: si ya están, no pasa nada.
  for (const c of ["med TEXT", "ref TEXT"]) try { sql.exec("ALTER TABLE msj ADD COLUMN " + c); } catch { /* ya existe */ }
}

export const conGente = {
  personas(linea) { return this.q("SELECT id, mid, inv, v, visto FROM persona WHERE linea=? ORDER BY ts", linea).map((p) => ({ roles: [], equipos: [], solo: false, activa: true, ...js(p.v, {}), id: p.id, entro: !!p.mid, invitada: !!p.inv, visto: p.visto })); },
  dirs() { return this.env.ESP ? [] : DIRECTORES; },
  dato(k) { return this.q("SELECT v FROM dato WHERE k=?", k)[0]?.v || ""; },
  ponDato(k, v) { this.q("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, v); },
  // Quienes atienden chats: los directores y las personas activas con un rol que abre la bandeja.
  atienden(linea) { return this.personas(linea).filter((p) => p.activa && p.entro && areasDe(p.roles).includes("bandeja")); },
  equipo(linea) { return [...this.dirs(), ...this.atienden(linea).map((p) => p.n)]; },
  // A quién le puede tocar un chat ahora: nadie que esté en pausa, y primero la gente de ese equipo.
  libres(linea, g) {
    const L = [...this.dirs().map((n) => ({ n, equipos: [] })), ...this.atienden(linea)].filter((p) => this.dato("pausa:" + p.n) !== "1");
    const suyos = g ? L.filter((p) => p.equipos.includes(g)) : [];
    return (suyos.length ? suyos : L.filter((p) => !p.equipos.length)).map((p) => p.n);
  },
  gente(linea) {
    const on = (id) => Date.now() - (+this.dato("vivo:" + id) || 0) < 9e4;
    return [...this.dirs().map((n) => ({ id: n.toLowerCase(), n, dir: true, roles: ["Director"], equipos: [], activa: true, entro: true, pausa: this.dato("pausa:" + n) === "1", linea: on(n.toLowerCase()) })),
      ...this.personas(linea).map((p) => ({ id: p.id, n: p.n, roles: p.roles, equipos: p.equipos, activa: p.activa, entro: p.entro, pausa: this.dato("pausa:" + p.n) === "1", linea: on(p.id) }))];
  },
  anota(linea, quien, que) {
    const u = this.q("SELECT quien, que, ts FROM registro WHERE linea=? ORDER BY id DESC LIMIT 1", linea)[0];
    if (u && u.quien === quien && u.que === que && Date.now() - u.ts < 6e5) return;
    this.q("INSERT INTO registro (linea, quien, que, ts) VALUES (?,?,?,?)", linea, quien, que, Date.now());
    this.q("DELETE FROM registro WHERE linea=? AND id<=(SELECT MAX(id) FROM registro)-3000", linea);
  },
  opGente(b) {
    const { linea } = b, id16 = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    if (b.op === "persona-de") {
      const p = this.q("SELECT id, v FROM persona WHERE mid=?", b.mid)[0]; if (!p) return {};
      const v = js(p.v, {}); if (v.activa === false) return { baja: 1 };
      return { P: { id: p.id, n: v.n, mail: v.mail, areas: areasDe(v.roles), equipos: v.equipos || [], solo: !!v.solo } };
    }
    if (b.op === "entra") {
      // El link sirve una sola vez y solo para el correo que se invitó.
      const p = this.q("SELECT id, linea, v FROM persona WHERE inv=?", b.h)[0]; if (!p) return { error: "invitacion" };
      const v = js(p.v, {}); if (String(v.mail).toLowerCase() !== String(b.mail).toLowerCase()) return { error: "otro_correo" };
      if (this.q("SELECT 1 FROM persona WHERE mid=?", b.mid).length) return { error: "ya_entro" };
      this.q("UPDATE persona SET mid=?, inv='', visto=? WHERE id=?", b.mid, Date.now(), p.id); this.anota(p.linea, v.n, "Entró por primera vez"); this.aviso(p.linea, v.n + " ya entró a la plataforma"); return { ok: 1 };
    }
    if (b.op === "personas") return { gente: this.gente(linea), personas: this.personas(linea).map(({ inv, ...p }) => p) };
    if (b.op === "persona") {
      if (b.a === "crea" || b.a === "cambia") {
        const v = b.v, otras = this.personas(linea).filter((p) => p.id !== b.id);
        if ([...DIRECTORES, "Vos", "Bot", "Agente de IA", ...otras.map((p) => p.n)].some((n) => n.toLowerCase() === v.n.toLowerCase())) return { error: "nombre_repetido" };
        if (otras.some((p) => p.mail === v.mail)) return { error: "correo_repetido" };
        if (b.a === "crea") { if (otras.length >= 100) return { error: "muchos" }; this.q("INSERT INTO persona (id, linea, mid, inv, v, ts) VALUES (?,?,'',?,?,?)", "p" + id16(), linea, b.h, JSON.stringify(v), Date.now()); return { ok: 1 }; }
        const a = this.q("SELECT v FROM persona WHERE id=? AND linea=?", b.id, linea)[0]; if (!a) return { error: "no_existe" };
        const ant = js(a.v, {}); if (ant.n !== v.n) this.renombra(linea, ant.n, v.n);
        this.q("UPDATE persona SET v=? WHERE id=?", JSON.stringify({ ...ant, ...v }), b.id); return { ok: 1 };
      }
      const p = this.personas(linea).find((x) => x.id === b.id); if (!p) return { error: "no_existe" };
      if (b.a === "link") { this.q("UPDATE persona SET inv=?, mid='' WHERE id=?", b.h, b.id); return { ok: 1, n: p.n }; }
      if (b.a === "activa") { const { id, entro, invitada, visto, ...v } = p; this.q("UPDATE persona SET v=? WHERE id=?", JSON.stringify({ ...v, activa: !p.activa }), b.id); if (p.activa) this.renombra(linea, p.n, null); return { ok: 1, n: p.n, activa: !p.activa }; }
      if (b.a === "borra") { this.renombra(linea, p.n, null); this.q("DELETE FROM persona WHERE id=?", b.id); return { ok: 1, n: p.n }; }
      return { error: "no_existe" };
    }
    if (b.op === "vivo") { const u = +this.dato("vivo:" + b.quien) || 0; if (Date.now() - u > 3e4) { this.ponDato("vivo:" + b.quien, String(Date.now())); this.q("UPDATE persona SET visto=? WHERE id=?", Date.now(), b.quien); } return { ok: 1 }; }
    if (b.op === "mio") { if (b.pausa !== undefined) this.ponDato("pausa:" + b.nombre, b.pausa ? "1" : ""); if (b.pref) this.ponDato("pref:" + b.quien, JSON.stringify(b.pref)); return { ok: 1 }; }
    if (b.op === "anota") { this.anota(linea, b.quien, b.que); return { ok: 1 }; }
    if (b.op === "registro") return { registro: this.q("SELECT quien, que, ts FROM registro WHERE linea=? ORDER BY id DESC LIMIT 300", linea) };
    if (b.op === "tickets") return { tickets: this.q("SELECT id, quien, asunto, st, v, ts FROM ticket WHERE linea=? ORDER BY id DESC LIMIT 200", linea).map((t) => ({ ...t, v: js(t.v, []) })).filter((t) => !b.solo || t.quien === b.solo) };
    if (b.op === "ticket") {
      if (!b.id) { this.q("INSERT INTO ticket (linea, quien, asunto, st, v, ts) VALUES (?,?,?,'Abierto',?,?)", linea, b.quien, b.asunto, JSON.stringify([{ q: b.nombre, t: b.texto, ts: Date.now() }]), Date.now()); this.aviso(linea, `Soporte: ${b.nombre} pidió ayuda con ${b.asunto}`); return { ok: 1 }; }
      const t = this.q("SELECT quien, asunto, v FROM ticket WHERE id=? AND linea=?", b.id, linea)[0]; if (!t || (b.solo && t.quien !== b.solo)) return { error: "no_existe" };
      if (b.texto) { const v = js(t.v, []); v.push({ q: b.nombre, t: b.texto, ts: Date.now() }); this.q("UPDATE ticket SET v=?, ts=? WHERE id=?", JSON.stringify(v.slice(-60)), Date.now(), b.id); this.aviso(linea, `Soporte: ${b.nombre} respondió en ${t.asunto}`); }
      if (b.st) this.q("UPDATE ticket SET st=? WHERE id=?", b.st, b.id); return { ok: 1 };
    }
    return null;
  },
  // Cambió el nombre o se fue: sus chats pasan con ella o quedan sin asignar.
  renombra(linea, a, n) { for (const x of this.q("SELECT tel, v FROM ficha WHERE linea=?", linea)) { const f = js(x.v, {}); if (f.w === a) this.q("UPDATE ficha SET v=? WHERE linea=? AND tel=?", JSON.stringify({ ...f, w: n }), linea, x.tel); } },
};
