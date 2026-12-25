// Panel de Inscripciones (solo tutores y dirección: quienes están en TutTutores).
// GET        → personas, reuniones, horarios y etapas     GET ?p=<id> → actividad de una persona
import type { APIRoute } from "astro";
import { ETAPAS, PASOS, PROGRAMAS, MODALIDADES, ix, nombrePaso, q, todos, uno, limpio, s, guardar, insertar, quitar, nuevoId, esMail, ahora, anotar, mover, bloques, reservar, cuando, type Persona, type Reunion, type Horario, type Tutor } from "../../lib/ins";

import { clave as claveWsp } from "../../lib/wsp";
import { correoEquipo } from "../../lib/cuenta";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const NO = "Este panel es solo para los tutores de Habitat.";
const CAMPOS: [keyof Persona, number][] = [["telefono", 40], ["pais", 60], ["provincia", 80], ["ciudad", 80], ["edad", 3], ["iglesia", 120], ["pastor", 120], ["autorizacion", 20], ["sirve", 20], ["area", 120], ["motivo", 1500], ["conocio", 120], ["programa", 60], ["modalidad", 30]];
const TIPOS = ["nota", "llamada", "whatsapp", "mail"];

async function who(request: Request): Promise<Tutor | null> {
  const token = request.headers.get("x-habitat-auth"); if (!token) return null;
  const mr = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: token } });
  if (!mr.ok) return null;
  const email = correoEquipo((await mr.json()).member);
  return email ? ((await q("TutTutores").eq("email", email).limit(1).find()).items[0] as unknown as Tutor) || null : null;
}
const sinClave = (p: Persona) => limpio(p);

async function crearAlumno(p: Persona) {
  if (p.email) { const ya = (await q("TutAlumnos").eq("email", p.email).limit(1).find()).items[0] as { _id: string } | undefined; if (ya) return ya._id; }
  const base = p.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "alumno";
  let id = base; for (let i = 2; await uno("TutAlumnos", id); i++) id = base + "-" + i;
  const t = p.responsable ? await uno<Tutor>("TutTutores", p.responsable) : undefined;
  await insertar("TutAlumnos", { _id: id, title: p.title, carreras: String(p.programa || "").replace(/^Carrera de /, ""), modalidad: p.modalidad || "", tutores: t?.pareja || "", ciudad: p.ciudad || "", email: p.email || "", telefono: p.telefono || "", cumple: "", notas: "", activo: true, formaPago: "", matricula: false });
  return id;
}

