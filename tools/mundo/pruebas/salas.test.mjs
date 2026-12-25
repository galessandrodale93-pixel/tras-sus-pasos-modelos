// Salas con amigos: node --test tools/mundo/pruebas/*.test.mjs   (en memoria, sin tocar nada real)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const src = join(dirname(fileURLToPath(import.meta.url)), '..'), d = mkdtempSync(join(tmpdir(), 'mundo-'));
for (const f of ['copia.js', 'fogata.js', 'teatro.js']) cpSync(join(src, f), join(d, f)); writeFileSync(join(d, 'worker.js'), readFileSync(join(src, 'worker.js'), 'utf8').replace("import { WorkerEntrypoint } from 'cloudflare:workers';", 'class WorkerEntrypoint {}')); writeFileSync(join(d, 'package.json'), '{"type":"module"}');
let ult; const ws = () => ({ m: [], a: null, send(x) { this.m.push(JSON.parse(x)); }, close() {}, serializeAttachment(a) { this.a = structuredClone(a); }, deserializeAttachment() { return this.a; } });
globalThis.WebSocketPair = function () { ult = ws(); return { 0: ws(), 1: ult }; };
const R0 = globalThis.Response; globalThis.Response = class extends R0 { constructor(b, i = {}) { super(b, { ...i, status: i.status === 101 ? 200 : i.status }); } };
const { Sala } = await import(join(d, 'worker.js'));
async function sala(b) {
  const L = [], S = new Sala({ getWebSockets: () => [...L], acceptWebSocket: w => L.push(w) }, {}), entra = async crear => { await S.fetch({ headers: { get: () => JSON.stringify({ c: 'AAAAAA', b, crear }) } }); const w = ult; await S.webSocketMessage(w, JSON.stringify({ t: 'hi', info: { name: 'P' } })); return w; };
  const x = await entra(true), y = await entra(false); y.m.length = 0; await S.webSocketMessage(x, JSON.stringify({ t: 'talk', on: 1 })); await S.webSocketMessage(x, JSON.stringify({ t: 'say', k: 2 })); return { x, y };
}
const tope = +/\[\\w\\-\]\{1,(\d+)\}\$\/\.test\(id\)/.exec(readFileSync(join(src, '../salas/worker.js'), 'utf8'))[1];
test('Kids: sin voz; las frases sí llegan', async () => {
  const { x, y } = await sala('kids'); assert.deepEqual(y.m.map(m => m.t), ['say']); assert.ok(x.a.id.length <= 64, 'el juego acepta el id'); assert.ok(('tspv-' + x.a.id).length > tope, 'el presentador rechaza el teléfono'); assert.notEqual(x.a.id, y.a.id);
});
test('Hero: la voz sigue igual', async () => { const { x, y } = await sala('ados'); assert.deepEqual(y.m.map(m => m.t), ['talk', 'say']); assert.ok(('tspv-' + x.a.id).length <= tope); });
