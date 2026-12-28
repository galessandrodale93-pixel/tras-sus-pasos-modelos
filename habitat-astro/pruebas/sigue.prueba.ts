import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { vacia, DB as D0 } from "./wix.js";
import { POST } from "../src/pages/api/kh-sigue";

const DB = D0 as Record<string, any>;
let socio: any, sale = true; const mails: any[] = [];
beforeEach(() => {
  socio = { id: "socio-0001", loginEmail: "Mama@Ejemplo.com", loginEmailVerified: true }; sale = true; mails.length = 0;
  vacia({ claves: { MP_ACCESS_TOKEN: "x" }, TutConfig: [{ _id: "khPlan", valor: '{"id":"REAL","init_point":"https://mp/real"}' }], Perfiles: [{ _id: "personaje-1", _owner: "socio-0001" }, { _id: "personaje-9", _owner: "otro-0009" }] });
  globalThis.fetch = (async (u: unknown) => String(u).includes("members/my") ? Response.json({ member: socio }) : /preapproval\/sub-1/.test(String(u)) ? Response.json({ id: "sub-1", status: "authorized", preapproval_plan_id: "REAL" }) : Response.json({ results: [] })) as never;
  (globalThis as any).RED9 = async (_u: unknown, o: any) => { if (sale) mails.push(JSON.parse(o.body).emailTransmission); return new Response("{}", { status: sale ? 200 : 428 }); };
});
const P = async (b: unknown, tk: string | null = "t") => { const r = (await POST({ request: new Request("https://h/", { method: "POST", body: JSON.stringify(b), headers: tk ? { "x-habitat-auth": tk } : {} }) } as never)) as Response; return { s: r.status, j: (await r.json()) as any }; };
const yo = { perfil: "personaje-1", rama: "kids", email: "otro@x.com" };

test("el mail va al correo de la cuenta, con los pases y el enlace a la web", async () => {
  assert.deepEqual((await P(yo)).j, { ok: true }); assert.equal(mails.length, 1);
  assert.equal(mails[0].toRecipients[0].emailAddress, "mama@ejemplo.com");
  for (const t of ["$7.000", "$12.000", "jugar.html?app=web", "persona adulta"]) assert.ok(mails[0].emailHtmlContent.includes(t), t);
});
test("un mail por semana y tres en total", async () => {
  await P(yo); assert.deepEqual((await P(yo)).j, { ok: true, ya: true }); assert.equal(mails.length, 1);
  for (let i = 0; i < 4; i++) { DB.KhPases[0].revisado = new Date(Date.now() - 8 * 864e5).toISOString(); await P(yo); }
  assert.equal(mails.length, 3);
});
test("si el mail no sale se dice, y la próxima vez se vuelve a intentar", async () => { sale = false; assert.equal((await P(yo)).s, 502); sale = true; assert.deepEqual((await P(yo)).j, { ok: true }); });
test("sin sesión, con un personaje ajeno o con el correo sin confirmar no sale nada", async () => {
  assert.equal((await P(yo, null)).s, 401); assert.equal((await P({ ...yo, perfil: "personaje-9" })).s, 403);
  socio.loginEmailVerified = false; assert.equal((await P(yo)).s, 409); assert.equal(mails.length, 0);
});
test("quien ya tiene el pase sigue jugando y no recibe mail", async () => { DB.KhPases = [{ _id: "sub-1", title: "socio-0001", estado: "authorized", tipo: "familia" }]; assert.deepEqual((await P(yo)).j, { activo: true }); assert.equal(mails.length, 0); });
