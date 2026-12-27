// Salas y voz del juego: node --test app/pruebas/*.test.mjs   (corre pedazos del código real, sin red ni micrófono)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const W = readFileSync(process.env.JUEGO ? process.env.JUEGO + '/walk3d.js' : new URL('../walk3d.js', import.meta.url), 'utf8'), J = readFileSync(process.env.JUEGO ? process.env.JUEGO + '/game.js' : new URL('../game.js', import.meta.url), 'utf8');
const de = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return t.slice(i, j); };
const MALO = '"><img src=x onerror=alert(1)>', sinCodigo = o => assert.ok(!/[<>]/.test(JSON.stringify(o)), JSON.stringify(o));
const limpia = new Function('MP', 'XRES', 'TRIBU', 'GBY', 'OBRA_MAT', 'obraPieza', de(W, 'const ID_OK =', 'const meInfo') + '; return { mpClean, infoOk };')({}, ['pan'], {}, {}, ['piedra'], x => x);
test('un mensaje de sala no trae código ni números trucados', () => {
  const m = limpia.mpClean({ t: 'x', k: 'esp', ev: 'q', id: 'p1', i: MALO, tot: MALO, q: MALO, o: [MALO, 'Moisés'], n: MALO }); sinCodigo(m); assert.equal(m.i, 0); assert.equal(m.tot, 0); assert.equal(m.o[1], 'Moisés');
  const e = limpia.mpClean({ t: 'x', k: 'g', ev: 'end', id: 'p1', n: 1e9, errs: MALO, score: { p1: MALO, p2: 1e12, [MALO]: 3 }, names: { p1: MALO } }); sinCodigo(e); assert.deepEqual(e.score, { p1: 0, p2: 60 }); assert.equal(e.n, 5); assert.equal(e.errs, 0);
  const s = limpia.mpClean({ t: 'x', k: 'g', ev: 'st', id: 'p1', v: MALO, tot: 3, errs: 2, bank: [{ i: MALO, t: MALO, u: 1 }, null, 5] }); sinCodigo(s); assert.deepEqual(s.bank.map(b => b.i), [0]);
  assert.deepEqual(limpia.mpClean({ t: 'x', k: 'esp', ev: 'q', id: 'p1' }).o, []); assert.equal(limpia.mpClean({ t: 'x', k: 'offer', id: 'p1', give: { pan: 3, oro: 9 } }).give.pan, 3);
});
test('el aspecto de otro jugador: sin código, y lo normal queda igual', () => {
  const a = { g: 'chica', age: 12, skin: '#D9A777', hair: '#2A1B14', gear: { head: 'velo-1' }, ins: ['tsp'], glow: 2, don: 'fe', compu: true }; assert.deepEqual(limpia.infoOk({ name: 'Teo', avatar: a }).avatar, a);
  const m = limpia.infoOk({ name: MALO, avatar: { ...a, hair: MALO, face: 'data:image/png;base64,' + MALO, gear: { x: { y: { z: { w: 1 } } } } } }); sinCodigo(m); assert.equal(m.avatar.hair, ''); assert.ok(!('face' in m.avatar));
  sinCodigo(limpia.mpClean({ t: 'look', id: 'p1', avatar: { hair: MALO } }));
});
const vale = new Function('myId', de(W, 'const xVale =', 'function espIn') + '; return xVale;')(() => 'yo'), sube = ['yes', 'ans'];
test('los puntos de un juego vienen solo de quien lo armó', () => {
  const inv = { host: false, from: 'ana' }, host = { host: true, who: ['yo', 'ana'] };
  assert.ok(vale(null, { ev: 'inv', id: 'ana' }, sube)); assert.ok(!vale(null, { ev: 'end', id: 'ana' }, sube)); assert.ok(vale(inv, { ev: 'end', id: 'ana' }, sube)); assert.ok(!vale(inv, { ev: 'end', id: 'otro' }, sube));
  assert.ok(vale(host, { ev: 'ans', id: 'ana' }, sube)); assert.ok(!vale(host, { ev: 'ans', id: 'otro' }, sube)); assert.ok(vale(host, { ev: 'yes', id: 'otro' }, sube)); assert.ok(!vale(host, { ev: 'end', id: 'ana' }, sube)); assert.ok(vale(host, { ev: 'end', id: 'yo' }, sube));
});
function voz() {
  let mic = 0, h; const dom = () => ({ remove() {}, querySelector: s => (dom.b[s] ||= {}), set innerHTML(v) {}, isConnected: true }); dom.b = {};
  const env = []; const doc = { getElementById: () => null, createElement: dom, body: { appendChild() {} } }, nav = { mediaDevices: { getUserMedia: async () => { mic++; return { getAudioTracks: () => [], getTracks: () => [] }; } } };
  const peer = { on: (e, f) => { if (e === 'call') h = f; }, call: () => ({ on() {} }) }, F = new Function('mpLoad', 'newPeer', 'MP', 'navigator', 'G', 'document', 'esc', 'strOk', 'AM', 'amId', 'Audio', de(W, 'const VOZ = {', '/* barra de la charla') + '; vozBarra = () => {}; return { VOZ, vozIniciar, vozLlamar, vozMsg: ' + /function (voz\w+)\(m\)/.exec(W)[1] + ' }; function vozBarra() {}'.replace('vozBarra = ', ''));
  const V = F(async () => {}, () => peer, { conn: { send: m => env.push(m) }, mundo: 1 }, nav, () => ({ toast() {} }), doc, String, (v, n) => String(v ?? '').slice(0, n), {}, () => ({ perfil: 'yo-perfil' }), class {});
  return { ...V, env, botones: dom.b, mic: () => mic, suena: async p => { const c = { peer: p, r: '', close() { this.r = 'corta'; }, answer() { this.r = 'atiende'; }, on() {} }; h(c); await new Promise(r => setTimeout(r, 5)); return c.r; } };
}
test('una llamada directa de un amigo no abre el micrófono sin tocar «Atender»', async () => {
  const v = voz(); await v.vozIniciar(); clearInterval(v.VOZ.ping); v.vozMsg({ t: 'amigos', l: [{ p: 'ana', n: 'Ana', on: 1, peer: 'peer-ana' }] }); assert.equal(await v.suena('peer-ana'), 'corta'); assert.equal(v.mic(), 0);
  v.vozMsg({ t: 'llamar', de: 'ana', n: 'Ana', peer: 'peer-ana' }); assert.equal(await v.suena('peer-ana'), 'corta'); assert.equal(v.mic(), 0); await v.botones['.vz-si'].onclick(); assert.equal(await v.suena('peer-ana'), 'atiende'); clearTimeout(v.VOZ.ring);
});
test('si llamo yo, atiendo la vuelta; a un desconocido, no', async () => {
  const v = voz(); await v.vozIniciar(); clearInterval(v.VOZ.ping); v.vozMsg({ t: 'amigos', l: [{ p: 'ana', n: 'Ana', on: 1, peer: 'peer-ana' }, { p: 'leo', n: 'Leo', on: 1, peer: 'peer-leo' }] }); await v.vozLlamar('ana'); assert.equal(await v.suena('peer-ana'), 'atiende'); assert.equal(await v.suena('peer-leo'), 'corta');
});
test('nadie me suma a una charla que no acepté', async () => {
  const v = voz(); await v.vozIniciar(); clearInterval(v.VOZ.ping); v.vozMsg({ t: 'convLista', c: 'c1', l: [{ p: 'ana', n: 'Ana', peer: 'peer-ana' }] }); assert.equal(v.mic(), 0); assert.equal(await v.suena('peer-ana'), 'corta');
  v.vozMsg({ t: 'convInv', c: 'c2', n: 'Ana' }); await v.botones['.vz-si'].onclick(); v.vozMsg({ t: 'convLista', c: 'c2', l: [{ p: 'ana', n: 'Ana', peer: 'peer-ana' }] }); assert.equal(await v.suena('peer-ana'), 'atiende'); clearTimeout(v.VOZ.ring);
});
test('el Ranking dibuja sin código lo que escribe otra cuenta', () => {
  const D = new Function('SKINS', 'SK_OLD', de(J, 'function skinFix', '\n').split('/*')[0] + ';let uid=0;const shade=(c)=>c;' + de(J, 'function body(a)', '\nconst T=(x,y') + ';return{headBox,avatarSVG};')(['#111111', '#222222', '#333333'], []);
  for (const f of [D.headBox, D.avatarSVG]) { const s = f({ g: 'chica', age: MALO, hair: MALO, outfit: MALO, skin: MALO, eye: MALO, face: 'data:image/png;base64,AAAA' + MALO }); assert.ok(!s.includes('<img') && !s.includes('onerror')); }
  assert.ok(D.headBox({ face: 'data:image/jpeg;base64,/9j/AAA=' }).includes('/9j/AAA=')); assert.ok(D.avatarSVG({ hair: '#E7C680' }).includes('#E7C680')); assert.ok(D.headBox(null));
});
test('salir a la portada, cambiar de jugador o de rama cierra todo', () => {
  for (const f of ['function landing(b){salirDeSala();', 'function goHome(b){salirDeSala();', 'async function loadProfiles(){\n  salirDeSala();']) assert.ok(J.includes(f), f);
  const dog = []; let p = { id: 'a' }, br = 'kids', sale = 0; const MP = { code: 'X' }; const F = new Function('MP', 'G', 'TALK', 'VOZ', 'mpUI', 'vozFin', 'mpLeave', 'setInterval', de(W, 'const sesDe =', 'function mpLeave(silent)'));
  F(MP, () => ({ P: () => p, get branch() { return br; } }), {}, {}, () => {}, () => {}, () => { sale++; }, f => dog.push(f)); const t = dog[0]; t(); t(); assert.equal(sale, 0); br = 'ados'; t(); assert.equal(sale, 1); br = 'kids'; t(); assert.equal(sale, 1); p = null; t(); assert.equal(sale, 2);
});
test('la calidad baja si la compu es lenta, y queda igual si el freno viene de afuera (ventana tapada)', () => {
  const corre = (cada, trabajo) => {
    const src = de(W, 'const QREAL =', '// cada cuadro: mide el tiempo') + de(W, 'function qFrame(raw) {', '  const every = QT.shEvery') + '} return { qFrame, qRealFin };';
    let t = 0; const QUAL = { mode: 'auto', lv: 1, max: 3, dpr: 1, cap: 1, ema: 16, slow: 0, fast: 0, cool: 0, fr: 0, ft: new Float32Array(300), fi: 0 }, AH = { k: 0, dpr: [.6, .5, .45, .4] };
    const S = { renderer: { getContext: () => ({ readPixels() {} }), setPixelRatio() {} } };
    const M = new Function('performance', 'S', 'QUAL', 'AH', 'ahK', 'ahSet', 'qApply', 'resize', 'document', 'window', src)({ now: () => t }, S, QUAL, AH, () => AH.k, k => { AH.k = k; }, () => { QUAL.dpr = 1; }, () => {}, { hasFocus: () => true }, {});
    for (let i = 0; t < 60000; i++) { const t0 = t; M.qFrame(Math.min(cada, 250)); t = t0 + trabajo; M.qRealFin(t0); t = t0 + cada; }
    return [QUAL.lv, AH.k];
  };
  assert.deepEqual(corre(120, 6), [1, 0]); assert.deepEqual(corre(1000, 6), [1, 0]); assert.deepEqual(corre(33.3, 8), [1, 0]);
  const lenta = corre(60, 58); assert.equal(lenta[0], 0); assert.ok(lenta[1] > 0);
});
test('la música sale de Cloudflare y tiene respaldo', () => {
  const o = new Function(de(W, 'const MUS_AT =', 'const MUS = window') + '; return { MUS_AT, musOtra };')(), u = new URL('./music/a.mp3', o.MUS_AT).href;
  assert.match(u, /^https:\/\/tsp-assets\..*\/app\/music\/a\.mp3$/); assert.equal(o.musOtra(u, 1), u); assert.match(o.musOtra(u, 2), /jsdelivr.*\/app\/music\/a\.mp3$/);
});
