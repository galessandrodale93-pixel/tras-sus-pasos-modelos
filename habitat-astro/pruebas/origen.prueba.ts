import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { vacia, DB as D0 } from "./wix.js";
import { POST } from "../src/pages/api/cuenta-origen";

const DB = D0 as Record<string, any>, ya = () => new Date().toISOString();
let S: Record<string, any> = {}, red: { u: string; b: any }[] = [], rota = false;
beforeEach(() => {
  vacia({}); red = []; rota = false;
  S = { nueva: { id: "s1", contactId: "c1", createdDate: ya(), loginEmail: "Ana@Mail.com", loginEmailVerified: true }, vieja: { id: "s2", contactId: "c2", createdDate: "2026-01-01T00:00:00Z", loginEmail: "v@mail.com" }, sinver: { id: "s3", contactId: "c3", createdDate: ya(), loginEmail: "x@mail.com", loginEmailVerified: false } };
  globalThis.fetch = (async (_u: unknown, o: any) => { const m = S[o?.headers?.authorization]; return m ? Response.json({ member: m }) : new Response("", { status: 401 }); }) as typeof fetch;
  (globalThis as any).RED9 = async (u: string, o: any) => { const b = JSON.parse(o.body); red.push({ u, b }); if (rota) return new Response("", { status: 403 }); return Response.json(u.endsWith("/v4/labels") ? { label: { key: "custom." + b.displayName } } : {}); };
});
const pone = async (t: string, b: unknown) => { const r = (await POST({ request: new Request("https://h/", { method: "POST", headers: t ? { "x-habitat-auth": t } : {}, body: JSON.stringify(b) }) } as never)) as Response; return { s: r.status, j: (await r.json()) as any }; };

test("una cuenta nueva queda con su origen y, si lo pidió, con las novedades", async () => {
  assert.equal((await pone("nueva", { origen: "Everoom", novedades: true })).j.nueva, true);
  const f = DB.CuentasOrigen[0]; assert.equal(f._id, "s1"); assert.equal(f.title, "Everoom"); assert.equal(f.novedades, true); assert.equal(f.etiquetado, true); assert.equal(f.falla, "");
  assert.deepEqual(red.find((x) => x.u.includes("/contacts/c1/labels"))!.b.labelKeys, ["custom.Desde Everoom", "custom.Quiere novedades"]);
  assert.equal(red.at(-1)!.b.subscription.email, "ana@mail.com");
  const n = red.length; assert.equal((await pone("nueva", { origen: "Campus" })).j.nueva, false); assert.equal(red.length, n); assert.equal(DB.CuentasOrigen[0].title, "Everoom");
});
test("sin la casilla no se anota a nadie; tampoco con el correo sin confirmar ni desde el juego", async () => {
  await pone("nueva", { origen: "Deeperoom" }); await pone("sinver", { origen: "Everoom", novedades: true });
  S.chico = { id: "s4", contactId: "c4", createdDate: ya(), loginEmail: "m@mail.com" }; await pone("chico", { origen: "Kids & Hero", novedades: true });
  assert.ok(DB.CuentasOrigen.length === 3 && DB.CuentasOrigen.every((f: any) => f.novedades === false)); assert.ok(!red.some((x) => x.u.includes("subscriptions") || x.b.displayName === "Quiere novedades"));
});
test("quien ya tenía cuenta no se toca, y sin sesión no se guarda nada", async () => {
  assert.equal((await pone("vieja", { origen: "Everoom", novedades: true })).j.nueva, false); assert.equal((await pone("", { origen: "Everoom" })).s, 401); assert.equal((await pone("nadie", { origen: "Everoom" })).s, 401);
  assert.equal((DB.CuentasOrigen || []).length, 0); assert.equal(red.length, 0);
});
test("un origen inventado va a Campus, y si Wix rechaza la etiqueta el dato queda igual", async () => {
  rota = true; await pone("nueva", { origen: "<b>x" }); const f = DB.CuentasOrigen[0];
  assert.equal(f.title, "Campus"); assert.equal(f.etiquetado, false); assert.match(f.falla, /403/);
});
