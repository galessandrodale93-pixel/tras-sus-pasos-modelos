// El progreso que manda el juego: se guarda y se muestra solo lo que está en esta lista, cada dato con su tipo y su tope.
export type Campus = { v: number; rama: string; horas: number; etapas: number; etapasTotal: number; nivel: number; puntos: number; examenes: Record<string, { etapa: string; aprobado: boolean; nota: number; de: number; intentos: number; fecha: string }>; insignias: { curso: string; don: string; fecha: string }[]; dones: Record<string, number>; frutos: Record<string, number>; acciones: Record<string, number>; vidaReal: { id: string; fecha: string; texto: string }[]; sabiduriaMaterial: number; actualizado: string };

const obj = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? v : {}) as Record<string, unknown>;
const lista = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max) : []).map(obj);
/** Texto simple: sin caracteres de control ni signos de HTML. */
export const texto = (v: unknown, max: number) => (typeof v === "string" || typeof v === "number" ? String(v) : "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, max);
export const numero = (v: unknown, max: number) => { const x = typeof v === "number" || typeof v === "string" ? Number(v) : NaN; return isFinite(x) ? Math.max(0, Math.min(max, Math.round(x * 10) / 10)) : 0; };
const clave = /^[\w-]{1,40}$/;
const pares = (v: unknown) => Object.fromEntries(Object.entries(obj(v)).filter(([k, x]) => clave.test(k) && k !== "__proto__" && typeof x === "number").slice(0, 60).map(([k, x]) => [k, numero(x, 1e9)]));

export function campusLimpio(v: unknown): Campus {
  const c = obj(v);
  return {
    v: 1, rama: c.rama === "ados" ? "ados" : "kids", horas: numero(c.horas, 99999), etapas: numero(c.etapas, 99), etapasTotal: numero(c.etapasTotal, 99) || 9, nivel: numero(c.nivel, 999) || 1, puntos: numero(c.puntos, 1e9),
    examenes: Object.fromEntries(Object.entries(obj(c.examenes)).filter(([k]) => clave.test(k) && k !== "__proto__").slice(0, 30).map(([k, y]) => { const e = obj(y); return [k, { etapa: texto(e.etapa, 60) || k, aprobado: e.aprobado === true, nota: numero(e.nota, 1000), de: numero(e.de, 1000), intentos: numero(e.intentos, 9999), fecha: texto(e.fecha, 30) }]; })),
    insignias: lista(c.insignias, 60).map((b) => ({ curso: texto(b.curso, 60), don: texto(b.don, 60), fecha: texto(b.fecha, 30) })),
    dones: pares(c.dones), frutos: pares(c.frutos), acciones: pares(c.acciones),
    vidaReal: lista(c.vidaReal, 40).map((x) => ({ id: texto(x.id, 40), fecha: texto(x.fecha, 30), texto: texto(x.texto, 200) })),
    sabiduriaMaterial: numero(c.sabiduriaMaterial, 1e9), actualizado: texto(c.actualizado, 30),
  };
}
/** Lo guardado (texto JSON), listo para mostrar. */
export const campusDe = (v: unknown): Campus => { try { return campusLimpio(JSON.parse(String(v || "{}"))); } catch { return campusLimpio({}); } };
