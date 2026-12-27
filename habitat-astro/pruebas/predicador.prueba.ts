import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { vacia, DB as D0 } from "./wix.js";
import { DELETE, GET, POST } from "../src/pages/api/predicador";

const DB = D0 as Record<string, any>; let red: any[] = [];
beforeEach(() => {
  vacia({}); red = [];
  const S: Record<string, any> = { ana: { id: "s1", loginEmail: "Ana@Mail.com", loginEmailVerified: true, contact: { firstName: "Ana" } }, eva: { id: "s2", loginEmail: "eva@mail.com", loginEmailVerified: true } };
  globalThis.fetch = (async (_u: unknown, o: any) => { const m = S[o?.headers?.authorization]; return m ? Response.json({ member: m }) : new Response("", { status: 401 }); }) as typeof fetch;
  (globalThis as any).RED9 = async (u: string, o: any) => { red.push({ u, b: JSON.parse(o.body) }); return Response.json({}); };
});
const va = async (f: any, t: string, b?: unknown) => { const r = (await f({ request: new Request("https://h/", { method: b ? "POST" : "GET", headers: t ? { "x-habitat-auth": t } : {}, body: b ? JSON.stringify(b) : undefined }) })) as Response; return { s: r.status, j: (await r.json()) as any }; };
const D = { nombre: "Ana <b>Paz</b>", mail: "otra@mail.com", cel: "+54 11 5555-1234", iglesia: "Casa", lugar: "Rosario, Argentina", ok: false };

test("guarda una fila por cuenta, con el mail de la sesión", async () => {
  assert.equal((await va(GET, "ana")).j.datos.nombre, "Ana");
  assert.equal((await va(POST, "ana", D)).j.ok, true); const f = DB.Predicadores[0];
  assert.equal(f._id, "s1"); assert.equal(f.mail, "ana@mail.com"); assert.ok(!/[<>]/.test(f.title)); assert.equal(f.novedades, false); assert.equal(red.length, 0);
  await va(POST, "ana", { ...D, iglesia: "Otra", ok: true }); assert.equal(DB.Predicadores.length, 1); assert.equal(DB.Predicadores[0].iglesia, "Otra"); assert.equal(red.length, 1);
});
test("cada uno ve lo suyo, y sin sesión no hay nada", async () => {
  await va(POST, "ana", D); assert.equal((await va(GET, "eva")).j.datos.cel, "");
  assert.equal((await va(GET, "")).s, 401); assert.equal((await va(POST, "nadie", D)).s, 401); assert.equal((await va(POST, "ana", { ...D, cel: "12" })).s, 400);
});
test("puede borrar lo propio", async () => { await va(POST, "ana", D); await va(POST, "eva", D); await va(DELETE, "ana"); assert.deepEqual(DB.Predicadores.map((x: any) => x._id), ["s2"]); });
