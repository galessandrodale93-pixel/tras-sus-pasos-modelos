// Panel del tutor (reemplaza al Excel de seguimiento).
// Solo entran los miembros cuyo email está en la colección TutTutores.
// Quién ve y cambia cada dato lo decide lib/permisos.ts, con la tabla que aprobó la dirección. Acá no se inventan permisos.
import type { APIRoute } from "astro";
import { auth, httpClient } from "@wix/essentials";
import { items } from "@wix/data";
import { pagosTutor } from "../../lib/fin";
import { materialYa } from "../../lib/material";
import { correoEquipo } from "../../lib/cuenta";
import { campusDe } from "../../lib/jugador";
import { idLibre } from "../../lib/ids";
import { progsDe } from "../../lib/vol";
import { esAutor, esSuyo, fichaDe, medianas, puede, todo, vistaPanel, type Dato } from "../../lib/permisos";

const q = auth.elevate(items.query);
const save = auth.elevate(items.save);
const ins = auth.elevate(items.insert);
const rem = auth.elevate(items.remove);
const fetchAuth = auth.elevate(httpClient.fetchWithAuth);

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Habitat-Auth, Authorization",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const s = (v: unknown, max = 300) => (typeof v === "string" ? v : v == null ? "" : String(v)).replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, max);
const b = (v: unknown) => v === true || v === "true" || v === 1;
const asc = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
const DATE = /^\d{4}-\d{2}-\d{2}$/, MES = /^\d{4}-\d{2}$/, ID = /^[a-z0-9-]{2,80}$/;

type Tutor = { _id: string; title?: string; email?: string; pareja?: string; rol?: string; lista?: boolean; pagos?: boolean; org?: boolean; gastos?: boolean };

async function all(col: string) {
  const out: Record<string, unknown>[] = [];
  let r = await q(col).limit(1000).find();
  out.push(...(r.items as Record<string, unknown>[]));
  while (r.hasNext()) { r = await r.next(); out.push(...(r.items as Record<string, unknown>[])); }
  return out.map(({ _createdDate, _updatedDate, _owner, ...x }) => x);
}

async function who(request: Request): Promise<Tutor | null> {
  const token = request.headers.get("x-habitat-auth") || request.headers.get("authorization");
  if (!token) return null;
  const mr = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: token } });
  if (!mr.ok) return null;
  const m = (await mr.json()).member || {};
  const email = correoEquipo(m);
  if (!email) return null;
  const r = await q("TutTutores").eq("email", email).limit(1).find();
  const t = r.items[0] as Tutor | undefined;
  if (!t) return null;
  const rol = t.rol === "pagos" ? "tutor" : t.rol || "tutor";
  return { ...t, rol, pagos: !!t.pagos || t.rol === "pagos", lista: !!t.lista || rol === "director", org: !!t.org, gastos: !!t.gastos };
}

const khPub = (j: Record<string, unknown>) => ({ ...j, campus: campusDe(j.campus) });

export const OPTIONS: APIRoute = async () => new Response(null, { status: 204, headers: CORS });

