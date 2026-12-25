// El vigía con un reloj inventado y servicios de mentira:  node --test pruebas/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { Vigia, TAREAS, turno, lee } from "../worker.js";
const T = (id) => TAREAS.find((x) => x.id === id), ar = (s) => Date.parse(s + "-03:00"), MIN = 6e4;
const HASH = "a".repeat(40);
function arma(desde) {
  const db = new DatabaseSync(":memory:"), W = { t: ar(desde), pide: [], mails: [], celu: [], mal: {}, da: {} };
  const env = { WEB: "https://w", AHORA: () => W.t, MUNDO: { fetch: async () => (W.mal.salas ? new Response("no", { status: 500 }) : new Response("ok")) }, COMUNIDAD: { fetch: async () => new Response("ok") }, CANDLESTICK: { fetch: async () => new Response('{"servicio":"x"}') }, AVISOS: { alerta: async (t) => { W.celu.push(t); } } };
  const st = { storage: { sql: { exec: (s, ...a) => db.prepare(s).all(...a) } } };
  globalThis.fetch = async (u, o) => {
    u = String(u); const p = u.replace("https://w", "");
    if (o?.method === "POST") { if (W.mal.mail) return new Response("{}", { status: 502 }); W.mails.push(JSON.parse(Buffer.from(o.body.split(".")[0], "base64url").toString())); W.ultimo = o.body; return Response.json({ ok: true }); }
    if (/^\/api\/(mp|avisos|lista|edicion|oracion)/.test(p)) { W.pide.push(p); if (W.mal[p]) return new Response("{}", { status: 500 }); return Response.json(W.da[p] || { ok: true, enviados: [] }); }
    if (p.startsWith("/api/pagar")) return new Response(null, { status: 302, headers: { location: "https://www.mercadopago.com.ar/x" } });
    if (p === "/api/kh-version") return Response.json({ hash: HASH });
    return W.mal.web ? new Response("x", { status: 503 }) : new Response("Habitat Candlestick");
  };
  const V = new Vigia(st, env); W.corre = async (min) => { for (let i = 0; i < min / 5; i++) { await V.vuelta(); W.t += 5 * MIN; } }; return [V, W];
}
const cuantas = (W, p) => W.pide.filter((x) => x === p).length;

