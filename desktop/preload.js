/* El juego sabe que corre en el programa de Windows; la pantalla de descarga recibe el avance. */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('KH_DESKTOP', {
  plataforma: process.platform === 'darwin' ? 'mac' : 'windows', version: (() => { try { return ipcRenderer.sendSync('kh-ver'); } catch (e) { return ''; } })(),
  onProgreso: cb => ipcRenderer.on('kh-prog', (e, d) => cb(d)),
  jugar: () => ipcRenderer.send('kh-jugar'),
  reintentar: () => ipcRenderer.send('kh-reintentar'),
  minimizar: () => ipcRenderer.send('kh-min'),
  cerrar: () => ipcRenderer.send('kh-cerrar'),
  idioma: l => ipcRenderer.send('kh-lang', l)
});
/* en el juego: el programa ya guarda todo el mundo en la compu (no hace falta el «¿Descargar el mundo?» de la web), y recordamos el idioma */
try {
  if (/(^|\.)habitat-cfm\.org$/.test(location.hostname)) {
    try { localStorage.setItem('tsp:dlAsk', '1'); } catch (e) {}
    /* si eligió el idioma en el lanzador, el juego arranca en ese idioma */
    try { const p = ipcRenderer.sendSync('kh-lang-pend'); if (p) localStorage.setItem('tsp:lang', p); } catch (e) {}
    const env = () => { try { ipcRenderer.send('kh-lang', localStorage.getItem('tsp:lang') || 'es'); } catch (e) {} };
    env(); window.addEventListener('beforeunload', env);
  }
} catch (e) {}

/* versión de la Microsoft Store: en los juegos la Store exige su propio sistema de cobro, así que dentro del programa
   se oculta el precio y el botón «Pagar» del Pase Kids & Hero; en su lugar queda un aviso (el pase se activa desde la cuenta) */
try {
  if (/(^|\.)habitat-cfm\.org$/.test(location.hostname) && ipcRenderer.sendSync('kh-tienda')) {
    /* Kids: el pase lo activa una persona adulta; Hero: lo activa el mismo jugador desde su cuenta */
    const TXT = {
      kid: {
        es: 'El pase lo activa una persona adulta de la familia desde su cuenta de Habitat. Cuando esté activo, se habilita al volver a entrar.',
        en: 'An adult in the family activates the pass from their Habitat account. Once it is active, it unlocks the next time you come in.',
        pt: 'Um adulto da família ativa o passe pela conta da Habitat. Quando estiver ativo, ele libera na próxima vez que você entrar.'
      },
      hero: {
        es: 'El pase se activa desde tu cuenta de Habitat. Cuando esté activo, se habilita al volver a entrar.',
        en: 'The pass is activated from your Habitat account. Once it is active, it unlocks the next time you come in.',
        pt: 'O passe é ativado pela sua conta da Habitat. Quando estiver ativo, ele libera na próxima vez que você entrar.'
      }
    };
    const aviso = kid => { let l = 'es'; try { l = localStorage.getItem('tsp:lang') || 'es'; } catch (e) {} const t = TXT[kid ? 'kid' : 'hero']; return t[l] || t.es; };
    const css = '.khp .kh-price,.khp .kh-adult,.khp .kh-go:not(.kh-login){display:none!important}.khp .kh-tienda{margin:.4em 0 0;opacity:.9}';
    const arreglar = () => {
      document.querySelectorAll('.khp .kh-act').forEach(box => {
        if (box.querySelector('.kh-login') || box.querySelector('.kh-tienda')) return;
        const p = document.createElement('p'); p.className = 'kh-note kh-tienda'; p.textContent = aviso(!!box.closest('.khp.kid')); box.appendChild(p);
      });
    };
    window.addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
      new MutationObserver(arreglar).observe(document.body, { childList: true, subtree: true });
      arreglar();
    });
  }
} catch (e) {}
