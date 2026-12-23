// WhatsApp de Habitat: la bandeja es la plataforma de Candlestick, incrustada en la web.
// La clave la carga la dirección en el gestor de claves de Wix (CANDLESTICK_CLAVE); nunca está en el código ni llega al navegador.
import { auth } from "@wix/essentials";
import { secrets } from "@wix/secrets";

const getSecret = auth.elevate(secrets.getSecretValue);
const CASA = "https://candlestick-agentes.galessandrodale-93.workers.dev";

export async function clave() { try { const r = await getSecret("CANDLESTICK_CLAVE"); return String((r && r.value) || "").trim(); } catch { return ""; } }

// Pide un pase para una persona: sirve una vez y dura un minuto.
export async function pase(k: string, correo: string, nombre: string, director: boolean): Promise<{ url?: string; error?: string }> {
  const r = await fetch(CASA + "/api/sesion", { method: "POST", headers: { Authorization: "Bearer " + k, "Content-Type": "application/json" }, body: JSON.stringify({ correo, nombre, roles: director ? ["Administrador"] : ["Atención"] }), signal: AbortSignal.timeout(12000) });
  const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
  if (r.ok && typeof j.url === "string" && j.url.startsWith(CASA + "/app/")) return { url: j.url };
  console.error("whatsapp", r.status, j.error || "");
  return { error: j.error || (r.status === 403 ? "permiso" : "falla") };
}
