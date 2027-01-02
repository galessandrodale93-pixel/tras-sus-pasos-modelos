// «Iglesias»: lo único que hace esta ruta es pasarle el pedido a lib/iglesias.ts, que decide quién ve y quién hace.
// GET ?v=pagina|plan|charla|espacio&i=<enlace> · ?v=mia · ?v=equipo   ·   POST { a9: acción, i, … }
import type { APIRoute } from "astro";
import { No, hace, mira } from "../../lib/iglesias";
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const con = async (f: () => Promise<unknown>) => { try { return json(await f()); } catch (e) { if (e instanceof No) return json({ error: e.cod }, e.st); console.error("iglesia", String((e as Error)?.message || "").slice(0, 200)); return json({ error: "servidor" }, 500); } };
export const GET: APIRoute = ({ request }) => con(() => mira(request, new URL(request.url)));
export const POST: APIRoute = ({ request }) => con(() => hace(request));
