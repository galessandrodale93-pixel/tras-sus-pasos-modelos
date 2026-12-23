// Los datos internos del panel de Candlestick: clientes, tareas, mapas, soluciones, registro, solicitudes y portales.
// Viven acá y no en el sitio, así solo los directores los leen. Cada cambio guarda la versión anterior por 60 días.
const COLS = new Set(["CrmClientes", "CrmTareas", "CrmMapas", "CrmSoluciones", "AgRegistro", "Solicitudes", "Portales"]);
const ID = /^[\w.:@-]{1,120}$/, CAMPO = /^\w{1,40}$/;
const js = (t, d) => { try { return JSON.parse(t) ?? d; } catch { return d; } };
export class Panel {
  constructor(st) {
    this.st = st; this.sql = st.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS cosa (col TEXT, id TEXT, v TEXT, crea TEXT, cambia TEXT, PRIMARY KEY (col, id))");
    this.sql.exec("CREATE TABLE IF NOT EXISTS vieja (n INTEGER PRIMARY KEY, col TEXT, id TEXT, v TEXT, ts INTEGER)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS pide (k TEXT, ts INTEGER)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS mira (k TEXT, que TEXT, ts INTEGER, PRIMARY KEY (k, que))");
    this.sql.exec("CREATE TABLE IF NOT EXISTS freno (k TEXT PRIMARY KEY, hasta INTEGER)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS aparato (mid TEXT, h TEXT, ts INTEGER, PRIMARY KEY (mid, h))");
  }
  async fetch(req) { return Response.json(this.op(await req.json())); }
  op(b) {
    const q = (s, ...a) => [...this.sql.exec(s, ...a)], ya = new Date().toISOString();
    const sale = (r) => ({ ...js(r.v, {}), _id: r.id, _createdDate: r.crea, _updatedDate: r.cambia });
    const limpia = (d) => { const o = {}; for (const k of Object.keys(d || {})) if (!k.startsWith("_") && CAMPO.test(k)) o[k] = d[k]; return o; };
    const uno = (id) => q("SELECT * FROM cosa WHERE col=? AND id=?", b.col, id)[0];
    const guardaVieja = (r) => { if (b.col === "Portales") return; q("INSERT INTO vieja (col, id, v, ts) VALUES (?,?,?,?)", b.col, r.id, r.v, Date.now()); q("DELETE FROM vieja WHERE ts<?", Date.now() - 60 * 864e5); };
    if (b.op === "deja") {
      // Freno de pedidos abiertos al público: por origen y en total.
      q("DELETE FROM pide WHERE ts<?", Date.now() - 864e5);
      if (q("SELECT COUNT(*) AS n FROM pide WHERE k=? AND ts>?", b.k, Date.now() - 36e5)[0].n >= 5 || q("SELECT COUNT(*) AS n FROM pide")[0].n >= 200) return { error: "ocupado" };
      q("INSERT INTO pide VALUES (?,?)", b.k, Date.now()); return { ok: 1 };
    }
    const aviso = (texto) => q("INSERT INTO cosa VALUES ('AgRegistro',?,?,?,?)", "seg" + crypto.randomUUID().slice(0, 12), JSON.stringify({ agente: "supervisor", tipo: "seguridad", texto, cliente: "", quien: "", cuando: ya }), ya, ya);
    // Nadie atiende tantos chats distintos en tan poco tiempo: eso es un robot o una IA copiando. Se frena y se avisa.
    if (b.op === "mira") {
      const t = Date.now(), f = q("SELECT hasta FROM freno WHERE k=?", b.k)[0]; if (f && f.hasta > t) return { freno: 1 }; if (!b.que && !b.ya) return { ok: 1 };
      q("DELETE FROM mira WHERE ts<?", t - 36e5); q("INSERT INTO mira VALUES (?,?,?) ON CONFLICT(k, que) DO UPDATE SET ts=excluded.ts", b.k, b.que, t);
      const n = (d) => q("SELECT COUNT(*) AS n FROM mira WHERE k=? AND ts>?", b.k, t - d)[0].n;
      if (!b.ya && n(6e5) < b.corto && n(36e5) < b.largo) return { ok: 1 };
      q("INSERT INTO freno VALUES (?,?) ON CONFLICT(k) DO UPDATE SET hasta=excluded.hasta", b.k, t + 18e5); q("DELETE FROM mira WHERE k=?", b.k);
      aviso(`Frené por 30 minutos la cuenta de ${b.nombre}: ${b.ya ? "un programa o una IA estaba manejando la pantalla en lugar de la persona" : "abrió demasiadas conversaciones en muy poco tiempo, como lo haría un robot"}. Si fue una persona, se libera sola. Si te suena raro, pausá su acceso.`);
      return { freno: 1, nuevo: 1 };
    }
    // Un ingreso desde un aparato que esa persona nunca usó queda anotado.
    if (b.op === "entro") {
      const ya9 = q("SELECT COUNT(*) AS n FROM aparato WHERE mid=?", b.mid)[0].n, esta = q("SELECT 1 FROM aparato WHERE mid=? AND h=?", b.mid, b.h).length;
      q("INSERT INTO aparato VALUES (?,?,?) ON CONFLICT(mid, h) DO UPDATE SET ts=excluded.ts", b.mid, b.h, Date.now());
      if (ya9 && !esta) { aviso(`Ingreso desde un aparato nuevo: ${b.donde}. Cuenta: ${b.nombre}. Si no fue esa persona, cambiá la contraseña y cerrá las sesiones.`); return { nuevo: 1 }; }
      return { ok: 1 };
    }
    if (!COLS.has(b.col)) return { error: "coleccion" };
    if (b.op === "lista") {
      let L = q("SELECT * FROM cosa WHERE col=?", b.col).map(sale);
      for (const f of b.filtros || []) if (CAMPO.test(f.field || "")) L = L.filter((x) => (f.op === "ne" ? x[f.field] !== f.value : x[f.field] === f.value));
      const s = (b.orden || [])[0], c = s?.field || "_createdDate", d = s && /^desc$/i.test(s.direction || "") ? -1 : 1;
      L.sort((x, y) => (String(x[c] ?? "") < String(y[c] ?? "") ? -d : String(x[c] ?? "") > String(y[c] ?? "") ? d : 0));
      const de = Math.max(0, +b.skip || 0), n = Math.min(1000, Math.max(1, +b.limit || 50));
      return { items: L.slice(de, de + n), hasNext: L.length > de + n, total: L.length };
    }
    const id = b.op === "crea" && !b.item?._id ? crypto.randomUUID() : String(b.id || b.item?._id || ""); if (!ID.test(id)) return { error: "id" };
    const r = uno(id);
    if (b.op === "uno") return { item: r ? sale(r) : null };
    if (b.op === "viejas") return { items: q("SELECT v, ts FROM vieja WHERE col=? AND id=? ORDER BY n DESC LIMIT 20", b.col, id).map((x) => ({ ...js(x.v, {}), _ts: x.ts })) };
    if (b.op === "crea") { if (r) return { error: "ya_existe" }; const it = b.item || {}; q("INSERT INTO cosa VALUES (?,?,?,?,?)", b.col, id, JSON.stringify(limpia(it)), (b.trae && it._createdDate) || ya, (b.trae && it._updatedDate) || ya); return { item: sale(uno(id)) }; }
    if (b.op === "borra") { if (r) { guardaVieja(r); q("DELETE FROM cosa WHERE col=? AND id=?", b.col, id); } return { item: r ? sale(r) : null }; }
    if (b.op === "pisa" || b.op === "cambia") {
      if (!r) return { error: "no_existe" };
      const v = JSON.stringify(b.op === "pisa" ? limpia(b.item) : { ...js(r.v, {}), ...limpia(b.campos) });
      if (v !== r.v) { guardaVieja(r); q("UPDATE cosa SET v=?, cambia=? WHERE col=? AND id=?", v, ya, b.col, id); } return { item: sale(uno(id)) };
    }
    return { error: "op" };
  }
}
export const panelDatos = (env) => { const s = env.PANEL.get(env.PANEL.idFromName("candlestick")); return async (b) => (await s.fetch("https://p/", { method: "POST", body: JSON.stringify(b) })).json(); };
const LARGOS = { nombre: 120, organizacion: 160, mail: 160, whatsapp: 60, necesita: 900, usa: 300, equipo: 40, sols: 80, detalle: 4000, conocio: 200, cuando: 200 };
export function solicitud(b) {
  const o = {}; for (const k in LARGOS) o[k] = String(b?.[k] || "").trim().slice(0, LARGOS[k]);
  if (!o.nombre || (!o.mail && !o.whatsapp)) return null;
  return { ...o, estado: "nueva", fecha: new Date().toISOString() };
}
