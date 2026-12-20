/* Llamadas y videollamadas (WebRTC): la voz y la imagen van directo entre las personas. Hasta 4 a la vez. */
(function () {
  var C = null, N = window.HabitatNube, env, esc, iconos, tono = null;
  var L = window.HabitatLlamada = {
    ini: function (o) { env = o.enviar; esc = o.esc; iconos = o.iconos; L.foto = o.foto; },
    hay: function () { return !!C; },
    async llamar(chat, video, titulo, foto) { if (C) return; C = nueva('', chat, video, titulo, foto); dib(); if (await medios()) env({ k: 'll', a: 'llamar', chat: chat, video: video }); },
    suena: function (d) { if (C) return; C = nueva(d.id, d.chat, d.video, d.de.nom, d.de.foto); C.entra = true; dib(); sonar(true); try { navigator.vibrate && navigator.vibrate([500, 300, 500, 300, 500]); } catch (e) {} },
    async evento(d) {
      if (d.a === 'suena') { if (!C) L.suena(d); return; } if (!C) return; if (C.id && d.id !== C.id) return;
      if (d.a === 'lista') { C.id = d.id; for (var i = 0; i < d.en.length; i++) { par(d.en[i]); await ofrecer(d.en[i].id); } dib(); }
      else if (d.a === 'entro') { sonar(false); par(d.per); C.t0 = C.t0 || Date.now(); dib(); }
      else if (d.a === 'salio') { quitar(d.per); dib(); }
      else if (d.a === 'fin') cerrar(d.txt || (C.t0 ? 'Llamada terminada' : C.entra ? '' : 'No contestó'));
      else if (d.a === 'sen') senal(d.de, d.d);
    },
    corta: function (t) { cerrar(t); },
    reconecta: function () { if (C && C.id && !C.entra) env({ k: 'll', a: 'entrar', id: C.id }); }
  };
  var nueva = function (id, chat, video, tit, foto) { return { id: id, chat: chat, video: !!video, tit: tit, foto: foto, P: {}, t0: 0, mic: true, cam: !!video, cara: 'user' }; };
  async function medios() {
    try { if (!navigator.mediaDevices) throw 0; C.mio = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: C.video ? { facingMode: C.cara, width: { ideal: 960 }, height: { ideal: 540 } } : false }); } catch (e) { cerrar(C.video ? 'Para llamar, Habitat necesita permiso de cámara y micrófono.' : 'Para llamar, Habitat necesita permiso de micrófono.'); return false; }
    try { C.ice = (await N.api('hielo')).ice; } catch (e) { C.ice = [{ urls: 'stun:stun.cloudflare.com:3478' }]; } if (!C) return false; try { if (navigator.wakeLock) C.luz = await navigator.wakeLock.request('screen'); } catch (e) {} dib(); if (!C.entra) sonar(true, true); return true;
  }
  function par(p) {
    if (C.P[p.id]) C.P[p.id].pc.close(); var pc = new RTCPeerConnection({ iceServers: C.ice || [] }), x = C.P[p.id] = { per: p, pc: pc, cola: [], st: new MediaStream(), est: 'Conectando…' };
    if (C.mio) C.mio.getTracks().forEach(function (t) { pc.addTrack(t, C.mio); });
    pc.onicecandidate = function (e) { if (e.candidate) env({ k: 'll', a: 'sen', id: C && C.id, para: p.id, d: { c: e.candidate } }); };
    pc.ontrack = function (e) { x.st.addTrack(e.track); e.track.onmute = e.track.onunmute = dib; dib(); };
    pc.onconnectionstatechange = function () { x.est = { connected: '', connecting: 'Conectando…', disconnected: 'Se cortó un momento…', failed: 'No se pudo conectar' }[pc.connectionState]; if (x.est === undefined) x.est = 'Conectando…'; if (pc.connectionState === 'connected' && C) { C.t0 = C.t0 || Date.now(); sonar(false); } if (pc.connectionState === 'failed' && x.ofrezco && !x.re) { x.re = true; ofrecer(p.id, true); } dib(); };
    return x;
  }
  async function ofrecer(id, re) { var x = C.P[id]; x.ofrezco = true; if (C.video === false && !re) {} var o = await x.pc.createOffer({ iceRestart: !!re }); await x.pc.setLocalDescription(o); env({ k: 'll', a: 'sen', id: C.id, para: id, d: { s: x.pc.localDescription } }); }
  async function senal(de, d) {
    var x = C.P[de]; if (!x) return; try {
      if (d.s) { await x.pc.setRemoteDescription(d.s); if (d.s.type === 'offer') { await x.pc.setLocalDescription(await x.pc.createAnswer()); env({ k: 'll', a: 'sen', id: C.id, para: de, d: { s: x.pc.localDescription } }); } for (var c of x.cola.splice(0)) await x.pc.addIceCandidate(c); }
      else if (d.c) { if (x.pc.remoteDescription) await x.pc.addIceCandidate(d.c); else x.cola.push(d.c); }
    } catch (e) { console.warn('llamada', e); }
  }
  function quitar(id) { var x = C && C.P[id]; if (x) { x.pc.close(); delete C.P[id]; } }
  function cerrar(t) { if (!C) return; var c = C; C = null; sonar(false); Object.keys(c.P).forEach(function (k) { c.P[k].pc.close(); }); if (c.mio) c.mio.getTracks().forEach(function (k) { k.stop(); }); if (c.luz) c.luz.release().catch(function () {}); clearInterval(c.tic); var e = document.getElementById('cmLl'); if (e) { if (t) { e.innerHTML = '<div class="ll-f"><p>' + esc(t) + '</p></div>'; setTimeout(function () { e.remove(); }, 1800); } else e.remove(); } }
  // timbre suave hecho con el navegador
  function sonar(on, sale) { if (tono) { clearInterval(tono.i); try { tono.c.close(); } catch (e) {} tono = null; } if (!on) return; try { var c = new (window.AudioContext || window.webkitAudioContext)(), n = function () { (sale ? [440] : [587, 740, 880]).forEach(function (f, i) { var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * .18; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(sale ? .05 : .14, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + (sale ? .9 : .5)); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1); }); }; n(); tono = { c: c, i: setInterval(n, sale ? 3000 : 2000) }; } catch (e) {} }
  var mmss = function () { var s = Math.floor((Date.now() - C.t0) / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
  function dib() {
    if (!C) return; var e = document.getElementById('cmLl'); if (!e) { e = document.createElement('div'); e.id = 'cmLl'; e.className = 'll'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Llamada'); document.body.appendChild(e); }
    var K = Object.keys(C.P), sola = !K.length; var llave = [K.join(), C.entra, C.mic, C.cam, !!C.mio, C.video, !!C.t0].join('|');
    if (e.dataset.k !== llave) {
      e.dataset.k = llave;
      e.innerHTML = '<div class="ll-g n' + K.length + '">' + (sola ? '<div class="ll-q">' + L.foto({ nom: C.tit, foto: C.foto }, 'g') + '<h2>' + esc(C.tit) + '</h2><p class="ll-e"></p></div>' : K.map(function (k) { return '<div class="ll-p" data-p="' + esc(k) + '"><video autoplay playsinline></video><div class="ll-q">' + L.foto(C.P[k].per, 'g') + '<h2>' + esc(C.P[k].per.nom) + '</h2></div><span></span></div>'; }).join('')) + '</div>' + (C.mio && C.video ? '<video class="ll-y" autoplay playsinline muted></video>' : '') + (sola ? '' : '<p class="ll-e arr"></p>') +
        '<div class="ll-b">' + (C.entra ? '<button type="button" class="no" data-l="no">' + iconos.colgar + '<span>Rechazar</span></button><button type="button" class="si" data-l="si">' + iconos.tel + '<span>Atender</span></button>' : '<button type="button" data-l="mic" aria-pressed="' + !C.mic + '">' + (C.mic ? iconos.mic : iconos.mudo) + '<span>' + (C.mic ? 'Silenciar' : 'Silenciado') + '</span></button>' + (C.video ? '<button type="button" data-l="cam" aria-pressed="' + !C.cam + '">' + iconos.video + '<span>' + (C.cam ? 'Cámara' : 'Apagada') + '</span></button><button type="button" data-l="gira">' + iconos.gira + '<span>Girar</span></button>' : '') + '<button type="button" class="no" data-l="fin">' + iconos.colgar + '<span>Cortar</span></button>') + '</div>';
      var y = e.querySelector('.ll-y'); if (y) { y.srcObject = C.mio; y.classList.toggle('espejo', C.cara === 'user'); }
      e.querySelectorAll('[data-p]').forEach(function (d) { var v = d.querySelector('video'); v.srcObject = C.P[d.dataset.p].st; v.play().catch(function () {}); });
      e.querySelectorAll('[data-l]').forEach(function (b) { b.onclick = function () { tocar(b.dataset.l); }; });
      clearInterval(C.tic); C.tic = setInterval(txt, 1000);
    }
    e.querySelectorAll('[data-p]').forEach(function (d) { var x = C.P[d.dataset.p]; d.classList.toggle('ve', x.st.getVideoTracks().some(function (t) { return !t.muted && t.readyState === 'live'; })); d.querySelector('span').textContent = x.est || ''; }); txt();
    function txt() { if (!C) return; var p = e.querySelector('.ll-e'); if (p) p.textContent = C.entra ? (C.video ? 'Videollamada entrante' : 'Llamada entrante') : K.length && C.t0 ? mmss() : C.mio ? 'Llamando…' : 'Preparando…'; }
  }
  async function tocar(a) {
    if (a === 'no') { env({ k: 'll', a: 'no', id: C.id }); cerrar(); } else if (a === 'fin') { env({ k: 'll', a: 'colgar', id: C.id }); cerrar('Llamada terminada'); }
    else if (a === 'si') { sonar(false); C.entra = false; var id = C.id; dib(); if (await medios()) { sonar(false); env({ k: 'll', a: 'entrar', id: id }); } else env({ k: 'll', a: 'no', id: id }); }
    else if (a === 'mic') { C.mic = !C.mic; C.mio.getAudioTracks().forEach(function (t) { t.enabled = C.mic; }); dib(); } else if (a === 'cam') { C.cam = !C.cam; C.mio.getVideoTracks().forEach(function (t) { t.enabled = C.cam; }); dib(); }
    else if (a === 'gira') { try { C.cara = C.cara === 'user' ? 'environment' : 'user'; var v = C.mio.getVideoTracks()[0]; v.stop(); var s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: C.cara } }), n = s.getVideoTracks()[0]; C.mio.removeTrack(v); C.mio.addTrack(n); n.enabled = C.cam; Object.keys(C.P).forEach(function (k) { var q = C.P[k].pc.getSenders().filter(function (z) { return z.track && z.track.kind === 'video'; })[0]; if (q) q.replaceTrack(n); }); var e = document.getElementById('cmLl'); e.dataset.k = ''; dib(); } catch (x) {} }
  }
  window.addEventListener('pagehide', function () { if (C && C.id) env({ k: 'll', a: 'colgar', id: C.id }); });
})();
