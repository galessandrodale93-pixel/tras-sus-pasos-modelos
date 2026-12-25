// El vigía (tools/vigia, en Cloudflare) corre las tareas a horario y avisa cuando algo falla.
// Firma cada pedido; acá se comprueba con su llave pública, así no hay ninguna clave compartida.
export const VIGIA = "https://vigia.galessandrodale-93.workers.dev";

/** Qué partes de una tarea fallaron: las que devolvieron el texto de un error, o tuvieron mails que no salieron. Solo nombres de partes. */
export function fallasDe(partes: Record<string, unknown>): string[] {
  const mal = (v: unknown, h = 0): boolean => {
    if (!v || typeof v !== "object" || h > 5) return false;
    if (Array.isArray(v)) return v.some((x) => mal(x, h + 1));
    const { status: s, error, fallas } = v as { status?: unknown; error?: unknown; fallas?: unknown };
    return (typeof error === "string" && !!error) || (Array.isArray(fallas) && fallas.length > 0) || (typeof s === "number" && s >= 400) || Object.values(v).some((x) => mal(x, h + 1));
  };
  return Object.entries(partes).filter(([, v]) => typeof v === "string" || mal(v)).map(([k]) => k);
}

const de64 = (t: string) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
/** Abre un pedido del vigía («contenido.firma»). Devuelve null si no es suyo o si tiene más de 5 minutos. */
export async function abrir(texto: string, llave: JsonWebKey, ahora = Date.now()): Promise<{ t: number; l: string[] } | null> {
  const [c, f, mas] = texto.split("."); if (!c || !f || mas !== undefined) return null;
  try {
    const k = await crypto.subtle.importKey("jwk", { kty: llave.kty, crv: llave.crv, x: llave.x, y: llave.y }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k, de64(f), new TextEncoder().encode(c)))) return null;
    const j = JSON.parse(new TextDecoder().decode(de64(c))) as { t?: number; l?: unknown };
    if (typeof j.t !== "number" || Math.abs(ahora - j.t) > 5 * 60e3 || !Array.isArray(j.l)) return null;
    return { t: j.t, l: j.l.slice(0, 20).map((x) => String(x).slice(0, 300)) };
  } catch { return null; }
}

/** Lo que contesta una tarea a quien la dispara: horas, estados y cantidades. Nunca nombres, correos ni textos de personas. */
export function resumen(r: Record<string, unknown>): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(r)) {
    if (k === "fallas" && Array.isArray(v)) o[k] = v.map((x) => String(x).slice(0, 30));
    else if (k === "enviados") o[k] = Array.isArray(v) ? v.map((x) => ({ status: Number((x as { status?: number })?.status ?? 200), ...((x as { sinEmail?: boolean })?.sinEmail ? { sinEmail: true } : {}) })) : [];
    else if (["hoy", "clase", "semana", "cuando", "yaEnviado"].includes(k) && typeof v === "string") o[k] = v.slice(0, 40);
    else if (typeof v === "boolean" || typeof v === "number") o[k] = v;
    else if (Array.isArray(v)) o[k] = v.length;
  }
  return o;
}
