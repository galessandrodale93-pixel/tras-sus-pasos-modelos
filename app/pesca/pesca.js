/* Portada y carga con la pesca en el lago. Lo que se lee, se toca y se escucha; el dibujo está en escena.js.
   - Portada y «¿Cómo querés jugar?» (game.js): el lago va de fondo y los peces que saltan se pueden tocar.
   - Carga: se pesca con la red mientras el mundo baja y se arma, y después todo lo que se quiera. Se entra con el botón «Entrar al mundo». La primera vez la red baja una vez más y sube llena: atrás viene el corto (corto.js, solo Hero) o el mundo.
   Una cosa por vez: arriba la barra, debajo un solo cartel, y abajo de todo los botones cuando hacen falta. Nada se pisa con nada.
   Si los dibujos no bajan, queda la foto del lago con la misma barra: la sala vieja no vuelve a aparecer. Para apagarla: ?pesca=0 */
import { corto, otra as verCorto } from './corto.js';
const base = new URL('./', import.meta.url).href, $c = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const PEZ = '<svg viewBox="0 0 40 28" aria-hidden="true"><path d="M2 5l9 9-9 9c-1-6-1-12 0-18zM9 14C14 4 29 2 38 14 29 26 14 24 9 14z" fill="#ffcf5a"/><circle cx="30" cy="12" r="2.2" fill="#3a1b04"/></svg>';
const HERO = { '¡Racha!': 'Buena racha', '¡Imparable!': 'Nada la frena', '¡Dorado!': 'Pez dorado', '¡Qué pesca!': 'Buena pesca', '¡Tremendo!': 'Gran pesca', '¡Increíble!': 'Pesca enorme', '¡Una sandalia!': 'Una sandalia', '¡Se escaparon!': 'Se escaparon', '¡La red sube llena!': 'La red sube llena' };
let K = null, modo = '', rama = 'kids', AC = null, sal = null, mus = null, latT = 0;
const marca = k => { try { if (window.khMarca) window.khMarca(k); else (window.khCola = window.khCola || []).push(k); } catch (e) {} };
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Mac/.test(UA) && navigator.maxTouchPoints > 1), SAF = IOS || (/AppleWebKit/.test(UA) && !/Chrom(e|ium)|Android/.test(UA));
const pide = (() => { /* la portada limpia la dirección: se mira la de cuando se abrió la página */ try { const nv = performance.getEntriesByType('navigation')[0]; return new URL((nv && nv.name) || location.href).searchParams.get('pesca'); } catch (e) { return null; } })();
/* anda en todos los aparatos: son dibujos, no un segundo mundo en 3D. Haberse cortado una vez ya no la apaga */
export const apta = () => pide !== '0';
try { localStorage.removeItem('tsp:kpmal'); localStorage.removeItem('tsp:kpva'); } catch (e) {} /* marcas de la versión anterior, que la apagaban para siempre */

const manda = m => { if (!K) return; if (K.habla) K.habla(m); else if (!/^(late|mueve|suelta|toca)$/.test(m.q)) K.cola.push(m); };
function monta() {
  if (K || !apta()) return !!K;
  if (!document.getElementById('kp-css')) { const l = $c('link'); l.id = 'kp-css'; l.rel = 'stylesheet'; l.href = base + 'pesca.css'; document.head.appendChild(l); }
  const el = $c('div'); el.id = 'kp'; el.hidden = true;
  el.innerHTML = `<canvas></canvas><div class="kp-bu" aria-hidden="true">${'<i></i>'.repeat(7)}</div><div class="kp-ui"><div class="kp-hud"><div class="kp-car" role="status"><p><span class="kp-t">Cargando el mundo</span><b class="kp-n" data-notr>0 %</b></p><i><b></b></i><small class="kp-s"></small></div><div class="kp-pts" data-notr>${PEZ}<span>0</span></div></div><div class="kp-av"><p class="kp-gr" hidden></p><p class="kp-ay"></p></div><div class="kp-pie"></div></div>`;
  document.body.appendChild(el); const s = q => el.querySelector(q);
  K = { el, cv: s('canvas'), t: s('.kp-t'), n: s('.kp-n'), bar: s('.kp-car i b'), car: s('.kp-car'), s: s('.kp-s'), p: s('.kp-pts'), pn: s('.kp-pts span'), ay: s('.kp-ay'), gr: s('.kp-gr'), pie: s('.kp-pie'), f: 0, cola: [], habla: null };
  const yo = K;
  latT = setInterval(() => manda({ q: 'late' }), 250); addEventListener('resize', tam); addEventListener('pointerdown', toca, true); addEventListener('pointermove', mueve, true); ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, suelta, true)); addEventListener('blur', suelta); addEventListener('keydown', tecla); addEventListener('keyup', tecla); document.addEventListener('visibilitychange', oculta);
  dibujante(yo).catch(e => { /* si aparte no anduvo, lo intenta la página con otro lienzo */ if (!yo.w || K !== yo) throw e; console.warn('pesca aparte', e); yo.w.terminate(); yo.w = null; yo.dos = 1; const c = $c('canvas'); yo.cv.replaceWith(c); yo.cv = c; return dibujante(yo); }).catch(e => { console.warn('pesca', e); if (K === yo) { yo.quieto = true; yo.el.classList.add('quieto'); } });
  return true;
}
/* el iPhone con iOS 18 o más nuevo muestra enseguida lo que se dibuja aparte, aunque la página esté ocupada; en los de antes dibuja la página */
const VER = +((/Version\/(\d+)/.exec(UA) || /OS (\d+)_/.exec(UA) || [])[1] || 0), APARTE = !SAF || VER >= 18;
/* el dibujo va aparte de la página: así el lago sigue vivo aunque el mundo la tenga ocupada. En el iPhone además queda guardado cada cuadro hasta que la página lo recibe,
   y por eso escena.js los espacia si la página no responde. En los iPhone de antes dibuja la página misma */
