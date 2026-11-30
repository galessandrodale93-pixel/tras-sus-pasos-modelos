// Kids & Hero · El juego de la compu (versión Unreal) conectado con la cuenta de Habitat.
// El juego no ve la contraseña ni la sesión de Wix: abre habitat-cfm.org/compu.html#n=<número de un solo uso>,
// la persona entra con su cuenta y toca «Conectar el juego»; el juego pregunta hasta que esté listo y recibe una llave
// propia de esa compu. La llave se guarda acá solo como huella (SHA-256) y se puede desconectar.
// Colección KhCompu (solo administrador): «n-<huella del número>» mientras espera (10 minutos, un solo uso) y
// «t-<huella de la llave>» por cada compu conectada.
//
// POST { k:'vincular', n }   (la página, con x-habitat-auth del socio)  → { ok, email }
// GET  ?n=<número>            (el juego)                                 → { listo:false } o una sola vez { listo:true, llave, socio, email }
// POST { k:'quien' }          (el juego, con x-kh-compu: <llave>)        → { socio, email }
// POST { k:'desconectar' }    (el juego, con x-kh-compu: <llave>)        → { ok }
import type { APIRoute } from "astro";
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { compuDe, huella } from "../../lib/khCompu";

const q = auth.elevate(items.query);
const save = auth.elevate(items.save);
const rem = auth.elevate(items.remove);
const COL = "KhCompu";
const VENCE = 10 * 60e3;
const N = /^[a-f0-9]{32}$/;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, x-habitat-auth, x-kh-compu" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS } });
const uno = async (id: string) => ((await q(COL).eq("_id", id).limit(1).find()).items[0] || null) as Record<string, any> | null;
const azar = (bytes: number) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");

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
    await rem(COL, id);
    if (Date.now() - Date.parse(String(it.alta)) > VENCE) return json({ listo: false, vencido: true });
    const llave = azar(32);
    await save(COL, { _id: "t-" + (await huella(llave)), title: String(it.title || ""), socio: String(it.socio), email: String(it.title || ""), alta: new Date().toISOString(), ult: new Date().toISOString() } as any);
    return json({ listo: true, llave, socio: it.socio, email: it.title || "" });
  } catch (e) {
    console.error("kh-compu", e);
    return json({ error: "servidor" }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  let x: Record<string, any> = {};
  try { x = JSON.parse((await request.text()).slice(0, 2000)); } catch { return json({ error: "datos" }, 400); }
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
    const c = await compuDe(request);
    if (!c) return json({ error: "llave", msg: "Esta compu ya no está conectada. Volvé a ingresar desde el juego." }, 401);
    if (k === "quien") return json({ socio: c.socio, email: c.email });
    if (k === "desconectar") { await rem(COL, c.id); return json({ ok: true }); }
    return json({ error: "pedido" }, 400);
  } catch (e) {
    console.error("kh-compu", e);
    return json({ error: "servidor" }, 500);
  }
};
