import { test } from "node:test";
import assert from "node:assert/strict";
import { DB, vacia } from "./wix.js";
import { POST } from "../src/pages/api/crm-nuevos";
const G = globalThis as Record<string, any>, hace = (m: number) => new Date(Date.now() - m * 60000).toISOString();
const con = (m: string, et: string[], socio = "", min = 30) => ({ createdDate: hace(min), primaryInfo: { email: m }, memberInfo: socio ? { memberId: socio } : undefined, info: { name: { first: "Ana", last: "Paz" }, labelKeys: { items: et } } });
test("avisa quién se anotó, sin las cuentas de Kids & Hero ni los menores, una sola vez y sin mostrar nada", async () => {
  const V: any[] = []; let anda = false;
  vacia({ TutConfig: [{ _id: "glowAviso", valor: "a".repeat(32) }, { _id: "crmMarca", valor: hace(60) }], KhContactos: [{ _id: "k2", email: "chico@m.com" }], InsPersonas: [{ _id: "1", title: "Beto Sol", email: "beto@m.com", telefono: "1140001111", programa: "Liderazgo", edad: "30", alta: hace(20) }, { _id: "2", title: "Menor", email: "menor@m.com", edad: "15", alta: hace(20) }, { _id: "3", title: "Vieja", email: "vieja@m.com", alta: hace(900) }] });
  G.RED9 = async () => new Response(JSON.stringify({ contacts: [con("ana@m.com", ["custom.desde-everoom-x"], "s1"), con("form@m.com", ["custom.registro"]), con("k@m.com", ["custom.desde-kids-hero-x"], "k1"), con("chico@m.com", ["custom.desde-campus-x"], "k2"), con("sin@m.com", [], "s3"), con("recien@m.com", [], "", 1)] }), { status: 200 });
  globalThis.fetch = (async (_u: any, o: any) => { if (anda) V.push(JSON.parse(o.body)); return new Response("{}", { status: anda ? 200 : 500 }); }) as typeof fetch;
  const va = async () => (await POST({} as any)) as Response, marca = () => DB.TutConfig.find((x: any) => x._id === "crmMarca").valor, antes = marca();
  assert.equal((await va()).status, 500); assert.equal(marca(), antes, "si el CRM no contesta, se reintenta");
  anda = true; const r = await va(); assert.deepEqual(await r.json(), { ok: true }); assert.equal(V.length, 1); assert.equal(V[0].op, "gente");
  assert.deepEqual(V[0].l.map((x: any) => [x.m, x.q]), [["ana@m.com", "Cuenta en Everoom"], ["form@m.com", "Formulario de la web"], ["beto@m.com", "Inscripción: Liderazgo"]]);
  await va(); assert.equal(V.length, 1); delete G.RED9;
});
