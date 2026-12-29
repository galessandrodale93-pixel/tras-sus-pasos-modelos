// Campus: «Mis TP». El alumno ve sus trabajos prácticos ya corregidos, con la devolución.
// GET con x-habitat-auth. Solo lo del propio alumno (por el email de su cuenta), y solo cuando el equipo lo marcó «Corregido».
import type { APIRoute } from "astro";
import { emailDe, json, q } from "../../lib/profe";

export const GET: APIRoute = async ({ request }) => {
  try {
    const me = await emailDe(request);
    if (!me.email) return json({ ok: false }, 401);
    const al = (await q("TutAlumnos").eq("email", me.email).limit(1).find()).items[0] as { _id: string; activo?: boolean } | undefined;
    if (!al || al.activo === false) return json({ ok: true, tps: [] });
    const ev = (await q("TutEvaluaciones").eq("alumnoId", al._id).limit(200).find()).items as Record<string, unknown>[];
    const tps = ev.filter((e) => /^TP/.test(String(e.item || "")) && e.corregido === true && e.archivo && !e.anulada)
      .sort((a, b) => String(b.corregidoEl || "").localeCompare(String(a.corregidoEl || "")))
      .map((e) => ({ programa: String(e.programa || ""), item: String(e.item), fecha: String(e.fecha || ""), corregidoEl: String(e.corregidoEl || ""), devolucion: String(e.devolucion || ""), archivo: String(e.archivo) }));
    return json({ ok: true, tps });
  } catch (e) {
    console.error("tp", e);
    return json({ ok: false }, 500);
  }
};
