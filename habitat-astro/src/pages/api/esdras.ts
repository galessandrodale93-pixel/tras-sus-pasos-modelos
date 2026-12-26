// Esdras, el guía de la biblioteca de estudio bíblico (Claude Haiku). Abierto a todos y sin límite de preguntas por persona.
// Las instrucciones son de Habitat y viven en una colección privada de Wix (EsdrasGuia); las herramientas, acá. El navegador busca en la biblioteca y devuelve lo que encontró.
// La clave la carga la dirección en el gestor de claves de Wix (ESDRAS_API_KEY); nunca está en el código ni llega al navegador.
// El gasto lo limita el saldo cargado en la cuenta. Sin clave o sin saldo, la página sigue con las preguntas preparadas.
import type { APIRoute } from "astro";
import Anthropic from "@anthropic-ai/sdk";
import { auth } from "@wix/essentials";
import { secrets } from "@wix/secrets";
import { HERRAMIENTAS } from "../../lib/esdrasHerramientas";
import { q as busca } from "../../lib/sem";

const getSecret = auth.elevate(secrets.getSecretValue);
const MODELO = "claude-haiku-5-5";
const VUELTAS = 6; // cuántas veces puede ir a buscar antes de responder
const POR_MINUTO = 20; // freno para robots: preguntas nuevas por minuto desde una misma conexión
const NOMBRES = new Set(HERRAMIENTAS.map((h) => h.name));

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const txt = (v: unknown, max: number) => (typeof v === "string" ? v : "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, max);

async function clave() {
  try { const r = await getSecret("ESDRAS_API_KEY"); const k = String((r && r.value) || "").trim(); return /^sk-ant-/.test(k) ? k : ""; } catch { return ""; }
}

// las instrucciones, con una copia en memoria por cinco minutos
let copia = { t: 0, x: "" };
async function guia() {
  if (copia.x && Date.now() - copia.t < 300_000) return copia.x;
  try { const x = txt(((await busca("EsdrasGuia").eq("_id", "guia").limit(1).find()).items[0] as { texto?: string })?.texto, 60_000); if (x) copia = { t: Date.now(), x }; } catch (e) { console.error("esdras guía", e); }
  return copia.x;
}

const visto = new Map<string, number[]>();
function muchas(request: Request) {
  const ip = request.headers.get("cf-connecting-ip") || (request.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  if (!ip) return false;
  const t = Date.now(), L = (visto.get(ip) || []).filter((x) => t - x < 60_000);
  if (visto.size > 5000) visto.clear();
  if (L.length >= POR_MINUTO) { visto.set(ip, L); return true; }
  L.push(t); visto.set(ip, L);
  return false;
}
// solo desde la propia web: que otra página no la use con el saldo de Habitat
function ajena(request: Request) {
  const o = request.headers.get("origin");
  if (!o) return true;
  try { return new URL(o).host !== (request.headers.get("x-forwarded-host") || request.headers.get("host") || new URL(request.url).host) && !/(^|\.)habitat-cfm\.org$/.test(new URL(o).hostname); } catch { return true; }
}

type Paso = { a?: unknown; r?: unknown };
// Arma la charla. Devuelve null si algo no cierra.
export function charla(x: Record<string, unknown>): Anthropic.MessageParam[] | null {
  const q = txt(x.q, 2000), mat = txt(x.mat, 45_000);
  if (!q) return null;
  const M: Anthropic.MessageParam[] = [];
  for (const h of (Array.isArray(x.hist) ? x.hist : []).slice(-6)) {
    const o = (h || {}) as Record<string, unknown>, role = o.role === "assistant" ? "assistant" as const : "user" as const, t = txt(o.content, 6000);
    if (!t || role !== (M.length % 2 ? "assistant" : "user")) continue;
    M.push({ role, content: t });
  }
  if (M.length % 2) M.pop();
  M.push({ role: "user", content: [{ type: "text", text: `MATERIAL\n${mat || "(vacío)"}\n\nPREGUNTA\n${q}` }] });
  const P = (Array.isArray(x.pasos) ? x.pasos : []) as Paso[];
  if (P.length > VUELTAS) return null;
  for (const p of P) {
    const a = (Array.isArray(p?.a) ? p.a : []) as Anthropic.ContentBlock[], r = (Array.isArray(p?.r) ? p.r : []) as { id?: unknown; t?: unknown }[];
    if (!a.every((b) => b && ["text", "thinking", "redacted_thinking"].includes(b.type) || b?.type === "tool_use" && NOMBRES.has(b.name))) return null;
    const u = a.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (!u.length || u.length > 8) return null;
    M.push({ role: "assistant", content: a as Anthropic.ContentBlockParam[] });
    M.push({ role: "user", content: u.map((b) => ({ type: "tool_result" as const, tool_use_id: b.id, content: txt(r.find((y) => y?.id === b.id)?.t, 24_000) || "Sin resultados." })) });
  }
  // lo ya leído se guarda un rato: la vuelta siguiente sale diez veces más barata
  const ult = M[M.length - 1].content as Anthropic.ContentBlockParam[];
  (ult[ult.length - 1] as Anthropic.TextBlockParam).cache_control = { type: "ephemeral" };
  return M;
}

// GET: si Esdras puede responder preguntas nuevas (hay clave). No dice nada más.
export const GET: APIRoute = async () => json({ listo: !!(await clave()) && !!(await guia()) });

// POST { q, mat, hist, pasos } → { texto } | { pide: [{ id, name, input }], a }
export const POST: APIRoute = async ({ request }) => {
  if (ajena(request)) return json({ motivo: "origen" }, 403);
  const crudo = await request.text().catch(() => "");
  if (!crudo || crudo.length > 260_000) return json({ motivo: "pedido" }, 400);
  let x: Record<string, unknown>;
  try { x = JSON.parse(crudo); } catch { return json({ motivo: "pedido" }, 400); }
  const M = charla(x || {});
  if (!M) return json({ motivo: "pedido" }, 400);
  const pasos = Array.isArray(x.pasos) ? x.pasos.length : 0;
  if (!pasos && muchas(request)) return json({ motivo: "despacio" }, 429);
  const key = await clave();
  if (!key) return json({ motivo: "sin_clave" }, 503);
  const GUIA = await guia();
  if (!GUIA) return json({ motivo: "sin_clave" }, 503); // sin sus instrucciones no contesta nada
  try {
    const r = await new Anthropic({ apiKey: key, timeout: 45_000, maxRetries: 1 }).messages.create({
      model: MODELO,
      max_tokens: 3000,
      output_config: { effort: "low" },
      system: [{ type: "text", text: GUIA, cache_control: { type: "ephemeral" } }],
      tools: HERRAMIENTAS as Anthropic.Tool[],
      tool_choice: { type: pasos >= VUELTAS ? "none" : "auto" },
      messages: M,
    });
    if (r.stop_reason === "refusal") return json({ texto: "Eso no lo puedo responder. ¿Miramos un pasaje juntos?" });
    const usos = r.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (r.stop_reason === "tool_use" && usos.length) return json({ pide: usos.map((u) => ({ id: u.id, name: u.name, input: u.input })), a: r.content });
    const texto = r.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("\n").trim();
    return texto ? json({ texto }) : json({ motivo: "vacio" }, 502);
  } catch (e) {
    const err = e as { status?: number; message?: string };
    console.error("esdras", err.status, String(err.message || "").slice(0, 200));
    if (err.status === 402 || /credit balance|billing/i.test(err.message || "")) return json({ motivo: "sin_saldo" }, 503);
    if (err.status === 401 || err.status === 403) return json({ motivo: "clave_mal" }, 503);
    return json({ motivo: err.status === 429 || err.status === 529 ? "ocupado" : "error" }, 502);
  }
};
