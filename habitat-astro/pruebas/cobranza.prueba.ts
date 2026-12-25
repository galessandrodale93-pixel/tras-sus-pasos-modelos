import { test } from "node:test";
import assert from "node:assert/strict";
import { vacia, DB } from "./wix.js";
import { estadoMes, mesesDe, impagos, hayCuota, pagosTutor, nombreMes, idPlan, type Plan, type Cobro } from "../src/lib/fin";
import { vencidos } from "../src/lib/bloqueo";
import { cuotaDesdeIngreso } from "../src/lib/mp";

const plan = (x: Partial<Plan> = {}): Plan => ({ alumnoId: "ana", escuela: "Maranata", formaPago: "Transferencia", inicio: 3, ...x });
const cobro = (mes: string, x: Partial<Cobro> = {}): Cobro => ({ alumnoId: "ana", escuela: "Maranata", mes, monto: 100, estado: "Aprobado", ...x });
const pagos = (...m: number[]) => m.map((k) => cobro("2026-" + String(k).padStart(2, "0")));

test("la deuda de un ciclo sigue cuando cambia el año", () => {
  const C = pagos(3, 4, 5, 6, 7, 8, 9);
  for (const hoy of ["2026-12", "2027-01", "2027-03", "2028-06"]) assert.deepEqual(impagos([plan()], C, hoy).map((x) => x.mes), ["2026-10", "2026-11", "2026-12"], hoy);
});
test("un plan viejo no genera cuotas del año nuevo", () => {
  assert.equal(estadoMes(plan(), [], "2027-03", "2027-03"), "nada");
  assert.equal(hayCuota([plan()], "2027-03"), false);
  assert.equal(hayCuota([plan(), plan({ ciclo: 2027 })], "2027-03"), true);
});
test("enero y febrero no tienen cuota", () => { for (const m of ["2027-01", "2027-02"]) assert.equal(hayCuota([plan(), plan({ ciclo: 2027 })], m), false); });
test("el mismo alumno puede repetir la escuela en otro ciclo", () => {
  assert.equal(idPlan("ana", "m", 2026), "ana|m"); assert.equal(idPlan("ana", "m", 2027), "ana|m|2027");
  assert.deepEqual(impagos([plan(), plan({ ciclo: 2027 })], pagos(3, 4, 5, 6, 7, 8, 9, 10, 11), "2027-04").map((x) => x.mes), ["2026-12", "2027-03", "2027-04"]);
});
test("becas, bajas y casos especiales no deben", () => {
  assert.equal(impagos([plan({ formaPago: "Becado" })], [], "2027-01").length, 0);
  assert.deepEqual(impagos([plan({ especial: "Baja", desde: 5, hasta: 12 })], [], "2027-01").map((x) => x.mes), ["2026-03", "2026-04"]);
});
test("dentro de 2026 da lo mismo que la cuenta anterior", () => {
  const viejo = (p: Plan, C: Cobro[], mes: string, hoy: string) => { const m = +mes.slice(5, 7), esp = String(p.especial || "").toLowerCase(); if (/becad/i.test(p.formaPago || "") || esp.includes("becad")) return "becado"; if (m < (p.inicio || 3)) return "nada"; const d = p.desde != null && m >= (p.desde || 0) && m <= (p.hasta || 12); if (esp.includes("baja") && d) return "baja"; if (esp && d) return "especial"; if (C.filter((c) => c.escuela === p.escuela && c.mes === mes && c.estado === "Aprobado").reduce((a, c) => a + (c.monto || 0), 0) > 0) return "pago"; return mes < hoy ? "debe" : mes === hoy ? "pendiente" : "futuro"; };
  let s = 7; const az = (n: number) => (s = (s * 48271) % 2147483647) % n, MM = (m: number) => "2026-" + String(m).padStart(2, "0");
  for (let i = 0; i < 3000; i++) {
    const p = plan({ inicio: [undefined, 3, 4, 8][az(4)], formaPago: ["Transferencia", "Becado", ""][az(3)], especial: ["", "Baja", "Acuerdo", "Becado"][az(4)], desde: [null, 5, 9][az(3)], hasta: [null, 7, 12][az(3)] });
    const C = Array.from({ length: az(9) }, () => cobro(MM(1 + az(12)), { estado: ["Aprobado", "Rechazado"][az(2)] })), hoy = MM(1 + az(12)), mes = MM(1 + az(12));
    assert.equal(estadoMes(p, C, mes, hoy), viejo(p, C, mes, hoy));
  }
});
test("el panel de tutores muestra la deuda de 2026 en 2027 y no inventa meses", () => {
  const P = pagosTutor([plan()], pagos(3, 4, 5, 6, 7, 8, 9, 10, 11), "2027-01");
  assert.equal(P.length, 10); assert.deepEqual(P.filter((x) => !x.pagado).map((x) => x.mes), ["2026-12"]);
});
test("la pausa por cuotas no se borra el 1 de enero", () => {
  const C = pagos(3, 4, 5, 6, 7, 8, 9);
  assert.equal(vencidos("ana", [plan()], C, [], "2026-12-31").length, 3); assert.equal(vencidos("ana", [plan()], C, [], "2027-01-01").length, 3);
  assert.equal(vencidos("ana", [plan()], C, [{ alumnoId: "ana", meses: '["Maranata|2026-10"]', estado: "En revisión" }], "2027-01-01").length, 2);
});
test("un pago de enero cubre el mes más viejo que falta", async () => {
  vacia({ FinPlanes: [{ _id: "p", ...plan() }], FinCobros: pagos(3, 4, 5, 6, 7, 8, 9, 10).map((c, i) => ({ _id: "c" + i, ...c })) });
  await cuotaDesdeIngreso({ _id: "77", fecha: "2027-01-05", mes: "2027-01", monto: 100, tipo: "Cuota de alumno (MP)", origen: "MP", alumnoId: "ana" } as never);
  const n = (DB as Record<string, Cobro[]>).FinCobros.at(-1)!; assert.equal(n.mes, "2026-11"); assert.equal(n.escuela, "Maranata");
});
test("el nombre del mes aclara el año cuando es otro", () => { assert.equal(nombreMes("2026-10", "2026-12"), "octubre"); assert.equal(nombreMes("2026-10", "2027-01"), "octubre de 2026"); });
test("los meses salen en orden y sin los que no empezaron", () => { const M = mesesDe(plan(), [], "2026-05").map((x) => x.mes); assert.deepEqual(M, ["2026-03", "2026-04", "2026-05"]); });
