// El vigía. Cada 5 minutos hace dos cosas: corre a horario las tareas de Habitat y mira que cada servicio conteste.
// Reglas:
// · Toda corrida queda anotada con su resultado. Si falla, reintenta; si no hay caso, avisa por mail a la dirección.
// · Una tarea atrasada se cubre en la próxima vuelta mientras tenga sentido (cada una tiene su plazo). Repetir no duplica: cada aviso queda marcado en Habitat.
// · No guarda nombres, correos ni respuestas: solo horas, códigos y cantidades.
import { copia } from "./copia.js";
const MIN = 6e4, HORA = 36e5, DIA = 864e5, AR = -3 * HORA;
const hhmm = (t) => new Date(t + AR).toISOString().slice(11, 16);

/* ---------- las tareas ---------- */
// a: hora de Argentina · d: día de la semana (0 domingo) · plazo: hasta cuándo sirve si se atrasó · cada: en minutos, para las que se repiten
export const TAREAS = [
  { id: "pagos", n: "Revisar pagos de Mercado Pago", u: "/api/mp?revisar=1", cada: 30 },
  { id: "avisos", n: "Avisos del día", u: "/api/avisos", a: "09:12", plazo: 9 * HORA },
  { id: "lista", n: "Aviso de asistencia sin cargar", u: "/api/lista-aviso", a: "09:17", plazo: 9 * HORA },
  { id: "edicion", n: "Recordatorio de clases para editar", u: "/api/edicion-auto?recordatorio=1", a: "11:53", d: 5, plazo: 9 * HORA },
  { id: "semana", n: "Resumen semanal a voluntarios", u: "/api/avisos?semana=1", a: "21:02", d: 0, plazo: 14 * HORA },
  { id: "oracion", n: "Aviso de intercesión de mañana", u: "/api/oracion-aviso?cuando=noche", a: "21:07", plazo: 2.5 * HORA },
];
// El último turno que ya tendría que haber corrido.
export function turno(T, ahora) {
  if (T.cada) return Math.floor(ahora / (T.cada * MIN)) * T.cada * MIN;
  const [h, m] = T.a.split(":"), L = ahora + AR; let t = Math.floor(L / DIA) * DIA + h * HORA + m * MIN;
  while (t > L || (T.d !== undefined && new Date(t).getUTCDay() !== T.d)) t -= DIA;
  return t - AR;
}
// Lo que contestó la tarea: bien, o por qué no. Un 200 con problemas adentro también es una falla, pero no se repite sola (fin): lo demás ya salió.
export function lee(st, j) {
  if (st !== 200) return { ok: 0, que: st ? "contestó con error " + st : "no contestó" };
  if (!j || typeof j !== "object") return { ok: 0, que: "contestó algo que no se entiende" };
  if (j.error) return { ok: 0, que: "avisó un error" };
  const F = Array.isArray(j.fallas) ? j.fallas.map((x) => String(x).replace(/[^\wáéíóúñ ]/gi, "").slice(0, 30)) : [], E = Array.isArray(j.enviados) ? j.enviados : [];
  const mal = E.filter((x) => (x?.status ?? 200) !== 200 || x?.sinEmail === true).length;
  if (F.length) return { ok: 0, que: "falló una parte: " + F.slice(0, 5).join(", "), n: E.length - mal, fin: 1 };
  if (mal) return { ok: 0, que: mal === 1 ? "un aviso no salió" : mal + " avisos no salieron", n: E.length - mal, fin: 1 };
  return { ok: 1, n: E.length };
}

