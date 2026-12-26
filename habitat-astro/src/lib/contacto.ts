// El contacto de cada cuenta de Kids & Hero: el nombre, el mail y el WhatsApp de una persona adulta (la base de datos del juego).
// Colección KhContactos (solo administrador), una fila por cuenta: _id = socio de Wix.

/** El celular en formato internacional (+549…), o "" si no parece un celular. Sin código de país se toma como de Argentina. */
export function celular(v: unknown): string {
  const t = String(v || "").trim(), inter = /^(\+|00)/.test(t);
  let d = t.replace(/\D/g, "");
  if (inter) d = t.startsWith("+") ? d : d.slice(2);
  else if (!/^54\d{10,11}$/.test(d)) {
    d = d.replace(/^0/, "");
    if (d.length === 12) for (const a of [2, 3, 4]) if (d.slice(a, a + 2) === "15") { d = d.slice(0, a) + d.slice(a + 2); break; } // 011 15 …, 0341 15 …
    if (d.length !== 10) return "";
    d = "549" + d;
  }
  if (/^54/.test(d)) {
    if (d.length === 12) d = "549" + d.slice(2);
    if (!/^549\d{10}$/.test(d)) return "";
  }
  return d.length >= 9 && d.length <= 15 && !/^(\d)\1+$/.test(d.slice(-8)) ? "+" + d : "";
}
export const mail = (v: unknown) => { const t = String(v || "").trim().toLowerCase().slice(0, 120); return /^[^\s@"'<>]+@[^\s@"'<>]+\.[^\s@"'<>]{2,}$/.test(t) ? t : ""; };
