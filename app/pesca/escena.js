/* La pesca de la portada y de la carga (Kids y Hero), dibujada en 2D con figuras ya hechas (dib/, salen de la escena en 3D con tools/pesca).
   Antes era un segundo motor 3D prendido mientras se armaba el mundo: en el iPhone los dos juntos se quedaban sin memoria y se cerraba el juego.
   Anda igual en un worker (Chrome, Android: el lago sigue vivo aunque la página esté ocupada) o en la página (iPhone: ahí el worker le mandaba los cuadros a la página y se amontonaban).
   Lo que se lee, se toca y se escucha está en pesca.js; acá llegan los toques y salen avisos (pm). */
import { S, LAGO, DURA, HOJA, MANO } from './dib.js';
const R = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, sua = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), escalon = (v, a, b) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const ULT = .6; /* desde acá la próxima red de quien recién empieza es la última: ya es de noche y sube llena */
export async function escena(o, pm) {
const lienzo = o.lienzo, pri0 = lienzo.getContext('2d', { alpha: false }), tela = (w, h) => { if (o.worker) return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let cx = pri0; const enCapa = (c, f) => { cx = c; try { f(); } finally { cx = pri0; } };
let an = o.w, al = o.h, dpr = Math.min(o.flojo ? 1 : o.ios ? 1.35 : 1.5, o.dpr || 1), vive = true;

/* ---------- dibujos: se bajan enteros y se abren cuando hacen falta; de los personajes quedan abiertos pocos a la vez ---------- */
const CR = {}, AB = {}, HE = {}, baja_ = n => CR[n] || (CR[n] = fetch(o.base + 'dib/' + n).then(r => r.ok ? r.blob() : Promise.reject(new Error(n + ' ' + r.status))).catch(e => { CR[n] = null; throw e; }));
const abre = n => HE[n] ? Promise.resolve(HE[n]) : AB[n] || (AB[n] = baja_(n).then(b => createImageBitmap(b)).then(i => { AB[n] = null; if (!vive) { i.close && i.close(); return null; } return HE[n] = i; }, e => { AB[n] = null; throw e; }));
const cierra = n => { const i = HE[n]; if (i) { delete HE[n]; i.close && i.close(); } };
const figura = (k, im, c, x, y, e, al2) => { const q = HOJA[k]; if (!im) return; const f = c % q[2], s = e * q[6]; if (al2 != null) cx.globalAlpha = al2; cx.drawImage(im, f % q[3] * q[0], (f / q[3] | 0) * q[1], q[0], q[1], x + q[4] * s, y + q[5] * s, q[0] * s, q[1] * s); if (al2 != null) cx.globalAlpha = 1; };

/* ---------- cámara: la misma de antes (38 grados), hecha a mano ---------- */
let F = 1, CY = 0, sube = 0, subeA = 0, dist = 13.2, sx = 0, sy = 0, co = 1, si = 0;
function mide() { const W = Math.max(1, Math.round(an * dpr)), H = Math.max(1, Math.round(al * dpr)), HL = o.foto ? Math.round(H * 1.2) : H; /* la foto lleva un poco más de agua abajo, para poder subirla */ if (lienzo.width !== W) lienzo.width = W; if (lienzo.height !== HL) lienzo.height = HL; CY = H / 2 - sube * dpr; dist = an / al < .8 ? 13.2 : 10.5; F = H / 2 / Math.tan(38 * Math.PI / 360); const a = Math.atan(1.1 / dist); co = Math.cos(a); si = Math.sin(a); cx.imageSmoothingQuality = 'medium'; }
const proj = (x, y, z) => { const ry = y - camY - 1.15 - sy, rz = z - dist, d = -si * ry - co * rz; return [lienzo.width / 2 + F * (x - sx) / d, CY - F * (co * ry - si * rz) / d, F / d]; };
const ancho = () => Math.max(1.5, Math.tan(38 * Math.PI / 360) * 10.4 * an / al);

/* ---------- personajes ---------- */
const P = {}, orden = []; /* hojas de personajes abiertas, la última usada al final */
function usa(n) { const i = orden.indexOf(n); if (i >= 0) orden.splice(i, 1); orden.push(n); while (orden.length > 4) { const v = orden.findIndex(q => !enUso(q)); if (v < 0) break; cierra(orden[v] + '.webp'); orden.splice(v, 1); } }
const enUso = n => { for (const k in P) { const p = P[k]; if (p.ve && (n === k + '-' + p.cur || n === k + '-' + p.va || n === k + '-' + p.ant || n === k + '-' + p.base)) return true; } return false; };
function persona(k, x, y, z) {
  const Q = { k, x, y, z, ve: true, cur: 'quieto', va: '', ant: '', fa: 1, t: 0, vel: 1, tt: 0, base: 'quieto',
    hace(c, seg, vel) { Q.tt = seg || 0; if (Q.cur === c && !Q.va) { Q.vel = vel || 1; return; } const n = k + '-' + c + '.webp'; Q.va = c; Q.vv = vel || 1; if (HE[n]) Q.pone(); else abre(n).then(() => { if (Q.va === c) Q.pone(); }).catch(() => { if (Q.va === c) Q.va = ''; }); },
    pone() { if (Q.cur !== Q.va) { Q.ant = Q.cur; Q.ta = Q.t; Q.fa = 0; Q.t = 0; Q.cur = Q.va; } Q.vel = Q.vv; Q.va = ''; usa(k + '-' + Q.cur); },
    tick(dt) { if (Q.tt > 0 && (Q.tt -= dt) <= 0) Q.hace(Q.base); Q.t += dt * Q.vel; if (Q.fa < 1 && (Q.fa += dt / .16) >= 1) Q.ant = ''; },
    cuadro(c, t) { const h = HOJA[k + '-' + c], f = t / DURA[c] * h[2] % h[2]; return [f | 0, f % 1]; },
    /* dos cuadros seguidos mezclados: con pocas figuras el movimiento se ve continuo */
    dibuja() { const q = lugar(Q.x, Q.z), e = q[2] / S, una = (c, t, a) => { const n = k + '-' + c, im = HE[n + '.webp']; if (!im) return; const [f, m] = Q.cuadro(c, t); if (a <= 0) return; figura(n, im, f, q[0], q[1], e, a); const s2 = escalon(m, .35, .75); if (s2 > .04) figura(n, im, f + 1, q[0], q[1], e, a * s2); }; if (Q.ant && Q.fa < 1) una(Q.ant, Q.ta, 1); una(Q.cur, Q.t, Q.ant ? Q.fa : 1); },
    mano() { const [f] = Q.cuadro(Q.cur, Q.t), L = MANO[k + '-' + Q.cur], q = lugar(Q.x, Q.z), e = q[2] / S, x = q[0] + L[f * 2] * e, y = q[1] + L[f * 2 + 1] * e, g = giro, a = ancla; return [a[0] + (x - a[0]) * Math.cos(g) - (y - a[1]) * Math.sin(g), a[1] + (x - a[0]) * Math.sin(g) + (y - a[1]) * Math.cos(g)]; } };
  return Q;
}
/* la barca se hamaca: su ancla, su giro y el lugar de cada uno adentro */
let barY = -.28, giro = 0, ancla = [0, 0, 1];
const lugar = (x, z) => proj(x, barY, z);

/* ---------- peces ---------- */
const TIPO = [{ n: 34, v: 1, s: .5, vel: 1.1, y: [1.2, 30] }, { n: 26, v: 2, s: .78, vel: .7, y: [3, 30] }, { n: 16, v: 4, s: 1.05, vel: .9, y: [7, 30] }, { n: 5, v: 15, s: 1.45, vel: 1.3, y: [10, 30], oro: 1 }];
const peces = []; TIPO.forEach((T, k) => { T.k = k; for (let i = 0; i < T.n + 40; i++) peces.push({ T, k, i, e: i < T.n ? 0 : -1, x: 0, y: 0, z: 0, d: 1, s: T.s, r: 0 }); });
let prof = 12;
function nace(p, todo) { const [a, b] = p.T.y, mx = Math.min(b, prof + 3); p.e = a < mx ? 0 : -2; p.d = R() < .5 ? 1 : -1; p.x = todo ? (R() * 2 - 1) * (ancho() + 1) : -p.d * (ancho() + 1 + R() * 2); p.y = -(a + R() * Math.max(.5, mx - a)); /* varios nadan cerca de la superficie, para que se vean sin bajar la red */ if (p.k < 2 && p.i % 3 === 0) p.y = -(1.2 + R() * 2.2); p.z = 2.3 + R() * 1.0; p.f = R() * 9; p.r = 0; p.s = p.T.s * (.85 + R() * .3); p.vx = p.T.vel * (.7 + R() * .6); }
/* de noche los peces se ven más azules: la misma hoja, teñida una sola vez */
const hojaPez = k => 'pez-' + rama + k, NOCHE = {};
const denoche = (n, tinta) => abre(n + '.webp').then(im => { if (!im || NOCHE[n]) return; const c = tela(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = tinta; x.fillRect(0, 0, c.width, c.height); NOCHE[n] = c; }).catch(() => {});
function ramaDib(q) { rama = q; /* Hero pesca hasta la noche; Kids, siempre de día */ const no = q === 'hero'; TIPO.forEach((T, k) => { const n = 'pez-' + q + k; if (no) denoche(n, T.oro ? 'rgba(52,26,70,.34)' : 'rgba(14,22,66,.62)'); else abre(n + '.webp').catch(() => {}); }); ['red-' + q, 'red-frente-' + q].forEach(n => no ? denoche(n, 'rgba(20,20,60,.42)') : abre(n + '.webp').catch(() => {})); (no ? ['cielo-noche', 'lago-noche'] : ['cielo-dia', 'lago-dia']).forEach(n => abre(n + '.jpg').catch(() => {})); abre('lago-' + q + '.jpg').catch(() => {}); abre('abajo-' + q + '.jpg').catch(() => {});
  for (const k in P) if (k !== q) ['quieto', 'saluda', 'rie', 'festeja'].forEach(a => { cierra(k + '-' + a + '.webp'); const i = orden.indexOf(k + '-' + a); if (i >= 0) orden.splice(i, 1); });
  const rs = { kids: 'hero', hero: 'kids' }[q]; TIPO.forEach((T, k) => { cierra('pez-' + rs + k + '.webp'); delete NOCHE['pez-' + rs + k]; }); ['red-', 'red-frente-'].forEach(n => { cierra(n + rs + '.webp'); delete NOCHE[n + rs]; }); }
function pez(T, x, y, z, izq, gir, s, paso_) { const n = hojaPez(T.k), im = HE[n + '.webp']; if (!im || s <= 0) return; const q = proj(x, y, z), e = q[2] / S * s / T.s; if (q[1] < -200 || q[1] > lienzo.height + 200) return; const c = Math.cos(gir), d = Math.sin(gir), m = izq ? -1 : 1; cx.setTransform(c * m, -d * m, d, c, q[0], q[1]); const f = ((paso_ * 14 | 0) % 8 + 8) % 8; figura(n, im, f, 0, 0, e); if (noche > .04 && NOCHE[n]) figura(n, NOCHE[n], f, 0, 0, e, noche); }

/* ---------- burbujas, gotas y brillos ---------- */
const NB = 260, bur = Array.from({ length: NB }, () => ({ l: 0 })); let bi = 0;
function gota(x, y, z, vx, vy, g, l, c) { const b = bur[bi = (bi + 1) % NB]; b.x = x; b.y = y; b.z = z; b.vx = vx; b.vy = vy; b.g = g; b.l = b.L = l; b.c = c; }
const punto = rgb => { const c = tela(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(.3, `rgba(${rgb},.55)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
const BL = punto('191,242,255'), ORO = punto('255,199,64'), LUZ = punto('255,181,74'), BLA = punto('255,255,255'), EST = punto('255,223,154');
const luz = (im, x, y, w, h, a) => { if (a <= .003) return; cx.globalAlpha = Math.min(1, a); cx.drawImage(im, x - w / 2, y - h / 2, w, h); };
function splash(x, n, f) { for (let i = 0; i < n; i++) gota(x + (R() - .5) * .7, .05, 2 + R() * .6, (R() - .5) * 3 * f, (1.5 + R() * 3.4) * f, 9, .9, BL); }

/* ---------- lo que se ve y suena fuera del dibujo lo hace la página ---------- */
const nota = (k, v, d, tipo, dt) => pm({ q: 'nota', a: [k, v, d, tipo, dt] }), agu = (...a) => pm({ q: 'agu', a }), vib = p => pm({ q: 'vib', p });
const acorde = (b = 0) => [0, 2, 3, 5, 7].forEach((k, i) => nota(k + b, .13, .6, 'triangle', i * .07));

/* ---------- juego ---------- */
let primera = true, hecha = false, grande = false, quieto = 0, ny0 = 0, lista = false, meta = 0, velo = .1, dicho = -1, espera = 0, latido = performance.now(), M = 'portada', yo = null, rama = 'kids', pts = 0, carga = 0, lanz = 0, baja = false, dedoX = 0, nx = 0, ny = .6, cargaRed = [], racha = 0, rT = 0, temblor = 0, mar = 0, fuerza = 0, fT = 0, camY = 0, noche = 0, dia = 0, sub = [], tf = 0, tap = 0;
let ayT = ''; const ayuda = (t, late) => { if (t === ayT) return; ayT = t; pm({ q: 'ayuda', t, late }); }, grito = t => pm({ q: 'grito', t });
const pantalla = (x, y, z) => { const q = proj(x, y, z); return [q[0] / dpr, q[1] / dpr]; };
const numero = (t, x, y, z, oro) => { const [a, b] = pantalla(x, y, z); pm({ q: 'num', t, x: a, y: b, oro: !!oro }); };
const suma = v => { pts += v; pm({ q: 'pts', n: pts }); };
function empieza(q, prim) {
  rama = q; primera = prim; hecha = false; grande = false; lista = false; quieto = 0; ramaDib(q); yo = P[q]; for (const k in P) P[k].ve = k === q; yo.x = -.35; yo.z = .05; yo.base = 'quieto';
  lanz = 0; prof = 12; mar = 0; M = 'listo'; ny = .6; nx = 0; racha = 0; cargaRed = []; peces.forEach(p => { if (p.i < p.T.n) nace(p, true); else p.e = -1; }); acorde(1); yo.hace('festeja', 1.3); espera = 2;
}
function lanza() { M = 'baja'; grande = tocaUltima(); quieto = 0; lanz++; cargaRed = []; racha = 0; yo.base = 'sube'; yo.hace('tira', .9, 1.6); agu(.5, 2600, 400, .5); splash(nx, 26, 1); vib(18); ayuda(''); temblor = .12; }
function atrapa(p) { p.e = 1; const a = R() * 6.28, r = Math.sqrt(R()) * .5; p.ox = Math.cos(a) * r; p.oz = Math.sin(a) * r * .6; p.oy = .12 - R() * .5; cargaRed.push(p); racha++; rT = 1.1; nota(racha - 1, p.T.oro ? .2 : .13, p.T.oro ? .8 : .28); vib(p.T.oro ? [20, 30, 40] : 9); for (let i = 0; i < (p.T.oro ? 22 : 5); i++) gota(p.x, p.y, 3.2, (R() - .5) * 3, (R() - .5) * 3, 0, .6, p.T.oro ? ORO : BL); numero('+' + p.T.v, p.x, p.y, 3, p.T.oro); if (p.T.oro) { grito('¡Dorado!'); temblor = .2; } else if (racha === 8) grito('¡Racha!'); else if (racha === 16) grito('¡Imparable!'); }
function llega() { /* la red sale del agua: cada pez vuela a la barca */
  const n = cargaRed.length; agu(.7, 3200, 500, .7); splash(nx, 40, 1.25); temblor = .18 + Math.min(.25, n * .012); vib(30); M = 'sube'; tf = 0;
  cargaRed.forEach((p, i) => { p.e = 2; p.t = -i * Math.min(.07, 1.1 / n); p.x0 = p.x; p.y0 = p.y; p.z0 = p.z; p.x1 = -.9 + R() * 1.9; p.z1 = .1 + R() * .5; p.h = 1.8 + R() * 1.1; }); sub = cargaRed.slice(); cargaRed = [];
  yo.base = 'quieto'; if (n >= 6) { yo.hace('festeja', 1.9); grito(['¡Qué pesca!', '¡Tremendo!', '¡Increíble!'][Math.min(2, n / 9 | 0)]); acorde(n > 14 ? 3 : 1); } else if (!n) { yo.hace('rie', 1.8); grito(['¡Una sandalia!', '¡Se escaparon!'][lanz % 2]); nota(0, .15, .5, 'sawtooth'); sandalia.v = 1; } else yo.hace('saluda', 1.4);
  prof = Math.min(28, 12 + lanz * 4);
}
/* la última red: pesadísima */
function pesada() { M = 'pesada'; fuerza = 0; fT = 0; ny0 = ny; grande = false; ayuda(''); grito('¡Viene pesadísima!'); vib([40, 40, 80]); temblor = .25; yo.base = 'fuerza'; yo.hace('fuerza'); agu(1, 300, 90, .9);
  let c = 0; peces.forEach(p => { if (c < 90 && p.e !== 2) { p.e = 1; const a = R() * 6.28, r = Math.sqrt(R()) * .95; p.ox = Math.cos(a) * r; p.oz = Math.sin(a) * r * .5; p.oy = .35 - R() * 1.15; p.s = p.T.s * .75; c++; cargaRed.push(p); } }); }
function llena() { pm({ q: 'tira', v: null }); ayuda(''); M = 'llena'; tf = 0; agu(1.2, 4000, 300, 1); splash(0, 120, 1.7); temblor = .5; vib([60, 30, 60, 30, 120]); acorde(0); setTimeout(() => acorde(3), 260); setTimeout(() => acorde(5), 560); grito('¡La red sube llena!'); yo.base = 'festeja'; yo.hace('festeja'); pm({ q: 'llena' });
  cargaRed.forEach((p, i) => { p.e = 2; p.t = -i * .02; p.x0 = p.x; p.y0 = p.y; p.z0 = p.z; p.x1 = (R() - .5) * 2.6; p.z1 = R() * .6; p.h = 2.4 + R() * 2.6; }); sub = cargaRed.slice(); cargaRed = []; }
/* ya es de noche y la red salió llena. En Kids sale una lucecita, de día; en Hero queda la noche tranquila (acá se engancha la noche del lago cuando esté) */
function nocturna() { M = 'noche'; hecha = true; tf = 0; if (rama === 'kids') { yo.base = 'saluda'; yo.hace('saluda'); grito('¡Mirá esa luz!'); [0, 3, 5, 7, 10].forEach((k, i) => nota(k, .12, 1.4, 'sine', i * .16)); } else { yo.base = 'quieto'; yo.hace('mira', 4); } }
const tocaUltima = () => primera && !hecha && (carga >= ULT || lista);
/* dedo */
const mundoX = x => (x / an * 2 - 1) * ancho() * .95;
function toca(px, py) { dedoX = mundoX(px); if (M === 'portada') { let m = null, d = 75; saltan.forEach(s => { if (!s.on) return; const [a, b] = pantalla(s.x, s.y, s.z), q = Math.hypot(a - px, b - py); if (q < d) { d = q; m = s; } }); if (m) { m.on = 0; tap++; suma(1); nota(tap % 11, .18, .35); vib(15); numero('+1', m.x, m.y, m.z, 1); for (let i = 0; i < 22; i++) gota(m.x, m.y, m.z, (R() - .5) * 5, (R() - .2) * 4, 6, .7, i % 2 ? ORO : BL); const k = tap % 2 ? 'kids' : 'hero'; if (tap % 3 === 0) { P.kids.hace('festeja', 1.6); P.hero.hace('festeja', 1.6); } else P[k].hace('rie', 1.6); } else splash(mundoX(px), 8, .6); return; }
  if (M === 'listo') { baja = true; nx = clamp(dedoX, -ancho() * .5, ancho() * .5); lanza(); } else if (M === 'pesada') { fuerza += .062; nota(Math.min(12, fuerza * 12 | 0), .16, .2); vib(14); temblor = Math.max(temblor, .1); splash((R() - .5) * 1.4, 6, .8); } }
const suelta = () => { if (baja && M === 'baja') vuelve(); baja = false; };
function vuelve() { if (grande) { if (ny > -5) return; pesada(); return; } M = 'vuelve'; ayuda(''); yo.hace('sube', 0, 1.5); nota(3, .12, .2); nota(6, .12, .3, 'triangle', .08); }
/* peces que saltan en la portada */
const saltan = TIPO.map((T, i) => ({ T, on: 0, t: -i * .9, x: 0, y: 0, z: 2.5 })), sandalia = { v: 0 };
function portada() { M = 'portada'; noche = 0; dia = 0; mar = 0; tap = 0; for (const k in P) { P[k].ve = true; P[k].base = 'quieto'; } P.kids.x = -.78; P.kids.z = .12; P.hero.x = .4; P.hero.z = -.05; P.kids.hace('saluda', 2.6); P.hero.hace('quieto'); peces.forEach(p => { if (p.i < p.T.n) nace(p, true); else p.e = -1; }); ny = .6; }

/* ---------- cada cuadro: primero lo que pasa, después el dibujo ---------- */
let t = 0, abre_ = 1, hondo = .95, estr = 0, luce = [0, 0], cen = [0, 0, 0];
const VE = { red: false };
function paso(dt) {
  t += dt; temblor = Math.max(0, temblor - dt * .5);
  /* la barra: avanza hacia donde va la carga de verdad, sin saltos */
  carga = Math.min(meta, carga + dt * velo); espera = Math.max(0, espera - dt); const quedo = !!o.worker && performance.now() - latido > 900; /* la página está ocupada armando el mundo: la red sigue sola */
  if (M !== 'portada' && Math.abs(carga - dicho) > .004) { dicho = carga; pm({ q: 'carga', f: carga }); }
  /* Kids no tiene noche: mientras carga, el atardecer se abre en un día claro, como el mundo al que entra */
  dia = sua(dia, M === 'portada' || rama !== 'kids' ? 0 : hecha || lista || M === 'pesada' || M === 'llena' ? 1 : escalon(carga, .04, primera ? ULT * .8 : .8), 1.5, dt);
  noche = sua(noche, M === 'portada' || rama === 'kids' ? 0 : !primera ? carga * .4 : hecha || M === 'pesada' || M === 'llena' || lista ? 1 : escalon(carga, .1, ULT), 1.5, dt);
  /* mar y barca */
  mar = sua(mar, M === 'pesada' ? .8 : hecha ? .5 : .25, 2, dt); barY = -.28 + Math.sin(t * 1.5) * .05 * (1 + mar) - (M === 'pesada' ? .05 : 0); giro = -(Math.sin(t * 1.15) * .028 * (1 + mar * 2.2) - (M === 'pesada' ? .1 * (1 - fuerza * .4) : 0));
  /* Kids: de la red llena sale una lucecita y sube hacia el cielo */
  if (M === 'noche' && rama === 'kids') { const k = clamp(tf / 3, 0, 1), e = k * k * (3 - 2 * k); estr = Math.min(1, k * 5) * (k > .88 ? (1 - k) / .12 : 1) * (1 + Math.sin(t * 9) * .07); luce[0] = -.1 + Math.sin(k * 8) * 1.1 * (1 - k * .5) + e * .5; luce[1] = .7 + e * 4.2; for (let i = 0; i < 2; i++) gota(luce[0] + (R() - .5) * .3, luce[1] + (R() - .5) * .3, 3, (R() - .5) * .7, -.3 - R() * .6, .4, .9, ORO); } else estr = 0;
  for (const k in P) if (P[k].ve) P[k].tick(dt);
  /* red */
  const w = ancho(), lim = w * .95;
  if (M === 'listo') { nx = sua(nx, .35, 6, dt); ny = sua(ny, .15 + Math.sin(t * 2) * .08, 6, dt); const ult = tocaUltima(); ayuda(espera ? '' : ult ? (rama === 'hero' ? 'Ya es de noche. Tirá la última red' : '¡Tirá la red una vez más!') : lanz ? '' : 'Mantené apretado para bajar la red', 1); quieto = ult ? quieto + dt : 0; /* con el mundo listo se sigue pescando todo lo que se quiera: se entra con el botón */ if (quieto > 7) { dedoX = 0; lanza(); } }
  if (M === 'baja') { nx = sua(nx, clamp(dedoX, -lim, lim), 7, dt); ny -= dt * (4.6 + Math.min(lanz, 8) * .35); if (R() < .4) gota(nx + (R() - .5) * 1.2, ny + .3, 2.8, 0, 1.6, -1, 1.1, BL); if (quedo) baja = false; if (lanz === 1 && !grande) ayuda(ny < -6 ? '¡Soltá para subir!' : 'Mové el dedo para los costados', ny < -6); if (quedo && !grande && ny < -4) vuelve(); if (ny < -(grande ? 8 : prof) || (grande && !baja && ny < -5)) vuelve(); }
  if (M === 'vuelve') { nx = sua(nx, clamp(dedoX, -lim, lim), 8, dt); ny += dt * (3.9 + Math.min(1.8, cargaRed.length * .06)); if (R() < .5) gota(nx + (R() - .5) * 1.4, ny - .6, 2.8, 0, -.6, 0, .7, BL); if (lanz < 3 && !cargaRed.length) ayuda('Llevá la red hacia los peces'); else ayuda('');
    rT -= dt; if (rT <= 0) racha = 0; for (const p of peces) if (p.e === 0) { const dx = nx - p.x, dy = ny - p.y; if (Math.abs(dy) < 1.5 && Math.abs(dx) < 1.45) { p.x += dx * dt * 3; } if (Math.abs(dx) < .95 && dy > -.55 && dy < .5) atrapa(p); }
    if (ny >= -.25) llega(); }
  if (M === 'sube') { tf += dt; ny = sua(ny, .5, 5, dt); if (tf > 1.5 + Math.min(1.1, sub.length * .05)) { M = 'listo'; } }
  if (M === 'pesada') { fT += dt; fuerza = clamp(fuerza + dt * (quedo ? .16 : fT > 5 ? .09 : -.045), 0, 1); ny = lerp(ny0, -.3, fuerza) + Math.sin(t * 9) * .05; nx = sua(nx, Math.sin(t * 3) * .18, 3, dt); pm({ q: 'tira', v: fuerza }); ayuda('¡Tirá! Tocá rápido', 1); if (R() < .7) gota((R() - .5) * 2, ny + R(), 3, (R() - .5), 1.5, -1, .9, BL); if (fuerza >= 1) llena(); }
  if (M === 'llena') { tf += dt; ny = sua(ny, .7, 6, dt); if (R() < .5) gota((R() - .5) * 4, 3 + R() * 2.5, 2.5, 0, -1, 2, 1.2, ORO); if (tf > 3) nocturna(); }
  if (M === 'noche') { tf += dt; if (tf > (rama === 'kids' ? 2.6 : 1.2)) { if (tf > 3) { M = 'listo'; yo.base = 'quieto'; yo.hace('quieto'); /* la red grande vació el lago: vuelven a entrar por los costados, así siempre hay qué pescar */ peces.forEach(p => { if (p.e === -1 && p.i < p.T.n) nace(p); }); } } }
  VE.red = M !== 'portada' && M !== 'noche'; abre_ = sua(abre_, M === 'pesada' ? 1.25 : M === 'baja' ? .55 : 1, 9, dt); hondo = sua(hondo, M === 'pesada' ? 1.5 : .95 + Math.min(.5, cargaRed.length * .03), 5, dt);
  /* peces */
  for (const p of peces) { if (p.e === -1 || p.e === -2) { if (p.e === -2) nace(p); continue; }
    if (p.e === 0) { p.x += p.d * p.vx * dt; if (p.x * p.d > w + 2) nace(p); }
    else if (p.e === 1) { p.x = sua(p.x, nx + p.ox, 14, dt); p.y = sua(p.y, ny + p.oy, 14, dt); p.z = sua(p.z, 2.75 + p.oz, 10, dt); }
    else { p.t += dt; if (p.t < 0) { p.x0 = nx + p.ox; p.y0 = ny + Math.min(.1, p.oy); p.z0 = 2.75 + p.oz; } const k = p.kk = clamp(p.t / .62, 0, 1); p.x = lerp(p.x0, p.x1, k); p.y = lerp(p.y0, .55, k) + Math.sin(Math.PI * k) * p.h; p.z = lerp(p.z0, p.z1, k); if (k >= 1) { suma(p.T.v); nota((p.i * 3) % 11, .06, .18); gota(p.x, p.y + .2, p.z + .8, 0, 1, 2, .5, ORO); if (p.i < p.T.n && M !== 'llena') nace(p); else p.e = -1; } } }
  for (const s of saltan) { if (M !== 'portada') { s.on = 0; s.t = -R() * 2; continue; } s.t += dt; if (!s.on) { if (s.t > 0 && s.t < .1) { s.on = 1; s.x0 = (R() - .5) * w * 1.1; s.dx = (s.x0 > 0 ? -1 : 1) * (.7 + R() * .9); s.t = .1; splash(s.x0, 10, .7); agu(.18, 2400, 700, .14); } else if (s.t > .1) s.t = -.3 - R() * 1.1; continue; }
    const k = s.k = (s.t - .1) / 1.35; if (k > 1) { s.on = 0; s.t = -.3 - R() * 1.2; splash(s.x, 10, .7); continue; } s.x = s.x0 + s.dx * k; s.y = Math.sin(Math.PI * k) * 1.5 - .15; }
  if (sandalia.v > 0) sandalia.v -= dt * .6;
  for (const b of bur) if (b.l > 0) { b.l -= dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
  /* cámara */
  const sigue = M === 'baja' || M === 'vuelve' ? Math.min(.55, ny + 1.6) : M === 'pesada' ? Math.min(.2, ny + 1.9) : .55; camY = sua(camY, sigue, M === 'sube' ? 5 : 4.5, dt); sube = sua(sube, M === 'portada' ? subeA : 0, 6, dt); CY = al * dpr / 2 - sube * dpr; const sh = temblor * .35; sx = (R() - .5) * sh; sy = (R() - .5) * sh;
}
const ola = x => Math.sin(x * 1.3 + t * 1.5) * .045 + Math.sin(x * 2.7 - t * 2.1) * .025;
let capa = null; /* la barca con su gente, aparte: así de noche se oscurece sola y la ilumina su lámpara */
function dibuja() {
  const W = lienzo.width, H = lienzo.height, im = n => HE[n + '.jpg'], cero = () => cx.setTransform(1, 0, 0, 1, 0, 0), he = rama === 'hero' && M !== 'portada' ? 'hero' : 'kids';
  cero(); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  const borde = proj(0, 0, 1.75), hor = proj(0, 0, -44);
  if (borde[1] > -20) {
    /* cielo */
    const a = proj(0, 53.6, -42), b = proj(38.75, -.4, -42), ex = Math.max(b[0] - W / 2, W / 2 + 4), c0 = (i, al2) => { if (!i) return; cx.globalAlpha = al2; cx.drawImage(i, W / 2 - ex, a[1], ex * 2, b[1] - a[1]); cx.globalAlpha = 1; };
    cx.fillStyle = '#6b4673'; cx.fillRect(0, 0, W, Math.max(0, hor[1])); if (noche < .99) c0(im('cielo'), 1); if (noche > .01) c0(im('cielo-noche'), noche); if (dia > .01) c0(im('cielo-dia'), dia);
    if (noche > .4) { cx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const x = (i * 137.5 % 100) / 100, y = (i * 61.8 % 100) / 100, br = (noche - .4) * (.5 + .5 * Math.sin(t * 2 + i * 9)); luz(BLA, x * W, (.08 + y * .8) * hor[1], 9 * dpr, 9 * dpr, br); } cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; }
    /* lago visto de arriba: por franjas que se corren, más anchas cuanto más cerca */
    const la = im('lago-' + he), ln = im('lago-noche'), y0 = hor[1] - 1, y1 = borde[1] + 3, N = 12, Y = k => Math.round(y0 + (y1 - y0) * k / N)/* filas en píxeles enteros: si no, de noche se ven rayas */, lx = F * LAGO.lado * 2, tira = (i, al2) => { if (!i) return; cx.globalAlpha = al2; const hh = i.height * .955; for (let k = 0; k < N; k++) { const f0 = k / N, p = 1 + k * .55, dx = (Math.sin(t * .9 + k * 1.9) * 2.2 + Math.sin(t * 1.7 + k * .8)) * p * dpr, es = 1 + Math.sin(t * 1.3 + k * 1.1) * .01; cx.drawImage(i, 0, f0 * hh, i.width, hh / N, W / 2 - lx * es / 2 + dx, Y(k), lx * es, Y(k + 1) - Y(k)); } cx.globalAlpha = 1; };
    tira(la, 1); if (noche > .01) tira(ln, noche); if (dia > .01) tira(im('lago-dia'), dia);
    cx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const f = ((i * .618) % 1), br = Math.max(0, Math.sin(t * (1.6 + f) + i * 2.4)), y = y0 + (y1 - y0) * (.12 + f * .7), x = W / 2 - (.09 + Math.sin(i * 7.1) * .07) * F * (.6 + f * .5); luz(noche > .5 || dia > .5 ? BLA : ORO, x, y, (18 + f * 30) * dpr, (3 + f * 3) * dpr, br * (.75 - noche * .5)); } cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
    barca();
  }
  /* abajo del agua */
  { const y = borde[1], q = borde[2], i = im('abajo-' + he), x0 = W / 2 - 9 * q - sx * q, arr = Math.max(0, y - 8 * dpr), n = Math.max(12, W / (22 * dpr) | 0);
    cx.save(); cx.beginPath(); cx.moveTo(0, H); const L = []; for (let k = 0; k <= n; k++) { const x = k / n * W, yy = y - ola((x - W / 2) / q) * q; L.push(x, yy); cx.lineTo(x, yy); } cx.lineTo(W, H); cx.closePath(); if (y > -q) cx.clip();
    cx.fillStyle = he === 'hero' ? '#060d20' : '#07183f'; cx.fillRect(0, arr, W, H - arr); if (i) { const ex = Math.max(18 * q, W); cx.drawImage(i, W / 2 - ex / 2, y - .07 * q, ex, 32.07 * q); }
    /* rayos que se mueven y el resto del mar más hondo */
    cx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 5; k++) { const x = W / 2 + (((k * 3.7 + t * .12 * (k % 2 ? 1 : -1)) % 10 + 10) % 10 - 5) * q * 1.6, an2 = (.5 + .4 * Math.sin(k * 5)) * q, l = 11 * q, g = cx.createLinearGradient(0, y, 0, y + l), a = (.10 + .07 * Math.sin(t * .8 + k * 2)) * (1 - noche * .7) * (he === 'hero' ? .55 : 1); g.addColorStop(0, `rgba(150,225,205,${a})`); g.addColorStop(1, 'rgba(150,225,205,0)'); cx.fillStyle = g; cx.beginPath(); cx.moveTo(x, y - .1 * q); cx.lineTo(x + an2, y - .1 * q); cx.lineTo(x + an2 * 1.5 - l * .35, y + l); cx.lineTo(x - l * .35, y + l); cx.fill(); } cx.globalCompositeOperation = 'source-over';
    if (noche > .01) { cx.globalCompositeOperation = 'multiply'; cx.fillStyle = `rgb(${lerp(255, 72, noche) | 0},${lerp(255, 92, noche) | 0},${lerp(255, 140, noche) | 0})`; cx.fillRect(0, arr, W, H - arr); cx.globalCompositeOperation = 'source-over'; }
    cx.restore(); if (y > -q) { cx.beginPath(); for (let k = 0; k < L.length; k += 2) k ? cx.lineTo(L[k], L[k + 1]) : cx.moveTo(L[k], L[k + 1]); cx.lineWidth = .055 * q; cx.strokeStyle = noche > .5 ? `rgba(150,175,225,${.75 - noche * .25})` : 'rgba(235,250,240,.85)'; cx.stroke(); } }
  /* red y peces */
  const suelto = [], enRed = [], alAire = []; for (const p of peces) if (p.e === 0) { if (M !== 'portada') suelto.push(p); /* en la portada no: pasaban por detrás de las letras */ } else if (p.e === 1) enRed.push(p); else if (p.e === 2) (p.t < 0 ? enRed : alAire).push(p);
  for (const p of suelto) pez(p.T, p.x, p.y + Math.sin(t * 1.1 + p.f) * .12, p.z, p.d < 0, Math.sin(t * 1.3 + p.f) * .12, p.s, t + p.f); cero();
  const pinta = (k, e) => { const n = k + '-' + rama; figura(k, HE[n + '.webp'], 0, 0, 0, e); if (noche > .04 && NOCHE[n]) figura(k, NOCHE[n], 0, 0, 0, e, noche); }; let r = null;
  if (VE.red) { r = proj(nx, ny, 2.75); const m = yo.mano(), c = proj(nx, ny + 1.1, 2.75), g = -Math.sin(t * 2.3) * .06, q = r[2]; cx.lineCap = 'round'; cx.strokeStyle = noche > .5 ? '#a08a64' : '#d9b676'; cx.lineWidth = Math.max(1.5, .036 * q); cx.beginPath(); cx.moveTo(m[0], m[1]); cx.lineTo(c[0], c[1]); cx.stroke(); cx.lineWidth = Math.max(1, .022 * q); cx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .6, b = proj(nx + Math.cos(a) * .83 * abre_, ny, 2.75 + Math.sin(a) * .83 * abre_); cx.moveTo(c[0], c[1]); cx.lineTo(b[0], b[1]); } cx.stroke();
    cx.setTransform(Math.cos(g), Math.sin(g), -Math.sin(g), Math.cos(g), r[0], r[1]); cx.scale(abre_, hondo / .95); pinta('red', q / S); cero(); r.g = g; }
  for (const p of enRed) pez(p.T, p.x, p.y, p.z, p.d < 0, (p.d < 0 ? -1 : 1) * Math.sin(t * 14 + p.f) * .4 + (p.i % 2 ? .5 : -.4), Math.min(.72, p.s * .62), t * 1.5 + p.f); cero();
  if (r) { cx.setTransform(Math.cos(r.g), Math.sin(r.g), -Math.sin(r.g), Math.cos(r.g), r[0], r[1]); cx.scale(abre_, hondo / .95); pinta('red-frente', r[2] / S); cero(); }
  for (const p of alAire) { const k = p.kk || 0; pez(p.T, p.x, p.y, p.z, false, t * 9 + p.f, Math.min(.95, p.s * lerp(.62, .9, k)) * (k > .85 ? (1 - k) / .15 : 1), t * 1.5); } cero();
  /* salen del agua y vuelven a entrar: nunca pasan por encima de los textos */
  cx.save(); cx.beginPath(); cx.rect(0, 0, W, borde[1] + 5 * dpr); cx.clip(); for (const s of saltan) if (s.on) pez(s.T, s.x, s.y, s.z, s.dx < 0, Math.cos(Math.PI * s.k) * 1.05, s.T.s * .95, t * 1.3); cero(); cx.restore();
  if (sandalia.v > 0 && HE['sandalia.webp']) { const k = 1 - sandalia.v, q = proj(.4, .3 + Math.sin(Math.PI * k) * 2, 2.9), g = t * 4; cx.setTransform(Math.cos(g), Math.sin(g), -Math.sin(g), Math.cos(g), q[0], q[1]); figura('sandalia', HE['sandalia.webp'], 0, 0, 0, q[2] / S); cero(); }
  if (estr > .01) { const q = proj(luce[0], luce[1], 3), u = q[2] * estr; luz(ORO, q[0], q[1], 2.1 * u, 2.1 * u, .9); luz(EST, q[0], q[1], 1.3 * u, 1.3 * u, 1); luz(BLA, q[0], q[1], .8 * u, .8 * u, 1); luz(BLA, q[0], q[1], .5 * u, .5 * u, 1); cx.globalAlpha = 1; }
  cx.globalCompositeOperation = 'lighter'; for (const b of bur) if (b.l > 0) { const q = proj(b.x, b.y, b.z), d = .095 * q[2]; if (q[1] > -20 && q[1] < H + 20) luz(b.c, q[0], q[1], d, d, b.l / b.L); } cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
}
function barca() {
  ancla = proj(0, barY, 0); const e = ancla[2] / S, B = HE['barca.webp'], D = HE['borda.webp'], quien = Object.keys(P).filter(k => P[k].ve), todo = () => { cx.save(); cx.translate(ancla[0], ancla[1]); cx.rotate(giro); cx.translate(-ancla[0], -ancla[1]); figura('barca', B, 0, ancla[0], ancla[1], e); quien.reverse().forEach(k => P[k].dibuja()); figura('borda', D, 0, ancla[0], ancla[1], e); cx.restore(); };
  if (noche < .03) { todo(); return; }
  const w = 660 * e | 0, h = 640 * e | 0, x0 = ancla[0] - w / 2 | 0, y0 = ancla[1] - 560 * e | 0; if (!capa || Math.abs(capa.width - w) > 3 || Math.abs(capa.height - h) > 3) { capa = tela(w, h); capa.x = capa.getContext('2d'); }
  const c = capa.x, pri = cx; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); c.translate(-x0, -y0); enCapa(c, todo); c.setTransform(1, 0, 0, 1, 0, 0);
  const par = .9 + .1 * Math.sin(t * 17) * Math.sin(t * 7.3), fl = escalon(noche, .3, .6), lx = ancla[0] - x0 + 192 * e, ly = ancla[1] - y0 - 292 * e;
  /* lejos de la lámpara es de noche; cerca, apenas dorado */
  c.globalCompositeOperation = 'source-atop'; const g = c.createRadialGradient(lx, ly, 0, lx, ly, 520 * e), lu = fl * par, oc = noche * .6; g.addColorStop(0, `rgba(${16 + 239 * fl | 0},${20 + 150 * fl | 0},${62 + 10 * fl | 0},${lerp(oc, .22, lu)})`); g.addColorStop(.5, `rgba(${16 + 54 * fl | 0},${20 + 10 * fl | 0},${62 - 14 * fl | 0},${lerp(oc, .36, lu)})`); g.addColorStop(1, `rgba(16,20,62,${oc})`); c.fillStyle = g; c.fillRect(0, 0, w, h);
  pri.drawImage(capa, x0, y0); if (fl > 0) { pri.globalCompositeOperation = 'lighter'; const q = [x0 + lx, y0 + ly]; luz(LUZ, q[0], q[1], 1.0 * ancla[2] * par, 1.0 * ancla[2] * par, fl); luz(LUZ, q[0], q[1], 3.4 * ancla[2], 3.4 * ancla[2], .28 * fl * par); pri.globalCompositeOperation = 'source-over'; pri.globalAlpha = 1; }
}

/* 30 cuadros por segundo alcanzan y le dejan lugar al celular para armar el mundo; si igual no llega, baja la nitidez */
/* en el iPhone cada cuadro hecho aparte se muestra enseguida, aunque la página esté ocupada, pero además queda uno guardado hasta que la página lo recibe: si no responde se dibuja más espaciado, para no juntar memoria */
let ult0 = 0, lento = 0, cuad = 0, peor = 0; const c0_ = () => performance.now(); const pide = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);
function cuadro(a) { if (!vive) return; pide(cuadro); const sin = o.worker ? c0_() - latido : 0; if (a - ult0 < (o.ios && sin > 400 ? (sin > 2500 ? 250 : sin > 800 ? 80 : 30) : M === 'portada' ? 15 : 30)) return; if (M !== 'portada' && a - ult0 < 2e4 && (!o.ios || sin <= 800)) peor = Math.max(peor, a - ult0); const d = Math.min(1, (a - ult0) / 1000); ult0 = a; const c0 = performance.now(); paso(Math.min(.05, d)); dibuja(); const c1 = performance.now() - c0; if (++cuad > 30) { lento = lerp(lento, c1, .05); if (lento > 14 && dpr > .8) { dpr = Math.max(.75, dpr * .8); lento = 0; cuad = 0; mide(); dibuja(); } } }
mide(); P.hero = persona('hero', .4, 0, -.05); P.kids = persona('kids', -.78, 0, .12);
/* lo primero que se ve: el lago, la barca y los dos. Lo demás entra solo cuando llega */
await Promise.all(['cielo.jpg', 'lago-kids.jpg', 'abajo-kids.jpg', 'barca.webp', 'borda.webp', 'kids-quieto.webp', 'hero-quieto.webp'].map(abre));
orden.push('kids-quieto', 'hero-quieto'); rama = 'kids'; trae(); portada(); camY = .55; if (!o.foto) paso(.016); dibuja(); pide(cuadro); pm({ q: 'vivo' });
function trae() { TIPO.forEach((T, k) => abre('pez-kids' + k + '.webp').catch(() => {})); abre('sandalia.webp').catch(() => {}); ['cielo-noche', 'lago-noche', 'cielo-dia', 'lago-dia'].forEach(n => baja_(n + '.jpg').catch(() => {})); ['saluda', 'rie', 'festeja'].forEach(a => ['kids', 'hero'].forEach(k => baja_(k + '-' + a + '.webp').catch(() => {}))); }
return m => { latido = performance.now(); switch (m.q) {
  case 'toca': toca(m.x, m.y); break; case 'mueve': dedoX = mundoX(m.x); break; case 'suelta': suelta(); break;
  case 'sube': subeA = m.v; if (m.ya) sube = m.v; break; case 'tam': an = m.w; al = m.h; mide(); dibuja(); break; case 'empieza': empieza(m.rama, m.primera); break; case 'portada': portada(); break;
  case 'avance': meta = Math.max(meta, m.f); velo = Math.max(.004, (meta - carga) / Math.max(.3, (m.ms || 300) / 1000)); break;
  case 'listo': lista = true; meta = 1; velo = 1.2; pm({ q: 'peor', v: peor }); break;
  case 'estado': pm({ q: 'estado', M, carga, pts, ny, hecha, lista, dpr, cuadros: cuad, ms: lento, abiertas: orden.slice(), nadan: peces.filter(p => p.e === 0).length, vista: peces.filter(p => { if (p.e !== 0) return false; const a = pantalla(p.x, p.y, p.z); return a[0] > 0 && a[0] < an && a[1] < al; }).length, saltan: (s => s && pantalla(s.x, s.y, s.z))(saltan.find(s => s.on && s.y > .4)) }); break;
  case 'chau': vive = false; for (const n in HE) cierra(n); for (const n in NOCHE) { NOCHE[n].width = 0; delete NOCHE[n]; } if (capa) capa.width = 0; if (!o.worker) lienzo.width = lienzo.height = 0; break; } };
}
