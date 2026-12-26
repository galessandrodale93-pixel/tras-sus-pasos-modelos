import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { vacia, DB as D0 } from "./wix.js";
import { GET as ve, POST as pone } from "../src/pages/api/kh-pase";

const DB = D0 as Record<string, any>;
// Mercado Pago de mentira: dos suscripciones, una del plan real y otra del de prueba
let caido = false; const SUB: Record<string, any> = { "sub-real-1": { id: "sub-real-1", status: "authorized", preapproval_plan_id: "REAL" }, "sub-prueba-1": { id: "sub-prueba-1", status: "authorized", preapproval_plan_id: "PRUEBA", date_created: new Date().toISOString() }, "sub-solo-1": { id: "sub-solo-1", status: "authorized", preapproval_plan_id: "SOLO" }, "sub-ajena-1": { id: "sub-ajena-1", status: "authorized", preapproval_plan_id: "OTRO" } };
globalThis.fetch = (async (u: unknown) => { const s = String(u); if (caido) return new Response("", { status: 500 }); const pl = /search\?preapproval_plan_id=(\w+)/.exec(s); if (pl) return Response.json({ results: Object.values(SUB).filter((x) => x.preapproval_plan_id === pl[1]) }); const m = /\/preapproval\/([\w-]+)$/.exec(s); if (m && SUB[m[1]]) return Response.json(SUB[m[1]]); return new Response("no", { status: 404 }); }) as typeof fetch;
beforeEach(() => { caido = false; vacia({ claves: { MP_ACCESS_TOKEN: "x" }, TutConfig: [{ _id: "khPlan", valor: '{"id":"REAL","init_point":"https://mp/real"}' }, { _id: "khPlanIndividual", valor: '{"id":"SOLO","init_point":"https://mp/solo"}' }, { _id: "khPlanTest", valor: '{"id":"PRUEBA","init_point":"https://mp/prueba"}' }, { _id: "khPruebaCuentas", valor: "equipo-1" }] }); });
const P = async (b: unknown) => { const r = (await pone({ request: new Request("https://h/", { method: "POST", body: JSON.stringify(b) }) } as never)) as Response; return { s: r.status, j: (await r.json()) as any }; };
const activo = async (u: string) => ((await ((await ve({ url: new URL("https://h/?u=" + u) } as never)) as Response).json()) as any).activo;

test("el plan real abre el pase", async () => { assert.equal((await P({ accion: "vincular", u: "familia-1", pid: "sub-real-1" })).j.activo, true); assert.equal(await activo("familia-1"), true); assert.equal((await P({ accion: "iniciar", u: "familia-1" })).j.url, "https://mp/real"); });
test("el plan de prueba ni se ofrece ni abre el pase", async () => {
  assert.equal((await P({ accion: "iniciar", u: "familia-1", prueba: true })).s, 400); assert.equal((await P({ accion: "vincular", u: "familia-1", pid: "sub-prueba-1" })).s, 400);
  DB.KhPases = [{ _id: "sub-prueba-1", title: "familia-1", estado: "authorized" }]; assert.equal(await activo("familia-1"), false); caido = true; assert.equal(await activo("familia-1"), false);
  caido = false; DB.KhPases = [{ _id: "ini-familia-1", title: "ini:familia-1", estado: "iniciado", rama: "PRUEBA", alta: new Date().toISOString() }]; assert.equal(await activo("familia-1"), false);
});
test("el equipo puede seguir probando con el plan de prueba", async () => { assert.equal((await P({ accion: "iniciar", u: "equipo-1", prueba: true })).j.url, "https://mp/prueba"); assert.equal((await P({ accion: "vincular", u: "equipo-1", pid: "sub-prueba-1" })).j.activo, true); assert.equal(await activo("equipo-1"), true); });
test("una suscripción de otro plan no sirve, y si Mercado Pago no responde vale lo último que se supo", async () => { assert.equal((await P({ accion: "vincular", u: "familia-1", pid: "sub-ajena-1" })).s, 400); await P({ accion: "vincular", u: "familia-2", pid: "sub-real-1" }); caido = true; assert.equal(await activo("familia-2"), true); });

