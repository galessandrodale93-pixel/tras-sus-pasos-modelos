// Versión publicada del juego Kids & Hero (commit del repo). La lee jugar.html al abrirse para cargar ese game.js.
// Lectura consistente y sin caché: al publicar un hash nuevo, todos lo ven en la próxima carga.
// así actualizar el juego es cambiar un dato en la colección KhVersion, sin volver a publicar la web.
// Solo se sirve una versión que pasó sus pruebas (lib/khVersion.ts): mientras tanto queda la anterior.
import type { APIRoute } from "astro";
import { q, guardar } from "../../lib/sem";
import { commitProbado, lista, llavesGithub, sirve, HASH } from "../../lib/khVersion";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
type V = { _id: string; hash?: string; probadas?: string };
const leer = async () => Object.fromEntries(((await q("KhVersion").limit(20).find({ consistentRead: true } as any)).items as V[]).map((x) => [x._id, x])) as Record<string, V | undefined>;

export const GET: APIRoute = async () => {
  let hash = "";
  try {
    const K = await leer(), elegida = String(K.live?.hash || ""), P = lista(K.probadas?.probadas), ultima = String(K.servida?.hash || "");
    hash = sirve(elegida, P, ultima); if (!HASH.test(hash)) hash = "";
    // La última que se sirvió bien es a la que se vuelve si alguien elige una sin probar.
    if (hash && hash !== ultima && P.includes(hash)) await guardar("KhVersion", { _id: "servida", title: "Última versión en línea", hash }).catch((e) => console.error("kh-version servida", e));
    if (elegida && hash !== elegida) return json({ hash, espera: true });
  } catch (e) { console.error("kh-version", e); }
  return json({ hash });
};

// Lo llama GitHub cuando las pruebas del juego pasan.
export const POST: APIRoute = async ({ request }) => {
  try {
    const sha = await commitProbado((await request.text()).slice(0, 6000).trim(), await llavesGithub());
    if (!sha) return json({ error: "no" }, 403);
    const K = await leer(), P = lista(K.probadas?.probadas); if (!P.includes(sha)) await guardar("KhVersion", { _id: "probadas", title: "Versiones que pasaron las pruebas", probadas: [sha, ...P].slice(0, 200).join(" ") });
    return json({ ok: true });
  } catch (e) { console.error("kh-version", e); return json({ error: "no" }, 500); }
};
