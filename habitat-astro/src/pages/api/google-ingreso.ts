// Ingreso con Google con la credencial de Habitat, para que la pantalla de Google nombre a Habitat y no a Wix.
// GET → { on, id }: si está prendido y el ID de cliente (público). assets/auth.js lo consulta; apagado o sin respuesta, usa el ingreso de Wix de siempre.
// POST { code, v } → { s } (pase de Wix de un solo uso, 5 minutos; el navegador lo cambia por la sesión como en el ingreso con mail)
//                  → { wix: 1 } sigue el ingreso de Wix; con «siempre», porque a esa cuenta le corresponde (el dispositivo lo recuerda) · { error }
// Se prende y se apaga sin publicar: TutConfig «googleIngreso», valor {"on":true} o {"on":false,"prueba":["mail@…"]} (apagado para todos menos esos mails).
// GET ?control=1 → solo apagado y con "control":true en esa fila: dice si responden el secreto, Google, la búsqueda de cuentas y el pase de Wix. Nunca entra a una cuenta.
// Cada ingreso suma uno en TutConfig «googleIngreso-<cómo terminó>», sin nombre ni mail: así se ve si funciona.
// El secreto está solo en el gestor de secretos de Wix: GOOGLE_INGRESO_SECRETO.
import type { APIRoute } from "astro";
import { auth, httpClient } from "@wix/essentials";
import { secrets } from "@wix/secrets";
import { q, save } from "../../lib/sem";
import { figuraEnEquipo } from "../../lib/cuenta";
import { NoVale, canje, nonceDe, persona } from "../../lib/googleId";

export const CLIENTE = "31394271573-qranf39dgc8qh16kikin8h0tujpvrn89.apps.googleusercontent.com", VUELTA = "https://www.habitat-cfm.org/ingresar.html";
const W = "https://www.wixapis.com", fetchAuth = auth.elevate(httpClient.fetchWithAuth), getSecret = auth.elevate(secrets.getSecretValue);
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const LISTO = /^[\w-]+\.apps\.googleusercontent\.com$/.test(CLIENTE);

