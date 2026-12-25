// POST: el vigía avisa que algo dejó de andar (o que volvió) y sale un mail a la dirección.
// GET: el estado de todo, para la página estado.html (solo dirección).
import type { APIRoute } from "astro";
import { q, guardar, mandar, marco } from "../../lib/sem";
import { esc } from "../../lib/vol";
import { correoEquipo } from "../../lib/cuenta";
import { VIGIA, abrir } from "../../lib/vigia";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const cfg = async (id: string) => ((await q("TutConfig").eq("_id", id).limit(1).find()).items[0] as { valor?: string } | undefined)?.valor || "";

export const POST: APIRoute = async ({ request }) => {
  try {
    const texto = (await request.text()).slice(0, 12000), r = await fetch(VIGIA + "/llave", { signal: AbortSignal.timeout(10000) });
    if (!r.ok) return json({ error: "llave" }, 503);
    const d = await abrir(texto, await r.json());
    if (!d || d.l[0] === "@copia") return json({ error: "no" }, 403);
    if (!d.l.length) return json({ ok: true });
    // Cada pedido sirve una sola vez.
    if (+(await cfg("vigiaUltimo")) >= d.t) return json({ ok: true, repetido: true });
    const rem = (await cfg("remitente")) || "info@habitat-cfm.org", para = ((await cfg("vigiaMail")) || rem).split(/[,;\s]+/).filter((x) => /@/.test(x)).slice(0, 5);
    const cuerpo = `<ul style="font:16px/1.6 Arial;padding-left:18px;margin:0 0 14px">${d.l.map((x) => `<li style="margin:0 0 8px">${esc(x)}</li>`).join("")}</ul>`;
    const prueba = d.l.every((x) => x.startsWith("Prueba:")), vuelve = d.l.every((x) => /volvió a/.test(x)), T = prueba ? "Control de los sistemas prendido" : vuelve ? "Volvió a andar" : "Algo dejó de andar", R = [];
    for (const m of para) R.push(await mandar(m, "Habitat: " + T.charAt(0).toLowerCase() + T.slice(1), marco("Habitat · Estado de los sistemas", T, cuerpo, `<a href="https://www.habitat-cfm.org/estado.html" style="color:#b8904f">Ver el estado de todo</a>`), rem, "Habitat CFM · Sistemas"));
    if (!R.some((x) => x.ok)) return json({ error: "mail" }, 502);
    await guardar("TutConfig", { _id: "vigiaUltimo", title: "Último aviso del estado de los sistemas", valor: String(d.t) });
    return json({ ok: true });
  } catch (e) { console.error("vigia", e); return json({ error: "no" }, 500); }
};

export const GET: APIRoute = async ({ request }) => {
  try {
    const token = request.headers.get("x-habitat-auth"); if (!token) return json({ error: "Entrá con tu cuenta de Habitat.", sesion: true }, 401);
    const mr = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: token } });
    if (!mr.ok) return json({ error: "Tu sesión venció. Volvé a ingresar.", sesion: true }, 401);
    const email = correoEquipo((await mr.json()).member), me = email ? ((await q("TutTutores").eq("email", email).limit(1).find()).items[0] as { rol?: string } | undefined) : undefined;
    if (me?.rol !== "director") return json({ error: "Esta página es solo para la dirección.", no: true }, 403);
    const r = await fetch(VIGIA + "/estado", { signal: AbortSignal.timeout(12000) });
    return r.ok ? json(await r.json()) : json({ error: "El vigía no está contestando.", caido: true }, 502);
  } catch (e) { console.error("vigia", e); return json({ error: "El vigía no está contestando.", caido: true }, 502); }
};
