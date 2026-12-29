import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { vacia, DB as D0 } from "./wix.js";
import { POST as tally } from "../src/pages/api/tally";
import { POST as panel } from "../src/pages/api/tutor";
import { GET as misTp } from "../src/pages/api/tp";
import { GET as reza, POST as rezaP } from "../src/pages/api/oracion";
const DB = D0 as Record<string, any>;
globalThis.fetch = (async (u: unknown, o: any) => (String(u).includes("members/my") ? Response.json({ member: { id: "m", loginEmail: o.headers.authorization, loginEmailVerified: true, profile: {} } }) : Response.json({}))) as typeof fetch;
beforeEach(() => vacia({ TutConfig: [{ _id: "tallyForms", valor: "abc123" }], TutAlumnos: [{ _id: "juan-perez", title: "Juan Pérez", email: "juan@x.com" }, { _id: "juana-perez-gil", title: "Juana Pérez Gil", email: "juana@x.com" }, { _id: "ana-1", title: "Ana Ruiz", email: "a1@x.com" }, { _id: "ana-2", title: "Ana Ruiz", email: "a2@x.com" }],
  TutTutores: [{ _id: "dir", title: "Dire", email: "dire@x.com", rol: "director" }], VolVoluntarios: [{ _id: "v1", title: "Vero", email: "vero@x.com" }, { _id: "v2", title: "Exvol", email: "ex@x.com", activo: false }], Profes: [{ _id: "p1", title: "Nico Prueba" }], ProfReflexion: [{ _id: "c|p1", profeId: "p1", fecha: "2026-12-10", oracion: "Por algo muy personal" }],
  IntPedidos: [{ _id: "p-1", title: "Vero", texto: "Por el equipo", fecha: "2026-12-11", estado: "Activo" }, { _id: "refl-vieja", title: "Profe Nico", texto: "Copia vieja privada", fecha: "2026-12-01", estado: "Activo" }] }));
