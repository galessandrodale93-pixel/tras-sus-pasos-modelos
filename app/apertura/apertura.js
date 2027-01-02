/* La apertura de Hero, solo para quien recién empieza: el corto «La última red», el botón «Correr» que flota cuando está
   terminando, y la corrida: ya es el personaje del jugador, bajo la lluvia, con la lámpara que se le apagó en el agua, hasta la
   casa del fuego para volver a encenderla. Las lámparas del camino se prenden a su paso. Después Eleazar cuenta la historia
   con las chispas del fuego y el juego sigue como siempre.
   Si algo falla, o el video no baja, nunca frena la entrada: se saltea y queda el comienzo de siempre. Para apagarla: ?apertura=0 */
const VID = '43ca3b_04410a1be2a04780986f456064e1be43', BOTON = 76.6;
/* lo que se dice en el corto, para los subtítulos [desde, hasta, texto] */
export const SUBS = [[.2, 1.7, 'Con esto ya estamos.'], [2.4, 3.6, 'Volvamos.'], [4, 5.4, '¿Otra?'], [7.4, 9, 'Es por él, ¿no?'], [9.8, 12, 'Una más, la última.'], [19.1, 21.7, '¿Comió algo hoy tu papá?'], [22.4, 25, 'Tomá, llevale esto.'], [25.7, 27.3, 'Yo ya comí.'],
  [44.8, 46, '¡Agarrate!'], [47.6, 49.8, '¡Soltá la red! ¡Nos hunde!'], [50.3, 52, '¡Soltala, por favor!'], [61.6, 63.8, 'La red se fue.'], [64, 66.2, 'Vos no.'], [67.5, 69.7, '¿Ves ese fuego?'], [70.3, 72.1, 'Ahí no vive nadie.'], [75.5, 77, 'Encendela.']];
/* la corrida, en metros del mundo: entra al camino por el campo y lo sigue hasta la casa, al lado de la primera parada */
const RUTA = [[22, -18], [12, -36], [1, -56], [-2, -72], [-7, -88], [-9, -102], [-15, -110]], CASA = [-22.5, -121], ROSTRO = Math.atan2(6, 11);
const $c = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const marca = k => { try { if (window.khMarca) window.khMarca(k); else (window.khCola = window.khCola || []).push(k); } catch (e) {} };
const LLAMA = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M33 5c3 10 15 15 15 30a16 16 0 0 1-32 0c0-8 5-12 8-18 2 4 4 6 6 7 2-6 3-12 3-19z" fill="currentColor"/><path d="M32 33c2 5 7 7 7 13a7 7 0 0 1-14 0c0-5 5-8 7-13z" fill="#FFD986"/></svg>';
const CORRE = '<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="41" cy="11" r="6" fill="currentColor" stroke="none"/><path d="M35 23 25 38l11 7-3 14M25 38l-6 9H7M35 23l-13-1-7 9M35 23l8 10 10-1"/></svg>';
/* con el celular derecho el corto se ve entero pero chico */
const GIRA = '<p class="ape-gi"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M20.5 8a9 9 0 0 1 0 8M3.5 16a9 9 0 0 1 0-8"/></svg><span>Girá el celular para verlo en grande</span></p>';
const K = window.KHA = { on: false, tapa: false, calla: false, paso: '', corto: 0, listo: 0 };
let W = null, S = null, T = null, A = null, css = null;

export function toca(P, nuevo) { const nv = performance.getEntriesByType('navigation')[0], q = new URL((nv && nv.name) || location.href).searchParams.get('apertura'); /* la portada limpia la dirección: se mira la de cuando se abrió */ if (q === '0') return false; if (q === '1') return true; const i = P.inicio; return !Object.keys(P.done || {}).length && !!(i ? i.on && !i.fin && !i.g && i.ap !== 2 && (i.ap === 1 || nuevo) : nuevo); } /* nuevo: nunca entró (game.js, yaEntro); ap 1: vio el corto y se fue antes de llegar a la casa */
/* los estilos y el video se piden antes, mientras se arma el mundo */
export function prepara() { if (css) return; css = $c('link'); css.rel = 'stylesheet'; css.href = new URL('./apertura.css', import.meta.url).href; document.head.appendChild(css); }
const calidad = () => { const c = navigator.connection || {}, t = matchMedia('(pointer: coarse)').matches; if (c.saveData || /2g|3g/.test(c.effectiveType || '') || c.downlink < 2) return 360; return t || navigator.deviceMemory < 4 || c.downlink < 5 ? 480 : innerWidth * devicePixelRatio > 1700 ? 1080 : 720; };
const parado = () => W && W.parado();

