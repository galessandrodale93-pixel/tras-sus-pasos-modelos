// Inscripción pública (inscribirme.html). Mientras TutConfig «insAbierta» no sea "si", no recibe datos nuevos.
// GET → si está abierta y qué programas hay     GET ?t=<clave> → la propia inscripción y los horarios libres
import type { APIRoute } from "astro";
import { PROGRAMAS, MODALIDADES, ix, q, todos, uno, limpio, s, guardar, insertar, nuevoId, esMail, ahora, anotar, mover, libres, reservar, cuando, mail, type Persona, type Reunion, type Horario, type Tutor } from "../../lib/ins";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const TOPE_DIA = 150;
const abierta = async () => (await uno<{ valor?: string }>("TutConfig", "insAbierta"))?.valor === "si";
async function porClave(t: string) { return /^[a-f0-9]{32}$/.test(t) ? ((await q("InsPersonas").eq("clave", t).limit(1).find()).items[0] as unknown as Persona | undefined) : undefined; }
const proximas = async () => (await q("InsReuniones").ge("inicio", ahora()).limit(1000).find()).items as unknown as Reunion[];
async function vista(p: Persona) {
  const rs = await proximas(), r = rs.find((x) => x.personaId === p._id);
  const puede = p.estado !== "cerrado" && ix(p.paso) < ix("hecha");
  const t = r ? await uno<Tutor>("TutTutores", r.tutorId) : undefined;
  return { nombre: p.title.split(" ")[0], programa: p.programa, reunion: r ? { inicio: r.inicio, link: r.link || "", con: String(t?.title || "").split(" ")[0] } : null, turnos: puede ? Object.keys(libres(await todos<Horario>("InsHorarios"), rs)).sort() : [] };
}

export const GET: APIRoute = async ({ url }) => {
  try {
    const t = url.searchParams.get("t");
    if (t) { const p = await porClave(t); return p ? json(await vista(p)) : json({ error: "No encontramos tu inscripción." }, 404); }
    return json({ abierta: await abierta(), programas: PROGRAMAS, modalidades: MODALIDADES });
  } catch (e) { console.error("inscribirse GET", e); return json({ error: "Probá de nuevo en un momento." }, 500); }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    let x: Record<string, unknown> = {}; try { x = await request.json(); } catch { /* vacío */ }
    if (x.op === "agendar") {
      let p = await porClave(s(x.t, 40)); if (!p) return json({ error: "No encontramos tu inscripción." }, 404);
      if (p.estado === "cerrado" || ix(p.paso) >= ix("hecha")) return json({ error: "Escribinos por WhatsApp y lo coordinamos." }, 400);
      p = limpio(p); const hs = await todos<Horario>("InsHorarios"), rs = await proximas(), i = new Date(s(x.inicio, 40));
      const pueden = isNaN(+i) ? [] : libres(hs, rs)[i.toISOString()] || [];
      const carga = (id: string) => rs.filter((r) => r.tutorId === id).length;
      pueden.sort((a, b) => (b === p!.responsable ? 1 : 0) - (a === p!.responsable ? 1 : 0) || carga(a) - carga(b));
      for (const tid of pueden) {
        const h = hs.find((y) => y._id === tid); let r: Reunion;
        try { r = await reservar(p, tid, i.toISOString(), h?.link || ""); } catch { continue; }
        p.responsable = tid; if (ix(p.paso) < ix("agendada")) p = mover(p, "agendada"); p.ultima = ahora();
        await guardar("InsPersonas", p as unknown as Record<string, unknown>);
        await anotar(p._id, "reunion", "Eligió videollamada el " + cuando(r.inicio), "Desde la web");
        const t = await uno<Tutor>("TutTutores", tid), link = "https://www.habitat-cfm.org/inscribirme.html#" + p.clave;
        await Promise.all([
          mail(p.email || "", "Tu videollamada con Habitat 🙌🏽", "¡Te esperamos, " + p.title.split(" ")[0] + "!", ["Tu videollamada es el " + cuando(r.inicio) + " (hora de Argentina).", "Dura unos 30 minutos. Es para conocernos, contarte cómo es la cursada y responder tus preguntas."], ["Ver mi videollamada", link]),
          mail(t?.email || "", "Nueva videollamada: " + p.title, "Tenés una videollamada", [p.title + " eligió el " + cuando(r.inicio) + ".", "Programa: " + (p.programa || "a definir") + "."], ["Abrir su ficha", "https://www.habitat-cfm.org/inscripciones.html#p=" + p._id]),
        ]);
        return json({ ok: true, ...(await vista(p)) });
      }
      return json({ error: "Ese horario se acaba de ocupar. Elegí otro.", ...(await vista(p)) }, 409);
    }
    if (!(await abierta())) return json({ error: "Las inscripciones todavía están cerradas." }, 403);
    if (s(x.web)) return json({ ok: true }); // casilla trampa para robots
    const nombre = s(x.nombre, 60), apellido = s(x.apellido, 60), email = s(x.email, 160).toLowerCase(), telefono = s(x.telefono, 40), programa = s(x.programa, 60);
    if (!nombre || !apellido) return json({ error: "Completá tu nombre y apellido." }, 400);
    if (!esMail(email)) return json({ error: "Revisá tu email." }, 400);
    if (telefono.replace(/\D/g, "").length < 8) return json({ error: "Revisá tu WhatsApp, con código de área." }, 400);
    if (!PROGRAMAS.includes(programa)) return json({ error: "Elegí un programa." }, 400);
    if (!x.acepto) return json({ error: "Falta aceptar que te contactemos." }, 400);
    if ((await q("InsPersonas").ge("alta", new Date(Date.now() - 864e5).toISOString()).count()) >= TOPE_DIA) return json({ error: "Recibimos muchas inscripciones hoy. Probá mañana o escribinos por WhatsApp." }, 429);
    const f = ahora(), p: Persona = {
      _id: nuevoId(), clave: nuevoId().replace(/-/g, ""), title: nombre + " " + apellido, email, telefono, programa, modalidad: MODALIDADES.includes(s(x.modalidad)) ? s(x.modalidad) : "",
      pais: s(x.pais, 60), provincia: s(x.provincia, 80), ciudad: s(x.ciudad, 80), edad: s(x.edad, 3), iglesia: s(x.iglesia, 120), pastor: s(x.pastor, 120), autorizacion: s(x.autorizacion, 20), sirve: s(x.sirve, 20), area: s(x.area, 120), motivo: s(x.motivo, 1500), conocio: s(x.conocio, 120),
      paso: "nuevo", pasoDesde: f, historia: JSON.stringify([{ p: "nuevo", f }]), estado: "activo", alta: f, ultima: f, origen: s(x.origen, 60) || "Web", responsable: "",
    };
    await insertar("InsPersonas", p as unknown as Record<string, unknown>); await anotar(p._id, "etapa", "Completó el formulario", "Desde la web");
    await mail(email, "Recibimos tu inscripción 🙌🏽", "¡Qué alegría, " + nombre + "!", ["Recibimos tu inscripción a " + programa + ".", "El próximo paso es una videollamada de 30 minutos para conocernos. Elegí el horario que te quede bien."], ["Elegir horario", "https://www.habitat-cfm.org/inscribirme.html#" + p.clave]);
    return json({ ok: true, t: p.clave, ...(await vista(p)) });
  } catch (e) { console.error("inscribirse POST", e); return json({ error: "No se guardó. Probá de nuevo." }, 500); }
};
