// Ingreso con Google usando la credencial de Habitat: canje del código y validación del id_token (OpenID Connect).
// Regla: nada de lo que dice el navegador se cree. El mail sale solo de un id_token firmado por Google, pedido por Habitat y para este ingreso.
const ENC = new TextEncoder(), CERTS = "https://www.googleapis.com/oauth2/v3/certs", TOKEN = "https://oauth2.googleapis.com/token";
export const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64u = (t: string) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const json = (t: string) => JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(deB64u(t)));
/** El nonce sale del mismo secreto del navegador (PKCE): un id_token de otro ingreso no coincide. assets/auth.js lo calcula igual. */
export const nonceDe = async (v: string) => b64u(await crypto.subtle.digest("SHA-256", ENC.encode("nonce." + v)));

export class NoVale extends Error {}
const no = (q: string): never => { throw new NoVale(q); };
export type Persona = { sub: string; email: string; propio: boolean; nombre: string; apellido: string; foto: string };

let llaves: { t: number; L: JsonWebKey[] } = { t: 0, L: [] };
async function llave(kid: string) {
  const esta = () => llaves.L.find((k) => (k as { kid?: string }).kid === kid);
  // se guardan una hora; si aparece una llave que no está, se piden de nuevo (como mucho una vez por minuto)
  const edad = Date.now() - llaves.t;
  if (edad > 36e5 || (!esta() && edad > 6e4)) {
    const r = await fetch(CERTS, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error("certs " + r.status);
    llaves = { t: Date.now(), L: ((await r.json()) as { keys?: JsonWebKey[] }).keys || [] };
  }
  return esta();
}

/** Valida el id_token entero (firma, emisor, destinatario, vencimiento, nonce y mail verificado) y devuelve a la persona. Si algo no cierra, NoVale. */
export async function persona(t: unknown, cliente: string, nonce: string): Promise<Persona> {
  const P = String(t || "").split(".");
  if (!cliente || !nonce || P.length !== 3) no("forma");
  let cab: Record<string, unknown> = {}, d: Record<string, unknown> = {};
  try { cab = json(P[0]); d = json(P[1]); } catch { no("forma"); }
  if (cab.alg !== "RS256" || typeof cab.kid !== "string") no("alg");
  const k = await llave(cab.kid as string);
  if (!k || k.kty !== "RSA") return no("llave");
  const clave = await crypto.subtle.importKey("jwk", { kty: k.kty, n: k.n, e: k.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  let firma = new Uint8Array(); try { firma = deB64u(P[2]); } catch { no("firma"); }
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", clave, firma, ENC.encode(P[0] + "." + P[1])))) no("firma");
  const ya = Date.now() / 1000;
  if (d.iss !== "https://accounts.google.com" && d.iss !== "accounts.google.com") no("emisor");
  if (d.aud !== cliente || (d.azp !== undefined && d.azp !== cliente)) no("destinatario");
  if (typeof d.exp !== "number" || d.exp < ya - 30 || typeof d.iat !== "number" || d.iat > ya + 300 || d.iat < ya - 900) no("vencido");
  if (d.nonce !== nonce) no("nonce");
  if (d.email_verified !== true) no("mail sin verificar");
  const email = String(d.email || "").trim().toLowerCase(), sub = String(d.sub || "");
  if (!sub || email.length > 120 || !/^[^\s@"'<>]+@[^\s@"'<>]+\.[^\s@"'<>]{2,}$/.test(email)) no("mail");
  const tx = (v: unknown) => String(v || "").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 60), foto = String(d.picture || "");
  // «propio»: la casilla es de Google (Gmail o Workspace). En las demás, Google la comprobó alguna vez, pero no la administra.
  return { sub, email, propio: /@(gmail|googlemail)\.com$/.test(email) || (typeof d.hd === "string" && !!d.hd), nombre: tx(d.given_name || d.name), apellido: tx(d.family_name), foto: /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\/[^\s"'<>]{1,500}$/.test(foto) ? foto : "" };
}

/** Cambia el código por el id_token. El secreto va solo de este servidor a Google. */
export async function canje(code: string, verifier: string, cliente: string, secreto: string, vuelta: string) {
  const r = await fetch(TOKEN, { method: "POST", signal: AbortSignal.timeout(8000), headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", code, client_id: cliente, client_secret: secreto, redirect_uri: vuelta, code_verifier: verifier }).toString() });
  const j = (await r.json().catch(() => ({}))) as { id_token?: string; error?: string };
  if (!r.ok || !j.id_token) { const e = String(j.error || r.status).slice(0, 40); if (e === "invalid_grant") no("código"); throw new Error("canje " + e); }
  return j.id_token;
}
