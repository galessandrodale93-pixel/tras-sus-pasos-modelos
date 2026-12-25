// Avisos de intercesión. Lo dispara GitHub Actions: a la noche (?cuando=noche, avisa al responsable de mañana)
// y a la mañana (?cuando=manana, al de hoy). Cada aviso sale una sola vez.
import type { APIRoute } from "astro";
import { q, hoyAR } from "../../lib/sem";
import { oracionAviso } from "../../lib/oracion";
import { resumen } from "../../lib/vigia";

export const GET: APIRoute = async ({ url }) => {
  try {
    const c = (await q("TutConfig").limit(80).find()).items as { _id: string; valor?: string }[];
    const C = Object.fromEntries(c.map((x) => [x._id, x.valor || ""]));
    const dry = url.searchParams.get("dry") === "1";
    if (dry && url.searchParams.get("k") !== C.cronKey) return new Response(JSON.stringify({ error: "no" }), { status: 401 });
    const cuando = url.searchParams.get("cuando") === "noche" ? "noche" : "manana";
    const r = await oracionAviso(cuando, hoyAR(), dry, C.remitente || "info@habitat-cfm.org");
    const t = r.turno as { ok?: boolean; sinEmail?: boolean } | undefined;
    const todo = { ok: true, cuando, enviados: t && !dry ? [{ status: t.ok ? 200 : 502, sinEmail: !!t.sinEmail }] : [], ...r };
    return new Response(JSON.stringify(dry ? todo : resumen(todo)), { headers: { "Content-Type": "application/json" } });
  } catch (e) { return new Response(JSON.stringify({ error: String((e as Error).message || e) }), { status: 500 }); }
};
