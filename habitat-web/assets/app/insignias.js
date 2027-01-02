/* Insignias de Heaven Rooms: 18 sellos, 6 por espacio. Salen del registro del año (assets/anio.js) y de los tiempos de Deeperoom; cada una se gana 1 vez y queda en la cuenta, con su fecha.
   Se muestran con <hr-insignias de="dee|eve|pre|todas|fila"></hr-insignias>, en cualquier página que tenga anio.js. Guarda «in.<id>» = { f: fecha, v: 1 si ya se festejó }.
   El festejo espera a que la persona termine lo que está haciendo: nunca tapa una hoja abierta, un audio, el reloj ni lo que está escribiendo. */
(function () {
  if (window.HabitatInsignias) return;
  const yo = document.currentScript, css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/assets/app/insignias.css' + ((yo && yo.src.match(/\?.*$/)) || ''); document.head.append(css);
  const H = () => window.HabitatAnio, ls = k => { try { return localStorage.getItem(k) } catch { return null } }, lista = k => { try { const L = JSON.parse(ls(k)); return Array.isArray(L) ? L.filter(Boolean) : [] } catch { return [] } };
  const dentro = () => { try { return !!JSON.parse(ls('habitat:mtok')).r } catch { return false } }, num = n => n.toLocaleString({ en: 'en-US', pt: 'pt-BR' }[window.HAB_LANG] || 'es-AR'), iso = d => d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], dicho = (f, a) => +f.slice(8) + ' de ' + MES[+f.slice(5, 7) - 1] + (a || +f.slice(0, 4) !== new Date().getFullYear() ? ' de ' + f.slice(0, 4) : '');
  const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---------- las 18: id, espacio, nombre, qué se hizo, dato, cuánto, dibujo ---------- */
  const ESP = { dee: ['Deeperoom', '/intimidad.html'], eve: ['Everoom', '/biblioteca.html'], pre: ['Preacheroom', '/preacheroom.html'] };
  const INS = [
    ['luz', 'dee', 'Primera luz', 'Tu primer tiempo con Dios', 't', 1, 'llama'],
    ['pan', 'dee', 'Pan de cada día', '30 devocionales leídos', 'dv', 30, 'pan'],
    ['arroyo', 'dee', 'Junto al arroyo', '20 horas con Él', 'hs', 20, 'olas'],
    ['brecha', 'dee', 'En la brecha', 'Oraste 50 veces por otros', 'or', 50, 'brecha'],
    ['piedra', 'dee', 'Piedra de ayuda', 'Marcaste una oración que Dios respondió', 'resp', 1, 'piedras'],
    ['diario', 'dee', 'De día y de noche', '40 días de tu diario', 'di', 40, 'pluma'],
    ['puerta', 'eve', 'Puerta abierta', 'Abriste tu primer capítulo', 'cl', 1, 'puerta'],
    ['espiga', 'eve', 'Espigas', 'Terminaste un estudio guiado', 'est', 1, 'espiga'],
    ['aceite', 'eve', 'Lámpara con aceite', 'Aprendiste en 30 días distintos', 'diasLe', 30, 'lampara'],
    ['escriba', 'eve', 'Escriba', '40 lecciones terminadas', 'le', 40, 'rollo'],
    ['cuatro', 'eve', 'Los 4 Evangelios', 'Abriste sus 89 capítulos', 'ev', 89, 'cuatro'],
    ['estante', 'eve', 'El estante entero', 'Un capítulo de cada uno de los 66 libros', 'libros', 66, 'estante'],
    ['vela', 'pre', 'Primera llama', 'Tu primera lección', 'lp', 1, 'vela'],
    ['oido', 'pre', 'Oído atento', 'Recorriste Exégesis', 'lp0', 16, 'oido'],
    ['puente', 'pre', 'Puente', 'Recorriste Hermenéutica', 'lp1', 16, 'puente'],
    ['voz', 'pre', 'Voz clara', 'Recorriste Homilética', 'lp2', 21, 'voz'],
    ['mensaje', 'pre', 'Primer mensaje', 'Terminaste tu primera prédica', 'pf', 1, 'atril'],
    ['doce', 'pre', 'Doce mensajes', 'Anotaste 12 prédicas dadas', 'pd', 12, 'doce']
  ];
  // las lecciones de cada eje de Preacheroom (EJE, en predicar/aprende.js) con sus 4 o 5 repasos
  const EJES = [[0, 22, 1, 2, 10, 23, 24, 25, 26, 27, 28, 29], [3, 30, 31, 4, 32, 33, 34, 11, 35, 12, 36, 37], [5, 6, 38, 7, 9, 39, 13, 14, 15, 8, 16, 17, 18, 19, 20, 21]].map((L, a) => new Set(L.map(String).concat(Array.from({ length: a === 2 ? 5 : 4 }, (_, q) => 'r' + a + q))));
  // todo lo que hace falta se lee 1 vez, y de nuevo solo si algo cambió: con años de historia, leerlo cada vez trababa los teléfonos lentos
  let MEMO = null, GA = null, FI = null;
  const DE = ['habitat:mtok', 'habitat:tiempos', 'habitat:pororar', 'taller-recorrido-1', 'habitat:sinc', 'habitat:sinc-pr'];
  function cambio() { const F = DE.map(ls).concat(H().marca(), I.rec, new Date().getFullYear()); if (FI && F.every((x, i) => x === FI[i])) return false; FI = F; MEMO = GA = null; return true }
  // por cada dato, los días en que se sumó 1, en orden: el día 30 de la lista es el día en que llegó a 30
  function dias() {
    if (MEMO) return MEMO; const U = {}, N = [], M = {};
    H().anios().sort().forEach(a => {
      const Y = H().de(a), f = x => a + '-' + x.slice(0, 2) + '-' + x.slice(2);
      Object.keys(Y.c).forEach(k => Object.keys(Y.c[k]).forEach(i => { const d = f(Y.c[k][i]), o = U[k] ??= {}, j = k === 'dv' || k === 'di' ? a + i : i; if (!o[j] || d < o[j]) o[j] = d }));
      Object.keys(Y.d || {}).forEach(x => { for (let n = Y.d[x].or || 0; n-- > 0 && N.length < 2000;) N.push(f(x)) });
    });
    const S = (k, q) => Object.keys(U[k] || {}).filter(q || (() => 1)).map(i => U[k][i]).sort(), mio = H().suyo(), T = (mio ? lista('habitat:tiempos') : []).filter(x => isFinite(x.i) && x.s > 0).sort((a, b) => a.i - b.i), dia = x => iso(new Date(x.i)), hs = []; let s = 0;
    T.forEach(x => { s += x.s; while (hs.length < Math.floor(s / 3600) && hs.length < 2000) hs.push(dia(x)) });
    const li = {}; Object.keys(U.cl || {}).forEach(i => { const b = i.split('.')[0]; if (!li[b] || U.cl[i] < li[b]) li[b] = U.cl[i] });
    const pd = {}; (H().suyo('sinc-pr') ? lista('taller-recorrido-1') : []).concat(I.rec || []).forEach(x => { if (x.id && /^\d{4}-\d\d-\d\d/.test(x.f)) pd[x.id] = x.f.slice(0, 10) });
    Object.assign(M, { t: T.map(dia), hs, dv: S('dv'), or: N.sort(), di: S('di'), resp: (mio ? lista('habitat:pororar') : []).filter(x => x.r > 1).map(x => iso(new Date(x.r))).sort(), cl: S('cl'), est: S('est'), le: S('le'), diasLe: [...new Set(S('le'))], ev: S('cl', i => +i.split('.')[0] >= 39 && +i.split('.')[0] <= 42), libros: Object.values(li).sort(), lp: S('lp'), lp0: S('lp', i => EJES[0].has(i)), lp1: S('lp', i => EJES[1].has(i)), lp2: S('lp', i => EJES[2].has(i)), pf: S('pf'), pd: Object.values(pd).sort() });
    return MEMO = M;
  }
  const cuanto = i => Math.min((dias()[i[4]] || []).length, i[5]), guardada = i => (GA ??= H().datos(/^in\./))['in.' + i[0]], fecha = i => guardada(i)?.f || (cuanto(i) >= i[5] ? dias()[i[4]][i[5] - 1] : '');
  const listo = () => dentro() && !!H() && H().listo();

  /* ---------- dibujos ---------- */
  const DIB = {
    llama:'M24 6c2 10 12 13 12 24a12 12 0 0 1-24 0c0-5 3-7 5-11 2 3 4 4 5 4 3-5 0-11 2-17z',
    pan:'M8 27c0-8 7-12 16-12s16 4 16 12c0 5-3 8-6 8H14c-3 0-6-3-6-8zM17 19l-3 8M26 18l-3 9M34 20l-3 7',
    olas:'M6 18c4-4 8-4 12 0s8 4 12 0 8-4 12 0M6 26c4-4 8-4 12 0s8 4 12 0 8-4 12 0M6 34c4-4 8-4 12 0s8 4 12 0 8-4 12 0',
    brecha:'M5 39V19h11v20M32 39V19h11v20M5 26h11M5 33h11M32 26h11M32 33h11M10 19v7M38 19v7M24 14a3 3 0 1 0 0-.1M24 19v11M20 39l4-9 4 9M19 20l5 3 5-3',
    piedras:'M12 40h24c4 0 4-9-2-9H14c-6 0-6 9-2 9zM16 31h16c4 0 4-8 0-8H16c-4 0-4 8 0 8zM20 23h8c4 0 4-9-1-9h-6c-5 0-5 9-1 9z',
    pluma:'M39 7C25 7 14 17 13 32l-4 9M13 32c12 1 22-7 26-25M19 27l9-10',
    puerta:'M12 41V19a12 12 0 0 1 24 0v22M8 41h32M24 41V7M28 27v3',
    espiga:'M24 43V15M24 15c-4-3-4-7 0-10 4 3 4 7 0 10zM24 24c-6 0-9-3-9-8 6 0 9 3 9 8zM24 24c6 0 9-3 9-8-6 0-9 3-9 8zM24 34c-6 0-9-3-9-8 6 0 9 3 9 8zM24 34c6 0 9-3 9-8-6 0-9 3-9 8z',
    lampara:'M6 27c7 0 9-5 17-5 7 0 11 3 18 1-2 11-9 15-18 15S9 35 6 27zM14 24c-4-4-9-2-8 3M19 38l-3 4h14l-3-4M39 17c-3-3-1-7 1-9 2 3 3 6-1 9z',
    rollo:'M14 9h20v28H14zM14 9c-7 0-7 7 0 7M34 37c7 0 7-7 0-7M19 18h10M19 24h10M19 30h6',
    cuatro:'M7 11h8v28H7zM16 11h8v28h-8zM25 11h8v28h-8zM34 11h8v28h-8zM7 17h8M16 17h8M25 17h8M34 17h8M7 34h8M16 34h8M25 34h8M34 34h8',
    estante:'M6 7h36v34H6zM6 18h36M6 30h36M11 7v11M16 7v11M21 7v11M32 7v11M37 7v11M12 18v12M22 18v12M27 18v12M33 18v12M11 30v11M17 30v11M26 30v11M31 30v11M37 30v11',
    vela:'M19 24h10v16H19zM24 24v-4M24 20c-5-4-2-9 0-13 2 4 5 9 0 13zM12 41h24',
    oido:'M17 37c4 5 11 2 11-4s8-7 8-15a12 12 0 0 0-24 0M18 19a6 6 0 0 1 12 0c0 5-6 5-6 10',
    puente:'M4 33h40M10 33V13M38 33V13M4 24c4 0 6-11 6-11 4 10 24 10 28 0 0 0 2 11 6 11M17 33V21M24 33V21M31 33V21M4 39c4-3 8-3 12 0s8 3 12 0 8-3 12 0',
    voz:'M8 19v10h7l10 8V11l-10 8zM31 18c3 3 3 9 0 12M36 12c7 7 7 17 0 24',
    atril:'M9 12c6-3 11-2 15 1 4-3 9-4 15-1v14c-6-3-11-2-15 1-4-3-9-4-15-1zM24 13v14M24 27v13M15 41h18',
    doce:Array.from({length:12},(_,i)=>{const a=i*Math.PI/6,x=24+16*Math.cos(a),y=24+16*Math.sin(a);return `M${(x-2.4).toFixed(1)} ${y.toFixed(1)}a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0`}).join('')+'M24 17c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 4-5 5-10z'
  };
  const ORLA=(()=>{const n=22,P=[];for(let i=0;i<n;i++){const a=i/n*2*Math.PI,b=(i+1)/n*2*Math.PI,r=54;P.push((i?'':`M${(60+r*Math.cos(a)).toFixed(1)} ${(60+r*Math.sin(a)).toFixed(1)}`)+`A8.200 8.200 0 0 1 ${(60+r*Math.cos(b)).toFixed(1)} ${(60+r*Math.sin(b)).toFixed(1)}`)}return P.join('')+'Z'})();
  const TONO = { dee: ['#2f6f6a', '#12302d'], eve: ['#2c5a45', '#10251d'], pre: ['#7c2f38', '#35101a'] }; let nS = 0;
  // falta: de 0 a 1, cuánto lleva de una que todavía no tiene
  function sello(i, tiene, falta) {
    const c = TONO[i[1]], g = 'ia' + (++nS), d = DIB[i[6]], C = 2 * Math.PI * 43;
    return tiene ? `<svg class="ia-se" viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="${g}" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></radialGradient></defs><path d="${ORLA}" fill="url(#${g})" stroke="#d9b878" stroke-width="1.5"/><circle cx="60" cy="60" r="43" fill="none" stroke="#d9b878" stroke-width="1.5"/><circle cx="60" cy="60" r="39" fill="none" stroke="#d9b878" stroke-opacity=".4"/><path class="ia-tr" pathLength="1" transform="translate(31 31) scale(1.208)" d="${d}" fill="none" stroke="#f0d9a4" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`
      : `<svg class="ia-se no" viewBox="0 0 120 120" aria-hidden="true"><path d="${ORLA}" fill="#f6f0e4" stroke="rgba(16,37,29,.16)"/><circle cx="60" cy="60" r="43" fill="none" stroke="rgba(16,37,29,.12)" stroke-width="3"/>${falta ? `<circle cx="60" cy="60" r="43" fill="none" stroke="#b8904f" stroke-width="3" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - Math.min(1, falta))}" transform="rotate(-90 60 60)"/>` : ''}<path transform="translate(31 31) scale(1.208)" d="${d}" fill="none" stroke="rgba(16,37,29,.4)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  /* ---------- en la página ---------- */
  const boton = i => { const f = fecha(i), v = cuanto(i); return `<li><button type="button" data-ia="${i[0]}">${sello(i, f, v / i[5])}<b>${i[2]}</b><small>${f ? dicho(f) : i[5] > 1 ? `${num(v)} de ${num(i[5])}` : 'Te espera'}</small></button></li>` };
  const grupo = e => `<ul class="ia-in">${INS.filter(i => i[1] === e).map(boton).join('')}</ul>`, tiene = e => INS.filter(i => (!e || i[1] === e) && fecha(i)).length;
  function dibuja(e, ya) {
    if (!ya) return ''; const q = e.getAttribute('de');
    if (q === 'todas') return Object.keys(ESP).map(x => `<div class="ia-gr"><h3>${ESP[x][0]}<span>${tiene(x)} de 6</span></h3>${grupo(x)}</div>`).join('');
    if (q === 'fila') { const L = INS.filter(fecha).sort((a, b) => fecha(a) < fecha(b) ? 1 : -1); return L.length ? `<a class="ia-fi" href="/mi-anio.html#maIns"><span>${L.slice(0, 5).map(i => sello(i, 1)).join('')}</span><b>${L.length === 1 ? '1 insignia' : L.length + ' insignias'} de ${INS.length}</b></a>` : '' }
    return ESP[q] ? `<div class="ia-gr"><h3>Mis insignias<span>${tiene(q)} de 6</span></h3>${grupo(q)}</div>` : '';
  }
  function pinta() { if (!H()) return; cambio(); const ya = listo(); document.querySelectorAll('hr-insignias').forEach(e => e.pinta(ya)) }

  /* ---------- hoja y festejo ---------- */
  let D = null, vuelve = null, antes = null;
  function cierra() { if (!D) return; D.remove(); D = null; document.documentElement.classList.remove('ia-q'); const a = vuelve ? document.querySelector(`[data-ia="${vuelve}"]`) : antes; if (a?.isConnected) a.focus({ preventScroll: true }); vuelve = antes = null }
  function capa(c, n, h) {
    cierra(); antes = document.activeElement; D = document.createElement('div'); D.className = c; D.setAttribute('role', 'dialog'); D.setAttribute('aria-modal', 'true'); D.setAttribute('aria-label', n); D.innerHTML = h; document.body.append(D); document.documentElement.classList.add('ia-q'); (D.querySelector('[data-ix]')).focus({ preventScroll: true });
    D.addEventListener('click', e => { if (e.target === D && c === 'ia-ho' || e.target.closest('[data-ix]')) cierra() });
  }
  document.addEventListener('keydown', e => {
    if (!D) return; if (e.key === 'Escape') { e.stopPropagation(); return cierra() }
    if (e.key === 'Tab') { const L = [...D.querySelectorAll('a[href],button')], i = L.indexOf(document.activeElement); if (i < 0 || e.shiftKey && !i || !e.shiftKey && i === L.length - 1) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus() } }
  }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest?.('button[data-ia]'); if (!b || !b.closest('hr-insignias')) return; const i = INS.find(x => x[0] === b.dataset.ia), f = fecha(i), v = cuanto(i), aca = new RegExp(ESP[i[1]][1].slice(1, -5)).test(window.HABITAT_RUTA || location.pathname);
    capa('ia-ho', i[2], `<div><button type="button" class="ia-x" data-ix aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>${sello(i, f, v / i[5])}<span class="ia-k">${ESP[i[1]][0]}</span><h3>${i[2]}</h3><p>${i[3]}</p><p class="ia-mu">${f ? 'La ganaste el ' + dicho(f, 1) : i[5] > 1 ? `Vas ${num(v)} de ${num(i[5])}` : 'Todavía te espera'}</p>${!f && !aca ? `<a class="ia-b" href="${ESP[i[1]][1]}">Ir a ${ESP[i[1]][0]}</a>` : ''}</div>`); vuelve = i[0];
  });
  // cada espacio festeja con su color y su palabra
  const FX = { dee: ['#2f6f6a', '#0a1a16', 'Se encendió una luz', 'Tu palabra es una lámpara a mis pies; es una luz en mi camino.', 'Salmos 119:105'], eve: ['#3a5a35', '#0c1a13', 'Una insignia para tu biblioteca', 'La enseñanza de tu palabra da luz.', 'Salmos 119:130'], pre: ['#5d2530', '#140a0c', 'Un paso más en tu camino', 'Me propongo decir la verdad sencilla a gente sencilla.', 'John Wesley, 1703-1791'] };
  function chispas(c) { if (quieto()) return; const g = c.getContext('2d'), W = c.width = innerWidth, A = c.height = innerHeight, L = Array.from({ length: 110 }, (_, i) => { const a = Math.random() * 6.283, v = 2 + Math.random() * 7; return { x: W / 2, y: A * .34, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.5, r: .8 + Math.random() * 2.6, t: i % 3 ? 0 : 20 + Math.random() * 50, l: 80 + Math.random() * 90 } }); let n = 0; const f = () => { if (!c.isConnected) return; g.clearRect(0, 0, W, A); n++; let v = 0; for (const p of L) { if (n < p.t) { v = 1; continue } const e = (n - p.t) / p.l; if (e >= 1) continue; v = 1; p.x += p.vx; p.y += p.vy; p.vx *= .97; p.vy = p.vy * .97 + .07; g.globalAlpha = (1 - e) * (.6 + .4 * Math.sin(n * .3 + p.l)); g.fillStyle = p.r > 2 ? '#fff1cd' : '#e6bd6c'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill() } if (v) requestAnimationFrame(f) }; setTimeout(() => requestAnimationFrame(f), 350) }
  function fiesta(L) {
    const i = L[0], f = FX[i[1]], mas = L.slice(1).map(x => x[2]), ver = !document.querySelector('hr-insignias[de=todas]');
    capa('ia-ff', i[2], `<canvas></canvas><div>${i[1] === 'pre' ? '<img src="/predicar/img/esdras-s.webp" alt="Esdras te felicita">' : ''}${sello(i, 1)}<span class="ia-k" style="--i:0">${f[2]}</span><h2 style="--i:1">${i[2]}</h2><p style="--i:2">${i[3]}</p>${mas.length ? `<p class="ia-mas" style="--i:3">También ganaste: ${mas.map(x => `<span>${x}</span>`).join(', ')}</p>` : ''}<blockquote style="--i:3">${f[3]}<cite>${f[4]}</cite></blockquote><button type="button" class="ia-b" style="--i:4" data-ix>Seguir</button>${ver ? '<a class="ia-b cl" style="--i:5" href="/mi-anio.html#maIns">Ver mis insignias</a>' : ''}</div>`);
    D.style.setProperty('--f1', f[0]); D.style.setProperty('--f2', f[1]); chispas(D.querySelector('canvas')); try { navigator.vibrate?.([30, 60, 30]) } catch { }
  }
  let toque = 0, espera = 0; ['pointerdown', 'keydown', 'hashchange', 'wheel', 'touchmove'].forEach(e => addEventListener(e, () => { toque = Date.now() }, { capture: true, passive: true }));
  addEventListener('popstate', () => cierra());
  // los audios de la web suelen sonar sin estar en la página: se anota cada uno cuando arranca
  const SON = new Set, play0 = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { SON.add(this); return play0.apply(this, arguments) };
  const suena = () => { for (const m of SON) if (m.paused || m.ended) SON.delete(m); return [...SON, ...document.querySelectorAll('audio,video')].some(m => !m.paused && !m.ended && !m.muted) };
  const sevE = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' };
  // ¿está libre? Con algo abierto, sonando, el reloj andando o escribiendo, el festejo espera
  function libre() {
    if (D || document.hidden || Date.now() - toque < 1300) return false; const a = document.activeElement; if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return false;
    try { if (/intimidad/.test(window.HABITAT_RUTA || location.pathname) && JSON.parse(ls('habitat:corre'))) return false } catch { }
    if (document.documentElement.classList.contains('rc-on')) return false; if (window.speechSynthesis?.speaking || suena()) return false;
    return ![...document.querySelectorAll('dialog[open],[role=dialog],[aria-modal=true],.ap-m,.ma-ho,.ma-ff' + (innerWidth < 1000 ? ',#gu' : ''))].some(sevE);
  }
  let QU = '';
  function revisa() {
    if (D && QU && QU !== ls('habitat:ses') + dentro()) cierra();
    if (!listo() || H().estado() !== 'ok' || !H().guardar()) return; cambio(); let n = 0;
    INS.forEach(i => { if (!guardada(i) && cuanto(i) >= i[5] && H().meta('in.' + i[0], { f: dias()[i[4]][i[5] - 1], v: 0 })) n = 1 }); if (n) pinta(); // pinta vuelve a leer
    if (!espera && INS.some(i => guardada(i) && !guardada(i).v)) espera = setInterval(festeja, 700);
  }
  async function festeja() {
    if (!listo()) { clearInterval(espera); espera = 0; return } if (!libre()) return; clearInterval(espera);
    // antes de festejar se mira la cuenta: capaz ya se festejó en otro aparato o en otra pestaña
    const bien = await H().sync(); espera = 0; if (!bien || !listo()) return; cambio(); if (!libre()) return revisa();
    const r = window.HABITAT_RUTA || location.pathname, aca = /intimidad/.test(r) ? 'dee' : /biblioteca/.test(r) ? 'eve' : /preacheroom/.test(r) ? 'pre' : '', L = INS.filter(i => guardada(i) && !guardada(i).v).sort((a, b) => (b[1] === aca) - (a[1] === aca)); if (!L.length) return;
    L.forEach(i => H().meta('in.' + i[0], { f: guardada(i).f, v: 1 })); QU = ls('habitat:ses') + dentro(); cambio(); fiesta(L);
  }
  const I = window.HabitatInsignias = { pinta, revisa, rec: null, todas: () => listo() ? INS.map(i => ({ id: i[0], esp: i[1], n: i[2], p: i[3], f: fecha(i), d: f => sello(i, f) })) : [] };
  customElements.define('hr-insignias', class extends HTMLElement {
    connectedCallback() { if (!H()) return; cambio(); this.pinta(listo()) }
    pinta(ya) { const h = dibuja(this, ya), k = h.replace(/ia\d+/g, ''); if (this.k === k) return; const f = this.contains(document.activeElement) && document.activeElement.dataset.ia; this.k = k; this.innerHTML = h; this.hidden = !h; if (f) this.querySelector(`[data-ia="${f}"]`)?.focus({ preventScroll: true }) }
  });
  const mira = () => { pinta(); revisa() };
  ['habitat:hecho', 'habitat:metas', 'habitat:datos'].forEach(e => document.addEventListener(e, mira)); document.addEventListener('visibilitychange', () => { if (!document.hidden) mira() }); setInterval(() => { if (!document.hidden && dentro() && H() && cambio()) { FI = null; mira() } }, 30000);
  const ini = () => { if (H()) mira(); else addEventListener('load', () => { if (H()) mira() }, { once: true }) }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ini); else ini();
})();
