/* «Fotógrafo» del suelo (G291): se corre en el navegador de una compu con buena placa, con el juego abierto en Ultra.
   Para cada franja de 64 m: color del suelo con su pasto + sol suave con sombras + penumbra del cielo. Deja webp en HORNO.out[k]. */
window.HORNO = { out: {}, log: [], err: [], px: 8.5 };
(() => {
  const H = window.HORNO, I = W3._i(), T = I.THREE, S = I.S, R = S.renderer;
  const rnd = (() => { let s = 12345; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const esPasto = m => /grp_field/.test((m.material && m.material.name) || '') || (m.userData && m.userData.m && m.userData.cap);
  const fuera = o => { for (let p = o; p && p !== S.scene; p = p.parent) { const u = p.userData || {}; if (p === S.av || u.h3 || u.hero || u.crowd || u.orb || u.beam || u.sky || u.dyn === 'ave' || p.isSprite || p.isPoints || p.isLight) return true; if (!p.visible) return true; } return false; };
  const animal = new Set(); try { I.AN.list.forEach(G => G.ims.forEach(([im]) => animal.add(im))); I.AN.sk.forEach(k => k.o.traverse(x => animal.add(x))); } catch (e) {}
  const items = new Set(); try { Object.values(S.items || {}).forEach(o => o.traverse(x => items.add(x))); Object.values(S.markers || {}).forEach(o => o.traverse(x => items.add(x))); } catch (e) {}
  /* entre foto y foto el juego avanza sin dibujar: solo hace crecer el pasto y llega cinco veces antes */
  H.avanza = async seg => { let n = performance.now() + 50, i = 0; const t0 = performance.now(), r0 = R.render; R.render = () => {}; try { while (performance.now() - t0 < seg * 1000) { n += 33; try { W3.loop(n); } catch (e) { H.err.push('loop ' + e.message); } if (++i % 4 === 0) await new Promise(r => setTimeout(r, 1)); } } finally { R.render = r0; } };
  const dirs = n => { const L = []; for (let i = 0; i < n; i++) { const u = (i + .5) / n, f = i * 2.399963, r = Math.sqrt(u) * .985; L.push(new T.Vector3(r * Math.cos(f), Math.sqrt(1 - r * r), r * Math.sin(f))); } return L; };
  const SOL = new T.Vector3(-.46, .62, -.5).normalize(), CIELO = dirs(30), SOLES = Array.from({ length: 8 }, (_, i) => { const a = i * 2.4, r = .045 * Math.sqrt((i + .5) / 8); return SOL.clone().add(new T.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)).normalize(); });
  const rt = (w, h) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: true });
  const som = new T.ShadowMaterial({ color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: true, fog: false }), lam = new T.MeshLambertMaterial({ color: 0xffffff, fog: false });
  const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qm = new T.ShaderMaterial({ uniforms: { a: { value: null }, n: { value: null }, s: { value: null }, k: { value: null }, kk: { value: 1 } }, depthTest: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform sampler2D a,n,s,k;varying vec2 v;void main(){vec3 A=texture2D(a,v).rgb;float N=clamp(texture2D(n,v).r,0.,1.2),so=clamp(1.-texture2D(s,v).r,0.,1.),sk=clamp(1.-texture2D(k,v).r,0.,1.);vec3 L=vec3(1.1,.99,.82)*.78*N*so+vec3(.80,.93,1.16)*.44*pow(sk,1.25)+vec3(.07,.055,.04)*sk;vec3 c=A*L;c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(clamp(c,0.,1.),1.);}' });
  qs.add(new T.Mesh(new T.PlaneGeometry(2, 2), qm));
  H.pieza = (x0, z0, w, h) => {
    const px = H.px * 2, PW = Math.round(w * px), PH = Math.round(h * px), cx = x0 + w / 2, cz = z0 + h / 2;
    const cam = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, 600); cam.position.set(cx, 300, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    S.scene.updateMatrixWorld(true);
    const ter = [], pas = [], cast = [], bs = new T.Sphere();
    S.scene.traverse(o => { if (!o.isMesh || !o.geometry) return; const u = o.userData || {}; if (u.terrain) { if (u.keep) return; if (o.parent !== S.scene && !o.parent.visible) return; const b = o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox); if (b.max.z < cz - h - 60 || b.min.z > cz + h + 60) return; ter.push(o); return; }
      if (esPasto(o)) { pas.push(o); return; } if (animal.has(o) || items.has(o) || fuera(o)) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || m.transparent || m.isShaderMaterial || (m.isMeshBasicMaterial && !m.map)) return;
      if (o.isInstancedMesh) { if (!o.count) return; if (!o.boundingSphere) o.computeBoundingSphere(); bs.copy(o.boundingSphere); } else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); bs.copy(o.geometry.boundingSphere); } bs.applyMatrix4(o.matrixWorld);
      if (Math.abs(bs.center.x - cx) > w / 2 + 45 + bs.radius || Math.abs(bs.center.z - cz) > h / 2 + 45 + bs.radius) return; cast.push(o); });
    const sv = { tm: R.toneMapping, sh: R.shadowMap.enabled, ty: R.shadowMap.type, au: R.shadowMap.autoUpdate, ac: R.autoClear, rt: R.getRenderTarget(), cc: R.getClearColor(new T.Color()), ca: R.getClearAlpha() };
    R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = true;
    const mk = L => { const s = new T.Scene(); s.matrixWorldAutoUpdate = false; s.children = L.slice(); return s; };
    const A = rt(PW, PH), N = rt(PW, PH), So = rt(PW, PH), Sk = rt(PW, PH), F = new T.WebGLRenderTarget(PW, PH), old = [];
    try {
      /* color: luz pareja, sin sombras */
      const am = new T.AmbientLight(0xffffff, Math.PI); am.updateMatrixWorld(); const rs = ter.concat(pas).map(o => [o, o.receiveShadow, o.frustumCulled]); rs.forEach(([o]) => { o.receiveShadow = false; o.frustumCulled = false; });
      R.setClearColor(0x4a4028, 1); R.setRenderTarget(A); R.clear(); R.render(mk(ter.concat(pas, [am])), cam); rs.forEach(([o, r, f]) => { o.receiveShadow = r; o.frustumCulled = f; });
      const tm = ter.map(o => [o, o.material, o.receiveShadow, o.castShadow, o.frustumCulled]); ter.forEach(o => { o.material = lam; o.receiveShadow = false; o.castShadow = true; o.frustumCulled = false; });
      const d = new T.DirectionalLight(0xffffff, Math.PI); d.position.copy(SOL).multiplyScalar(100); d.target.position.set(0, 0, 0); d.updateMatrixWorld(); d.target.updateMatrixWorld();
      R.setClearColor(0, 1); R.setRenderTarget(N); R.clear(); R.render(mk(ter.concat([d])), cam);
      /* sombras: las cosas tapan la luz pero no se dibujan */
      const ms = new Map(); cast.forEach(o => { old.push([o, o.castShadow]); o.castShadow = true; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!ms.has(m)) { ms.set(m, [m.colorWrite, m.depthWrite]); m.colorWrite = false; m.depthWrite = false; } }); });
      ter.forEach(o => { o.material = som; o.receiveShadow = true; });
      const l = new T.DirectionalLight(0xffffff, 1); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); const sc = l.shadow.camera, E = Math.hypot(w, h) / 2 + 8; sc.left = -E; sc.right = E; sc.top = E; sc.bottom = -E; sc.near = 1; sc.far = 420; l.shadow.bias = -.0012; l.shadow.normalBias = .06; l.shadow.radius = 2.5;
      const gy = S.W.hAt(cx, cz); l.target.position.set(cx, gy, cz); l.target.updateMatrixWorld(); const es = mk(ter.concat(cast, [l])); R.autoClear = false;
      const acum = (DR, dst) => { som.opacity = 1 / DR.length; R.setClearColor(0, 0); R.setRenderTarget(dst); R.clear(); for (const v of DR) { l.position.set(cx + v.x * 200, gy + v.y * 200, cz + v.z * 200); l.updateMatrixWorld(); R.setRenderTarget(dst); R.clearDepth(); R.render(es, cam); } };
      acum(SOLES, So); acum(CIELO, Sk); l.shadow.dispose();
      old.forEach(([o, c]) => { o.castShadow = c; }); ms.forEach(([c, w2], m) => { m.colorWrite = c; m.depthWrite = w2; }); tm.forEach(([o, m, r, c, f]) => { o.material = m; o.receiveShadow = r; o.castShadow = c; o.frustumCulled = f; });
      qm.uniforms.a.value = A.texture; qm.uniforms.n.value = N.texture; qm.uniforms.s.value = So.texture; qm.uniforms.k.value = Sk.texture; R.setRenderTarget(F); R.clear(); R.render(qs, qc);
      const buf = new Uint8Array(PW * PH * 4); R.readRenderTargetPixels(F, 0, 0, PW, PH, buf); const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const x = cv.getContext('2d'), im = x.createImageData(PW, PH); for (let y = 0; y < PH; y++) im.data.set(buf.subarray((PH - 1 - y) * PW * 4, (PH - y) * PW * 4), y * PW * 4); x.putImageData(im, 0, 0); H.n = [ter.length, pas.length, cast.length]; return cv;
    } finally { [A, N, So, Sk, F].forEach(q => q.dispose()); R.toneMapping = sv.tm; R.shadowMap.enabled = sv.sh; R.shadowMap.type = sv.ty; R.shadowMap.autoUpdate = sv.au; R.autoClear = sv.ac; R.setRenderTarget(sv.rt); R.setClearColor(sv.cc, sv.ca); }
  };
  H.franja = async (k, q) => { const x0 = I.PINT.x0, x1 = I.PINT.x1, W = x1 - x0, n = Math.max(1, Math.round(W / 60)), w = W / n, out = document.createElement('canvas'); out.width = H.ancho || 2048; out.height = H.alto || 512; const c = out.getContext('2d'); c.imageSmoothingQuality = 'high'; const t0 = performance.now();
    const sT = I.SEAS.u.sTint.value, st = { r: sT.r, g: sT.g, b: sT.b }, sd = I.SEAS.u.sDry.value;
    for (let i = 0; i < n; i++) { W3.tp(x0 + (i + .5) * w, k * 64 + 32); await H.avanza(i ? 1.5 : 4); for (let q = 0; q < 24 && (I.PG.pend || I.PG.cx > 1e8 || Math.hypot(I.PG.cx - S.av.position.x, I.PG.cz - S.av.position.z) > 9); q++) await H.avanza(.5); /* hasta que el pasto esté completo */ sT.r = sT.g = sT.b = .5; I.SEAS.u.sDry.value = 0; let cv; try { cv = H.pieza(x0 + i * w, k * 64 - 2, w, 68); } finally { Object.assign(sT, st); I.SEAS.u.sDry.value = sd; } c.drawImage(cv, Math.round(i * w / W * out.width), 0, Math.ceil(w / W * out.width) + 1, out.height); }
    H.out[k] = out.toDataURL('image/webp', q || .82); H.log.push(k + ': ' + Math.round(performance.now() - t0) + ' ms, ' + Math.round(H.out[k].length * .75 / 1024) + ' KB, ' + H.n.join('/')); return H.log[H.log.length - 1]; };
  /* parcelas de afuera: clave «lado_columna_fila»; primero las de los lugares y después el campo */
  /* la medida de las parcelas es la de los celulares (64 m), aunque acá el terreno se arme más fino */
  const TZ = (() => { const L = I.OL.Z1 - I.OL.Z0; return 32 * L / Math.round(L / 2); })();
  H.lista = () => { const O = I.OL, L = []; for (const s of [-1, 1]) for (let i = 0; i < 12; i++) for (let j = 0; j < Math.floor((O.Z1 - O.Z0) / TZ); j++) { const x0 = s > 0 ? O.X1 + i * O.T : -O.X1 - (i + 1) * O.T, cx = x0 + O.T / 2, cz = O.Z1 - (j + .5) * TZ; let d = 1e9; for (const p of O.sites) d = Math.min(d, Math.max(0, Math.hypot(p.x - cx, p.z - cz) - p.r)); L.push([d < 62 ? 0 : 1, j, s, i, d]); } L.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]); H.pueblos = L.filter(q => !q[0]).length; return L.map(q => q[2] + '_' + q[3] + '_' + q[1]); };
  H.parcela = async k => { const O = I.OL, [s, i, j] = k.split('_').map(Number), x0 = s > 0 ? O.X1 + i * O.T : -O.X1 - (i + 1) * O.T, z1 = O.Z1 - j * TZ, z0 = z1 - TZ, cx = x0 + O.T / 2, cz = (z0 + z1) / 2, t0 = performance.now(), a = S.av.position, far = Math.hypot(a.x - cx, a.z - cz) > 140; W3.tp(cx, cz); await H.avanza(far ? 3 : .9);
    for (let q = 0; q < 30; q++) { let T2 = null; for (const q2 of O.tiles.values()) if (q2.s === s && q2.i === i && q2.B.z0 <= cz && q2.B.z1 > cz) T2 = q2; if (T2 && T2.vegOk && !I.PG.pend && Math.hypot(I.PG.cx - a.x, I.PG.cz - a.z) < 9) break; await H.avanza(.35); }
    const sT = I.SEAS.u.sTint.value, st = { r: sT.r, g: sT.g, b: sT.b }, sd = I.SEAS.u.sDry.value; sT.r = sT.g = sT.b = .5; I.SEAS.u.sDry.value = 0; let cv; const p0 = H.px; H.px = 5.9; try { cv = H.pieza(x0 - 1, z0 - 1, O.T + 2, TZ + 2); } finally { H.px = p0; Object.assign(sT, st); I.SEAS.u.sDry.value = sd; }
    const out = document.createElement('canvas'); out.width = out.height = 384; const c = out.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(cv, 0, 0, 384, 384); H.out[k] = out.toDataURL('image/webp', .8); H.ms = Math.round(performance.now() - t0); H.hechas = (H.hechas || 0) + 1; };
  H.afuera = async L => { window.__fxKeep = 1; for (const k of L || H.lista()) { if (H.parar) break; try { await H.parcela(k); } catch (e) { H.err.push(k + ' ' + (e.stack || e).slice(0, 300)); } } H.fin2 = 1; };
  H.todas = async L => { window.__fxKeep = 1; for (const k of L) { if (H.parar) break; try { await H.franja(k); } catch (e) { H.err.push(k + ' ' + (e.stack || e).slice(0, 300)); } } H.fin = 1; };
})();