/* w: lo que presta el mundo (walk3d.js). Devuelve cuando terminó todo */
export async function abre(w) {
  W = w; S = w.S; T = w.THREE; const I = w.inicio(), yo = S; 
  K.on = true; K.corto = K.listo = 0; K.enCorto = enCorto; document.body.classList.add('ape', 'ape-v'); prepara();
  try {
    arma(); marca('ap-llega'); const visto = I.ap === 1, f = film(visto);
    await sinNada(); if (W.viva() !== yo) throw 0;
    if (!K.corto) await f.corre(); K.listo = 1; if (W.viva() !== yo) throw 0;
    I.ap = 1; W.save(); await pronto(); if (W.viva() !== yo) throw 0; await corrida(f); if (W.viva() !== yo) throw 0;
    I.ap = 2; W.save(); await historia(); marca('ap-fin');
  } catch (e) { if (e) { console.warn('apertura', e); marca('ap-falla'); } I.ap = I.ap || 2; }
  cierra(); return true;
}
/* la pesca de la carga y la sala se van primero; el corto ya espera negro debajo */
const sinNada = () => new Promise(q => { const v = () => { if (!document.querySelector('#kp:not(.chau),.v3lobby:not(.off):not(.out)') && !parado()) q(); else setTimeout(v, 120); }; v(); });

/* el mundo muestra lo nuevo recién a los 1,5 s de empezar a dibujarlo: se espera eso detrás del negro, así la lluvia y las lámparas están desde el primer instante (con el botón a la vista ya pasó) */
const pronto = () => new Promise(q => { const t0 = Date.now(), v = () => { if (!A || (A.fr > 7 && A.v0 && Date.now() - A.v0 > 1900) || Date.now() - t0 > 5000) q(); else setTimeout(v, 80); }; v(); });

/* el corto que sale de la red llena (app/pesca/corto.js) es el de siempre, en español. Acá se le suman los subtítulos y, cuando está terminando, el botón «Correr» que flota. Solo si ese no toca (inglés, portugués, o un aparato sin la pesca) se usa el de abajo */
function enCorto(v, salta, cierraCorto) {
  K.corto = 1; K.calla = true; /* la música del mundo espera hasta que se enciende el fuego */ try { const I = W.inicio(); I.ap = 1; W.save(); } catch (e) {}
  const el = $c('div', 'ape ape-film ape-enc', `<p class="ape-sub" aria-live="polite"></p>${GIRA}<button type="button" class="ape-b"><i>${CORRE}</i><b>Correr</b></button>`), sb = el.querySelector('.ape-sub'), b = el.querySelector('.ape-b'); document.body.appendChild(el); let ult = '', fin = false;
  const ya = () => { if (fin) return; fin = true; marca('ap-corre'); sale(); cierraCorto(); }, sale = () => { clearInterval(t); removeEventListener('keydown', tecla); el.remove(); K.listo = 1; }, tecla = e => { if (b.classList.contains('on') && /^(Enter|Space|KeyE|KeyW|ArrowUp)$/.test(e.code)) { e.preventDefault(); ya(); } };
  b.onclick = e => { e.stopPropagation(); ya(); }; addEventListener('keydown', tecla);
  const t = setInterval(() => { if (!v.isConnected) return sale(); const c = v.currentTime, s = v.ended ? null : SUBS.find(q => c >= q[0] && c < q[1]), tx = s ? s[2] : ''; if (tx !== ult) { ult = tx; if (tx) sb.textContent = tx; sb.classList.toggle('on', !!tx); }
    if ((c >= BOTON || v.ended) && !b.classList.contains('on')) { K.listo = 1; /* el mundo vuelve a dibujarse seguido: cuando toca ya está fluido */ salta.hidden = true; salta.style.display = 'none'; b.classList.add('on'); } }, 100);
}

/* ---------- el corto de respaldo ---------- */
function film(visto) {
  const el = $c('div', 'ape ape-film', `<video playsinline webkit-playsinline preload="auto" disablepictureinpicture></video><p class="ape-sub" aria-live="polite"></p>${GIRA}<button type="button" class="ape-x">Saltar ›</button><button type="button" class="ape-b"><i>${CORRE}</i><b>Correr</b></button>`);
  document.body.appendChild(el); const v = el.querySelector('video'), sb = el.querySelector('.ape-sub'), x = el.querySelector('.ape-x'), b = el.querySelector('.ape-b'); let fin = null, listo = false, tope = 0, ult = '', rel = 0;
  const baja = () => { v.src = `https://video.wixstatic.com/video/${VID}/${calidad()}p/mp4/file.mp4`; };
  const muestra = () => { if (listo) return; listo = true; K.tapa = false; /* el mundo se vuelve a dibujar atrás: cuando se toca ya está fluido */ x.hidden = true; b.classList.add('on'); try { b.focus({ preventScroll: true }); } catch (e) {} };
  const sale = como => { if (!fin) return; const f = fin; fin = null; clearInterval(rel); removeEventListener('keydown', tecla); K.tapa = false; marca(como); f(); };
  const tecla = e => { if (!listo || !/^(Enter|Space|KeyE|KeyW|ArrowUp)$/.test(e.code)) return; e.preventDefault(); sale('ap-corre'); };
  x.onclick = () => { marca('ap-salta'); sale('ap-corre'); }; b.onclick = () => sale('ap-corre');
  return { el,
    corre: () => new Promise(q => {
      fin = q; addEventListener('keydown', tecla); if (visto) { muestra(); return; }
      baja(); K.tapa = true; K.calla = true; const t0 = Date.now(); let ant = -1, quieto = 0;
      const dale = () => { const p = v.play(); if (p) p.catch(er => { if (!er || er.name !== 'NotAllowedError') return; /* sin un toque previo el navegador no deja sonar: se pide uno */ if (!v.paused || v.dataset.pide) return; v.dataset.pide = 1; const o = $c('button', 'ape-b on', `<i><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 14l28 18-28 18z" fill="currentColor"/></svg></i><b>Empezar</b>`); o.type = 'button'; el.appendChild(o); o.onclick = () => { o.remove(); delete v.dataset.pide; quieto = Date.now(); dale(); }; }); };
      quieto = t0; dale(); v.onplaying = () => { if (!tope) { tope = 1; marca('ap-video'); } };
      v.onended = muestra; v.onerror = () => { marca('ap-sinvideo'); muestra(); };
      rel = setInterval(() => { const t = v.currentTime; if (document.hidden || parado()) { if (!v.paused) { v.pause(); v.dataset.pausa = 1; } quieto = Date.now(); return; } if (v.dataset.pausa) { delete v.dataset.pausa; dale(); }
        const s = SUBS.find(q2 => t >= q2[0] && t < q2[1]), tx = s ? s[2] : ''; if (tx !== ult) { ult = tx; if (tx) sb.textContent = tx; sb.classList.toggle('on', !!tx); }
        if (t >= BOTON) muestra(); if (t !== ant || v.dataset.pide) { ant = t; quieto = Date.now(); } else if (!listo && Date.now() - quieto > 12000) { marca('ap-sinvideo'); muestra(); } }, 100);
    }),
    chau: () => { el.classList.add('va'); const t = setInterval(() => { v.volume = Math.max(0, v.volume - .1); }, 60); setTimeout(() => { clearInterval(t); v.pause(); v.removeAttribute('src'); v.load(); el.remove(); }, 950); } };
}

