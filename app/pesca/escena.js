/* La pesca de la portada y de la carga (Kids y Hero).
   Dibuja en un worker, aparte de la página: mientras el juego arma el mundo la página queda ocupada unos segundos y el lago sigue vivo igual.
   Lo que se lee, se toca y se escucha está en pesca.js; acá llegan los toques y salen avisos (pm). */
const R = Math.random;
const ULT = .6; /* desde acá la próxima red de quien recién empieza es la última: ya es de noche y sube llena */
export async function escena(o, pm) {
const THREE = o.THREE, T3 = THREE, lienzo = o.lienzo, flojo = !!o.flojo, lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, sua = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const cieloT = await (async () => { const b = await createImageBitmap(await (await fetch(o.base + 'cielo.jpg')).blob(), { imageOrientation: 'flipY' }), t = new THREE.Texture(b); t.flipY = false; t.wrapS = THREE.MirroredRepeatWrapping; t.needsUpdate = true; return t; })();
/* la barca y la red, iguales a las del mundo (walk3d.js) */
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const TM = {}; const tm = (k, c, o) => TM[k] || (TM[k] = new T3.MeshStandardMaterial(Object.assign({ color: c, roughness: .9 }, o || {})));
function cnvTex(w, h, f, rep) { const c = new OffscreenCanvas(w, h); f(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.wrapS = t.wrapT = T3.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); return t; }
function bx(w, h, d, m, x, y, z, p) { const q = new T3.Mesh(new T3.BoxGeometry(w, h, d), m); q.position.set(x, y, z); p.add(q); return q; }
function cy(a, b, h, m, x, y, z, p, n) { const q = new T3.Mesh(new T3.CylinderGeometry(a, b, h, n || 8), m); q.position.set(x, y, z); p.add(q); return q; }
let BOATT = null;
function boatTex() {
  if (BOATT) return BOATT; const R = rng(612);
  BOATT = cnvTex(256, 256, (x, w, h) => { const n = 14, ph = h / n; x.fillStyle = '#5E4128'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { const y = i * ph, c = 118 + R() * 46; x.fillStyle = `rgb(${c | 0},${c * .72 | 0},${c * .47 | 0})`; x.fillRect(0, y, w, ph - 1.6);
      for (let k = 0; k < 34; k++) { x.fillStyle = `rgba(${R() < .5 ? '40,24,10' : '235,205,160'},${.05 + R() * .12})`; x.fillRect(R() * w, y + R() * (ph - 2), 18 + R() * 70, 1); }
      for (let k = 0; k < 3; k++) { const sx = (i * 37 + k * 91) % w; x.fillStyle = 'rgba(30,18,8,.55)'; x.fillRect(sx, y, 1.4, ph - 1.6); }
      x.fillStyle = 'rgba(28,16,6,.7)'; x.fillRect(0, y + ph - 1.6, w, 1.6); }
    for (let k = 0; k < 9; k++) for (let i = 0; i < n; i++) { x.fillStyle = 'rgba(25,18,12,.75)'; x.beginPath(); x.arc(k * w / 9 + 6, i * ph + ph / 2, 1.3, 0, 6.283); x.fill(); } });
  return BOATT;
}
function boatGeo(L, B, D) {
  const nu = 30, nv = 18, pos = [], uv = [], idx = [];
  for (let i = 0; i <= nu; i++) { const u = -1 + 2 * i / nu, au = Math.abs(u), w = B / 2 * Math.max(.035, Math.pow(1 - Math.pow(au, 2.3), .75)), top = D * (1 + .5 * Math.pow(au, 3)), bot = D * .42 * Math.pow(au, 3.2);
    for (let j = 0; j <= nv; j++) { const t = -Math.PI / 2 + Math.PI * j / nv, st = Math.sin(t), ct = Math.cos(t); pos.push(w * Math.sign(st) * Math.pow(Math.abs(st), .62), bot + (top - bot) * Math.pow(1 - ct, 1.15), u * L / 2); uv.push(i / nu * 2, j / nv); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// o: { L, B, D, sail: 'up' | 'furled' | false, old: barca antigua hundida en el barro, oars, nets }
function boatMesh(o) {
  o = o || {}; const L = o.L || 5, B = o.B || 1.7, D = o.D || .72, grp = new T3.Group(), tx = boatTex();
  const hullM = new T3.MeshStandardMaterial({ map: tx, color: o.old ? '#7E6C58' : '#FFFFFF', roughness: o.old ? 1 : .82, side: T3.DoubleSide });
  const hull = new T3.Mesh(boatGeo(L, B, D), hullM); hull.castShadow = hull.receiveShadow = true; grp.add(hull);
  const wd = tm(o.old ? 'bwo' : 'bwd', o.old ? '#4A3A2A' : '#6B4A2C'), wl = tm(o.old ? 'bwo2' : 'bwl', o.old ? '#5E4C3A' : '#A57A4E');
  const half = u => { const au = Math.abs(u); return B / 2 * Math.max(.035, Math.pow(1 - Math.pow(au, 2.3), .75)); }, topY = u => D * (1 + .5 * Math.pow(Math.abs(u), 3)), botY = u => D * .42 * Math.pow(Math.abs(u), 3.2);
  // regala: un listón que sigue el borde de cada lado
  [-1, 1].forEach(sd => { const pts = []; for (let i = 0; i <= 20; i++) { const u = -.985 + 1.97 * i / 20; pts.push(new T3.Vector3(sd * half(u), topY(u) + .02, u * L / 2)); } const m = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts), 40, .045, 5), wl); m.castShadow = true; grp.add(m); });
  // roda y codaste: los dos extremos levantados
  [-1, 1].forEach(sd => { const pts = [new T3.Vector3(0, botY(sd * .97) - .02, sd * L / 2 * .97), new T3.Vector3(0, topY(sd) * .9, sd * L / 2 * 1.005), new T3.Vector3(0, topY(sd) + .22, sd * L / 2 * .99)]; const m = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts), 10, .06, 6), wd); m.castShadow = true; grp.add(m); });
  // cuadernas por dentro
  for (let k = -3; k <= 3; k++) { const u = k * .24, w = half(u) * .96, pts = []; for (let j = 0; j <= 10; j++) { const t = -Math.PI / 2 + Math.PI * j / 10, st = Math.sin(t); pts.push(new T3.Vector3(w * Math.sign(st) * Math.pow(Math.abs(st), .62), botY(u) + .03 + (topY(u) - botY(u) - .02) * Math.pow(1 - Math.cos(t), 1.15), u * L / 2)); } const m = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts), 16, .03, 4), wd); grp.add(m); }
  if (!o.old || o.broken === false) { bx(B * .5, .04, L * .55, wl, 0, botY(0) + .1, 0, grp); // tablado del fondo
    [-.5, .05, .55].forEach(u => { const w = half(u) * 1.9; bx(w, .06, .26, wl, 0, topY(u) * .78, u * L / 2, grp); }); }
  else { const w = half(.05) * 1.9, b = bx(w * .7, .06, .24, wl, -.15, topY(.05) * .55, .05 * L / 2, grp); b.rotation.z = .35; }
  if (o.sail) { const mz = .3 * L / 2, mh = L * .95, mast = cy(.055, .075, mh, wd, 0, botY(.3) + mh / 2, mz, grp, 8);
    const yard = new T3.Group(); yard.position.set(0, botY(.3) + mh * .93, mz); yard.rotation.x = -.32; grp.add(yard); const yl = L * (o.sail === 'up' ? 1.05 : .8); if (o.sail !== 'up') { yard.position.y = botY(.3) + mh * .55; yard.rotation.x = -1.1; } cy(.035, .035, yl, wd, 0, 0, 0, yard, 6).rotation.x = Math.PI / 2;
    if (o.sail === 'up') { const sg = new T3.BufferGeometry(), A = [0, 0, yl / 2, 0, 0, -yl / 2, 0, -mh * .78, -yl * .12], N = 8, P = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= N - i; j++) { const a = i / N, b = j / N, c = 1 - a - b; P.push([A[0] * a + A[3] * b + A[6] * c, A[1] * a + A[4] * b + A[7] * c, A[2] * a + A[5] * b + A[8] * c, a, b]); }
      const pos = [], uvs = [], id = [], key = (i, j) => { let n = 0; for (let k = 0; k < i; k++) n += N - k + 1; return n + j; }; P.forEach(([x, y, z, a, b]) => { const c = 1 - a - b, bel = Math.sin(Math.PI * Math.min(1, a + b)) * Math.sin(Math.PI * c) * .55; pos.push(x + bel, y, z); uvs.push(b, c); });
      for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { id.push(key(i, j), key(i + 1, j), key(i, j + 1)); if (j < N - i - 1) id.push(key(i + 1, j), key(i + 1, j + 1), key(i, j + 1)); }
      sg.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new T3.Float32BufferAttribute(uvs, 2)); sg.setIndex(id); sg.computeVertexNormals(); const sail = new T3.Mesh(sg, tm('sailc', '#E9DFC8', { side: T3.DoubleSide, roughness: 1 })); sail.castShadow = true; yard.add(sail); }
    else { const f = cy(.12, .12, yl * .8, tm('sailc', '#E9DFC8', { side: T3.DoubleSide, roughness: 1 }), 0, -.1, 0, yard, 8); f.rotation.x = Math.PI / 2; } }
  if (o.oars) [-1, 1].forEach(sd => { const g = new T3.Group(); cy(.03, .03, L * .62, wl, 0, 0, 0, g, 6).rotation.x = Math.PI / 2; bx(.03, .2, .5, wl, 0, 0, -L * .31, g); g.position.set(sd * half(-.1) * .7, topY(-.1) + .05, -.1 * L / 2); g.rotation.y = sd * .12; grp.add(g); });
  if (o.nets) { const n = new T3.Mesh(new T3.SphereGeometry(.42, 12, 8), new T3.MeshStandardMaterial({ map: netTex(), color: '#BFA982', roughness: 1, transparent: true, alphaTest: .35, side: T3.DoubleSide })); n.scale.set(1.1, .38, 1.4); n.position.set(.1, botY(-.6) + .22, -.6 * L / 2); grp.add(n); }
  grp.traverse(m => { if (m.isMesh) m.castShadow = true; }); grp.userData.top = topY(0); return grp;
}
let NETT = null;
function netTex() { if (NETT) return NETT; NETT = cnvTex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(214,196,150,1)'; x.lineWidth = 2.2; for (let i = -h; i < w + h; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke(); } }, [3, 3]); return NETT; }

/* ---------- escena ---------- */
const ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: !flojo, powerPreference: 'low-power' });
ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.15; ren.shadowMap.enabled = !flojo;
let dpr = Math.min(flojo ? 1 : 1.75, o.dpr || 1), innerWidth = o.w, innerHeight = o.h;
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .1, 200), U = { t: { value: 0 }, n: { value: 0 }, sol: { value: 0 }, ray: { value: 0 }, he: { value: 0 }, dia: { value: 0 } };
const hemi = new THREE.HemisphereLight('#ffe2c4', '#3c5a78', 2.1), sol = new THREE.DirectionalLight('#ffd19a', 3.1); sol.position.set(-4, 7, 6); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 5, bottom: -3 }); sol.shadow.bias = -.002;
const contra = new THREE.DirectionalLight('#ff8a4a', 1.6); contra.position.set(3, 3, -6);
const frente = new THREE.DirectionalLight('#ffe6cc', 2.2); frente.position.set(1.5, 2.5, 10); esc.add(frente);
const farol = new THREE.PointLight('#ffb45a', 0, 9, 1.6); esc.add(hemi, sol, contra, farol);
const ruido = 'float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}';
/* cielo: el atardecer de la portada de siempre; se va haciendo de noche mientras carga */
const cielo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { ...U, im: { value: cieloT } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: ruido + `uniform sampler2D im;uniform float t,n,ray,dia;varying vec2 v;void main(){vec2 u=v;u.y=min(.999,v.y*1.5);vec3 c=texture2D(im,vec2(.77+(u.x-.5)*1.25+sin(t*.02)*.01,u.y)).rgb;c=mix(c,vec3(.30,.20,.42),smoothstep(.5,1.,v.y)*.75);
  float l=dot(c,vec3(.3,.6,.1));vec3 no=mix(vec3(.05,.07,.19),vec3(.13,.13,.30),1.-v.y)+l*.07;vec2 g=v*vec2(70.,80.),id=floor(g);float s=h2(id);float e=step(.975,s)*smoothstep(.28,0.,length(fract(g)-.5-(vec2(h2(id+3.),h2(id+7.))-.5)*.5))*(.6+.4*sin(t*2.+s*99.));no+=e*smoothstep(.34,.45,v.y);
  float nb=smoothstep(.42,.62,vn(vec2(v.x*26.+t*.05,v.y*34.))*.65+vn(vec2(v.x*60.-t*.04,v.y*80.))*.35);vec3 cl=mix(vec3(1.,.88,.72),vec3(.26,.62,.93),smoothstep(.0,.20,v.y));cl=mix(cl,vec3(1.,.97,.94),nb*.8*smoothstep(.02,.10,v.y)*(1.-smoothstep(.34,.5,v.y)));c=mix(c,cl,dia);c=mix(c,c*vec3(.42,.30,.62),smoothstep(0.,.55,n));c=mix(c,no,smoothstep(.3,1.,n));c+=ray*vec3(.7,.75,1.);gl_FragColor=vec4(c,1.);}` })); cielo.renderOrder = -5; esc.add(cielo);
