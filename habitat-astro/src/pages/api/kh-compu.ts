// Kids & Hero · El juego de la compu (versión Unreal) conectado con la cuenta de Habitat.
// El juego no ve la contraseña ni la sesión de Wix: abre habitat-cfm.org/compu.html#n=<número de un solo uso>,
// la persona entra con su cuenta y toca «Conectar el juego»; el juego pregunta hasta que esté listo y recibe una llave
// propia de esa compu. La llave se guarda acá como huella (SHA-256) y se puede desconectar; solo durante los 5 minutos
// siguientes a la entrega queda también junto al número, por si el juego tiene que volver a pedirla.
// Colección KhCompu (solo administrador): «n-<huella del número>» mientras espera (10 minutos, un solo uso) y
// «t-<huella de la llave>» por cada compu conectada.
//
// POST { k:'vincular', n }   (la página, con x-habitat-auth del socio)  → { ok, email }
// GET  ?n=<número>            (el juego)                                 → { listo:false } o { listo:true, llave, socio, email } (la misma, hasta 5 minutos)
// GET  ?que=ingreso          (el juego)  → { google:true, facebook } según lo que esté activado en el panel de Wix
// POST { k:'entrar', email, clave }  (el juego: ingresar con mail y contraseña sin salir del programa)
//      → { listo:true, llave, socio, email } o { error, msg }. La contraseña va directo a Wix por una conexión cifrada:
//      acá no se guarda ni se anota. Con 8 intentos fallidos en 15 minutos para el mismo mail, hay que esperar.
//      Con «personaje» (rama, apodo, edad y avatar en base64, lo que se jugó sin cuenta), se crea en la misma cuenta y vuelve
//      «perfil»; si la cuenta ya tenía uno de esa rama no se crea otro: el juego pregunta con cuál sigue. «vincular» también lo acepta.
// POST { k:'registrar', email, clave }  (crear la cuenta desde el juego)  → lo mismo que «entrar»
// POST { k:'recuperar', email }           (olvidé la contraseña)            → { ok:true, msg }: Wix manda el mail con el enlace
// POST { k:'quien' }          (el juego, con x-kh-compu: <llave>)        → { socio, email }
// POST { k:'desconectar' }    (el juego, con x-kh-compu: <llave>)        → { ok }
// POST { k:'crear', n, rama, apodo, edad, avatar } (la página, con x-habitat-auth, después de vincular) → { ok, perfil }
//      El personaje nuevo de la compu se crea con la sesión del socio, así es suyo y aparece en la web (el GET ?n= lo devuelve).
// POST { k:'perfiles' }                (el juego, con llave) → { perfiles: [{ id, apodo, rama, edad, nivel, puntos, etapas, avatar, upd }] }
// POST { k:'bajar', perfil }           (el juego, con llave) → { id, apodo, rama, edad, avatar, estado, upd }
// POST { k:'subir', perfil, base, estado, avatar, puntos, etapas, medallas, nivel, horas, campus, forzar? }
//      (el juego, con llave) → { ok, upd } o { error:'cambio', upd } si la web lo cambió después de «base».
//      Solo los personajes de la cuenta de esa compu; se escribe con un parche que no toca al dueño.
import type { APIRoute } from "astro";
import { auth, httpClient } from "@wix/essentials";
import { items } from "@wix/data";
import { compuDe, huella } from "../../lib/khCompu";
import { figuraEnEquipo, sinVerificar } from "../../lib/cuenta";

const q = auth.elevate(items.query);
const save = auth.elevate(items.save);
const rem = auth.elevate(items.remove);
const fetchAuth = auth.elevate(httpClient.fetchWithAuth);
const ID = /^[a-zA-Z0-9-]{8,60}$/;
const MAX_PERFILES = 12;
const COL = "KhCompu";
const VENCE = 10 * 60e3;
const REPITE = 5 * 60e3;
const N = /^[a-f0-9]{32}$/;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, x-habitat-auth, x-kh-compu" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS } });
const uno = async (id: string) => ((await q(COL).eq("_id", id).limit(1).find()).items[0] || null) as Record<string, any> | null;
const azar = (bytes: number) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");

