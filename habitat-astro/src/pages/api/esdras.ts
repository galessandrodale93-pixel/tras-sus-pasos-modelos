// Esdras, el guía de la biblioteca de estudio bíblico (Claude Haiku). Con cuenta, 20 preguntas cada 4 días; sin cuenta, 3 para probar (lib/esdrasTope).
// Las instrucciones son de Habitat y viven en una colección privada de Wix (EsdrasGuia); las herramientas, acá. El navegador busca en la biblioteca y devuelve lo que encontró.
// La clave la carga la dirección en el gestor de claves de Wix (ESDRAS_API_KEY); nunca está en el código ni llega al navegador.
// El gasto lo limita el saldo cargado en la cuenta. Sin clave o sin saldo, la página sigue con las preguntas preparadas.
import type { APIRoute } from "astro";
import Anthropic from "@anthropic-ai/sdk";
import { HERRAMIENTAS } from "../../lib/esdrasHerramientas";
import { ajena, clave, frenar, json } from "../../lib/esdrasBase";
import { q as busca } from "../../lib/sem";
import { anotar } from "../../lib/esdrasRegistro";
import { choco, empieza, estado, lleno, pasado, termina, uso } from "../../lib/esdrasTope";

const MODELO = "claude-haiku-5-5";
const VUELTAS = 6; // cuántas veces puede ir a buscar antes de responder
const POR_MINUTO = 20; // freno para robots: preguntas nuevas por minuto desde una misma conexión
const NOMBRES = new Set(HERRAMIENTAS.map((h) => h.name));

const txt = (v: unknown, max: number) => (typeof v === "string" ? v : "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, max);

// las instrucciones, con una copia en memoria por cinco minutos. «guia» vale siempre; «predica» se suma cuando preguntan desde Preacheroom
const copias: Record<string, { t: number; x: string }> = {};
async function guia(id: "guia" | "predica" = "guia") {
  const c = copias[id] || (copias[id] = { t: 0, x: "" });
  if (c.x && Date.now() - c.t < 300_000) return c.x;
  try { const x = txt(((await busca("EsdrasGuia").eq("_id", id).limit(1).find()).items[0] as { texto?: string })?.texto, 60_000); if (x) copias[id] = { t: Date.now(), x }; } catch (e) { console.error("esdras guía", e); }
  return copias[id].x;
}
// lo que la página de Preacheroom sabe buscar
const EN_PREDICA = new Set(["buscar_versiculos", "leer_pasaje", "palabra_original", "estudiar_versiculo"]);

const muchas = frenar(POR_MINUTO), vueltas = frenar(POR_MINUTO * VUELTAS);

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

// POST { q, mat, hist, pasos, modo: "predica" desde Preacheroom, ng: 1 si la persona eligió que no se guarde, ap: número del aparato } + x-habitat-auth si hay cuenta → { texto, quedan, vuelve, cuenta } | { motivo: "tope", vuelve, cuenta } | { pide: [{ id, name, input }], a }
export const POST: APIRoute = async ({ request }) => {
  if (ajena(request)) return json({ motivo: "origen" }, 403);
  const crudo = await request.text().catch(() => "");
  if (!crudo || crudo.length > 260_000) return json({ motivo: "pedido" }, 400);
  let x: Record<string, unknown>;
  try { x = JSON.parse(crudo); } catch { return json({ motivo: "pedido" }, 400); }
  const M = charla(x || {});
  if (!M) return json({ motivo: "pedido" }, 400);
  const pasos = Array.isArray(x.pasos) ? x.pasos.length : 0;
  if (pasos ? vueltas(request) : muchas(request)) return json({ motivo: "despacio" }, 429);
  const key = await clave();
  if (!key) return json({ motivo: "sin_clave" }, 503);
  const [GUIA, U] = await Promise.all([guia(), uso(request, x.ap, key)]);
  const predica = x.modo === "predica", MODO = predica ? await guia("predica") : "";
  if (!GUIA || predica && !MODO) return json({ motivo: "sin_clave" }, 503); // sin sus instrucciones no contesta nada
  if (lleno(U)) { if (!pasos) await choco(U!); return json({ motivo: "tope", ...estado(U) }, 429); }
  if (pasado(U)) return json({ motivo: "ocupado" }, 429);
  empieza(U);
  let lista = false; // respondida: recién ahí se descuenta la pregunta
  try {
    const r = await new Anthropic({ apiKey: key, timeout: 45_000, maxRetries: 1 }).messages.create({
      model: MODELO,
      max_tokens: 3000,
      output_config: { effort: "low" },
      system: predica ? [{ type: "text", text: GUIA }, { type: "text", text: MODO, cache_control: { type: "ephemeral" } }] : [{ type: "text", text: GUIA, cache_control: { type: "ephemeral" } }],
      tools: (predica ? HERRAMIENTAS.filter((h) => EN_PREDICA.has(h.name)) : HERRAMIENTAS) as Anthropic.Tool[],
      tool_choice: { type: pasos >= VUELTAS ? "none" : "auto" },
      messages: M,
    });
    if (r.stop_reason === "refusal") { lista = true; await termina(U, true); return json({ texto: "Eso no lo puedo responder. ¿Miramos un pasaje juntos?", ...estado(U) }); }
    const usos = r.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (r.stop_reason === "tool_use" && usos.length) return json({ pide: usos.map((u) => ({ id: u.id, name: u.name, input: u.input })), a: r.content });
    const texto = r.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("\n").trim();
    if (texto) { lista = true; await Promise.all([termina(U, true), x.ng ? 0 : anotar(txt(x.q, 2000), texto, Array.isArray(x.hist) && x.hist.length > 0)]); }
    return texto ? json({ texto, ...estado(U) }) : json({ motivo: "vacio" }, 502);
  } catch (e) {
    const err = e as { status?: number; message?: string };
    console.error("esdras", err.status, String(err.message || "").slice(0, 200));
    if (err.status === 402 || /credit balance|billing/i.test(err.message || "")) return json({ motivo: "sin_saldo" }, 503);
    if (err.status === 401 || err.status === 403) return json({ motivo: "clave_mal" }, 503);
    return json({ motivo: err.status === 429 || err.status === 529 ? "ocupado" : "error" }, 502);
  } finally { if (!lista) await termina(U, false); }
};