test("los turnos salen a la hora de Argentina", () => {
  assert.equal(turno(T("avisos"), ar("2027-03-10T09:12:00")), ar("2027-03-10T09:12:00"));
  assert.equal(turno(T("avisos"), ar("2027-03-10T09:11:59")), ar("2027-03-09T09:12:00"));
  assert.equal(turno(T("oracion"), ar("2027-03-10T23:30:00")), ar("2027-03-10T21:07:00"));
  assert.equal(turno(T("semana"), ar("2027-03-15T01:00:00")), ar("2027-03-14T21:02:00"));
  assert.equal(turno(T("edicion"), ar("2027-03-11T12:00:00")), ar("2027-03-05T11:53:00"));
});
test("al arrancar no manda lo que ya pasó, y después cada tarea sale una vez por día", async () => {
  const [, W] = arma("2027-03-10T10:00:00"); await W.corre(60); assert.equal(cuantas(W, "/api/avisos"), 0);
  await W.corre(48 * 60); assert.equal(cuantas(W, "/api/avisos"), 2); assert.equal(cuantas(W, "/api/oracion-aviso?cuando=noche"), 2); assert.ok(cuantas(W, "/api/mp?revisar=1") >= 96); assert.equal(W.mails.length, 0);
});
test("el resumen semanal sale el domingo a la noche", async () => {
  const [, W] = arma("2027-03-13T10:00:00"); await W.corre(24 * 60 + 10 * 60 + 30); assert.equal(cuantas(W, "/api/avisos?semana=1"), 0); await W.corre(60); assert.equal(cuantas(W, "/api/avisos?semana=1"), 1); await W.corre(5 * 24 * 60); assert.equal(cuantas(W, "/api/avisos?semana=1"), 1);
});
test("si una tarea falla, reintenta; si se arregla, no molesta a nadie", async () => {
  const [, W] = arma("2027-03-10T09:00:00"); W.mal["/api/avisos"] = 1; await W.corre(25); assert.equal(cuantas(W, "/api/avisos"), 2); W.mal = {}; await W.corre(60); assert.equal(cuantas(W, "/api/avisos"), 3); assert.equal(W.mails.length, 0);
});
test("si sigue fallando avisa una vez, y avisa cuando vuelve", async () => {
  const [V, W] = arma("2027-03-10T09:00:00"); W.mal["/api/avisos"] = 1; await W.corre(3 * 60); assert.equal(cuantas(W, "/api/avisos"), 4); assert.equal(W.mails.length, 1); assert.match(W.mails[0].l[0], /Avisos del día.*4 veces/); assert.equal(V.estado().bien, false);
  await W.corre(24 * 60); assert.equal(W.mails.length, 1); W.mal = {}; await W.corre(24 * 60); assert.equal(W.mails.length, 2); assert.match(W.mails[1].l[0], /volvió a funcionar/); assert.equal(V.estado().bien, true);
});
test("un 200 con mails que no salieron se avisa y no se repite", async () => {
  const [, W] = arma("2027-03-10T09:00:00"); W.da["/api/avisos"] = { ok: true, enviados: [], fallas: ["cobranza"] }; await W.corre(120); assert.equal(cuantas(W, "/api/avisos"), 1); assert.match(W.mails[0].l[0], /falló una parte: cobranza/);
});
test("un tropiezo suelto no avisa; una caída avisa una vez y guarda el corte", async () => {
  const [V, W] = arma("2027-03-10T14:00:00"); W.mal.salas = 1; await W.corre(5); W.mal = {}; await W.corre(30); assert.equal(W.mails.length, 0);
  W.mal.web = 1; await W.corre(40); W.mal = {}; await W.corre(30); const tx = W.mails.flatMap((m) => m.l).filter((x) => /^Web de Habitat/.test(x)); assert.equal(tx.length, 2); assert.match(tx[0], /código 503/); assert.match(tx[1], /volvió a andar/); assert.ok(V.estado().cortes.some((c) => c.id === "web"));
});
test("si el mail no sale, el aviso va al celular", async () => {
  const [V, W] = arma("2027-03-10T14:00:00"); W.mal.web = 1; W.mal.mail = 1; await W.corre(60); assert.equal(W.mails.length, 0); assert.ok(W.celu.length >= 1); assert.match(W.celu.join(" "), /Web de Habitat/); assert.equal(V.estado().avisosSinSalir, 0);
});
test("una tarea que se pasó de su plazo se avisa en lugar de salir a cualquier hora", async () => {
  const [, W] = arma("2027-03-10T21:00:00"); await W.corre(5); W.t = ar("2027-03-11T02:45:00"); await W.corre(10); assert.equal(cuantas(W, "/api/oracion-aviso?cuando=noche"), 0); assert.match(W.mails[0].l.join(), /intercesión.*21:07/);
});
test("no se corre dos veces a la vez", async () => { const [V, W] = arma("2027-03-10T09:00:00"); await V.vuelta(); W.t += 20 * MIN; await Promise.all([V.vuelta(), V.vuelta(), V.vuelta()]); assert.equal(cuantas(W, "/api/avisos"), 1); });
test("la firma vale solo con la llave del vigía y por cinco minutos", async () => {
  const { build } = await import("../../../habitat-astro/node_modules/esbuild/lib/main.js").catch(() => ({})); if (!build) return;
  const r = await build({ entryPoints: [new URL("../../../habitat-astro/src/lib/vigia.ts", import.meta.url).pathname], write: false, format: "esm" }), H = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
  const [V, W] = arma("2027-03-10T14:00:00"); W.mal.web = 1; await W.corre(30); const k = await V.llave(), d = await H.abrir(W.ultimo, k); assert.match(d.l[0], /Web de Habitat/);
  const [V2] = arma("2027-03-10T14:00:00"); assert.equal(await H.abrir(W.ultimo, await V2.llave()), null); assert.equal(await H.abrir("x" + W.ultimo, k), null); assert.equal(await H.abrir(W.ultimo, k, Date.now() + 6 * MIN), null);
  assert.equal("d" in k, false);
  assert.deepEqual(H.fallasDe({ a: [], b: "boom", c: { out: [{ status: 200 }] }, e: [{ status: 502 }], f: { ok: true } }), ["b", "e"]);
});
test("lo que contesta una tarea se lee sin guardar datos", () => { assert.equal(lee(500, {}).ok, 0); assert.equal(lee(200, null).ok, 0); assert.equal(lee(200, { ok: true }).ok, 1); const r = lee(200, { enviados: [{ email: "a@b.c", status: 200 }, { email: "x@y.z", sinEmail: true }] }); assert.equal(r.ok, 0); assert.equal(JSON.stringify(r).includes("@"), false); });