/* ---------- la noche: es la corrida que se filmó el 31/12 (docs/agentes-web/noche_clip.py), ahora para jugarla ---------- */
const M = {};
const mat = (k, o, basic) => M[k] || (M[k] = new T[basic ? 'MeshBasicMaterial' : 'MeshStandardMaterial'](o));
function halo() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 'rgba(255,240,200,1)'], [.12, 'rgba(255,205,120,.6)'], [.4, 'rgba(255,150,60,.16)'], [1, 'rgba(255,120,40,0)']].forEach(([p, k]) => g.addColorStop(p, k)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function puertaLuz() { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(40, 104, 4, 34, 84, 92); [[0, '#FFD588'], [.3, '#E0913C'], [.65, '#8A4518'], [1, '#2C1408']].forEach(([p, k]) => g.addColorStop(p, k)); x.fillStyle = g; x.fillRect(0, 0, 64, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
const spr = (e, o, col) => { const m = new T.Sprite(new T.SpriteMaterial({ map: A.G1, color: col || '#FFFFFF', transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.scale.set(Math.max(.001, e), Math.max(.001, e), 1); A.g.add(m); return m; };
/* el charco de luz sigue el relieve del suelo */
function charco(x, z, r) { const h = S.W.hAt, g = new T.PlaneGeometry(r * 2, r * 2, 14, 14); g.rotateX(-Math.PI / 2); const P = g.attributes.position, y0 = h(x, z); for (let i = 0; i < P.count; i++) P.setY(i, h(x + P.getX(i), z + P.getZ(i)) + .06 - y0); const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: A.G1, color: '#FF9A40', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.position.set(x, y0, z); m.renderOrder = 3; A.g.add(m); return m; }
function arma() {
  for (const k in M) delete M[k]; const g = new T.Group(); g.userData.keep = 1; g.userData.ape = 1; /* se ve desde el primer cuadro */ S.scene.add(g); A = { g, L: [], t: 0, pr: 3.1, re: -1, cl: 1, llu: 1, chis: null, oc: new Set() }; const h = (x, z) => S.W.hAt(x, z); A.G1 = halo();
  /* pilas de piedra con su cuenco, una cada 8 m, de un lado y del otro del camino */
  A.c = new T.CatmullRomCurve3(RUTA.map(([x, z]) => new T.Vector3(x, 0, z))); A.lar = A.c.getLength(); const n = Math.round(A.lar / 8), mt = mat('p', { color: '#5E666C', roughness: 1 }), mc = mat('b', { color: '#8A5A3A', roughness: .9, side: T.DoubleSide }), st = new T.BoxGeometry(.5, .24, .42), pl = new T.SphereGeometry(.17, 10, 6, 0, 6.283, 1.35, 1.6);
  for (let i = 0; i < n; i++) {
    const u = (i + .6) / n, p = A.c.getPointAt(u), q = A.c.getTangentAt(u); let sd = i % 2 ? 1 : -1, x = p.x - q.z * sd * 2.1, z = p.z + q.x * sd * 2.1; if (W.blocked(x, z)) { sd = -sd; x = p.x - q.z * sd * 2.1; z = p.z + q.x * sd * 2.1; } const y = h(x, z);
    for (let k = 0; k < 4; k++) { const b = new T.Mesh(st, mt), e = 1.12 - k * .1; b.position.set(x + (k % 2 ? .03 : -.03), y + .1 + k * .235, z + (k % 2) * .03); b.rotation.set((k % 2) * .04, k * .9 + x, (k % 3) * .03); b.scale.set(e, 1, e); b.castShadow = true; g.add(b); }
    const c = new T.Mesh(pl, mc); c.position.set(x, y + 1.04, z); g.add(c); S.cols.push({ x0: x - .25, x1: x + .25, z0: z - .25, z1: z + .25, cx: x, cz: z, r: .25 }); A.L.push({ x, y, z, on: 0, g: spr(2.6, 0), n: spr(.5, 0), /* con su tamaño desde el principio: el ahorro de dibujo descarta lo que nace sin medida */ p: charco(x, z, 4.4) }); A.L[i].g.position.set(x, y + 1.2, z); A.L[i].n.position.set(x, y + 1.16, z);
  }
  /* la casa, con el fuego en la puerta: es la luz que se ve a lo lejos */
  const [cx, cz] = CASA, H = W.casa(), yc = h(cx, cz) - .05; W.pone(H, cx, cz, ROSTRO, yc, S.cols);
  const lado = (a, b) => [cx + a * Math.cos(ROSTRO) + b * Math.sin(ROSTRO), cz - a * Math.sin(ROSTRO) + b * Math.cos(ROSTRO)], fu = lado(H.dx + 1.9, H.d / 2 + 2.4); A.fu = { x: fu[0], z: fu[1], y: h(fu[0], fu[1]) };
  const pu = lado(H.dx, H.d / 2 + .1), pm = new T.Mesh(new T.PlaneGeometry(1.03, 2), mat('pu', { map: puertaLuz(), fog: false }, true)); pm.position.set(pu[0], yc + 1.03, pu[1]); pm.rotation.y = ROSTRO; g.add(pm);
  W.fogata(g, A.fu.x, A.fu.y, A.fu.z, 1.5); S.cols.push({ x0: fu[0] - .8, x1: fu[0] + .8, z0: fu[1] - .8, z1: fu[1] + .8, cx: fu[0], cz: fu[1], r: .85 });
  A.B = [spr(20, .9, '#FFC870'), spr(4, 1, '#FFE9B0')]; A.B.forEach(b => b.position.set(A.fu.x, A.fu.y + 1.5, A.fu.z)); A.fp = charco(A.fu.x, A.fu.z, 7); A.fp.material.opacity = .55;
  A.plf = W.luz('#FF9A42', 12, 22, 1.4); A.plf.position.set(A.fu.x, A.fu.y + 1.7, A.fu.z); g.add(A.plf);
  /* la luz cálida que acompaña a quien corre */
  A.luz = W.luz('#FFAA55', 9, 14, 1.5); g.add(A.luz); A.sue = charco(S.av.position.x, S.av.position.z, 3.2);
  const el = lado(H.dx + 3.6, H.d / 2 + 2.9); A.ele = W.gente('esc', el[0], el[1], Math.atan2(RUTA[6][0] - el[0], RUTA[6][1] - el[1]));
  const nR = A.nR = matchMedia('(pointer: coarse)').matches ? 1100 : 1700; A.rp = new Float32Array(nR * 6); A.r0 = []; for (let i = 0; i < nR; i++) A.r0.push([(Math.random() - .5) * 26, Math.random() * 10, (Math.random() - .5) * 30]); const gR = new T.BufferGeometry(); gR.setAttribute('position', new T.BufferAttribute(A.rp, 3)); A.ll = new T.LineSegments(gR, new T.LineBasicMaterial({ color: '#9FC0E6', transparent: true, opacity: .24, depthWrite: false })); A.ll.frustumCulled = false; g.add(A.ll);
  lampara(false); const a = S.av.position, [x0, z0] = RUTA[0]; a.x = x0; a.z = z0; S.gy = S.cy = null; S.yaw = Math.atan2(RUTA[1][0] - x0, RUTA[1][1] - z0); S.av.rotation.y = S.yaw; S.camYaw = 0; S.camOk = 0; S.camPitch = .07; S.camDist = 3.3; A.fov = S.camera.fov; S.camera.fov = innerHeight > innerWidth ? 58 : 50; S.camera.updateProjectionMatrix();
  S.lluvia = 0; S.moodForce = ['night', 1]; S.nk = 1; A.col = new T.Color(); S.ape = tick; W.sinRegalo(); limpia();
}
/* con la tormenta no hay nadie afuera ni carteles ni luces de otras cosas: se guardan y vuelven al terminar */
function limpia() { const a = S.av.position, no = o => { if (o.visible) { o.visible = false; A.oc.add(o); } };
  S.scene.children.forEach(o => { if (o === S.W.sky || o === S.av || o === A.g || o === A.ele || !o.visible || o.isLight || o.isInstancedMesh || (o.userData && o.userData.terrain)) return; const q = o.position; if (o.isSprite) return no(o); if (o.isGroup && o.children.length < 7 && o.children.some(c => c.isSprite)) return no(o); /* las marcas que brillan */ if (o.isMesh) { const k = o.geometry; if (k.type === 'CylinderGeometry' && o.material.transparent && k.parameters.height >= 3) no(o); return; } if (Math.hypot(q.x - a.x, q.z - a.z) < 60) { let sk = 0; o.traverse(m => { if (m.isSkinnedMesh) sk = 1; }); if (sk) no(o); } });
  ((S.sv && S.sv.picks) || []).forEach(no); [S.belenStar, S.wpObj, S.wpArrow, S.advStar].concat(...(S.doors || []).map(o => [o.g, o.ar])).forEach(o => o && no(o)); }
/* la llama y la luz de la lámpara que lleva en la mano */
function lampara(si, luz = si) { try { const l = S.av.userData.h3.lamp; l.children.forEach(o => { if (o.isPointLight) { if (o.userData.i0 == null) o.userData.i0 = o.intensity; o.intensity = luz ? o.userData.i0 : 0; } else if (o.material && o.material.isMeshBasicMaterial) o.visible = si; }); } catch (e) {} }
/* corre en cada cuadro, justo antes de dibujar */
function tick(dt, t) {
  if (!A) return; A.t += dt; A.fr = (A.fr || 0) + 1; if (!A.v0 || Date.now() - A.ul > 1e4) { A.v0 = Date.now(); A.fr = 0; } A.ul = Date.now(); const a = S.av.position, f = S.yaw, sx = Math.sin(f), cz = Math.cos(f), corre = K.paso !== 'fin', fl = .92 + Math.sin(t * 13) * .05 + Math.sin(t * 7.3) * .04, d = Math.hypot(a.x - A.fu.x, a.z - A.fu.z);
  for (const l of A.L) { if (!l.on && K.paso === 'corre' && Math.hypot(l.x - a.x, l.z - a.z) < 9) { l.on = t; nota(A.n = (A.n || 0) + 1); }
    const e = l.on ? t - l.on : 0, k = l.on ? Math.min(1, e / .22) : 0, b = l.on ? 1 + Math.exp(-e * 3.2) * 1.5 : 0, q = fl * (1 + Math.sin(t * 9 + l.x) * .04); l.g.scale.setScalar(Math.max(.6, 2.6 * k * b * q)); l.g.material.opacity = .9 * k; l.n.scale.setScalar(Math.max(.2, .5 * k * q)); l.n.material.opacity = k; l.p.material.opacity = .6 * k * Math.min(1.7, b); }
  A.plf.intensity = corre && A.luz.intensity > 0 ? 0 : 12 * fl; A.B[0].scale.setScalar(Math.max(2.8, Math.min(22, d * .22)) + Math.sin(t * 1.1) * .4); A.B[1].scale.setScalar(Math.max(.9, Math.min(4.5, d * .05))); { const y = A.fu.y + Math.max(.75, Math.min(2, d * .06)); A.B[0].position.y = A.B[1].position.y = y; }
  /* terminada la historia, Eleazar se va cuando nadie lo mira de cerca o cuando vuelve en el capítulo */
  if (!corre) { if (A.ele && (d > 16 || W.cinePaso())) { W.saca(A.ele); A.ele = null; } return; }
  for (const id in S.markers) S.markers[id].visible = false; ((S.sv && S.sv.picks) || []).forEach(o => { o.visible = false; }); if ((A.li = (A.li || 0) + dt) > .6) { A.li = 0; if (K.paso === 'corre') limpia(); } A.oc.forEach(o => { o.visible = false; });
  /* su luz: cálida en el piso. Al llegar, esa misma luz pasa a ser la del fuego (en los celulares hay una sola y no puede haber un tramo a oscuras) */
  const sola = !K.paso || K.paso === 'corre', k = sola ? Math.max(0, Math.min(1, (d - 5) / 9)) : 0, e = 1 - k; A.luz.position.set(a.x + sx * .55 + cz * .45, a.y + 1.15, a.z + cz * .55 - sx * .45); A.luz.position.lerp(A.plf.position, e); A.luz.distance = 14 + 9 * e; A.luz.intensity = (9 + 7 * e) * fl;
  A.sue.position.set(a.x + sx * .6, S.W.hAt(a.x, a.z) + .03, a.z + cz * .6); A.sue.material.opacity = Math.max(0, .32 * fl * k);
  /* la lluvia afloja a medida que llega, y se corta cuando la lámpara se enciende */
  if (K.paso === 'corre') A.llu = Math.max(.35, Math.min(1, (d - 4) / 45)); else if (K.paso) A.llu = Math.max(0, A.llu - dt * .3);
  if (A.ru) A.ru.gain.setTargetAtTime(A.llu > .01 ? .03 + .2 * A.llu : .0001, A.ac.currentTime, .4);
  A.ll.visible = A.llu > .01; if (A.ll.visible) { const p = A.rp; for (let i = 0; i < A.nR; i++) { const r = A.r0[i]; r[1] -= dt * 11; if (r[1] < -.3) r[1] += 10; const x = a.x + r[0], y = a.y + r[1], z = a.z + r[2], j = i * 6; p[j] = x; p[j + 1] = y; p[j + 2] = z; p[j + 3] = x + .03; p[j + 4] = y - .34; p[j + 5] = z; } A.ll.geometry.attributes.position.needsUpdate = true; A.ll.geometry.setDrawRange(0, 2 * Math.ceil(A.nR * Math.min(1, A.llu + .1))); }
  clima(dt); if (A.chis) chispas(dt, t);
}
/* el cielo azul de la tormenta; al encender la lámpara se abre en una noche con estrellas */
function clima(dt) {
  if (K.paso && K.paso !== 'corre') A.cl = Math.max(0, A.cl - dt * .4); S.daySig = ''; S.dayAcc = 9; if (A.cl <= 0) return;
  const w = S.W, u = w.sky.material.uniforms, c = A.col, k = A.cl, m = (o, p, v) => { o[p] += (v - o[p]) * k; }, co = (o, v) => o.lerp(c.set(v), k);
  m(w.sunL, 'intensity', .5); co(w.sunL.color, '#6FA0D8'); m(w.hemi, 'intensity', .2); co(w.hemi.color, '#3A6488'); co(w.hemi.groundColor, '#0A1014'); co(S.scene.fog.color, '#0B1C28'); m(S.scene.fog, 'density', .0125); co(u.top.value, '#02060C'); co(u.mid.value, '#081722'); co(u.hor.value, '#1A3A48'); co(u.gnd.value, '#0B1C28'); m(u.kb, 'value', .15); m(u.stars, 'value', 0); u.tnt.value.lerp(c.setRGB(.6, .95, 1.1), k); m(S.renderer, 'toneMappingExposure', 1.05);
  /* relámpago: uno cada tanto, con su trueno después */
  if (K.paso === 'corre' && (A.pr -= dt) < 0) { A.pr = 11 + Math.random() * 6; A.re = 0; setTimeout(trueno, 800 + Math.random() * 700); }
  if (A.re >= 0) { const q = A.re += dt, z = q < .07 ? 1 : q < .13 ? .15 : q < .2 ? .8 : Math.max(0, .6 - (q - .2) * 2); if (q > .6) A.re = -1; if (z) { w.sunL.intensity += 3.2 * z; w.sunL.color.set('#CFE4FF'); w.hemi.intensity += 1.1 * z; u.kb.value += .5 * z; S.scene.fog.density -= .005 * z; } }
}

/* ---------- sonido: la lluvia, el trueno y cada lámpara (ruido y notas cortas; la música es siempre la de Gui) ---------- */
function ruido(c, s) { const b = c.createBuffer(1, c.sampleRate * s | 0, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function llueve() { try { const c = A.ac = W.ctx(), s = c.createBufferSource(), f = c.createBiquadFilter(), p = c.createBiquadFilter(), g = A.ru = c.createGain(), v = A.vo = c.createGain(); v.gain.value = W.vol(); s.buffer = ruido(c, 3); s.loop = true; f.type = 'lowpass'; f.frequency.value = 5200; p.type = 'highpass'; p.frequency.value = 500; g.gain.value = .0001; g.gain.setTargetAtTime(.25, c.currentTime, .5); s.connect(f).connect(p).connect(g).connect(v).connect(c.destination); s.start(); A.rs = s; } catch (e) {} }
function trueno() { if (!A || !A.ac || K.paso !== 'corre') return; try { const c = A.ac, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = ruido(c, 3); f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(55, t + 2.6); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.55, t + .12); g.gain.exponentialRampToValueAtTime(.0001, t + 2.8); s.connect(f).connect(g).connect(A.vo); s.start(); } catch (e) {} }
const NOT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
function nota(i, v = .1, d = .9) { if (!A || !A.ac) return; try { const c = A.ac, t = c.currentTime, f = 293.7 * 2 ** (NOT[Math.min(NOT.length - 1, i)] / 12); [1, 2.01].forEach((m, j) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v / (1 + j * 2), t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(A.vo); o.start(t); o.stop(t + d + .05); }); } catch (e) {} }

/* ---------- la corrida ---------- */
function corrida(f) {
  return new Promise((ok, mal) => {
    const el = A.ui = $c('div', 'ape ape-run', `<div class="ape-t" role="status"><b></b><small></small></div><button type="button" class="ape-x">Saltar ›</button><button type="button" class="ape-b"><i>${LLAMA}</i><b>Encendela</b></button><div class="ape-fl"></div>`); document.body.appendChild(el);
    const t = el.querySelector('.ape-t'), b = el.querySelector('.ape-b'), x = el.querySelector('.ape-x'), dice = (a, c, ms) => { t.querySelector('b').textContent = a; t.querySelector('small').textContent = c || ''; t.classList.add('on'); clearTimeout(A.dt); A.dt = setTimeout(() => t.classList.remove('on'), ms || 5000); };
    document.body.classList.remove('ape-v'); K.calla = true; llueve(); f.chau(); K.paso = 'corre'; S.keys = {}; S.joy.x = S.joy.y = 0;
    const dedo = matchMedia('(pointer: coarse)').matches; setTimeout(() => A && dice('Tu lámpara se apagó. Corré hasta la casa.', dedo ? 'Mové la palanca para correr' : 'Corré con las flechas o con W A S D', 6500), 700);
    let cerca = false, mejor = 1e9, t0 = performance.now(), fin = false; const yo = S;
    const llega = () => { if (fin) return; fin = true; clearInterval(iv); removeEventListener('keydown', tecla); marca('ap-casa'); b.classList.remove('on'); x.hidden = true; t.classList.remove('on'); K.paso = 'luz'; S.joy.x = S.joy.y = 0; S.keys = {};
      for (const q of A.L) if (!q.on) q.on = S.t || 1; lampara(true, false); /* la llama se ve; mientras dura la escena alumbra el fuego */ try { W.hace(['M_Cheering'], 1.6); } catch (e) {} el.querySelector('.ape-fl').classList.add('on'); el.classList.add('luz'); [0, 4, 7, 12].forEach((n, i) => setTimeout(() => nota(NOT.indexOf(n) + 3, .14, 1.6), i * 130));
      setTimeout(ok, 2300); };
    const tecla = e => { if (cerca && /^(Enter|Space|KeyE)$/.test(e.code)) { e.preventDefault(); llega(); } };
    b.onclick = llega; addEventListener('keydown', tecla); x.onclick = () => { marca('ap-salta2'); const [px, pz] = RUTA[6]; S.av.position.x = px; S.av.position.z = pz; S.gy = S.cy = null; S.camOk = 0; llega(); };
    const iv = setInterval(() => { if (W.viva() !== yo) { clearInterval(iv); removeEventListener('keydown', tecla); return mal(0); } const a = S.av.position, d = Math.hypot(a.x - A.fu.x, a.z - A.fu.z), c = d < 4.6; if (c !== cerca) { cerca = c; b.classList.toggle('on', c); if (c) t.classList.remove('on'); }
      if (d < mejor - 2) { mejor = d; t0 = performance.now(); } else if (!c && performance.now() - t0 > 9000) { t0 = performance.now(); dice('Seguí las lámparas hasta el fuego', dedo ? 'Mové la palanca para correr' : 'Corré con las flechas o con W A S D', 5000); } }, 150);
  });
}

/* ---------- Eleazar y las chispas ---------- */
const DIB = {
  estrella: c => { c.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 4 === 0 ? (i === 8 ? 62 : 44) : i % 2 ? 7 : 20, a = i / 16 * 6.283 - Math.PI / 2; c.lineTo(100 + Math.cos(a) * r, 50 + Math.sin(a) * r); } c.fill(); },
  pastores: c => { [[38, 1], [72, .9], [150, 1.05]].forEach(([x, s]) => { c.beginPath(); c.arc(x, 62 - 26 * s, 8 * s, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 6, 66 - 20 * s); c.lineTo(x + 6, 66 - 20 * s); c.lineTo(x + 15 * s, 108); c.lineTo(x - 15 * s, 108); c.fill(); c.fillRect(x + 17 * s, 40, 3, 68); }); [[104, 96], [124, 101]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 12, 7, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x + 12, y - 5, 4, 0, 7); c.fill(); c.fillRect(x - 7, y + 4, 2, 8); c.fillRect(x + 5, y + 4, 2, 8); }); },
  establo: c => { c.lineWidth = 7; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(28, 50); c.lineTo(100, 14); c.lineTo(172, 50); c.moveTo(42, 46); c.lineTo(42, 108); c.moveTo(158, 46); c.lineTo(158, 108); c.stroke(); c.beginPath(); c.moveTo(80, 84); c.lineTo(120, 84); c.lineTo(112, 104); c.lineTo(88, 104); c.fill(); c.beginPath(); c.arc(100, 78, 6, 0, 7); c.fill(); [[66, 70], [134, 70]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y - 8, 6, 0, 7); c.fill(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 11, 108); c.lineTo(x - 11, 108); c.fill(); }); },
  puerta: c => { c.lineWidth = 8; c.strokeStyle = '#fff'; c.strokeRect(62, 10, 76, 100); c.lineWidth = 3; c.beginPath(); c.moveTo(100, 12); c.lineTo(100, 108); c.moveTo(66, 44); c.lineTo(134, 44); c.moveTo(66, 78); c.lineTo(134, 78); c.stroke(); c.beginPath(); c.arc(92, 62, 4, 0, 7); c.arc(108, 62, 4, 0, 7); c.fill(); }
};
function puntos(k, n) { const cv = document.createElement('canvas'); cv.width = 200; cv.height = 120; const c = cv.getContext('2d'); c.fillStyle = '#fff'; DIB[k](c); const d = c.getImageData(0, 0, 200, 120).data, L = []; for (let y = 0; y < 120; y++) for (let x = 0; x < 200; x++) if (d[(y * 200 + x) * 4 + 3] > 120) L.push([(x - 100) / 42, (112 - y) / 42]); const r = []; for (let i = 0; i < n; i++) r.push(L[(i * 7919 + (Math.random() * 9 | 0)) % L.length]); return r; }
function enciendeChispas() {
  const N = matchMedia('(pointer: coarse)').matches ? 520 : 900, P = new Float32Array(N * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3));
  const p = new T.Points(g, new T.PointsMaterial({ map: W.dot(), color: '#FFC46A', size: .11, transparent: true, opacity: .95, depthWrite: false, blending: T.AdditiveBlending, fog: false })); p.frustumCulled = false; A.g.add(p);
  const a = S.av.position, dx = A.fu.x - a.x, dz = A.fu.z - a.z, l = Math.hypot(dx, dz) || 1; A.chis = { p, P, N, ux: -dz / l, uz: dx / l, k: '', o: null, se: Array.from({ length: N }, () => Math.random()), t: 0 }; for (let i = 0; i < N; i++) { P[i * 3] = A.fu.x; P[i * 3 + 1] = A.fu.y + .3; P[i * 3 + 2] = A.fu.z; }
}
function forma(k) { const C = A && A.chis; if (!C || C.k === k) return; C.k = k; C.o = k ? puntos(k, C.N) : null; C.t = 0; nota({ estrella: 5, pastores: 7, establo: 8, puerta: 10 }[k] || 3, .1, 1.8); }
function chispas(dt, t) { const C = A.chis, P = C.P; C.t += dt; for (let i = 0; i < C.N; i++) { const s = C.se[i], j = i * 3; if (!C.o) { P[j + 1] += dt * (1.2 + s * 2.2); P[j] += Math.sin(t * 2 + s * 40) * dt * .5; P[j + 2] += Math.cos(t * 1.7 + s * 50) * dt * .5; if (P[j + 1] > A.fu.y + 1.5 + s * 5) { P[j] = A.fu.x + (s - .5) * .5; P[j + 1] = A.fu.y + .3; P[j + 2] = A.fu.z + Math.sin(s * 99) * .25; } continue; }
  if (C.t < s * .5) continue; const o = C.o[i], w = .03 + Math.sin(t * 3 + s * 60) * .025, x = A.fu.x + C.ux * (o[0] + w), y = A.fu.y + 2 + o[1] + w, z = A.fu.z + C.uz * (o[0] + w), k = Math.min(1, dt * (3.4 + s * 4)); P[j] += (x - P[j]) * k; P[j + 1] += (y - P[j + 1]) * k; P[j + 2] += (z - P[j + 2]) * k; }
  C.p.geometry.attributes.position.needsUpdate = true; C.p.material.opacity = .85 + Math.sin(t * 9) * .1; }