const isoDe = (d: unknown) => { const t = d instanceof Date ? d.getTime() : Date.parse(String(d || "")); return isFinite(t) ? new Date(t).toISOString() : ""; };
const txt = (v: unknown, n: number) => String(v == null ? "" : v).slice(0, n);
const num = (v: unknown) => { const x = Number(v); return isFinite(x) ? Math.max(0, Math.round(x * 10) / 10) : 0; };

/** El personaje, solo si es de ese socio */
async function perfilDe(id: string, socio: string) {
  if (!ID.test(id)) return null;
  const pf = ((await q("Perfiles").eq("_id", id).limit(1).find()).items[0] || null) as Record<string, any> | null;
  return pf && pf._owner === socio ? pf : null;
}

/** El personaje que viaja con el ingreso (base64 para URL): { r: rama, a: apodo, e: edad, v: avatar } */
function personajeDe(v: unknown) {
  const s = String(v || "");
  if (!/^[A-Za-z0-9_-]{4,3000}$/.test(s)) return null;
  try {
    const b = s.replace(/-/g, "+").replace(/_/g, "/");
    const c = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b + "===".slice((b.length + 3) % 4)), (x) => x.charCodeAt(0))));
    const rama = c && (c.r === "kids" || c.r === "ados") ? String(c.r) : "", apodo = txt(c && c.a, 18).trim();
    return rama && apodo ? { rama, apodo, edad: c.e, avatar: JSON.stringify(c.v || {}) } : null;
  } catch { return null; }
}

/** Lo crea con la sesión del socio (no con permisos de administrador): así el personaje es suyo. Devuelve su id o "" */
async function crearPersonaje(token: string, p: { rama: string; apodo: string; edad: unknown; avatar: unknown }) {
  let av = "{}";
  try { av = JSON.stringify(JSON.parse(txt(p.avatar, 2000) || "{}")); } catch { av = "{}"; }
  const r = await fetch("https://www.wixapis.com/wix-data/v2/items", {
    method: "POST",
    headers: { authorization: token, "Content-Type": "application/json" },
    body: JSON.stringify({ dataCollectionId: "Perfiles", dataItem: { data: { apodo: p.apodo, rama: p.rama, edad: Math.min(18, Math.max(6, Math.round(Number(p.edad) || (p.rama === "kids" ? 9 : 14)))), avatar: av, estado: "{}", puntos: 0, etapas: 0, medallas: 0 } } }),
  });
  if (!r.ok) { console.error("kh-compu crear", r.status, (await r.text()).slice(0, 300)); return ""; }
  const perfil = String((((await r.json()) as any).dataItem || {}).id || "");
  return ID.test(perfil) ? perfil : "";
}

/** Lo jugado sin cuenta pasa a la cuenta, solo si no tenía otro de esa rama. Nunca frena el ingreso */
async function guardarJugado(token: string, socio: string, v: unknown) {
  const p = personajeDe(v);
  if (!p || !token) return "";
  try {
    const ya = (await q("Perfiles").eq("_owner", socio).limit(MAX_PERFILES + 1).find()).items as Record<string, any>[];
    if (ya.length >= MAX_PERFILES || ya.some((x) => (x.rama === "kids" ? "kids" : "ados") === p.rama)) return "";
    return await crearPersonaje(token, p);
  } catch (e) { console.error("kh-compu jugado", e); return ""; }
}

/** Cambia solo los campos pedidos (el dueño y lo demás quedan); falla si el personaje ya no es de ese socio */
async function parchar(id: string, socio: string, campos: Record<string, unknown>) {
  const body = {
    dataCollectionId: "Perfiles",
    patch: { dataItemId: id, fieldModifications: Object.entries(campos).map(([fieldPath, value]) => ({ fieldPath, action: "SET_FIELD", setFieldOptions: { value } })) },
    condition: { filter: { _owner: socio } },
  };
  const r = await fetchAuth("https://www.wixapis.com/wix-data/v2/items/" + encodeURIComponent(id), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("parche " + r.status + " " + (await r.text()).slice(0, 200));
  const j = (await r.json()) as Record<string, any>;
  return isoDe(j.dataItem && j.dataItem.data && j.dataItem.data._updatedDate) || new Date().toISOString();
}

async function socioWix(request: Request) {
  const token = request.headers.get("x-habitat-auth");
  return token ? socioDe(token) : null;
}
async function socioDe(token: string) {
  const mr = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: token } });
  if (!mr.ok) return null;
  const m = ((await mr.json()).member || {}) as Record<string, any>;
  if (!m.id) return null;
  // Una cuenta sin verificar juega igual, pero no puede llevar un correo del equipo (con él se modera el mundo).
  const email = String(m.loginEmail || "").toLowerCase();
  return { id: String(m.id), email: sinVerificar(m) && (await figuraEnEquipo(email)) ? "" : email };
}

