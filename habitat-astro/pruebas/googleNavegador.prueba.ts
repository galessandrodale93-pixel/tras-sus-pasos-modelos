// El ingreso con Google del lado del navegador: corre assets/auth.js de verdad en una ventana de mentira y sigue los saltos entre Habitat, Google y Wix.
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { nonceDe } from "../src/lib/googleId";

const AUTH = readFileSync(join(process.env.WEB || "../habitat-web", "assets/auth.js"), "utf8"), W = "https://www.habitat-cfm.org", sha = (t: string) => createHash("sha256").update(t).digest("base64url");
type Pedido = { u: string; b: any };
function caja(): any { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), m }; }
const conClaves = (c: any) => new Proxy(c, { ownKeys: () => [...c.m.keys()], getOwnPropertyDescriptor: (_, k) => ({ value: c.m.get(k), enumerable: true, configurable: true }) });
function navegador(api: { on?: boolean; id?: string; post?: any; lento?: boolean } = {}) {
  const local = caja(), sesion = caja(), red: Pedido[] = [];
  const pagina = (dir: string) => {
    let va = ""; const u = new URL(dir);
    const location: any = { get origin() { return u.origin; }, get hostname() { return u.hostname; }, get pathname() { return u.pathname; }, get search() { return u.search; }, get hash() { return u.hash; }, get href() { return u.href; }, set href(x: string) { va = new URL(x, u).href; }, replace(x: string) { va = new URL(x, u).href; } };
    const f = async (x: any, o: any = {}) => {
      const r = String(x), b = o.body ? JSON.parse(o.body) : null; red.push({ u: r, b });
      if (r === "/api/google-ingreso") { if (o.method === "POST") { if (api.post instanceof Error) throw api.post; return Response.json(api.post ?? { s: "PASE" }); } if (api.lento) return new Promise(() => {}); return Response.json({ on: api.on ?? true, id: api.id ?? "1-a.apps.googleusercontent.com" }); }
      if (r.endsWith("/oauth2/token")) return Response.json({ access_token: b.grantType === "authorization_code" ? "SOCIO" : "VISITA", refresh_token: "r", expires_in: 14400 });
      if (r.endsWith("/redirect-session")) return Response.json({ redirectSession: { fullUrl: "https://wix.test/autoriza?" + (b.auth.authRequest.sessionToken ? "pase" : "idp=" + b.auth.authRequest.idp) } });
      return Response.json({});
    };
    const g: any = { location, localStorage: conClaves(local), sessionStorage: sesion, crypto: globalThis.crypto, TextEncoder, URLSearchParams, URL, Response, btoa, setTimeout: (h: any, ms: number) => setTimeout(h, api.lento ? 5 : ms), clearTimeout, fetch: f, history: { replaceState: (_: any, __: any, x: string) => { u.href = new URL(x, u).href; } }, document: { dispatchEvent() {} }, CustomEvent: class {}, console };
    g.window = g; vm.createContext(g); vm.runInContext(AUTH, g);
    return { A: g.HabitatAuth, g, u, va: () => va };
  };
  return { pagina, local, sesion, red };
}
const vuelta = (google: string, mas: Record<string, string> = { code: "4/abc-codigo" }) => W + "/ingresar.html?" + new URLSearchParams({ state: new URL(google).searchParams.get("state")!, ...mas });