const pase = async (u: string, p = "") => (await ((await ve({ url: new URL("https://h/?u=" + u + "&p=" + p) } as never)) as Response).json()) as any;
const chicos = (u: string, n: number) => Array.from({ length: n }, (_, i) => ({ _id: "personaje-" + u + "-" + (i + 1), _owner: u }));
test("individual: $7.000, un solo jugador, y el lugar queda fijo", async () => {
  DB.Perfiles = chicos("ana-0001", 2); assert.equal((await P({ accion: "iniciar", u: "ana-0001", tipo: "individual" })).j.url, "https://mp/solo");
  assert.deepEqual((await P({ accion: "vincular", u: "ana-0001", pid: "sub-solo-1" })).j, { activo: true, tipo: "individual" });
  assert.equal((await pase("ana-0001", "personaje-ana-0001-1")).activo, true); assert.deepEqual(await pase("ana-0001", "personaje-ana-0001-2"), { activo: false, lleno: true, cupo: 1, usados: 1 });
  assert.equal((await pase("ana-0001", "personaje-ana-0001-1")).activo, true);
});
test("familia: hasta 3 jugadores; al borrar uno se libera el lugar; los pases se suman", async () => {
  DB.Perfiles = chicos("fam-0001", 4); await P({ accion: "vincular", u: "fam-0001", pid: "sub-real-1" }); const n = (i: number) => "personaje-fam-0001-" + i;
  for (const i of [1, 2, 3]) assert.equal((await pase("fam-0001", n(i))).activo, true); assert.equal((await pase("fam-0001", n(4))).lleno, true);
  DB.Perfiles = DB.Perfiles.filter((x: any) => x._id !== n(2)); assert.equal((await pase("fam-0001", n(4))).activo, true);
  DB.Perfiles = chicos("fam-0001", 4); assert.equal((await pase("fam-0001", n(2))).activo, false); await P({ accion: "vincular", u: "fam-0001", pid: "sub-solo-1" }); assert.equal((await pase("fam-0001", n(2))).activo, true);
});
test("nadie ocupa un lugar con un personaje ajeno, y los programas de antes siguen andando", async () => {
  DB.Perfiles = chicos("otra-001", 1); await P({ accion: "vincular", u: "fam-0001", pid: "sub-real-1" });
  assert.equal((await pase("fam-0001", "personaje-otra-001-1")).activo, false); assert.equal((await pase("fam-0001")).activo, true);
});

test("el balance cuenta cada cuota una sola vez", () => {
  const t = readFileSync(process.env.WEB + "/assets/ingresos.js", "utf8"), a = t.indexOf("  var NO_SUMA"), b = t.indexOf("  var GUIA"), c = t.indexOf("  // Cada peso se cuenta"), d = t.indexOf("  function render()");
  const cobro = (_id: string, monto: number, x = {}) => ({ _id, monto, fecha: "2026-12-10", estado: "Aprobado", ...x }), I = { ingresos: [{ _id: "mp-101", tipo: "Cuota de alumno (MP)", monto: 30000 }, { _id: "mp2-102", tipo: "Transferencia entre cuentas propias", monto: 9000 }, { _id: "mp-103", tipo: "Cuota de alumno (MP)", monto: 8000 }] };
  const cobros = [cobro("mp-mp-101", 15000), cobro("mp-mp-101-p0", 15000), cobro("mp-mp2-102", 9000), cobro("mp-103-lorena", 8000), cobro("abc", 5000), cobro("def", 700, { estado: "Rechazado" }), cobro("mp-mp-999", 400)];
  const cuotas = new Function("I", "F", t.slice(a, b) + t.slice(c, d) + "; return cuotas;")(I, { data: () => ({ cobros }) }); assert.equal(cuotas("2026-12"), 9000 + 5000 + 400);
});
