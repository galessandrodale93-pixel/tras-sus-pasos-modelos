// Recorridos completos: lo que hace una persona tiene que verlo la otra. Y quién puede entrar a cada panel.
// Necesita ensayo/sirve.mjs levantado. Uso: node --test ensayo/recorridos.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
const C = process.env.ENSAYO || "http://localhost:4400", hoy = () => new Date(Date.now() - 108e5).toISOString().slice(0, 10), mas = (n) => new Date(Date.now() - 108e5 + n * 864e5).toISOString().slice(0, 10);
const va = async (rol, ruta, b) => { const r = await fetch(C + "/api/" + ruta, { method: b ? "POST" : "GET", headers: { ...(rol ? { "x-habitat-auth": "ensayo-" + rol } : {}), "content-type": "application/json", ...(b ? { origin: C } : {}) }, body: b && JSON.stringify(b), redirect: "manual" }); return { s: r.status, j: await r.json().catch(() => null), h: r.headers }; };
const mails = async () => (await (await fetch(C + "/ensayo/parte")).json()).mails;
before(async () => { await fetch(C + "/ensayo/cero"); });

// Quién entra a cada panel. Si alguien suma una ruta de panel o cambia un permiso, acá se ve.
const ROLES = ["", "alumno", "voluntario", "profe", "musico", "tutor", "raquel", "direccion"];
const ENTRA = { tutor: ["tutor", "raquel", "direccion"], inscripciones: ["tutor", "raquel", "direccion"], finanzas: ["raquel", "direccion"], ingresos: ["raquel", "direccion"], sembradores: ["direccion"], "kh-stats": ["direccion"], vigia: ["direccion"], "clases-2027": ["direccion"], edicion: ["direccion"], oracion: ["voluntario", "direccion"] };
for (const [ruta, L] of Object.entries(ENTRA)) test("quién entra a " + ruta, async () => { const si = []; for (const r of ROLES) { const x = await va(r, ruta); assert.ok(x.s < 500, `${r || "sin cuenta"} → ${x.s}`); if (x.s === 200 && x.j && !x.j.error) si.push(r); } assert.deepEqual(si.sort(), [...L].sort()); });
test("sin permiso no se puede escribir en ningún panel", async () => {
  for (const ruta of ["tutor", "finanzas", "ingresos", "inscripciones", "sembradores", "lista", "edicion", "oracion"]) for (const r of ["", "alumno"]) for (const op of ["cobro", "alumno", "vol", "tutor", "plan", "borrar"]) { const x = await va(r, ruta, { op, id: "x", alumnoId: "ana-r-os", title: "x", monto: 1 }); assert.ok([400, 401, 403, 404, 405].includes(x.s), `${r || "sin cuenta"} ${ruta} ${op} → ${x.s}`); }
});
test("cada tutor recibe y cambia solo lo de sus alumnos", async () => {
  const T = (await va("tutor", "tutor")).j, t = JSON.stringify(T), P = (await va("direccion", "tutor")).j, mio = P.alumnos.find((a) => a.tutores === "Tomás y Sol"), otro = P.alumnos.find((a) => a.tutores === "Raquel y Leo");
  assert.ok(T.alumnos.length > 0 && T.alumnos.every((a) => a.tutores === "Tomás y Sol")); for (const x of ["charla-ajena", "tema-ajeno", "observacion-ajena", "familia-ajena", "Lola", otro.email, otro.notas]) assert.ok(!t.includes(x), "se filtró " + x);
  for (const b of [{ op: "seg", alumnoId: otro._id, nota: "x" }, { op: "eval", alumnoId: otro._id, programa: "Liderazgo", item: "Bloque 1", ok: true }, { op: "grupo", alumnoId: otro._id, semana: hoy(), nivel: "poco" }, { op: "seg-del", id: "s2" }, { op: "mesa", id: "m1", borrar: true }, { op: "alumno", alumnoId: otro._id, title: "x" }, { op: "kh-jug", id: "jugador-02", nota: "x" }, { op: "asis", alumnoId: mio._id, fecha: hoy(), estado: "P" }, { op: "alumno", alumnoId: mio._id, title: mio.title, email: "robo@ensayo.test", tutores: mio.tutores }, { op: "alumno", alumnoId: mio._id, title: mio.title, email: mio.email, tutores: "Raquel y Leo" }]) assert.equal((await va("tutor", "tutor", b)).s, 403, JSON.stringify(b));
  assert.equal((await va("tutor", "tutor", { op: "seg", alumnoId: mio._id, nota: "Hablamos" })).s, 200); assert.equal((await va("tutor", "tutor", { ...mio, op: "alumno", alumnoId: mio._id, telefono: "1100000000" })).s, 200); assert.equal((await va("tutor", "tutor", { op: "seg-del", id: "s1" })).s, 200);
  const D = (await va("direccion", "tutor")).j; assert.equal(D.alumnos.find((a) => a._id === mio._id).telefono, "1100000000"); assert.equal(D.alumnos.find((a) => a._id === otro._id).email, otro.email); assert.ok(D.seguimientos.some((x) => x._id === "s2")); assert.ok(!D.seguimientos.some((x) => x._id === "s1"));
});
test("quien pasa lista y lleva cuotas sigue pudiendo hacer lo suyo", async () => {
  const R = (await va("raquel", "tutor")).j, aj = R.alumnos.find((a) => a.ajeno); assert.equal(R.alumnos.length, 12); assert.ok(!JSON.stringify(aj).includes("nota-privada")); assert.equal((await va("raquel", "tutor", { op: "asis", alumnoId: aj._id, fecha: hoy(), estado: "P" })).s, 200);
  assert.equal((await va("raquel", "tutor", { ...aj, op: "alumno", alumnoId: aj._id, telefono: "1122222222", notas: "" })).s, 200); const a = (await va("direccion", "tutor")).j.alumnos.find((x) => x._id === aj._id); assert.equal(a.telefono, "1122222222"); assert.match(a.notas, /nota-privada/, "no pisa las notas que no ve");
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
test("comprar un curso: paga lo que dice Wix, se habilita una sola vez y sale un mail", async () => {
  const P = "aaaaaaaa-0000-4000-8000-000000000002", N = async () => (await (await fetch(C + "/ensayo/pedidos")).json()), est = async (rol, id) => (await va(rol, `curso-pago?p=${P}${id ? "&pago=" + id : ""}`)).j.estado, mp = (id) => va("", "mp?type=payment&data.id=" + id, {});
  const paga = async (st, monto) => { const r = await va("nuevo", "curso-pago", { p: P, medio: "credito", precio: 1 }); assert.equal(r.s, 200, JSON.stringify(r.j)); const n = +new URL(r.j.url).searchParams.get("n"); return (await (await fetch(`${C}/ensayo/paga?n=${n}&st=${st}&json=1${monto ? "&monto=" + monto : ""}`)).json()).id; };
  assert.equal((await va("", "curso-pago", { p: P })).s, 401); assert.equal((await va("nuevo", "curso-pago", { p: "aaaaaaaa-0000-4000-8000-000000000001" })).s, 404, "un curso sin precio no se cobra"); assert.equal((await va("nuevo", "curso-pago", { p: "../x" })).s, 404);
  assert.equal(await est("nuevo"), "libre"); const rech = await paga("rejected"); assert.equal(await est("nuevo", rech), "rechazado"); assert.equal(await est("nuevo", await paga("pending")), "pendiente");
  const poco = await paga("approved", 100); await mp(poco); assert.notEqual(await est("nuevo", poco), "inscripto", "pagar de menos no habilita");
  const f = (await N()).at(-1); assert.equal(f.items[0].unit_price, 10000); assert.deepEqual(f.payment_methods.excluded_payment_types.map((x) => x.id).includes("debit_card"), true);
  const a = (await mails()).length, ok = await paga("approved"); assert.equal(await est("tutor", ok), "libre", "el pago de otra persona no sirve");
  await Promise.all([mp(ok), mp(ok), est("nuevo", ok)]); assert.equal(await est("nuevo", ok), "inscripto"); await mp(ok); const M = (await mails()).slice(a); assert.equal(M.length, 1, JSON.stringify(M)); assert.match(M[0].asunto, /Tu curso ya está abierto/); assert.deepEqual(M[0].para, ["nueva@ensayo.test"]);
  assert.equal((await va("nuevo", "curso-pago", { p: P })).j.inscripto, true); const I = (await va("direccion", "ingresos")).j; assert.equal(JSON.stringify(I).split('"mp-' + ok + '"').length - 1, 1); assert.match(JSON.stringify(I), /Cursos online/);
});
test("ranking de la biblioteca: aparece quien se suma, con su apodo, y cada envío cuenta una vez", async () => {
  assert.deepEqual((await va("", "ranking")).j.todos.lista, []); assert.equal((await va("", "ranking", { op: "entrar", apodo: "Nadie" })).s, 401);
  for (const [r, a, n] of [["alumno", "Lucero", 14], ["nuevo", "Faro", 9]]) { assert.equal((await va(r, "ranking", { op: "entrar", apodo: a })).s, 200); for (let i = 0; i < 2; i++) assert.equal((await va(r, "ranking", { op: "suma", lote: "lote-" + r, dias: { [hoy()]: n } })).s, 200); }
  const p = (await va("", "ranking")).j; assert.deepEqual(p.todos.lista, [{ p: 1, a: "Lucero", n: 14 }, { p: 2, a: "Faro", n: 9 }]); assert.equal(p.yo, undefined);
  const g = (await va("alumno", "ranking")).j; assert.ok(g.grupo.nombre); assert.equal(g.grupo.gente, 1); for (const r of ["alumno", "nuevo"]) await va(r, "ranking", { op: "salir" }); assert.equal((await va("", "ranking")).j.todos.gente, 0);
});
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

test("Clases 2027: un «está bien» vale hasta que alguien cambia la clase, y las fechas se intercambian", async () => {
  let r = await va("direccion", "clases-2027"); const de = (t) => r.j.clases.find((c) => c.title.startsWith(t)), mio = (c) => r.j.votos.find((v) => v.claseId === c._id && v.vale);
  assert.equal((await va("tutor", "clases-2027", { op: "ok", clases: [{ id: de("Tema dos")._id, sello: de("Tema dos").sello }] })).s, 403);
  const c0 = de("Tema dos"); r = await va("direccion", "clases-2027", { op: "ok", clases: [{ id: c0._id, sello: c0.sello }] }); assert.equal(mio(de("Tema dos")).estado, "ok");
  r = await va("direccion", "clases-2027", { op: "cambio", id: c0._id, sello: c0.sello, comentario: "Probemos otro profe" }); assert.equal(mio(de("Tema dos")).estado, "cambio");
  r = await va("direccion", "clases-2027", { op: "editar", id: c0._id, sello: c0.sello, title: "Tema dos", profe: "Nadia Nueva" }); assert.equal(de("Tema dos").profe, "Nadia Nueva"); assert.equal(mio(de("Tema dos")).estado, "ok");
  // con la versión vieja de la clase no se guarda nada
  assert.equal((await va("direccion", "clases-2027", { op: "editar", id: c0._id, sello: c0.sello, title: "x", profe: "y" })).s, 409);
  const u = de("Tema uno"), d = de("Tema dos"); r = await va("direccion", "clases-2027", { op: "permutar", id: u._id, sello: u.sello, con: d._id });
  assert.equal(de("Tema uno").fecha, d.fecha); assert.equal(de("Tema dos").fecha, u.fecha); assert.equal(de("Tema dos").profe, "Nadia Nueva");
  assert.equal((await va("direccion", "clases-2027", { op: "permutar", id: de("Tema uno")._id, sello: de("Tema uno").sello, con: de("Tema tres")._id })).s, 400);
  // Zarza y Selah: siempre viernes y nunca dos seguidos; el campamento va a cualquier día
  const mueve = (t, fecha) => va("direccion", "clases-2027", { op: "fecha", id: de(t)._id, sello: de(t).sello, fecha });
  assert.equal((await mueve("Zarza", "2027-04-22")).s, 400); assert.equal((await mueve("Zarza", "2027-04-16")).s, 400); assert.equal((await mueve("Tema uno", "2027-04-30")).s, 400);
  r = await mueve("Zarza", "2027-04-30"); assert.equal(de("Zarza").fecha, "2027-04-30"); assert.equal(mio(de("Zarza")).estado, "ok");
  r = await mueve("Campamento", "2027-10-10"); assert.equal(de("Campamento").fecha, "2027-10-10");
  // el equipo de los sábados: se cambia un puesto, nadie queda en dos a la vez y la versión vieja no pisa
  const tu = () => r.j.turnos.find((x) => x._id === "2027-03-20-lid"), t0 = tu(), pone = (c) => va("direccion", "clases-2027", { op: "turno", id: t0._id, sello: t0.sello, sala: t0.sala, audio: t0.audio, zoom: t0.zoom, ...c });
  assert.equal((await pone({ audio: t0.zoom })).s, 409); r = await pone({ audio: "Bruno" }); assert.equal(tu().audio, "Bruno"); assert.equal((await pone({ audio: "Nora" })).s, 409);
});

test("Capacitación: la dirección decide quién la ve, y cada guía edita solo lo que enseña", async () => {
  let r = await va("voluntario", "capacitacion"); const m = (id) => r.j.modulos.find((x) => x._id === id); assert.equal(r.s, 200); assert.equal(m("audio").edita, true); assert.equal(m("sala").edita, false);
  assert.equal((await va("tutor", "capacitacion")).s, 403); assert.equal((await va("alumno", "capacitacion")).s, 403);
  const v = m("audio").antes; r = await va("voluntario", "capacitacion", { op: "pasos", id: "audio", bloque: "antes", antes: v, texto: "Uno\n\n  Dos  " }); assert.equal(m("audio").antes, "Uno\nDos");
  assert.equal((await va("voluntario", "capacitacion", { op: "pasos", id: "audio", bloque: "antes", antes: v, texto: "x" })).s, 409);
  r = await va("voluntario", "capacitacion", { op: "pasos", id: "audio", bloque: "config", antes: "", texto: "Elegí la placa" }); assert.equal(m("audio").config, "Elegí la placa");
  assert.equal((await va("voluntario", "capacitacion", { op: "pasos", id: "sala", bloque: "antes", antes: "Ventilá", texto: "x" })).s, 403);
  r = await va("voluntario", "capacitacion", { op: "estado", id: "audio", quien: "walter", e: 2 }); assert.equal(m("audio").aprende[0].e, 2);
  assert.equal((await va("voluntario", "capacitacion", { op: "ver", ver: "equipo" })).s, 403);
  await va("direccion", "capacitacion", { op: "ver", ver: "direccion" }); assert.equal((await va("voluntario", "capacitacion")).s, 403);
  await va("direccion", "capacitacion", { op: "ver", ver: "equipo" }); assert.equal((await va("tutor", "capacitacion")).s, 200);
});