const rinde = async (nombre: string, oc: Record<string, string> = {}) => { const r = (await tally({ url: new URL("https://h/"), request: new Request("https://h/", { method: "POST", body: JSON.stringify({ data: { formId: "abc123", formName: "Examen Módulo 3 Liderazgo", submissionId: "s1", fields: [{ label: "Nombre y apellido", value: nombre }, { label: "nota", type: "CALCULATED_FIELDS", value: 80 }, ...Object.entries(oc).map(([label, value]) => ({ label, value, type: "HIDDEN_FIELDS" }))] } }) }) } as never)) as Response; assert.equal(r.status, 200, await r.clone().text()); return { ev: DB.TutEvaluaciones || [], pend: DB.TutTally || [] }; };
test("un nombre parecido no recibe la nota de otro: queda para asignar, con sugerencia", async () => { const r = await rinde("Juan Pérez Gómez"); assert.equal(r.ev.length, 0); assert.equal(r.pend[0].sugerido, "juan-perez"); assert.equal(r.pend[0].nota, 80); });
test("el nombre igual al de un solo alumno se asigna, aunque cambien el orden o los acentos", async () => { const r = await rinde("PEREZ juan"); assert.equal(r.ev[0].alumnoId, "juan-perez"); assert.equal(r.pend.length, 0); });
test("dos alumnos con el mismo nombre: decide una persona", async () => { const r = await rinde("Ana Ruiz"); assert.equal(r.ev.length, 0); assert.equal(r.pend.length, 1); });
test("si entró con su cuenta, manda la cuenta", async () => { const r = await rinde("Cualquier cosa", { alumno: "ana-2", email: "a2@x.com" }); assert.equal(r.ev[0].alumnoId, "ana-2"); });
test("alumno y correo de dos personas distintas: no se elige ninguna", async () => { const r = await rinde("Ana Ruiz", { alumno: "ana-2", email: "juan@x.com" }); assert.equal(r.ev.length, 0); assert.equal(r.pend.length, 1); });
const H = (m: string, b?: unknown) => ({ request: new Request("https://h/", { method: b ? "POST" : "GET", headers: { "x-habitat-auth": m }, ...(b ? { body: JSON.stringify(b) } : {}) }) }) as never;
const pedidos = async (m: string) => { const r = (await reza(H(m))) as Response, j = (await r.json()) as any; return { s: r.status, t: (j.pedidos || []).map((x: any) => x.texto), l: j.pedidos }; };
test("lo que un profe pide para la dirección lo ve solo la dirección", async () => {
  assert.deepEqual((await pedidos("vero@x.com")).t, ["Por el equipo"]); const d = await pedidos("dire@x.com"); assert.deepEqual(d.t.sort(), ["Por algo muy personal", "Por el equipo"]); assert.equal(DB.IntPedidos.length, 2);
  const id = d.l.find((x: any) => x.texto.includes("personal"))._id; assert.equal(((await rezaP(H("vero@x.com", { op: "respondida", id }))) as Response).status, 404); assert.equal(((await rezaP(H("dire@x.com", { op: "respondida", id }))) as Response).status, 200);
  assert.equal((await pedidos("dire@x.com")).l.find((x: any) => x._id === id).estado, "Respondida"); assert.ok(!JSON.stringify(DB.IntPedidos).includes("muy personal"));
  DB.ProfReflexion[0].oracion = ""; assert.ok(!(await pedidos("dire@x.com")).t.includes("Por algo muy personal"));
});
test("quien dejó el equipo ya no entra a la intercesión", async () => assert.equal((await pedidos("ex@x.com")).s, 403));
const entrega = async (carrera: string, libro: string, archivo: string, id: string) => { const r = (await tally({ url: new URL("https://h/"), request: new Request("https://h/", { method: "POST", body: JSON.stringify({ data: { formId: "abc123", formName: "Entrega de TP · Habitat CFM", submissionId: id, fields: [{ label: "Nombre", value: "Juan" }, { label: "Apellido", value: "Pérez" }, { label: "Carrera en la que estás", type: "MULTIPLE_CHOICE", value: ["o1"], options: [{ id: "o1", text: carrera }] }, { label: "¿De qué libro es el TP?", value: libro }, { label: "Tu TP en PDF", type: "FILE_UPLOAD", value: [{ name: archivo, url: "https://t/" + id }] }] } }) }) } as never)) as Response; assert.equal(r.status, 200, await r.clone().text()); };
const items = () => DB.TutEvaluaciones.map((e: any) => [e.item, e.archivo]).sort();
test("los dos TP de Maranata se guardan por separado, según el libro o el nombre del archivo", async () => {
  await entrega("Escuela Maranata", " ASOMBRO", "tp.pdf", "a1"); await entrega("Escuela Maranata", "Maranata", "HABITAT - SU CASA SU PRESENCIA.pdf", "a2");
  assert.deepEqual(items(), [["TP 1", "https://t/a2"], ["TP 2", "https://t/a1"]]);
});
test("si no se sabe de qué libro es, ninguna entrega pisa a otra", async () => { await entrega("Escuela Maranata", "el libro", "tp.pdf", "b1"); await entrega("Escuela Maranata", "", "tp2.pdf", "b2"); assert.deepEqual(items(), [["TP", "https://t/b1"], ["TP", "https://t/b2"]]); });
test("en las carreras hay un solo TP", async () => { await entrega("Carrera Ministerial de Liderazgo", "Asombro", "tp.pdf", "c1"); assert.deepEqual(items(), [["TP", "https://t/c1"]]); });
test("corregir un TP: queda la devolución, el PDF nunca se pierde y una entrega nueva vuelve a quedar para corregir", async () => {
  await entrega("Escuela Maranata", "Asombro", "tp.pdf", "d1"); const id = DB.TutEvaluaciones[0]._id, pone = async (m: string, b: object) => ((await panel(H(m, { alumnoId: "juan-perez", ...b }))) as Response).status, ev = () => DB.TutEvaluaciones[0];
  assert.equal(await pone("dire@x.com", { op: "tp", id, devolucion: "Muy bueno", corregido: true }), 200); assert.equal(ev().devolucion, "Muy bueno"); assert.equal(ev().corregidoPor, "Dire"); assert.equal(ev().archivo, "https://t/d1");
  assert.equal(await pone("dire@x.com", { op: "tp", id, alumnoId: "ana-1", corregido: false }), 404);
  DB.TutTutores.push({ _id: "t2", title: "Otro", email: "otro@x.com", rol: "tutor", pareja: "Otro y Otra" }); assert.equal(await pone("otro@x.com", { op: "tp", id, corregido: false }), 403); assert.equal(ev().corregido, true);
  for (const ok of [false, true]) { assert.equal(await pone("dire@x.com", { op: "eval", programa: "Maranata", item: "TP 2", ok }), 200); assert.equal(ev().ok, ok); assert.equal(ev().archivo, "https://t/d1"); assert.equal(ev().devolucion, "Muy bueno"); }
  await entrega("Escuela Maranata", "Asombro", "tp.pdf", "d2"); assert.equal(DB.TutEvaluaciones.length, 1); assert.equal(ev().archivo, "https://t/d2"); assert.equal(ev().devolucion, "Muy bueno"); assert.ok(!ev().corregido);
});
test("el alumno ve su devolución solo cuando está corregida, y nadie ve la de otro", async () => {
  await entrega("Escuela Maranata", "Asombro", "tp.pdf", "e1"); const id = DB.TutEvaluaciones[0]._id, ve = async (m: string) => { const r = (await misTp(H(m))) as Response; return { s: r.status, t: ((await r.json()) as any).tps }; }, pone = (corregido: boolean) => panel(H("dire@x.com", { op: "tp", id, alumnoId: "juan-perez", devolucion: "Muy bueno", corregido }));
  await pone(false); assert.deepEqual((await ve("juan@x.com")).t, []); await pone(true);
  const v = await ve("juan@x.com"); assert.equal(v.t.length, 1); assert.equal(v.t[0].devolucion, "Muy bueno"); assert.ok(!("corregidoPor" in v.t[0]));
  assert.deepEqual((await ve("juana@x.com")).t, []); assert.deepEqual((await ve("nadie@x.com")).t, []); assert.equal((await ve("")).s, 401);
  await entrega("Escuela Maranata", "Asombro", "tp.pdf", "e2"); assert.deepEqual((await ve("juan@x.com")).t, []);
});
