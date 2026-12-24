// Los links de siempre (/material/<guía>.pdf, también los que ya se mandaron por mail) siguen andando: llevan a la página que pide ingresar.
import type { APIRoute } from "astro";
import { GUIAS } from "../../lib/guias";

export const GET: APIRoute = async ({ params }) => {
  const f = String(params.f || "").replace(/\.pdf$/i, "");
  return new Response(null, { status: 302, headers: { Location: Object.hasOwn(GUIAS, f) ? "/guia.html?f=" + f : "/campus.html", "Cache-Control": "no-store" } });
};