test("prendido: va a Google con la credencial de Habitat, vuelve, y termina con la sesión y la casilla de novedades", async () => {
  const N = navegador(), p = N.pagina(W + "/ingresar.html"); p.A.novedades(true); await p.A.loginGoogle();
  const g = new URL(p.va()), q = g.searchParams; assert.equal(g.origin + g.pathname, "https://accounts.google.com/o/oauth2/v2/auth"); assert.equal(q.get("redirect_uri"), W + "/ingresar.html"); assert.equal(q.get("scope"), "openid email profile"); assert.equal(q.get("code_challenge_method"), "S256");
  const v = JSON.parse(N.local.getItem("gg-habitat:" + q.get("state"))!).v; assert.equal(q.get("code_challenge"), sha(v)); assert.equal(q.get("nonce"), await nonceDe(v)); assert.ok(!g.href.includes(v));
  const b = N.pagina(vuelta(p.va())); assert.equal(await b.A.callback(), null); assert.equal(b.u.search, ""); assert.equal(b.va(), "https://wix.test/autoriza?pase"); assert.ok(![...N.local.m.keys()].some((k) => k.startsWith("gg-habitat:")));
  const e = N.red.find((x) => x.u === "/api/google-ingreso" && x.b)!; assert.equal(e.b.code, "4/abc-codigo"); assert.equal(e.b.v, v);
  const r = N.red.filter((x) => x.u.endsWith("/redirect-session")).at(-1)!.b.auth.authRequest; assert.equal(r.sessionToken, "PASE"); assert.equal(r.redirectUri, W + "/ingresar.html"); assert.equal(r.idp, undefined);
  const c = N.pagina(W + "/ingresar.html#code=x&state=" + r.state); assert.equal(await c.A.callback(), true); assert.ok(c.A.loggedIn()); assert.equal(N.red.find((x) => x.u === "/api/cuenta-origen")!.b.novedades, true);
});
test("apagado, sin credencial o sin respuesta: el ingreso de Wix de siempre", async () => {
  for (const api of [{ on: false }, { id: "" }, { lento: true }]) { const N = navegador(api), p = N.pagina(W + "/ingresar.html"); await p.A.loginGoogle(); assert.match(p.va(), /^https:\/\/wix\.test\/autoriza\?idp=0e6a50f5/); assert.ok(![...N.local.m.keys()].some((k) => k.startsWith("gg-habitat:"))); }
});
test("apagado para todos, con ?google=prueba se puede probar", async () => {
  const N = navegador({ on: false }), p = N.pagina(W + "/ingresar.html?google=prueba"); await p.A.loginGoogle(); assert.match(p.va(), /^https:\/\/accounts\.google\.com/);
});
test("si a esa cuenta le toca Wix, sigue por Wix, y la próxima vez va directo", async () => {
  const api: any = { post: { wix: 1, siempre: 1 } }, N = navegador(api), p = N.pagina(W + "/ingresar.html"); await p.A.loginGoogle(); const b = N.pagina(vuelta(p.va())); assert.equal(await b.A.callback(), null); assert.match(b.va(), /idp=0e6a50f5/);
  const c = N.pagina(W + "/ingresar.html"); await c.A.loginGoogle(); assert.match(c.va(), /^https:\/\/wix\.test/);
  for (const post of [{ wix: 1 }, { error: "google", wix: 1 }, { error: "origen" }, new Error("sin red")]) { const M = navegador({ post }), d = M.pagina(W + "/ingresar.html"); await d.A.loginGoogle(); const e = M.pagina(vuelta(d.va())); await e.A.callback(); assert.match(e.va(), /idp=0e6a50f5/); assert.equal(M.local.getItem("gg-habitat-wix"), null); }
});
test("una vuelta que este navegador no pidió, repetida, vencida o cancelada no entra a ninguna cuenta", async () => {
  const sin = async (N: any, dir: string) => { const b = N.pagina(dir); await assert.rejects(() => b.A.callback()); assert.equal(b.va(), ""); assert.equal(b.u.search, ""); assert.ok(!N.red.some((x: Pedido) => x.u === "/api/google-ingreso" && x.b)); return b; };
  await sin(navegador(), W + "/ingresar.html?code=4/ajeno-codigo&state=g.otro");
  let N = navegador(), p = N.pagina(W + "/ingresar.html"); await p.A.loginGoogle(); const ida = p.va(); await sin(N, W + "/ingresar.html?code=4/ajeno-codigo&state=g.otro");
  const t2 = N.pagina(W + "/ingresar.html"); await t2.A.loginGoogle(); const b1 = N.pagina(vuelta(ida)); assert.equal(await b1.A.callback(), null); const b2 = N.pagina(vuelta(t2.va())); assert.equal(await b2.A.callback(), null); // dos pestañas a la vez entran las dos
  N.red.length = 0; await sin(N, vuelta(ida));
  N = navegador(); p = N.pagina(W + "/ingresar.html"); await p.A.loginGoogle(); const K = "gg-habitat:" + new URL(p.va()).searchParams.get("state"), k = JSON.parse(N.local.getItem(K)!); N.local.setItem(K, JSON.stringify({ ...k, t: k.t - 1000 })); await sin(N, vuelta(p.va()));
  N = navegador(); p = N.pagina(W + "/ingresar.html"); await p.A.loginGoogle(); await sin(N, vuelta(p.va(), { error: "access_denied" }));
  });
test("desde los Heaven Rooms pasa por la web, como siempre", async () => {
  for (const h of ["deeperoom", "everoom", "preacheroom"]) { const N = navegador(), p = N.pagina(`https://${h}.habitat-cfm.org/`); p.A.novedades(true); await p.A.loginGoogle(); const u = new URL(p.va()); assert.equal(u.origin + u.pathname, W + "/ingresar.html"); assert.equal(u.searchParams.get("con"), "google"); assert.equal(u.searchParams.get("nov"), "1"); }
});
test("Kids & Hero: su pedido va a Google y termina en el juego con su propia clave; Facebook y lo demás no se tocan", async () => {
  const pide = (idp: string, x = {}) => ({ method: "POST", body: JSON.stringify({ auth: { authRequest: { redirectUri: W + "/jugar.html", clientId: "c", codeChallenge: "RETO", state: "ESTADO", idp, ...x } } }) }), RS = new URL("https://www.wixapis.com/headless/v1/redirect-session");
  const N = navegador(), p = N.pagina(W + "/jugar.html"); p.A.enJuego(); const ir = async (o: any) => (await (await p.g.fetch(RS, o)).json()).redirectSession.fullUrl;
  assert.match(await ir(pide("3ecad13f-52c3-483d-911f-31dbcf2a6d23")), /idp=3ecad13f/); assert.match(await ir(pide("0e6a50f5-b523-4e29-990d-f37fa2ffdd69", { redirectUri: "https://malo.com/x" })), /^https:\/\/wix/);
  const g = await ir(pide("0e6a50f5-b523-4e29-990d-f37fa2ffdd69")); assert.match(g, /^https:\/\/accounts\.google\.com/);
  const b = N.pagina(vuelta(g)); assert.equal(await b.A.callback(), null); const r = N.red.filter((x) => x.u.endsWith("/redirect-session")).at(-1)!.b.auth.authRequest; assert.deepEqual(r, { redirectUri: W + "/jugar.html", clientId: "c", codeChallenge: "RETO", state: "ESTADO", sessionToken: "PASE" });
  const c = N.pagina(W + "/jugar.html"); c.A.enJuego(); const g2 = (await (await c.g.fetch(RS, pide("0e6a50f5-b523-4e29-990d-f37fa2ffdd69"))).json()).redirectSession.fullUrl, d = N.pagina(vuelta(g2, { error: "access_denied" })); await d.A.callback(); assert.equal(d.va(), W + "/jugar.html");
  const Z = navegador({ on: false }), z = Z.pagina(W + "/jugar.html"); z.A.enJuego(); assert.match((await (await z.g.fetch(RS, pide("0e6a50f5-b523-4e29-990d-f37fa2ffdd69"))).json()).redirectSession.fullUrl, /idp=0e6a50f5/);
});