/* ---------- lo que se mira ---------- */
// cada: en minutos · va: qué contesta cuando está bien
const web = (u, ops) => (env) => fetch(env.WEB + u, { redirect: "manual", signal: AbortSignal.timeout(25000), headers: { "User-Agent": "HabitatVigia/1" }, ...ops });
export const MIRA = [
  { id: "web", n: "Web de Habitat", cada: 5, f: web("/"), st: 200, tx: /Habitat/ },
  { id: "campus", n: "Campus", cada: 10, f: web("/campus.html"), st: 200, tx: /Habitat/ },
  { id: "ingreso", n: "Ingreso de alumnos", cada: 10, f: web("/ingresar.html"), st: 200, tx: /Habitat/ },
  { id: "pago", n: "Botón de pago de cuotas", cada: 60, f: (env) => web("/api/pagar?a=prueba&m=" + new Date(Date.now() + AR).toISOString().slice(0, 7))(env), st: 302, va: /mercadopago/ },
  { id: "juego", n: "Juego Kids & Hero", cada: 10, f: web("/api/kh-version"), st: 200, tx: /"hash":"[0-9a-f]{40}"/ },
  { id: "version", n: "Versión nueva del juego", cada: 10, f: web("/api/kh-version"), st: 200, tx: /^(?!.*"espera")/, dice: "la versión elegida no pasó sus pruebas y sigue en línea la anterior" },
  { id: "salas", n: "Mundo en línea del juego", cada: 5, f: (env) => env.MUNDO.fetch("https://m/salud", { signal: AbortSignal.timeout(15000) }), st: 200, tx: /ok/ },
  { id: "comunidad", n: "Comunidad de Habitat", cada: 5, f: (env) => env.COMUNIDAD.fetch("https://c/salud", { signal: AbortSignal.timeout(15000) }), st: 200, tx: /ok/ },
  { id: "candlestick", n: "Servidor de Candlestick", cada: 5, f: (env) => env.CANDLESTICK.fetch("https://c/", { signal: AbortSignal.timeout(15000) }), st: 200, tx: /servicio/ },
  { id: "copia", n: "Copia de seguridad diaria", cada: 60, propia: (V) => { const c = JSON.parse(V.lee("copia") || "null"); return !c ? undefined : V.ahora() - c.t > 40 * HORA ? "la última copia completa es de hace más de un día y medio" : ""; } },
  { id: "webcand", n: "Web de Candlestick", cada: 10, f: () => fetch("https://www.somoscandlestick.com/", { redirect: "manual", signal: AbortSignal.timeout(25000), headers: { "User-Agent": "HabitatVigia/1" } }), st: 200, tx: /Candlestick/i },
];
async function prueba(M, env) {
  try { const r = await M.f(env), tx = M.tx ? (await r.text()).slice(0, 4e5) : (await r.body?.cancel(), ""); if (r.status !== M.st) return "contestó con código " + r.status; if (M.tx && !M.tx.test(tx)) return M.dice || "contestó algo distinto de lo esperado"; if (M.va && !M.va.test(r.headers.get("location") || "")) return "no llega a destino"; return ""; }
  catch (e) { return /timeout|abort/i.test(e?.name + e?.message) ? "tardó demasiado" : "no contestó"; }
}

/* ---------- la firma: Habitat la comprueba con la llave pública, sin ninguna clave compartida ---------- */
const te = new TextEncoder(), b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const ALG = { name: "ECDSA", namedCurve: "P-256" }, FIR = { name: "ECDSA", hash: "SHA-256" };

