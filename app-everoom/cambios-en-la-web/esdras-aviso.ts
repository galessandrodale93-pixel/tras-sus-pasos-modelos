// Avisar de una respuesta de Esdras desde la app de Everoom (Google Play pide poder hacerlo sin salir de la app).
// Va en habitat-astro/src/pages/api/esdras-aviso.ts. Espera el sí de Gui para publicarse.
// POST { motivo, nota, q, r } → mail a la dirección. Sin nombre, cuenta ni conexión; tacha mails, enlaces y teléfonos.
import type { APIRoute } from "astro";
import { q, mandar, marco, p } from "../../lib/sem";
import { esc } from "../../lib/vol";
import { ajena, frenar, json } from "../../lib/esdrasBase";
import { tachar } from "../../lib/esdrasRegistro";

const MOTIVOS = ["Dice algo equivocado", "Me resultó ofensivo", "Otra cosa"];
const muchas = frenar(3);
const txt = (v: unknown, max: number) => tachar((typeof v === "string" ? v : "").replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").trim().slice(0, max));

export const POST: APIRoute = async ({ request }) => {
  if (ajena(request)) return json({ ok: false }, 403);
  if (muchas(request)) return json({ ok: false, motivo: "despacio" }, 429);
  const crudo = await request.text().catch(() => "");
  if (!crudo || crudo.length > 40_000) return json({ ok: false }, 400);
  let x: Record<string, unknown>;
  try { x = JSON.parse(crudo) || {}; } catch { return json({ ok: false }, 400); }
  if (!MOTIVOS.includes(String(x.motivo))) return json({ ok: false }, 400);
  const c = (await q("TutConfig").eq("_id", "remitente").limit(1).find()).items[0] as { valor?: string } | undefined;
  if (!c?.valor) return json({ ok: false }, 500);
  const pregunta = txt(x.q, 600), respuesta = txt(x.r, 6000), nota = txt(x.nota, 600);
  const html = marco("Everoom · Esdras", "Avisaron de una respuesta",
    p(`<b>${esc(String(x.motivo))}</b>`) + (nota ? p(esc(nota)) : "") + p(`<b>Pregunta:</b> ${esc(pregunta)}`) + p(`<b>Respuesta:</b> ${esc(respuesta).replace(/\n/g, "<br>")}`),
    `<a href="https://everoom.habitat-cfm.org" style="color:#b8904f">everoom.habitat-cfm.org</a>`);
  const r = await mandar(c.valor, "Everoom: avisaron de una respuesta de Esdras", html, c.valor, "Habitat CFM · Everoom");
  return json({ ok: r.ok }, r.ok ? 200 : 502);
};