export const GET: APIRoute = async ({ request }) => {
  try {
    const me = await who(request);
    if (!me) return json({ error: "Tu cuenta no tiene acceso al panel de tutores." }, 403);
    const [alumnos, asistencia, pagosV, evaluaciones, grupo, seguimientos, tutores, mesa, tally, voluntarios, turnos, clases, plan, fplanes, fcobros, vevent, ev] = await Promise.all(
      ["TutAlumnos", "TutAsistencia", "TutPagos", "TutEvaluaciones", "TutGrupo", "TutSeguimientos", "TutTutores", "TutMesa", "TutTally", "VolVoluntarios", "VolTurnos", "TutClases", "TutPlan", "FinPlanes", "FinCobros", "VolEventos"].map(all)
        .concat([q("CampusEventos").ge("inicio", new Date(Date.now() - 120 * 864e5)).ascending("inicio").limit(500).find().then((r) => r.items)]),
    );
    // si ya hay cobros en Finanzas, los pagos salen de ahí (mismas reglas del Excel de Raquel)
    const fin = fcobros.length > 0, hoyMes = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 7);
    const pagos = (fin ? pagosTutor(fplanes as never, fcobros as never, hoyMes) : pagosV) as { alumnoId: string; mes: string; pagado: boolean }[];
    const sinDueno = (L: unknown[]) => (L as Record<string, unknown>[]).map(({ _createdDate, _updatedDate, _owner, ...x }) => x);
    // Kids & Hero: el progreso de cada personaje, para acompañarlos y afirmarlos
    const jugadores = (await all("KhJugadores").catch(() => [])).map((j) => { const { socio, campus, ...r } = j as Record<string, unknown>; return { ...r, campus: campusDe(campus) }; });
    const materiales = (await all("ProfMaterial")).map((m) => ({ _id: m._id, claseId: m.claseId, title: m.title, url: m.url, mime: m.mime, para: m.para || "alumnos", avisado: m.avisado || "" }));
    return json({
      me, fin, ...vistaPanel(me, { alumnos, asistencia, pagos, evaluaciones, grupo, seguimientos, mesa, tally, tutores, voluntarios, jugadores, materiales }, hoyMes),
      med: medianas(alumnos, evaluaciones, progsDe), eventos_servicio: vevent, turnos, clases, plan, eventos: sinDueno(ev),
    });
  } catch (e) {
    console.error("tutor GET", e);
    return json({ error: "No pudimos cargar el panel." }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const me = await who(request);
    if (!me) return json({ error: "Tu cuenta no tiene acceso al panel de tutores." }, 403);
    let x: Record<string, unknown> = {};
    try { x = await request.json(); } catch { /* vacío */ }
    const por = me.title || me.email || "";
    const alu = s(x.alumnoId, 80);
    const needAlu = () => { if (!ID.test(alu)) throw new Error("alumno"); };
    const uno = async (col: string, id: string) => (id ? ((await q(col).eq("_id", id).limit(1).find()).items[0] as Record<string, unknown> | undefined) : undefined);
    // Antes de tocar algo de un alumno: ¿es de los que acompaña?
    const dejame = async (dato: Dato) => { needAlu(); if (me.rol === "director") return; const a = await uno("TutAlumnos", alu); if (!a) throw new Error("alumno"); if (!puede(me, dato, a)) throw new Error("ajeno"); };
    // Lo que se borra o se reescribe queda guardado, con quién y cuándo. Si el registro falla, el cambio no se hace.
    const anota = async (que: string, col: string, antes?: Record<string, unknown>) => { if (antes) await ins("EquipoRegistro", { title: que, quien: por, cuando: new Date().toISOString(), coleccion: col, fichaId: String(antes._id || ""), antes: JSON.stringify(antes).slice(0, 60000) }); };
    switch (x.op) {
      case "asis": {
        if (!me.lista) return json({ error: "La lista la pasa quien tenga ese permiso (por ahora, Raquel). Pedíselo a la dirección." }, 403);
        needAlu(); const f = s(x.fecha, 10); if (!DATE.test(f)) return json({ error: "fecha" }, 400);
        const est = s(x.estado, 1);
        if (!est) { await rem("TutAsistencia", alu + "|" + f).catch(() => null); return json({ ok: true }); }
        if (!/^[PZVAJ]$/.test(est)) return json({ error: "estado" }, 400);
        const it = { _id: alu + "|" + f, alumnoId: alu, fecha: f, estado: est, tarde: b(x.tarde), temprano: b(x.temprano), mesa: b(x.mesa), por };
        await save("TutAsistencia", it); return json({ ok: true, item: it });
      }
      case "pago": {
        if (!me.pagos) return json({ error: "Los pagos los marca solo la encargada de pagos." }, 403);
        if ((await q("FinCobros").limit(1).find()).items.length) return json({ error: "Los pagos ahora se cargan en Finanzas." }, 409);
        needAlu(); const m = s(x.mes, 7); if (!MES.test(m)) return json({ error: "mes" }, 400);
        const it = { _id: alu + "|" + m, alumnoId: alu, mes: m, pagado: b(x.pagado), por };
        await save("TutPagos", it); return json({ ok: true, item: it });
      }
      case "tp": { // corregir un TP: devolución del equipo y si ya quedó corregido
        const ya = await uno("TutEvaluaciones", s(x.id, 200));
        if (!ya || ya.alumnoId !== alu || !/^TP/.test(String(ya.item || "")) || !ya.archivo) return json({ error: "Esa entrega ya no está. Recargá la página." }, 404);
        await dejame("examenes"); const si = b(x.corregido);
        const it = { ...ya, _id: String(ya._id), devolucion: s(x.devolucion, 4000), corregido: si, corregidoPor: si ? por : "", corregidoEl: si ? new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10) : "" };
        await save("TutEvaluaciones", it); return json({ ok: true, item: it });
      }
      case "eval": {
        await dejame("examenes"); const pg = s(x.programa, 40), item = s(x.item, 40); if (!pg || !item) return json({ error: "item" }, 400);
        const _id = alu + "|" + asc(pg) + "|" + asc(item);
        // Si tiene un PDF, marcar o desmarcar nunca lo borra.
        const ya = await uno("TutEvaluaciones", _id);
        if (ya?.archivo) { const it = { ...ya, _id, ok: b(x.ok), por }; await save("TutEvaluaciones", it); return json({ ok: true, item: it }); }
        if (!b(x.ok)) { await rem("TutEvaluaciones", _id).catch(() => null); return json({ ok: true }); }
        const it = { _id, alumnoId: alu, programa: pg, item, ok: true, por };
        await save("TutEvaluaciones", it); return json({ ok: true, item: it });
      }
      case "grupo": {
        await dejame("pastoral"); const w = s(x.semana, 10); if (!DATE.test(w)) return json({ error: "semana" }, 400);
        const n = s(x.nivel, 10);
        if (!n) { await rem("TutGrupo", alu + "|" + w).catch(() => null); return json({ ok: true }); }
        if (!/^(activo|poco|nada)$/.test(n)) return json({ error: "nivel" }, 400);
        const it = { _id: alu + "|" + w, alumnoId: alu, semana: w, nivel: n, por };
        await save("TutGrupo", it); return json({ ok: true, item: it });
      }
      case "seg": {
        await dejame("pastoral"); const f = s(x.fecha, 10) || new Date().toISOString().slice(0, 10); if (!DATE.test(f)) return json({ error: "fecha" }, 400);
        const nota = s(x.nota, 2000); if (!nota) return json({ error: "Escribí qué hablaron." }, 400);
        const data = { alumnoId: alu, fecha: f, tutor: por, motivo: s(x.motivo, 60) || "Seguimiento", nota, respondio: b(x.respondio) };
        if (x.id) {
          const cur = await uno("TutSeguimientos", s(x.id, 120)); if (!cur || cur.alumnoId !== alu) return json({ error: "Esa nota ya no está." }, 404);
          if (!esAutor(me, cur)) return json({ error: "Cada nota la corrige quien la escribió o la dirección." }, 403);
          await anota("Corrigió un seguimiento", "TutSeguimientos", cur);
          const it = { _id: String(cur._id), ...data, tutor: cur.tutor || por }; await save("TutSeguimientos", it); return json({ ok: true, item: it });
        }
        const r = await ins("TutSeguimientos", data); return json({ ok: true, item: r });
      }
      case "seg-del": {
        const cur = await uno("TutSeguimientos", s(x.id, 120)); if (!cur) return json({ ok: true });
        if (!esAutor(me, cur)) return json({ error: "Cada nota la borra quien la escribió o la dirección." }, 403);
        await anota("Borró un seguimiento", "TutSeguimientos", cur); await rem("TutSeguimientos", String(cur._id)); return json({ ok: true });
      }
      case "kh-jug": {
        // datos que carga el equipo sobre un jugador de Kids & Hero: pareja de tutores (quien organiza), WhatsApp de la familia y una nota
        const id = s(x.id, 60); if (!/^[a-zA-Z0-9-]{8,60}$/.test(id)) return json({ error: "jugador" }, 400);
        const cur = (await q("KhJugadores").eq("_id", id).limit(1).find()).items[0] as Record<string, unknown> | undefined;
        if (!cur) return json({ error: "No encontramos ese jugador." }, 404);
        if (!puede(me, "familias", cur)) return json({ error: "A ese jugador lo acompaña otra persona." }, 403);
        const it: Record<string, unknown> = { ...cur };
        if ("tutores" in x) { if (!(me.rol === "director" || me.org)) return json({ error: "Los tutores de cada jugador los asigna quien organiza." }, 403); it.tutores = s(x.tutores, 80); }
        if ("whatsapp" in x) it.whatsapp = s(x.whatsapp, 30).replace(/[^\d+]/g, "");
        if ("contacto" in x) it.contacto = s(x.contacto, 60);
        if ("nota" in x) it.nota = s(x.nota, 1000);
        const { _createdDate, _updatedDate, _owner, socio, email, ...out } = it;
        await save("KhJugadores", { ...out, socio, email }); return json({ ok: true, item: khPub(out) });
      }
      case "kh-afirmar": {
        // el tutor le escribió por WhatsApp: queda la fecha y el logro que afirmó, así deja de aparecer en «para afirmar»
        const id = s(x.id, 60); if (!/^[a-zA-Z0-9-]{8,60}$/.test(id)) return json({ error: "jugador" }, 400);
        const cur = (await q("KhJugadores").eq("_id", id).limit(1).find()).items[0] as Record<string, unknown> | undefined;
        if (!cur) return json({ error: "No encontramos ese jugador." }, 404);
        if (!puede(me, "familias", cur)) return json({ error: "A ese jugador lo acompaña otra persona." }, 403);
        const { _createdDate, _updatedDate, _owner, ...it } = { ...cur, afirmado: new Date().toISOString(), afirmPor: por, afirmLogro: s(x.logro, 80), afirmVeces: (Number(cur.afirmVeces) || 0) + 1 } as Record<string, unknown>;
        await save("KhJugadores", it); const { socio, email, ...pub } = it; return json({ ok: true, item: khPub(pub) });
      }
      case "alumno": {
        const nuevo = !alu;
        const title = s(x.title, 120); if (!title) return json({ error: "Falta el nombre." }, 400);
        const email = s(x.email, 120).toLowerCase();
        if (nuevo && email && (await q("TutAlumnos").eq("email", email).limit(1).find()).items.length) return json({ error: "Ya hay un alumno con ese email. Buscalo en la lista." }, 409);
        const id = nuevo ? await idLibre("TutAlumnos", title, "alumno") : alu; if (!ID.test(id)) return json({ error: "nombre" }, 400);
        const cur = nuevo ? null : ((await q("TutAlumnos").eq("_id", id).limit(1).find()).items[0] as Record<string, unknown> | undefined);
        if (!nuevo && !cur) return json({ error: "No existe ese alumno." }, 404);
        // El correo es la llave de la cuenta y la dupla define quién ve al alumno: no los cambia el tutor.
        const dir = me.rol === "director", datos = todo(me, "contacto"), tut = s(x.tutores, 60);
        if (cur && !puede(me, "contacto", cur)) return json({ error: "Los datos de ese alumno los cambia quien lo acompaña o la dirección." }, 403);
        if (cur && !datos && email !== String(cur.email || "").toLowerCase()) return json({ error: "El email de un alumno lo cambia la dirección o Finanzas." }, 403);
        if (cur && !dir && tut !== String(cur.tutores || "")) return json({ error: "Los tutores de un alumno los cambia la dirección." }, 403);
        if (nuevo && !datos && !esSuyo(me, { tutores: tut })) return json({ error: "El alumno nuevo queda con tu dupla. Si es de otra, lo suma la dirección." }, 403);
        // Quien lleva las cuotas corrige contacto y forma de pago; lo pastoral de un alumno ajeno queda como estaba.
        const past = nuevo || puede(me, "pastoral", cur);
        if (cur) await anota("Cambió la ficha de un alumno", "TutAlumnos", cur);
        const it: Record<string, unknown> = {
          ...(cur || {}), _id: id, title,
          carreras: s(x.carreras, 120), modalidad: s(x.modalidad, 30), tutores: tut, ciudad: s(x.ciudad, 80),
          email, telefono: s(x.telefono, 40), ...(past ? { cumple: s(x.cumple, 10), notas: s(x.notas, 2000) } : {}),
          activo: x.activo === undefined ? true : b(x.activo),
        };
        if (me.pagos) { it.formaPago = s(x.formaPago, 40); it.matricula = b(x.matricula); }
        else if (nuevo) { it.formaPago = ""; it.matricula = false; }
        delete it._createdDate; delete it._updatedDate; delete it._owner;
        await (nuevo ? ins : save)("TutAlumnos", it); return json({ ok: true, item: fichaDe(me, it) });
      }
      case "mesa": {
        const cur = await uno("TutMesa", s(x.id, 120)); if (x.id && !cur) return x.borrar ? json({ ok: true }) : json({ error: "Esa mesa ya no está." }, 404);
        if (cur && !esAutor(me, cur)) return json({ error: "Cada mesa la corrige quien la cargó o la dirección." }, 403);
        if (cur) await anota((x.borrar ? "Borró" : "Corrigió") + " un tiempo de mesa", "TutMesa", cur);
        if (x.borrar) { await rem("TutMesa", s(x.id, 120)); return json({ ok: true }); }
        const f = s(x.fecha, 10); if (!DATE.test(f)) return json({ error: "fecha" }, 400);
        const data = { fecha: f, programa: s(x.programa, 60), tutor: s(x.tutor, 80) || por, asistentes: s(x.asistentes, 4000), temas: s(x.temas, 4000), observaciones: s(x.observaciones, 4000), por };
        if (!data.temas && !data.observaciones) return json({ error: "Contá de qué se habló o qué notaste." }, 400);
        if (x.id) { const it = { _id: s(x.id, 120), ...data }; await save("TutMesa", it); return json({ ok: true, item: it }); }
        return json({ ok: true, item: await ins("TutMesa", data) });
      }
      case "tally": {
        const id = s(x.id, 60);
        const p = (await q("TutTally").eq("_id", id).limit(1).find()).items[0] as Record<string, unknown> | undefined;
        if (!p) return json({ error: "Ya no está pendiente." }, 404);
        if (me.rol !== "director") { const a = await uno("TutAlumnos", String(p.sugerido || "")); if (!a || !puede(me, "examenes", a) || (!x.descartar && alu !== a._id)) return json({ error: "Este examen lo asigna la dirección." }, 403); }
        if (!x.descartar) {
          needAlu(); const pg = String(p.programa || ""), it = String(p.item || ""), nota = typeof p.nota === "number" ? p.nota : null;
          await save("TutEvaluaciones", { _id: alu + "|" + asc(pg) + "|" + asc(it), alumnoId: alu, programa: pg, item: it, ok: nota == null || nota >= 60, nota, fecha: p.fecha, fuente: "Tally", por, archivo: p.archivo || "" });
        }
        await rem("TutTally", id); return json({ ok: true });
      }
      case "vol": {
        if (!me.org) return json({ error: "Solo quienes organizan arman el servicio." }, 403);
        if (x.borrar) { await rem("VolVoluntarios", s(x.id, 80)); return json({ ok: true }); }
        const title = s(x.title, 80); if (!title) return json({ error: "Falta el nombre." }, 400);
        const vid = s(x.id, 80), id = vid || (await idLibre("VolVoluntarios", title, "voluntario"));
        const cur = vid ? ((await q("VolVoluntarios").eq("_id", vid).limit(1).find()).items[0] as Record<string, unknown> | undefined) : undefined;
        if (vid && !cur) return json({ error: "Ese voluntario ya no está en la lista." }, 404);
        const { _createdDate, _updatedDate, _owner, ...ya } = cur || {};
        const it = { ...ya, _id: id, title, email: s(x.email, 120).toLowerCase(), telefono: s(x.telefono, 40), disponibilidad: s(x.disponibilidad, 200), activo: x.activo === undefined ? true : b(x.activo), clave: (cur && cur.clave) || crypto.randomUUID().replace(/-/g, "").slice(0, 16) };
        await (vid ? save : ins)("VolVoluntarios", it); return json({ ok: true, item: it });
      }
      case "turno": {
        if (!me.org) return json({ error: "Solo quienes organizan arman el servicio." }, 403);
        const f = s(x.fecha, 10), t = s(x.tarea, 40), v = s(x.voluntarioId, 80);
        if (!DATE.test(f) || !t || !ID.test(v)) return json({ error: "datos" }, 400);
        const _id = f + "|" + asc(t) + "|" + v;
        if (x.borrar) { await rem("VolTurnos", _id).catch(() => null); return json({ ok: true }); }
        const it = { _id, fecha: f, tarea: t, voluntarioId: v, nota: s(x.nota, 300), avisado: "" };
        await save("VolTurnos", it); return json({ ok: true, item: it });
      }
      case "vevento": {
        if (!me.org) return json({ error: "Solo quienes organizan arman el servicio." }, 403);
        const f = s(x.fecha, 10), tipo = s(x.tipo, 20);
        if (!DATE.test(f) || !/^(zarza|mesa|selah)$/.test(tipo)) return json({ error: "Revisá la fecha." }, 400);
        const _id = tipo + "|" + f;
        if (x.borrar) {
          await rem("VolEventos", _id).catch(() => null);
          const pref = { zarza: "Zarza", mesa: "Tiempo de mesa", selah: "Selah" }[tipo] as string;
          const ts = (await q("VolTurnos").eq("fecha", f).limit(200).find()).items as { _id: string; tarea: string }[];
          for (const t of ts) if (t.tarea.startsWith(pref)) await rem("VolTurnos", t._id);
          return json({ ok: true });
        }
        const it = { _id, title: s(x.title, 120) || ({ zarza: "Zarza", mesa: "Tiempo de mesa por Zoom", selah: "Selah" } as Record<string, string>)[tipo], tipo, fecha: f, hora: /^\d{2}:\d{2}$/.test(s(x.hora, 5)) ? s(x.hora, 5) : "", lugar: s(x.lugar, 160), link: s(x.link, 400), versiculos: s(x.versiculos, 4000), nota: s(x.nota, 500) };
        await save("VolEventos", it); return json({ ok: true, item: it });
      }
      case "evento": {
        if (me.rol !== "director") return json({ error: "Solo la dirección edita el calendario." }, 403);
        if (x.borrar) { await rem("CampusEventos", s(x.id, 120)); return json({ ok: true }); }
        const ini = new Date(s(x.inicio, 40)); if (isNaN(+ini)) return json({ error: "Revisá la fecha y la hora." }, 400);
        const fin = x.fin ? new Date(s(x.fin, 40)) : null;
        const it: Record<string, unknown> = { title: s(x.title, 160) || "Habitat", tipo: s(x.tipo, 40) || "Aviso", inicio: ini, descripcion: s(x.descripcion, 2000), link: s(x.link, 400), lugar: s(x.lugar, 160), curso: s(x.curso, 120), programId: s(x.programId, 40), mesa: b(x.mesa), destacado: b(x.destacado) };
        if (fin && !isNaN(+fin)) it.fin = fin;
        if (x.id) { it._id = s(x.id, 120); await save("CampusEventos", it); return json({ ok: true, item: it }); }
        return json({ ok: true, item: await ins("CampusEventos", it) });
      }
      // material de una clase, cargado por la dirección: para los alumnos (Campus + mail) o solo para el equipo (proyectar)
      case "matSubir": {
        if (me.rol !== "director" && !me.org) return json({ error: "Solo la dirección sube material." }, 403);
        const r = await fetchAuth("https://www.wixapis.com/site-media/v1/files/generate-upload-url", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mimeType: s(x.mime, 120) || "application/octet-stream", fileName: s(x.nombre, 160) || "material" }) });
        const j = await r.json();
        if (!r.ok || !j.uploadUrl) return json({ error: "No pudimos preparar la subida." }, 500);
        return json({ ok: true, uploadUrl: j.uploadUrl });
      }
      case "material": {
        if (me.rol !== "director" && !me.org) return json({ error: "Solo la dirección sube material." }, 403);
        if (x.borrar) { await rem("ProfMaterial", s(x.id, 80)); return json({ ok: true }); }
        const cid = s(x.claseId, 80), u = s(x.url, 600);
        const cl = (await q("TutClases").eq("_id", cid).limit(1).find()).items[0] as { fecha?: string } | undefined;
        if (!cl) return json({ error: "No encontramos la clase." }, 404);
        if (!/^https:\/\//.test(u)) return json({ error: "No se subió el archivo." }, 400);
        const it = { _id: crypto.randomUUID(), title: s(x.nombre, 160) || "Material", claseId: cid, profeId: "direccion", url: u, mime: s(x.mime, 120), fecha: cl.fecha || "", para: s(x.para, 10) === "equipo" ? "equipo" : "alumnos", por: me.title || "" };
        await save("ProfMaterial", it);
        const av = it.para === "alumnos" ? await materialYa(cid, cl.fecha || "").catch((e) => { console.error("material ya", e); return null; }) : null;
        return json({ ok: true, item: it, avisados: av });
      }
      case "clase": {
        if (me.rol !== "director") return json({ error: "Solo la dirección edita el calendario de clases." }, 403);
        if (x.borrar) { await rem("TutClases", s(x.id, 80)); return json({ ok: true }); }
        const f = s(x.fecha, 10); if (!DATE.test(f)) return json({ error: "Revisá la fecha." }, 400);
        const pg = s(x.programa, 30); if (!pg) return json({ error: "Falta la carrera." }, 400);
        const it = { _id: s(x.id, 80) || asc(pg).slice(0, 3) + "-" + f, fecha: f, programa: pg, bloque: s(x.bloque, 120), title: s(x.title, 200), profe: s(x.profe, 120), tipo: s(x.tipo, 20) || "Clase", nota: s(x.nota, 500) };
        await save("TutClases", it); return json({ ok: true, item: it });
      }
      case "plan": {
        if (me.rol !== "director") return json({ error: "Solo la dirección edita el plan." }, 403);
        if (x.borrar) { await rem("TutPlan", s(x.id, 80)); return json({ ok: true }); }
        const pg = s(x.programa, 30);
        const it = { _id: s(x.id, 80) || asc(pg).slice(0, 3) + "-" + Date.now(), programa: pg, semestre: s(x.semestre, 80), title: s(x.title, 160), temas: s(x.temas, 2000), orden: Number(x.orden) || 99 };
        await save("TutPlan", it); return json({ ok: true, item: it });
      }
      case "grupo-listo": {
        const cur = (await q("TutTutores").eq("_id", me._id).limit(1).find()).items[0] as Record<string, unknown>;
        const { _createdDate, _updatedDate, _owner, ...rest } = cur;
        const it = { ...rest, grupoUlt: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10) };
        await save("TutTutores", it); return json({ ok: true, item: it });
      }
      case "tutor": {
        if (me.rol !== "director") return json({ error: "Solo los directores administran el equipo." }, 403);
        const email = s(x.email, 120).toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(email)) return json({ error: "email" }, 400);
        if (x.borrar) { await rem("TutTutores", s(x.id, 80)); return json({ ok: true }); }
        const tid = s(x.id, 80), igual = (await q("TutTutores").eq("email", email).limit(1).find()).items[0] as Tutor | undefined;
        if (igual && igual._id !== tid) return json({ error: "Ese email ya está en el equipo." }, 409);
        const cur = tid ? ((await q("TutTutores").eq("_id", tid).limit(1).find()).items[0] as Record<string, unknown> | undefined) : undefined;
        if (tid && !cur) return json({ error: "Esa persona ya no está en el equipo." }, 404);
        const { _createdDate, _updatedDate, _owner, ...ya } = cur || {};
        const it = { ...ya, _id: tid || (await idLibre("TutTutores", email, "tutor")), title: s(x.title, 80), email, pareja: s(x.pareja, 60), rol: s(x.rol, 20) === "director" ? "director" : "tutor", lista: b(x.lista), pagos: b(x.pagos), org: b(x.org), gastos: b(x.gastos) };
        await (tid ? save : ins)("TutTutores", it); return json({ ok: true, item: it });
      }
    }
    return json({ error: "op" }, 400);
  } catch (e) {
    if ((e as Error).message === "ajeno") return json({ error: "A ese alumno lo acompaña otra persona." }, 403);
    if ((e as Error).message === "alumno") return json({ error: "alumno" }, 400);
    console.error("tutor POST", e);
    return json({ error: "No pudimos guardar el cambio." }, 500);
  }
};