const CLIENTE = "5aef9a95-3bae-4199-b47d-0ef2db70dc76"; // el cliente público de la web (assets/auth.js)
const VUELTA = "https://www.habitat-cfm.org/ingresar.html";
const FALLOS = 8;
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function wixPost(url: string, body: unknown, tk?: string) {
  const r = await fetch("https://www.wixapis.com" + url, { method: "POST", headers: { "Content-Type": "application/json", ...(tk ? { authorization: tk } : {}) }, body: JSON.stringify(body) });
  const t = await r.text();
  let j: Record<string, any> = {};
  try { j = t ? JSON.parse(t) : {}; } catch { /* respuesta sin JSON */ }
  return { ok: r.ok, status: r.status, j };
}

/** Comprueba mail y contraseña con Wix (los mismos pasos que la página Ingresar) y devuelve el socio */
async function entrarConClave(email: string, clave: string, nueva = false): Promise<{ id: string; email: string; token?: string } | { error: string; msg: string; fallo?: boolean }> {
  const v = (await wixPost("/oauth2/token", { clientId: CLIENTE, grantType: "anonymous" })).j.access_token as string;
  if (!v) return { error: "servidor", msg: "No pudimos entrar. Probá de nuevo en un ratito." };
  const l = await wixPost("/_api/iam/authentication/v2/" + (nueva ? "register" : "login"), { loginId: { email }, password: clave }, v);
  if (!l.ok && nueva) {
    const t = JSON.stringify(l.j);
    return /exist|already|-19995/i.test(t) || l.status === 409 ? { error: "ya", msg: "Ese mail ya tiene cuenta. Tocá «Ya tengo cuenta» y entrá.", fallo: true } : /password/i.test(t) ? { error: "clave", msg: "Esa contraseña no se puede usar. Probá con otra más larga." } : { error: "servidor", msg: "No pudimos crear la cuenta. Probá de nuevo en un ratito." };
  }
  if (!l.ok) {
    if (l.status === 429 || l.status >= 500) return { error: "servidor", msg: "No pudimos entrar. Probá de nuevo en un ratito." };
    return { error: "clave", msg: "El mail o la contraseña no coinciden.", fallo: true };
  }
  if (l.j.state === "REQUIRE_OWNER_APPROVAL") return { error: "espera", msg: "Tu cuenta está esperando la aprobación de Habitat." };
  if (l.j.state === "REQUIRE_EMAIL_VERIFICATION") return { error: "verificar", msg: "Ese mail ya está en Habitat. Tocá «Olvidé la contraseña» y te mandamos un enlace para crearla." };
  if (l.j.state !== "SUCCESS" || !l.j.sessionToken) return { error: "clave", msg: "No pudimos entrar con esos datos." };
  const ver = b64u(crypto.getRandomValues(new Uint8Array(48))), st = azar(16);
  const reto = b64u(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ver))));
  const s = await wixPost("/_api/redirects-api/v1/redirect-session", { auth: { authRequest: { redirectUri: VUELTA, clientId: CLIENTE, codeChallenge: reto, codeChallengeMethod: "S256", responseMode: "query", responseType: "code", scope: "offline_access", state: st, sessionToken: l.j.sessionToken } } }, v);
  let u = String((s.j.redirectSession || {}).fullUrl || ""), codigo = "";
  for (let i = 0; i < 5 && u; i++) {
    const p = new URL(u);
    if (p.origin + p.pathname === VUELTA) { if (p.searchParams.get("state") === st) codigo = p.searchParams.get("code") || ""; break; }
    const r = await fetch(u, { redirect: "manual" });
    const a = r.headers.get("location");
    u = a ? new URL(a, u).toString() : "";
  }
  if (codigo) {
    const t = await wixPost("/oauth2/token", { clientId: CLIENTE, grantType: "authorization_code", code: codigo, codeVerifier: ver, redirectUri: VUELTA });
    if (t.j.access_token) {
      const yo = await socioDe(String(t.j.access_token));
      if (yo) return { ...yo, token: String(t.j.access_token) };
    }
  }
  console.error("kh-compu entrar: sin socio", s.status, codigo ? "con codigo" : "sin codigo");
  return { error: "servidor", msg: "Tu contraseña está bien, pero no pudimos conectar el juego. Probá con «Continuar con Google» o en un ratito." };
}

