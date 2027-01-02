import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createSign, createHmac } from "node:crypto";
import { vacia, DB as D0 } from "./wix.js";
import { GET, POST, CLIENTE, VUELTA } from "../src/pages/api/google-ingreso";
import { nonceDe } from "../src/lib/googleId";

const DB = D0 as Record<string, any>, V = "v".repeat(64), b = (x: unknown) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");
const par = generateKeyPairSync("rsa", { modulusLength: 2048 }), otro = generateKeyPairSync("rsa", { modulusLength: 2048 });
const firma = (d: object, cab: object = {}, k = par.privateKey) => { const t = b({ alg: "RS256", kid: "k1", typ: "JWT", ...cab }) + "." + b(d); return t + "." + createSign("RSA-SHA256").update(t).sign(k).toString("base64url"); };
let token = "", socios: any[] = [], red: { u: string; b: any }[] = [], alta: any = {}, canjes: URLSearchParams[] = [], googleCae = false;
const bueno = async (m: object = {}) => { const t = Math.floor(Date.now() / 1000); return { iss: "https://accounts.google.com", aud: CLIENTE, azp: CLIENTE, sub: "111", email: "ana@gmail.com", email_verified: true, iat: t, exp: t + 3600, nonce: await nonceDe(V), given_name: "Ana", family_name: "Paz", picture: "https://lh3.googleusercontent.com/a/x", ...m }; };
beforeEach(async () => {
  vacia({ TutConfig: [{ _id: "googleIngreso", valor: '{"on":true}' }], claves: { GOOGLE_INGRESO_SECRETO: "secreto-de-prueba" } });
  red = []; canjes = []; alta = {}; googleCae = false; token = firma(await bueno());
  socios = [{ id: "s1", loginEmail: "ana@gmail.com", loginEmailVerified: true, status: "APPROVED" }, { id: "s2", loginEmail: "Beto@Gmail.com", loginEmailVerified: true, status: "APPROVED" }, { id: "s3", loginEmail: "sinver@gmail.com", loginEmailVerified: false, status: "APPROVED" }, { id: "s4", loginEmail: "clara@hotmail.com", loginEmailVerified: true, status: "APPROVED" }, { id: "s5", loginEmail: "bloq@gmail.com", loginEmailVerified: true, status: "BLOCKED" }];
  globalThis.fetch = (async (u: any, o: any) => {
    if (String(u).includes("/oauth2/v3/certs")) return Response.json({ keys: [{ ...par.publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" }] });
    if (String(u) === "https://oauth2.googleapis.com/token") { canjes.push(new URLSearchParams(o.body)); return googleCae ? new Response("", { status: 503 }) : canjes.at(-1)!.get("code") === "codigo-usado" ? Response.json({ error: "invalid_grant" }, { status: 400 }) : Response.json({ id_token: token, access_token: "no-se-usa" }); }
    throw new Error("afuera: " + u);
  }) as typeof fetch;
  (globalThis as any).RED9 = async (u: string, o: any) => {
    const x = JSON.parse(o.body); red.push({ u, b: x });
    if (u.includes("/members/query")) return Response.json({ members: socios.filter((m) => m.loginEmail.toLowerCase() === x.query.filter.loginEmail.toLowerCase()) });
    if (u.includes("/sign-on")) { const e = x.loginId.email, m = socios.find((y) => y.loginEmail === e); return Response.json({ sessionToken: "pase-" + (m?.id || "nueva"), identity: { id: m?.id || "s9", revision: m ? "7" : "0", createdDate: new Date(m ? 0 : Date.now() + 900).toISOString(), email: { address: e, isVerified: m ? m.loginEmailVerified : x.verifyEmail }, factors: [{ type: "PASSWORD", status: "ACTIVE" }] /* Wix la pone en toda cuenta, también en la recién creada */, status: { name: "ACTIVE" }, ...alta } }); }
    throw new Error("Wix: " + u);
  };
});
const entra = async (x: object = {}, h: Record<string, string> = {}) => { const r = (await POST({ request: new Request("https://h/", { method: "POST", headers: h, body: JSON.stringify({ code: "4/0Abc-codigo_valido", v: V, ...x }) }) } as never)) as Response; return { s: r.status, j: (await r.json()) as any }; };
const pases = () => red.filter((x) => x.u.includes("/sign-on"));

test("quien ya tiene cuenta entra a la suya, con su mail como está guardado y sin tocarle el perfil", async () => {
  assert.deepEqual(await entra(), { s: 200, j: { s: "pase-s1", nueva: false } }); assert.equal(pases()[0].b.profile, undefined); assert.equal(pases()[0].b.verifyEmail, false);
  token = firma(await bueno({ email: "beto@gmail.com" })); assert.equal((await entra()).j.s, "pase-s2"); assert.equal(pases()[1].b.loginId.email, "Beto@Gmail.com");
  const c = canjes[0]; assert.equal(c.get("client_id"), CLIENTE); assert.equal(c.get("redirect_uri"), VUELTA); assert.equal(c.get("code_verifier"), V); assert.equal(c.get("client_secret"), "secreto-de-prueba");
});
test("una persona nueva queda con su nombre y su foto de Google, también con una casilla que no es de Google", async () => {
  token = firma(await bueno({ email: "nueva@gmail.com" })); assert.deepEqual((await entra()).j, { s: "pase-nueva", nueva: true });
  assert.deepEqual(pases().map((x) => x.b.verifyEmail), [true]); assert.deepEqual(pases()[0].b.profile, { firstName: "Ana", nickname: "Ana Paz", lastName: "Paz", picture: "https://lh3.googleusercontent.com/a/x" });
  token = firma(await bueno({ email: "nueva@yahoo.com", picture: "https://otra.com/x" })); await entra(); assert.equal(pases()[1].b.profile.picture, undefined);
  assert.deepEqual(DB.TutConfig.filter((x: any) => x._id.startsWith("googleIngreso-")).map((x: any) => x._id), ["googleIngreso-entro-cuenta-nueva"]);
});
test("siguen por Wix: mail sin confirmar, cuenta bloqueada, y casilla ajena a Google con cuenta o del equipo", async () => {
  DB.TutTutores = [{ _id: "t", email: "tutor@yahoo.com" }];
  for (const email of ["sinver@gmail.com", "bloq@gmail.com", "clara@hotmail.com", "tutor@yahoo.com"]) { token = firma(await bueno({ email })); assert.deepEqual((await entra()).j, { wix: 1, siempre: 1 }, email); }
  assert.equal(pases().length, 0); token = firma(await bueno({ email: "clara@hotmail.com", hd: "hotmail.com" })); assert.equal((await entra()).j.s, "pase-s4");
});
test("un id_token que no cierra nunca da un pase", async () => {
  const t = Math.floor(Date.now() / 1000), M: [string, string][] = [
    ["otra aplicación", firma(await bueno({ aud: "otra.apps.googleusercontent.com", azp: "otra.apps.googleusercontent.com" }))], ["azp ajeno", firma(await bueno({ azp: "otra" }))], ["aud en lista", firma(await bueno({ aud: [CLIENTE, "otra"] }))],
    ["otro emisor", firma(await bueno({ iss: "https://accounts.google.com.malo.com" }))], ["vencido", firma(await bueno({ iat: t - 4000, exp: t - 400 }))], ["viejo", firma(await bueno({ iat: t - 2000 }))], ["sin exp", firma(await bueno({ exp: undefined }))],
    ["nonce de otro ingreso", firma(await bueno({ nonce: await nonceDe("x".repeat(64)) }))], ["sin nonce", firma(await bueno({ nonce: undefined }))], ["mail sin verificar", firma(await bueno({ email_verified: false }))], ["mail «true» en texto", firma(await bueno({ email_verified: "true" }))],
    ["sin mail", firma(await bueno({ email: undefined }))], ["firma de otro", firma(await bueno(), {}, otro.privateKey)], ["llave desconocida", firma(await bueno(), { kid: "k2" })], ["sin firma", b({ alg: "none", kid: "k1" }) + "." + b(await bueno()) + "."], ["basura", "a.b.c"], ["vacío", ""],
  ];
  const h = b({ alg: "HS256", kid: "k1" }) + "." + b(await bueno()); M.push(["HS256 con la llave pública", h + "." + createHmac("sha256", par.publicKey.export({ type: "spki", format: "pem" })).update(h).digest("base64url")]);
  const g = firma(await bueno()).split("."); M.push(["contenido cambiado", g[0] + "." + b(await bueno({ email: "beto@gmail.com" })) + "." + g[2]]);
  for (const [n, x] of M) { token = x; const r = await entra(); assert.ok(!r.j.s && (r.s === 401 || r.j.wix), n + " " + JSON.stringify(r)); }
  assert.equal(pases().length, 0);
});
test("si Wix devuelve otra cuenta, o una vieja que no habíamos encontrado, no se entrega el pase", async () => {
  const no = { wix: 1, siempre: 1 }; for (alta of [{ id: "s2" }, { email: { address: "otra@gmail.com" } }, { status: { name: "PENDING" } }]) assert.deepEqual((await entra()).j, no);
  // una cuenta que la búsqueda todavía no mostraba: no se entrega ni se confirma su mail
  token = firma(await bueno({ email: "nueva@gmail.com" })); red = [];
  for (alta of [{ createdDate: "2026-01-01T00:00:00Z" }, { createdDate: new Date(Date.now() - 3e5).toISOString() }, { revision: "2" }, { revision: undefined }, { email: { address: "nueva@gmail.com", isVerified: false } }, { status: { name: "PENDING", reasons: ["PENDING_ADMIN_APPROVAL_REQUIRED"] } }, { status: { name: "BLOCKED" } }]) assert.deepEqual((await entra()).j, no, JSON.stringify(alta));
  assert.equal(pases().length, 7);
});
test("apagado no se usa; en prueba entran solo los mails anotados", async () => {
  const pon = (v: string) => { DB.TutConfig[0].valor = v; }, ve = async () => (await ((await GET({} as never)) as Response).json()) as any;
  assert.deepEqual(await ve(), { on: true, id: CLIENTE }); pon('{"on":false}'); assert.equal((await ve()).on, false); assert.deepEqual((await entra()).j, { wix: 1 }); assert.equal(canjes.length, 0);
  pon('{"on":false,"prueba":["Ana@gmail.com"]}'); assert.equal((await ve()).on, false); assert.equal((await entra()).j.s, "pase-s1"); token = firma(await bueno({ email: "beto@gmail.com" })); assert.deepEqual((await entra()).j, { wix: 1 });
  pon("roto"); assert.equal((await ve()).on, false); DB.TutConfig = []; assert.deepEqual((await entra()).j, { wix: 1 });
});
test("si falta el secreto o Google no contesta, sigue por Wix; un código usado o un pedido ajeno se rechazan", async () => {
  googleCae = true; assert.deepEqual((await entra()).j, { wix: 1 }); googleCae = false; DB.claves = {}; assert.deepEqual((await entra()).j, { wix: 1 }); DB.claves = { GOOGLE_INGRESO_SECRETO: "x" };
  assert.equal((await entra({ code: "codigo-usado" })).s, 401); assert.equal((await entra({ v: "corto" })).s, 400); assert.equal((await entra({ code: "a b&c=d que no es" })).s, 400); assert.equal((await entra({}, { origin: "https://malo.com" })).s, 403); assert.equal(pases().length, 0);
});

test("el conteo dice cómo terminó cada ingreso, sin mail ni nombre", async () => {
  await entra(); await entra(); token = firma(await bueno({ email: "clara@hotmail.com" })); await entra();
  const L = DB.TutConfig.filter((x: any) => x._id.startsWith("googleIngreso-")); assert.deepEqual(L.map((x: any) => [x._id, JSON.parse(x.valor).n]), [["googleIngreso-entro", 2], ["googleIngreso-le-toca-Wix", 1]]); assert.ok(!/@|Ana|Paz/.test(JSON.stringify(L)));
});
test("el control solo contesta apagado y pedido en la fila, y nunca da un pase", async () => {
  const pide = async () => (await ((await GET({ url: new URL("https://h/?control=1") } as never)) as Response).json()) as any;
  assert.deepEqual(await pide(), { on: true, id: CLIENTE }); DB.TutConfig = [{ _id: "googleIngreso", valor: '{"on":true,"control":true}' }]; assert.deepEqual(await pide(), { on: true, id: CLIENTE });
  DB.TutConfig = [{ _id: "googleIngreso", valor: '{"on":false}' }]; assert.deepEqual(await pide(), { on: false, id: CLIENTE }); assert.equal(pases().length, 0);
  DB.TutConfig = [{ _id: "googleIngreso", valor: '{"on":false,"control":true}' }]; googleCae = true; const r = await pide();
  assert.equal(r.secreto, true); assert.equal(r.google, "canje 503"); assert.equal(r.cuentas, "responde"); assert.ok(!/pase-|secreto-de-prueba/.test(JSON.stringify(r)));
});
