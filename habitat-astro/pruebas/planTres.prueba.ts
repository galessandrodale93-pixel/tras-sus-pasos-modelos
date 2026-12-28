import { test } from "node:test";
import assert from "node:assert/strict";
import { vacia, DB } from "./wix.js";
import { abrir, codigoDe, cubiertos, cuotaDe, htmlPlan, motivo, planTres } from "../src/lib/planTres";
import { registrarPago } from "../src/lib/mp";

const HOY = "2026-12-28", hoyReal = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const G = globalThis as any;
const arma = (permiso: string) => {
  const pago = (id: string, esc: string, ms: number[]) => ms.map((m) => ({ _id: id + m, alumnoId: id, escuela: esc, mes: "2026-" + String(m).padStart(2, "0"), monto: 1, estado: "Aprobado" }));
  vacia({
    claves: { MP_ACCESS_TOKEN: "x" },
    TutAlumnos: [{ _id: "ana", title: "Ana Uno", email: "ana@x.com", cuota: 27000, activo: true }, { _id: "beto", title: "Beto Dos", email: "beto@x.com", cuota: 37000, cuotaCon: "Caro Tres", activo: true }, { _id: "caro", title: "Caro Tres", email: "caro@x.com", cuota: 37000, cuotaCon: "Beto Dos", activo: true }, { _id: "dani", title: "Dani Cuatro", email: "dani@x.com", cuota: 27000, activo: true }],
    FinPlanes: ["ana", "beto", "caro", "dani"].map((a) => ({ _id: a + "p", alumnoId: a, escuela: "Lid", inicio: 8 })),
    FinCobros: [...pago("ana", "Lid", [8]), ...pago("beto", "Lid", [8, 9, 10]), ...pago("caro", "Lid", [8, 9, 10])],
    TutConfig: [{ _id: "planTres", valor: JSON.stringify({ permiso, lista: [{ id: "ana", total: 114000 }, { id: "beto", total: 77000 }] }) }],
  });
  G.creados = []; G.mails = []; G.subs = [];
  G.RED9 = async (_u: string, o: any) => { G.mails.push(JSON.parse(o.body).emailTransmission); return new Response("{}"); };
  G.fetch = async (u: any, o: any = {}) => {
    const s = String(u);
    if (s.endsWith("/preapproval_plan")) { const b = JSON.parse(o.body); G.creados.push(b); return Response.json({ id: "mp" + G.creados.length, init_point: "https://mp/" + G.creados.length, auto_recurring: b.auto_recurring }); }
    if (s.includes("/preapproval/search")) return Response.json({ results: G.subs });
    return Response.json({});
  };
};
const planes = () => DB.TutConfig.filter((x: any) => x._id.startsWith("plan3|")).map((x: any) => JSON.parse(x.valor));
const mail = (i: number) => G.mails.filter((m: any) => /Cerremos/.test(m.emailSubject))[i];

test("cuentas del plan", () => {
  assert.equal(codigoDe(motivo("0123456789ab")), "0123456789ab"); assert.equal(codigoDe("Suscripción · " + motivo("0123456789ab")), "0123456789ab"); assert.equal(codigoDe("Siembra Mensual"), "");
  assert.deepEqual([1, 2, 3].map((k) => cubiertos(k, 4)), [1, 2, 4]); assert.deepEqual([1, 2, 3].map((k) => cubiertos(k, 1)), [0, 0, 1]); assert.deepEqual([1, 2, 3].map((k) => cubiertos(k, 2)), [0, 1, 2]);
  assert.equal(cuotaDe(114000), 38000);
});
test("sin el permiso de hoy no manda nada", async () => { arma("enviar-2026-01-01"); assert.ok((await planTres("enviar", HOY, "info@x.com") as any).error); assert.equal(G.mails.length, 0); });
test("la prueba va solo al remitente", async () => { arma("prueba-" + HOY); const r: any = await planTres("prueba", HOY, "info@x.com"); assert.equal(r.planes, 2); assert.ok(G.mails.every((m: any) => m.toRecipients[0].emailAddress === "info@x.com")); assert.equal((DB.FinAvisos || []).length, 0); });
test("cada uno recibe el suyo, 3 cobros, una sola vez", async () => {
  arma("enviar-" + HOY); const r: any = await planTres("enviar", HOY, "info@x.com");
  assert.deepEqual([r.planes, r.enviados, r.fallas], [2, 3, 0]); assert.deepEqual(G.mails.map((m: any) => m.toRecipients.map((t: any) => t.emailAddress).join()), ["ana@x.com", "beto@x.com", "caro@x.com"]);
  assert.ok(G.creados.every((c: any) => c.auto_recurring.repetitions === 3)); assert.deepEqual(G.creados.map((c: any) => c.auto_recurring.transaction_amount), [38000, 25667]);
  const [a, b] = planes(); assert.ok(mail(0).emailHtmlContent.includes(a.codigo) && !mail(0).emailHtmlContent.includes(b.codigo)); assert.match(mail(1).emailHtmlContent, /Hola Beto y Caro/);
  assert.ok((await planTres("enviar", HOY, "info@x.com") as any).error);
  DB.TutConfig.find((x: any) => x._id === "planTres").valor = JSON.stringify({ permiso: "enviar-" + HOY, lista: [{ id: "ana", total: 114000 }] });
  const r2: any = await planTres("enviar", HOY, "info@x.com"); assert.deepEqual([r2.enviados, r2.ya], [0, 1]); assert.equal(G.creados.length, 2);
});
test("el link abre una sola vez", async () => {
  arma("enviar-" + HOY); await planTres("enviar", HOY, "info@x.com"); const [a] = planes();
  assert.equal((await abrir(a.codigo)).url, "https://mp/1"); G.subs = [{ status: "authorized" }]; assert.match((await abrir(a.codigo)).aviso || "", /ya está activo/); assert.ok((await abrir("zzz")).aviso);
});
test("los cobros cubren los meses de a poco y no se duplican", async () => {
  arma("enviar-" + HOY); await planTres("enviar", HOY, "info@x.com"); const [a, b] = planes();
  const pg = (id: number, c: any) => ({ id, status: "approved", transaction_amount: c.cuota, operation_type: "recurring_payment", description: motivo(c.codigo), payer: { email: "otro@x.com" }, date_approved: hoyReal + "T15:00:00Z", metadata: {} });
  const n = (id: string) => DB.FinCobros.filter((x: any) => x.alumnoId === id && x.monto > 1).map((x: any) => x.mes + ":" + x.monto);
  await registrarPago(pg(1, a)); await registrarPago(pg(1, a)); assert.deepEqual(n("ana"), ["2026-09:28500"]);
  await registrarPago(pg(2, a)); await registrarPago(pg(3, a)); assert.deepEqual(n("ana"), ["2026-09:28500", "2026-10:28500", "2026-11:28500", "2026-12:28500"]);
  assert.match((await abrir(a.codigo)).aviso || "", /ya figuran pagas/);
  await registrarPago(pg(4, b)); assert.deepEqual(n("caro"), []); await registrarPago(pg(5, b)); assert.deepEqual(n("beto"), ["2026-11:19250"]); assert.deepEqual(n("caro"), ["2026-11:19250"]);
});