async function config(): Promise<{ on: boolean; prueba: string[]; control?: boolean }> {
  try {
    const r = (await q("TutConfig").eq("_id", "googleIngreso").limit(1).find()).items[0] as { valor?: string } | undefined, c = JSON.parse(r?.valor || "{}");
    return { on: c.on === true, control: c.control === true, prueba: Array.isArray(c.prueba) ? c.prueba.map((x: unknown) => String(x).toLowerCase()) : [] };
  } catch { return { on: false, prueba: [] }; }
}
const manda = async (ruta: string, body: unknown) => {
  const r = await fetchAuth(W + ruta, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(ruta.split("/").slice(-2).join("/") + " " + r.status);
  return r.json();
};
type Pase = { sessionToken?: string; identity?: { id?: string; createdDate?: string; email?: { address?: string }; status?: { name?: string; reasons?: string[] }; factors?: unknown[] } };
type Socio = { id: string; loginEmail?: string; loginEmailVerified?: boolean; status?: string };
/** La cuenta de Habitat con ese mail. El filtro de Wix no distingue mayúsculas; acá se compara entero. */
async function cuenta(email: string): Promise<Socio | undefined> {
  const L = ((await manda("/members/v1/members/query", { query: { filter: { loginEmail: email }, paging: { limit: 5 } }, fieldsets: ["FULL"] })).members || []) as Socio[];
  return L.find((m) => String(m.loginEmail || "").toLowerCase() === email);
}

async function anota(como: string) {
  try {
    const _id = "googleIngreso-" + como.replace(/[^\w]+/g, "-").slice(0, 60), v = JSON.parse(((await q("TutConfig").eq("_id", _id).limit(1).find()).items[0] as { valor?: string } | undefined)?.valor || "{}");
    await save("TutConfig", { _id, valor: JSON.stringify({ n: (Number(v.n) || 0) + 1, ultima: new Date().toISOString() }) });
  } catch { /* el conteo nunca frena un ingreso */ }
}
async function control() {
  const prueba = async (f: () => Promise<unknown>) => { try { return String(await f()); } catch (e) { return String((e as Error)?.message || e).slice(0, 80); } };
  // un mail inválido a propósito: Wix lo rechaza sin crear ni abrir nada. Con permiso contesta que el dato está mal; sin permiso, que no puede
  const pase = (f: typeof fetchAuth) => prueba(async () => (await f(W + "/_api/iam/authentication/v2/sign-on", { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"loginId":{"email":"control-sin-arroba"}}' })).status);
  const secreto = await getSecret("GOOGLE_INGRESO_SECRETO").then((r) => r?.value || "", () => "");
  const [google, cuentas, conPermiso, sinPermiso] = await Promise.all([
    prueba(() => canje("4/0control-codigo-falso", "c".repeat(64), CLIENTE, secreto, VUELTA)), prueba(async () => ((await cuenta("control@habitat-cfm.org")) ? "está" : "responde")), pase(fetchAuth), pase(httpClient.fetchWithAuth as typeof fetchAuth),
  ]);
  return { secreto: !!secreto, google, cuentas, conPermiso, sinPermiso };
}

export const GET: APIRoute = async ({ url }) => {
  const c = await config();
  if (!c.on && c.control && url?.searchParams.get("control") === "1") return json(await control());
  return json({ on: LISTO && c.on, id: LISTO ? CLIENTE : "" });
};

export const POST: APIRoute = async ({ request }) => {
  const r = await entra(request);
  if (r.como) await anota(r.como);
  return json(r.b, r.status);
};
type Fin = { b: unknown; status?: number; como?: string };
async function entra(request: Request): Promise<Fin> {
  const o = request.headers.get("origin");
  if (o && o !== "https://www.habitat-cfm.org") return { b: { error: "origen" }, status: 403 };
  let x: Record<string, unknown> = {};
  try { x = JSON.parse((await request.text()).slice(0, 4000)) || {}; } catch { return { b: { error: "datos" }, status: 400 }; }
  const code = String(x.code || ""), v = String(x.v || "");
  if (!/^[\w\-./~%]{10,1500}$/.test(code) || !/^[\w-]{43,128}$/.test(v)) return { b: { error: "datos" }, status: 400 };
  try {
    const c = await config();
    if (!LISTO || (!c.on && !c.prueba.length)) return { b: { wix: 1 } };
    const secreto = (await getSecret("GOOGLE_INGRESO_SECRETO"))?.value || "";
    if (!secreto) throw new Error("falta el secreto");
    const p = await persona(await canje(code, v, CLIENTE, secreto, VUELTA), CLIENTE, await nonceDe(v));
    if (!c.on && !c.prueba.includes(p.email)) return { b: { wix: 1 } };
    const m = await cuenta(p.email);
    // Siguen por Wix, como hasta ahora: una cuenta con el mail sin confirmar (pudo crearla otra persona con una contraseña suya),
    // una que no está activa, y una casilla que Google no administra si ya tiene cuenta o figura en el equipo.
    if (m ? m.loginEmailVerified !== true || (m.status && m.status !== "APPROVED") || !p.propio : !p.propio && (await figuraEnEquipo(p.email))) return { b: { wix: 1, siempre: 1 }, como: "le toca Wix" };
    const pase = async (email: string, mas: object) => (await manda("/_api/iam/authentication/v2/sign-on", { loginId: { email }, mergeExistingContact: true, verifyEmail: false, ...mas })) as Pase;
    const suya = (r: Pase) => !!r.sessionToken && String(r.identity?.email?.address || "").toLowerCase() === p.email;
    const noCierra = () => { console.error("google-ingreso: la cuenta no coincide"); return { b: { wix: 1, siempre: 1 }, como: "no coincide" }; };
    if (m) {
      // ya tiene cuenta: no se le toca el perfil, y el pase tiene que ser de esa misma
      const r = await pase(m.loginEmail || p.email, {});
      return suya(r) && r.identity?.id === m.id && r.identity?.status?.name === "ACTIVE" ? { b: { s: r.sessionToken, nueva: false }, como: "entro" } : noCierra();
    }
    // Cuenta nueva, en dos pasos. El primero no confirma el mail: si resulta que la cuenta ya existía (otra persona pudo registrarla con una contraseña
    // suya y la búsqueda todavía no la mostraba), se sigue por Wix sin haberla confirmado. Recién con la cuenta vacía y del momento se da el mail por confirmado.
    const perfil = { ...(p.nombre ? { firstName: p.nombre, nickname: [p.nombre, p.apellido].filter(Boolean).join(" ") } : {}), ...(p.apellido ? { lastName: p.apellido } : {}), ...(p.foto ? { picture: p.foto } : {}) };
    const a = await pase(p.email, {}), i = a.identity || {}, espera = (i.status?.reasons || []).every((x) => x === "PENDING_EMAIL_VERIFICATION_REQUIRED");
    if (!suya(a) || !i.id || (i.factors || []).length || !(Math.abs(Date.now() - Date.parse(i.createdDate || "")) < 6e4) || (i.status?.name !== "ACTIVE" && !(i.status?.name === "PENDING" && espera))) return noCierra();
    const b = await pase(p.email, { verifyEmail: true, profile: perfil });
    return suya(b) && b.identity?.id === i.id && !(b.identity?.factors || []).length && b.identity?.status?.name === "ACTIVE" ? { b: { s: b.sessionToken, nueva: true }, como: "entro cuenta nueva" } : noCierra();
  } catch (e) {
    if (e instanceof NoVale) { console.warn("google-ingreso", e.message); return { b: { error: "google", wix: 1 }, status: 401, como: "google " + e.message }; }
    console.error("google-ingreso", String((e as Error)?.message || e).slice(0, 200));
    return { b: { wix: 1 }, como: "falla " + String((e as Error)?.message || "").slice(0, 40) };
  }
}
