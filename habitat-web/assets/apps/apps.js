/* Inicio · «Nuestras apps, en tu celular»: dos solapas; el celular se acuesta con Kids & Hero, que se juega apaisado. */
(function () {
  var S = document.getElementById('apps'); if (!S) return;
  var T = S.querySelectorAll('[role=tab]'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, tic = null, ve = false;
  function ir(k, foco) {
    S.classList.toggle('k', k === 'k');
    T.forEach(function (t) { var on = t.dataset.ap === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; document.getElementById('app-' + t.dataset.ap).hidden = !on; if (on && foco) t.focus(); });
  }
  function paso() { S.querySelectorAll('.ap-s').forEach(function (c) { var L = c.children, i = [].findIndex.call(L, function (x) { return x.classList.contains('on'); }); L[i].classList.remove('on'); L[(i + 1) % L.length].classList.add('on'); }); }
  function reloj() { clearInterval(tic); if (ve && !quieto) tic = setInterval(paso, 3200); }
  T.forEach(function (t, i) {
    t.addEventListener('click', function () { ir(t.dataset.ap); reloj(); });
    t.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); ir(T[1 - i].dataset.ap, true); } });
  });
  S.querySelector('.ap-f').addEventListener('click', function () { paso(); reloj(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { ve = e[0].isIntersecting; reloj(); }, { threshold: .2 }).observe(S);
  if (window.HABITAT_PLAY) { S.querySelector('h2').textContent = 'Kids & Hero, en su propia app'; ir('k'); } else ir('h');
})();
