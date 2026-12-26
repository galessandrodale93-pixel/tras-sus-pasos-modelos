import test from "node:test";
import assert from "node:assert/strict";
import { DB, vacia } from "./wix.js";
import { apodoLimpio, lunes, sumar, tabla, TOPE_DIA } from "../src/lib/ranking";
import { hoyAR } from "../src/lib/sem";
import { GET, POST } from "../src/pages/api/ranking";
const G: Record<string, any> = { ana: { id: "s-ana", loginEmail: "ana@x.test", loginEmailVerified: true }, leo: { id: "s-leo", loginEmail: "leo@x.test", loginEmailVerified: true }, sin: { id: "s-sin", loginEmail: "ana@x.test", loginEmailVerified: false } };
const real = globalThis.fetch; globalThis.fetch = (async (_u: any, o: any) => { const m = G[o.headers.authorization]; return new Response(JSON.stringify(m ? { member: m } : {}), { status: m ? 200 : 401 }); }) as any;
const W = "https://www.habitat-cfm.org/api/ranking", ver = async (q = "") => (await (await GET({ request: new Request(W, { headers: q ? { "x-habitat-auth": q } : {} }) } as never) as Response).json());
const va = async (q: string, b: unknown, h: Record<string, string> = {}) => { const r = await POST({ request: new Request(W, { method: "POST", headers: { origin: "https://www.habitat-cfm.org", ...(q ? { "x-habitat-auth": q } : {}), ...h }, body: JSON.stringify(b) }) } as never) as Response; return { s: r.status, j: await r.json() }; };
const cero = () => vacia({ TutAlumnos: [{ _id: "a", email: "ana@x.test", carreras: "Maranata y Liderazgo", activo: true }, { _id: "l", email: "leo@x.test", carreras: "Liderazgo", activo: true }] });
test("la semana arranca el lunes", () => { assert.equal(lunes("2026-12-26"), "2026-12-21"); assert.equal(lunes("2026-12-27"), "2026-12-21"); assert.equal(lunes("2026-12-28"), "2026-12-28"); });
test("suma una vez cada envío, con topes, y el lunes vuelve a cero", () => {
  let f = sumar({ _id: "x" }, "lote-01", { "2026-12-26": 10, "2026-12-20": 50, "2026-12-27": 9, malo: 4, "2026-12-25": -5 }, "2026-12-26"); assert.equal(f.puntos, 10);
  f = sumar(f, "lote-01", { "2026-12-26": 10 }, "2026-12-26"); assert.equal(f.puntos, 10); for (let i = 0; i < 9; i++) f = sumar(f, "mas-" + i, { "2026-12-26": 9999 }, "2026-12-26"); assert.equal(f.puntos, TOPE_DIA);
  f = sumar(f, "lote-02", { "2026-12-28": 7 }, "2026-12-28"); assert.equal(f.puntos, 7); assert.equal(sumar({ _id: "x", dias: "roto", lotes: "roto" }, "lote-03", null, "2026-12-26").puntos, 0);
});
test("apodos: letras y números, sin insultos, teléfonos ni nombres de la casa", () => { for (const a of ["Cami", "José 7", "Ñandú", "Luz.del.alba"]) assert.ok("apodo" in apodoLimpio(a), a); for (const a of ["", "a", "x".repeat(19), "<b>hola", "11555588", "ana 1155558", "Put0", "p.u.t.a", "Esdras", "Habitat CFM", "ana@x.test", null, {}]) assert.ok("error" in apodoLimpio(a), String(a)); });
test("la tabla comparte puestos, muestra a los vecinos y esconde lo oculto", () => {
  const L = Array.from({ length: 12 }, (_, i) => ({ _id: "p" + i, title: "P" + i, puntos: 100 - i })), T = tabla(L, "p9"); assert.deepEqual(T.lista.map((x) => x.p), [1, 2, 3, 4, 5, 9, 10, 11]); assert.equal(T.gente, 12); assert.equal(T.lista.find((x) => x.yo)!.a, "P9");
  assert.deepEqual(tabla([{ _id: "a", title: "A", puntos: 5 }, { _id: "b", title: "B", puntos: 5 }, { _id: "c", title: "C", puntos: 1 }, { _id: "d", title: "D", puntos: 9, oculto: true }, { _id: "e", title: "E", puntos: 0 }]).lista.map((x) => x.p + x.a), ["1A", "1B", "3C"]);
});
test("de punta a punta: sumarse, sumar luz, grupo, cambiar apodo y salir", async () => {
  cero(); const h = hoyAR(); assert.deepEqual(await ver(), { todos: { lista: [], total: 0, gente: 0 }, cuenta: false });
  assert.equal((await va("", { op: "entrar", apodo: "Ana" })).s, 401); assert.equal((await va("ana", { op: "suma", lote: "lote-01", dias: { [h]: 5 } })).s, 409); assert.equal((await va("ana", { op: "entrar", apodo: "Anita" }, { origin: "https://otra.com" })).s, 403);
  assert.equal((await va("ana", { op: "entrar", apodo: "Anita" })).j.grupo.nombre, "Liderazgo"); assert.equal((await va("leo", { op: "entrar", apodo: "ANÍTA" })).s, 409); assert.equal((await va("leo", { op: "entrar", apodo: "Leo" })).s, 200);
  await va("ana", { op: "suma", lote: "lote-01", dias: { [h]: 12 } }); await va("ana", { op: "suma", lote: "lote-01", dias: { [h]: 12 } }); const r = await va("leo", { op: "suma", lote: "lote-02", dias: { [h]: 20 } });
  assert.deepEqual(r.j.todos.lista, [{ p: 1, a: "Leo", n: 20, yo: 1 }, { p: 2, a: "Anita", n: 12 }]); assert.equal(r.j.grupo.total, 32); const pub = JSON.stringify(await ver()); assert.ok(!/s-ana|x\.test|"yo"/.test(pub), pub);
  assert.equal((await va("ana", { op: "entrar", apodo: "Ani" })).j.yo.puntos, 12, "cambiar el apodo conserva la luz"); await va("ana", { op: "salir" }); assert.equal(DB.BibRanking.length, 1); assert.equal((await ver("ana")).yo, undefined);
});
test("un correo sin verificar no entra al grupo de otra persona", async () => { cero(); assert.equal((await va("sin", { op: "entrar", apodo: "Otra" })).j.grupo, undefined); });
test.after(() => { globalThis.fetch = real; });
