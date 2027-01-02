/* Intimidad › Devocional del día. Orden: el que escribió el equipo para esa fecha (/api/devocional), la fecha fija, o el recorrido de 56 días. */
(function () {
  var D = window.HabitatDevocionales, KP = 'habitat:devos', KN = 'habitat:devonota';
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var get = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  var set = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  var DL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], ML = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var num = function (f) { return Math.floor(Date.parse(f + 'T12:00:00Z') / 864e5); }, dia = function (n) { return new Date(n * 864e5).toISOString().slice(0, 10); };
  var hoy = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  /* En inglés y portugués, los devocionales de base vienen de assets/i18n/devocionales-<idioma>.json (mismo orden, con los versículos de la Biblia de ese idioma).
     Se bajan recién al abrir Devocional; si no llegan, queda el español. Los que escribe el equipo quedan en español. El panel del equipo también. */
  var LG = /devocionales-panel/.test(location.pathname) ? 'es' : window.HAB_LANG || 'es', F = LG === 'es' ? null : window.HAB_FECHA, TR = null, trae = null, T_ = function (t) { return window.HAB_T ? window.HAB_T(t) : t; };
  var HOY = { en: 'Today, ', pt: 'Hoje, ' }[LG] || 'Hoy, ', BIB = { en: 'WEB', pt: 'BLIVRE' }[LG];
  function idioma() {
    if (LG === 'es' || TR) return Promise.resolve(); return trae = trae || fetch('/assets/i18n/devocionales-' + LG + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { TR = j; }).catch(function () { trae = null; });
  }
  var larga = function (f) { var d = new Date(f + 'T12:00:00Z'); if (F) return F(d, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }); return DL[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + ML[d.getUTCMonth()]; };
  var off = 0, equipo = get(KP, {}), raiz = null, pedido = 0;
  /* De quién es cada nota que todavía no pasó al diario: «AAAA-MM-DD|persona»; sin persona, la escribió una visita. Cada uno ve solo las suyas,
     aunque otro use después el mismo aparato. Al ingresar, lo que escribió como visita pasa a ser suyo. */
  var KQ = 'habitat:devoquien', soy = '', firma = function () { var h = 5381, t = ''; try { t = JSON.parse(localStorage.getItem('habitat:mtok')).r || ''; } catch (e) {} for (var i = 0; i < t.length; i++) h = h * 33 ^ t.charCodeAt(i); return t ? (h >>> 0).toString(36) : ''; };
  var dentro = function () { return !!(window.HabitatAuth && window.HabitatAuth.loggedIn()); }, notas = function () { var N = get(KN, {}); return N && typeof N === 'object' && !Array.isArray(N) ? N : {}; };
  (function () { var N = notas(), M = { v: 2 }, o = (get('habitat:sinc', null) || {}).o || ''; if (N.v === 2 || !Object.keys(N).length) return; Object.keys(N).forEach(function (f) { M[f + (o ? '|' + o : '')] = N[f]; }); set(KN, M); })();
  var clave = function (f) { return f + (dentro() && soy ? '|' + soy : ''); }, notaDe = function (f) { return String(notas()[clave(f)] || ''); };
  function anota(f, t) { var N = notas(), k = clave(f); if (t.trim()) N[k] = t; else delete N[k]; delete N.v; if (!Object.keys(N).length) return set(KN, null); N.v = 2; return set(KN, N); }
  function mias() { var N = notas(), n = 0; Object.keys(N).forEach(function (f) { if (f === 'v' || f.indexOf('|') >= 0) return; var k = f + '|' + soy; N[k] = N[k] && N[k] !== N[f] ? N[k] + '\n\n' + N[f] : N[f]; delete N[f]; n++; }); if (n) set(KN, N); }
  async function quien() {
    if (soy || !dentro()) return; var q = get(KQ, null), h = firma(); if (q && q.h === h && q.id) soy = q.id;
    else try { var r = await window.HabitatAuth.api('GET', '/members/v1/members/my'); soy = (r.member && r.member.id) || ''; if (soy) set(KQ, { h: firma(), id: soy }); } catch (e) {}
    if (!soy) return; mias(); var ta = raiz && raiz.querySelector('textarea'); if (!ta) return; var v = notaDe(ta.dataset.f); if (v !== ta.value) { ta.value = v; if (ta === document.activeElement) ta.setSelectionRange(v.length, v.length); }
  }
  var LLENO = 'Este dispositivo no tiene más lugar para guardar. Copiá lo que escribiste antes de salir.';
  var V = window.HabitatDevocional = {
    // cambió el día con la página abierta: si miraba uno anterior, sigue en ese
    paso: function (n) { if (off) off += n; }, atras: function (n) { if (n != null) off = n; return off; },
    hoy: hoy, dia: dia, num: num, larga: larga, esc: esc,
    base: function (f) { var fx = D.f[f.slice(5)], n = num(f) - num(D.inicio), i = (n % D.c.length + D.c.length) % D.c.length; if (TR) return Object.assign({ b: BIB }, fx ? { k: '', p: fx.p } : { k: 'Día ' + (i + 1) + ' · ' + D.semanas[Math.floor(i / 7)], p: D.c[i].p }, fx ? TR.f[f.slice(5)] : TR.c[i]); return fx ? Object.assign({ k: '' }, fx) : Object.assign({ k: 'Día ' + (i + 1) + ' · ' + D.semanas[Math.floor(i / 7)] }, D.c[i]); },
    de: function (f) { return equipo[f] ? Object.assign({ k: '' }, equipo[f]) : V.base(f); },
    // cuerpo del devocional; también lo usa el panel del equipo para mostrar cómo queda
    cuerpo: function (d) {
      return (d.k ? '<span class="kick">' + esc(d.k) + '</span>' : '') + '<h2 data-notr>' + esc(d.t) + '</h2><blockquote class="or-v" data-notr><p>' + esc(d.v) + '</p><cite>' + esc(d.r) + '</cite></blockquote>' +
        (d.x || []).map(function (p) { return '<p class="dv-p" data-notr>' + esc(p) + '</p>'; }).join('') +
        '<section class="dv-o"><h3>Para orar</h3><p data-notr>' + esc(d.o) + '</p></section>' + (d.h ? '<section class="dv-h"><h3>Para hoy</h3><p data-notr>' + esc(d.h) + '</p></section>' : '') + (d.a ? '<p class="dv-a">Por <bdi data-notr>' + esc(d.a) + '</bdi></p>' : '');
    },
    montar: function (el) {
      raiz = el;
      // la primera vez en otro idioma se espera un momento a que baje; si tarda, se ve el español y cambia al llegar, salvo que ya esté escribiendo
      if (LG !== 'es' && !TR) { var visto = false, pinta = function () { if (raiz.hidden || (visto && (!TR || escribiendo()))) return; visto = true; pintar(); }; raiz.innerHTML = '<p class="ap-v">Cargando…</p>'; setTimeout(function () { if (!visto) pinta(); }, 4000); idioma().then(pinta); quien(); }
      else { pintar(); quien(); }
      if (Date.now() - pedido > 300000) { pedido = Date.now(); fetch('/api/devocional').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (!j || !j.dias) return; var antes = JSON.stringify(equipo); equipo = j.dias; set(KP, equipo); if (JSON.stringify(equipo) !== antes && !raiz.hidden && !escribiendo()) pintar(); }).catch(function () { pedido = 0; }); }
    }
  };
  // para el resumen del año: cuenta como leído si llegó al final y se quedó un momento, o si pasó a orar o a escribir
  var ojo = null, anota1 = function (f) { if (window.HabitatAnio) window.HabitatAnio.una('dv', f); };
  function leido(f) { if (ojo) ojo.disconnect(); var t = 0; ojo = window.IntersectionObserver && new IntersectionObserver(function (L) { clearTimeout(t); if (L[L.length - 1].isIntersecting) t = setTimeout(function () { ojo.disconnect(); anota1(f); }, 3000); }); if (ojo) ojo.observe(raiz.querySelector('.dv').lastElementChild); }
  var escribiendo = function () { var t = raiz && raiz.querySelector('textarea'); return t && (t === document.activeElement || t.value); };
  function pintar() {
    var h = hoy(), f = dia(num(h) - off), d = V.de(f), min = Math.max(num(D.inicio), num(h) - 27), nota = notaDe(f);
    raiz.innerHTML = '<div class="dv-n"><button type="button" data-mv="1" aria-label="Día anterior"' + (num(f) <= min ? ' disabled' : '') + '>‹</button><b' + (F && off !== 1 ? ' data-notr' : '') + '>' + (off ? off === 1 ? 'Ayer' : larga(f) : HOY + (LG === 'pt' ? larga(f).replace(/^./, function (c) { return c.toLowerCase(); }) : larga(f))) + '</b><button type="button" data-mv="-1" aria-label="Día siguiente"' + (off ? '' : ' disabled') + '>›</button></div>' +
      '<article class="dv">' + V.cuerpo(d) + '</article>' +
      '<form class="dv-q"><label for="dvT"' + (d.q ? ' data-notr' : '') + '>' + esc(d.q || '¿Qué me habló Dios hoy?') + '</label><textarea id="dvT" data-f="' + f + '" maxlength="4000" placeholder="Escribilo con tus palabras. Solo lo ves vos.">' + esc(nota) + '</textarea><button class="ap-b s">Guardar en mi diario</button><p role="status" id="dvM"></p></form>' +
      '<button type="button" class="ap-b big" data-orar>Empezar a orar</button><div class="dv-l"><button type="button" class="ap-t" data-share>Compartir</button>' + (d.p ? '<a class="ap-t" href="/biblia.html?b=' + d.p[0] + '&c=' + d.p[1] + '&n=' + d.p[2] + '">Leer el capítulo</a>' : '') + '</div>';
    raiz.querySelectorAll('[data-mv]').forEach(function (b) { b.onclick = function () { off = Math.max(0, off + +b.dataset.mv); pintar(); raiz.querySelector('.dv-n').scrollIntoView({ block: 'center' }); }; });
    var ta = raiz.querySelector('textarea'), m = raiz.querySelector('#dvM');
    ta.oninput = function () { if (!anota(f, ta.value) && ta.value.trim()) m.textContent = LLENO; else if (m.textContent) m.textContent = ''; };
    raiz.querySelector('form').onsubmit = async function (e) {
      e.preventDefault(); var t = ta.value.trim(); if (!t) { m.textContent = 'Escribí algo primero.'; ta.focus(); return; }
      if (!window.HabitatAuth.loggedIn()) { if (!anota(f, ta.value)) { m.textContent = LLENO; return; } m.innerHTML = 'Lo que escribiste queda en este dispositivo. <a href="/ingresar.html?ret=/intimidad.html">Ingresá</a> para guardarlo en tu diario.'; return; }
      var b = e.target.querySelector('button'); b.disabled = true; m.textContent = 'Guardando…';
      try { await window.CampusExtra.saveEntry({ title: T_('Devocional') + ' · ' + d.t, cita: d.r + ' (' + (d.b || 'NTV') + ')', versiculo: d.v, texto: (d.q ? d.q + '\n\n' : '') + t }); anota1(f); ta.value = ''; ta.oninput(); m.innerHTML = 'Guardado. <a href="#diario">Ver mi diario</a>'; } catch (x) { m.textContent = 'No se pudo guardar. Probá de nuevo: lo que escribiste sigue acá.'; }
      b.disabled = false;
    };
    leido(f); raiz.querySelector('[data-orar]').onclick = function () { anota1(f); if (!get('habitat:corre', null)) set('habitat:corre', { a: 'orar', c: 'solo', i: Date.now(), desde: Date.now(), ac: 0, pausa: false }); window.HabitatApp.corriendo(); };
    raiz.querySelector('[data-share]').onclick = function () { var t = d.t + '\n\n“' + d.v + '”\n' + d.r + ' (' + (d.b || 'NTV') + ')\n\n' + d.o + '\n\n' + T_('Devocional de Habitat') + ': https://deeperoom.habitat-cfm.org/#devocional'; if (navigator.share) navigator.share({ text: t }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { window.HabitatApp.toast('Devocional copiado'); }); };
  }
})();
