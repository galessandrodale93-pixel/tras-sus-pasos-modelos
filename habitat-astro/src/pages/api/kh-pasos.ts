// Kids & Hero: contador anónimo de pasos (assets/pasos.js). Una fila por visita en KhPasos, sin nombres, mails ni identificador del aparato.
// El panel «Juego» lo lee desde /api/kh-stats?vista=pasos (solo la dirección).
import type { APIRoute } from "astro";
import { q, guardar } from "../../lib/sem";

const COL = "KhPasos";
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const s = (v: unknown, max = 40) => (typeof v === "string" ? v : "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, max);
// el recorrido por las pantallas (palabras fijas separadas por «>»)
const s2 = (v: unknown) => (typeof v === "string" ? v.slice(0, 520) : "");
const n = (v: unknown, max: number) => { const x = Number(v); return isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : 0; };

export const POST: APIRoute = async ({ request }) => {
  let x: Record<string, unknown> = {};
  try { x = JSON.parse((await request.text()).slice(0, 3000)); } catch { return json({ error: "datos" }, 400); }
  const id = s(x.id, 40), t0 = Number(x.t0);
  if (!/^v[a-z0-9]{10,30}$/.test(id) || !(Math.abs(Date.now() - t0) < 864e5)) return json({ error: "visita" }, 400);
  const orden = n(x.n, 9999), ar = new Date(t0 - 3 * 3600e3), p: Record<string, number> = {};
  if (x.p && typeof x.p === "object") for (let k = 1; k <= 10; k++) { const t = (x.p as Record<string, unknown>)[k]; if (t != null) p[k] = n(t, 86400); }
  try {
    // los avisos pueden llegar desordenados: vale siempre el más nuevo
    const antes = (await q(COL).eq("_id", id).limit(1).find({ consistentRead: true } as any)).items[0] as { orden?: number } | undefined;
    if (antes && (antes.orden || 0) >= orden) return json({ ok: true });
    await guardar(COL, {
      _id: id, title: id.slice(-6), orden, fecha: ar.toISOString().slice(0, 10), hora: ar.getUTCHours(), max: n(x.max, 10), pasos: JSON.stringify(p), pct: n(x.pct, 100),
      rama: x.rama === "hero" ? "hero" : x.rama === "kids" ? "kids" : "", baja: x.baja === true, falla: s(x.err, 90), camino: /^[a-z>-]*$/.test(String(x.cam || "")) ? s2(x.cam) : "", aparato: s(x.ap, 20), origen: s(x.de, 20),
      dentroDeApp: x.app === true, vuelve: x.vuelve === true, tester: x.tester === true, segundos: n(x.seg, 86400), acostado: x.acostado === true,
    });
    return json({ ok: true });
  } catch (e) { console.error("kh-pasos", e); return json({ error: "guardar" }, 500); }
};