export const GET: APIRoute = async ({ request, url }) => {
  try {
    const me = await who(request); if (!me) return json({ error: NO }, 403);
    const pid = url.searchParams.get("p");
    if (pid) return json({ actividad: ((await q("InsActividad").eq("personaId", pid).descending("fecha").limit(200).find()).items).map(limpio) });
    const [ps, rs, hs, ts, ab, wsp] = await Promise.all([todos<Persona>("InsPersonas"), todos<Reunion>("InsReuniones"), todos<Horario>("InsHorarios"), todos<Tutor>("TutTutores"), uno<{ valor?: string }>("TutConfig", "insAbierta"), claveWsp()]);
    return json({
      me: { _id: me._id, title: me.title, pagos: !!me.pagos, director: me.rol === "director" }, etapas: ETAPAS, programas: PROGRAMAS, modalidades: MODALIDADES, abierta: ab?.valor === "si", whatsapp: !!wsp,
      personas: ps.map(sinClave), reuniones: rs.map(limpio), horarios: hs.map((h) => ({ _id: h._id, link: h.link || "", bloques: bloques(h) })), tutores: ts.map((t) => ({ _id: t._id, title: t.title })),
    });
  } catch (e) { console.error("inscripciones GET", e); return json({ error: "No pudimos cargar el panel." }, 500); }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const me = await who(request); if (!me) return json({ error: NO }, 403);
    let x: Record<string, unknown> = {}; try { x = await request.json(); } catch { /* vacío */ }
    const por = me.title || "", op = s(x.op, 20);
    if (op === "horario") {
      const link = s(x.link, 300); if (link && !/^https:\/\//.test(link)) return json({ error: "El link tiene que empezar con https://" }, 400);
      const h: Horario = { _id: me._id, title: por, link, datos: JSON.stringify(x.bloques || []).slice(0, 4000) };
      h.datos = JSON.stringify(bloques(h).slice(0, 40)); await guardar("InsHorarios", h as unknown as Record<string, unknown>);
      return json({ ok: true, horario: { _id: h._id, link, bloques: bloques(h) } });
    }
    if (op === "abrir") {
      if (me.rol !== "director") return json({ error: "Abrir o cerrar inscripciones le toca a la dirección." }, 403);
      await guardar("TutConfig", { _id: "insAbierta", title: "Inscripciones abiertas en la web", valor: x.si ? "si" : "no" }); return json({ ok: true, abierta: !!x.si });
    }
    const id = s(x.id, 60); let p = id ? await uno<Persona>("InsPersonas", id) : undefined;
    if (id && !p) return json({ error: "Esa inscripción ya no está. Recargá la página." }, 404);
    if (op === "persona") {
      const title = s(x.title, 120), email = s(x.email, 160).toLowerCase();
      if (!title) return json({ error: "Poné el nombre." }, 400);
      if (email && !esMail(email)) return json({ error: "Revisá el email." }, 400);
      const nueva = !p, f = ahora();
      const it: Persona = p ? limpio(p) : { _id: nuevoId(), title, paso: "nuevo", pasoDesde: f, historia: JSON.stringify([{ p: "nuevo", f }]), estado: "activo", alta: f, origen: "Cargada por " + por, clave: nuevoId().replace(/-/g, ""), responsable: me._id, ultima: f };
      it.title = title; it.email = email; for (const [k, m] of CAMPOS) if (x[k] !== undefined) (it as Record<string, unknown>)[k] = s(x[k], m);
      await guardar("InsPersonas", it as unknown as Record<string, unknown>);
      if (nueva) await anotar(it._id, "etapa", "Se cargó la inscripción", por);
      return json({ ok: true, persona: sinClave(it) });
    }
    if (!p) return json({ error: "Falta la persona." }, 400);
    p = limpio(p);
    const fin = async (extra: Record<string, unknown> = {}) => { await guardar("InsPersonas", p as unknown as Record<string, unknown>); return json({ ok: true, persona: sinClave(p as Persona), ...extra }); };
    switch (op) {
      case "paso": {
        const a = s(x.paso, 20); if (!PASOS.includes(a)) return json({ error: "Ese paso no existe." }, 400);
        const pag = ix("pagado");
        if (ix(a) >= pag && ix(p.paso) < pag && !me.pagos) return json({ error: "El pago lo confirma Raquel. Cuando lo marque, seguís vos." }, 403);
        let aviso = "";
        if (ix(a) >= ix("ingreso") && !p.alumnoId) { p.alumnoId = await crearAlumno(p); aviso = "Ya figura en el Panel de tutores."; }
        p = mover(p, a); await anotar(p._id, "etapa", "Pasó a " + nombrePaso(a), por);
        return fin({ aviso });
      }
      case "cerrar": p.estado = "cerrado"; p.cierre = s(x.cierre, 120) || "Sin motivo"; p.prox = ""; p.proxTxt = ""; p.ultima = ahora(); await anotar(p._id, "etapa", "Se cerró: " + p.cierre, por); return fin();
      case "reabrir": p.estado = "activo"; p.cierre = ""; p.ultima = ahora(); await anotar(p._id, "etapa", "Se retomó", por); return fin();
      case "nota": {
        const t = s(x.texto, 2000), tipo = TIPOS.includes(s(x.tipo)) ? s(x.tipo) : "nota"; if (!t) return json({ error: "Escribí algo." }, 400);
        await anotar(p._id, tipo, t, por); p.ultima = ahora();
        if (x.contacto && p.paso === "nuevo") { p = mover(p, "contactado"); await anotar(p._id, "etapa", "Pasó a Contactado", por); }
        return fin();
      }
      case "tarea": p.prox = /^\d{4}-\d{2}-\d{2}$/.test(s(x.prox)) ? s(x.prox) : ""; p.proxTxt = p.prox ? s(x.proxTxt, 200) : ""; return fin();
      case "responsable": { const t = await uno<Tutor>("TutTutores", s(x.tutor, 60)); if (!t) return json({ error: "Elegí un tutor." }, 400); p.responsable = t._id; await anotar(p._id, "etapa", "Acompaña " + t.title, por); return fin(); }
      case "reunion": {
        const t = await uno<Tutor>("TutTutores", s(x.tutor, 60)), i = new Date(s(x.inicio, 40)); if (!t || isNaN(+i)) return json({ error: "Elegí día, hora y quién la hace." }, 400);
        const h = await uno<Horario>("InsHorarios", t._id); let r: Reunion;
        try { r = await reservar(p, t._id, i.toISOString(), h?.link || ""); } catch { return json({ error: (t.title || "Ese tutor") + " ya tiene una videollamada a esa hora." }, 409); }
        p.responsable = t._id; if (ix(p.paso) < ix("agendada")) p = mover(p, "agendada"); p.ultima = ahora();
        await anotar(p._id, "reunion", "Videollamada el " + cuando(r.inicio) + " con " + t.title, por);
        return fin({ reunion: r });
      }
      case "sinReunion": {
        const rs = (await q("InsReuniones").eq("personaId", p._id).limit(50).find()).items as unknown as Reunion[];
        for (const r of rs) if (r.inicio > ahora()) await quitar("InsReuniones", r._id);
        if (p.paso === "agendada") p = mover(p, "agendar"); await anotar(p._id, "reunion", "Se canceló la videollamada", por); return fin({ sinReunion: true });
      }
      case "borrar": {
        if (me.rol !== "director") return json({ error: "Borrar definitivamente le toca a la dirección." }, 403);
        for (const c of ["InsActividad", "InsReuniones"]) for (const it of (await q(c).eq("personaId", p._id).limit(1000).find()).items) await quitar(c, it._id as string);
        await quitar("InsPersonas", p._id); return json({ ok: true, borrada: p._id });
      }
    }
    return json({ error: "Acción desconocida." }, 400);
  } catch (e) { console.error("inscripciones POST", e); return json({ error: "No se guardó. Probá de nuevo." }, 500); }
};