export const DICE = ['Llegaste empapado, pero llegaste. Y tu lámpara volvió a encenderse.', 'Sentate. Yo también busqué algo en la oscuridad, toda mi vida.', 'Hace unos treinta años, en Belén, nació un niño.', 'Los primeros en saberlo fueron unos pastores que cuidaban sus ovejas de noche.', 'Lo encontraron en un establo, acostado en un pesebre.', 'Su historia empieza detrás de la primera puerta. Andá, y llevá tu lámpara.'];
const FORMAS = [null, '', 'estrella', 'pastores', 'establo', 'puerta'];
function historia() {
  return new Promise(ok => {
    K.paso = 'fuego'; if (A.ui) { A.ui.style.opacity = 0; } const a = S.av.position; S.yaw = Math.atan2(A.ele.position.x - a.x, A.ele.position.z - a.z); S.av.rotation.y = S.yaw; A.ele.rotation.y = Math.atan2(a.x - A.ele.position.x, a.z - A.ele.position.z);
    enciendeChispas(); K.calla = false; const C = A.chis, mx = A.fu.x, mz = A.fu.z, dx = mx - a.x, dz = mz - a.z, l = Math.hypot(dx, dz) || 1, cam = { p: [mx - dx / l * 7.2, A.fu.y + 1.9, mz - dz / l * 7.2], l: [mx, A.fu.y + 2.9, mz], f: innerHeight > innerWidth ? 58 : 46 };
    const pasos = DICE.map((t, i) => ({ who: 'esc', t, g: i ? 'nod' : 'point', cam: i >= 2 ? cam : undefined, dur: i === 2 ? 1.6 : .1 }));
    let fin = false; const yo = S, sale = () => { if (fin) return; fin = true; clearInterval(iv); ok(); }, iv = setInterval(() => { if (W.viva() !== yo) return sale(); const st = W.cinePaso(), i = st ? DICE.indexOf(st.t) : -1; if (i > 0) forma(FORMAS[i]); }, 120);
    if (!W.cine({ cast: { esc: { o: A.ele } }, steps: pasos, onDone: () => { if (A) forma('puerta'); setTimeout(sale, 900); } })) { forma('estrella'); setTimeout(sale, 2500); }
    void C;
  });
}

