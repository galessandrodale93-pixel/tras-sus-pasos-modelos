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
  if (!token) return null;
  const mr = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: token } });
  if (!mr.ok) return null;
  const m = ((await mr.json()).member || {}) as Record<string, any>;
  return m.id ? { id: String(m.id), email: String(m.loginEmail || "").toLowerCase() } : null;
}

export const OPTIONS: APIRoute = async () => new Response(null, { status: 204, headers: CORS });

export const GET: APIRoute = async ({ url }) => {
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
      await save(COL, { _id: "n-" + (await huella(n)), title: yo.email, socio: yo.id, alta: new Date().toISOString() } as any);
      return json({ ok: true, email: yo.email });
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
      let av = "{}";
      try { av = JSON.stringify(JSON.parse(txt(x.avatar, 2000) || "{}")); } catch { av = "{}"; }
      /* se crea con la sesión del socio (no con permisos de administrador): así el personaje es suyo */
      const r = await fetch("https://www.wixapis.com/wix-data/v2/items", {
        method: "POST",
        headers: { authorization: request.headers.get("x-habitat-auth") || "", "Content-Type": "application/json" },
        body: JSON.stringify({ dataCollectionId: "Perfiles", dataItem: { data: { apodo, rama, edad: Math.min(18, Math.max(6, Math.round(Number(x.edad) || (rama === "kids" ? 9 : 14)))), avatar: av, estado: "{}", puntos: 0, etapas: 0, medallas: 0 } } }),
      });
      if (!r.ok) { console.error("kh-compu crear", r.status, (await r.text()).slice(0, 300)); return json({ error: "crear", msg: "No pudimos crear el personaje. Probá de nuevo." }, 502); }
      const perfil = String((((await r.json()) as any).dataItem || {}).id || "");
      if (!ID.test(perfil)) return json({ error: "crear" }, 502);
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
