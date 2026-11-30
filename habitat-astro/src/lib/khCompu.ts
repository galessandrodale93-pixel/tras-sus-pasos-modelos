// La llave del juego de la compu (versión Unreal): quién es, a partir de la cabecera x-kh-compu.
// La colección KhCompu guarda solo la huella de cada llave («t-<SHA-256>»); ver api/kh-compu.ts.
import { auth } from "@wix/essentials";
import { items } from "@wix/data";

const q = auth.elevate(items.query);
const save = auth.elevate(items.save);

export async function huella(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 48);
}

/** El socio de la compu que manda la llave (o null). Anota el último uso una vez por hora. */
export async function compuDe(request: Request): Promise<{ id: string; socio: string; email: string } | null> {
  const llave = request.headers.get("x-kh-compu") || "";
  if (!/^[a-f0-9]{64}$/.test(llave)) return null;
  const id = "t-" + (await huella(llave));
  const it = ((await q("KhCompu").eq("_id", id).limit(1).find()).items[0] || null) as Record<string, any> | null;
  if (!it || !it.socio) return null;
  if (!it.ult || Date.now() - Date.parse(String(it.ult)) > 3600e3) {
    const { _createdDate, _updatedDate, _owner, ...y } = it;
    save("KhCompu", { ...y, ult: new Date().toISOString() } as any).catch(() => {});
  }
  return { id, socio: String(it.socio), email: String(it.email || it.title || "") };
}
