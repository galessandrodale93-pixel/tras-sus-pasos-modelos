import test from "node:test";
import assert from "node:assert/strict";
import { DB, vacia } from "./wix.js";
import { GET, POST } from "../src/pages/api/esdras";
import { tachar, seGuarda, vencidas } from "../src/lib/esdrasRegistro";
const K = "sk-ant-prueba", pide = (b: unknown, h: Record<string, string> = {}) => POST({ request: new Request("https://www.habitat-cfm.org/api/esdras", { method: "POST", headers: { origin: "https://www.habitat-cfm.org", ...h }, body: typeof b === "string" ? b : JSON.stringify(b) }) } as never) as Promise<Response>;
let va: any[] = [], da: any = {}, st = 200; const real = globalThis.fetch;
globalThis.fetch = (async (u: any, o: any) => { va.push({ u: String(u?.url || u), b: JSON.parse(o.body), h: new Headers(o.headers) }); return new Response(JSON.stringify(da), { status: st, headers: { "content-type": "application/json" } }); }) as never;
const ok = (c: unknown[], s = "end_turn") => ({ id: "m", type: "message", role: "assistant", model: "claude-haiku-5-5", content: c, stop_reason: s, usage: { input_tokens: 1, output_tokens: 1 } });
const claves = (v?: string) => { vacia(v ? { claves: { ESDRAS_API_KEY: v }, EsdrasGuia: [{ _id: "guia", texto: "INSTRUCCIONES INVENTADAS" }] } : {}); va = []; st = 200; };
test("sin clave no llama a nadie", async () => { claves(); assert.deepEqual(await (await GET({} as never) as Response).json(), { listo: false }); const r = await pide({ q: "hola" }); assert.equal(r.status, 503); assert.equal((await r.json()).motivo, "sin_clave"); assert.equal(va.length, 0); });
test("sin sus instrucciones no contesta", async () => { vacia({ claves: { ESDRAS_API_KEY: K } }); va = []; assert.equal((await pide({ q: "hola" })).status, 503); assert.equal(va.length, 0); });
test("con clave (aunque traiga espacios) responde con Haiku y no la muestra", async () => { claves(" " + K + "\n"); assert.deepEqual(await (await GET({} as never) as Response).json(), { listo: true }); da = ok([{ type: "text", text: "Hola" }]); const t = await (await pide({ q: "¿Quién fue Rut?", mat: "x", hist: [{ role: "user", content: "a" }, { role: "assistant", content: "b" }] })).text(); assert.deepEqual(JSON.parse(t), { texto: "Hola" }); assert.ok(!t.includes(K)); assert.equal(va[0].b.model, "claude-haiku-5-5"); assert.equal(va[0].b.system[0].text, "INSTRUCCIONES INVENTADAS"); assert.ok(!t.includes("INVENTADAS")); assert.equal(va[0].b.messages.length, 3); assert.equal(va[0].h.get("authorization"), "Bearer " + K); });
test("va a buscar y vuelve con lo encontrado", async () => { claves(K); const a = [{ type: "thinking", thinking: "…", signature: "s" }, { type: "tool_use", id: "t1", name: "leer_pasaje", input: { cita: "Rut 1" } }]; da = ok(a, "tool_use"); const r = await (await pide({ q: "Rut" })).json(); assert.equal(r.pide[0].name, "leer_pasaje"); da = ok([{ type: "text", text: "Listo" }]); const r2 = await (await pide({ q: "Rut", pasos: [{ a: r.a, r: [{ id: "t1", t: "1 Aconteció" }] }] })).json(); assert.equal(r2.texto, "Listo"); const m = va[1].b.messages; assert.deepEqual(m[1].content, a); assert.equal(m[2].content[0].content, "1 Aconteció"); });
test("en la última vuelta tiene que responder", async () => { claves(K); da = ok([{ type: "text", text: "x" }]); const p = Array.from({ length: 6 }, (_, i) => ({ a: [{ type: "tool_use", id: "t" + i, name: "leer_pasaje", input: {} }], r: [] })); await pide({ q: "Rut", pasos: p }); assert.equal(va[0].b.tool_choice.type, "none"); assert.equal((await pide({ q: "Rut", pasos: [...p, p[0]] })).status, 400); });
test("rechaza lo que no corresponde", async () => { claves(K); assert.equal((await pide("no")).status, 400); assert.equal((await pide({ q: "" })).status, 400); assert.equal((await pide({ q: "a" }, { origin: "https://otra.com" })).status, 403); assert.equal((await pide({ q: "a", pasos: [{ a: [{ type: "tool_use", id: "x", name: "borrar", input: {} }], r: [] }] })).status, 400); assert.equal(va.length, 0); });
test("sin saldo y clave equivocada se distinguen", async () => { claves(K); st = 400; da = { type: "error", error: { type: "invalid_request_error", message: "Your credit balance is too low" } }; assert.equal((await (await pide({ q: "a" })).json()).motivo, "sin_saldo"); st = 401; da = { type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } }; assert.equal((await (await pide({ q: "a" })).json()).motivo, "clave_mal"); });
test("un robot se frena por minuto", async () => { claves(K); da = ok([{ type: "text", text: "x" }]); const S: number[] = []; for (let i = 0; i < 22; i++) S.push((await pide({ q: "a" }, { "cf-connecting-ip": "1.1.1.1" })).status); assert.equal(S.filter((x) => x === 200).length, 20); assert.equal(S[21], 429); assert.equal((await pide({ q: "a" }, { "cf-connecting-ip": "2.2.2.2" })).status, 200); });
test("la pregunta se guarda sin nada de la persona, y solo si no pidió lo contrario", async () => { claves(K); da = ok([{ type: "text", text: "Rut era moabita" }]); await pide({ q: "¿Quién fue Rut? ana@mail.com 11 5555-1234" }, { "cf-connecting-ip": "9.9.9.9", "user-agent": "X" }); await pide({ q: "¿Y Booz?", ng: 1 }); await pide({ q: "Mi esposo me pega, ¿qué hago?" }); const L = DB.EsdrasPreguntas; assert.equal(L.length, 1); assert.equal(L[0].title, "¿Quién fue Rut? [mail] [número]"); const t = JSON.stringify(L); assert.ok(!t.includes("9.9.9.9") && !t.includes("ana@")); assert.deepEqual(Object.keys(L[0]).filter((k) => k[0] !== "_").sort(), ["fecha", "respuesta", "seguida", "title"]); });
test("si guardar falla, Esdras responde igual", async () => { claves(K); da = ok([{ type: "text", text: "x" }]); DB.EsdrasPreguntas = null; assert.equal((await pide({ q: "¿Quién fue Rut?" })).status, 200); });
test("tacha datos y conserva las citas", () => { assert.equal(tachar("Juan 3:16 y 1 Reyes 19:11-13, en 586 a. C."), "Juan 3:16 y 1 Reyes 19:11-13, en 586 a. C."); assert.equal(tachar("soy @pepe_1 www.x.com"), "soy [usuario] [enlace]"); assert.ok(seGuarda("¿Qué es jésed?")); assert.ok(!seGuarda("quiero morir")); });
test("a los 90 días se borran", async () => { claves(K); DB.EsdrasPreguntas = [{ _id: "a", fecha: "2026-01-01" }, { _id: "b", fecha: "2026-12-20" }]; assert.equal(await vencidas("2026-12-26"), 1); assert.deepEqual(DB.EsdrasPreguntas.map((x: any) => x._id), ["b"]); });
test("desde Preacheroom suma su modo y ofrece solo lo que la página sabe buscar", async () => {
  claves(K); da = ok([{ type: "text", text: "x" }]); DB.EsdrasGuia.push({ _id: "predica", texto: "MODO INVENTADO" });
  assert.equal((await pide({ q: "¿Cómo cierro mi prédica?", modo: "predica" })).status, 200);
  const b = va.at(-1).b; assert.deepEqual(b.system.map((y: any) => y.text), ["INSTRUCCIONES INVENTADAS", "MODO INVENTADO"]); assert.deepEqual(b.tools.map((y: any) => y.name).sort(), ["buscar_versiculos", "estudiar_versiculo", "leer_pasaje", "palabra_original"]);
  await pide({ q: "hola" }); assert.equal(va.at(-1).b.system.length, 1); assert.ok(va.at(-1).b.tools.length > 4);
});
const AP = "a1b2c3d4e5f6a7b8c9d0e1f2", fila = () => DB.EsdrasUso[0];
test("20 preguntas por persona cada 4 días, y avisa cuándo vuelve", async () => {
  claves(K); da = ok([{ type: "text", text: "x" }]);
  for (let i = 1; i <= 20; i++) { const r = await pide({ q: "a", ap: AP }), j = await r.json(); assert.equal(r.status, 200); assert.equal(j.quedan, 20 - i); }
  const n = va.length, r = await pide({ q: "a", ap: AP }), j = await r.json(); assert.equal(r.status, 429); assert.equal(j.motivo, "tope"); assert.equal(va.length, n);
  const d = Date.parse(j.vuelve) - Date.now(); assert.ok(d > 3.99 * 864e5 && d <= 4 * 864e5); assert.equal(fila().topes, 1); assert.equal(fila().total, 20);
  assert.equal((await pide({ q: "a", ap: "f".repeat(24) })).status, 200);
  fila().desde = new Date(Date.now() - 4.01 * 864e5).toISOString(); assert.equal((await (await pide({ q: "a", ap: AP })).json()).quedan, 19); assert.equal(fila().tandas, 2); assert.equal(fila().total, 21);
  assert.ok(!JSON.stringify(DB.EsdrasUso).includes(AP));
});
test("la última pregunta puede ir a buscar y terminar; un error no descuenta", async () => {
  claves(K); da = ok([{ type: "text", text: "x" }]); await pide({ q: "a", ap: AP }); fila().n = 19;
  const a = [{ type: "tool_use", id: "t1", name: "leer_pasaje", input: {} }]; da = ok(a, "tool_use"); assert.equal((await pide({ q: "a", ap: AP })).status, 200); assert.equal(fila().n, 20);
  da = ok([{ type: "text", text: "Listo" }]); assert.equal((await (await pide({ q: "a", ap: AP, pasos: [{ a, r: [] }] })).json()).texto, "Listo"); assert.equal(fila().n, 20);
  fila().n = 5; st = 500; da = {}; await pide({ q: "a", ap: AP }); assert.equal(fila().n, 5);
});
test("con cuenta cuenta la cuenta, desde cualquier aparato; si el conteo falla, responde igual", async () => {
  claves(K); da = ok([{ type: "text", text: "x" }]); const antes = globalThis.fetch;
  globalThis.fetch = (async (u: any, o: any) => String(u).includes("/members/") ? Response.json({ member: { id: "s1" } }) : antes(u, o)) as never;
  try { await pide({ q: "a", ap: AP }, { "x-habitat-auth": "t" }); await pide({ q: "a", ap: "f".repeat(24) }, { "x-habitat-auth": "t" }); assert.equal(DB.EsdrasUso.length, 1); assert.equal(fila().n, 2); assert.equal(fila().title, "cuenta"); } finally { globalThis.fetch = antes; }
  DB.EsdrasUso = null; assert.equal((await pide({ q: "a", ap: AP })).status, 200);
});
test.after(() => { globalThis.fetch = real; });
