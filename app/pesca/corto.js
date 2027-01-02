/* El corto «La última red» (80 s, con voz): sigue a la red llena con la que termina la pesca de Hero. Se ve solo la primera vez que alguien entra (lo decide game.js, yaEntro) y siempre se puede saltar; con ?corto=1 en la dirección se vuelve a ver.
   Solo Hero: pasa de noche y en una tormenta, y Kids no tiene oscuridad. Solo en español, que es la voz que tiene.
   Nunca frena la entrada: si no bajó a tiempo o se traba, se pasa al mundo.
   Memoria: se empieza a bajar recién con el mundo terminado, llega de a partes y, cuando tapa la pantalla, se apaga el dibujo de la pesca. */
/* en la biblioteca de medios de la web, que los da de a partes (el iPhone lo necesita): parado (3:5) y acostado (16:9). Vacío: no hay corto */
window.__D = t => { let e = document.getElementById('dxc'); if (!e) { e = document.createElement('div'); e.id = 'dxc'; e.style.cssText = 'position:fixed;left:0;bottom:0;z-index:99999;background:#000;color:#0f0;font:11px monospace;max-width:393px;pointer-events:none'; document.body.appendChild(e); } e.textContent += ' | ' + Math.round(performance.now() / 100) / 10 + ' ' + t; };
const WIX = 'https://video.wixstatic.com/video/43ca3b_', VID = { alto: WIX + 'b1158717f66649c78d3f8b1bb5738c4c/720p/mp4/file.mp4', ancho: WIX + '730fb577535b46e49846f8e74ece52a3/720p/mp4/file.mp4' };
const marca = k => { window.__D(k); try { if (window.khMarca) window.khMarca(k); } catch (e) {} }, espera = (p, ms) => Promise.race([p, new Promise((ok, mal) => setTimeout(() => mal(new Error('tiempo')), ms))]);
export const otra = (() => { /* la portada limpia la dirección: se mira la de cuando se abrió la página */ try { const nv = performance.getEntriesByType('navigation')[0]; return new URL((nv && nv.name) || location.href).searchParams.get('corto') === '1'; } catch (e) { return false; } })();
const cabe = () => { try { return /^es/.test(document.documentElement.lang || 'es') && !(navigator.connection && navigator.connection.saveData); } catch (e) { return false; } };
const boton = (c, t) => { const b = document.createElement('button'); b.type = 'button'; b.className = c; b.textContent = t; return b; };
/* null si no toca verlo. permiso(): dentro del toque, para que el celular lo deje sonar. pasa(): lo muestra y avisa cuando terminó */
export function corto() {
  const alto = innerHeight > innerWidth, url = alto ? VID.alto : VID.ancho; if (!url || !cabe()) return null;
  const c = document.createElement('div'), v = document.createElement('video'); c.className = 'kp-corto' + (alto ? ' alto' : ''); v.playsInline = true; v.setAttribute('playsinline', ''); v.disablePictureInPicture = true; v.preload = 'auto'; v.src = url; c.appendChild(v);
  let anda = null; const suelta = () => { v.pause(); v.removeAttribute('src'); v.load(); c.remove(); };
  return {
    /* el iPhone no baja ni deja sonar un video hasta que se le da play adentro de un toque: arranca mudo y escondido atrás de la red, y espera en el primer cuadro */
    permiso(el) { el.appendChild(c); v.muted = true; window.__D('permiso rs' + v.readyState); anda = Promise.resolve(v.play()).then(() => { window.__D('anda ' + v.currentTime.toFixed(2)); v.pause(); v.currentTime = 0; v.muted = false; }); anda.catch(() => {}); },
    /* tapa(): cuando ya cubre toda la pantalla, para apagar lo de atrás */
    async pasa(tapa) {
      let mudo = false;
      try { await espera(anda, 3500); } catch (e) { marca('corto-no'); suelta(); return; }
      try { await espera(v.play(), 2500); } catch (e) { /* no lo dejó sonar: va mudo, con un botón para oírlo */ try { mudo = v.muted = true; await espera(v.play(), 2500); } catch (x) { marca('corto-no'); suelta(); return; } }
      marca('corto');
      const b = boton('kp-salta', 'Saltar'), o = boton('kp-oir', 'Con sonido'); c.append(b); if (mudo) c.append(o); requestAnimationFrame(() => c.classList.add('ve')); setTimeout(tapa, 600);
      const sigue = () => { if (!document.hidden) v.play().catch(() => {}); }, oculta = () => document.hidden ? v.pause() : sigue(); document.addEventListener('visibilitychange', oculta); c.onclick = () => { if (v.paused) sigue(); }; o.onclick = () => { v.muted = false; o.remove(); };
      await new Promise(ok => { let u = -1, q = 0; const t = setInterval(() => { if (document.hidden) return; if (v.currentTime !== u) { u = v.currentTime; q = 0; } else if (++q > 12) fin('corto-traba'); }, 500), fin = k => { clearInterval(t); marca(k); ok(); }; v.onended = () => fin('corto-fin'); v.onerror = () => fin('corto-traba'); b.onclick = e => { e.stopPropagation(); fin('corto-salta'); }; });
      document.removeEventListener('visibilitychange', oculta); v.pause(); setTimeout(suelta, 800);
    } };
}
