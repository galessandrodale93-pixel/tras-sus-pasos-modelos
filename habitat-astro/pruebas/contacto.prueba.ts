import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { vacia, DB as D0 } from "./wix.js";
import { celular } from "../src/lib/contacto";
import { GET, POST } from "../src/pages/api/kh-contacto";

const DB = D0 as Record<string, any>;
const S: Record<string, any> = { ana: { id: "socio-ana-1", loginEmail: "Ana@Mail.com", contact: { firstName: "Ana" } }, sinmail: { id: "socio-fb-1" } };
beforeEach(() => { vacia({}); globalThis.fetch = (async (_u: unknown, o: any) => { const m = S[o?.headers?.authorization]; return m ? Response.json({ member: m }) : new Response("", { status: 401 }); }) as typeof fetch; });
const h = (t: string) => ({ "x-habitat-auth": t });
const ve = async (t: string) => { const r = (await GET({ request: new Request("https://h/", { headers: h(t) }) } as never)) as Response; return { s: r.status, j: (await r.json()) as any }; };
const pone = async (t: string, b: unknown) => { const r = (await POST({ request: new Request("https://h/", { method: "POST", headers: h(t), body: JSON.stringify(b) }) } as never)) as Response; return { s: r.status, j: (await r.json()) as any }; };
const bien = { nombre: "Ana Pérez", celular: "011 15 2345-6789", rama: "kids", novedades: false, permiso: true };

test("el celular queda siempre con el mismo formato", () => {
  for (const t of ["11 2345 6789", "011 15 2345-6789", "+54 9 11 2345 6789", "5491123456789", "+54 11 2345 6789", "541123456789"]) assert.equal(celular(t), "+5491123456789", t);
  assert.equal(celular("0341 15 234 5678"), "+5493412345678"); assert.equal(celular("+598 99 123 456"), "+59899123456"); assert.equal(celular("0034 612 345 678"), "+34612345678");
  for (const t of ["", "123", "2345 6789", "11 1111 1111", "hola", "+54 9 11 2345"]) assert.equal(celular(t), "", t);
});
test("se pide una sola vez, y queda con el mail de la cuenta", async () => {
  assert.deepEqual((await ve("ana")).j, { falta: true, nombre: "Ana", mail: true });
  assert.equal((await pone("ana", { ...bien, mail: "otra@persona.com" })).j.ok, true);
  const f = DB.KhContactos[0]; assert.equal(f._id, "socio-ana-1"); assert.equal(f.celular, "+5491123456789"); assert.equal(f.email, "ana@mail.com"); assert.equal(f.novedades, false);
  assert.equal((await ve("ana")).j.falta, false);
});
test("si la cuenta no trae mail (Facebook), se pide", async () => {
  assert.equal((await ve("sinmail")).j.mail, false); assert.equal((await pone("sinmail", bien)).j.error, "mail");
  assert.equal((await pone("sinmail", { ...bien, mail: "fb@mail.com" })).j.ok, true); assert.equal((await ve("sinmail")).j.falta, false);
});
test("sin sesión no se ve ni se guarda nada, y sin permiso tampoco", async () => {
  assert.equal((await ve("nadie")).s, 401); assert.equal((await pone("nadie", bien)).s, 401);
  assert.equal((await pone("ana", { ...bien, permiso: false })).j.error, "permiso"); assert.equal((await pone("ana", { ...bien, celular: "123" })).j.error, "celular"); assert.equal((DB.KhContactos || []).length, 0);
});
