/* El corto «La última red» (80 s, con voz): sigue a la red llena con la que termina la pesca de Hero. Se ve una sola vez y siempre se puede saltar.
   Solo Hero: pasa de noche y en una tormenta, y Kids no tiene oscuridad. Solo en español, que es la voz que tiene.
   Nunca frena la entrada: si no bajó a tiempo, no suena o se traba, se pasa al mundo y queda para la próxima. */
const VID = { alto: new URL('./prueba-alto.mp4', import.meta.url).href, ancho: new URL('./prueba-alto.mp4', import.meta.url).href }; /* parado (3:5) y acostado (16:9). Vacío: no hay corto */
const VISTO = 'tsp:corto', marca = k => { try { if (window.khMarca) window.khMarca(k); } catch (e) {} };
const cabe = () => { try { return !localStorage.getItem(VISTO) && /^es/.test(document.documentElement.lang || 'es') && !(navigator.connection && navigator.connection.saveData); } catch (e) { return false; } };
/* null si no toca verlo. permiso(): dentro del toque, para que el celular lo deje sonar después. pasa(): lo muestra y avisa cuando terminó */
const D = t => { let e = document.getElementById('dxc'); if (!e) { e = document.createElement('div'); e.id = 'dxc'; e.style.cssText = 'position:fixed;left:0;bottom:0;z-index:99999;background:#000;color:#0f0;font:12px monospace;max-width:393px'; document.body.appendChild(e); } e.textContent += ' | ' + Math.round(performance.now()) + ' ' + t; };
export function corto() {
  D('corto cabe=' + cabe()); const alto = innerHeight > innerWidth, url = alto ? VID.alto : VID.ancho; if (!url || !cabe()) return null;
  const v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.disablePictureInPicture = true; v.preload = 'auto'; v.src = url; v.load();
  const suelta = () => { v.pause(); v.removeAttribute('src'); v.load(); };
  return {
    permiso() { D('permiso rs=' + v.readyState + ' ns=' + v.networkState); const p = v.play(); if (p) p.catch(() => {}); v.pause(); },
    /* tapa(): cuando ya cubre toda la pantalla, para apagar lo de atrás */
    async pasa(el, tapa) { D('pasa rs=' + v.readyState + ' err=' + (v.error && v.error.message));
      if (v.readyState < 3) await new Promise(ok => { v.oncanplay = ok; v.onerror = ok; setTimeout(ok, 2500); }); if (v.readyState < 3 || v.error) { suelta(); return; }
      try { v.currentTime = 0; await v.play(); } catch (e) { D('play ' + e.name + ' ' + e.message); suelta(); return; }
      try { localStorage.setItem(VISTO, '1'); } catch (e) {} marca('corto');
      const c = document.createElement('div'), b = document.createElement('button'); c.className = 'kp-corto' + (alto ? ' alto' : ''); b.type = 'button'; b.textContent = 'Saltar'; c.append(v, b); el.appendChild(c); requestAnimationFrame(() => c.classList.add('ve')); setTimeout(tapa, 500);
      const sigue = () => { if (!document.hidden) v.play().catch(() => {}); }, oculta = () => document.hidden ? v.pause() : sigue(); document.addEventListener('visibilitychange', oculta); c.onclick = () => { if (v.paused) sigue(); };
      await new Promise(ok => { let u = -1, q = 0; const t = setInterval(() => { if (document.hidden) return; if (v.currentTime !== u) { u = v.currentTime; q = 0; } else if (++q > 12) fin('corto-traba'); }, 500), fin = k => { D(k); clearInterval(t); marca(k); ok(); }; v.onended = () => fin('corto-fin'); v.onerror = () => fin('corto-traba'); b.onclick = e => { e.stopPropagation(); fin('corto-salta'); }; });
      document.removeEventListener('visibilitychange', oculta); v.pause(); setTimeout(suelta, 800);
    } };
}
