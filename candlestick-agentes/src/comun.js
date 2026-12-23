// Ayudas que usan el motor y los bots.
export const MIN = 6e4, HORA = 36e5, DIA = 864e5;
export const llano = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const js = (t, d) => { try { return JSON.parse(t) ?? d; } catch { return d; } };
export const AR = (ts) => new Date(ts - 3 * HORA);  // Argentina: UTC-3 todo el año
export const CLAVE = /\{\{\s*(\w+)\s*\}\}/g;
/* Arma una plantilla para mandarla: los datos de cada persona y el texto que queda en la conversación */
export function armar(p, v) {
  return {
    envio: { type: "template", template: { name: p.nombre, language: { code: p.idioma }, ...(p.datos.length ? { components: [{ type: "body", parameters: p.datos.map((k) => ({ type: "text", ...(/^\d+$/.test(k) ? {} : { parameter_name: k }), text: v[k] })) }] } : {}) } },
    texto: [p.titulo, p.texto.replace(CLAVE, (_, k) => v[k.toLowerCase()] ?? ""), p.pie].filter(Boolean).join("\n\n"),
  };
}
