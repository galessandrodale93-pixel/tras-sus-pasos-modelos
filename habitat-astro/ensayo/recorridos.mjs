// Recorridos completos: lo que hace una persona tiene que verlo la otra. Y quién puede entrar a cada panel.
// Necesita ensayo/sirve.mjs levantado. Uso: node --test ensayo/recorridos.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
const C = process.env.ENSAYO || "http://localhost:4400", hoy = () => new Date(Date.now() - 108e5).toISOString().slice(0, 10), mas = (n) => new Date(Date.now() - 108e5 + n * 864e5).toISOString().slice(0, 10);
const va = async (rol, ruta, b) => { const r = await fetch(C + "/api/" + ruta, { method: b ? "POST" : "GET", headers: { ...(rol ? { "x-habitat-auth": "ensayo-" + rol } : {}), "content-type": "application/json" }, body: b && JSON.stringify(b), redirect: "manual" }); return { s: r.status, j: await r.json().catch(() => null), h: r.headers }; };
const mails = async () => (await (await fetch(C + "/ensayo/parte")).json()).mails;
before(async () => { await fetch(C + "/ensayo/cero"); });

// Quién entra a cada panel. Si alguien suma una ruta de panel o cambia un permiso, acá se ve.
const ROLES = ["", "alumno", "voluntario", "profe", "musico", "tutor", "direccion"];
const ENTRA = { tutor: ["tutor", "direccion"], inscripciones: ["tutor", "direccion"], finanzas: ["direccion"], ingresos: ["direccion"], sembradores: ["direccion"], "kh-stats": ["direccion"], vigia: ["direccion"], edicion: ["direccion"], oracion: ["voluntario", "direccion"] };
for (const [ruta, L] of Object.entries(ENTRA)) test("quién entra a " + ruta, async () => { const si = []; for (const r of ROLES) { const x = await va(r, ruta); assert.ok(x.s < 500, `${r || "sin cuenta"} → ${x.s}`); if (x.s === 200 && x.j && !x.j.error) si.push(r); } assert.deepEqual(si.sort(), [...L].sort()); });
test("sin permiso no se puede escribir en ningún panel", async () => {
  for (const ruta of ["tutor", "finanzas", "ingresos", "inscripciones", "sembradores", "lista", "edicion", "oracion"]) for (const r of ["", "alumno"]) for (const op of ["cobro", "alumno", "vol", "tutor", "plan", "borrar"]) { const x = await va(r, ruta, { op, id: "x", alumnoId: "ana-r-os", title: "x", monto: 1 }); assert.ok([400, 401, 403, 404, 405].includes(x.s), `${r || "sin cuenta"} ${ruta} ${op} → ${x.s}`); }
});
test("una inscripción llega al tutor, sale el mail y se puede seguir con su clave", async () => {
  const a = (await mails()).length, r = await va("", "inscribirse", { nombre: "Quique", apellido: "Prueba", email: "quique@ensayo.test", telefono: "11 5555-1234", programa: "Carrera de Liderazgo", modalidad: "Zoom", acepto: true }); assert.equal(r.s, 200); assert.ok(r.j.t);
  const M = (await mails()).slice(a); assert.ok(M.some((m) => m.para.includes("quique@ensayo.test"))); const t = await va("tutor", "inscripciones"); assert.match(JSON.stringify(t.j), /Quique Prueba/); assert.equal((await va("", "inscribirse?t=" + r.j.t)).j.nombre, "Quique"); assert.equal((await va("", "inscribirse?t=" + "0".repeat(32))).s, 404);
});
test("Finanzas registra una cuota y el alumno la ve paga", async () => {
  const antes = (await va("alumno", "cuota")).j, E = antes.escuelas[0], deb = E.meses.find((m) => ["debe", "pendiente"].includes(m.estado)); assert.ok(deb, "tiene que haber un mes sin pagar");
  const F = (await va("direccion", "finanzas")).j, al = F.alumnos.find((a) => a.title === antes.nombre)._id;
  const r = await va("direccion", "finanzas", { op: "cobro", alumnoId: al, escuela: E.escuela, mes: deb.mes, fecha: hoy(), monto: 50000, montoTotal: 50000, medio: "Transferencia", concepto: "Cuota", estado: "Aprobado" }); assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.equal((await va("alumno", "cuota")).j.escuelas[0].meses.find((m) => m.mes === deb.mes).estado, "pago");
});
test("el voluntario toma lista, solo en su clase y por tres días", async () => {
  const L = (await va("voluntario", "lista")).j.clases; assert.ok(Array.isArray(L)); assert.equal((await va("voluntario", "lista", { fecha: mas(-9), alumnoId: "bruno-paz", estado: "P" })).s, 403); assert.equal((await va("voluntario", "lista", { fecha: mas(3), alumnoId: "bruno-paz", estado: "P" })).s, 403);
  for (const c of L) if (c.alumnos.length) { const a = c.alumnos[0]._id, e = c.modo === "Zoom" ? "Z" : "P"; assert.equal((await va("voluntario", "lista", { fecha: c.fecha, alumnoId: a, estado: e, modo: c.modo })).s, 200); assert.equal((await va("voluntario", "lista")).j.clases.find((x) => x.fecha === c.fecha && x.modo === c.modo).marcas[a].estado, e); }
});
test("el botón de pago lleva a Mercado Pago", async () => { const r = await va("", "pagar?a=ana-rios&m=" + hoy().slice(0, 7)); assert.ok([302, 303].includes(r.s) || r.s === 200, "dio " + r.s); });
test("los avisos del día se pueden repetir sin mandar dos veces", async () => {
  await va("", "avisos"); const a = (await mails()).length; const r = await va("", "avisos"); assert.equal(r.s, 200); assert.deepEqual(r.j.fallas, []); assert.equal((await mails()).length, a, "la segunda vez no sale ningún mail");
  await va("", "oracion-aviso?cuando=noche"); const b = (await mails()).length; await va("", "oracion-aviso?cuando=noche"); assert.equal((await mails()).length, b); await va("", "lista-aviso"); const c = (await mails()).length; await va("", "lista-aviso"); assert.equal((await mails()).length, c);
});
test("un mes entero de avisos, cada día dos veces: el segundo intento no manda nada", async () => {
  await fetch(C + "/ensayo/cero"); const M = hoy().slice(0, 8), rep = []; let total = 0;
  for (let d = 1; d <= 28; d++) for (const extra of ["", "&semana=1"]) { const u = `avisos?k=ensayo&fecha=${M}${String(d).padStart(2, "0")}${extra}`; const a = (await mails()).length, x = await va("", u); assert.equal(x.s, 200); assert.deepEqual(x.j.fallas || [], [], `día ${d}`); const b = (await mails()).length; await va("", u); const L = (await mails()).slice(b); total += b - a; for (const m of L) rep.push(`día ${d}: ${m.asunto}`); }
  assert.deepEqual([...new Set(rep)], []); assert.ok(total > 10, "salieron " + total);
});
test("ninguna ruta se rompió ni quiso salir a internet", async () => { const p = await (await fetch(C + "/ensayo/parte")).json(); assert.deepEqual(p.fallas, []); assert.deepEqual(p.afuera, []); });
