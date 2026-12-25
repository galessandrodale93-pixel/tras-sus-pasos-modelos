// Qué versión del juego se sirve. Solo queda en línea una que pasó sus pruebas:
// 1. Al subir el juego, GitHub corre las pruebas (juego-pruebas.yml) y, si pasan, lo cuenta acá con un pase firmado por GitHub, sin claves guardadas.
// 2. La versión elegida se anota en KhVersion «live», como siempre. Si no está entre las probadas, se sigue sirviendo la última que sí.
const REPO = "galessandrodale93-pixel/tras-sus-pasos-modelos", EMISOR = "https://token.actions.githubusercontent.com";
export const HASH = /^[0-9a-f]{40}$/;
export const lista = (v: unknown) => String(v || "").split(/\s+/).filter((x) => HASH.test(x));

/** elegida: la de «live» · probadas: de la más nueva a la más vieja · ultima: la última que se sirvió bien */
export function sirve(elegida: string, probadas: string[], ultima: string) {
  if (!HASH.test(elegida)) return HASH.test(ultima) ? ultima : "";
  // Sin ninguna probada todavía (recién instalado) se respeta la elegida: nunca se deja a nadie sin juego.
  if (!probadas.length || probadas.includes(elegida)) return elegida;
  return HASH.test(ultima) ? ultima : elegida;
}

const de64 = (t: string) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const dice = (t: string) => JSON.parse(new TextDecoder().decode(de64(t))) as Record<string, unknown>;
type Llave = { kid: string; n: string; e: string };
/** Comprueba el pase de GitHub y devuelve el commit que se probó. null si no es de este repositorio, de ese flujo y de una rama del juego. */
export async function commitProbado(pase: string, llaves: Llave[], ahora = Date.now() / 1000): Promise<string | null> {
  try {
    const p = pase.split("."); if (p.length !== 3) return null;
    const h = dice(p[0]), c = dice(p[1]), k = llaves.find((x) => x.kid === h.kid); if (h.alg !== "RS256" || !k) return null;
    const kk = await crypto.subtle.importKey("jwk", { kty: "RSA", n: k.n, e: k.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", kk, de64(p[2]), new TextEncoder().encode(p[0] + "." + p[1])))) return null;
    const rama = String(c.ref || "").replace("refs/heads/", "");
    if (c.iss !== EMISOR || c.aud !== "habitat-juego" || c.repository !== REPO || !["main", "carga-viva"].includes(rama) || c.workflow_ref !== `${REPO}/.github/workflows/juego-pruebas.yml@refs/heads/${rama}`) return null;
    if (!(Number(c.exp) > ahora - 30) || !HASH.test(String(c.sha))) return null;
    return String(c.sha);
  } catch { return null; }
}
export const llavesGithub = async () => (((await (await fetch(EMISOR + "/.well-known/jwks", { signal: AbortSignal.timeout(8000) })).json()) as { keys?: Llave[] }).keys || []);
