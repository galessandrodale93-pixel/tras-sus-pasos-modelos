// Wix de mentira: colecciones en memoria, con las mismas reglas que usan los paneles. Lo usan las pruebas y el ensayo. Todos los datos son inventados.
export const DB = (globalThis.DB ??= {});
export const vacia = (d = {}) => { for (const k of Object.keys(DB)) delete DB[k]; Object.assign(DB, structuredClone(d)); };
// Como en Wix: «eq» distingue mayúsculas y tipos; «contains» no distingue mayúsculas; cada consulta trae hasta 1000 y sigue con next().
const bajo = (x) => String(x ?? "").toLowerCase();
const OPS = { eq: (a, b) => a === b || (b == null && a == null), ne: (a, b) => a !== b, contains: (a, b) => bajo(a).includes(bajo(b)), startsWith: (a, b) => bajo(a).startsWith(bajo(b)), endsWith: (a, b) => bajo(a).endsWith(bajo(b)), ge: (a, b) => a != null && a >= b, gt: (a, b) => a != null && a > b, le: (a, b) => a != null && a <= b, lt: (a, b) => a != null && a < b, hasSome: (a, ...b) => b.flat().some((x) => (Array.isArray(a) ? a.includes(x) : a === x)), between: (a, b, c) => a >= b && a < c, isEmpty: (a) => a == null || a === "", isNotEmpty: (a) => a != null && a !== "" };
const Q = (c, f = [], l = 50, s = 0, o = []) => new Proxy({}, { get: (_, k) => {
  if (k === "then") return undefined;
  if (k === "filtros9") return f;
  if (OPS[k]) return (campo, ...v) => Q(c, [...f, (x) => OPS[k](x[campo], ...v)], l, s, o);
  if (k === "or") return (q) => { const a = f, b = q.filtros9; return Q(c, [(x) => a.every((g) => g(x)) || b.every((g) => g(x))], l, s, o); };
  if (k === "limit") return (n) => { if (n > 1000) throw new Error("WDE0109 limit"); return Q(c, f, n, s, o); };
  if (k === "skip") return (n) => Q(c, f, l, n, o);
  if (k === "ascending" || k === "descending") return (...C) => Q(c, f, l, s, [...o, ...C.flat().map((x) => [x, k === "ascending" ? 1 : -1])]);
  const da = () => { const L = (DB[c] || []).filter((x) => f.every((g) => g(x))); if (o.length) L.sort((a, b) => { for (const [k, d] of o) { const x = a[k] ?? "", y = b[k] ?? ""; if (x < y) return -d; if (x > y) return d; } return 0; }); return L; };
  if (k === "find") return async () => { const T = da(), p = (i) => ({ items: structuredClone(T.slice(i, i + l)), totalCount: T.length, hasNext: () => i + l < T.length, next: async () => p(i + l) }); return p(s); };
  if (k === "count") return async () => da().length;
  return () => { throw new Error("el Wix de mentira no conoce ." + String(k) + "()"); };
} });
export const auth = { elevate: (f) => f };
// Los pedidos con permiso de administrador: el ensayo pone acá su red inventada; en las pruebas no hay red.
export const httpClient = { fetchWithAuth: async (u, o) => { if (globalThis.RED9) return globalThis.RED9(u, o); throw new Error("sin red"); } };
export const files = { generateFileUploadUrl: async () => ({ uploadUrl: "https://upload.wixmp.com/ensayo" }), getFileDescriptor: async () => { throw new Error("no está"); } };
const ya = () => new Date();
const pone = (c, x) => { const L = (DB[c] ??= []), i = L.findIndex((y) => y._id === x._id), it = { _owner: "sitio", _createdDate: i < 0 ? ya() : L[i]._createdDate, ...structuredClone(x), _updatedDate: ya(), _id: x._id || crypto.randomUUID() }; if (i < 0) L.push(it); else L[i] = it; return structuredClone(it); };
export const items = {
  query: (c) => Q(c), save: async (c, x) => pone(c, x), update: async (c, x) => { if (!(DB[c] || []).some((y) => y._id === x._id)) throw new Error("WDE0073 no existe"); return pone(c, x); },
  get: async (c, id) => structuredClone((DB[c] || []).find((x) => x._id === id) ?? null),
  insert: async (c, x) => { if (x._id && (DB[c] || []).some((y) => y._id === x._id)) throw new Error("WDE0074 ya existe"); return pone(c, x); },
  remove: async (c, id) => { const x = (DB[c] || []).find((y) => y._id === id); DB[c] = (DB[c] || []).filter((y) => y._id !== id); return x ?? null; },
};
export const secrets = { getSecretValue: async (n) => { if (!(DB.claves || {})[n]) throw new Error("no está"); return { value: DB.claves[n] }; } };