/* todo vuelve a ser como siempre. La casa, el fuego y las lámparas encendidas quedan ahí: son de su historia */
function cierra() {
  K.on = false; K.tapa = false; K.calla = false; K.paso = 'fin'; document.body.classList.remove('ape', 'ape-v'); document.querySelectorAll('.ape').forEach(e => e.remove());
  if (A) { clearTimeout(A.dt); try { lampara(true); } catch (e) {} if (A.rs) try { A.ru.gain.cancelScheduledValues(0); A.ru.gain.setTargetAtTime(.0001, A.ac.currentTime, .3); const s = A.rs; setTimeout(() => s.stop(), 1500); } catch (e) {}
    if (A.chis) { const c = A.chis; A.chis = null; A.g.remove(c.p); c.p.geometry.dispose(); c.p.material.dispose(); } A.g.remove(A.ll, A.luz, A.sue); A.ll.geometry.dispose(); A.oc.forEach(o => { o.visible = true; }); A.oc.clear(); if (S) { S.camera.fov = A.fov; S.camera.updateProjectionMatrix(); S.daySig = ''; } }
  if (S) { S.lluvia = null; S.moodForce = null; S.camPitch = .4; S.camDist = 2.4; try { W.listo(); } catch (e) {} }
}
/* para las pruebas */ export const estado = () => ({ K, A, S });
K.estado = estado;
