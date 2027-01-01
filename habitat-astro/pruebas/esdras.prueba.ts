import test from "node:test";
import assert from "node:assert/strict";
import { DB, vacia } from "./wix.js";
import { GET, POST } from "../src/pages/api/esdras";
import { olvida, viejas } from "../src/lib/esdrasTope";
import { conexion } from "../src/lib/esdrasBase";
import { tachar, seGuarda, vencidas } from "../src/lib/esdrasRegistro";
const K = "sk-ant-prueba", pide = (b: unknown, h: Record<string, string> = {}) => POST({ request: new Request("https://www.habitat-cfm.org/api/esdras", { method: "POST", headers: { origin: "https://www.habitat-cfm.org", ...h }, body: typeof b === "string" ? b : JSON.stringify(b) }) } as never) as Promise<Response>;
let va: any[] = [], da: any = {}, st = 200; const real = globalThis.fetch;
globalThis.fetch = (async (u: any, o: any) => { va.push({ u: String(u?.url || u), b: JSON.parse(o.body), h: new Headers(o.headers) }); return new Response(JSON.stringify(da), { status: st, headers: { "content-type": "application/json" } }); }) as never;
const ok = (c: unknown[], s = "end_turn") => ({ id: "m", type: "message", role: "assistant", model: "claude-haiku-5-5", content: c, stop_reason: s, usage: { input_tokens: 1, output_tokens: 1 } });
const claves = (v?: string) => { vacia(v ? { claves: { ESDRAS_API_KEY: v }, EsdrasGuia: [{ _id: "guia", texto: "INSTRUCCIONES INVENTADAS" }] } : {}); olvida(); va = []; st = 200; };
test("sin clave no llama a nadie", async () => { claves(); assert.deepEqual(await (await GET({} as never) as Response).json(), { listo: false }); const r = await pide({ q: "hola" }); assert.equal(r.status, 503); assert.equal((await r.json()).motivo, "sin_clave"); assert.equal(va.length, 0); });
test("sin sus instrucciones no contesta", async () => { vacia({ claves: { ESDRAS_API_KEY: K } }); va = []; assert.equal((await pide({ q: "hola" })).status, 503); assert.equal(va.length, 0); });
test("con clave (aunque traiga espacios) responde con Haiku y no la muestra", async () => { claves(" " + K + "\n"); assert.deepEqual(await (await GET({} as never) as Response).json(), { listo: true }); da = ok([{ type: "text", text: "Hola" }]); const t = await (await pide({ q: "¿Quién fue Rut?", mat: "x", hist: [{ role: "user", content: "a" }, { role: "assistant", content: "b" }] })).text(); assert.equal(JSON.parse(t).texto, "Hola"); assert.ok(!t.includes(K)); assert.equal(va[0].b.model, "claude-haiku-5-5"); assert.equal(va[0].b.system[0].text, "INSTRUCCIONES INVENTADAS"); assert.ok(!t.includes("INVENTADAS")); assert.equal(va[0].b.messages.length, 3); assert.equal(va[0].h.get("authorization"), "Bearer " + K); });
test("va a buscar y vuelve con lo encontrado", async () => { claves(K); const a = [{ type: "thinking", thinking: "…", signature: "s" }, { type: "tool_use", id: "t1", name: "leer_pasaje", input: { cita: "Rut 1" } }]; da = ok(a, "tool_use"); const r = await (await pide({ q: "Rut" })).json(); assert.equal(r.pide[0].name, "leer_pasaje"); da = ok([{ type: "text", text: "Listo" }]); const r2 = await (await pide({ q: "Rut", pasos: [{ a: r.a, r: [{ id: "t1", t: "1 Aconteció" }] }] })).json(); assert.equal(r2.texto, "Listo"); const m = va[1].b.messages; assert.deepEqual(m[1].content, a); assert.equal(m[2].content[0].content, "1 Aconteció"); });
test("en la última vuelta tiene que responder", async () => { claves(K); da = ok([{ type: "text", text: "x" }]); const p = Array.from({ length: 6 }, (_, i) => ({ a: [{ type: "tool_use", id: "t" + i, name: "leer_pasaje", input: {} }], r: [] })); await pide({ q: "Rut", pasos: p }); assert.equal(va[0].b.tool_choice.type, "none"); assert.equal((await pide({ q: "Rut", pasos: [...p, p[0]] })).status, 400); });
test("rechaza lo que no corresponde", async () => { claves(K); assert.equal((await pide("no")).status, 400); assert.equal((await pide({ q: "" })).status, 400); assert.equal((await pide({ q: "a" }, { origin: "https://otra.com" })).status, 403); assert.equal((await pide({ q: "a", pasos: [{ a: [{ type: "tool_use", id: "x", name: "borrar", input: {} }], r: [] }] })).status, 400); assert.equal(va.length, 0); });
test("sin saldo y clave equivocada se distinguen", async () => { claves(K); st = 400; da = { type: "error", error: { type: "invalid_request_error", message: "Your credit balance is too low" } }; assert.equal((await (await pide({ q: "a" })).json()).motivo, "sin_saldo"); st = 401; da = { type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } }; assert.equal((await (await pide({ q: "a" })).json()).motivo, "clave_mal"); });
test("un robot se frena por minuto", async () => { claves(K); da = ok([{ type: "text", text: "x" }]); await conCuenta(async () => { const S: number[] = [], H = { "x-habitat-auth": "s-robot" }; for (let i = 0; i < 22; i++) S.push((await pide({ q: "a" }, { ...H, "cf-connecting-ip": "1.1.1.1" })).status); assert.equal(S.filter((x) => x === 200).length, 20); const j = await (await pide({ q: "a" }, { ...H, "cf-connecting-ip": "1.1.1.1" })).json(); assert.equal(j.motivo, "despacio"); }); });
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
const AP = "a1b2c3d4e5f6a7b8c9d0e1f2", fila = (t = "aparato") => DB.EsdrasUso.find((x: any) => x.title === t), otro = (i: number) => String(i).padStart(24, "0");
// las sesiones inventadas: «s-ana» es Ana; «vencida» no vale; «caido» es Wix sin contestar. Sin lista es la sesión de quien la nombra
async function conCuenta(f: () => Promise<void>) {
  const antes = globalThis.fetch;
  globalThis.fetch = (async (u: any, o: any) => { if (!String(u?.url || u).includes("/members/")) return antes(u, o); const t = String(new Headers(o.headers).get("authorization")); return t === "caido" ? new Response("", { status: 503 }) : t.startsWith("s-") ? Response.json({ member: { id: t.replace(/-otro$/, "") } }) : new Response("{}", { status: 401 }); }) as never;
  try { await f(); } finally { globalThis.fetch = antes; }
}
let red = 10; const wifi = () => ({ "cf-connecting-ip": `10.0.0.${red++}` });
// 20 por minuto es el freno para robots: para llegar al tope se pregunta desde varias conexiones
test("con cuenta, 20 preguntas cada 4 días en cualquier aparato, y avisa cuándo vuelve", () => conCuenta(async () => {
  claves(K); da = ok([{ type: "text", text: "x" }]); const A = { "x-habitat-auth": "s-ana" };
  for (let i = 1; i <= 20; i++) { const r = await pide({ q: "a", ap: otro(i) }, { ...A, ...wifi() }), j = await r.json(); assert.equal(r.status, 200); assert.equal(j.quedan, 20 - i); assert.equal(j.cuenta, true); }
  const n = va.length, r = await pide({ q: "a", ap: otro(99) }, { "x-habitat-auth": "s-ana-otro", ...wifi() }), j = await r.json(); assert.equal(r.status, 429); assert.equal(j.motivo, "tope"); assert.equal(j.cuenta, true); assert.equal(va.length, n);
  const d = Date.parse(j.vuelve) - Date.now(); assert.ok(d > 3.99 * 864e5 && d <= 4 * 864e5); assert.equal(DB.EsdrasUso.length, 1); assert.equal(fila("cuenta").topes, 1); assert.equal(fila("cuenta").total, 20);
  assert.equal((await pide({ q: "a" }, { "x-habitat-auth": "s-beto", ...wifi() })).status, 200);
  olvida(); fila("cuenta").desde = new Date(Date.now() - 4.01 * 864e5).toISOString(); assert.equal((await (await pide({ q: "a" }, { ...A, ...wifi() })).json()).quedan, 19); assert.equal(fila("cuenta").tandas, 2); assert.equal(fila("cuenta").total, 21);
  assert.ok(!/s-ana|10\.0\.0/.test(JSON.stringify(DB.EsdrasUso)));
}));
test("sin cuenta, 3 para probar; al ingresar tiene sus 20", () => conCuenta(async () => {
  claves(K); da = ok([{ type: "text", text: "x" }]); const W = wifi();
  for (let i = 1; i <= 3; i++) { const j = await (await pide({ q: "a", ap: AP }, W)).json(); assert.equal(j.texto, "x"); assert.equal(j.quedan, 3 - i); assert.equal(j.cuenta, false); }
  const n = va.length, r = await pide({ q: "a", ap: AP }, W), j = await r.json(); assert.equal(r.status, 429); assert.equal(j.motivo, "tope"); assert.equal(j.cuenta, false); assert.equal(va.length, n);
  olvida(); assert.equal((await pide({ q: "a", ap: AP }, W)).status, 429, "sigue contado aunque el servidor empiece de nuevo");
  assert.equal((await (await pide({ q: "a", ap: AP }, { ...W, "x-habitat-auth": "s-ana" })).json()).quedan, 19);
  assert.equal((await pide({ q: "a", ap: AP }, { ...W, "x-habitat-auth": "vencida" })).status, 429, "una sesión que no vale no suma preguntas");
  assert.ok(!JSON.stringify(DB.EsdrasUso).includes(AP));
}));
test("callar el número del aparato no reinicia la cuenta", async () => {
  claves(K); da = ok([{ type: "text", text: "x" }]); const W = wifi(), S: number[] = [];
  for (const ap of [undefined, "", "corto", 7, null, "x".repeat(90)]) S.push((await pide({ q: "a", ap }, W)).status);
  assert.deepEqual(S, [200, 200, 200, 429, 429, 429]);
});
test("cambiar el número tampoco alcanza: la conexión tiene su tope, y quien ingresó sigue", () => conCuenta(async () => {
  claves(K); da = ok([{ type: "text", text: "x" }]); const W = wifi(); await pide({ q: "a", ap: otro(1) }, W);
  assert.equal(fila("red").n, 1); olvida(); fila("red").n = 117;
  const S: number[] = []; for (let i = 2; i < 7; i++) S.push((await pide({ q: "a", ap: otro(i) }, W)).status);
  assert.deepEqual(S, [200, 200, 200, 429, 429]);
  assert.equal((await pide({ q: "a" }, { ...W, "x-habitat-auth": "s-ana" })).status, 200);
  assert.equal((await pide({ q: "a", ap: otro(8) }, wifi())).status, 200, "otra conexión no se entera");
}));
test("en el wifi de una iglesia, 40 personas nuevas tienen sus 3 preguntas", async () => {
  claves(K); da = ok([{ type: "text", text: "x" }]); const real2 = Date.now; let t = real2(); Date.now = () => t;
  try { const W = wifi(); let bien = 0; for (let p = 0; p < 40; p++) for (let i = 0; i < 3; i++) { t += 3100; if ((await pide({ q: "a", ap: otro(p) }, W)).status === 200) bien++; } assert.equal(bien, 120); } finally { Date.now = real2; }
});
test("los pasos inventados no dan preguntas gratis", async () => {
  claves(K); da = ok([{ type: "text", text: "x" }]); const W = wifi(), pasos = [{ a: [{ type: "tool_use", id: "t1", name: "leer_pasaje", input: {} }], r: [] }], S: number[] = [];
  for (let i = 0; i < 5; i++) S.push((await pide({ q: "a", ap: AP, pasos }, W)).status); assert.deepEqual(S, [200, 200, 200, 429, 429]);
});
test("quien solo manda a buscar, sin terminar nunca, también se frena", async () => {
  claves(K); da = ok([{ type: "tool_use", id: "t1", name: "leer_pasaje", input: {} }], "tool_use"); const S: number[] = [];
  for (let i = 0; i < 26; i++) S.push((await pide({ q: "a", ap: AP }, wifi())).status); assert.equal(S.filter((x) => x === 200).length, 24); assert.ok(fila().c >= 20);
});
test("muchas a la vez no pasan el tope", async () => {
  claves(K); da = ok([{ type: "text", text: "x" }]); const W = wifi(), R = await Promise.all(Array.from({ length: 12 }, () => pide({ q: "a", ap: AP }, W)));
  assert.equal(R.filter((r) => r.status === 200).length, 3); assert.equal(fila().n, 3);
});
test("la última pregunta puede ir a buscar y terminar, y cuenta una sola vez", async () => {
  claves(K); const W = wifi(), a = [{ type: "tool_use", id: "t1", name: "leer_pasaje", input: {} }], va2 = async () => { da = ok(a, "tool_use"); assert.equal((await pide({ q: "a", ap: AP }, W)).status, 200); da = ok(a, "tool_use"); await pide({ q: "a", ap: AP, pasos: [{ a, r: [] }] }, W); da = ok([{ type: "text", text: "Listo" }]); return (await pide({ q: "a", ap: AP, pasos: [{ a, r: [] }, { a, r: [] }] }, W)).json(); };
  for (let i = 2; i >= 0; i--) { const j = await va2(); assert.equal(j.texto, "Listo"); assert.equal(j.quedan, i); } assert.equal(fila().n, 3); assert.equal(fila().total, 3);
});
test("una respuesta que falla no se descuenta, en el primer paso ni después", async () => {
  claves(K); const W = wifi(), a = [{ type: "tool_use", id: "t1", name: "leer_pasaje", input: {} }]; da = ok([{ type: "text", text: "x" }]); assert.equal((await (await pide({ q: "a", ap: AP }, W)).json()).quedan, 2);
  st = 500; da = {}; assert.equal((await pide({ q: "a", ap: AP }, W)).status, 502);
  st = 200; da = ok(a, "tool_use"); await pide({ q: "a", ap: AP }, W); st = 529; da = {}; assert.equal((await (await pide({ q: "a", ap: AP, pasos: [{ a, r: [] }] }, W)).json()).motivo, "ocupado");
  st = 200; da = ok([]); assert.equal((await (await pide({ q: "a", ap: AP }, W)).json()).motivo, "vacio");
  da = ok([{ type: "text", text: "x" }]); assert.equal((await (await pide({ q: "a", ap: AP }, W)).json()).quedan, 1);
});
test("si Wix o el conteo fallan, Esdras responde igual", () => conCuenta(async () => {
  claves(K); da = ok([{ type: "text", text: "x" }]); for (let i = 0; i < 5; i++) assert.equal((await pide({ q: "a", ap: AP }, { "x-habitat-auth": "caido", ...wifi() })).status, 200); assert.ok(!DB.EsdrasUso);
  DB.EsdrasUso = null; assert.equal((await pide({ q: "a", ap: AP }, wifi())).status, 200);
}));
test("la conexión: una dirección larga vale por su primera mitad", () => {
  const c = (ip: string, k = "cf-connecting-ip") => conexion(new Request("https://x.com", { headers: { [k]: ip } }));
  assert.equal(c("2001:db8:1:2:aaaa::1"), c("2001:0db8:0001:0002:bbbb:cccc:dddd:eeee")); assert.notEqual(c("2001:db8:1:2::1"), c("2001:db8:1:3::1")); assert.equal(c("2001:db8::1"), "2001:db8:0:0"); assert.equal(c("::ffff:1.2.3.4"), "1.2.3.4"); assert.equal(c("1.2.3.4, 9.9.9.9", "x-forwarded-for"), "1.2.3.4"); assert.equal(c(""), "");
});
test("lo de las conexiones se borra a los 8 días", async () => {
  claves(K); const h = (d: number) => new Date(Date.now() - d * 864e5).toISOString(); DB.EsdrasUso = [{ _id: "a", title: "red", ultima: h(9) }, { _id: "b", title: "red", ultima: h(2) }, { _id: "c", title: "cuenta", ultima: h(40) }, { _id: "d", title: "cuenta", ultima: h(91) }];
  await viejas(); assert.deepEqual(DB.EsdrasUso.map((x: any) => x._id), ["b", "c"]);
});
test.after(() => { globalThis.fetch = real; });
