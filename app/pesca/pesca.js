/* Portada y carga con la pesca en el lago. Lo que se lee, se toca y se escucha; el dibujo está en escena.js, en un worker.
   - Portada (sin cuenta, celular o ventana angosta): Kids y Hero en la barca; los peces que saltan se pueden tocar.
   - Carga: se pesca mientras el mundo baja y se arma. Quien todavía no hizo su primera parada tira la última red de noche y sube llena.
   Si el aparato no da para esto, o algo falla, queda lo de siempre: la portada con las dos caras y la sala de espera. Para apagarla: ?pesca=0 */
const base = new URL('./', import.meta.url).href, $c = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const PEZ = '<svg viewBox="0 0 40 28" aria-hidden="true"><path d="M2 5l9 9-9 9c-1-6-1-12 0-18zM9 14C14 4 29 2 38 14 29 26 14 24 9 14z" fill="#ffcf5a"/><circle cx="30" cy="12" r="2.2" fill="#3a1b04"/></svg>';
const HERO = { '¡Racha!': 'Buena racha', '¡Imparable!': 'Nada la frena', '¡Dorado!': 'Pez dorado', '¡Qué pesca!': 'Buena pesca', '¡Tremendo!': 'Gran pesca', '¡Increíble!': 'Pesca enorme', '¡Una sandalia!': 'Una sandalia', '¡Se escaparon!': 'Se escaparon', '¡Viene pesadísima!': 'Está pesada. No la sueltes', '¡La red sube llena!': 'La red sube llena' };
let K = null, modo = '', rama = 'kids', vivo = null, finR = null, AC = null, sal = null, mus = null, latT = 0, rota = false;
const marca = k => { try { if (window.khMarca) window.khMarca(k); else (window.khCola = window.khCola || []).push(k); } catch (e) {} };

