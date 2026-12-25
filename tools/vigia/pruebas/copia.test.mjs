// Las copias de seguridad: ida y vuelta con una llave inventada, y que los servidores usen exactamente la misma pieza.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { generateKeyPairSync, privateDecrypt, createDecipheriv, constants } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { sella, vuelca, conCopia, PUBLICA } from "../../../habitat-comunidad/src/copia.js";
const lee = (f) => readFileSync(new URL("../../../" + f, import.meta.url), "utf8");
test("la misma pieza en todos lados", () => { const a = lee("habitat-comunidad/src/copia.js"); assert.equal(lee("tools/mundo/copia.js"), a); assert.equal(lee("habitat-astro/src/lib/copia.js"), a); });
test("lo que se copia vuelve igual, y solo con la llave", async () => {
  const db = new DatabaseSync(":memory:"); db.exec("CREATE TABLE t (id INTEGER PRIMARY KEY, x TEXT, b BLOB, n REAL); CREATE INDEX i ON t(x); CREATE VIRTUAL TABLE v USING fts5(x)"); db.prepare("INSERT INTO t VALUES (1,?,?,NULL)").run('ñ "comillas"\n', new Uint8Array([0, 255, 7])); db.exec("INSERT INTO v VALUES ('hola')");
  const sql = { exec: (s, ...a) => db.prepare(s).all(...a) }, L = [], r = vuelca(sql, L, "p"); assert.deepEqual(r.cuenta, { t: 1 });
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 }), u = Buffer.from(await sella(L, { p: "p", ...r }, publicKey.export({ type: "spki", format: "der" }).toString("base64")));
  assert.equal(u.includes("comillas"), false); const n = u.readUInt32BE(4), aad = u.subarray(8, 8 + n), cab = JSON.parse(aad), c = u.subarray(8 + n), k = privateDecrypt({ key: privateKey, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" }, Buffer.from(cab.k, "base64"));
  const d = createDecipheriv("aes-256-gcm", k, Buffer.from(cab.iv, "base64")); d.setAAD(aad); d.setAuthTag(c.subarray(-16)); const V = gunzipSync(Buffer.concat([d.update(c.subarray(0, -16)), d.final()])).toString().trim().split("\n").map(JSON.parse);
  assert.deepEqual(V.find((l) => l[0] === "f")[1], [1, 'ñ "comillas"\n', { b: Buffer.from([0, 255, 7]).toString("base64") }, null]); assert.ok(Buffer.from(PUBLICA, "base64").length > 500);
});
test("la puerta de la copia no se abre desde una dirección de internet", async () => {
  const C = conCopia(class { fetch() { return new Response("normal"); } }, "X"), o = new C({ storage: { sql: { databaseSize: 1, exec: () => [] }, list: async () => new Map([["a", 1]]) } }, {});
  assert.equal(await (await o.fetch(new Request("https://habitat-comunidad.ejemplo.workers.dev/", { method: "PUT", body: "x" }))).text(), "normal"); assert.equal(Buffer.from(await (await o.fetch(new Request("https://copia.interna/", { method: "PUT", body: "x" }))).arrayBuffer()).subarray(0, 4).toString(), "HCP1");
});
