import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { vacia, DB as D0 } from "./wix.js";
import { POST as tally } from "../src/pages/api/tally";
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
