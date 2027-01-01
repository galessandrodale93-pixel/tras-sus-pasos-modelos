// Recordatorio de Mi año: guarda solo días y hora, llega cuando toca y un aparato viejo no lo borra.
import { test } from "node:test";
import assert from "node:assert/strict";
import { nueva, yo } from "./banco.mjs";
const P = { orar: { on: false }, meta: { on: false }, clases: { on: true }, com: { on: true } }, tz = "America/Argentina/Buenos_Aires";
const prog = (S) => S.sql.exec("SELECT k, prox FROM prog WHERE per=?", yo.i).toArray();
test("el recordatorio de las metas", async () => {
  const S = nueva(); let r = await S.op_avisosGuardar(yo, { tz, prefs: { ...P, pasos: { on: true, h: "09:30", d: [1, 3, 9, "x"], m: 1, texto: "mi meta secreta" } } });
  assert.deepEqual(r.prefs.pasos, { on: true, h: "09:30", d: [1, 3], m: 1 }); assert.ok(!JSON.stringify(S.sql.exec("SELECT * FROM avisos").toArray()).includes("secreta"));
  let L = prog(S); assert.deepEqual(L.map((x) => x.k), ["pasos"]); const d = new Date(L[0].prox - 3 * 36e5); assert.equal(d.toISOString().slice(11, 16), "09:30"); assert.ok([1, 3].includes(d.getUTCDay()) || d.getUTCDate() === 1);
  r = await S.op_avisosGuardar(yo, { tz, prefs: P }); assert.deepEqual(r.prefs.pasos.d, [1, 3], "un aparato que no lo conoce no lo borra");
  S.sql.exec("UPDATE prog SET prox=? WHERE k='pasos'", Date.now() - 1000); await S.alarm(); assert.equal(S.avisosHechos.length, 1); assert.match(S.avisosHechos[0][1], /Tu paso te espera/); assert.ok(prog(S)[0].prox > Date.now(), "queda programado el próximo");
  // solo el primer día del mes
  await S.op_avisosGuardar(yo, { tz, prefs: { ...P, pasos: { on: true, h: "09:00", d: [], m: 1 } } }); L = prog(S); assert.equal(new Date(L[0].prox - 3 * 36e5).getUTCDate(), 1);
  await S.op_avisosGuardar(yo, { tz, prefs: { ...P, pasos: { on: true, h: "09:00", d: [], m: 0 } } }); assert.equal(prog(S).length, 0, "sin metas para recordar, sin aviso");
  await S.op_avisosGuardar(yo, { tz, prefs: { ...P, pasos: { on: false, h: "09:00", d: [1], m: 0 } } }); assert.equal(prog(S).length, 0);
});
