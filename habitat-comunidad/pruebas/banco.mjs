// Comunidad en memoria para las pruebas: base SQLite de verdad, sin red y con datos inventados.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const f = join(mkdtempSync(join(tmpdir(), "com-")), "sala.mjs");
writeFileSync(f, readFileSync(new URL("../src/index.js", import.meta.url), "utf8").replace(/^import \{[^}]*\} from "cloudflare:workers";?/m, "class DurableObject { constructor(ctx, env) { this.ctx = ctx; } } class WorkerEntrypoint {}").replace("\"./copia.js\"", JSON.stringify(new URL("../src/copia.js", import.meta.url).href)).replace("\"./push.js\"", JSON.stringify(new URL("../src/push.js", import.meta.url).href)));
globalThis.WebSocketRequestResponsePair = class {};
const { Sala } = await import(f);
export const nueva = () => {
  const db = new DatabaseSync(":memory:"), sql = { exec: (t, ...a) => { if (!a.length && /;\s*\S/.test(t)) { db.exec(t); return { toArray: () => [] }; } const p = db.prepare(t); const r = p.all(...a); return { toArray: () => r.map((x) => ({ ...x })) }; } };
  const S0 = {}; const S = new Sala({ storage: { sql, getAlarm: async () => null, setAlarm: async () => {} }, blockConcurrencyWhile: (g) => g(), getWebSockets: (t) => (S0.ws || []).filter((w) => !t || w.per === t), setWebSocketAutoResponse() {}, waitUntil: (p) => p?.catch?.(() => {}) }, { ARCH: { delete: async () => {} } });
  S.S0 = S0; S.avisosHechos = []; S.aviso = async (per, d) => { S.avisosHechos.push([per, d.t, d.b]); return 1; }; S.conf("abierto", "1"); return S;
};
export const datos = (nac, x = {}) => ({ nom: "Prueba Uno", cel: "1155550000", pais: "Argentina", loc: "Versalles", igl: "Iglesia", pas: "Pastor", nac, ...x });
export const yo = { i: "u1", n: "Prueba" }, otro = { i: "u2", n: "Otro" }, dir = { i: "d", n: "Dir", d: 1 };
export const falla = (g, re) => assert.rejects(async () => g(), (e) => re.test(e.message));

