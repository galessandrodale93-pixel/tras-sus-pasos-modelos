export const NIVELES = {
  haiku: { id: "claude-haiku-5-5", effort: "low", max: 6000 },
  sonnet: { id: "claude-sonnet-5-6", effort: "medium", max: 10000 },
  opus: { id: "claude-opus-5-6", effort: "medium", max: 16000 },
};
// USD por millón de tokens: entrada, salida, escritura de caché (5 min), lectura de caché
const PRECIO = { haiku: [0.1, 0.5, 0.125, 0.01], haikuLargo: [0.5, 2.5, 0.625, 0.05], sonnet: [2, 10, 2.5, 0.1], opus: [4, 20, 5, 0.2] };
export function costo(nivel, u) {
  const e = u.input_tokens || 0, w = u.cache_creation_input_tokens || 0, r = u.cache_read_input_tokens || 0, s = u.output_tokens || 0;
  const p = PRECIO[nivel === "haiku" && e + w + r > 100000 ? "haikuLargo" : nivel];
  return (e * p[0] + s * p[1] + w * p[2] + r * p[3]) / 1e6;
}
