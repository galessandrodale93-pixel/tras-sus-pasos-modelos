// Cuentas de Comunidad: borrar y volver a entrar. Corre con datos inventados, en memoria:  node --test pruebas/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const f = join(mkdtempSync(join(tmpdir(), "com-")), "sala.mjs");
writeFileSync(f, readFileSync(new URL("../src/index.js", import.meta.url), "utf8").replace(/^import \{[^}]*\} from "cloudflare:workers";?/m, "class DurableObject { constructor(ctx, env) { this.ctx = ctx; } }").replace("\"./push.js\"", JSON.stringify(new URL("../src/push.js", import.meta.url).href)));
globalThis.WebSocketRequestResponsePair = class {};
const { Sala } = await import(f);
const nueva = () => {
  const db = new DatabaseSync(":memory:"), sql = { exec: (t, ...a) => { if (!a.length && /;\s*\S/.test(t)) { db.exec(t); return { toArray: () => [] }; } const p = db.prepare(t); const r = p.all(...a); return { toArray: () => r.map((x) => ({ ...x })) }; } };
  const S = new Sala({ storage: { sql, getAlarm: async () => null, setAlarm: async () => {} }, blockConcurrencyWhile: (g) => g(), getWebSockets: () => [], setWebSocketAutoResponse() {}, waitUntil: (p) => p?.catch?.(() => {}) }, { ARCH: { delete: async () => {} } });
  S.conf("abierto", "1"); return S;
};
const datos = (nac, x = {}) => ({ nom: "Prueba Uno", cel: "1155550000", pais: "Argentina", loc: "Versalles", igl: "Iglesia", pas: "Pastor", nac, ...x });
const yo = { i: "u1", n: "Prueba" }, otro = { i: "u2", n: "Otro" }, dir = { i: "d", n: "Dir", d: 1 };
const falla = (g, re) => assert.rejects(async () => g(), (e) => re.test(e.message));

test("quien borra su cuenta no puede volver con otra edad", async () => {
  const S = nueva(); await S.op_perfil(yo, datos("2011-05-05")); await S.op_borrarCuenta(yo, { seguro: "BORRAR" });
  assert.equal(S.yoPer(yo), undefined);
  await falla(() => S.op_perfil(yo, datos("1990-05-05")), /primera vez/);
  await S.op_perfil(yo, datos("2011-05-05")); assert.equal(S.yoPer(yo).nac, "2011-05-05");
});
test("una cuenta cerrada por la dirección sigue cerrada después de borrarla", async () => {
  const S = nueva(); await S.op_perfil(yo, datos("1990-05-05")); S.sql.exec("UPDATE per SET estado='cerrado' WHERE id=?", "u1");
  await S.op_borrarCuenta(yo, { seguro: "BORRAR" }); await falla(() => S.op_perfil(yo, datos("1990-05-05")), /cerrada/);
});
test("los bloqueos de los demás siguen cuando alguien borra y vuelve", async () => {
  const S = nueva(); await S.op_perfil(yo, datos("1990-05-05")); await S.op_perfil(otro, datos("1991-05-05")); S.sql.exec("INSERT INTO bloq(de,a) VALUES(?,?)", "u2", "u1");
  await S.op_borrarCuenta(yo, { seguro: "BORRAR" }); await S.op_perfil(yo, datos("1990-05-05")); assert.equal(S.puede(S.yoPer(yo), S.yoPer(otro)), false);
});
test("la dirección puede corregir una fecha mal cargada", async () => {
  const S = nueva(); await S.op_perfil(yo, datos("2010-05-05")); await S.op_borrarCuenta(yo, { seguro: "BORRAR" });
  await falla(() => S.op_panelNac(yo, { id: "u1", nac: "1990-05-05" }), /./); S.op_panelNac(dir, { id: "u1", nac: "1990-05-05" }); await S.op_perfil(yo, datos("1990-05-05")); assert.equal(S.yoPer(yo).nac, "1990-05-05");
});
test("menores de 13 no entran, y no alcanza con cambiar la fecha", async () => {
  const S = nueva(); await falla(() => S.op_perfil(yo, datos("2018-05-05")), /13 años/); await falla(() => S.op_perfil(yo, datos("1990-05-05")), /13 años/);
});
