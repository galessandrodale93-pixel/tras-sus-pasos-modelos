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

/** Manda un mail. Los avisos de la edición a Cris (porGmailSolo = true) salen siempre por Gmail
 * (habitat.coye@gmail.com), sin pasar por Wix. El resto de los mails del sitio salen por Wix. */
export async function enviarTransmision(body: unknown, porGmailSolo = false): Promise<Response> {
  if (porGmailSolo) {
    const g = await porGmail(body as Transmision).catch((e) => { console.error("No salió por Gmail", e); return null; });
    return g || new Response(JSON.stringify({ via: "gmail", ok: false, error: "sin gmailWebhook o sin respuesta" }), { status: 502, headers: { "Content-Type": "application/json" } });
  }
  return fetchAuth(WIX, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}
