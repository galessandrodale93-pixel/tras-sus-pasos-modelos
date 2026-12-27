/* Tiempo con Dios: invita a crear la cuenta después de algo que vale la pena guardar (un tiempo con Él, una oración, un versículo).
   También después de 4 minutos de uso, entre por donde entre: la cuenta (hb-uso) se comparte con la biblioteca. Se usa en Deeperoom y en la Biblia.
   Nunca durante un tiempo en curso. Como mucho 3 veces y con 5 días en el medio, contando también las de la biblioteca (misma memoria: hb-cta). */
(function () {
  var A = window.HabitatAuth; if (!A || A.loggedIn()) return;
  var ls = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, K = 'hb-cta', AC = /biblia/.test(location.pathname) ? '/biblia.html' : '/intimidad.html';
  var cuenta = function () { return ls('habitat:tiempos', []).length + ls('habitat:pororar', []).length; }, antes = cuenta(), calma = 0;
  var st = document.createElement('style');
  st.textContent = '#hbCu{border:0;border-radius:22px;padding:26px 22px 16px;width:min(400px,calc(100vw - 28px));max-height:94dvh;overflow:auto;background:var(--paper);color:var(--ink);text-align:center}#hbCu::backdrop{background:rgba(10,26,22,.72)}#hbCu>div{display:grid;gap:10px}#hbCu img{width:64px;height:64px;border-radius:50%;margin:0 auto}#hbCu h3{font:500 1.9rem/1.1 var(--serif);margin:4px 0 0}#hbCu p{margin:0 0 8px;color:var(--muted);font:400 1rem/1.6 var(--sans)}' +
    '#hbCu button{cursor:pointer;min-height:50px;border-radius:99px;font:600 .95rem var(--sans);color:var(--ink);background:none;border:0}#hbCu .g{display:flex;align-items:center;justify-content:center;gap:10px;background:#fff;border:1px solid var(--line)}#hbCu .g svg{width:20px;height:20px}#hbCu .cm26{background:var(--ink);color:#fff}#hbCu .ya{margin:4px 0 0}#hbCu .ya button{min-height:44px;color:var(--sea);text-decoration:underline;padding:0 4px}#hbCu .no{min-height:44px;color:var(--muted)}#hbCu p[role]{margin:0;color:#a3402f}#hbCu p[role]:empty{display:none}#hbCu .nv{display:flex;gap:12px;align-items:center;text-align:left;cursor:pointer;min-height:48px;margin:0 0 4px;font:400 .95rem/1.4 var(--sans)}#hbCu .nv input{width:22px;height:22px;flex:0 0 22px;margin:0;accent-color:#1c7a72}';
  document.head.appendChild(st);
  function abrir() {
    var D = document.createElement('dialog'); D.id = 'hbCu'; D.setAttribute('aria-labelledby', 'hbCuT');
    D.innerHTML = '<div><img src="https://static.wixstatic.com/media/43ca3b_dbb2ca1106804e9b9271ee3989f69c9f~mv2.jpg/v1/fill/w_160,h_160,al_c,q_82,enc_auto/43ca3b_dbb2ca1106804e9b9271ee3989f69c9f.jpg" alt=""><h3 id="hbCuT">Que no se te pierda nada</h3><p>Con tu cuenta de Habitat, tu diario, tus versículos para orar y tu tiempo con Dios quedan guardados y los ves en cualquier dispositivo. Es gratis.</p><label class="nv"><input type="checkbox"><span>Quiero recibir novedades de Habitat por mail. Es opcional.</span></label><button type="button" class="g" data-k="google"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.700-5.700C34 6.100 29.300 4 24 4 12.900 4 4 12.900 4 24s8.900 20 20 20 20-8.900 20-20c0-1.300-.1-2.400-.4-3.500z"/><path fill="#FF3D00" d="M6.300 14.700l6.600 4.800C14.700 15.100 19 12 24 12c3.100 0 5.800 1.200 7.900 3l5.700-5.700C34 6.100 29.300 4 24 4 16.300 4 9.700 8.300 6.300 14.700z"/><path fill="#4CAF50" d="M24 44c5.200 0 9.900-2 13.400-5.200l-6.200-5.200C29.200 35.100 26.700 36 24 36c-5.200 0-9.600-3.300-11.300-8l-6.500 5C9.500 39.600 16.200 44 24 44z"/><path fill="#1976D2" d="M43.600 20.500H42V20H24v8h11.300c-.8 2.200-2.200 4.200-4.100 5.600l6.200 5.200C37 39.200 44 34 44 24c0-1.300-.1-2.400-.4-3.500z"/></svg>Continuar con Google</button><button type="button" class="g" data-k="facebook"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1877F2" d="M24 12a12 12 0 1 0-13.900 11.900v-8.400H7.100V12h3V9.400c0-3 1.800-4.700 4.500-4.700 1.300 0 2.700.2 2.700.2v3h-1.500c-1.500 0-2 .9-2 1.900V12h3.300l-.5 3.500h-2.800v8.400A12 12 0 0 0 24 12z"/></svg>Continuar con Facebook</button><button type="button" class="cm26" data-k="crear">Usar mi mail</button><p role="alert"></p><p class="ya">¿Ya tenés cuenta? <button type="button" data-k="in">Ingresar</button></p><button type="button" class="no" data-k="">Ahora no</button></div>';
    document.body.appendChild(D);
    D.addEventListener('close', function () { D.remove(); });
    D.addEventListener('click', function (e) {
      if (e.target === D) return D.close(); var b = e.target.closest('[data-k]'); if (!b) return; var k = b.dataset.k; if (!k) return D.close();
      try { sessionStorage.setItem('habitat:ret', AC); } catch (x) {}
      if (k === 'in' || k === 'crear') { location.href = '/ingresar.html?ret=' + encodeURIComponent(AC) + (k === 'crear' ? '&crear=1' : ''); return; }
      b.disabled = true; (k === 'google' ? A.loginGoogle() : A.loginFacebook()).catch(function () { b.disabled = false; D.querySelector('[role=alert]').textContent = 'No pudimos abrirlo. Probá de nuevo o usá tu mail.'; });
    });
    A.novedades(false); D.querySelector('.nv input').onchange = function () { A.novedades(this.checked); };
    D.showModal();
  }
  setInterval(function () {
    var n = cuenta(), c = ls(K, { n: 0, v: 0, d: 0 });
    var uso = 0; if (!document.hidden) try { uso = +(sessionStorage.getItem('hb-uso') || 0) + 1; if (uso <= 240) sessionStorage.setItem('hb-uso', uso); } catch (e) {}
    if (n > antes || uso === 240) { c.n += 3; try { localStorage.setItem(K, JSON.stringify(c)); } catch (e) {} calma = 0; } antes = n;
    if (c.n < 3 || c.v >= 3 || Date.now() - c.d < 432e6) return;
    if (document.hidden || localStorage.getItem('habitat:corre') || document.querySelector('dialog[open],.ap-m,.rc-l,#djN,.dv-p') || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) { calma = 0; return; }
    if (++calma < 3) return;
    c.n = 0; c.v++; c.d = Date.now(); try { localStorage.setItem(K, JSON.stringify(c)); } catch (e) { return; } abrir();
  }, 1000);
})();
