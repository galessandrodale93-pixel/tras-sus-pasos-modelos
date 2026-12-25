// Wix de mentira para las pruebas: colecciones en memoria, con las mismas reglas que usan los paneles. Todos los datos son inventados.
export const DB = (globalThis.DB ??= {});
export const vacia = (d = {}) => { for (const k of Object.keys(DB)) delete DB[k]; Object.assign(DB, structuredClone(d)); };
const OPS = { eq: (a, b) => a === b, ne: (a, b) => a !== b, contains: (a, b) => String(a || "").includes(b), startsWith: (a, b) => String(a || "").startsWith(b), ge: (a, b) => a >= b, gt: (a, b) => a > b, le: (a, b) => a <= b, lt: (a, b) => a < b, hasSome: (a, b) => b.includes(a), between: (a, b, c) => a >= b && a < c };
const Q = (c, f = [], l = 50) => new Proxy({}, { get: (_, k) => {
  if (k === "then") return undefined;
  if (OPS[k]) return (campo, ...v) => Q(c, [...f, (x) => OPS[k](x[campo], ...v)], l);
  if (k === "limit") return (n) => Q(c, f, n);
  const da = () => (DB[c] || []).filter((x) => f.every((g) => g(x)));
  if (k === "find") return async () => ({ items: structuredClone(da().slice(0, l)), hasNext: () => false, totalCount: da().length });
  if (k === "count") return async () => da().length;
  return () => Q(c, f, l);
} });
export const auth = { elevate: (f) => f };
export const httpClient = { fetchWithAuth: async () => { throw new Error("sin red"); } };
export const files = {};
const pone = (c, x) => { const it = { _owner: "sitio", ...structuredClone(x), _id: x._id || crypto.randomUUID() }, L = (DB[c] ??= []), i = L.findIndex((y) => y._id === it._id); if (i < 0) L.push(it); else L[i] = it; return structuredClone(it); };
export const items = {
  query: (c) => Q(c), save: async (c, x) => pone(c, x), update: async (c, x) => pone(c, x),
  insert: async (c, x) => { if (x._id && (DB[c] || []).some((y) => y._id === x._id)) throw new Error("WDE0074 ya existe"); return pone(c, x); },
  remove: async (c, id) => { DB[c] = (DB[c] || []).filter((x) => x._id !== id); },
};
export const secrets = { getSecretValue: async (n) => { if (!(DB.claves || {})[n]) throw new Error("no está"); return { value: DB.claves[n] }; } };
