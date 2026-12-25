import { test } from "node:test";
import assert from "node:assert/strict";
import { TABLA, esAutor, esSuyo, fichaDe, medianas, puede, roles, vistaPanel, type Equipo } from "../src/lib/permisos";
import { progsDe } from "../src/lib/vol";
const dir: Equipo = { _id: "d", title: "Dina", rol: "director" }, tom: Equipo = { _id: "t", title: "Tomás", rol: "tutor", pareja: "Tomás y Sol" }, raq: Equipo = { _id: "r", title: "Raquel", rol: "tutor", pareja: "Raquel y Leo", lista: true, pagos: true, gastos: true }, solo: Equipo = { _id: "s", title: "Ana", rol: "tutor" };
const A = [{ _id: "a1", title: "Uno", carreras: "Liderazgo", tutores: "Sol y Tomás", email: "uno@x.com", telefono: "11", notas: "privado-uno", cumple: "2000-01-01", cuota: 100, formaPago: "Becado", activo: true }, { _id: "a2", title: "Dos", carreras: "Liderazgo", tutores: "Raquel y Leo", email: "dos@x.com", telefono: "22", notas: "privado-dos", cuota: 200, activo: true }, { _id: "a3", title: "Tres", carreras: "Adoración", tutores: "Mariana y Tomás", email: "tres@x.com", notas: "privado-tres", activo: true }];
const D = () => ({ alumnos: A, asistencia: A.map((a) => ({ _id: a._id + "|f", alumnoId: a._id, estado: "P" })), pagos: [{ alumnoId: "a1", mes: "2027-03", pagado: false }, { alumnoId: "a1", mes: "2027-04", pagado: true }, { alumnoId: "a2", mes: "2027-03", pagado: true }], evaluaciones: A.map((a) => ({ alumnoId: a._id, programa: "Liderazgo", item: "Bloque 1", nota: 9 })), grupo: [], seguimientos: A.map((a) => ({ _id: "s" + a._id, alumnoId: a._id, nota: "charla-" + a._id, tutor: "Raquel" })), mesa: [{ _id: "m1", fecha: "2027-03-01", tutor: "Tomás", temas: "mesa-propia" }, { _id: "m2", fecha: "2027-03-02", tutor: "Raquel", temas: "mesa-ajena", observaciones: "obs-ajena", asistentes: "a2" }], tally: [{ _id: "y1", title: "Uno?", sugerido: "a1" }, { _id: "y2", title: "nadie" }], tutores: [{ _id: "r", title: "Raquel", email: "raquel@x.com", gastos: true }], voluntarios: [{ _id: "v", title: "Vera", email: "vera@x.com", telefono: "33", clave: "secreta", activo: true }], jugadores: [{ _id: "j1", nombre: "Teo", tutores: "Tomás y Sol", whatsapp: "44", email: "familia1@x.com" }, { _id: "j2", nombre: "Lola", whatsapp: "55", email: "familia2@x.com" }], materiales: [] });

