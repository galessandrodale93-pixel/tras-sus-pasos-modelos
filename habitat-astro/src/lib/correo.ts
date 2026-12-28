// Envío de mails del sitio por Wix. Los avisos de la edición automática de clases a Cris salen siempre por Gmail
// (cuenta habitat.coye@gmail.com) a través de un Apps Script publicado en esa cuenta, que solo le escribe a Cris.
// (TutConfig "gmailWebhook" = URL del script; la clave compartida es "cronKey").
import { auth, httpClient } from "@wix/essentials";
import { items } from "@wix/data";

const fetchAuth = auth.elevate(httpClient.fetchWithAuth);
const get = auth.elevate(items.get);
const WIX = "https://www.wixapis.com/email-transmissions/v1/email-transmissions/send";

type Transmision = { emailTransmission: { emailSubject: string; emailHtmlContent: string; senderName?: string; senderEmailAddress?: string; toRecipients: { emailAddress: string }[] } };

async function valor(id: string) {
  try { return String(((await get("TutConfig", id)) as { valor?: string } | null)?.valor || ""); } catch { return ""; }
}

// Gmail rompe los emojis (🎬, 🙌🏽) si van como caracteres: van como entidades HTML.
const entidades = (h: string) => h.replace(/[\u{10000}-\u{10FFFF}]/gu, (c) => "&#x" + c.codePointAt(0)!.toString(16) + ";");

async function porGmail(body: Transmision) {
  const hook = await valor("gmailWebhook");
  if (!hook) return null;
  const t = body.emailTransmission;
  const r = await fetch(hook, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ clave: await valor("cronKey"), to: t.toRecipients.map((x) => x.emailAddress), asunto: t.emailSubject, html: entidades(t.emailHtmlContent), nombre: t.senderName || "Habitat CFM" }),
    redirect: "follow",
  });
  let j: { ok?: boolean; error?: string } = {};
  try { j = JSON.parse(await r.text()); } catch { /* respuesta rara */ }
  return new Response(JSON.stringify({ via: "gmail", ...j }), { status: j.ok ? 200 : 502, headers: { "Content-Type": "application/json" } });
}

// Qué clase de mail es, por su asunto. Al tablero de envíos va solo esto: nunca el asunto, el nombre ni la dirección.
const CLASES: [RegExp, string][] = [
  [/cumple/i, "Cumpleaños"],
  [/libro/i, "Libro Asombro"],
  [/cuota|comprobante|finanzas|baja de/i, "Cuotas y comprobantes"],
  [/material de la clase|esta semana en habitat/i, "Material de las clases"],
  [/tomar lista|por marcar en la lista/i, "Asistencia"],
  [/intercesi|tu servicio en habitat/i, "Intercesión y servicio"],
  [/zarza/i, "Zarza"],
  [/sembrador|siembra|testimonio|tu historia/i, "Sembradores y testimonios"],
  [/para editar|clase editada|video subido|plazo de \d|edici[oó]n de videos|clases de esta semana/i, "Edición de clases"],
  [/reporte del juego/i, "Reportes del juego"],
  [/^kids & hero/i, "Kids & Hero"],
  [/enseñás en habitat|campus de habitat/i, "Profesores"],
  [/inscri|videollamada|curso|reuni[oó]n|entrevista|bienvenid/i, "Bienvenida al inscribirse"],
];
export const claseMail = (asunto: string) => CLASES.find(([r]) => r.test(asunto))?.[1] || "Otros avisos";

// Avisa al tablero de envíos (Glow, de Candlestick) que salió un mail, o que no pudo salir. La llave está en TutConfig "glowAviso".
// Si el tablero no contesta en dos segundos se sigue de largo: el mail ya salió y no depende de esto.
let llave = "", mirada = 0;
async function avisarGlow(que: string, ok: boolean) {
  try {
    if (Date.now() - mirada > 300000) { llave = (await valor("glowAviso")).trim(); mirada = Date.now(); }
    if (!llave) return;
    await fetch("https://candlestick-agentes.galessandrodale-93.workers.dev/glow-pub", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "mail", t: llave, que, ok }), signal: AbortSignal.timeout(2000) });
  } catch { /* el tablero no frena ningún mail */ }
}

/** Manda un mail. Los avisos de la edición a Cris (porGmailSolo = true) salen siempre por Gmail
 * (habitat.coye@gmail.com), sin pasar por Wix. El resto de los mails del sitio salen por Wix. */
export async function enviarTransmision(body: unknown, porGmailSolo = false): Promise<Response> {
  if (porGmailSolo) {
    const g = await porGmail(body as Transmision).catch((e) => { console.error("No salió por Gmail", e); return null; });
    return g || new Response(JSON.stringify({ via: "gmail", ok: false, error: "sin gmailWebhook o sin respuesta" }), { status: 502, headers: { "Content-Type": "application/json" } });
  }
  const r = await fetchAuth(WIX, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  await avisarGlow(claseMail((body as Transmision)?.emailTransmission?.emailSubject || ""), r.ok);
  return r;
}