const FACEBOOK = "3ecad13f-52c3-483d-911f-31dbcf2a6d23";
let fb = { si: false, hasta: 0 };
/** ¿Está activado Facebook en el panel de Wix? Se prueba el primer paso del ingreso: si lleva a facebook.com, sí */
async function hayFacebook() {
  if (Date.now() < fb.hasta) return fb.si;
  let si = false;
  const v = (await wixPost("/oauth2/token", { clientId: CLIENTE, grantType: "anonymous" })).j.access_token as string;
  const s = await wixPost("/_api/redirects-api/v1/redirect-session", { auth: { authRequest: { redirectUri: VUELTA, clientId: CLIENTE, codeChallenge: b64u(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(azar(24))))), codeChallengeMethod: "S256", responseMode: "query", responseType: "code", scope: "offline_access", state: azar(8), idp: FACEBOOK } } }, v);
  let u = String((s.j.redirectSession || {}).fullUrl || "");
  for (let i = 0; i < 4 && u; i++) {
    const a = (await fetch(u, { redirect: "manual" })).headers.get("location");
    u = a ? new URL(a, u).toString() : "";
    if (u && /(^|\.)facebook\.com$/.test(new URL(u).hostname)) { si = true; break; }
    if (u.startsWith(VUELTA)) break;
  }
  fb = { si, hasta: Date.now() + 10 * 60e3 };
  return si;
}

export const OPTIONS: APIRoute = async () => new Response(null, { status: 204, headers: CORS });

