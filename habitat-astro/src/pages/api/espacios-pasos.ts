// Everoom, Deeperoom, Preacheroom y Mi año: contador anónimo de visitas (assets/espacios-pasos.js). Una fila por visita en EspPasos, sin nombres, mails ni identificador del aparato.
// POST lo manda cada espacio. GET ?dias=1|7|30|0 [&equipo=1] es el panel «Visitas», solo para la dirección.
import type { APIRoute } from "astro";
import { q, guardar, todos, hoyAR } from "../../lib/sem";
import { correoEquipo } from "../../lib/cuenta";
import { ajena, frenar } from "../../lib/esdrasBase";

const COL = "EspPasos", ESP = ["everoom", "deeperoom", "preacheroom", "mianio"], AP = ["Android", "iPhone", "Otro celular", "Computadora"];
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const n = (v: unknown, max: number) => { const x = Number(v); return isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : 0; };
// Frenos por conexión, holgados para el wifi de una iglesia: avisos por minuto, y visitas nuevas por minuto y por hora. Una visita manda un aviso cada 5 segundos como mucho.
const avisos = frenar(1200), nuevas = frenar(120), porHora = frenar(600, 3600_000), LARGO = 3000, AVISOS = 1500;
type Fila = { _id: string; espacio?: string; orden?: number; fecha?: string; hora?: number; max?: number; pasos?: string; camino?: string; conCuenta?: boolean; aparato?: string; origen?: string; vuelve?: boolean; equipo?: boolean; segundos?: number };

export const POST: APIRoute = async ({ request }) => {
  if (request.headers.get("origin") && ajena(request)) return json({ error: "origen" }, 403);
  if (avisos(request)) return json({ error: "muchas" }, 429);
  let x: Record<string, unknown> = {};
  try { const t = await request.text(); if (t.length > LARGO) return json({ error: "largo" }, 413); x = JSON.parse(t); } catch { return json({ error: "datos" }, 400); }
  const id = String(x?.id || ""), t0 = Number(x?.t0), esp = String(x?.esp || "");
  if (!/^e[a-z0-9]{10,30}$/.test(id) || !ESP.includes(esp) || !(Math.abs(Date.now() - t0) < 864e5)) return json({ error: "visita" }, 400);
  if (Number(x.n) > AVISOS) return json({ error: "muchas" }, 429);
  const orden = n(x.n, 9999), ar = new Date(t0 - 3 * 3600e3), p: Record<string, number> = {}, cam = String(x.cam || ""), de = String(x.de || "");
  if (x.p && typeof x.p === "object") for (let k = 1; k <= 5; k++) { const t = (x.p as Record<string, unknown>)[k]; if (t != null) p[k] = n(t, 86400); }
  try {
    // los avisos pueden llegar desordenados: vale siempre el más nuevo
    const antes = (await q(COL).eq("_id", id).limit(1).find({ consistentRead: true } as any)).items[0] as Fila | undefined;
    if (antes && (antes.orden || 0) >= orden) return json({ ok: true });
    if (!antes && (nuevas(request) || porHora(request))) return json({ error: "muchas" }, 429);
    await guardar(COL, {
      _id: id, title: id.slice(-6), espacio: esp, orden, fecha: ar.toISOString().slice(0, 10), hora: ar.getUTCHours(), max: n(x.max, 5), pasos: JSON.stringify(p), camino: /^[a-z0-9>-]{0,1000}$/.test(cam) ? cam : "",
      conCuenta: x.cta === true, aparato: AP.includes(String(x.ap)) ? String(x.ap) : "", origen: /^[a-z]{2,20}$/.test(de) ? de : "", vuelve: x.vuelve === true, equipo: x.tester === true, segundos: n(x.seg, 86400),
    });
    return json({ ok: true });
  } catch (e) { console.error("espacios-pasos", e); return json({ error: "guardar" }, 500); }
};

async function direccion(request: Request) {
  const token = request.headers.get("x-habitat-auth"); if (!token) return false;
  const r = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: token } }); if (!r.ok) return false;
  const email = correoEquipo((await r.json()).member); if (!email) return false;
  return ((await q("TutTutores").eq("email", email).limit(1).find()).items[0] as { rol?: string } | undefined)?.rol === "director";
}
export const GET: APIRoute = async ({ request, url }) => {
  try {
    if (!(await direccion(request))) return json({ error: "Las visitas las ve la dirección." }, 403);
    const dias = n(url.searchParams.get("dias") ?? 7, 3650), equipo = url.searchParams.get("equipo") === "1";
    const desde = dias ? new Date(Date.parse(hoyAR() + "T12:00:00Z") - (dias - 1) * 864e5).toISOString().slice(0, 10) : "";
    const V = (await todos<Fila>(COL)).filter((v) => (equipo || !v.equipo) && String(v.fecha || "") >= desde);
    const J = (t?: string) => { try { return JSON.parse(t || "{}"); } catch { return {}; } };
    return json({ hoy: hoyAR(), actualizado: new Date().toISOString(), visitas: V.map((v) => ({ e: v.espacio, f: v.fecha || "", h: v.hora || 0, m: v.max || 0, p: J(v.pasos), c: v.camino ? v.camino.split(">") : [], k: !!v.conCuenta, a: v.aparato || "", o: v.origen || "", v: !!v.vuelve, s: v.segundos || 0 })) });
  } catch (e) { console.error("espacios-pasos GET", e); return json({ error: "No pudimos traer las visitas. Probá de nuevo." }, 500); }
};
