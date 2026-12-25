import { test } from "node:test";
import assert from "node:assert/strict";
import { fallasDe, resumen } from "../src/lib/vigia";
test("las partes que fallan se nombran, las demás no", () => {
  assert.deepEqual(fallasDe({ a: [], b: "Error de Wix", c: { out: [{ status: 200 }] }, d: [{ x: { status: 502 } }], e: { traer: { error: "x" } }, f: { traer: { fallas: ["cuenta 2"] } }, g: { traer: { fallas: [] } }, h: undefined }), ["b", "d", "e", "f"]);
});
test("lo que contesta una tarea no lleva datos de personas", () => {
  const r = resumen({ ok: true, hoy: "2027-03-10", enviados: [{ para: "ana@x.com", nombre: "Ana", status: 200 }, { v: "Beto", sinEmail: true }], cobranza: { nombres: ["Ana"] }, profes: ["Carla"], turno: { v: "Dora" }, fallas: ["cobranza"], traer: { cuentas: 2 } });
  assert.doesNotMatch(JSON.stringify(r), /ana|beto|carla|dora/i); assert.deepEqual(r.enviados, [{ status: 200 }, { status: 200, sinEmail: true }]); assert.deepEqual(r.fallas, ["cobranza"]); assert.equal(r.profes, 1);
});
