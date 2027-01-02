// «Iglesias»: que cada iglesia vea solo lo suyo, y que cada persona vea y haga solo lo que le toca. Datos inventados, sin red.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { vacia, DB as D0 } from "./wix.js";
import { GET, POST } from "../src/pages/api/iglesia";
import { GET as FOTO } from "../src/pages/api/iglesia-foto";
import { GET as PAG } from "../src/pages/i/[...ruta]";
import { HACE, olvida, COLS } from "../src/lib/iglesias";

const DB = D0 as Record<string, any>, O = "https://www.habitat-cfm.org";
let ip = 0;
const SOC: Record<string, any> = Object.fromEntries(["pastorA", "pastorB", "ana", "beto", "carla", "dani", "guia", "nuevo", "dire", "falso"].map((id) => [id, { id, loginEmail: id + "@x.test", loginEmailVerified: id !== "falso" }]));
SOC.falso.loginEmail = "dire@x.test";
beforeEach(() => {
  vacia({ TutTutores: [{ _id: "d", email: "dire@x.test", rol: "director" }, { _id: "t", email: "ana@x.test", rol: "tutor" }], TutConfig: [] }); olvida();
  globalThis.fetch = (async (_u: unknown, o: any) => { const m = SOC[o?.headers?.authorization]; return m ? Response.json({ member: m }) : new Response("", { status: 401 }); }) as typeof fetch;
});
const hz = async (t: string, a9: string, b: any = {}, mas: Record<string, string> = {}) => { const r = (await (POST as any)({ request: new Request(O + "/api/iglesia", { method: "POST", headers: { origin: O, "cf-connecting-ip": "10.0." + (ip >> 8) + "." + (ip++ & 255), ...(t ? { "x-habitat-auth": t } : {}), ...mas }, body: JSON.stringify({ a9, ...b }) }) })) as Response; return { s: r.status, j: (await r.json()) as any }; };
const ve = async (t: string, v: string, i = "") => { const r = (await (GET as any)({ request: new Request(`${O}/api/iglesia?v=${v}&i=${i}`, { headers: t ? { "x-habitat-auth": t } : {} }) })) as Response, x = await r.text(); return { s: r.status, j: JSON.parse(x) as any, x }; };
const pag = async (ruta: string) => { const r = (await (PAG as any)({ params: { ruta } })) as Response; return { s: r.status, h: await r.text(), c: r.headers }; };
const Q = { n: "Julio Prado", rol: "Pastor", tel: "11 5555 0001" }, nace = (n: string) => ({ n, l: "Hay lugar para vos", foto: 100, dias: [0], hora: "10:30", dir: "Los Tilos 240", quien: Q, permiso: true });
const abre = async (t: string, n: string) => { const i = (await hz(t, "crear", nace(n))).j.i; assert.equal((await hz("dire", "equipo", { i, que: "abrir" })).s, 200); return i as string; };
const entra = async (i: string, t: string, n: string, mas: any = {}) => { assert.equal((await hz(t, "entrar", { i, n, edad: "may", ...mas })).s, 200); const f = DB.IglesiaGente.find((g: any) => g.iglesia === i && g.socio === t); return f._id as string; };
const adentro = async (i: string, pas: string, t: string, n: string, mas: any = {}) => { const id = await entra(i, t, n, mas); assert.equal((await hz(pas, "persona", { i, id, e: "gente" })).s, 200); return id; };