/* ¿este aparato puede? Los iPhone con poca memoria y los que ya se cortaron siguen con lo de siempre */
export function apta() {
  try {
    if (rota) return false; /* la portada limpia la dirección: se mira la de cuando se abrió la página */ const nv = performance.getEntriesByType('navigation')[0], q = new URL((nv && nv.name) || location.href).searchParams.get('pesca'); if (q === '0') return false;
    if (!window.Worker || !window.OffscreenCanvas || !window.createImageBitmap || !HTMLCanvasElement.prototype.transferControlToOffscreen) return false;
    if (q === '1') return true;
    /* si la vez pasada el navegador se cortó justo mientras se pescaba, en este aparato no se ofrece más */ if (!modo && localStorage.getItem('tsp:kpva')) { localStorage.setItem('tsp:kpmal', '1'); localStorage.removeItem('tsp:kpva'); } if (+(localStorage.getItem('tsp:cortes') || 0) > 0 || localStorage.getItem('tsp:kpmal')) return false;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); if (ios && (devicePixelRatio || 2) < 3) return false;
    return !(navigator.deviceMemory && navigator.deviceMemory < 3);
  } catch (e) { return false; }
}
const manda = m => { if (K && K.w) K.w.postMessage(m); };
function monta() {
  if (vivo) return vivo;
  if (!apta()) return Promise.resolve(false);
  return vivo = new Promise(ok => {
    try {
      if (!document.getElementById('kp-css')) { const l = $c('link'); l.id = 'kp-css'; l.rel = 'stylesheet'; l.href = base + 'pesca.css'; document.head.appendChild(l); }
      const el = $c('div'); el.id = 'kp'; el.hidden = true;
      el.innerHTML = `<canvas></canvas><div class="kp-hud"><div class="kp-car" role="status"><p><span class="kp-t">Cargando el mundo</span><b class="kp-n" data-notr>0 %</b></p><i><b></b></i><small class="kp-s"></small></div><div class="kp-pts" data-notr>${PEZ}<span>0</span></div></div><div class="kp-ay"></div><div class="kp-gr"></div><div class="kp-ti" hidden><b></b></div><button type="button" class="kp-am" hidden>Jugar con amigos</button><div class="kp-in"><span>Cargando el mundo…</span><b>Mientras tanto, ¡a pescar!</b></div>`;
      document.body.appendChild(el); const cv = el.querySelector('canvas'), off = cv.transferControlToOffscreen(), s = q => el.querySelector(q);
      K = { el, cv, hud: s('.kp-hud'), t: s('.kp-t'), n: s('.kp-n'), bar: s('.kp-car i b'), car: s('.kp-car'), s: s('.kp-s'), p: s('.kp-pts'), pn: s('.kp-pts span'), ay: s('.kp-ay'), gr: s('.kp-gr'), ti: s('.kp-ti'), am: s('.kp-am'), inn: s('.kp-in'), f: 0 };
      const cod = `let f=null,c=[];self.onmessage=async e=>{const m=e.data;if(m.q!=='abre'){f?f(m):c.push(m);return;}try{const THREE=await import(m.three);self.__THREE=THREE;const g=await import(m.gltf),s=await import(m.base+'escena.js');f=await s.escena(Object.assign(m,{THREE,GLTFLoader:g.GLTFLoader}),x=>{x.cu=Date.now();self.postMessage(x);});c.forEach(f);}catch(x){self.postMessage({q:'mal',t:String(x&&x.stack||x)});}};`;
      const u = URL.createObjectURL(new Blob([cod], { type: 'text/javascript' })), w = K.w = new Worker(u, { type: 'module' });
      const mal = t => { console.warn('pesca', t); rota = true; clearTimeout(tope); ok(false); quita(); }, tope = setTimeout(() => mal('tiempo'), 30000);
      w.onerror = e => mal(e.message || 'worker'); w.onmessage = e => { const m = e.data; if (m.q === 'vivo') { clearTimeout(tope); K.ya = true; ok(true); bajaMusica(); } else if (m.q === 'mal') mal(m.t); else llega(m); };
      const mem = navigator.deviceMemory || 8;
      w.postMessage({ q: 'abre', three: window.THREE_URL || 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js', gltf: window.H3_BASE ? window.H3_BASE + 'gltf.js' : new URL('../../hero/gltf.js', import.meta.url).href, base, lienzo: off, w: innerWidth, h: innerHeight, dpr: devicePixelRatio || 1, flojo: mem <= 4 }, [off]);
      latT = setInterval(() => manda({ q: 'late' }), 250); addEventListener('resize', tam); addEventListener('pointerdown', toca, true); addEventListener('pointermove', mueve, true); ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, suelta, true)); addEventListener('blur', suelta); addEventListener('keydown', tecla); addEventListener('keyup', tecla); document.addEventListener('visibilitychange', oculta);
    } catch (e) { console.warn('pesca', e); rota = true; ok(false); quita(); }
  });
}
const tam = () => manda({ q: 'tam', w: innerWidth, h: innerHeight });
const tapa = e => e.target && e.target.closest && e.target.closest('button,a,input,select,#v3fail,.khp');
function toca(e) { if (!K || !K.ya || !modo || tapa(e)) return; if (modo === 'portada' && !document.body.classList.contains('kpport')) return; audio(); manda({ q: 'toca', x: e.clientX, y: e.clientY }); if (modo === 'carga' && e.cancelable) e.preventDefault(); }
function mueve(e) { if (modo === 'carga' && (e.pointerType !== 'mouse' || e.buttons)) manda({ q: 'mueve', x: e.clientX }); }
function suelta(e) { if (AC && modo && e && e.type === 'pointerup') audio(); /* en el celular el permiso para sonar llega al levantar el dedo */ if (modo === 'carga') manda({ q: 'suelta' }); }
function tecla(e) { if (modo !== 'carga' || e.code !== 'Space' || tapa(e)) return; e.preventDefault(); if (e.type === 'keyup') suelta(); else if (!e.repeat) { audio(); manda({ q: 'toca', x: innerWidth / 2, y: innerHeight / 2 }); } }
function oculta() { if (document.hidden) { suelta(); if (mus) mus.pause(); } else if (mus && modo) mus.play().catch(() => {}); }

