import { test } from "node:test";
import assert from "node:assert/strict";
import { commitProbado, sirve } from "../src/lib/khVersion";
const A = "a".repeat(40), B = "b".repeat(40), R = "galessandrodale93-pixel/tras-sus-pasos-modelos";
test("solo se sirve una versión probada; si no, la anterior", () => {
  assert.equal(sirve(A, [A, B], B), A); assert.equal(sirve(A, [B], B), B); assert.equal(sirve(A, [], ""), A); assert.equal(sirve(A, [B], ""), A); assert.equal(sirve("", [B], B), B); assert.equal(sirve("", [], ""), "");
});
test("el pase de GitHub vale solo si viene de este repositorio, ese flujo y una rama del juego", async () => {
  const k = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]) as CryptoKeyPair, j = await crypto.subtle.exportKey("jwk", k.publicKey), L = [{ kid: "x", n: j.n!, e: j.e! }];
  const u = (x: unknown) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url"), base = { iss: "https://token.actions.githubusercontent.com", aud: "habitat-juego", repository: R, ref: "refs/heads/carga-viva", workflow_ref: R + "/.github/workflows/juego-pruebas.yml@refs/heads/carga-viva", sha: A, exp: Date.now() / 1000 + 300 };
  const pase = async (c: object) => { const t = u({ alg: "RS256", kid: "x" }) + "." + u({ ...base, ...c }); return t + "." + Buffer.from(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", k.privateKey, new TextEncoder().encode(t))).toString("base64url"); };
  assert.equal(await commitProbado(await pase({}), L), A);
  for (const c of [{ repository: "otro/repo" }, { ref: "refs/heads/otra", workflow_ref: R + "/.github/workflows/juego-pruebas.yml@refs/heads/otra" }, { workflow_ref: R + "/.github/workflows/x.yml@refs/heads/carga-viva" }, { aud: "otra" }, { exp: 1 }, { sha: "x" }]) assert.equal(await commitProbado(await pase(c), L), null);
  const p = (await pase({})).split("."); p[1] = u({ ...base, sha: B }); assert.equal(await commitProbado(p.join("."), L), null); assert.equal(await commitProbado("x", L), null);
});
