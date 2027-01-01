// Lo que comparten Esdras y los comentarios traducidos: la clave, el freno para robots y el control de que el pedido venga de la propia web.
import { auth } from "@wix/essentials";
import { secrets } from "@wix/secrets";

const getSecret = auth.elevate(secrets.getSecretValue);
export const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function clave() {
  try { const r = await getSecret("ESDRAS_API_KEY"); const k = String((r && r.value) || "").trim(); return /^sk-ant-/.test(k) ? k : ""; } catch { return ""; }
}

/** La conexión de quien pide. En las direcciones largas (IPv6) vale la primera mitad: la otra la cambia cada aparato cuando quiere. */
export function conexion(request: Request) {
  const ip = (request.headers.get("cf-connecting-ip") || (request.headers.get("x-forwarded-for") || "").split(",")[0]).trim().toLowerCase();
  const cuatro = /^(?:::ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip)?.[1];
  if (cuatro || !ip.includes(":")) return cuatro || ip;
  const [a, b] = ip.split("::"), A = a ? a.split(":") : [], B = b ? b.split(":") : [];
  return [...A, ...Array(Math.max(0, 8 - A.length - B.length)).fill("0"), ...B].slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":");
}
/** Hasta tantas veces por conexión en la ventana (un minuto, si no se dice otra). */
export const frenar = (veces: number, ventana = 60_000) => {
const visto = new Map<string, number[]>();
return (request: Request) => {
  const ip = conexion(request);
  if (!ip) return false;
  const t = Date.now(), L = (visto.get(ip) || []).filter((x) => t - x < ventana);
  if (visto.size > 5000) visto.clear();
  if (L.length >= veces) { visto.set(ip, L); return true; }
  L.push(t); visto.set(ip, L);
  return false;
};
};
// solo desde la propia web: que otra página no la use con el saldo de Habitat
export function ajena(request: Request) {
  const o = request.headers.get("origin");
  if (!o) return true;
  try { return new URL(o).host !== (request.headers.get("x-forwarded-host") || request.headers.get("host") || new URL(request.url).host) && !/(^|\.)habitat-cfm\.org$/.test(new URL(o).hostname); } catch { return true; }
}

