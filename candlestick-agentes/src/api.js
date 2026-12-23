// Puerta para otros sistemas (API) y para otras IA (MCP). Se entra con una clave que crea un director; acá se guarda solo su huella.
import { pideSesion } from "./incrusta.js";
import { envDe } from "./espacios.js";
import { caja, huella, panel } from "./whatsapp.js";
const J = (d, s = 200) => new Response(d === null ? null : JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const dig = (v) => String(v || "").replace(/\D/g, "");
const O = (p = {}, required = []) => ({ type: "object", properties: p, required }), S = (description) => ({ type: "string", description });
const HERR = [
  { name: "buscar_contactos", description: "Lista los contactos de WhatsApp con su etapa, estado, etiquetas y responsable. Se puede filtrar por nombre o teléfono.", inputSchema: O({ buscar: S("Nombre o teléfono") }), annotations: { readOnlyHint: true } },
  { name: "ver_chat", description: "Devuelve los últimos mensajes y notas de un contacto.", inputSchema: O({ telefono: S("Con código de país") }, ["telefono"]), annotations: { readOnlyHint: true } },
  { name: "ver_difusiones", description: "Lista las difusiones con enviados, entregados, leídos y respuestas.", inputSchema: O(), annotations: { readOnlyHint: true } },
  { name: "ver_reporte", description: "Números de los últimos 7, 30 o 90 días.", inputSchema: O({ dias: { type: "integer", enum: [7, 30, 90] } }), annotations: { readOnlyHint: true } },
];
export async function api(req, env) {
  const u = new URL(req.url), partes = u.pathname.split("/").filter(Boolean), M0 = caja(env);
  const clave = (/^Bearer\s+(cs_\w+)$/i.exec(req.headers.get("Authorization") || "") || [])[1] || (partes[0] === "mcp" ? partes[1] : "") || "";
  const h = /^cs_[0-9a-f]{44}$/.test(clave) ? await huella(clave) : "", e = h && (await M0({ op: "esp-de", k: "k:" + h })).e; if (e) { if (!e.activo) return J({ error: "clave" }, 401); env = await envDe(env, caja, e.id); }
  const M = caja(env), c = h ? await M({ op: "abre", h }) : {};
  if (!c.linea) return J({ error: "clave" }, 401);
  if (c.mucho) return J({ error: "muchos_pedidos" }, 429);
  const { linea } = c, P = c.permiso.split(","), puede = (x) => P.includes(x), chat = async (t) => { const j = await M({ op: "chat", linea, tel: dig(t) }); return { nombre: j.nombre, mensajes: j.msjs.map((m) => ({ de: m.yo ? "equipo" : "contacto", texto: m.texto, fecha: new Date(m.ts).toISOString() })), notas: j.notas.map((n) => ({ texto: n.texto, fecha: new Date(n.ts).toISOString() })) }; };
  const difs = async () => (await M({ op: "difusiones", linea })).difusiones.map((d) => ({ nombre: d.nombre, estado: d.estado, contactos: d.total, enviados: d.n[0], entregados: d.n[1], leidos: d.n[2], respondieron: d.n[3] }));
  const rep = async (n) => { const r = await M({ op: "reporte", linea, dias: [7, 30, 90].includes(+n) ? +n : 7 }), s = (a) => a.reduce((x, y) => x + y, 0); return { dias: r.dias, charlas_recibidas: s(r.rec), mensajes_enviados: s(r.env), chats_resueltos: s(r.res), equipo: r.equipo }; };
  if (partes[0] === "mcp") {
    if (req.method !== "POST") return new Response(null, { status: 405 });
    const b = await req.json().catch(() => null); if (!b || Array.isArray(b)) return J({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "pedido inválido" } }, 400);
    const bien = (result) => J({ jsonrpc: "2.0", id: b.id, result }), PIDE = { buscar_contactos: "contactos:leer", ver_chat: "mensajes:leer", ver_difusiones: "difusiones:leer", ver_reporte: "reportes:leer" }, mal = (code, message) => J({ jsonrpc: "2.0", id: b.id ?? null, error: { code, message } });
    if (b.id === undefined) return new Response(null, { status: 202 });
    if (b.method === "initialize") return bien({ protocolVersion: String(b.params?.protocolVersion || "2025-06-18"), capabilities: { tools: {} }, serverInfo: { name: "candlestick-whatsapp", title: "Candlestick WhatsApp", version: "1.0.0" } });
    if (b.method === "ping") return bien({});
    if (b.method === "tools/list") return bien({ tools: HERR.filter((t) => puede(PIDE[t.name])) });
    if (b.method === "tools/call") {
      const a = b.params?.arguments || {}, f = { buscar_contactos: async () => (await M({ op: "contactos", linea, q: String(a.buscar || "").slice(0, 80) })).contactos, ver_chat: () => chat(a.telefono), ver_difusiones: difs, ver_reporte: () => rep(a.dias) }[b.params?.name];
      if (!f || !puede(PIDE[b.params.name])) return mal(-32602, "herramienta desconocida"); return bien({ content: [{ type: "text", text: JSON.stringify(await f()) }] });
    }
    return mal(-32601, "método desconocido");
  }
  const r = partes.slice(1).join("/"), b = req.method === "POST" ? await req.json().catch(() => ({})) : {}, t = dig(b.telefono), pan = (ruta, cuerpo) => panel(ruta, { method: cuerpo ? "POST" : "GET", url: req.url }, env, { ...(cuerpo || {}), api: 1 });
  // Cada ruta pide su permiso. Los nombres se explican en la pantalla Claves de API.
  const R = {
    "GET contactos": ["contactos:leer", () => M({ op: "contactos", linea, q: (u.searchParams.get("buscar") || "").slice(0, 80) })],
    "POST contactos": ["contactos:escribir", async () => {
      if (t.length < 8 || t.length > 15) throw mal400("telefono");
      await M({ op: "contacto", linea, tel: t, nombre: String(b.nombre || "").trim().slice(0, 120) });
      const cam = {}, tx = (k, n, m) => { if (typeof b[k] === "string") cam[n] = b[k].trim().slice(0, m); }; tx("correo", "mail", 120); tx("ciudad", "city", 80); tx("origen", "src", 40); tx("equipo", "g", 40);
      if (Number.isFinite(b.valor)) cam.val = Math.max(0, b.valor); if (Array.isArray(b.etiquetas)) cam.tags = b.etiquetas.slice(0, 30).map((x) => String(x).slice(0, 40)); if (typeof b.acepta_difusiones === "boolean") cam.opt = b.acepta_difusiones;
      if (["Nuevo", "Abierto", "Pendiente", "Resuelto", "Bloqueado"].includes(b.estado)) cam.st = b.estado; if (b.responsable !== undefined) cam.w = [...(await M({ op: "personas", linea })).gente.filter((g) => g.activa && g.entro).map((g) => g.n), "Agente de IA"].includes(b.responsable) ? b.responsable : null;
      if (b.etapa) { const e = JSON.parse((await M({ op: "lee", k: "bandeja:" + linea })).v || "{}").stg || [], i = e.indexOf(b.etapa); if (i < 0) throw mal400("etapa"); cam.et = i; }
      if (b.atributos && typeof b.atributos === "object") cam.at = Object.fromEntries(Object.entries(b.atributos).slice(0, 40).filter(([k]) => /^[a-z0-9_]{1,40}$/.test(k)).map(([k, v]) => [k, String(v).slice(0, 200)]));
      if (Object.keys(cam).length) await M({ op: "ficha", linea, tel: t, cambios: cam, quien: "" }); return { ok: true };
    }],
    "POST notas": ["contactos:escribir", async () => { const texto = String(b.texto || "").trim().slice(0, 4000); if (!texto || t.length < 8) throw mal400("faltan_datos"); await M({ op: "nota", linea, tel: t, k: "n", texto, quien: "api", ts: Date.now() }); return { ok: true }; }],
    "POST sesion": ["plataforma:abrir", () => pideSesion(env, M, linea, b)],
    "GET chat": ["mensajes:leer", () => chat(u.searchParams.get("telefono"))],
    "POST mensajes": ["mensajes:enviar", () => pan("/wa/enviar", { tel: t, texto: b.texto, plantilla: b.plantilla, idioma: b.idioma || "es_AR", valores: b.valores })],
    "GET plantillas": ["mensajes:enviar", async () => ({ plantillas: (await pan("/wa/plantillas", null)).plantillas.map((p) => ({ nombre: p.nombre, idioma: p.idioma, estado: p.estado, texto: p.texto, datos: p.datos })) })],
    "GET difusiones": ["difusiones:leer", async () => ({ difusiones: await difs() })],
    "GET reporte": ["reportes:leer", () => rep(u.searchParams.get("dias"))],
    "GET formularios": ["contactos:leer", () => M({ op: "respuestas", linea })],
    "GET productos": ["comercio:leer", async () => ({ productos: (await M({ op: "cosas", linea })).prod })],
    "GET pedidos": ["comercio:leer", async () => ({ pedidos: (await M({ op: "cosas", linea })).ped })],
    "POST pedidos": ["comercio:escribir", async () => { const id = /^[\w-]{1,40}$/.test(b.id || "") ? b.id : crypto.randomUUID().slice(0, 8), v = { tel: t, n: String(b.producto || "").slice(0, 120), val: Math.max(0, +b.valor || 0), st: ["Pendiente", "Confirmado", "Enviado", "Entregado", "Cancelado"].includes(b.estado) ? b.estado : "Pendiente", ts: Date.now() }; if (!v.n) throw mal400("faltan_datos"); await M({ op: "cosa", linea, k: "ped", id, v: JSON.stringify(v) }); return { id }; }],
  }[req.method + " " + r];
  if (!R) return J({ error: "no_existe" }, 404);
  if (!puede(R[0])) return J({ error: "sin_permiso", falta: R[0] }, 403);
  return J(await R[1]());
}
const mal400 = (m) => Object.assign(new Error(m), { wa: 400 });