async function dibujante(yo) {
  const mem = navigator.deviceMemory || 8, o = { base, w: innerWidth, h: innerHeight, dpr: devicePixelRatio || 1, ios: SAF, flojo: mem <= 3 || +(localStorage.getItem('tsp:cortes') || 0) > 1 }, listo = f => { if (K !== yo) { f({ q: 'chau' }); return; } yo.habla = f; yo.el.classList.add('vivo'); manda({ q: 'sube', v: alto, ya: 1 }); manda({ q: 'tam', w: innerWidth, h: innerHeight }); yo.cola.splice(0).forEach(f); if (yo.pill) yo.pill.hidden = false; bajaMusica(); };
  if (pide !== 'pagina' && APARTE && !yo.dos && window.Worker && window.OffscreenCanvas && yo.cv.transferControlToOffscreen) {
    const off = yo.cv.transferControlToOffscreen(), cod = `let f=null,c=[];self.onmessage=async e=>{const m=e.data;if(m.q!=='abre'){f?f(m):c.push(m);return;}try{const s=await import(m.base+'escena.js');f=await s.escena(Object.assign(m,{worker:true}),x=>{x.cu=Date.now();self.postMessage(x);});c.forEach(f);}catch(x){self.postMessage({q:'mal',t:String(x&&x.stack||x)});}};`;
    const u = URL.createObjectURL(new Blob([cod], { type: 'text/javascript' })), w = yo.w = new Worker(u, { type: 'module' });
    return new Promise((ok, mal) => { const tope = setTimeout(() => mal(new Error('tiempo')), 30000); w.onerror = e => mal(new Error(e.message || 'worker')); w.onmessage = e => { const m = e.data; if (m.q === 'vivo') { clearTimeout(tope); listo(x => w.postMessage(x)); ok(); } else if (m.q === 'mal') mal(new Error(m.t)); else if (K === yo) llega(m); }; w.postMessage(Object.assign({ q: 'abre', lienzo: off }, o), [off]); });
  }
  const { escena } = await import(new URL('./escena.js', import.meta.url).href); if (K !== yo) return; const f = await escena(Object.assign(o, { lienzo: yo.cv }), m => { if (K === yo) llega(m); }); listo(f);
}
const tam = () => manda({ q: 'tam', w: innerWidth, h: innerHeight });
const tapa = e => e.target && e.target.closest && e.target.closest('button,a,input,select,#v3fail,.khp');
function toca(e) { if (!K || !modo || tapa(e)) return; audio(); manda({ q: 'toca', x: e.clientX, y: e.clientY }); if (modo === 'carga' && e.cancelable) e.preventDefault(); }
function mueve(e) { if (modo === 'carga' && (e.pointerType !== 'mouse' || e.buttons)) manda({ q: 'mueve', x: e.clientX }); }
function suelta(e) { if (AC && modo && e && e.type === 'pointerup') audio(); /* en el celular el permiso para sonar llega al levantar el dedo */ if (modo === 'carga') manda({ q: 'suelta' }); }
function tecla(e) { if (modo !== 'carga' || e.code !== 'Space' || tapa(e)) return; e.preventDefault(); if (e.type === 'keyup') suelta(); else if (!e.repeat) { audio(); manda({ q: 'toca', x: innerWidth / 2, y: innerHeight / 2 }); } }
function oculta() { if (document.hidden) { suelta(); if (mus) mus.pause(); } else if (mus && modo) mus.play().catch(() => {}); }

