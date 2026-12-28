// La página que abre el QR de un devocional de iglesia (Preacheroom). Pública, sin buscadores y sin nada de Habitat: es de esa iglesia.
import type { APIRoute } from "astro";
import { q } from "../../lib/sem";
import { COL, noEsta, pagina, type Devo } from "../../lib/devIglesia";

const html = (b: string, status = 200) => new Response(b, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" } });

export const GET: APIRoute = async ({ params }) => {
  const id = String(params.id || "").toLowerCase();
  if (!/^[a-z0-9]{9}$/.test(id)) return html(noEsta(), 404);
  const f = (await q(COL).eq("_id", id).limit(1).find()).items[0] as Devo | undefined;
  return f ? html(pagina(f)) : html(noEsta(), 404);
};
