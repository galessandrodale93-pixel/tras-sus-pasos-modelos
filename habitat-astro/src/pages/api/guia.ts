// Guías del alumno y tutoriales del equipo, con cuenta. Los tutoriales piden ser del equipo. POST {f} con la sesión: revisa que sea alumno (sin el acceso en pausa) o del equipo y devuelve un link
// que vale 10 minutos. GET ?f&t entrega el PDF con ese link.
import type { APIRoute } from "astro";
import { emailDe, json, q } from "../../lib/profe";
import { bloqueoDe } from "../../lib/bloqueo";
import { secreto } from "../../lib/pagoCuota";
import { GUIAS } from "../../lib/guias";
import { TUTORIALES, tutorialPdf } from "../../lib/tutoriales";

const PDFS = { ...GUIAS, ...TUTORIALES };

const firma = async (f: string, exp: number) => {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(await secreto()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const d = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode("guia|" + f + "|" + exp));
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("");
};
const uno = async (col: string, email: string) =>
  ((await q(col).contains("email", email).limit(5).find()).items as { _id: string; email?: string; activo?: unknown; alumnoId?: string }[])
    .find((x) => String(x.email || "").toLowerCase().split(/[,;\s]+/).includes(email) && x.activo !== false && x.activo !== "no");

export const POST: APIRoute = async ({ request }) => {
  try {
    const b = (await request.json().catch(() => ({}))) as { f?: unknown };
    const f = typeof b.f === "string" ? b.f : "";
    if (!Object.hasOwn(PDFS, f)) return json({ error: "no existe" }, 404);
    const { email } = await emailDe(request);
    if (!email) return json({ error: "ingresar" }, 401);
    const tutorial = Object.hasOwn(TUTORIALES, f);
    const [al, tu, pr, vo, de, mu] = await Promise.all(["TutAlumnos", "TutTutores", "Profes", "VolVoluntarios", "FinDebi", "ZarMusicos"].map((c) => uno(c, email).catch(() => undefined)));
    if (tutorial && !tu && !pr && !vo && !mu) return json({ error: "sin acceso" }, 403);
    if (!tutorial && !tu && !pr && !vo) {
      const alumno = al || (de && de.alumnoId ? { _id: de.alumnoId, email } : undefined);
      if (!alumno) return json({ error: "sin acceso" }, 403);
      if ((await bloqueoDe(alumno).catch(() => ({ bloqueado: false }))).bloqueado) return json({ error: "bloqueado" }, 402);
    }
    // si el servidor no puede leer el archivo cifrado, lo abre el navegador de quien ya demostró ser del equipo
    if (tutorial && !(await tutorialPdf(f, new URL(request.url).origin))) return json({ bin: "/eq/" + TUTORIALES[f][0] + ".bin", clave: TUTORIALES[f][1] });
    const exp = Date.now() + 6e5;
    return json({ url: "/api/guia?f=" + f + "&t=" + exp + "." + (await firma(f, exp)) });
  } catch (e) {
    console.error("guia", e);
    return json({ error: "error" }, 500);
  }
};

export const GET: APIRoute = async ({ url }) => {
  const f = url.searchParams.get("f") || "", [e, s] = (url.searchParams.get("t") || "").split(".");
  if (!Object.hasOwn(PDFS, f)) return new Response("No existe", { status: 404 });
  if (!(+e > Date.now()) || +e > Date.now() + 7e5 || s !== (await firma(f, +e))) return new Response(null, { status: 302, headers: { Location: "/guia.html?" + (Object.hasOwn(TUTORIALES, f) ? "t=1&" : "") + "f=" + f } });
  const pdf = Object.hasOwn(TUTORIALES, f) ? await tutorialPdf(f, url.origin) : Uint8Array.from(atob((await GUIAS[f]()).default), (c) => c.charCodeAt(0));
  if (!pdf) return new Response("No pudimos abrir el tutorial. Probá de nuevo en un rato.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(pdf, { headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="' + f + '.pdf"', "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
};
