// Tutoriales del equipo: se abren solo con una cuenta del equipo. En la carpeta pública (habitat-web/eq) está cada PDF cifrado con AES-GCM
// (12 bytes de vector y después el contenido); acá, el archivo y la clave de cada uno. Van así porque pesan demasiado para el servidor.
// Siguen públicos a propósito: kids-hero-familias (lo enlaza la página del juego) y kids-hero-testers.
import type { APIRoute } from "astro";

export const TUTORIALES: Record<string, [string, string]> = {
  "0-como-se-usan-los-paneles": ["d6825618a7754c05518ddb25", "9f8c7ee94eeb1fad065dbfbf877b44c18844c50f625a4ef06cd24c06f117f8a7"],
  "1-la-web-y-el-campus": ["23d99100185da69b51fe4e69", "2c66d961d4ba34b3b4358a7c838376abb1df81de8606031512cde16f08898f75"],
  "10-edicion-de-videos": ["b706fa7b22daaadce37c63b1", "2dfecf0f9c2c397b69635736fbc0731377ff96ef9fd0522372a41c7a33764ba4"],
  "2-panel-de-tutores": ["42d23c743bc3ee3b8a7bef45", "fb7462af5364c14237ed1ae3b9f027a251c074fee8f34277e2ba0fc723694e1b"],
  "3-mi-servicio-voluntarios": ["2a1675639e482d3bd865308d", "5a5c16447a57660ff189b3789a3e40651199c8d8f87b051a213df99dea295888"],
  "4-herramientas-de-direccion": ["186a9df02a48f3795d679872", "1384cdb4fda7de45b4521d0c9dc268f5ec7c4cedc873e2d3c584240005ce0187"],
  "5-panel-de-profesores": ["a77da90147994e0a52f6041d", "f82e1cec2630e1daf4f2736e38b8e2ec6a913c249c99ea6e8c0d3beeeb16a157"],
  "6-intercesion-y-ayuno": ["fa112dc93b74d07831acd40b", "b20294a8841a012ed28d070ae577264cfa3814834f2b40f93d279c1e81980c7f"],
  "7-testimonios-en-video": ["28115265ff779841447c4934", "ae8513b155deed720b3f1219bb57c74273f2d5d89a033cf80b385ac8890d38a9"],
  "8-panel-de-sembradores": ["ee0437e30dfea904297e493c", "7edabde9a7969a995c5d88b785977c6361d512b80e89d082d53e2708b6aa9302"],
  "9-finanzas-ingresos-salidas-debi": ["19ba7e1b44fe4d9f13c067b6", "13b8f30fe7f311695722b5c196ee33991a6f1c0041167ec06f324960ed61ae5d"],
  "kids-hero-guia-completa": ["a3cc1573947db27fb4af6b7a", "b5f2f1d00fe256ae6350668a8392ec41d2b529374a74c8b21eb41cee024543d8"],
};

export async function tutorialPdf(f: string, origen: string): Promise<Uint8Array<ArrayBuffer> | null> {
  try {
    const [archivo, clave] = TUTORIALES[f];
    const r = await fetch(origen + "/eq/" + archivo + ".bin", { signal: AbortSignal.timeout(9000) });
    if (!r.ok) return null;
    const b = new Uint8Array(await r.arrayBuffer());
    const k = await crypto.subtle.importKey("raw", Uint8Array.from(clave.match(/../g)!, (x) => parseInt(x, 16)), "AES-GCM", false, ["decrypt"]);
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, k, b.slice(12)));
  } catch { return null; }
}

// Los links de siempre (/materiales/<tutorial>.pdf) siguen andando: cada uno tiene su archivo en pages/materiales y lleva a la página que pide ingresar.
export const GET: APIRoute = async ({ url }) =>
  new Response(null, { status: 302, headers: { Location: "/guia.html?t=1&f=" + (url.pathname.split("/").pop() || "").replace(/\.pdf$/i, ""), "Cache-Control": "no-store" } });
