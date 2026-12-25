import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import { vacia, DB as D0 } from "./wix.js";
import { GET as rol } from "../src/pages/api/rol";
import { GET as voluntario } from "../src/pages/api/voluntario";
import { GET as finanzas } from "../src/pages/api/finanzas";
import { GET as oracion } from "../src/pages/api/oracion";
import { GET as tutorVe, POST as tutorPone } from "../src/pages/api/tutor";
import { POST as jugador } from "../src/pages/api/kh-jugador";
import { POST as tally } from "../src/pages/api/tally";
import { campusLimpio } from "../src/lib/jugador";

const DB = D0 as Record<string, any>;
let yo: Record<string, unknown> = {};
globalThis.fetch = (async (u: unknown) => { if (String(u).includes("members/my")) return Response.json({ member: yo }); throw new Error("sin red " + u); }) as typeof fetch;
const entra = (mail: string, v: boolean | undefined = true) => { yo = { id: "1", loginEmail: mail, loginEmailVerified: v }; };
const ctx = (body?: unknown) => ({ request: new Request("https://h/api/x", { method: body ? "POST" : "GET", headers: { "x-habitat-auth": "t" }, body: body ? JSON.stringify(body) : undefined }), url: new URL("https://h/api/x") }) as never;
const va = async (h: (c: never) => unknown, body?: unknown) => { const r = (await h(ctx(body))) as Response; return { s: r.status, j: (await r.json().catch(() => null)) as any }; };
const PERFIL = "aaaaaaaa-1111", DUEÑO = "bbbbbbbb-2222";
beforeEach(() => {
  vacia({
    TutTutores: [{ _id: "dir", title: "Dir", email: "dir@x.com", rol: "director", org: true, gastos: true, grupoUlt: "2026-12-01" }, { _id: "vacio", rol: "director", gastos: true, email: "" }],
    VolVoluntarios: [{ _id: "mariana", title: "Mariana", email: "mariana@x.com, m2@x.com", clave: "k1", bienvenida: "2026-05-01" }],
    TutAlumnos: [{ _id: "juan-perez", title: "Juan Pérez", email: "juan@x.com", cuota: 100, activo: true }],
    TutConfig: [{ _id: "tallyForms", valor: "F1" }, { _id: "cronKey", valor: "CK" }], Perfiles: [{ _id: PERFIL, _owner: DUEÑO, apodo: "Teo" }],
  });
  entra("dir@x.com");
});

test("un correo parecido no abre el panel de otra persona", async () => {
  entra("ana@x.com"); assert.equal((await va(rol)).j.voluntario, false); assert.equal((await va(voluntario)).j.voluntario, null); assert.equal((await va(oracion)).s, 403);
  entra("m2@x.com"); assert.equal((await va(rol)).j.voluntario, true);
});
test("el equipo necesita el correo verificado", async () => {
  assert.equal((await va(finanzas)).s, 200); entra("dir@x.com", false); assert.equal((await va(finanzas)).s, 403); assert.equal((await va(tutorVe)).s, 403); assert.equal((await va(rol)).j.tutor, null);
  entra(""); assert.equal((await va(finanzas)).s, 403);
});
test("dos alumnos con el mismo nombre no se pisan", async () => {
  const r = await va(tutorPone, { op: "alumno", title: "Juan Perez", email: "otro@x.com" });
  assert.equal(r.s, 200); assert.equal(r.j.item._id, "juan-perez-2"); assert.equal(DB.TutAlumnos.length, 2); assert.equal(DB.TutAlumnos[0].cuota, 100); assert.equal(DB.TutAlumnos[0].email, "juan@x.com");
  assert.equal((await va(tutorPone, { op: "alumno", title: "Juan Pérez", email: "JUAN@x.com" })).s, 409);
  assert.equal((await va(tutorPone, { op: "alumno", title: "李" })).j.item._id, "alumno");
});
test("editar un alumno conserva lo que el formulario no trae", async () => {
  await va(tutorPone, { op: "alumno", alumnoId: "juan-perez", title: "Juan P.", email: "juan@x.com" }); assert.equal(DB.TutAlumnos.length, 1); assert.equal(DB.TutAlumnos[0].cuota, 100); assert.equal(DB.TutAlumnos[0].title, "Juan P.");
});
test("dos voluntarios con el mismo nombre no se pisan, y editar conserva la clave", async () => {
  const r = await va(tutorPone, { op: "vol", title: "Mariana", email: "otra@x.com" }); assert.equal(r.j.item._id, "mariana-2"); assert.equal(DB.VolVoluntarios[0].email, "mariana@x.com, m2@x.com"); assert.notEqual(r.j.item.clave, "k1");
  await va(tutorPone, { op: "vol", id: "mariana", title: "Mariana G" }); assert.equal(DB.VolVoluntarios[0].clave, "k1"); assert.equal(DB.VolVoluntarios[0].bienvenida, "2026-05-01");
});
test("el equipo: un email por persona y editar conserva sus datos", async () => {
  assert.equal((await va(tutorPone, { op: "tutor", title: "Otro", email: "dir@x.com" })).s, 409);
  await va(tutorPone, { op: "tutor", id: "dir", title: "Dire", email: "dir@x.com", rol: "director", org: true }); assert.equal(DB.TutTutores[0].grupoUlt, "2026-12-01"); assert.equal(DB.TutTutores.length, 2);
});