test("una iglesia nueva no se ve hasta que Habitat la abre, y el enlace queda fijo", async () => {
  const r = await hz("pastorA", "crear", nace("Iglesia Puerta Abierta")); assert.deepEqual(r.j, { i: "puerta-abierta", estado: "revision" });
  for (const t of ["", "ana", "pastorB"]) { const x = await ve(t, "pagina", "puerta-abierta"); assert.equal(x.s, 403); assert.ok(!x.x.includes("Puerta Abierta")); }
  const p = await pag("puerta-abierta"); assert.equal(p.s, 200); assert.ok(!p.h.includes("Puerta Abierta")); // ni el nombre
  assert.equal((await ve("pastorA", "pagina", "puerta-abierta")).j.ig.n, "Iglesia Puerta Abierta");
  for (const t of ["", "ana", "pastorA", "falso"]) assert.ok((await hz(t, "equipo", { i: "puerta-abierta", que: "abrir" })).s >= 401); // «falso» tiene el mail de la dirección sin verificar
  assert.equal((await ve("dire", "pagina", "puerta-abierta")).j.yo.mira, true);
  await hz("dire", "equipo", { i: "puerta-abierta", que: "abrir" }); assert.equal((await ve("", "pagina", "puerta-abierta")).s, 200);
  // cambiar el nombre no cambia el enlace, y espera que Habitat lo mire
  const g = { ...nace("Catedral de Otros"), i: "puerta-abierta" }; assert.equal((await hz("pastorA", "guardar", g)).j.pidio, "Catedral de Otros"); assert.equal((await ve("", "pagina", "puerta-abierta")).j.ig.n, "Iglesia Puerta Abierta");
  await hz("dire", "equipo", { i: "puerta-abierta", que: "abrir" }); assert.equal((await ve("", "pagina", "puerta-abierta")).j.ig.n, "Catedral de Otros");
  // dos con el mismo nombre no se pisan, y una misma cuenta lleva una sola
  assert.equal((await hz("pastorB", "crear", nace("Puerta Abierta"))).j.i, "puerta-abierta-2"); assert.equal((await hz("pastorB", "crear", nace("Otra"))).j.i, "puerta-abierta-2");
  for (const [b, e] of [[{ ...nace("X"), permiso: false }, "permiso"], [{ ...nace("X"), quien: { ...Q, tel: "123" } }, "tel"], [{ ...nace(" ") }, "datos"]] as const) { const x = await hz("carla", "crear", b); assert.equal(x.s, 400); assert.equal(x.j.error, e); }
  assert.equal((await hz("", "crear", nace("X"))).s, 401);
});
test("cerrada: se borra todo y nadie más puede usar ese enlace", async () => {
  const i = await abre("pastorA", "Los Olivos"); await adentro(i, "pastorA", "ana", "Ana"); await hz("", "pedir", { i, t: "Por mi casa" }); await hz("", "primera", { i, n: "Brenda", edad: "may", tel: "1155550002" }); await hz("ana", "leer", { i, d: 1 }); await hz("ana", "escribir", { i, t: "Hola" });
  assert.equal((await hz("ana", "cerrar", { i, si: true })).s, 403); assert.equal((await hz("pastorA", "cerrar", { i, si: true })).s, 200);
  for (const c of COLS) if (c !== "Iglesias") assert.equal((DB[c] || []).length, 0, c); assert.ok(!JSON.stringify(DB.Iglesias).includes("Julio"));
  assert.equal((await ve("", "pagina", i)).s, 404); assert.equal((await pag(i)).s, 404); assert.equal((await hz("pastorB", "crear", nace("Los Olivos"))).j.i, "los-olivos-2");
});
test("cada acción, con cada persona: solo pasa quien figura en la tabla", async () => {
  const i = await abre("pastorA", "Puerta Abierta"), j = await abre("pastorB", "Camino al Monte"); await adentro(i, "pastorA", "ana", "Ana"); await entra(i, "beto", "Beto"); const c = await adentro(i, "pastorA", "carla", "Carla"); await hz("pastorA", "persona", { i, id: c, e: "afuera" }); await adentro(j, "pastorB", "dani", "Dani");
  const R: Record<string, string> = { visita: "", cuenta: "nuevo", espera: "beto", afuera: "carla", gente: "ana" };
  for (const [a, X] of Object.entries(HACE)) {
    for (const [rol, t] of Object.entries(R)) { const s = (await hz(t, a, { i })).s, puede = X.de.includes(rol as any); if (!puede) assert.ok(s === 401 || s === 403, `${a} con ${rol}: ${s}`); else assert.ok(s !== 401 && s !== 403, `${a} con ${rol}: ${s}`); if (a === "salir" && rol === "gente") await adentro(i, "pastorA", "ana", "Ana"); if (a === "salir" && rol === "espera") await entra(i, "beto", "Beto"); }
    // el pastor y la gente de OTRA iglesia son, acá, cualquiera con cuenta
    if (!X.de.includes("cuenta")) for (const t of ["pastorB", "dani"]) assert.equal((await hz(t, a, { i, si: true })).s, 403, `${a} desde otra iglesia`);
  }
  for (const v of ["espacio", "charla"]) for (const t of ["", "nuevo", "beto", "carla", "pastorB", "dani", "dire"]) assert.ok((await ve(t, v, i)).s >= 401, v + " " + t); assert.equal((await ve("ana", "espacio", i)).s, 403);
  for (const t of ["", "ana", "pastorA", "falso"]) assert.ok((await ve(t, "equipo")).s >= 401); assert.equal((await hz("ana", "__proto__", { i })).s, 400); assert.equal((await hz("ana", "constructor", { i })).s, 400);
});
test("con el número de otra iglesia tampoco se llega a lo ajeno", async () => {
  const i = await abre("pastorA", "Puerta Abierta"), j = await abre("pastorB", "Camino al Monte"); await hz("", "pedir", { i, t: "secreto-uno" }); await hz("", "primera", { i, n: "Brenda", edad: "may", tel: "1155550002" }); await hz("pastorA", "celula", { i, b: "Centro", t: "casa", l: "Mitre 1", d: 2, h: "20:00", g: "Marta" }); const a = await adentro(i, "pastorA", "ana", "Ana"); const m = (await hz("ana", "escribir", { i, t: "mensaje-uno" })).j.id;
  const ped = DB.IglesiaPedidos[0]._id, lle = DB.IglesiaLlegan[0]._id, cel = DB.IglesiaCelulas[0]._id, foto = JSON.stringify(COLS.filter((c) => c !== "Iglesias" && c !== "IglesiaReportes").map((c) => DB[c]));
  for (const [x, b] of [["pedido", { id: ped, e: "si" }], ["pedido", { id: ped, e: "borrar" }], ["llego", { id: lle, e: "borrar" }], ["celula", { id: cel, b: "X", t: "casa", g: "Y" }], ["sacaCelula", { id: cel }], ["invitaGuia", { id: cel }], ["sacaGuia", { id: cel }], ["persona", { id: a, e: "afuera" }], ["persona", { men: m, e: "afuera" }], ["borrarMensaje", { id: m }], ["mensajeBien", { id: m }], ["reportar", { id: m }], ["orar", { id: ped, si: 1 }]] as const) assert.equal((await hz("pastorB", x, { i: j, ...b })).s, 404, x);
  assert.equal(JSON.stringify(COLS.filter((c) => c !== "Iglesias" && c !== "IglesiaReportes").map((c) => DB[c])), foto); const e = (await ve("pastorB", "espacio", j)).x; for (const t of ["secreto-uno", "Brenda", "Mitre", "mensaje-uno", "Ana"]) assert.ok(!e.includes(t), t);
});
test("oración: sin nombre queda sin nombre, y lo que es solo para el pastor no sale", async () => {
  const i = await abre("pastorA", "Puerta Abierta"); await adentro(i, "pastorA", "ana", "Ana"); await entra(i, "beto", "Beto");
  await hz("ana", "pedir", { i, t: "pedido-anonimo", n: "Ana", con: false }); await hz("", "pedir", { i, t: "pedido-pastor", solo: true }); await hz("", "pedir", { i, t: "pedido-carla", n: "Carla", con: true });
  const [an, so, ca] = DB.IglesiaPedidos; assert.equal(an.n, ""); assert.ok(!JSON.stringify(DB.IglesiaPedidos).match(/"(ana|socio)"/)); assert.ok(!Object.keys(an).includes("socio"));
  for (const t of ["", "ana", "beto"]) assert.ok(!(await ve(t, "pagina", i)).x.includes("pedido-"), "sin leer no sale"); // el pastor los lee primero
  await hz("pastorA", "pedido", { i, id: an._id, e: "si" }); assert.equal((await hz("pastorA", "pedido", { i, id: so._id, e: "si" })).s, 403); await hz("pastorA", "pedido", { i, id: so._id, e: "mio" }); await hz("pastorA", "pedido", { i, id: ca._id, e: "si" });
  const A = await ve("ana", "pagina", i); assert.ok(A.x.includes("pedido-anonimo") && A.x.includes("Carla") && !A.x.includes("pedido-pastor"));
  for (const t of ["", "nuevo", "beto"]) { const x = await ve(t, "pagina", i); assert.ok(!x.x.includes("pedido-")); assert.equal(x.j.ig.ped, 2); } assert.ok(!(await pag(i)).h.includes("pedido-"));
  // «Estoy orando» suma una vez por persona y se puede sacar
  await hz("ana", "orar", { i, id: an._id, si: 1 }); await hz("ana", "orar", { i, id: an._id, si: 1 }); await hz("pastorA", "orar", { i, id: an._id, si: 1 }); let x = (await ve("ana", "pagina", i)).j.ped.find((p: any) => p.id === an._id); assert.deepEqual([x.c, x.yo], [1, true]);
  await hz("ana", "orar", { i, id: an._id, si: 0 }); x = (await ve("ana", "pagina", i)).j.ped.find((p: any) => p.id === an._id); assert.deepEqual([x.c, x.yo], [1, false]); assert.equal((await hz("ana", "orar", { i, id: so._id, si: 1 })).s, 404);
});
test("los que llegan: el WhatsApp lo ven el pastor y quien guía esa célula, y se borra a los 90 días", async () => {
  const i = await abre("pastorA", "Puerta Abierta"); await hz("pastorA", "celula", { i, b: "Centro", t: "casa", l: "direccion-privada 1120", d: 2, h: "20:30", g: "Marta" }); await hz("pastorA", "celula", { i, b: "Plaza", t: "plaza", l: "Junto al mástil", d: 6, h: "10:00", g: "Susana" }); await hz("pastorA", "celula", { i, b: "Online", t: "linea", l: "https://zoom.test/clave", d: 5, h: "21:00", g: "Noemí" }); const [c1, c2] = DB.IglesiaCelulas.map((c: any) => c._id);
  // la dirección de una casa y el enlace de una reunión no salen nunca en la página
  for (const t of ["", "nuevo"]) { const x = await ve(t, "pagina", i); assert.ok(!x.x.includes("direccion-privada") && !x.x.includes("zoom.test") && x.x.includes("Junto al mástil")); } const h = (await pag(i)).h; assert.ok(!h.includes("direccion-privada") && !h.includes("zoom.test"));
  const k = (await hz("pastorA", "invitaGuia", { i, id: c1 })).j.clave; assert.ok(!(await ve("", "pagina", i)).x.includes(k)); assert.equal((await hz("guia", "entrar", { i, n: "Marta", edad: "men", guia: k })).s, 400); assert.equal((await hz("guia", "entrar", { i, n: "Marta", edad: "may", guia: "x" })).s, 410); assert.equal((await hz("guia", "entrar", { i, n: "Marta", edad: "may", guia: k })).j.estado, "gente"); assert.equal((await hz("nuevo", "entrar", { i, n: "Otro", edad: "may", guia: k })).s, 410); // sirve una sola vez
  await hz("", "sumo", { i, c: c1, n: "Iván", edad: "men", tel: "11 5555 0003" }); await hz("", "sumo", { i, c: c2, n: "Rosa", edad: "may", tel: "+598 99 123 456" }); await hz("", "primera", { i, n: "Brenda Paz", edad: "men", tel: "1155550004" });
  const G = (await ve("guia", "pagina", i)).j; assert.deepEqual(G.llegan.map((x: any) => x.n), ["Iván"]); assert.equal(G.guia[0].l, "direccion-privada 1120"); await adentro(i, "pastorA", "ana", "Ana"); const A = await ve("ana", "pagina", i); assert.equal(A.j.llegan, null); for (const t of ["5550003", "99123456", "Iván", "Rosa"]) assert.ok(!A.x.includes(t));
  const P = (await ve("pastorA", "espacio", i)).j.llegan; assert.equal(P.length, 3); assert.equal(P.find((x: any) => x.n === "Brenda").men, true); assert.equal(P.find((x: any) => x.n === "Rosa").tel, "+59899123456"); // de un menor, solo el primer nombre
  const ro = DB.IglesiaLlegan.find((x: any) => x.title === "Rosa")._id, iv = DB.IglesiaLlegan.find((x: any) => x.title === "Iván")._id; assert.equal((await hz("guia", "llego", { i, id: ro })).s, 403); assert.equal((await hz("guia", "llego", { i, id: iv })).s, 200); assert.equal((await hz("ana", "llego", { i, id: iv })).s, 403);
  assert.equal((await hz("", "primera", { i, n: "Ana", edad: "may", tel: "12" })).j.error, "tel"); assert.equal((await hz("", "primera", { i, n: "Ana", tel: "1155550009" })).s, 400); assert.equal((await hz("", "sumo", { i, c: "nada", n: "Ana", edad: "may", tel: "1155550009" })).s, 404);
  DB.IglesiaLlegan[0].fecha = new Date(Date.now() - 91 * 864e5).toISOString(); assert.equal((await ve("pastorA", "espacio", i)).j.llegan.length, 2); assert.equal(DB.IglesiaLlegan.length, 2);
  await hz("pastorA", "sacaGuia", { i, id: c1 }); assert.equal((await ve("guia", "pagina", i)).j.llegan, null);
});
test("el plan: el primer día lo lee cualquiera; las luces y la charla, la gente que el pastor dejó entrar", async () => {
  const i = await abre("pastorA", "Puerta Abierta"), hace = (n: number) => new Date(Date.now() - 3 * 36e5 - n * 864e5).toISOString().slice(0, 10); const F = DB.Iglesias.find((f: any) => f._id === i); F.plan = JSON.stringify({ id: "base", desde: hace(2) });
  await adentro(i, "pastorA", "ana", "Ana"); await adentro(i, "pastorA", "dani", "Daniel Paz", { edad: "men" }); await adentro(i, "pastorA", "carla", "Carla", { ver: false }); await entra(i, "beto", "Beto");
  for (const t of ["", "nuevo"]) { const x = (await ve(t, "plan", i)).j; assert.equal(x.dias.length, 1); assert.equal(x.charla, undefined); assert.equal(x.luces, undefined); assert.equal(x.plan.hoy, 3); }
  for (const t of ["ana", "dani", "carla", "beto"]) assert.equal((await hz(t, "leer", { i, d: 3 })).s, 200); assert.equal((await hz("ana", "leer", { i, d: 4 })).s, 400); assert.equal((await hz("nuevo", "leer", { i, d: 1 })).s, 403);
  await hz("ana", "escribir", { i, t: "hola-iglesia <b>" }); const A = (await ve("ana", "plan", i)).j; assert.equal(A.dias.length, 3); assert.deepEqual(A.luces.dias[3], { n: 3, L: ["Daniel"] }); assert.deepEqual(A.luces.mias, [3]); // Carla eligió no mostrarse y Beto todavía espera; de Daniel, 15 años, sale solo el primer nombre
  const Pa = await ve("pastorA", "plan", i), Es = await ve("pastorA", "espacio", i); assert.ok(!JSON.stringify(Pa.j.luces).includes("Carla")); assert.ok(!Es.x.includes("leido")); assert.equal(A.charla.L[0].t, "hola-iglesia  b"); assert.ok(!JSON.stringify(A).includes('"socio"'));
  const B = (await ve("beto", "plan", i)).j; assert.equal(B.charla, undefined); assert.deepEqual(B.luces.dias[3].L, []); assert.equal((await hz("beto", "escribir", { i, t: "hola" })).s, 403);
  // charla en pausa, sacar a alguien, y el que salió no vuelve a entrar
  await hz("pastorA", "cuidado", { i, charla: "pausa" }); assert.equal((await hz("ana", "escribir", { i, t: "x" })).s, 409); await hz("pastorA", "cuidado", { i, charla: "" }); await hz("dani", "escribir", { i, t: "mensaje-dani" }); const m = DB.IglesiaCharla.find((x: any) => x.title === "mensaje-dani")._id;
  assert.equal((await hz("ana", "borrarMensaje", { i, id: m })).s, 403); await hz("pastorA", "persona", { i, men: m, e: "afuera" }); assert.equal(DB.IglesiaCharla.length, 1); assert.equal((await hz("dani", "entrar", { i, n: "Daniel", edad: "men" })).s, 403); assert.equal((await ve("dani", "plan", i)).j.charla, undefined);
  // un plan nuevo empieza con las luces apagadas; uno de otra cuenta no se puede poner
  DB.DevocionalesIglesia = [{ _id: "ajeno1234", dueno: "pastorB", titulo: "Ajeno", dias: "[]" }, { _id: "propio123", dueno: "pastorA", titulo: "Permanecer", dias: JSON.stringify([{ d: "Lunes", t: "Uno", r: "Juan 15:4", v: "Permanezcan en mí.", x: "", q: "", s: "" }]) }]; assert.equal((await hz("pastorA", "plan", { i, id: "ajeno1234", desde: hace(0) })).s, 400); assert.equal((await hz("pastorA", "plan", { i, id: "propio123", desde: hace(3) })).s, 400); assert.equal((await hz("pastorA", "plan", { i, id: "propio123", desde: hace(0) })).s, 200); const N = (await ve("ana", "plan", i)).j; assert.equal(N.plan.titulo, "Permanecer"); assert.deepEqual(N.luces.dias, {}); assert.equal(N.charla.L.length, 0);
});
test("lo que marcan tres personas sale de la charla hasta que el pastor lo mira", async () => {
  const i = await abre("pastorA", "Puerta Abierta"); await hz("pastorA", "cuidado", { i, puerta: "abierta" }); for (const t of ["ana", "beto", "carla", "dani"]) assert.equal((await hz(t, "entrar", { i, n: t, edad: "may" })).j.estado, "gente"); const id = (await hz("dani", "escribir", { i, t: "mensaje-feo" })).j.id;
  await hz("ana", "reportar", { i, id }); await hz("ana", "reportar", { i, id }); await hz("beto", "reportar", { i, id }); assert.equal((await ve("ana", "charla", i)).j.L.length, 1); await hz("carla", "reportar", { i, id }); assert.equal((await ve("ana", "charla", i)).j.L.length, 0); const R = (await ve("pastorA", "espacio", i)).j.rep; assert.deepEqual([R[0].c, R[0].oculta], [3, true]); await hz("pastorA", "mensajeBien", { i, id }); assert.equal((await ve("ana", "charla", i)).j.L.length, 1); assert.equal((await ve("pastorA", "espacio", i)).j.rep.length, 0);
  await hz("carla", "entrar", { i, n: "Carla Sol", edad: "men" }); assert.equal((await hz("carla", "entrar", { i, n: "Carla Sol", edad: "may" })).s, 200); const ca = DB.IglesiaGente.find((g: any) => g.socio === "carla"); assert.deepEqual([ca.title, ca.menor], ["Carla", true]); // un menor sigue siendo menor
  for (const c of COLS) for (const x of DB[c] || []) assert.ok(x._id.length <= 50, c + " " + x._id);
  await hz("ana", "salir", { i }); assert.equal((await ve("ana", "pagina", i)).j.yo.rol, "cuenta"); let n = 0; for (let k = 0; k < 12; k++) if ((await hz("beto", "escribir", { i, t: "m" + k })).s === 429) n++; assert.equal(n, 4); // ocho por minuto
});
test("la página: sin Habitat a la vista, sin código ajeno y con lo que llega desde otra web frenado", async () => {
  const i = (await hz("pastorA", "crear", { ...nace('Casa <script>alert(1)</script> "de" Oración'), logoN: "data:image/png;base64,iVBORw0KGgo=", miaN: "data:image/jpeg;base64,/9j/4AAQ", foto: -1, em: -1, tel: "11 5555 0100" })).j.i; await hz("dire", "equipo", { i, que: "abrir" }); await hz("pastorA", "predica", { i, t: "</script><img src=x onerror=alert(1)>", p: "Lucas 14", preg: ["¿Una?"] });
  const p = await pag(i), cuerpo = p.h.replace(/https:\/\/www\.habitat-cfm\.org/g, ""); assert.equal(p.s, 200); assert.ok(!/habitat|everoom|preacheroom/i.test(cuerpo)); assert.match(p.c.get("x-robots-tag")!, /noindex/); assert.equal(p.h.match(/<\/script>/g)!.length, 4); assert.ok(!p.h.includes("<img src=x") && !p.h.includes("<script>alert")); assert.ok(!p.h.includes("Julio") && !p.h.includes("pastorA") && !p.h.includes("55550001")); // quién la armó es privado
  const f = (await (FOTO as any)({ request: new Request(`${O}/api/iglesia-foto?i=${i}&q=logo`) })) as Response; assert.equal(f.headers.get("content-type"), "image/png"); assert.equal(((await (FOTO as any)({ request: new Request(`${O}/api/iglesia-foto?i=${i}&q=datos`) })) as Response).status, 404); assert.equal((await hz("pastorA", "guardar", { i, ...nace("Casa"), logoN: "data:image/svg+xml;base64,PHN2Zz4=" })).j.error, "imagen");
  assert.equal((await hz("", "pedir", { i, t: "x" }, { origin: "https://otra.test" })).s, 403); assert.equal((await hz("", "pedir", { i, t: "x", web: "spam" })).s, 400); assert.equal((await pag(i + "/plan")).s, 200); for (const r of ["", "../x", i + "/otra", i + "/plan/x"]) assert.equal((await pag(r)).s, 404);
  await hz("", "reportarPagina", { i, t: "No es de esa iglesia" }); const L = (await ve("dire", "equipo")).j.L; assert.deepEqual(L[0].rep, ["No es de esa iglesia"]); await hz("dire", "equipo", { i, que: "frenar" }); assert.equal((await ve("", "pagina", i)).j.error, "frenada"); assert.equal((await ve("pastorA", "espacio", i)).s, 200);
});
