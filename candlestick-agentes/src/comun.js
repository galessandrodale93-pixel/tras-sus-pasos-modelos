// Ayudas que usan el motor y los bots.
export const MIN = 6e4, HORA = 36e5, DIA = 864e5;
// Compara un valor con lo que pide un filtro. Lo mismo hace la web al mostrar las listas.
export function compara(L, o, v) {
  const a = L.map((x) => llano(String(x ?? "")).trim()), b = llano(String(v ?? "")).trim(), F = /^\d{4}-\d\d-\d\d/, n = (x) => (F.test(b) ? x : parseFloat(x.replace(",", ".")));
  if (o === "es") return a.includes(b);
  if (o === "no es") return !a.includes(b);
  if (o === "contiene") return !!b && a.some((x) => x.includes(b));
  if (o === "no contiene") return !a.some((x) => x.includes(b));
  if (o === "empieza con") return !!b && a.some((x) => x.startsWith(b));
  if (o === "tiene valor") return a.some(Boolean);
  if (o === "está vacío") return !a.some(Boolean);
  if (o === "mayor que") return a.some((x) => x && n(x) > n(b));
  if (o === "menor que") return a.some((x) => x && n(x) < n(b));
  return false;
}
export const llano = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const js = (t, d) => { try { return JSON.parse(t) ?? d; } catch { return d; } };
export const ZONA = "America/Argentina/Buenos_Aires";
// Cuánto se corre el reloj de una zona respecto de UTC en ese momento (tiene en cuenta el horario de verano).
const relojes = {};
export function corre(ts, z = ZONA) {
  try { relojes[z] ??= new Intl.DateTimeFormat("en-US", { timeZone: z, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }); } catch { return corre(ts); }
  const p = Object.fromEntries(relojes[z].formatToParts(ts).map((x) => [x.type, +x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ts / MIN) * MIN;
}
export const AR = (ts, z) => new Date(ts + corre(ts, z));
// Escribió una persona, y no algo automático.
export const HUMANO = { test: (q) => !!q && !/^(auto|bot|ia|sec|api)$/.test(q) };
export const CLAVE = /\{\{\s*(\w+)\s*\}\}/g;
const partes = (p, v) => [
  // El archivo de arriba se sube a Meta justo antes de mandar: ver despacha en whatsapp.js.
  ...(p.cab ? [{ type: "header", parameters: [{ type: p.cab, [p.cab]: { id: "@tpl:" + p.nombre, ...(p.cab === "document" ? { filename: "archivo.pdf" } : {}) } }] }] : []),
  ...(p.datos.length ? [{ type: "body", parameters: p.datos.map((k) => ({ type: "text", ...(/^\d+$/.test(k) ? {} : { parameter_name: k }), text: v[k] })) }] : []),
  ...(p.tarjetas?.length ? [{ type: "carousel", cards: p.tarjetas.map((_, i) => ({ card_index: i, components: [{ type: "header", parameters: [{ type: "image", image: { id: `@tpl:${p.nombre}:${i}` } }] }] })) }] : []),
  ...(p.botones || []).flatMap((b, i) => (b.t === "codigo" ? [{ type: "button", sub_type: "copy_code", index: String(i), parameters: [{ type: "coupon_code", coupon_code: b.u }] }] : [])),
];
/* Arma una plantilla para mandarla: los datos de cada persona y el texto que queda en la conversación */
export function armar(p, v) {
  return {
    envio: { type: "template", template: { name: p.nombre, language: { code: p.idioma }, ...(partes(p, v).length ? { components: partes(p, v) } : {}) } },
    texto: [p.cab ? { image: "[Foto]", video: "[Video]", document: "[Archivo]" }[p.cab] : "", p.titulo, p.texto.replace(CLAVE, (_, k) => v[k.toLowerCase()] ?? ""), ...(p.tarjetas || []).map((t, i) => `[Tarjeta ${i + 1}] ${t.texto}`), p.pie].filter(Boolean).join("\n\n"),
  };
}