/* ---------- sonido: notas hechas en el momento y la música de cada juego ---------- */
const NOT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
function audio() { if (modo === 'fin') return; /* ya viene el corto */ if (mus && mus.paused && !document.hidden) mus.play().catch(() => {}); if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return; } try { AC = new (window.AudioContext || window.webkitAudioContext)(); sal = AC.createGain(); sal.gain.value = .5; sal.connect(AC.destination); } catch (e) {} if (!mus) musica(modo === 'carga' ? rama : 'kids'); }
/* la música se baja antes y se guarda entera: el iPhone no toca un audio que el servidor no le da por partes, y así suena en el mismo toque */
const MP3 = {}; const bajaMusica = () => ['kids', 'hero'].forEach(r => { if (!MP3[r]) { MP3[r] = ' '; fetch(base + r + '.mp3').then(q => q.ok ? q.blob() : Promise.reject()).then(b => { MP3[r] = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); if (AC && !mus && modo && modo !== 'fin' && (modo === 'carga' ? rama : 'kids') === r) musica(r); }).catch(() => { MP3[r] = ''; }); } });
function musica(r) { try { const u = MP3[r]; if (!u || u === ' ') return; if (!mus) { mus = new Audio(); mus.loop = true; } if (mus.src !== u) mus.src = u; mus.volume = .35; mus.play().catch(() => {}); } catch (e) {} }
function nota([k, v = .14, d = .3, tipo = 'triangle', dt = 0]) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + dt, f = (modo === 'carga' && rama === 'hero' ? 196 : 392) * 2 ** (NOT[Math.max(0, Math.min(12, k))] / 12); o.type = tipo; o.frequency.setValueAtTime(f * .7, t); o.frequency.exponentialRampToValueAtTime(f, t + .04); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(sal); o.start(t); o.stop(t + d + .02); }
function agu([d, f0, f1, v]) { if (!AC) return; const n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), q = b.getChannelData(0); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.6); const s = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime; s.buffer = b; l.type = 'lowpass'; l.frequency.setValueAtTime(f0, t); l.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.value = v; s.connect(l).connect(g).connect(sal); s.start(); }

/* ---------- avisos del dibujo ---------- */
const otra = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
/* un solo cartel a la vez: mientras se lee el festejo, la ayuda espera */
function cartel(t) { clearTimeout(K.gt); K.gr.textContent = t; K.gr.hidden = false; K.ay.hidden = true; otra(K.gr, 'va'); const k = K; K.gt = setTimeout(() => { k.gr.hidden = true; k.ay.hidden = false; }, 1500); }
function llega(m) {
  if (!K) return;
  /* si la página estuvo ocupada, los sonidos y carteles que quedaron en la fila ya no van: sonarían todos juntos */
  if (m.cu && Date.now() - m.cu > (m.q === 'grito' ? 5000 : 700) && /^(nota|agu|vib|num|grito)$/.test(m.q)) return;
  switch (m.q) {
    case 'nota': nota(m.a); break; case 'agu': agu(m.a); break; case 'vib': try { navigator.vibrate && navigator.vibrate(m.p); } catch (e) {} break;
    case 'pts': K.pn.textContent = m.n; otra(K.p, 'pum'); if (modo === 'portada' && K.pill) { K.pill.lastChild.textContent = m.n; K.pill.classList.add('n'); otra(K.pill, 'pum'); } break;
    case 'num': { const e = $c('div', 'kp-num' + (m.oro ? ' oro' : '')); e.textContent = m.t; e.dataset.notr = '1'; e.style.left = m.x + 'px'; e.style.top = m.y + 'px'; (modo === 'portada' ? document.body : K.el).appendChild(e); setTimeout(() => e.remove(), 800); break; }
    case 'grito': if (modo === 'carga') cartel(rama === 'hero' ? HERO[m.t] || m.t : m.t); break;
    case 'ayuda': K.ay.textContent = m.t; K.ay.classList.toggle('late', !!m.late); break;
    case 'carga': barra(m.f); break;
    case 'llena': marca('pesca-llena'); break; case 'fin': if (K.fin) K.fin(); break; case 'peor': window.__pausas = [Math.round(m.v), Math.round(K.peor || 0)]; marca('red-' + letra(m.v)); marca('hoja-' + letra(K.peor || 0)); break; case 'estado': if (K.est) K.est(m); break;
  }
}
/* para saber si se tildó (queda en el contador anónimo de pasos): la pausa más larga de la red y la de la página, de la a (nada) a la g (más de 5 s) */
const letra = ms => 'abcdefg'[[120, 250, 500, 1000, 2500, 5000].filter(x => ms > x).length];
function pulso(yo) { let u = 0; const f = n => { if (K !== yo || modo !== 'carga') return; if (u && !document.hidden) yo.peor = Math.max(yo.peor || 0, n - u); u = document.hidden ? 0 : n; requestAnimationFrame(f); }; requestAnimationFrame(f); }
const barra = f => { if (!K) return; K.f = f; K.bar.style.width = f * 100 + '%'; K.n.textContent = Math.floor(f * 100) + ' %'; };

