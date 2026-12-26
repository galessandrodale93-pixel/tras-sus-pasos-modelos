// Ranking semanal de la biblioteca (Aprender).
// GET                        → { todos: { lista:[{p,a,n,yo}], total, gente }, yo?: { apodo, puntos }, grupo?: { nombre, lista, total, gente } }
// POST { op:"entrar", apodo } · { op:"suma", lote, dias:{ "AAAA-MM-DD": luz } } · { op:"salir" }   (con x-habitat-auth)
import type { APIRoute } from "astro";
import { ajena, frenar, json } from "../../lib/esdrasBase";
import { correoEquipo } from "../../lib/cuenta";
import { apodoLimpio, borra, gruposDe, libre, mia, pone, semana, sumar, tabla, type Fila } from "../../lib/ranking";
import { hoyAR } from "../../lib/sem";

const frena = frenar(40);
async function quien(request: Request) {
  const tk = request.headers.get("x-habitat-auth"); if (!tk) return null;
  const r = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: tk } }); if (!r.ok) return null;
  const m = (await r.json()).member; return m?.id ? { id: String(m.id), email: correoEquipo(m) } : null;
}
async function ver(yo: { id: string } | null, f?: Fila) {
  // la fila propia se agrega a mano: recién guardada, Wix puede tardar unos segundos en mostrarla en la lista
  let L = await semana(); if (yo) L = L.filter((x) => x._id !== yo.id); if (f && Number(f.puntos) > 0) L.push(f);
  const g = f ? String(f.grupos || "").split("|").filter(Boolean)[0] : "";
  return { todos: tabla(L, yo?.id), ...(f ? { yo: { apodo: f.title, puntos: f.puntos || 0 } } : {}), ...(g ? { grupo: { nombre: g, ...tabla(L.filter((x) => String(x.grupos || "").split("|").includes(g)), yo!.id) } } : {}) };
}

export const GET: APIRoute = async ({ request }) => {
  try {
    const yo = await quien(request), f = yo ? await mia(yo.id) : undefined;
    return json({ ...(await ver(yo, f && sumar(f, "ver", {}))), cuenta: !!yo });
  } catch (e) { console.error("ranking GET", e); return json({ error: "No pudimos traer el ranking." }, 500); }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    if (ajena(request)) return json({ error: "No se puede desde acá." }, 403);
    if (frena(request)) return json({ error: "Esperá un ratito y probá de nuevo." }, 429);
    const yo = await quien(request); if (!yo) return json({ error: "Ingresá con tu cuenta para sumarte." }, 401);
    let x: Record<string, unknown> = {}; try { x = JSON.parse((await request.text()).slice(0, 4000)) || {}; } catch { return json({ error: "No llegaron los datos." }, 400); }
    let f = await mia(yo.id);
    if (x.op === "entrar") {
      const a = apodoLimpio(x.apodo); if ("error" in a) return json(a, 400);
      if (!(await libre(a.apodo, yo.id))) return json({ error: "Ese apodo ya está. Probá con otro." }, 409);
      const g = (await gruposDe(yo.email)).join("|");
      f = { ...sumar(f || { _id: yo.id, alta: hoyAR() }, "entrar", {}), title: a.apodo, grupos: g }; await pone(f); return json({ ...(await ver(yo, f)), cuenta: true });
    }
    if (x.op === "suma") {
      if (!f) return json({ error: "Todavía no te sumaste." }, 409);
      const lote = String(x.lote || ""); if (!/^[\w-]{6,40}$/.test(lote)) return json({ error: "No llegaron los datos." }, 400);
      f = sumar(f, lote, x.dias); await pone(f); return json({ ...(await ver(yo, f)), cuenta: true });
    }
    if (x.op === "salir") { if (f) await borra(yo.id); return json({ ...(await ver(yo)), cuenta: true }); }
    return json({ error: "No llegaron los datos." }, 400);
  } catch (e) { console.error("ranking POST", e); return json({ error: "No pudimos guardarlo. Probá de nuevo." }, 500); }
};
