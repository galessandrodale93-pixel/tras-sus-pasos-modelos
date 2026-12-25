// Agentes del juego Kids & Hero: lo que vieron, corrigieron y lo que espera una decisión. Privado: lo ve SOLO Gui (TutTutores «gui»).
// GET  → todo lo de KhAgentes, ordenado. Los agentes lo escriben por fuera (conector de Wix), nunca por acá.
// POST {k:'responder', id, respuesta:'si'|'no'|'', nota} → guarda su respuesta.  POST {k:'pedido', agente, texto} → le deja un pedido a un agente.
import type { APIRoute } from "astro";
import { q, guardar, todos } from "../../lib/sem";
import { correoEquipo } from "../../lib/cuenta";

const COL = "KhAgentes";
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const s = (v: unknown, max = 600) => (typeof v === "string" ? v : "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, max);
type It = { _id: string; tipo?: string; fecha?: string; [k: string]: unknown };

async function esGui(request: Request) {
  const token = request.headers.get("x-habitat-auth");
  if (!token) return false;
  const mr = await fetch("https://www.wixapis.com/members/v1/members/my?fieldsets=FULL", { headers: { authorization: token } });
  if (!mr.ok) return false;
  const email = correoEquipo((await mr.json()).member);
  if (!email) return false;
  const t = (await q("TutTutores").eq("email", email).limit(1).find()).items[0] as { _id?: string; rol?: string } | undefined;
  return !!t && t._id === "gui" && t.rol === "director";
}

export const GET: APIRoute = async ({ request }) => {
  try {
    if (!(await esGui(request))) return json({ error: "acceso" }, 403);
    const L = (await todos<It>(COL)).map(({ _owner, _createdDate, _updatedDate, ...x }) => x as It).sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")));
    const de = (t: string) => L.filter((x) => x.tipo === t);
    return json({ casos: de("caso").slice(0, 400), rondas: de("ronda").slice(0, 60), aprendizajes: de("aprendizaje").slice(0, 200), pedidos: de("pedido").slice(0, 60) });
  } catch (e) { console.error("kh-agentes", e); return json({ error: "No se pudo cargar." }, 500); }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    if (!(await esGui(request))) return json({ error: "acceso" }, 403);
    const x = JSON.parse((await request.text()).slice(0, 6000)) as Record<string, unknown>;
    const ahora = new Date().toISOString();
    if (x.k === "responder") {
      const it = (await q(COL).eq("_id", s(x.id, 60)).limit(1).find()).items[0] as It | undefined;
      if (!it || it.tipo !== "caso") return json({ error: "caso" }, 404);
      const r = x.respuesta === "si" || x.respuesta === "no" ? x.respuesta : "";
      await guardar(COL, { ...it, respuesta: r, nota: s(x.nota, 1500), respondido: r ? ahora : "" });
      return json({ ok: true });
    }
    if (x.k === "pedido") {
      const texto = s(x.texto, 1500);
      if (texto.length < 4) return json({ error: "Escribí qué querés que mire." }, 400);
      const agente = x.agente === "codigo" ? "codigo" : "grafica";
      await guardar(COL, { _id: "p" + Date.now().toString(36), tipo: "pedido", title: texto.slice(0, 90), vio: texto, agente, estado: "pendiente", fecha: ahora });
      return json({ ok: true });
    }
    return json({ error: "datos" }, 400);
  } catch (e) { console.error("kh-agentes", e); return json({ error: "No se guardó." }, 500); }
};