test("la tabla es la que aprobó la dirección", () => {
  assert.deepEqual(TABLA, {
    nombre: { alumno: "propio", tutor: "todo", voluntario: "clase", lista: "todo", organiza: "todo", finanzas: "todo", direccion: "todo" },
    contacto: { alumno: "propio", tutor: "suyos", finanzas: "todo", direccion: "todo" }, pastoral: { tutor: "suyos", direccion: "todo" },
    asistencia: { alumno: "propio", tutor: "suyos", voluntario: "clase", profe: "totales", lista: "todo", direccion: "todo" }, examenes: { alumno: "propio", tutor: "suyos", profe: "totales", direccion: "todo" },
    cuotas: { alumno: "propio", tutor: "estado", finanzas: "todo", direccion: "todo" }, oracion: { voluntario: "suyos", profe: "propio", direccion: "todo" }, familias: { tutor: "suyos", organiza: "todo", direccion: "todo" }, voluntarios: { organiza: "todo", direccion: "todo" },
  });
});
test("la dupla se compara entera", () => {
  assert.ok(esSuyo(tom, A[0])); assert.ok(!esSuyo(tom, A[2]), "compartir un nombre no alcanza"); assert.ok(!esSuyo(solo, A[2]), "sin dupla no acompaña a nadie"); assert.ok(!esSuyo(solo, { tutores: "" })); assert.ok(!puede(tom, "contacto", null));
});
test("un tutor recibe solo lo de sus alumnos, y la cuota en una palabra", () => {
  const v = vistaPanel(tom, D(), "2027-04"), t = JSON.stringify(v); assert.deepEqual(v.alumnos.map((a) => a._id), ["a1"]); assert.deepEqual(v.cuotas, { a1: "pendiente" }); assert.deepEqual(v.pagos, []);
  for (const x of ["dos@x.com", "tres@x.com", "privado-dos", "privado-tres", "charla-a2", "charla-a3", "mesa-ajena", "obs-ajena", "raquel@x.com", "vera@x.com", "secreta", "familia1@x.com", "Lola", "Becado", "nadie", "\"cuota\"", "2027-03\",\"pagado"]) assert.ok(!t.includes(x), "se filtró " + x);
  for (const x of ["uno@x.com", "privado-uno", "charla-a1", "mesa-propia", "Teo"]) assert.ok(t.includes(x), "falta " + x); assert.deepEqual(v.nombres.map((n) => Object.keys(n).sort().join()), Array(3).fill("_id,carreras,title")); assert.equal(v.tally.length, 1);
});
test("quien pasa lista y lleva las cuotas ve contacto, asistencia y pagos de todos, y lo pastoral solo de los suyos", () => {
  const v = vistaPanel(raq, D(), "2027-04"), t = JSON.stringify(v); assert.equal(v.alumnos.length, 3); assert.equal(v.asistencia.length, 3); assert.equal(v.pagos.length, 3); assert.equal(v.cuotas, null); assert.deepEqual(v.seguimientos.map((s) => s.alumnoId), ["a2"]); assert.deepEqual(v.evaluaciones.map((s) => s.alumnoId), ["a2"]);
  assert.ok(t.includes("uno@x.com")); assert.ok(!t.includes("privado-uno")); assert.ok(!t.includes("familia")); assert.ok(v.alumnos.find((a) => a._id === "a1")!.ajeno); assert.ok(!v.alumnos.find((a) => a._id === "a2")!.ajeno);
});
test("la dirección ve todo", () => { const v = vistaPanel(dir, D(), "2027-04"), t = JSON.stringify(v); for (const x of ["privado-uno", "privado-dos", "charla-a3", "obs-ajena", "familia2@x.com", "secreta", "raquel@x.com"]) assert.ok(t.includes(x), x); assert.equal(v.tally.length, 2); });
test("sin dupla ni permisos, una cuenta del equipo no recibe fichas", () => { const v = vistaPanel(solo, D(), "2027-04"); assert.equal(v.alumnos.length + v.seguimientos.length + v.asistencia.length + v.jugadores.length, 0); assert.equal(fichaDe(solo, A[0]), null); assert.deepEqual(roles(solo), ["tutor"]); });
test("una nota la corrige quien la escribió o la dirección", () => { assert.ok(esAutor(tom, { tutor: "Tomás" })); assert.ok(esAutor(tom, { tutor: "Tomás y Sol" })); assert.ok(!esAutor(tom, { tutor: "Raquel" })); assert.ok(esAutor(dir, { tutor: "Raquel" })); assert.ok(!esAutor(solo, {})); });
test("la comparación con el curso no nombra a nadie", () => { assert.deepEqual(medianas(A, D().evaluaciones, progsDe), { Maranata: 0, Liderazgo: 1, "Adoración": 0 }); });
