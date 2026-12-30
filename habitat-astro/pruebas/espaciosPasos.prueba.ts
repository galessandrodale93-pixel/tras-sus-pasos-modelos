import test from "node:test";
import assert from "node:assert/strict";
import { DB, vacia } from "./wix.js";
import { GET, POST } from "../src/pages/api/espacios-pasos";
const G: Record<string, any> = { dina: { id: "s-1", loginEmail: "dina@x.test", loginEmailVerified: true }, tom: { id: "s-2", loginEmail: "tom@x.test", loginEmailVerified: true } };
globalThis.fetch = (async (_u: any, o: any) => { const m = G[o.headers.authorization]; return new Response(JSON.stringify(m ? { member: m } : {}), { status: m ? 200 : 401 }); }) as any;
const U = "https://www.habitat-cfm.org/api/espacios-pasos", ver = (a = "", s = "") => GET({ request: new Request(U + s, { headers: a ? { "x-habitat-auth": a } : {} }), url: new URL(U + s) } as never) as Promise<Response>;
const va = (b: unknown) => POST({ request: new Request(U, { method: "POST", body: JSON.stringify(b) }) } as never) as Promise<Response>;
const V = (o = {}) => ({ id: "eabcdefghij12", esp: "everoom", t0: Date.now(), n: 1, max: 1, p: { 1: 0 }, cam: "inicio", cta: false, ap: "Android", de: "instagram", vuelve: false, tester: false, seg: 3, ...o });
test("el contador de los espacios: una fila por visita, vale lo más nuevo y solo lo ve la dirección", async () => {
  vacia({ TutTutores: [{ _id: "d", email: "dina@x.test", rol: "director" }, { _id: "t", email: "tom@x.test", rol: "tutor" }] });
  await va(V({ n: 2, max: 3, p: { 1: 0, 2: 30, 3: 120 }, cam: "inicio>estudio-asc-5" })); await va(V()); assert.equal(DB.EspPasos.length, 1); assert.equal(DB.EspPasos[0].max, 3);
  await va(V({ id: "eequipo1234567", tester: true })); await va(V({ id: "eraro123456789", cam: "<b>hola", de: "Ana@x.test", ap: "x", nombre: "Ana" }));
  const raro = DB.EspPasos.find((x: any) => x._id === "eraro123456789"); assert.equal(raro.camino + raro.origen + raro.aparato, ""); assert.ok(!JSON.stringify(raro).includes("Ana"));
  for (const m of [{ id: "x" }, { esp: "otro" }, { t0: 5 }]) assert.equal((await va(V(m))).status, 400);
  assert.equal((await ver()).status, 403); assert.equal((await ver("tom")).status, 403);
  const j = await (await ver("dina", "?dias=1")).json(); assert.equal(j.visitas.length, 2); assert.deepEqual(j.visitas[0].c, ["inicio", "estudio-asc-5"]);
  assert.equal((await (await ver("dina", "?dias=1&equipo=1")).json()).visitas.length, 3);
});
