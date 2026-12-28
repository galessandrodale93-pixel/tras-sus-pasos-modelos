// Capacitación del equipo. GET → módulos y encuentros · POST { op: pasos | estado | ver }
// La edita la dirección y, en su módulo, quien lo enseña.
import type { APIRoute } from "astro";
import { emailDe, json, s } from "../../lib/profe";
import { aprendices, BLOQUES, carga, ESTADOS, guarda, quienEs, uno, VISTAS } from "../../lib/capacita";

const NO = "La capacitación todavía se está armando. Cuando esté lista, la vas a ver acá.";
export const GET: APIRoute = async ({ request }) => {
  try {
    const yo = await quienEs((await emailDe(request)).email || ""); if (!yo) return json({ error: "Esta página es del equipo de Habitat." }, 403);
    const r = await carga(yo); return r ? json(r) : json({ error: NO }, 403);
  } catch (e) { console.error("capacitacion GET", e); return json({ error: "No pudimos cargar la capacitación." }, 500); }
};
export const POST: APIRoute = async ({ request }) => {
  try {
    const yo = await quienEs((await emailDe(request)).email || ""); if (!yo || !(await carga(yo))) return json({ error: NO }, 403);
    let x: Record<string, unknown> = {}; try { x = await request.json(); } catch { /* vacío */ }
    if (x.op === "ver") {
      if (!yo.dir) return json({ error: "Eso lo decide la dirección." }, 403);
      const v = s(x.ver, 20); if (!VISTAS.includes(v)) return json({ error: "Elegí quién la ve." }, 400);
      await guarda({ _id: "config", tipo: "config", title: "Quién la ve", resumen: v }); return json({ ok: true, ...(await carga(yo)) });
    }
    const m = await uno(s(x.id, 40)); if (!m || m.tipo !== "modulo") return json({ error: "No encontramos ese servicio." }, 404);
    if (!yo.dir && m.guiaId !== yo.id) return json({ error: "Esto lo cambia quien enseña este servicio." }, 403);
    const firma = yo.nombre.split(/[\s(]+/)[0];
    if (x.op === "pasos") {
      const b = s(x.bloque, 20) as (typeof BLOQUES)[number]; if (!BLOQUES.includes(b)) return json({ error: "Elegí qué parte cambiar." }, 400);
      if (String(x.antes ?? "") !== (m[b] || "")) return json({ error: "Alguien lo cambió recién. Ya te lo mostramos al día.", ...(await carga(yo)) }, 409);
      m[b] = String(x.texto || "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 40).join("\n").slice(0, 6000);
      m.ultimo = `${firma} actualizó los pasos`;
    } else if (x.op === "estado") {
      const L = aprendices(m), a = L.find((y) => y.id === s(x.quien, 60)), e = Number(x.e); if (!a || !Number.isInteger(e) || e < 0 || e >= ESTADOS.length) return json({ error: "Elegí a quién marcar." }, 400);
      a.e = e; m.aprende = JSON.stringify(L); m.ultimo = `${firma} · ${a.n}: ${ESTADOS[e].toLowerCase()}`;
    } else return json({ error: "No entendimos el pedido." }, 400);
    await guarda(m); return json({ ok: true, ...(await carga(yo)) });
  } catch (e) { console.error("capacitacion POST", e); return json({ error: "No se guardó. Probá de nuevo." }, 500); }
};
