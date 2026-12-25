// La puerta de las copias. La usa una sola tarea: la del repositorio privado donde se guardan.
// Se identifica con un pase firmado por GitHub que vence en minutos, así que no hay ninguna clave guardada.
// Lo que sale por acá ya viene cifrado de cada base; este servidor no lo puede leer.
const EMISOR = "https://token.actions.githubusercontent.com", REPO = "galessandrodale93-pixel/habitat-copias", FLUJO = REPO + "/.github/workflows/copia.yml@refs/heads/main";
const de64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), dice = (t) => JSON.parse(new TextDecoder().decode(de64(t)));
let llaves = { t: 0, l: [] };
export async function pase(t, L, ahora = Date.now() / 1000) {
  try {
    const p = String(t).split("."); if (p.length !== 3) return null; const h = dice(p[0]), c = dice(p[1]), k = L.find((x) => x.kid === h.kid); if (h.alg !== "RS256" || !k) return null;
    const kk = await crypto.subtle.importKey("jwk", { kty: "RSA", n: k.n, e: k.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", kk, de64(p[2]), new TextEncoder().encode(p[0] + "." + p[1])))) return null;
    return c.iss === EMISOR && c.aud === "habitat-copias" && c.repository === REPO && c.ref === "refs/heads/main" && c.workflow_ref === FLUJO && c.repository_visibility !== "public" && Number(c.exp) > ahora - 30 ? c : null;
  } catch { return null; }
}
export async function copia(req, env, V) {
  const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (env.LLAVES_PRUEBA) llaves = { t: Date.now(), l: JSON.parse(env.LLAVES_PRUEBA) }; // solo en las pruebas locales
  else if (Date.now() - llaves.t > 36e5) llaves = { t: Date.now(), l: (await (await fetch(EMISOR + "/.well-known/jwks", { signal: AbortSignal.timeout(8000) })).json()).keys || [] };
  const c = await pase((req.headers.get("Authorization") || "").replace(/^Bearer /, ""), llaves.l); if (!c) return J({ error: "no" }, 403);
  const dentro = (p, b) => V.fetch("https://v" + p, { method: "POST", body: JSON.stringify(b) }); if (!(await (await dentro("/corrida", { id: String(c.run_id) })).json()).ok) return J({ error: "muchas corridas hoy" }, 429);
  const S = { candlestick: env.COPIA_CANDLESTICK, comunidad: env.COPIA_COMUNIDAD, mundo: env.COPIA_MUNDO }, b = JSON.parse((await req.text()).slice(0, 4000) || "{}");
  const wix = async (x) => fetch(env.WEB + "/api/copia", { method: "POST", signal: AbortSignal.timeout(170000), headers: { "Content-Type": "text/plain" }, body: await (await dentro("/firma", { l: ["@copia", x] })).text() });
  if (b.op === "lista") {
    const P = [], mal = []; for (const [s, x] of Object.entries(S)) try { for (const p of await x.lista()) P.push({ s, p }); } catch (e) { console.error("copia", s, e?.message); mal.push(s); }
    try { const r = await wix("lista"); if (!r.ok) throw new Error(r.status); for (const p of (await r.json()).l) P.push({ s: "habitat", p }); } catch (e) { console.error("copia habitat", e?.message); mal.push("habitat"); }
    return J({ piezas: P, mal });
  }
  if (b.op === "pieza") { const r = b.s === "habitat" ? await wix(String(b.p)) : Object.hasOwn(S, b.s) ? await S[b.s].pieza(String(b.p)) : null; return r?.ok ? new Response(r.body, { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } }) : J({ error: "pieza", st: r?.status || 0 }, 502); }
  if (b.op === "fin") return dentro("/copiada", { fallas: b.fallas, n: b.n, b: b.b });
  return J({ error: "op" }, 400);
}