/* ---------- sonido: notas hechas en el momento y la música de cada juego ---------- */
const NOT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
function audio() { if (mus && mus.paused && !document.hidden) mus.play().catch(() => {}); if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return; } try { AC = new (window.AudioContext || window.webkitAudioContext)(); sal = AC.createGain(); sal.gain.value = .5; sal.connect(AC.destination); } catch (e) {} if (!mus) musica(modo === 'carga' ? rama : 'kids'); }
/* la música se baja antes y se guarda entera: el iPhone no toca un audio que el servidor no le da por partes, y así suena en el mismo toque */
const MP3 = {}; const bajaMusica = () => ['kids', 'hero'].forEach(r => { if (!MP3[r]) { MP3[r] = ' '; fetch(base + r + '.mp3').then(q => q.ok ? q.blob() : Promise.reject()).then(b => { MP3[r] = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); if (AC && !mus && modo && (modo === 'carga' ? rama : 'kids') === r) musica(r); }).catch(() => { MP3[r] = ''; }); } });
function musica(r) { try { const u = MP3[r]; if (!u || u === ' ') return; if (!mus) { mus = new Audio(); mus.loop = true; } if (mus.src !== u) mus.src = u; mus.volume = .35; mus.play().catch(() => {}); } catch (e) {} }
function nota([k, v = .14, d = .3, tipo = 'triangle', dt = 0]) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + dt, f = (modo === 'carga' && rama === 'hero' ? 196 : 392) * 2 ** (NOT[Math.max(0, Math.min(12, k))] / 12); o.type = tipo; o.frequency.setValueAtTime(f * .7, t); o.frequency.exponentialRampToValueAtTime(f, t + .04); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(sal); o.start(t); o.stop(t + d + .02); }
function agu([d, f0, f1, v]) { if (!AC) return; const n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), q = b.getChannelData(0); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.6); const s = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime; s.buffer = b; l.type = 'lowpass'; l.frequency.setValueAtTime(f0, t); l.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.value = v; s.connect(l).connect(g).connect(sal); s.start(); }

/* ---------- avisos del dibujo ---------- */
const otra = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
function llega(m) {
  if (!K) return;
  /* si la página estuvo ocupada, los sonidos y carteles que quedaron en la fila ya no van: sonarían todos juntos */
  if (m.cu && Date.now() - m.cu > (m.q === 'grito' ? 5000 : 700) && /^(nota|agu|vib|num|grito)$/.test(m.q)) return;
  switch (m.q) {
    case 'nota': nota(m.a); break; case 'agu': agu(m.a); break; case 'vib': try { navigator.vibrate && navigator.vibrate(m.p); } catch (e) {} break;
    case 'pts': K.pn.textContent = m.n; otra(K.p, 'pum'); if (modo === 'portada' && K.pill) { K.pill.lastChild.textContent = m.n; K.pill.className = 'kp-pill n'; otra(K.pill, 'pum'); } break;
    case 'num': { const e = $c('div', 'kp-num' + (m.oro ? ' oro' : '')); e.textContent = m.t; e.dataset.notr = '1'; e.style.left = m.x + 'px'; e.style.top = m.y + 'px'; (modo === 'portada' ? document.body : K.el).appendChild(e); setTimeout(() => e.remove(), 800); break; }
    case 'grito': if (modo === 'carga') { K.gr.textContent = rama === 'hero' ? HERO[m.t] || m.t : m.t; otra(K.gr, 'va'); } break;
    case 'ayuda': K.ay.textContent = m.t; K.ay.classList.toggle('late', !!m.late); break;
    case 'tira': K.ti.hidden = m.v == null; if (m.v != null) K.ti.firstChild.style.width = m.v * 100 + '%'; break;
    case 'carga': K.f = m.f; K.bar.style.width = m.f * 100 + '%'; K.n.textContent = Math.floor(m.f * 100) + ' %'; break;
    case 'llena': marca('pesca-llena'); break; case 'estado': if (K.est) K.est(m); break;
    case 'fin': if (finR) finR(); break;
  }
}

/* ---------- portada ---------- */
/* solo con el celular o la ventana parada: en la compu la portada ancha queda como estaba */
export async function portada() {
  if (!matchMedia('(max-aspect-ratio:1/1)').matches || !apta()) return;
  if (!await monta() || modo === 'carga' || !K) return; const v = document.getElementById('profilesView'); if (!v || v.hidden || !v.querySelector('.qj.libre')) { if (!modo) quita(); return; }
  modo = 'portada'; if (!K.pill) { K.pill = $c('div', 'kp-pill', PEZ + '<span>Tocá los peces</span>'); } const l = document.getElementById('profLogo'); if (l) l.after(K.pill); else v.prepend(K.pill);
  K.el.className = 'abajo'; K.el.hidden = false; document.body.classList.add('kpport');
  /* si se va a otra pantalla (Ya tengo cuenta), se apaga; al entrar a jugar sigue como carga */
  if (K.ob) K.ob.disconnect(); K.ob = new MutationObserver(() => { if (v.hidden && modo === 'portada') setTimeout(() => { if (v.hidden && modo === 'portada') quita(); }, 0); }); K.ob.observe(v, { attributes: true, attributeFilter: ['hidden'] });
}

