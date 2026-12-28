// Clases 2027 (solo la dirección).
// GET → clases, quién revisó cada una y el plazo · POST { op: ok | cambio | editar | permutar | fecha | turno }
import type { APIRoute } from "astro";
import { emailDe, json, s } from "../../lib/profe";
import { q } from "../../lib/sem";
import { clase, desvota, esEncuentro, guarda, guardaTurno, panel, pasaA, PUESTOS, permuta, sello, seMueve, seRevisa, vota, type Clase, type Dir } from "../../lib/clases27";

const NO = "Esta propuesta la ve solo la dirección.";
async function director(request: Request): Promise<Dir | null> {
  const { email } = await emailDe(request); if (!email) return null;
  const t = (await q("TutTutores").eq("email", email).limit(1).find()).items[0] as (Dir & { rol?: string }) | undefined;
  return t && t.rol === "director" ? { _id: t._id, title: t.title } : null;
}

export const GET: APIRoute = async ({ request }) => {
  try {
    const yo = await director(request); if (!yo) return json({ error: NO }, 403);
    return json(await panel(yo));
  } catch (e) { console.error("clases-2027 GET", e); return json({ error: "No pudimos cargar la propuesta." }, 500); }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const yo = await director(request); if (!yo) return json({ error: NO }, 403);
    let x: Record<string, unknown> = {}; try { x = await request.json(); } catch { /* vacío */ }
    const op = s(x.op, 20), VIEJA = "Alguien cambió esta clase recién. Ya te la mostramos al día: mirala y probá de nuevo.";
    if (op === "ok") {
      const L = (Array.isArray(x.clases) ? x.clases : []).slice(0, 60) as { id?: unknown; sello?: unknown }[]; let viejas = 0;
      if (!L.length) return json({ error: "Elegí al menos una clase." }, 400);
      for (const y of L) {
        const c = await clase(s(y.id, 60)); if (!c || !seRevisa(c)) continue;
        if (sello(c) !== String(y.sello)) { viejas++; continue; } // solo se aprueba lo que la persona está viendo
        if (x.si === false) await desvota(c, yo); else await vota(c, yo, "ok");
      }
      return json({ ok: true, aviso: viejas ? VIEJA : "", ...(await panel(yo)) });
    }
    if (op === "turno") {
      const mal = await guardaTurno(s(x.id, 60), String(x.sello), Object.fromEntries(PUESTOS.map((p) => [p, s(x[p], 60)])), yo);
      return mal ? json({ error: mal, ...(await panel(yo)) }, 409) : json({ ok: true, ...(await panel(yo)) });
    }
    const c = await clase(s(x.id, 60)); if (!c) return json({ error: "No encontramos esa clase." }, 404);
    if (sello(c) !== String(x.sello)) return json({ error: VIEJA, ...(await panel(yo)) }, 409);
    if (op === "cambio") {
      const t = s(x.comentario, 600); if (!t) return json({ error: "Contá qué cambiarías." }, 400);
      if (!seRevisa(c)) return json({ error: "Esta fecha no lleva revisión." }, 400);
      await vota(c, yo, "cambio", t);
    } else if (op === "editar") {
      const title = s(x.title, 160), profe = s(x.profe, 120); if (!title) return json({ error: "Falta el tema de la clase." }, 400);
      if (!seRevisa(c)) return json({ error: "Esta fecha no lleva profe." }, 400);
      if (title === c.title && profe === (c.profe || "")) return json({ error: "No cambiaste nada." }, 400);
      const que = [profe !== (c.profe || "") ? `profe: ${c.profe || "sin definir"} → ${profe || "sin definir"}` : "", title !== c.title ? `tema: antes «${c.title}»` : ""].filter(Boolean).join(" · ");
      const n: Clase = await guarda({ ...c, title, profe, yaDio: profe === c.profe && title === c.title ? c.yaDio : "" }, yo, que);
      await vota(n, yo, "ok"); // quien la cambia, la aprueba
    } else if (op === "permutar") {
      const b = await clase(s(x.con, 60)); if (!b || b._id === c._id || b.programa !== c.programa || !seMueve(c) || !seMueve(b)) return json({ error: "Elegí otra fecha del mismo programa." }, 400);
      await permuta(c, b, yo);
    } else if (op === "fecha") {
      if (!esEncuentro(c)) return json({ error: "Las clases se intercambian con otra fecha." }, 400);
      const mal = await pasaA(c, s(x.fecha, 10), yo); if (mal) return json({ error: mal }, 400);
    } else return json({ error: "No entendimos el pedido." }, 400);
    return json({ ok: true, ...(await panel(yo)) });
  } catch (e) { console.error("clases-2027 POST", e); return json({ error: "No se guardó. Probá de nuevo." }, 500); }
};