/* ---------- el lago de fondo, en la portada y en «¿Cómo querés jugar?» ---------- */
export function portada() {
  if (!document.body.classList.contains('lago') || modo === 'carga') return;
  if (!monta()) return; const v = document.getElementById('profilesView'); if (!v || v.hidden) { quita(); return; }
  sube(parseFloat(document.documentElement.style.getPropertyValue('--sube')) || 0); modo = 'portada'; if (!K.pill) { K.pill = $c('div', 'kp-pill', PEZ + '<span>Tocá los peces</span>'); K.pill.hidden = !K.habla; } const l = document.getElementById('profLogo'); if (l) l.after(K.pill); else v.prepend(K.pill);
  K.el.className = 'abajo' + (K.habla ? ' vivo' : '') + (K.quieto ? ' quieto' : ''); K.el.hidden = false;
  /* si se va a otra pantalla (Ya tengo cuenta), se apaga; al entrar a jugar sigue como carga */
  if (K.ob) K.ob.disconnect(); K.ob = new MutationObserver(() => { if (v.hidden && modo === 'portada') setTimeout(() => { if (v.hidden && modo === 'portada') quita(); }, 0); }); K.ob.observe(v, { attributes: true, attributeFilter: ['hidden'] });
}
/* cuánto sube el lago para dejarle lugar a las opciones (game.js, lagoAlto) */
let alto = 0; /* si la barca sube hasta el cartelito de arriba, el cartelito se guarda */ export const sube = v => { alto = v; document.body.classList.toggle('kpalto', v > innerHeight * .13); manda({ q: 'sube', v }); };
/* el primer toque deja sonar la música */
export const suena = () => { if (K) audio(); };