const MALO = '"><img src=x onerror=alert(1)>';
const campus = { nivel: MALO, etapas: 3, etapasTotal: MALO, horas: "2.5", examenes: { e1: { etapa: MALO, aprobado: true }, [MALO]: { aprobado: true } }, insignias: [{ curso: MALO }, null, 5], dones: { fe: 3, mal: MALO }, extra: MALO };
test("el progreso del juego se guarda solo si el personaje es de esa cuenta", async () => {
  const x = { perfil: PERFIL, apodo: "Teo", campus: { nivel: 4 } };
  assert.equal((await va(jugador, { ...x, socio: "cccccccc-3333" })).s, 403); assert.equal((await va(jugador, { ...x, perfil: "dddddddd-4444", socio: DUEÑO })).s, 403);
  assert.equal((await va(jugador, { ...x, socio: DUEÑO })).s, 200); assert.equal(DB.KhJugadores[0].nivel, 4);
});
test("lo que manda el juego llega al panel sin código", async () => {
  await va(jugador, { perfil: PERFIL, socio: DUEÑO, apodo: MALO, email: MALO + "@x.com", campus });
  const j = (await va(tutorVe)).j.jugadores[0]; assert.ok(!/[<>]/.test(JSON.stringify(j))); assert.equal(typeof j.campus.nivel, "number"); assert.equal(j.campus.etapasTotal, 9); assert.equal(j.horas, 2.5);
  DB.KhJugadores[0].campus = JSON.stringify(campus); assert.ok(!/[<>]/.test(JSON.stringify((await va(tutorVe)).j.jugadores[0].campus)));
  for (const v of [null, 5, "x", [], { examenes: 3, insignias: {} }]) assert.equal(campusLimpio(v).nivel, 1);
});
test("la tarjeta del panel escapa todo", () => {
  const t = readFileSync(process.env.WEB + "/assets/tutor.js", "utf8"), de = (a: string, b: string) => t.slice(t.indexOf(a), t.indexOf(b));
  const h = new Function("ME", "KHE", "av", "fcorta", "parejas", de("  function num(v, d)", "\n  function esc") + "\n" + de("  function esc(t)", "\n", ) + t.slice(t.indexOf("  function esc(t)"), t.indexOf("\n", t.indexOf("  function esc(t)"))) + "\n" + de("  function khDias", "  function renderKh") + "; return khCard;")({ rol: "director", title: "D" }, ["a"], () => "", () => "", () => [])({ _id: MALO, title: MALO, edad: MALO, nivel: MALO, etapas: MALO, horas: MALO, tutores: MALO, nota: MALO, whatsapp: MALO, contacto: MALO, email: MALO, afirmado: "2026-12-01", afirmPor: MALO, ult: "2026-12-24", campus });
  assert.ok(!h.includes("<img"), h);
});
test("los exámenes de Tally: firma y clave interna", async () => {
  const body = '{"data":{"formId":"F1","formName":"Examen Bloque 2 Maranata","submissionId":"s1","fields":[{"label":"Nombre","value":"Al Umno"}]}}';
  const T = async (b: string, h: Record<string, string> = {}, k = "") => { const u = "https://h/api/tally" + k; return ((await tally({ request: new Request(u, { method: "POST", body: b, headers: h }), url: new URL(u) } as never)) as Response).status; };
  const F = (s: string) => ({ "tally-signature": createHmac("sha256", s).update(body).digest("base64") });
  assert.equal(await T(body), 200); assert.equal(await T(body.replace("F1", "ZZ")), 401);
  DB.TutConfig.push({ _id: "tallyFirma", valor: "si" }); assert.equal(await T(body, F("S")), 500);
  DB.claves = { TALLY_SIGNING_SECRET: "S" }; assert.equal(await T(body, F("S")), 200); assert.equal(await T(body, F("otra")), 401); assert.equal(await T(body), 401); assert.equal(await T(body, {}, "?k=CK"), 200); assert.equal(await T(body, {}, "?k=no"), 401);
});
