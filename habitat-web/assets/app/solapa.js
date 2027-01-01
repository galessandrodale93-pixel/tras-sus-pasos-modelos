/* Solapa del costado: de «Tiempo con Dios» a la biblioteca. Se toca o se arrastra, y la biblioteca entra como un libro.
   La biblioteca tiene la suya, del otro lado, que vuelve acá. */
(function () {
  if (document.getElementById('hbSol')) return;
  var LOMO = 'linear-gradient(90deg,rgba(0,0,0,.38),transparent 16%,rgba(255,255,255,.14) 34%,transparent 62%),linear-gradient(165deg,#245349,#14302a)';
  var st = document.createElement('style');
  st.textContent = '#hbSol{position:fixed;z-index:27;right:0;top:62%;height:250px;margin-top:-110px;width:48px;padding:0;border:0;display:grid;place-items:center;touch-action:pan-y;cursor:grab;-webkit-user-select:none;user-select:none;border-radius:12px 0 0 12px;background:' + LOMO + ';color:#f3e4bd;box-shadow:-10px 14px 30px rgba(16,37,29,.32);transition:transform .45s cubic-bezier(.2,.8,.2,1),box-shadow .3s}' +
    '#hbSol::before,#hbSol::after{content:"";position:absolute;left:0;right:0;height:5px;border-block:1.5px solid var(--gold-2)}#hbSol::before{top:16px}#hbSol::after{bottom:16px}' +
    '#hbSol span{writing-mode:vertical-rl;transform:rotate(180deg);font:500 20px/1 var(--serif);white-space:nowrap;transition:opacity .25s}#hbSol:focus-visible{outline:2px solid var(--gold);outline-offset:2px}' +
    '#hbSol svg{position:absolute;left:5px;top:50%;width:18px;height:18px;margin-top:-9px;opacity:0;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;transition:opacity .25s}' +
    '@media(max-width:699px){#hbSol{top:50%}}' +
    '@media(max-width:999px){#hbSol.cj{transform:translateX(16px);box-shadow:none;clip-path:inset(calc(50% - 38px) 0 calc(50% - 38px) 0 round 12px 0 0 12px)}#hbSol.cj span{opacity:0}#hbSol.cj svg{opacity:1}}' +
    '@media(min-width:1000px){#hbSol{top:50%;height:290px;width:58px}#hbSol span{font-size:23px}#hbSol:hover{transform:translateX(-8px)}}' +
    '#hbLib{position:fixed;inset:0;z-index:98;visibility:hidden;pointer-events:none;overflow:hidden}#hbLib.on{visibility:visible;pointer-events:auto}#hbLib>div{position:absolute;inset:0;transform:translateX(calc(100% + 64px));will-change:transform}' +
    '#hbLib .lm{position:absolute;top:0;bottom:0;left:-58px;width:58px;background:' + LOMO + ';border-right:2px solid var(--gold-2);display:grid;place-items:center}#hbLib .lm span{writing-mode:vertical-rl;transform:rotate(180deg);font:500 24px var(--serif);color:#f3e4bd}' +
    '#hbLib .hj{position:absolute;inset:0;background:#0f211b url(/biblioteca/img6/biblioteca.webp) 50% 100%/cover;box-shadow:-40px 0 80px rgba(0,0,0,.5)}@media(max-width:699px){#hbLib .hj{background-image:url(/biblioteca/img6/biblioteca-m.webp)}}' +
    'body:has(.rc-l) #hbSol{display:none}@media print{#hbSol,#hbLib{display:none}}';
  document.head.appendChild(st);
  var B = document.createElement('button'), A = document.createElement('div');
  B.id = 'hbSol'; B.type = 'button'; B.setAttribute('aria-label', 'Everoom, la biblioteca');
  B.innerHTML = '<span>Everoom</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/></svg>';
  A.id = 'hbLib'; A.setAttribute('aria-hidden', 'true'); A.innerHTML = '<div><div class="hj"></div><div class="lm"><span>Everoom</span></div></div>';
  document.body.appendChild(B); document.body.appendChild(A);
  var D = A.firstChild, quieto = matchMedia('(prefers-reduced-motion:reduce)'), x = null, m = 0, yendo = 0;
  function ir(x0) {
    if (yendo) return; yendo = 1;
    if (quieto.matches || !D.animate) { location.href = '/biblioteca.html'; return; }
    var W = innerWidth, i = x0 == null ? W : x0; A.className = 'on';
    D.animate([{ transform: 'translateX(' + i + 'px)' }, { transform: 'translateX(0)' }], { duration: 300 + 460 * i / W, easing: 'cubic-bezier(.35,.75,.2,1)', fill: 'forwards' }).onfinish = function () { location.href = '/biblioteca.html'; };
  }
  function limpia() { yendo = 0; x = null; A.className = ''; D.style.transform = ''; if (D.getAnimations) D.getAnimations().forEach(function (a) { a.cancel(); }); }
  B.addEventListener('pointerdown', function (e) { x = e.clientX; m = 0; try { B.setPointerCapture(e.pointerId); } catch (_) {} });
  B.addEventListener('pointermove', function (e) { if (x == null) return; m = x - e.clientX; if (m > 6 && !quieto.matches) { A.className = 'on'; D.style.transform = 'translateX(' + Math.max(0, innerWidth - m) + 'px)'; } });
  function suelta(e) { if (x == null) return; x = null; D.style.transform = ''; if (m > innerWidth * .18) ir(innerWidth - m); else A.className = ''; }
  B.addEventListener('pointerup', suelta); B.addEventListener('pointercancel', suelta);
  B.addEventListener('click', function () { if (Math.abs(m) <= 6) ir(); m = 0; });
  // si se vuelve con «atrás», la página aparece como estaba
  window.addEventListener('pageshow', function (e) { if (e.persisted) limpia(); });
  // en el celular se lee unos segundos y después queda chiquita, con el librito
  // (el recorrido inicial la tapa: espera a que termine)
  // (se abre una sola vez, a quien recién llega: después arranca chiquita, para no tapar la pantalla)
  var KS = 'habitat:solapa', vista = false; try { vista = localStorage.getItem(KS) === '1' || localStorage.getItem('habitat:recorrido3') != null; } catch (e) {}
  if (vista) { B.classList.add('cj'); return; }
  var t = 0, z = setInterval(function () { if (document.querySelector('.rc-l') || document.hidden) { t = 0; return; } if (++t > 14) { B.classList.add('cj'); clearInterval(z); try { localStorage.setItem(KS, '1'); } catch (e) {} } }, 500);
})();