/* ---------- carga ---------- */
/* al elegir cómo jugar, dentro del mismo toque (así el celular deja sonar la música). Tapa todo desde ese instante: no se ve ninguna otra pantalla hasta entrar al mundo */
export function elige(r, primera) { if (modo === 'carga') return true; if (!monta()) return false; audio(); empieza(r, primera); return true; }
function empieza(r, primera) {
  rama = r; modo = 'carga'; document.body.classList.add('khpesca'); if (K.pill) { K.pill.remove(); K.pill = null; } if (K.ob) K.ob.disconnect();
  K.fin = null; K.nuevo = primera; K.el.className = r + (K.habla ? ' vivo' : '') + (K.quieto ? ' quieto' : ''); K.el.hidden = false; K.car.classList.remove('ya'); K.t.textContent = 'Cargando el mundo'; K.s.textContent = ''; K.pn.textContent = '0'; K.pie.innerHTML = ''; barra(0); if (AC) musica(r); manda({ q: 'empieza', rama: r, primera }); marca('pesca'); pulso(K);
  clearTimeout(K.red); const k = K; K.red = setTimeout(() => { if (K === k && modo === 'carga' && !K.une) quita(); }, 75000); /* nadie tomó la carga: no se queda tapando */
}
const boton = (t, f, c) => { const b = $c('button', 'kp-b' + (c ? ' ' + c : '')); b.type = 'button'; b.textContent = t; b.onclick = f; return b; };
/* la sala de espera (walk3d.js) avisa por acá cómo viene la carga. U es la sala: prog, arm y close. Su pantalla queda escondida: lo que necesite decir o preguntar sale acá */
export function une(U, r, primera) {
  if (modo !== 'carga' && !elige(r, primera)) return;
  const prog = U.prog, arm = U.arm, close = U.close, k = K; let conBajada = false, et = 0, fuera = false; k.une = true;
  const pon = (f, ms, t) => { if (K !== k) return; manda({ q: 'avance', f, ms }); if (!k.habla || k.quieto) { k.bar.style.transitionDuration = ms + 'ms'; barra(Math.max(k.f, f)); } if (t) k.s.textContent = t; };
  /* los avisos y botones de la sala (se cortó la conexión, entrar igual) */
  let pie = ''; const espejo = () => { if (K !== k || fuera) return; const q = ['.lb-go', '.lb-alt'].flatMap(c => [...U.ov.querySelectorAll(c)]).filter((b, i, a) => !b.hidden && a.indexOf(b) === i), n = q.map(b => b.textContent).join('|'); if (n === pie) return; pie = n; k.pie.innerHTML = ''; if (!n) return; const t = U.note.textContent; if (t) k.pie.appendChild($c('p')).textContent = t; q.forEach((b, i) => k.pie.appendChild(boton(b.textContent, () => b.click(), i ? 'dos' : ''))); };
  const ob = new MutationObserver(espejo); ob.observe(U.ov, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'], characterData: true });
  U.prog = function (f, t) { prog.call(U, f, t); if (f != null) { conBajada = true; pon(f * .6, 400, 'Bajando el mundo: es una sola vez'); } };
  U.arm = function (n) { arm.call(U, n); const a = U.etapa; if (a && a[0] > et) { et = a[0]; pon(conBajada ? .6 + .4 * a[2] / 100 : a[2] / 100, a[3], a[1]); } };
  U.close = function () { if (fuera) return; fuera = true; ob.disconnect(); if (K !== k || modo !== 'carga') { close.call(U); return; }
    barra(1); manda({ q: 'listo' }); const nuevo = k.nuevo || (r === 'hero' && verCorto); if (nuevo && r === 'hero') k.corto = corto();
    const entra = () => { close.call(U); if (K === k) { k.el.classList.add('chau'); setTimeout(() => { if (K === k) quita(); }, 700); } else quita(); };
    const callaMusica = () => { if (!mus) return; const m = mus, t = setInterval(() => { m.volume = Math.max(0, m.volume - .04); if (m.volume <= 0 || IOS) { clearInterval(t); m.pause(); } }, 60); mus = null; modo = 'fin'; };
    /* un solo toque. La primera vez: última red llena, en Hero el corto si bajó, y el mundo. Quien ya jugó entra directo. Si el dibujo no contesta, entra igual */
    let ya = false, paso = false; const sigue = () => { if (paso) return; paso = true; clearTimeout(tope); callaMusica(); if (K === k && k.corto) k.corto.pasa(() => { if (k.habla) k.habla({ q: 'chau' }); k.habla = null; }).then(entra, entra); else entra(); }; let tope = 0;
    const va = () => { if (ya) return; ya = true; marca('entra'); try { window.khEntro && window.khEntro(); } catch (e) {} if (k.corto) k.corto.permiso(k.el); if (!nuevo || K !== k || !k.habla || k.quieto) { sigue(); return; } k.el.classList.add('fin'); k.fin = sigue; manda({ q: 'final' }); tope = setTimeout(sigue, 30000); /* la última red se sube tocando; si no, sube sola (escena.js) */ };
    k.pie.innerHTML = ''; /* no entra solo (pedido de Gui, 2/1/2027: «no te da tiempo para pescar»): el botón va arriba, donde estaba la barra, y se pesca hasta que lo toque */ const b = boton('Entrar al mundo', va, 'va'); b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M3 2.5v19L18 12z"/></svg>'); k.car.replaceChildren(b); if (!k.quieto) cartel('¡El mundo está listo!'); };
}
export function quita() {
  modo = ''; document.body.classList.remove('khpesca'); clearInterval(latT); removeEventListener('resize', tam); removeEventListener('pointerdown', toca, true); removeEventListener('pointermove', mueve, true); ['pointerup', 'pointercancel'].forEach(k => removeEventListener(k, suelta, true)); removeEventListener('blur', suelta); removeEventListener('keydown', tecla); removeEventListener('keyup', tecla); document.removeEventListener('visibilitychange', oculta);
  if (mus) { mus.pause(); mus = null; } if (AC) { const a = AC; AC = null; setTimeout(() => a.close().catch(() => {}), 1500); }
  if (!K) return; const k = K; K = null; clearTimeout(k.red); clearTimeout(k.gt); if (k.ob) k.ob.disconnect(); if (k.pill) k.pill.remove(); if (k.habla) k.habla({ q: 'chau' }); if (k.w) setTimeout(() => k.w.terminate(), 400); k.el.remove();
}
/* para las pruebas */ export const aparte = () => !!(K && K.w); export const estado = () => new Promise(r => { if (!K || !K.habla) { r(null); return; } K.est = r; manda({ q: 'estado' }); setTimeout(() => r(null), 3000); });
window.KP = { portada, sube, suena, elige, une, quita, estado, apta, aparte };
