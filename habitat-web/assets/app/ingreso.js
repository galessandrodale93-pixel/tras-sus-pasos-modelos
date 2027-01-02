/* Deeperoom, Preacheroom y Mi año: a los 2 minutos de uso hay que ingresar con la cuenta de Habitat para seguir (decisión de Gui, 30/12/2026). Everoom hace lo mismo en biblioteca.html.
   La pantalla no se cierra sin ingresar: queda pedido en hb-muro, que comparten los tres. Un tiempo en curso sigue contando y se retoma al volver (habitat:corre). */
(function () {
  var A = window.HabitatAuth; if (!A || A.loggedIn()) return;
  var ru = window.HABITAT_RUTA || location.pathname, pr = /preacheroom/.test(ru), ma = /mi-anio/.test(ru), ar = /armar-devocional/.test(ru), AC = ar ? '/armar-devocional.html' : pr ? '/preacheroom.html' : ma ? '/mi-anio.html' : '/intimidad.html', NO = pr ? 'Preacheroom' : ma ? 'Mi año' : 'Deeperoom', TOPE = 120;
  // el conteo sigue al pasar de un espacio a otro: cada uno está en su dirección y la pestaña lo guarda por separado. Nunca baja
  var otro = function () { var o = (localStorage.getItem('hb-uso') || '').split('|'); return Date.now() - o[1] < 18e5 ? +o[0] || 0 : 0; };
  var hay = function () { try { return localStorage.getItem('hb-muro') === '1'; } catch (e) { return false; } }, D = null, tecla = 0, espera = 0;
  addEventListener('input', function (e) { if (!D || !D.contains(e.target)) tecla = Date.now(); }, true);
  // dentro de Instagram o Facebook, Google no deja ingresar: ahí van Facebook y el mail
  var dentro = /Instagram|FBAN|FBAV|FB_IAB|Line\/|; wv\)/.test(navigator.userAgent);
  var st = document.createElement('style'); st.textContent = '#hbIn{border:0;border-radius:22px;padding:26px 22px 16px;width:min(400px,calc(100vw - 28px));max-height:94dvh;overflow:auto;background:var(--paper);color:var(--ink);text-align:center}#hbIn::backdrop{background:rgba(10,26,22,.86)}#hbIn>div{display:grid;gap:10px}#hbIn img{width:64px;height:64px;border-radius:50%;margin:0 auto}#hbIn h3{font:500 1.9rem/1.1 var(--serif,var(--se,Georgia,serif));margin:4px 0 0}#hbIn p{margin:0 0 8px;color:var(--muted,#5d6b64);font:400 1rem/1.6 var(--sans,var(--sa,Arial,sans-serif))}#hbIn button{cursor:pointer;min-height:50px;border-radius:99px;font:600 .95rem var(--sans,var(--sa,Arial,sans-serif));color:var(--ink);background:none;border:0}#hbIn .g{display:flex;align-items:center;justify-content:center;gap:10px;background:#fff;border:1px solid var(--line,#e2dacb)}#hbIn .g svg{width:20px;height:20px}#hbIn .cm26{background:var(--ink);color:#fff}#hbIn .ya{margin:4px 0 0}#hbIn .ya button{min-height:44px;color:var(--sea,#1c7a72);text-decoration:underline;padding:0 4px}#hbIn .no{min-height:44px;color:var(--muted,#5d6b64)}#hbIn p[role]{margin:0;color:#a3402f}#hbIn p[role]:empty{display:none}#hbIn .nvI{display:flex;gap:12px;align-items:center;text-align:left;cursor:pointer;min-height:48px;margin:0 0 4px;font:400 .95rem/1.4 var(--sans,var(--sa,Arial,sans-serif))}#hbIn .nvI input{width:22px;height:22px;flex:0 0 22px;margin:0;accent-color:#1c7a72}#hbIn h3{outline:0}#hbIn .nvI{background:none;padding:0;color:var(--ink)}#hbIn .cm26{display:block;width:100%;text-align:center}#hbIn button{letter-spacing:0;text-transform:none}'; document.head.appendChild(st);
  function abrir() {
    try { document.querySelectorAll('audio,video').forEach(function (m) { m.pause(); }); if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    try { if (window.antesDeIngresar) window.antesDeIngresar(); } catch (e) {}
    if (A.prepara) A.prepara();
    D = document.createElement('dialog'); D.id = 'hbIn'; D.setAttribute('aria-labelledby', 'hbInT');
    D.innerHTML = '<div><img src="/biblioteca/img6/esdras-d.webp" alt=""><h3 id="hbInT" tabindex="-1" autofocus>Seguí con tu cuenta</h3><p>' + (ar ? 'Para seguir armando tu devocional' : 'Para seguir en ' + NO) + ', ingresá o creá tu cuenta de Habitat. Es gratis, y ' + (ar ? 'tus devocionales quedan guardados' : pr ? 'tus prédicas y tu cuaderno quedan guardados' : ma ? 'tu versículo y tus metas del año quedan guardados' : 'tu diario, tus versículos para orar y tu tiempo con Dios quedan guardados') + ' en cualquier dispositivo.</p><label class="nvI"><input type="checkbox"><span>Quiero recibir novedades de Habitat por mail. Es opcional.</span></label>' +
      (dentro ? '' : '<button type="button" class="g" data-k="google"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.700-5.700C34 6.100 29.300 4 24 4 12.900 4 4 12.900 4 24s8.900 20 20 20 20-8.900 20-20c0-1.300-.1-2.400-.4-3.500z"/><path fill="#FF3D00" d="M6.300 14.700l6.600 4.800C14.700 15.100 19 12 24 12c3.100 0 5.800 1.200 7.900 3l5.700-5.700C34 6.100 29.300 4 24 4 16.300 4 9.700 8.300 6.300 14.700z"/><path fill="#4CAF50" d="M24 44c5.200 0 9.900-2 13.400-5.200l-6.200-5.200C29.200 35.100 26.700 36 24 36c-5.200 0-9.600-3.300-11.300-8l-6.500 5C9.500 39.600 16.200 44 24 44z"/><path fill="#1976D2" d="M43.600 20.500H42V20H24v8h11.300c-.8 2.200-2.200 4.200-4.100 5.600l6.200 5.200C37 39.200 44 34 44 24c0-1.300-.1-2.400-.4-3.500z"/></svg><span>Continuar con Google</span></button>') + '<button type="button" class="g" data-k="facebook"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1877F2" d="M24 12a12 12 0 1 0-13.900 11.900v-8.400H7.100V12h3V9.400c0-3 1.800-4.700 4.500-4.700 1.300 0 2.700.2 2.700.2v3h-1.500c-1.500 0-2 .9-2 1.900V12h3.300l-.5 3.500h-2.800v8.400A12 12 0 0 0 24 12z"/></svg><span>Continuar con Facebook</span></button><button type="button" class="cm26" data-k="crear">Usar mi mail</button><p role="alert"></p><p class="ya">¿Ya tenés cuenta? <button type="button" data-k="in">Ingresar</button></p></div>';
    document.body.appendChild(D);
    D.addEventListener('cancel', function (e) { e.preventDefault(); });
    D.addEventListener('close', function () { D.remove(); D = null; });
    D.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return; var k = b.dataset.k;
      try { sessionStorage.setItem('habitat:ret', AC); } catch (x) {}
      if (k === 'in' || k === 'crear') { location.href = '/ingresar.html?ret=' + encodeURIComponent(AC) + (k === 'crear' ? '&crear=1' : ''); return; }
      var s = b.querySelector('span'), t = s.textContent; b.disabled = true; s.textContent = 'Abriendo…';
      (k === 'google' ? A.loginGoogle() : A.loginFacebook()).catch(function () { b.disabled = false; s.textContent = t; D.querySelector('[role=alert]').textContent = 'No pudimos abrirlo. Probá de nuevo o usá tu mail.'; });
    });
    A.novedades(false); D.querySelector('.nvI input').onchange = function () { A.novedades(this.checked); };
    D.showModal();
  }
  addEventListener('pageshow', function (e) { if (e.persisted && D) D.close(); });
  function mira() {
    if (A.loggedIn()) { if (D) D.close(); return; }
    if (document.hidden) return;
    if (window.HABITAT_VIENDO && window.HABITAT_VIENDO()) return; // en un subdominio: primero se sabe si ya hay una cuenta abierta en la web
    if (!hay()) { try { var z = otro(), u = Math.max(+(sessionStorage.getItem('hb-uso') || 0), Math.min(z, TOPE - 1)) + 1; sessionStorage.setItem('hb-uso', u); if (u % 10 === 0) localStorage.setItem('hb-uso', Math.max(u, z) + '|' + Date.now()); if (u < TOPE) return; localStorage.setItem('hb-muro', '1'); } catch (e) { return; } }
    if (D && D.open) return;
    // si está escribiendo, se espera a que haga una pausa (como mucho, un minuto)
    if (Date.now() - tecla < 6000 && ++espera < 60) return;
    abrir();
  }
  setInterval(mira, 1000); if (hay()) setTimeout(mira, 600);
})();
