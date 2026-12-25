// Pestaña WhatsApp (solo quienes están en TutTutores). POST → un pase para abrir la bandeja de Habitat.
import type { APIRoute } from "astro";
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { clave, pase } from "../../lib/wsp";
import { correoEquipo } from "../../lib/cuenta";

const q = auth.elevate(items.query);
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const DICE: Record<string, string> = {
  clave: "La clave de Candlestick no es válida. La dirección tiene que revisarla.",
  acceso_pausado: "Tu acceso al WhatsApp está en pausa. Hablá con la dirección.",
  permiso: "La clave no tiene permiso para abrir la plataforma.", sin_permiso: "La clave no tiene permiso para abrir la plataforma.",
  solo_cliente: "La clave tiene que crearse dentro del espacio de Habitat.",
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const token = request.headers.get("x-habitat-auth"); if (!token) return json({ error: "Entrá con tu cuenta de Habitat.", sesion: true }, 401);
    const mr = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: token } });
    if (!mr.ok) return json({ error: "Tu sesión venció. Volvé a ingresar.", sesion: true }, 401);
    const email = correoEquipo((await mr.json()).member);
    const me = email ? ((await q("TutTutores").eq("email", email).limit(1).find()).items[0] as { title?: string; rol?: string } | undefined) : undefined;
    if (!me) return json({ error: "El WhatsApp de Habitat es solo para los tutores.", no: true }, 403);
    const dir = me.rol === "director", k = await clave();
    if (!k) return json({ falta: true, director: dir });
    const r = await pase(k, email, String(me.title || "Tutor").slice(0, 40), dir);
    return r.url ? json({ url: r.url }) : json({ error: DICE[r.error || ""] || "No pudimos abrir los mensajes. Probá de nuevo en un minuto." }, 502);
  } catch (e) { console.error("whatsapp", e); return json({ error: "No pudimos abrir los mensajes. Probá de nuevo en un minuto." }, 502); }
};