export class Vigia {
  constructor(st, env) {
    this.st = st; this.env = env; this.x = (s, ...a) => [...st.storage.sql.exec(s, ...a)];
    this.x("CREATE TABLE IF NOT EXISTS tarea (id TEXT PRIMARY KEY, hecho INTEGER, prox INTEGER DEFAULT 0, inte INTEGER DEFAULT 0, est TEXT DEFAULT '')");
    this.x("CREATE TABLE IF NOT EXISTS corrida (k INTEGER PRIMARY KEY, id TEXT, turno INTEGER, t INTEGER, ms INTEGER, ok INTEGER, n INTEGER, que TEXT)");
    this.x("CREATE TABLE IF NOT EXISTS servicio (id TEXT PRIMARY KEY, t INTEGER DEFAULT 0, ok INTEGER DEFAULT 1, mal INTEGER DEFAULT 0, desde INTEGER, que TEXT DEFAULT '', aviso INTEGER DEFAULT 0)");
    this.x("CREATE TABLE IF NOT EXISTS corte (k INTEGER PRIMARY KEY, id TEXT, de INTEGER, a INTEGER, que TEXT)");
    this.x("CREATE TABLE IF NOT EXISTS buzon (k INTEGER PRIMARY KEY, t INTEGER, tx TEXT, sale INTEGER DEFAULT 0, inte INTEGER DEFAULT 0, via TEXT DEFAULT '')");
    this.x("CREATE TABLE IF NOT EXISTS dato (k TEXT PRIMARY KEY, v TEXT)");
  }
  lee(k) { return this.x("SELECT v FROM dato WHERE k=?", k)[0]?.v; }
  pon(k, v) { this.x("INSERT INTO dato VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, String(v)); }
  ahora() { return this.env.AHORA ? this.env.AHORA() : Date.now(); }
  async llave() {
    if (!this.lee("firma")) { const k = await crypto.subtle.generateKey(ALG, true, ["sign", "verify"]), a = JSON.stringify(await crypto.subtle.exportKey("jwk", k.privateKey)), p = await crypto.subtle.exportKey("jwk", k.publicKey); if (!this.lee("firma")) { this.pon("publica", JSON.stringify({ kty: p.kty, crv: p.crv, x: p.x, y: p.y })); this.pon("firma", a); } }
    return JSON.parse(this.lee("publica"));
  }
  avisa(tx) { this.x("INSERT INTO buzon (t,tx) VALUES (?,?)", this.ahora(), tx); }

  async tareas() {
    const ya = this.ahora();
    for (const T of TAREAS) {
      const tu = turno(T, ya); let e = this.x("SELECT * FROM tarea WHERE id=?", T.id)[0];
      // La primera vez no se corre lo que ya pasó: arranca desde el próximo turno.
      if (!e) { this.x("INSERT INTO tarea (id,hecho) VALUES (?,?)", T.id, tu); continue; }
      if (e.hecho >= tu || e.prox > ya) continue;
      if (T.plazo && ya - tu > T.plazo) { this.x("UPDATE tarea SET hecho=?, inte=0, prox=0, est='mal' WHERE id=?", tu, T.id); this.x("INSERT INTO corrida (id,turno,t,ms,ok,n,que) VALUES (?,?,?,0,0,0,?)", T.id, tu, ya, "se pasó el horario"); if (e.est !== "mal") this.avisa(`«${T.n}» de las ${hhmm(tu)} no pudo salir y ya se pasó su horario.`); continue; }
      // Se anota el intento antes de llamar: si esto se corta, la próxima vuelta lo sabe.
      this.x("UPDATE tarea SET inte=inte+1, prox=? WHERE id=?", ya + 9 * MIN, T.id);
      let r; const t0 = Date.now(); try { const q = await fetch(this.env.WEB + T.u, { signal: AbortSignal.timeout(170000), headers: { "User-Agent": "HabitatVigia/1" } }); r = lee(q.status, await q.json().catch(() => null)); } catch { r = { ok: 0, que: "no contestó" }; }
      const n = e.inte + 1; this.x("INSERT INTO corrida (id,turno,t,ms,ok,n,que) VALUES (?,?,?,?,?,?,?)", T.id, tu, this.ahora(), Date.now() - t0, r.ok, r.n || 0, r.que || "");
      if (r.ok) { if (e.est === "mal") this.avisa(`«${T.n}» volvió a funcionar.`); this.x("UPDATE tarea SET hecho=?, inte=0, prox=0, est='bien' WHERE id=?", tu, T.id); continue; }
      const M = r.fin ? 1 : T.cada ? 6 : 4; if (n >= M) { if (r.fin || e.est !== "mal") this.avisa(`«${T.n}»: ${r.que}.` + (n > 1 ? ` Probé ${n} veces.` : "")); this.x("UPDATE tarea SET hecho=?, inte=0, prox=0, est='mal' WHERE id=?", tu, T.id); }
      else this.x("UPDATE tarea SET prox=? WHERE id=?", this.ahora() + [4, 9, 29][Math.min(n - 1, 2)] * MIN, T.id);
    }
  }
  async servicios() {
    const ya = this.ahora(), L = MIRA.filter((M) => { const e = this.x("SELECT t, mal FROM servicio WHERE id=?", M.id)[0]; return !e || e.mal || ya - e.t >= (M.cada - 1) * MIN; });
    const R = await Promise.all(L.map(async (M) => [M, M.propia ? M.propia(this) : await prueba(M, this.env)]));
    for (const [M, que] of R) {
      if (que === undefined) continue; // todavía no empezó
      const e = this.x("SELECT * FROM servicio WHERE id=?", M.id)[0] || { mal: 0, aviso: 0 };
      if (!que) { if (e.aviso) this.avisa(`${M.n} volvió a andar. Estuvo mal desde las ${hhmm(e.desde)}.`); if (e.mal > 1) this.x("INSERT INTO corte (id,de,a,que) VALUES (?,?,?,?)", M.id, e.desde, ya, e.que); this.x("INSERT INTO servicio (id,t,ok) VALUES (?,?,1) ON CONFLICT(id) DO UPDATE SET t=excluded.t, ok=1, mal=0, desde=NULL, que='', aviso=0", M.id, ya); continue; }
      // Un tropiezo suelto no cuenta: se avisa recién a la tercera falla seguida (unos 10 minutos).
      const mal = e.mal + 1, av = e.aviso || (mal >= 3 ? 1 : 0); this.x("INSERT INTO servicio (id,t,ok,mal,desde,que,aviso) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET t=excluded.t, ok=excluded.ok, mal=excluded.mal, desde=excluded.desde, que=excluded.que, aviso=excluded.aviso", M.id, ya, mal >= 3 ? 0 : 1, mal, e.desde || ya, que, av);
      if (av && !e.aviso) this.avisa(`${M.n} no está funcionando: ${que}. Empezó a las ${hhmm(e.desde || ya)}.`);
    }
  }
  // Junta lo pendiente en un solo mail. Si no sale, queda para la próxima vuelta.
  async sella(l) {
    await this.llave(); const k = await crypto.subtle.importKey("jwk", JSON.parse(this.lee("firma")), ALG, false, ["sign"]), c = b64(te.encode(JSON.stringify({ t: Date.now(), l }))); return c + "." + b64(await crypto.subtle.sign(FIR, k, te.encode(c)));
  }
  async reparte() {
    const L = this.x("SELECT * FROM buzon WHERE sale=0 ORDER BY k LIMIT 20"); if (!L.length) return; const ya = this.ahora();
    if (ya < +(this.lee("mailprox") || 0)) return; const cuerpo = await this.sella(L.map((x) => x.tx));
    let ok = false; try { const r = await fetch(this.env.WEB + "/api/vigia", { method: "POST", signal: AbortSignal.timeout(30000), headers: { "Content-Type": "text/plain" }, body: cuerpo }); ok = r.ok && !!(await r.json()).ok; } catch { /* queda para después */ }
    // Si el mail no sale después de varios intentos, el aviso va al celular de los directores por Candlestick.
    let via = "mail"; if (!ok && L[0].inte >= 2) try { await this.env.AVISOS.alerta(L.map((x) => x.tx).join(" ").slice(0, 300)); ok = true; via = "celular"; } catch (e) { console.error("aviso", e?.message); }
    this.pon("mailprox", ya + (ok ? 9 : 4) * MIN);
    for (const x of L) this.x(ok ? "UPDATE buzon SET sale=1, via=?, inte=inte+1 WHERE k=?" : "UPDATE buzon SET inte=inte+1 WHERE k=?", ...(ok ? [via] : []), x.k);
  }
  // Una sola vez: prueba el camino completo del aviso, para saber que llega antes de necesitarlo.
  saluda() { if (this.lee("hola") || this.env.AHORA) return; this.pon("hola", 1); this.avisa("Prueba: el control de los sistemas de Habitat quedó prendido. Si algo deja de andar, el aviso llega a este correo."); }
  async vuelta() {
    if (this.va && Date.now() - this.va < 14 * MIN) return; this.va = Date.now();
    try { await this.servicios(); await this.tareas(); this.saluda(); await this.reparte(); this.pon("vuelta", this.ahora());
      const v = this.ahora() - 90 * DIA; this.x("DELETE FROM corrida WHERE t<?", v); this.x("DELETE FROM corte WHERE a<?", v); this.x("DELETE FROM buzon WHERE sale=1 AND t<?", v);
    } finally { this.va = 0; }
  }
  estado() {
    const ya = this.ahora(), S = Object.fromEntries(this.x("SELECT * FROM servicio").map((x) => [x.id, x])), T = Object.fromEntries(this.x("SELECT * FROM tarea").map((x) => [x.id, x])), vu = +(this.lee("vuelta") || 0);
    const servicios = MIRA.map((M) => ({ id: M.id, n: M.n, est: !S[M.id] ? "espera" : S[M.id].ok ? "bien" : "mal", t: S[M.id]?.t || 0, desde: S[M.id]?.ok ? 0 : S[M.id]?.desde || 0, que: S[M.id]?.ok ? "" : S[M.id]?.que || "" }));
    const tareas = TAREAS.map((X) => { const c = this.x("SELECT t, ok, n, que FROM corrida WHERE id=? ORDER BY k DESC LIMIT 1", X.id)[0], b = this.x("SELECT t FROM corrida WHERE id=? AND ok=1 ORDER BY k DESC LIMIT 1", X.id)[0], u = turno(X, ya); return { id: X.id, n: X.n, est: !c ? "espera" : T[X.id]?.est === "mal" || (!c.ok && T[X.id]?.inte) ? "mal" : "bien", t: c?.t || 0, bien: b?.t || 0, enviados: c?.n || 0, que: c && !c.ok ? c.que : "", prox: X.cada ? u + X.cada * MIN : (X.d === undefined ? u + DIA : u + 7 * DIA) }; });
    const pend = this.x("SELECT COUNT(*) AS n FROM buzon WHERE sale=0")[0].n;
    return { t: ya, vuelta: vu, bien: ya - vu < 20 * MIN && !servicios.some((x) => x.est === "mal") && !tareas.some((x) => x.est === "mal") && !this.x("SELECT 1 FROM buzon WHERE sale=0 AND t<?", ya - HORA).length, servicios, tareas, avisosSinSalir: pend, cortes: this.x("SELECT id, de, a, que FROM corte ORDER BY k DESC LIMIT 20"), fallas: this.x("SELECT id, t, que FROM corrida WHERE ok=0 ORDER BY k DESC LIMIT 20"), avisos: this.x("SELECT t, tx, sale FROM buzon ORDER BY k DESC LIMIT 20") };
  }
  async fetch(req) {
    const p = new URL(req.url).pathname;
    if (p === "/vuelta") { await this.vuelta(); return new Response("ok"); }
    if (p === "/llave") return Response.json(await this.llave());
    if (p === "/estado") return Response.json(this.estado());
    // Solo desde adentro (copia.js): firma un pedido para Habitat, cuenta las corridas del día y anota cómo terminó cada copia.
    if (p === "/firma") return new Response(await this.sella((await req.json()).l));
    if (p === "/corrida") { const { id } = await req.json(), d = new Date(this.ahora()).toISOString().slice(0, 10), c = JSON.parse(this.lee("corridas") || "{}"), L = c.d === d ? c.l : []; if (!L.includes(id)) L.push(id); this.pon("corridas", JSON.stringify({ d, l: L })); return Response.json({ ok: L.length <= 6 }); }
    if (p === "/copiada") { const x = await req.json(), F = (Array.isArray(x.fallas) ? x.fallas : []).map((y) => String(y).replace(/[^\w|: áéíóúñ()%.-]/gi, "").slice(0, 80)).slice(0, 10); if (F.length) this.avisa(`La copia de seguridad de hoy quedó incompleta: ${F.join(", ")}.`); else this.pon("copia", JSON.stringify({ t: this.ahora(), n: +x.n || 0, b: +x.b || 0 })); return Response.json({ ok: true }); }
    return new Response("no", { status: 404 });
  }
}

export const casa = (env) => env.VIGIA.get(env.VIGIA.idFromName("vigia"));
export default {
  async scheduled(ev, env) { await casa(env).fetch("https://v/vuelta"); },
  // De afuera se puede leer el estado y la llave pública. Nada más.
  async fetch(req, env) {
    const p = new URL(req.url).pathname; if (p === "/copia" && req.method === "POST") return copia(req, env, casa(env)); if (req.method !== "GET" || !["/estado", "/llave"].includes(p)) return new Response("no", { status: 404 });
    const r = await casa(env).fetch("https://v" + p); return new Response(r.body, { status: r.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  },
};