export const GET: APIRoute = async ({ url }) => {
  if (url.searchParams.get("que") === "ingreso") return json({ google: true, facebook: await hayFacebook().catch(() => false) });
  const n = String(url.searchParams.get("n") || "");
  if (!N.test(n)) return json({ error: "numero" }, 400);
  try {
    const id = "n-" + (await huella(n));
    const it = await uno(id);
    if (!it || !it.socio) return json({ listo: false });
    const perfil = ID.test(String(it.perfil || "")) ? it.perfil : "";
    // G203 (Gui: «la web dice listo pero el juego no entra»): si la respuesta al juego se perdía en el camino, el número
    // ya estaba borrado y la conexión quedaba perdida. Ahora la misma llave se vuelve a entregar durante REPITE
    if (it.llave && /^[a-f0-9]{64}$/.test(String(it.llave))) {
      if (Date.now() - Date.parse(String(it.usado)) > REPITE) { await rem(COL, id); return json({ listo: false, vencido: true }); }
      return json({ listo: true, llave: it.llave, socio: it.socio, email: it.title || "", perfil });
    }
    if (Date.now() - Date.parse(String(it.alta)) > VENCE) { await rem(COL, id); return json({ listo: false, vencido: true }); }
    const llave = azar(32);
    await save(COL, { _id: "t-" + (await huella(llave)), title: String(it.title || ""), socio: String(it.socio), email: String(it.title || ""), alta: new Date().toISOString(), ult: new Date().toISOString() } as any);
    await save(COL, { _id: id, title: String(it.title || ""), socio: String(it.socio), alta: String(it.alta || ""), perfil: String(it.perfil || ""), llave, usado: new Date().toISOString() } as any);
    return json({ listo: true, llave, socio: it.socio, email: it.title || "", perfil });
  } catch (e) {
    console.error("kh-compu", e);
    return json({ error: "servidor" }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  let x: Record<string, any> = {};
  try { x = JSON.parse((await request.text()).slice(0, 1_000_000)); } catch { return json({ error: "datos" }, 400); }
  try {
    const k = String(x.k || "");
    if (k === "vincular") {
      const n = String(x.n || "");
      if (!N.test(n)) return json({ error: "numero", msg: "Ese enlace no es válido. Volvé a tocar «Ingresar» en el juego." }, 400);
      const yo = await socioWix(request);
      if (!yo) return json({ error: "cuenta", msg: "Tu sesión venció. Volvé a entrar con tu cuenta." }, 401);
      const perfil = x.personaje ? await guardarJugado(request.headers.get("x-habitat-auth") || "", yo.id, x.personaje) : "";
      await save(COL, { _id: "n-" + (await huella(n)), title: yo.email, socio: yo.id, alta: new Date().toISOString(), ...(perfil ? { perfil } : {}) } as any);
      return json({ ok: true, email: yo.email, perfil });
    }
    if (k === "recuperar") {
      const email = txt(x.email, 120).trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) return json({ error: "datos", msg: "Escribí tu mail arriba y volvé a tocar." }, 400);
      const rid = "r-" + (await huella(email)), ya = await uno(rid);
      if (!ya || Date.now() - Date.parse(String(ya.alta)) > 60e3) {
        await save(COL, { _id: rid, title: "recuperar", alta: new Date().toISOString() } as any);
        const v = (await wixPost("/oauth2/token", { clientId: CLIENTE, grantType: "anonymous" })).j.access_token as string;
        await wixPost("/_api/iam/recovery/v1/send-email", { email, redirect: { url: VUELTA, clientId: CLIENTE } }, v);
      }
      // la misma respuesta haya o no una cuenta con ese mail
      return json({ ok: true, msg: "Si ese mail tiene cuenta, ya te mandamos un enlace para crear la contraseña. Mirá también en spam." });
    }
    if (k === "entrar" || k === "registrar") {
      const email = txt(x.email, 120).trim().toLowerCase(), clave = String(x.clave || "");
      if (!/^\S+@\S+\.\S+$/.test(email) || !clave || clave.length > 200) return json({ error: "datos", msg: "Escribí tu mail y tu contraseña." }, 400);
      if (k === "registrar" && clave.length < 6) return json({ error: "clave", msg: "Usá una contraseña de 6 letras o números, o más." }, 400);
      const fid = "f-" + (await huella(email)), f = await uno(fid);
      const vale = f && Date.now() - Date.parse(String(f.alta)) < 15 * 60e3 ? Number(f.fallos) || 0 : 0;
      if (vale >= FALLOS) return json({ error: "muchos", msg: "Muchos intentos seguidos. Esperá 15 minutos o entrá con Google." }, 429);
      const yo = await entrarConClave(email, clave, k === "registrar");
      if ("error" in yo) {
        if (yo.fallo) await save(COL, { _id: fid, title: "intentos", fallos: vale + 1, alta: vale ? String(f!.alta) : new Date().toISOString() } as any);
        return json({ error: yo.error, msg: yo.msg }, yo.fallo ? 401 : 400);
      }
      if (f) await rem(COL, fid).catch(() => {});
      const llave = azar(32), hoy = new Date().toISOString();
      await save(COL, { _id: "t-" + (await huella(llave)), title: yo.email, socio: yo.id, email: yo.email, alta: hoy, ult: hoy } as any);
      const perfil = x.personaje ? await guardarJugado(yo.token || "", yo.id, x.personaje) : "";
      return json({ listo: true, llave, socio: yo.id, email: yo.email, perfil });
    }
    if (k === "crear") {
      const n = String(x.n || "");
      if (!N.test(n)) return json({ error: "numero" }, 400);
      const yo = await socioWix(request);
      if (!yo) return json({ error: "cuenta", msg: "Tu sesión venció. Volvé a entrar con tu cuenta." }, 401);
      const nid = "n-" + (await huella(n)), it = await uno(nid);
      if (!it || it.socio !== yo.id) return json({ error: "numero", msg: "Primero conectá el juego con tu cuenta." }, 400);
      if (ID.test(String(it.perfil || ""))) return json({ ok: true, perfil: it.perfil });
      const rama = x.rama === "kids" ? "kids" : x.rama === "ados" ? "ados" : "";
      const apodo = txt(x.apodo, 18).trim();
      if (!rama || !apodo) return json({ error: "datos", msg: "Faltan el apodo o la rama del personaje." }, 400);
      const ya = await q("Perfiles").eq("_owner", yo.id).limit(MAX_PERFILES + 1).find();
      if (ya.items.length >= MAX_PERFILES) return json({ error: "muchos", msg: "Tu cuenta ya tiene " + MAX_PERFILES + " personajes. Elegí uno de esos desde el juego." }, 400);
      const perfil = await crearPersonaje(request.headers.get("x-habitat-auth") || "", { rama, apodo, edad: x.edad, avatar: x.avatar });
      if (!perfil) return json({ error: "crear", msg: "No pudimos crear el personaje. Probá de nuevo." }, 502);
      const { _createdDate, _updatedDate, _owner, ...y } = (await uno(nid)) || it; // releído: el juego pudo haber guardado la llave mientras tanto
      await save(COL, { ...y, perfil } as any);
      return json({ ok: true, perfil });
    }
    const c = await compuDe(request);
    if (!c) return json({ error: "llave", msg: "Esta compu ya no está conectada. Volvé a ingresar desde el juego." }, 401);
    if (k === "quien") return json({ socio: c.socio, email: c.email });
    if (k === "desconectar") { await rem(COL, c.id); return json({ ok: true }); }
    if (k === "perfiles") {
      const r = await q("Perfiles").eq("_owner", c.socio).limit(MAX_PERFILES * 2).find();
      const perfiles = (r.items as Record<string, any>[]).map((p) => ({ id: p._id, apodo: txt(p.apodo, 18), rama: p.rama === "kids" ? "kids" : "ados", edad: Number(p.edad) || 0, nivel: Number(p.nivel) || 1, puntos: Number(p.puntos) || 0, etapas: Number(p.etapas) || 0, avatar: txt(p.avatar, 2000), upd: isoDe(p._updatedDate) }));
      return json({ perfiles });
    }
    if (k === "bajar") {
      const pf = await perfilDe(String(x.perfil || ""), c.socio);
      if (!pf) return json({ error: "perfil", msg: "Ese personaje no es de tu cuenta." }, 403);
      return json({ id: pf._id, apodo: txt(pf.apodo, 18), rama: pf.rama === "kids" ? "kids" : "ados", edad: Number(pf.edad) || 0, avatar: txt(pf.avatar, 2000), estado: String(pf.estado || "{}"), upd: isoDe(pf._updatedDate) });
    }
    if (k === "subir") {
      const pf = await perfilDe(String(x.perfil || ""), c.socio);
      if (!pf) return json({ error: "perfil", msg: "Ese personaje no es de tu cuenta." }, 403);
      const estado = String(x.estado || "");
      try { if (typeof JSON.parse(estado) !== "object") throw 0; } catch { return json({ error: "estado" }, 400); }
      if (estado.length > 900_000) return json({ error: "grande" }, 413);
      const upd = isoDe(pf._updatedDate);
      if (!x.forzar && String(x.base || "") !== upd) return json({ error: "cambio", upd, msg: "Este personaje se jugó en la web después. Elegí qué progreso queda." }, 409);
      const campos: Record<string, unknown> = { estado, puntos: num(x.puntos), etapas: num(x.etapas), medallas: num(x.medallas), nivel: num(x.nivel), horas: num(x.horas) };
      if (x.avatar) { try { campos.avatar = JSON.stringify(JSON.parse(txt(x.avatar, 2000))); } catch {} }
      if (x.campus) { try { campos.campus = JSON.stringify(JSON.parse(txt(x.campus, 20000))); } catch {} }
      return json({ ok: true, upd: await parchar(pf._id, c.socio, campos) });
    }
    return json({ error: "pedido" }, 400);
  } catch (e) {
    console.error("kh-compu", e);
    return json({ error: "servidor" }, 500);
  }
};
