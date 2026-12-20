/* Intimidad › Devocional del día. Orden: el que escribió el equipo para esa fecha (/api/devocional), la fecha fija, o el recorrido de 56 días. */
(function () {
  var D = window.HabitatDevocionales, KP = 'habitat:devos', KN = 'habitat:devonota';
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var get = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  var set = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var DL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], ML = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var num = function (f) { return Math.floor(Date.parse(f + 'T12:00:00Z') / 864e5); }, dia = function (n) { return new Date(n * 864e5).toISOString().slice(0, 10); };
  var hoy = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  var larga = function (f) { var d = new Date(f + 'T12:00:00Z'); return DL[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + ML[d.getUTCMonth()]; };
  var off = 0, equipo = get(KP, {}), raiz = null, pedido = 0;
  var V = window.HabitatDevocional = {
    hoy: hoy, dia: dia, num: num, larga: larga, esc: esc,
    base: function (f) { var fx = D.f[f.slice(5)], n = num(f) - num(D.inicio), i = (n % D.c.length + D.c.length) % D.c.length; return fx ? Object.assign({ k: '' }, fx) : Object.assign({ k: 'Día ' + (i + 1) + ' · ' + D.semanas[Math.floor(i / 7)] }, D.c[i]); },
    de: function (f) { return equipo[f] ? Object.assign({ k: '' }, equipo[f]) : V.base(f); },
    // cuerpo del devocional; también lo usa el panel del equipo para mostrar cómo queda
    cuerpo: function (d) {
      return (d.k ? '<span class="kick">' + esc(d.k) + '</span>' : '') + '<h2>' + esc(d.t) + '</h2><blockquote class="or-v"><p>' + esc(d.v) + '</p><cite>' + esc(d.r) + '</cite></blockquote>' +
        (d.x || []).map(function (p) { return '<p class="dv-p">' + esc(p) + '</p>'; }).join('') +
        '<section class="dv-o"><h3>Para orar</h3><p>' + esc(d.o) + '</p></section>' + (d.h ? '<section class="dv-h"><h3>Para hoy</h3><p>' + esc(d.h) + '</p></section>' : '') + (d.a ? '<p class="dv-a">Por ' + esc(d.a) + '</p>' : '');
    },
    montar: function (el) {
      raiz = el; pintar();
      if (Date.now() - pedido > 300000) { pedido = Date.now(); fetch('/api/devocional').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (!j || !j.dias) return; var antes = JSON.stringify(equipo); equipo = j.dias; set(KP, equipo); if (JSON.stringify(equipo) !== antes && !raiz.hidden && !escribiendo()) pintar(); }).catch(function () { pedido = 0; }); }
    }
  };
  var escribiendo = function () { var t = raiz && raiz.querySelector('textarea'); return t && (t === document.activeElement || t.value); };
  function pintar() {
    var h = hoy(), f = dia(num(h) - off), d = V.de(f), min = Math.max(num(D.inicio), num(h) - 27), nota = get(KN, {})[f] || '';
    raiz.innerHTML = '<div class="dv-n"><button type="button" data-mv="1" aria-label="Día anterior"' + (num(f) <= min ? ' disabled' : '') + '>‹</button><b>' + (off ? off === 1 ? 'Ayer' : larga(f) : 'Hoy, ' + larga(f)) + '</b><button type="button" data-mv="-1" aria-label="Día siguiente"' + (off ? '' : ' disabled') + '>›</button></div>' +
      '<article class="dv">' + V.cuerpo(d) + '</article>' +
      '<form class="dv-q"><label for="dvT">' + esc(d.q || '¿Qué me habló Dios hoy?') + '</label><textarea id="dvT" maxlength="4000" placeholder="Escribilo con tus palabras. Solo lo ves vos.">' + esc(nota) + '</textarea><button class="ap-b s">Guardar en mi diario</button><p role="status" id="dvM"></p></form>' +
      '<button type="button" class="ap-b big" data-orar>Empezar a orar</button><div class="dv-l"><button type="button" class="ap-t" data-share>Compartir</button>' + (d.p ? '<a class="ap-t" href="/biblia.html?b=' + d.p[0] + '&c=' + d.p[1] + '&n=' + d.p[2] + '">Leer el capítulo</a>' : '') + '</div>';
    raiz.querySelectorAll('[data-mv]').forEach(function (b) { b.onclick = function () { off = Math.max(0, off + +b.dataset.mv); pintar(); raiz.querySelector('.dv-n').scrollIntoView({ block: 'center' }); }; });
    var ta = raiz.querySelector('textarea'), m = raiz.querySelector('#dvM');
    ta.oninput = function () { var N = get(KN, {}); if (ta.value.trim()) N[f] = ta.value; else delete N[f]; set(KN, Object.keys(N).length ? N : null); };
    raiz.querySelector('form').onsubmit = async function (e) {
      e.preventDefault(); var t = ta.value.trim(); if (!t) { ta.focus(); return; }
      if (!window.HabitatAuth.loggedIn()) { m.innerHTML = 'Lo que escribiste queda en este dispositivo. <a href="/ingresar.html?ret=/intimidad.html">Ingresá</a> para guardarlo en tu diario.'; return; }
      var b = e.target.querySelector('button'); b.disabled = true; m.textContent = 'Guardando…';
      try { await window.CampusExtra.saveEntry({ title: 'Devocional · ' + d.t, cita: d.r + ' (NTV)', versiculo: d.v, texto: (d.q ? d.q + '\n\n' : '') + t }); ta.value = ''; ta.oninput(); m.innerHTML = 'Guardado. <a href="/diario.html">Ver mi diario</a>'; } catch (x) { m.textContent = 'No se pudo guardar. Probá de nuevo: lo que escribiste sigue acá.'; }
      b.disabled = false;
    };
    raiz.querySelector('[data-orar]').onclick = function () { if (!get('habitat:corre', null)) set('habitat:corre', { a: 'orar', c: 'solo', i: Date.now(), desde: Date.now(), ac: 0, pausa: false }); window.HabitatApp.corriendo(); };
    raiz.querySelector('[data-share]').onclick = function () { var t = d.t + '\n\n“' + d.v + '”\n' + d.r + ' (NTV)\n\n' + d.o + '\n\nDevocional de Habitat: https://www.habitat-cfm.org/intimidad.html#devocional'; if (navigator.share) navigator.share({ text: t }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { window.HabitatApp.toast('Devocional copiado'); }); };
  }
})();