/* ---------- carga ---------- */
/* al tocar Kids o Hero, dentro del mismo toque (así el celular deja sonar la música) */
export function elige(r, primera) { if (!K || !K.ya) return false; audio(); empieza(r, primera); return true; }
function empieza(r, primera) {
  rama = r; modo = 'carga'; document.body.classList.remove('kpport'); document.body.classList.add('khpesca'); if (K.pill) K.pill.remove();
  K.el.className = r; K.el.hidden = false; K.car.classList.remove('ya'); K.t.textContent = 'Cargando el mundo'; K.s.textContent = ''; K.am.hidden = true; K.inn.classList.remove('va'); otra(K.inn, 'va'); if (AC) musica(r); manda({ q: 'empieza', rama: r, primera }); marca('pesca'); try { localStorage.setItem('tsp:kpva', '1'); } catch (e) {}
  clearTimeout(K.red); K.red = setTimeout(() => { if (modo === 'carga' && !K.une) quita(); }, 75000); /* nadie tomó la carga: no se queda tapando */
}
/* la sala de espera (walk3d.js) avisa por acá cómo viene la carga. U es la sala: prog, arm y close */
export function une(U, r, primera, amigos) {
  const prog = U.prog, arm = U.arm, close = U.close; let conBajada = false, et = 0, fuera = false, ultimo = null; K && (K.une = true);
  const pon = (f, ms, t) => { ultimo = [f, ms, t]; if (!K || modo !== 'carga') return; manda({ q: 'avance', f, ms }); if (t) K.s.textContent = t; };
  U.prog = function (f, t) { prog.call(U, f, t); if (f != null) { conBajada = true; pon(f * .6, 400, 'Bajando el mundo…'); } };
  U.arm = function (n) { arm.call(U, n); const a = U.etapa; if (a && a[0] > et) { et = a[0]; pon(conBajada ? .6 + .4 * a[2] / 100 : a[2] / 100, a[3], a[1]); } };
  U.suelta = () => { fuera = true; quita(); }; /* la sala necesita mostrar algo suyo (reintentar, entrar igual) */
  U.close = function () { if (fuera || !K || modo !== 'carga') { fuera = true; quita(); close.call(U); return; } fuera = true;
    K.t.textContent = '¡El mundo está listo!'; K.s.textContent = ''; K.car.classList.add('ya'); K.am.hidden = true; manda({ q: 'listo' });
    let ya = false; const va = () => { if (ya) return; ya = true; close.call(U); if (K) { K.el.classList.add('chau'); if (mus) { const m = mus, t = setInterval(() => { m.volume = Math.max(0, m.volume - .04); if (m.volume <= 0) { clearInterval(t); m.pause(); } }, 60); mus = null; } setTimeout(quita, 700); } else quita(); };
    finR = va; setTimeout(va, primera ? 11000 : 4000); };
  const am = () => { if (!K || !amigos) return; K.am.hidden = false; K.am.onclick = U.suelta; };
  if (K && K.ya && modo === 'carga') { am(); return; }
  monta().then(ok => { if (!ok || fuera || !K || et >= 4) { if (ok && K && modo !== 'carga') quita(); return; } K.une = true; const a = ultimo; empieza(r, primera); am(); if (a) pon(...a); });
}
const limpia = () => { try { localStorage.removeItem('tsp:kpva'); } catch (e) {} }; addEventListener('pagehide', limpia);
export function quita() {
  if (modo === 'carga') limpia();
  modo = ''; finR = null; vivo = null; document.body.classList.remove('kpport', 'khpesca'); clearInterval(latT); removeEventListener('resize', tam); removeEventListener('pointerdown', toca, true); removeEventListener('pointermove', mueve, true); ['pointerup', 'pointercancel'].forEach(k => removeEventListener(k, suelta, true)); removeEventListener('blur', suelta); removeEventListener('keydown', tecla); removeEventListener('keyup', tecla); document.removeEventListener('visibilitychange', oculta);
  if (mus) { mus.pause(); mus = null; } if (AC) { const a = AC; AC = null; setTimeout(() => a.close().catch(() => {}), 1500); }
  if (!K) return; const k = K; K = null; clearTimeout(k.red); if (k.ob) k.ob.disconnect(); if (k.pill) k.pill.remove(); k.el.remove(); if (k.w) { k.w.postMessage({ q: 'chau' }); setTimeout(() => k.w.terminate(), 400); }
}
/* para las pruebas */ export const estado = () => new Promise(r => { if (!K || !K.ya) { r(null); return; } K.est = r; manda({ q: 'estado' }); setTimeout(() => r(null), 3000); });
window.KP = { portada, elige, une, quita, estado, apta };
