// Copia de seguridad de los datos de Habitat. La pide el vigía (tools/vigia) con su firma.
// Cada colección sale ya cifrada con la llave pública: ni el vigía ni quien la guarda la pueden leer.
import type { APIRoute } from "astro";
import { auth, httpClient } from "@wix/essentials";
import { items } from "@wix/data";
import { VIGIA, abrir } from "../../lib/vigia";
import { sella } from "../../lib/copia.js";

const q = auth.elevate(items.query), con = auth.elevate(httpClient.fetchWithAuth), W = "https://www.wixapis.com";
const no = (e: string, st: number) => new Response(JSON.stringify({ error: e }), { status: st, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
async function colecciones() {
  const L: { id: string; collectionType?: string }[] = [];
  for (let o = 0; o < 1000; o += 100) { const r = await con(`${W}/wix-data/v2/collections?paging.limit=100&paging.offset=${o}`); if (!r.ok) throw new Error("colecciones " + r.status); const j = (await r.json()) as { collections?: typeof L }; L.push(...(j.collections || [])); if ((j.collections || []).length < 100) break; }
  return L.filter((c) => c.collectionType === "NATIVE").map((c) => c.id);
}
async function fichas(col: string) {
  const L: unknown[] = []; let r = await q(col).ascending("_id").limit(1000).find({ consistentRead: true } as never); L.push(...r.items);
  while (r.hasNext()) { r = await r.next(); L.push(...r.items); } return L;
}
// Las cuentas (quién es cada miembro) viven aparte de las colecciones. Las contraseñas las guarda Wix y no se pueden copiar.
async function miembros() {
  const L: unknown[] = [];
  for (let o = 0; ; o += 100) { const r = await con(`${W}/members/v1/members?fieldsets=FULL&paging.limit=100&paging.offset=${o}`); if (!r.ok) throw new Error("miembros " + r.status); const m = ((await r.json()) as { members?: unknown[] }).members || []; L.push(...m); if (m.length < 100) return L; }
}
export const POST: APIRoute = async ({ request }) => {
  try {
    const k = await fetch(VIGIA + "/llave", { signal: AbortSignal.timeout(10000) }); if (!k.ok) return no("llave", 503);
    const d = await abrir((await request.text()).slice(0, 4000), await k.json()); if (!d || d.l[0] !== "@copia" || d.l.length !== 2) return no("no", 403);
    const que = d.l[1], C = await colecciones();
    if (que === "lista") return new Response(JSON.stringify({ l: [...C, "(miembros)"] }), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    if (que !== "(miembros)" && !C.includes(que)) return no("pieza", 404);
    const F = que === "(miembros)" ? await miembros() : await fichas(que);
    return new Response(await sella([JSON.stringify(["coleccion", que, Date.now()]), ...F.map((x) => JSON.stringify(["i", x]))], { p: que, filas: F.length, cuenta: { [que]: F.length } }), { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } });
  } catch (e) { console.error("copia", (e as Error).message); return no("no", 500); }
};