const olas = 'float ola(float x,float t){return sin(x*1.3+t*1.5)*.045+sin(x*2.7-t*2.1)*.025;}';
/* lago visto de arriba */
const agua = new THREE.Mesh(new THREE.PlaneGeometry(90, 46, 60, 40).rotateX(-Math.PI / 2).translate(0, 0, -21), new THREE.ShaderMaterial({ uniforms: U, vertexShader: olas + 'uniform float t;varying vec3 w;void main(){vec3 p=position;p.y+=ola(p.x,t)*smoothstep(-14.,2.,p.z);w=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader: ruido + `uniform float t,n,ray,he,dia;varying vec3 w;void main(){float d=clamp(-w.z/32.,0.,1.);vec2 q=vec2(w.x*.9,w.z*(2.6-d*1.2));float r=vn(q+vec2(t*.5,t*.9))*.6+vn(q*2.3-vec2(t*.8,0.))*.4;vec3 a=mix(vec3(.05,.30,.42),vec3(.95,.52,.34),smoothstep(.0,.75,d));a=mix(a,a*1.5+.05,smoothstep(.55,.8,r));
  float g=smoothstep(5.,0.,abs(w.x+2.5+sin(w.z*2.+t)*.4))*smoothstep(.56,.74,r);a=mix(a,mix(vec3(.05,.52,.70),vec3(.62,.90,.96),smoothstep(0.,.8,d))+smoothstep(.55,.8,r)*.10,dia);a+=g*mix(vec3(1.,.62,.25),vec3(1.,.95,.75),dia)*.9;a=mix(a,mix(vec3(dot(a,vec3(.33))),a,.8)*.72,he);vec3 no=mix(vec3(.02,.09,.20),vec3(.10,.13,.30),d)+smoothstep(.62,.8,r)*.07;gl_FragColor=vec4(mix(a,no,n)+ray*.25,1.);}` })); esc.add(agua);
/* corte del agua: lo que se ve abajo */
const ZC = 1.75, fondo = new THREE.Mesh(new THREE.PlaneGeometry(40, 60, 120, 1).translate(0, -30, ZC), new THREE.ShaderMaterial({ uniforms: U, vertexShader: olas + 'uniform float t;varying vec3 w;void main(){vec3 p=position;if(p.y>-1.)p.y+=ola(p.x,t);w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader: ruido + `uniform float t,n,he;varying vec3 w;void main(){float y=-w.y;vec3 a=mix(vec3(.10,.62,.72),vec3(.03,.27,.48),smoothstep(0.,9.,y));a=mix(a,vec3(.03,.09,.25),smoothstep(8.,24.,y));float x=w.x+y*.35;float r=vn(vec2(x*.9+t*.12,t*.1))*vn(vec2(x*2.3-t*.1,3.));a+=smoothstep(.22,.6,r)*vec3(.55,.75,.55)*exp(-y*.16)*.75;
  float cau=vn(vec2(w.x*3.+t*.6,y*3.-t*.4));a+=smoothstep(.62,.8,cau)*.16*exp(-y*.5);a=mix(a,a*vec3(.42,.58,.62)+vec3(.02,.015,.0),he);vec3 no=a*vec3(.28,.36,.55);a=mix(a,no,n);a+=smoothstep(.10,.03,y)*mix(vec3(.9,.95,.9),vec3(.3,.4,.6),n);gl_FragColor=vec4(a,1.);}` })); esc.add(fondo);

/* ---------- barca, lámpara y personajes del juego ---------- */
const barca = new THREE.Group(); esc.add(barca); const casco = boatMesh({ L: 4.2, B: 1.7, D: .66, nets: 1 }); casco.rotation.y = Math.PI / 2 - .3; barca.add(casco);
const lam = new THREE.Group(); { const ba = new THREE.MeshStandardMaterial({ color: '#b0643a', roughness: .8 }), pa = new THREE.Mesh(new THREE.CylinderGeometry(.03, .04, 1.5, 7), new THREE.MeshStandardMaterial({ color: '#6b4a2c' })); pa.position.y = .75; const br = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .4, 6), pa.material); br.rotation.z = Math.PI / 2; br.position.set(-.18, 1.45, 0); const bo = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 8, 0, 7, 1.4, 1.8), ba); bo.scale.set(1.25, .8, 1); bo.position.set(-.34, 1.3, 0); lam.add(pa, br, bo); lam.position.set(1.62, .55, -.3); barca.add(lam); }
const punto = (() => { const c = new OffscreenCanvas(64, 64); const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.3, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const llama = new THREE.Sprite(new THREE.SpriteMaterial({ map: punto, color: '#ffb54a', blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); llama.position.set(1.28, 2.0, -.3); barca.add(llama); farol.position.set(1.1, 2.1, .8);
/* Kids: de la red llena sale una lucecita dorada y vuela hacia la orilla; es la que después guía en el mundo */
const lucecita = new THREE.Group(); { const e = (s, op, c, ad) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: punto, color: c, blending: ad ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, depthTest: false, toneMapped: false, opacity: op })); q.scale.set(s, s, 1); q.renderOrder = 9; lucecita.add(q); }; e(2.6, .75, '#ffb400'); e(1.5, 1, '#ffd84a'); e(.9, 1, '#fff6c8'); e(.6, 1, '#ffffff'); lucecita.visible = false; esc.add(lucecita); }
const P = {}; /* personajes */
function persona(gl, kid) {
  const o = new THREE.Group(), m = gl.scene; o.add(m); o.scale.setScalar(kid ? 1.42 : 1.3); const B = {}; m.traverse(x => { if (x.isBone || /^(pelvis|Head|thigh_|upperarm_|hand_)/.test(x.name)) B[x.name] = B[x.name] || x; if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; x.frustumCulled = false; if (x.material.map) x.material.map.anisotropy = 4; } });
  const mix = new THREE.AnimationMixer(m), A = {}; gl.animations.forEach(c => A[c.name] = mix.clipAction(c)); let cur = null, tt = 0;
  const Q = { o, B, A, kid, hace(k, seg, vel) { const a = A[k]; if (!a) return; a.timeScale = vel || 1; tt = seg || 0; if (cur === a) return; a.reset().setEffectiveWeight(1).fadeIn(.18).play(); if (cur) cur.fadeOut(.18); cur = a; },
    tick(dt) { if (tt > 0 && (tt -= dt) <= 0) Q.hace(Q.base || 'Idle_Loop'); mix.update(dt); if (kid) { ['thigh_l', 'thigh_r', 'upperarm_l', 'upperarm_r'].forEach(n => B[n] && B[n].scale.setScalar(.9)); B.Head && B.Head.scale.setScalar(1.22); if (B.pelvis) { if (Q.py !== B.pelvis.position.y) B.pelvis.position.y -= .083; Q.py = B.pelvis.position.y; } } } };
  Q.hace('Idle_Loop'); return Q;
}

/* ---------- peces ---------- */
function pezGeo(c1, c2, alto) { // cuerpo, cola y aletas en una sola pieza, mirando a +x
  const pos = [], col = [], idx = [], A = new THREE.Color(c1), B2 = new THREE.Color(c2), C = new THREE.Color(), put = (x, y, z, c) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  const N = 14, M = 10; for (let i = 0; i <= N; i++) { const u = i / N, x = .5 - u, r = Math.pow(Math.sin(Math.PI * Math.pow(u, .72) * .96 + .04), .8) * alto; for (let j = 0; j < M; j++) { const a = j / M * 6.283, y = Math.sin(a) * r, z = Math.cos(a) * r * .42; C.copy(A).lerp(B2, clamp(.5 - Math.sin(a) * .75, 0, 1)); if (Math.sin(u * 30) > .55 && Math.sin(a) > .1) C.multiplyScalar(.82); put(x, y, z, C); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, a + M, b, b, a + M, b + M); }
  const tri = (L, c) => { const n = L.map(p => put(p[0], p[1], p[2] || 0, c)); for (let k = 1; k < n.length - 1; k++) idx.push(n[0], n[k], n[k + 1], n[0], n[k + 1], n[k]); }, al = A.clone().multiplyScalar(.8);
  tri([[-.44, 0], [-.78, .26], [-.68, 0], [-.78, -.26]], al); tri([[.16, alto * .9], [-.05, alto * 1.65], [-.3, alto * 1.1], [-.26, alto * .55]], al); tri([[.1, -alto * .85], [-.08, -alto * 1.45], [-.16, -alto * .8]], al); tri([[.16, -.02, alto * .42], [-.06, -.13, alto * .75], [-.04, .05, alto * .6]], al);
  const ojo = (r, x0, z0, c) => [1, -1].forEach(s => { const n0 = put(x0, alto * .32, s * (z0 + r * .5), c), k = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.push(put(x0 + Math.cos(a) * r, alto * .32 + Math.sin(a) * r, s * z0, c)); } for (let i = 0; i < 9; i++) { const a = k[i], b = k[(i + 1) % 9]; idx.push(n0, a, b, n0, b, a); } });
  ojo(.07, .33, alto * .27 + .012, new THREE.Color('#fff')); ojo(.042, .34, alto * .27 + .05, new THREE.Color('#1a1008'));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const TIPO = [{ n: 34, v: 1, s: .5, g: pezGeo('#8fb6d8', '#f4fbff', .15), vel: 1.1, y: [1.2, 30] }, { n: 26, v: 2, s: .78, g: pezGeo('#ff8a3c', '#ffe6b0', .27), vel: .7, y: [3, 30] }, { n: 16, v: 4, s: 1.05, g: pezGeo('#d6427a', '#ffd0d8', .22), vel: .9, y: [7, 30] }, { n: 5, v: 15, s: 1.45, g: pezGeo('#ffc21a', '#fff6b0', .27), vel: 1.3, y: [10, 30], oro: 1 }];
const peces = [], dum = new THREE.Object3D();
TIPO.forEach((T, k) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: T.oro ? .35 : .1, emissive: T.oro ? '#a86400' : '#223044', emissiveIntensity: T.oro ? .9 : .5 });
  m.onBeforeCompile = s => { s.uniforms.t = U.t; s.vertexShader = 'uniform float t;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;float fa=instanceMatrix[3].x*1.7+instanceMatrix[3].y*3.;transformed.z+=sin(t*11.+position.x*5.+fa)*.13*smoothstep(.35,-.7,position.x);'); };
  const I = new THREE.InstancedMesh(T.g, m, T.n + 40); I.frustumCulled = false; esc.add(I); T.I = I; T.m = m; for (let i = 0; i < T.n + 40; i++) peces.push({ T, k, i, e: i < T.n ? 0 : -1, x: 0, y: 0, z: 0, d: 1, s: T.s, r: 0 }); });
let prof = 12; const ancho = () => Math.max(1.5, Math.tan(cam.fov * Math.PI / 360) * 10.4 * cam.aspect);
function nace(p, todo) { const [a, b] = p.T.y, mx = Math.min(b, prof + 3); p.e = a < mx ? 0 : -2; p.d = R() < .5 ? 1 : -1; p.x = todo ? (R() * 2 - 1) * (ancho() + 1) : -p.d * (ancho() + 1 + R() * 2); p.y = -(a + R() * Math.max(.5, mx - a)); p.z = 2.3 + R() * 1.0; p.f = R() * 9; p.r = 0; p.s = p.T.s * (.85 + R() * .3); p.vx = p.T.vel * (.7 + R() * .6); }
/* burbujas, gotas y brillos */
const NB = 260, bur = { p: new Float32Array(NB * 3), c: new Float32Array(NB * 3), v: Array.from({ length: NB }, () => ({ l: 0 })), i: 0 }, bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bur.p, 3)); bg.setAttribute('color', new THREE.BufferAttribute(bur.c, 3)); bur.p.fill(-999);
const puntos = new THREE.Points(bg, new THREE.PointsMaterial({ size: .17, map: punto, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); puntos.frustumCulled = false; esc.add(puntos);
function gota(x, y, z, vx, vy, g, l, c) { const i = bur.i = (bur.i + 1) % NB, b = bur.v[i]; b.x = x; b.y = y; b.z = z; b.vx = vx; b.vy = vy; b.g = g; b.l = b.L = l; b.c = c; }
const BL = [.75, .95, 1], ORO = [1, .78, .25];
function splash(x, n, f) { for (let i = 0; i < n; i++) gota(x + (R() - .5) * .7, .05, 2 + R() * .6, (R() - .5) * 3 * f, (1.5 + R() * 3.4) * f, 9, .9, BL); }
/* ---------- red ---------- */
const red = new THREE.Group(); esc.add(red); const nt = netTex().clone(); nt.repeat.set(4, 2); nt.needsUpdate = true;
const bolsa = new THREE.Mesh(new THREE.SphereGeometry(.85, 20, 10, 0, 7, Math.PI * .5, Math.PI * .5), new THREE.MeshStandardMaterial({ map: nt, color: '#ffe9b8', alphaTest: .3, side: THREE.DoubleSide, roughness: 1, emissive: '#6a5020' })); const aro = new THREE.Mesh(new THREE.TorusGeometry(.85, .045, 6, 28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c98a4a' })); red.add(bolsa, aro);
const boyas = new THREE.MeshStandardMaterial({ color: '#e8553a' });
for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), boyas); c.position.set(Math.cos(i * 1.047) * .85, .02, Math.sin(i * 1.047) * .85); red.add(c); }
const sogaM = new THREE.MeshStandardMaterial({ color: '#d9b676' }), soga = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1, 6).translate(0, .5, 0), sogaM); esc.add(soga); const ti = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 5).translate(0, .5, 0), sogaM); esc.add(m); return m; }); const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vU = new THREE.Vector3(0, 1, 0);
const tensa = (m, a, b) => { m.position.copy(a); vB.copy(b).sub(a); const l = vB.length(); m.scale.y = l; m.quaternion.setFromUnitVectors(vU, vB.divideScalar(l || 1)); };

/* ---------- lo que se ve y suena fuera del dibujo lo hace la página ---------- */
const nota = (k, v, d, tipo, dt) => pm({ q: 'nota', a: [k, v, d, tipo, dt] }), agu = (...a) => pm({ q: 'agu', a }), vib = p => pm({ q: 'vib', p });
const acorde = (b = 0) => [0, 2, 3, 5, 7].forEach((k, i) => nota(k + b, .13, .6, 'triangle', i * .07));

/* ---------- juego ---------- */
let primera = true, hecha = false, grande = false, quieto = 0, ny0 = 0, lista = false, meta = 0, velo = .1, dicho = -1, espera = 0, latido = performance.now(), M = 'portada', yo = null, rama = 'kids', pts = 0, carga = 0, lanz = 0, baja = false, dedoX = 0, nx = 0, ny = .6, cargaRed = [], racha = 0, rT = 0, temblor = 0, mar = 0, fuerza = 0, fT = 0, camY = 0, noche = 0, sub = [], tf = 0, tap = 0;
let ayT = ''; const ayuda = (t, late) => { if (t === ayT) return; ayT = t; pm({ q: 'ayuda', t, late }); }, grito = t => pm({ q: 'grito', t });
const pantalla = (x, y, z) => { vA.set(x, y, z).project(cam); return [(vA.x + 1) / 2 * innerWidth, (1 - vA.y) / 2 * innerHeight]; };
const numero = (t, x, y, z, oro) => { const [a, b] = pantalla(x, y, z); pm({ q: 'num', t, x: a, y: b, oro: !!oro }); };
const suma = v => { pts += v; pm({ q: 'pts', n: pts }); };
function empieza(q, prim) {
  rama = q; primera = prim; hecha = false; grande = false; lista = false; quieto = 0; U.he.value = q === 'hero' ? 1 : 0; TIPO.forEach((T, i) => T.m.color.set(q === 'hero' ? ['#a9aeb0', '#a88a6c', '#a07a78', '#e8c27a'][i] : '#fff')); boyas.color.set(q === 'hero' ? '#8a5a34' : '#e8553a'); yo = P[q]; for (const k in P) P[k].o.visible = k === q; yo.o.position.set(-.35, rama === 'kids' ? .42 : .2, .05); yo.o.rotation.y = .12; yo.base = 'Idle_Loop';
  lanz = 0; prof = 12; mar = 0; M = 'listo'; ny = .6; nx = 0; racha = 0; cargaRed = []; peces.forEach(p => { if (p.i < p.T.n) nace(p, true); else p.e = -1; }); acorde(1); yo.hace('M_Cheering', 1.3); espera = 2;
}
function lanza() { M = 'baja'; grande = tocaUltima(); quieto = 0; lanz++; cargaRed = []; racha = 0; yo.base = 'M_Pulling_A_Rope'; yo.hace('M_Throw', .9, 1.6); agu(.5, 2600, 400, .5); splash(nx, 26, 1); vib(18); ayuda(''); temblor = .12; }
function atrapa(p) { p.e = 1; const a = R() * 6.28, r = Math.sqrt(R()) * .5; p.ox = Math.cos(a) * r; p.oz = Math.sin(a) * r * .6; p.oy = .12 - R() * .5; cargaRed.push(p); racha++; rT = 1.1; nota(racha - 1, p.T.oro ? .2 : .13, p.T.oro ? .8 : .28); vib(p.T.oro ? [20, 30, 40] : 9); for (let i = 0; i < (p.T.oro ? 22 : 5); i++) gota(p.x, p.y, 3.2, (R() - .5) * 3, (R() - .5) * 3, 0, .6, p.T.oro ? ORO : BL); numero('+' + p.T.v, p.x, p.y, 3, p.T.oro); if (p.T.oro) { grito('¡Dorado!'); temblor = .2; } else if (racha === 8) grito('¡Racha!'); else if (racha === 16) grito('¡Imparable!'); }
function llega() { /* la red sale del agua: cada pez vuela a la barca */
  const n = cargaRed.length; agu(.7, 3200, 500, .7); splash(nx, 40, 1.25); temblor = .18 + Math.min(.25, n * .012); vib(30); M = 'sube'; tf = 0;
  cargaRed.forEach((p, i) => { p.e = 2; p.t = -i * Math.min(.07, 1.1 / n); p.x0 = p.x; p.y0 = p.y; p.z0 = p.z; p.x1 = -.9 + R() * 1.9; p.z1 = .1 + R() * .5; p.h = 1.8 + R() * 1.1; }); sub = cargaRed.slice(); cargaRed = [];
  yo.base = 'Idle_Loop'; if (n >= 6) { yo.hace('M_Cheering', 1.9); grito(['¡Qué pesca!', '¡Tremendo!', '¡Increíble!'][Math.min(2, n / 9 | 0)]); acorde(n > 14 ? 3 : 1); } else if (!n) { yo.hace('M_Laughing', 1.8); grito(['¡Una sandalia!', '¡Se escaparon!'][lanz % 2]); nota(0, .15, .5, 'sawtooth'); sandalia.v = 1; } else yo.hace('M_Waving', 1.4);
  prof = Math.min(28, 12 + lanz * 4);
}
/* la última red: pesadísima */
function pesada() { M = 'pesada'; fuerza = 0; fT = 0; ny0 = ny; grande = false; ayuda(''); grito('¡Viene pesadísima!'); vib([40, 40, 80]); temblor = .25; yo.base = 'M_Pull_Heavy_Object'; yo.hace('M_Pull_Heavy_Object'); agu(1, 300, 90, .9);
  let c = 0; peces.forEach(p => { if (c < 90 && p.e !== 2) { p.e = 1; const a = R() * 6.28, r = Math.sqrt(R()) * .95; p.ox = Math.cos(a) * r; p.oz = Math.sin(a) * r * .5; p.oy = .35 - R() * 1.15; p.s = p.T.s * .75; c++; cargaRed.push(p); } }); }
function llena() { pm({ q: 'tira', v: null }); ayuda(''); M = 'llena'; tf = 0; agu(1.2, 4000, 300, 1); splash(0, 120, 1.7); temblor = .5; vib([60, 30, 60, 30, 120]); acorde(0); setTimeout(() => acorde(3), 260); setTimeout(() => acorde(5), 560); grito('¡La red sube llena!'); yo.base = 'M_Cheering'; yo.hace('M_Cheering'); pm({ q: 'llena' });
  cargaRed.forEach((p, i) => { p.e = 2; p.t = -i * .02; p.x0 = p.x; p.y0 = p.y; p.z0 = p.z; p.x1 = (R() - .5) * 2.6; p.z1 = R() * .6; p.h = 2.4 + R() * 2.6; }); sub = cargaRed.slice(); cargaRed = []; }
/* la red salió llena. En Kids sale la lucecita, de día; en Hero queda la noche tranquila (acá se engancha la noche del lago cuando esté) */
function nocturna() { M = 'noche'; hecha = true; tf = 0; if (rama === 'kids') { yo.base = 'M_Waving'; yo.hace('M_Waving'); grito('¡Mirá esa luz! ¡Seguila!'); [0, 3, 5, 7, 10].forEach((k, i) => nota(k, .12, 1.4, 'sine', i * .16)); } else { yo.base = 'Idle_Loop'; yo.hace('M_Looking_Around', 4); } }
function fin() { if (M === 'fin') return; M = 'fin'; ayuda(''); pm({ q: 'fin' }); }
const tocaUltima = () => primera && !hecha && (carga >= ULT || lista);
/* dedo */
const mundoX = x => (x / innerWidth * 2 - 1) * ancho() * .95;
function toca(px, py) { dedoX = mundoX(px); if (M === 'portada') { let m = null, d = 75; saltan.forEach(s => { if (!s.on) return; const [a, b] = pantalla(s.x, s.y, s.z), q = Math.hypot(a - px, b - py); if (q < d) { d = q; m = s; } }); if (m) { m.on = 0; tap++; suma(1); nota(tap % 11, .18, .35); vib(15); numero('+1', m.x, m.y, m.z, 1); for (let i = 0; i < 22; i++) gota(m.x, m.y, m.z, (R() - .5) * 5, (R() - .2) * 4, 6, .7, i % 2 ? ORO : BL); const k = tap % 2 ? 'kids' : 'hero'; if (tap % 3 === 0) { P.kids.hace('M_Cheering', 1.6); P.hero.hace('M_Cheering', 1.6); } else P[k].hace('M_Laughing', 1.6); } else splash(mundoX(px), 8, .6); return; }
  if (M === 'listo') { baja = true; nx = clamp(dedoX, -ancho() * .5, ancho() * .5); lanza(); } else if (M === 'pesada') { fuerza += .062; nota(Math.min(12, fuerza * 12 | 0), .16, .2); vib(14); temblor = Math.max(temblor, .1); splash((R() - .5) * 1.4, 6, .8); } }
const suelta = () => { if (baja && M === 'baja') vuelve(); baja = false; };
function vuelve() { if (grande) { if (ny > -5) return; pesada(); return; } M = 'vuelve'; ayuda(''); yo.hace('M_Pulling_A_Rope', 0, 1.5); nota(3, .12, .2); nota(6, .12, .3, 'triangle', .08); }
/* peces que saltan en la portada */
const saltan = TIPO.slice(0, 3).concat(TIPO[3]).map((T, i) => { const m = new THREE.Mesh(T.g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, emissive: T.oro ? '#a86400' : '#223044', emissiveIntensity: .5 })); m.visible = false; m.scale.setScalar(T.s * .95); esc.add(m); return { m, on: 0, t: -i * .9, x: 0, y: 0, z: 2.5 }; });
const sandalia = { v: 0, g: new THREE.Group() }; { const cu = new THREE.MeshStandardMaterial({ color: '#8a5230', roughness: .9 }), s = new THREE.Mesh(new THREE.CapsuleGeometry(.14, .3, 4, 12), cu); s.scale.set(1, 1, .25); s.rotation.z = Math.PI / 2; const t1 = new THREE.Mesh(new THREE.TorusGeometry(.13, .028, 6, 14, Math.PI), cu); t1.position.set(.1, 0, .03); t1.rotation.set(Math.PI / 2, Math.PI / 2, 0); const t2 = t1.clone(); t2.position.x = -.14; sandalia.g.add(s, t1, t2); sandalia.g.visible = false; esc.add(sandalia.g); }
function portada() { M = 'portada'; U.n.value = noche = 0; mar = 0; tap = 0; P.kids.o.visible = P.hero.o.visible = true; P.kids.o.position.set(-.78, .42, .12); P.kids.o.rotation.y = .2; P.hero.o.position.set(.4, .2, -.05); P.hero.o.rotation.y = -.1; for (const k in P) P[k].base = 'Idle_Loop'; P.kids.hace('M_Waving', 2.6); P.hero.hace('Idle_Loop'); peces.forEach(p => { if (p.i < p.T.n) nace(p, true); else p.e = -1; }); ny = .6; }

/* ---------- cada cuadro ---------- */
const Z0 = new THREE.Matrix4().makeScale(0, 0, 0), mano = new THREE.Vector3(), bor = new THREE.Vector3(), cen = new THREE.Vector3(); let rel = new THREE.Clock(), lento = 0, cuad = 0;
function mide() { ren.setPixelRatio(dpr); ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
function paso(dt) {
  const t = U.t.value += dt; temblor = Math.max(0, temblor - dt * .5); U.ray.value = Math.max(0, U.ray.value - dt * 3);
  /* la barra: avanza hacia donde va la carga de verdad, sin saltos */
  carga = Math.min(meta, carga + dt * velo); espera = Math.max(0, espera - dt); const quedo = performance.now() - latido > 900; /* la página está ocupada armando el mundo: la red sigue sola */
  if (M !== 'portada' && Math.abs(carga - dicho) > .004) { dicho = carga; pm({ q: 'carga', f: carga }); }
  /* Kids no tiene noche: mientras carga, el atardecer se abre en un día claro, como el mundo al que entra */
  U.dia.value = sua(U.dia.value, M === 'portada' || rama !== 'kids' ? 0 : hecha || lista || M === 'llena' ? 1 : THREE.MathUtils.smoothstep(carga, .08, primera ? ULT : 1), 1.5, dt);
  noche = sua(noche, M === 'portada' ? 0 : rama === 'kids' ? 0 : !primera ? carga * .4 : hecha || M === 'pesada' || M === 'llena' || lista ? 1 : THREE.MathUtils.smoothstep(carga, .1, ULT), 1.5, dt); U.n.value = noche;
  hemi.intensity = lerp(2.1, .75, noche); hemi.color.set('#ffe2c4').lerp(CN, noche); sol.intensity = lerp(3.1, .7, noche); sol.color.set('#ffd19a').lerp(CN2, noche); contra.intensity = lerp(1.6, .5, noche); frente.intensity = lerp(2.2, .7, noche); const par = .9 + .1 * Math.sin(t * 17) * Math.sin(t * 7.3), fl = THREE.MathUtils.smoothstep(noche, .3, .6); farol.intensity = 16 * fl * par; llama.material.opacity = fl; llama.scale.setScalar(.75 * par);
  /* mar y barca */
  mar = sua(mar, M === 'pesada' ? .8 : hecha ? .5 : .25, 2, dt); barca.position.y = -.28 + Math.sin(t * 1.5) * .05 * (1 + mar); barca.rotation.z = Math.sin(t * 1.15) * .028 * (1 + mar * 2.2) - (M === 'pesada' ? .1 * (1 - fuerza * .4) : 0); barca.rotation.x = Math.sin(t * .9) * .02 * (1 + mar) + (M === 'pesada' ? .1 : 0);
  lucecita.visible = M === 'noche' && rama === 'kids'; if (lucecita.visible) { const k = clamp(tf / 2.6, 0, 1), e = k * k * (3 - 2 * k); lucecita.position.set(-.1 + Math.sin(k * 7) * 1.1 * (1 - k * .3) + e * .7, .6 + e * 3.3 + Math.sin(k * 9) * .25, 3); lucecita.scale.setScalar(.35 + Math.min(1, k * 4) * .75 + Math.sin(t * 9) * .06); for (let i = 0; i < 2; i++) gota(lucecita.position.x + (R() - .5) * .3, lucecita.position.y + (R() - .5) * .3, 3, (R() - .5) * .7, -.3 - R() * .6, .4, .9, ORO); }
  for (const k in P) if (P[k].o.visible) P[k].tick(dt);
  /* red */
  const w = ancho(), lim = w * .95;
  if (M === 'listo') { nx = sua(nx, .35, 6, dt); ny = sua(ny, .15 + Math.sin(t * 2) * .08, 6, dt); const ult = tocaUltima(); ayuda(espera ? '' : ult ? (rama === 'hero' ? 'Ya es de noche. Tirá la última red' : '¡Ya casi entrás! Tirá la última red') : lanz ? '' : 'Mantené apretado para bajar la red', 1); quieto = ult ? quieto + dt : 0; if (lista && !ult) fin(); else if (quieto > (lista ? .8 : 7)) { dedoX = 0; lanza(); } }
  if (M === 'baja') { nx = sua(nx, clamp(dedoX, -lim, lim), 7, dt); ny -= dt * (4.6 + lanz * .35); if (R() < .4) gota(nx + (R() - .5) * 1.2, ny + .3, 2.8, 0, 1.6, -1, 1.1, BL); if (quedo) baja = false; if (lanz === 1 && !grande) ayuda(ny < -6 ? '¡Soltá para subir!' : 'Mové el dedo para los costados', ny < -6); if ((quedo || lista) && !grande && ny < -4) vuelve(); if (ny < -(grande ? 8 : prof) || (grande && !baja && ny < -5)) vuelve(); }
  if (M === 'vuelve') { nx = sua(nx, clamp(dedoX, -lim, lim), 8, dt); ny += dt * (3.9 + Math.min(1.8, cargaRed.length * .06)); if (R() < .5) gota(nx + (R() - .5) * 1.4, ny - .6, 2.8, 0, -.6, 0, .7, BL); if (lanz < 3 && !cargaRed.length) ayuda('Llevá la red hacia los peces'); else ayuda('');
    rT -= dt; if (rT <= 0) racha = 0; for (const p of peces) if (p.e === 0) { const dx = nx - p.x, dy = ny - p.y; if (Math.abs(dy) < 1.5 && Math.abs(dx) < 1.45) { p.x += dx * dt * 3; } if (Math.abs(dx) < .95 && dy > -.55 && dy < .5) atrapa(p); }
    if (ny >= -.25) llega(); }
  if (M === 'sube') { tf += dt; ny = sua(ny, .5, 5, dt); if (tf > 1.5 + Math.min(1.1, sub.length * .05)) { M = 'listo'; } }
  if (M === 'pesada') { fT += dt; fuerza = clamp(fuerza + dt * (lista ? .7 : quedo ? .16 : fT > 5 ? .09 : -.045), 0, 1); ny = lerp(ny0, -.3, fuerza) + Math.sin(t * 9) * .05; nx = sua(nx, Math.sin(t * 3) * .18, 3, dt); pm({ q: 'tira', v: fuerza }); ayuda('¡Tirá! Tocá rápido', 1); if (R() < .7) gota((R() - .5) * 2, ny + R(), 3, (R() - .5), 1.5, -1, .9, BL); if (fuerza >= 1) llena(); }
  if (M === 'llena') { tf += dt; ny = sua(ny, .7, 6, dt); if (R() < .5) gota((R() - .5) * 4, 3 + R() * 2.5, 2.5, 0, -1, 2, 1.2, ORO); if (tf > 3) nocturna(); }
  if (M === 'noche') { tf += dt; if (tf > (rama === 'kids' ? 2.6 : 1.2)) { if (lista) fin(); else if (tf > 3) { M = 'listo'; yo.base = 'Idle_Loop'; yo.hace('Idle_Loop'); } } }
  const verRed = M !== 'portada' && M !== 'noche' && M !== 'fin'; red.visible = soga.visible = verRed; ti.forEach(m => m.visible = verRed);
  if (verRed) { red.position.set(nx, ny, 2.75); red.rotation.z = Math.sin(t * 2.3) * .06; const ab = M === 'baja' ? .55 : 1; red.scale.x = red.scale.z = sua(red.scale.x, M === 'pesada' ? 1.25 : ab, 9, dt); bolsa.scale.y = sua(bolsa.scale.y, M === 'pesada' ? 1.5 : .95 + Math.min(.5, cargaRed.length * .03), 5, dt); const h = yo.B.hand_r || yo.B.hand_l; if (h) h.getWorldPosition(mano); else mano.set(0, 1.3, .5); cen.set(nx, ny + 1.1, 2.75); tensa(soga, cen, mano); ti.forEach((m, i) => { const a = i * 1.571 + .6; bor.set(nx + Math.cos(a) * .83 * red.scale.x, ny, 2.75 + Math.sin(a) * .83 * red.scale.x); tensa(m, bor, cen); }); }
  /* peces */
  for (const p of peces) { if (p.e === -1 || p.e === -2) { p.T.I.setMatrixAt(p.i, Z0); if (p.e === -2) nace(p); continue; }
    if (p.e === 0) { p.x += p.d * p.vx * dt; p.r = Math.sin(t * 1.3 + p.f) * .12; dum.position.set(p.x, p.y + Math.sin(t * 1.1 + p.f) * .12, p.z); dum.rotation.set(0, p.d > 0 ? .25 : Math.PI - .25, p.r); dum.scale.setScalar(p.s); if (p.x * p.d > w + 2) nace(p); }
    else if (p.e === 1) { p.x = sua(p.x, nx + p.ox, 14, dt); p.y = sua(p.y, ny + p.oy, 14, dt); p.z = sua(p.z, 2.75 + p.oz, 10, dt); dum.position.set(p.x, p.y, p.z); dum.rotation.set(0, p.d > 0 ? .2 : 3, Math.sin(t * 14 + p.f) * .4 + (p.i % 2 ? .5 : -.4)); dum.scale.setScalar(Math.min(.72, p.s * .62)); }
    else { p.t += dt; if (p.t < 0) { p.x0 = nx + p.ox; p.y0 = ny + Math.min(.1, p.oy); p.z0 = 2.75 + p.oz; } const k = clamp(p.t / .62, 0, 1); p.x = lerp(p.x0, p.x1, k); p.y = lerp(p.y0, .55, k) + Math.sin(Math.PI * k) * p.h; p.z = lerp(p.z0, p.z1, k); dum.position.set(p.x, p.y, p.z); dum.rotation.set(0, .3, t * 9 + p.f); dum.scale.setScalar(Math.min(.95, p.s * lerp(.62, .9, k)) * (k > .85 ? (1 - k) / .15 : 1)); if (k >= 1) { suma(p.T.v); nota((p.i * 3) % 11, .06, .18); gota(p.x, p.y + .2, p.z + .8, 0, 1, 2, .5, ORO); if (p.i < p.T.n && M !== 'llena') nace(p); else p.e = -1; dum.scale.setScalar(0); } }
    dum.updateMatrix(); p.T.I.setMatrixAt(p.i, dum.matrix); }
  TIPO.forEach(T => T.I.instanceMatrix.needsUpdate = true);
  for (const s of saltan) { if (M !== 'portada') { s.on = 0; s.m.visible = false; s.t = -R() * 2; continue; } s.t += dt; if (!s.on) { s.m.visible = false; if (s.t > 0 && s.t < .1) { s.on = 1; s.x0 = (R() - .5) * w * 1.1; s.dx = (s.x0 > 0 ? -1 : 1) * (.7 + R() * .9); s.t = .1; splash(s.x0, 10, .7); agu(.18, 2400, 700, .14); } else if (s.t > .1) s.t = -.3 - R() * 1.1; continue; }
    const k = (s.t - .1) / 1.35; if (k > 1) { s.on = 0; s.t = -.3 - R() * 1.2; splash(s.x, 10, .7); continue; } s.x = s.x0 + s.dx * k; s.y = Math.sin(Math.PI * k) * 1.5 - .15; s.m.visible = true; s.m.position.set(s.x, s.y, s.z); s.m.rotation.set(0, s.dx > 0 ? 0 : Math.PI, Math.cos(Math.PI * k) * 1.05); }
  if (sandalia.v > 0) { sandalia.v -= dt * .6; const k = 1 - sandalia.v; sandalia.g.visible = true; sandalia.g.position.set(.4, .3 + Math.sin(Math.PI * k) * 2, 2.9); sandalia.g.rotation.set(.9, t * 2, t * 4); } else sandalia.g.visible = false;
  for (let i = 0; i < NB; i++) { const b = bur.v[i]; if (b.l > 0) { b.l -= dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; const a = Math.max(0, b.l / b.L); bur.p.set([b.x, b.y, b.z], i * 3); bur.c.set([b.c[0] * a, b.c[1] * a, b.c[2] * a], i * 3); if (b.l <= 0) bur.p[i * 3 + 1] = -999; } } bg.attributes.position.needsUpdate = bg.attributes.color.needsUpdate = true;
  /* cámara */
  const sigue = M === 'baja' || M === 'vuelve' ? Math.min(.55, ny + 1.6) : M === 'pesada' ? Math.min(.2, ny + 1.9) : .55; camY = sua(camY, sigue, M === 'sube' ? 5 : 4.5, dt); const sh = temblor * .35, dist = cam.aspect < .8 ? 13.2 : 10.5; cam.position.set((R() - .5) * sh, camY + 1.15 + (R() - .5) * sh, dist); cam.lookAt(0, camY + .05, 0);
  const H = 54; cielo.position.set(0, H / 2 - .4, -42); cielo.scale.set(62 * 1.25, H, 1);
}
const CN = new THREE.Color('#5a74c8'), CN2 = new THREE.Color('#9ab4ff');
/* 30 cuadros por segundo alcanzan y le dejan lugar al celular para armar el mundo; si igual no llega, baja la nitidez */
let vive = true, ult0 = 0; const pide = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);
function cuadro(t) { if (!vive) return; pide(cuadro); if (t - ult0 < (M === 'portada' ? 15 : 30)) return; const d = Math.min(1, (t - ult0) / 1000); ult0 = t; paso(Math.min(.05, d)); ren.render(esc, cam); if (++cuad > 40 && d < .3) { lento = lerp(lento, d, .04); if (lento > .05 && dpr > .8) { dpr = Math.max(.75, dpr * .8); lento = .033; cuad = 0; mide(); if (dpr < 1.1 && ren.shadowMap.enabled) { ren.shadowMap.enabled = false; sol.castShadow = false; } } } }
{ const L = new o.GLTFLoader(); /* en un worker no hay <img>: las texturas se abren como mapas de bits */ L.register(p => { p.textureLoader = new THREE.ImageBitmapLoader(p.options.manager); p.textureLoader.setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none' }); return { name: 'kp' }; });
  const [hh, kk] = await Promise.all(['hero.glb', 'kids.glb'].map(u => L.loadAsync(o.base + u))); P.hero = persona(hh, false); P.kids = persona(kk, true); barca.add(P.hero.o, P.kids.o); }
mide(); portada(); ren.compile(esc, cam); pide(cuadro); pm({ q: 'vivo' });
return m => { latido = performance.now(); switch (m.q) {
  case 'toca': toca(m.x, m.y); break; case 'mueve': dedoX = mundoX(m.x); break; case 'suelta': suelta(); break;
  case 'tam': innerWidth = m.w; innerHeight = m.h; mide(); break; case 'empieza': empieza(m.rama, m.primera); break;
  case 'avance': meta = Math.max(meta, m.f); velo = Math.max(.004, (meta - carga) / Math.max(.3, (m.ms || 300) / 1000)); break;
  case 'listo': lista = true; meta = 1; velo = 1.2; break;
  case 'estado': pm({ q: 'estado', M, carga, pts, ny, hecha, lista, dpr, saltan: (s => s && pantalla(s.x, s.y, s.z))(saltan.find(s => s.on && s.y > .4)) }); break;
  case 'chau': vive = false; try { ren.dispose(); ren.forceContextLoss(); } catch (e) {} break; } };
}
