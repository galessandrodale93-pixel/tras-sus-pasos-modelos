// Llamadas de WhatsApp: Meta avisa por el webhook y la voz va directo entre el navegador de quien atiende y Meta (WebRTC). Por acá pasan solo las señales.
const falla = (m, c = 400) => Object.assign(new Error(m), { wa: c });
const MIN = 6e4;
export function tablasLlam(sql) { sql.exec("CREATE TABLE IF NOT EXISTS llam (id TEXT PRIMARY KEY, linea TEXT, tel TEXT, sale INTEGER, st TEXT, sdp TEXT, quien TEXT, ts INTEGER, ini INTEGER, fin INTEGER, dur INTEGER)"); sql.exec("CREATE INDEX IF NOT EXISTS i_llam ON llam (linea, ts)"); }
export const suenan = (q, linea) => q("SELECT l.id, l.tel, l.ts, g.nombre FROM llam l LEFT JOIN gente g ON g.linea=l.linea AND g.tel=l.tel WHERE l.linea=? AND l.st='suena' AND l.sale=0 AND l.ts>? ORDER BY l.ts", linea, Date.now() - MIN);
const dura = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
export function opLlam(q, X, b) {
  const una = (id) => q("SELECT * FROM llam WHERE id=? AND linea=?", id, b.linea)[0];
  if (b.op === "llam-llega") {
    q("INSERT INTO gente (linea, tel, nombre) VALUES (?,?,?) ON CONFLICT(linea, tel) DO UPDATE SET nombre=CASE WHEN excluded.nombre='' THEN nombre ELSE excluded.nombre END", b.linea, b.tel, b.nombre || "");
    q("INSERT OR IGNORE INTO llam (id, linea, tel, sale, st, sdp, quien, ts) VALUES (?,?,?,0,'suena',?,'',?)", b.id, b.linea, b.tel, b.sdp, b.ts); return { ok: 1 };
  }
  if (b.op === "llam-sale") { q("INSERT OR REPLACE INTO llam (id, linea, tel, sale, st, sdp, quien, ts) VALUES (?,?,?,1,'llamando','',?,?)", b.id, b.linea, b.tel, b.quien, Date.now()); return { ok: 1 }; }
  if (b.op === "llam-ve") { const l = una(b.id); return { l: l || null }; }
  // Atiende el primero que toca: a los demás les deja de sonar.
  if (b.op === "llam-toma") { const l = una(b.id); if (!l || l.st !== "suena") return { error: "ya_atendida" }; q("UPDATE llam SET st='conecta', quien=? WHERE id=?", b.quien, b.id); return { ok: 1, l }; }
  if (b.op === "llam-suelta") { q("UPDATE llam SET st='suena', quien='' WHERE id=? AND st='conecta'", b.id); return { ok: 1 }; }
  if (b.op === "llam-st") {
    const l = una(b.id); if (!l || l.fin) return { ok: 1 };
    if (b.sdp) q("UPDATE llam SET sdp=? WHERE id=?", b.sdp, b.id);
    if (b.st === "activa") q("UPDATE llam SET st='activa', ini=COALESCE(ini,?) WHERE id=?", Date.now(), b.id); else if (b.st) q("UPDATE llam SET st=? WHERE id=? AND st!='activa'", b.st, b.id); return { ok: 1 };
  }
  if (b.op === "llam-fin") {
    const l = una(b.id); if (!l || l.fin) return { ok: 1 }; const s = b.dur ?? (l.ini ? Math.round((Date.now() - l.ini) / 1000) : 0), hubo = s > 0 || !!l.ini, no = l.st === "rechazada";
    q("UPDATE llam SET st='fin', fin=?, dur=?, sdp='' WHERE id=?", Date.now(), s, b.id);
    const N = { guido: "Guido", adri: "Adri" }, a = l.quien ? N[l.quien] || X.personas(b.linea).find((p) => p.id === l.quien)?.n || "" : "";
    X.nota(b.linea, l.tel, l.sale ? (hubo ? `Llamada de ${dura(s)}${a ? ", hizo " + a : ""}` : no ? "Llamada saliente: no quiso atender" : "Llamada saliente sin respuesta") : hubo ? `Llamada de ${dura(s)}${a ? ", atendió " + a : ""}` : no ? "Llamada rechazada" + (a ? " por " + a : "") : "Llamada perdida");
    if (!l.sale && !hubo && !no) X.aviso(b.linea, `Llamada perdida de ${X.nombre(b.linea, l.tel) || "+" + l.tel}`, l.tel);
    return { ok: 1 };
  }
  if (b.op === "llam-suenan") return { l: suenan(q, b.linea) };
  if (b.op === "llam-lista") return { l: q("SELECT l.id, l.tel, l.sale, l.st, l.quien, l.ts, l.dur, l.ini, g.nombre FROM llam l LEFT JOIN gente g ON g.linea=l.linea AND g.tel=l.tel WHERE l.linea=? ORDER BY l.ts DESC LIMIT 200", b.linea) };
  return null;
}
export async function llegaLlam(M, linea, v) {
  const nom = Object.fromEntries((v.contacts || []).map((k) => [k.wa_id, k.profile?.name || ""]));
  for (const c of v.calls || []) {
    const id = String(c.id || "").slice(0, 200); if (!id) continue;
    if (c.event === "connect" && c.direction !== "BUSINESS_INITIATED") { const tel = String(c.from || "").replace(/\D/g, ""); if (tel) await M({ op: "llam-llega", linea, id, tel, nombre: String(nom[tel] || "").slice(0, 120), sdp: String(c.session?.sdp || "").slice(0, 20000), ts: +c.timestamp * 1000 || Date.now() }); }
    else if (c.event === "connect") await M({ op: "llam-st", linea, id, sdp: String(c.session?.sdp || "").slice(0, 20000), st: "conecta" });
    else if (c.event === "terminate") await M({ op: "llam-fin", linea, id, dur: +c.duration || undefined });
  }
  for (const s of v.statuses || []) if (s.type === "call") await M({ op: "llam-st", linea, id: s.id, st: { RINGING: "timbra", ACCEPTED: "activa", REJECTED: "rechazada" }[s.status] || "" });
}
export async function llamada(env, M, meta, linea, quien, b, tel) {
  const id = String(b.id || "").slice(0, 200), sdp = String(b.sdp || ""), va = (cuerpo) => meta(env, `/${env.WA_NUMERO}/calls`, { metodo: "POST", cuerpo: { messaging_product: "whatsapp", ...cuerpo } }), pide = (r) => { if (r.error) throw falla(r.error, 409); return r; };
  if (!env.WA_NUMERO) throw falla("sin_whatsapp", 409);
  if (["atiende", "llama"].includes(b.a) && !/^v=0/.test(sdp)) throw falla("faltan_datos");
  const session = { sdp_type: "answer", sdp };
  if (b.a === "atiende") { pide(await M({ op: "llam-toma", linea, id, quien })); try { await va({ call_id: id, action: "pre_accept", session }); } catch (e) { await M({ op: "llam-suelta", linea, id }); throw e; } return { ok: 1 }; }
  const l = b.a === "llama" || b.a === "permiso" ? null : (await M({ op: "llam-ve", linea, id })).l; if (l === undefined || (!l && !["llama", "permiso"].includes(b.a))) throw falla("no_existe", 404);
  if (b.a === "acepta") { if (l.quien !== quien) throw falla("ya_atendida", 409); await va({ call_id: id, action: "accept", session }); await M({ op: "llam-st", linea, id, st: "activa" }); return { ok: 1 }; }
  if (b.a === "rechaza") { pide(await M({ op: "llam-toma", linea, id, quien })); await M({ op: "llam-st", linea, id, st: "rechazada" }); await va({ call_id: id, action: "reject" }).catch(() => {}); await M({ op: "llam-fin", linea, id }); return { ok: 1 }; }
  if (b.a === "corta") { if (l.quien !== quien) throw falla("sin_permiso", 403); await va({ call_id: id, action: "terminate" }).catch(() => {}); await M({ op: "llam-fin", linea, id }); return { ok: 1 }; }
  if (b.a === "llama") { const r = await va({ to: tel(b.tel), action: "connect", session: { sdp_type: "offer", sdp } }), i = r.calls?.[0]?.id; if (!i) throw falla("meta", 502); await M({ op: "llam-sale", linea, id: i, tel: tel(b.tel), quien }); return { id: i }; }
  throw falla("no_existe", 404);
}
// ¿Esta persona nos deja llamarla? Meta pide su permiso antes de la primera llamada.
export const permisoLlam = async (env, meta, t) => { const j = await meta(env, `/${env.WA_NUMERO}/call_permissions?user_wa_id=${t}`), a = Object.fromEntries((j.actions || []).map((x) => [x.action_name, !!x.can_perform_action])); return { st: j.permission?.status || "no_permission", hasta: (+j.permission?.expiration_time || 0) * 1000, llama: a.start_call ?? /temporary|permanent/.test(j.permission?.status || ""), pide: a.send_call_permission_request ?? true }; };
export const PEDIDO = (texto) => ({ type: "interactive", interactive: { type: "call_permission_request", action: { name: "call_permission_request" }, body: { text: texto } } });
export const respondePermiso = (r) => (r.response === "accept" ? "Aceptó que lo llames" + (r.is_permanent ? "" : " durante 7 días") : "Prefirió no recibir llamadas");
