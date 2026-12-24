/* Panel «Agentes del juego»: qué vieron, qué corrigieron y qué decide Gui. Lo ve solo él (lo controla /api/kh-agentes). */
(function () {
  var A = window.HabitatAuth, D = null, F = { ag: '', es: '' }, AB = {};
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var AG = {
    grafica: ['🎨', 'Gráfica', 'Recorre cada lugar en Kids y en Hero, compara las fotos y propone arreglos. Código le busca la falla antes de tocar.'],
    codigo: ['⚙️', 'Código', 'Busca trabas, cierres y lentitud, y propone arreglos. Gráfica le marca qué se vería peor antes de tocar.'],
    control: ['✅', 'Control', 'Decide con fotos y mediciones qué se acepta. Si algo empeoró, vuelve atrás.']
  };
  var ES = { visto: ['Lo vio', 'ver'], arreglando: ['En arreglo', 'ver'], corregido: ['Corregido, falta probar', 'ver'], probado: ['Corregido y probado', 'ok'], publicado: ['Publicado', 'ok'], revertido: ['Volvió atrás', 'mal'], sigue: ['Sigue abierto', 'mal'], descartado: ['Descartado', ''] };
  var CERR = ['probado', 'publicado', 'descartado'];
  var MS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function cu(f) { var d = new Date(f); return isNaN(d) ? '' : d.getDate() + ' ' + MS[d.getMonth()] + ', ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function img(u) { u = String(u || ''); return /^https:\/\/static\.wixstatic\.com\/media\/[\w.~-]+$/.test(u) ? u + '/v1/fit/w_1280,h_720,q_82,enc_auto/f.jpg' : ''; }
  async function token() { await A.api('GET', '/members/v1/members/my'); try { return JSON.parse(localStorage.getItem('habitat:mtok')).a; } catch (e) { return ''; } }
  async function api(body) {
    var r = await fetch('/api/kh-agentes', { method: body ? 'POST' : 'GET', headers: { 'x-habitat-auth': await token(), 'Content-Type': 'text/plain' }, body: body ? JSON.stringify(body) : undefined });
    var j = await r.json().catch(function () { return {}; }); if (!r.ok) { var e = new Error(j.error || 'No se pudo.'); e.status = r.status; throw e; } return j;
  }
  function toast(t) { var e = $('#ttToast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 3200); }

  function fotos(c) {
    var a = img(c.antes), d = img(c.despues); if (!a && !d) return '';
    if (a && d) return '<div class="kg-f"><img src="' + a + '" alt="Antes" loading="lazy"><img class="de" src="' + d + '" alt="Después" loading="lazy"><span class="l">Antes</span><span class="r">Después</span><input type="range" min="0" max="100" value="50" aria-label="Comparar antes y después"></div>';
    return '<div class="kg-f una"><img src="' + (a || d) + '" alt="Foto del lugar" loading="lazy"><span class="l">' + (a ? 'Así se ve' : 'Después') + '</span></div>';
  }
  function fila(t, v) { return v ? '<div><dt>' + t + '</dt><dd>' + esc(v) + '</dd></div>' : ''; }
  function caso(c, abierto) {
    var e = ES[c.estado] || [c.estado || 'Visto', ''], on = abierto || AB[c._id], esp = c.pregunta && !c.respuesta;
    return '<article class="kg-k" data-id="' + esc(c._id) + '"><button type="button" aria-expanded="' + !!on + '"><b>' + esc(c.title) + '</b><span class="kg-e ' + e[1] + '">' + esc(e[0]) + '</span><small>' + [(AG[c.agente] || ['', c.agente])[1], c.rara === 'si' ? 'prueba rara' : '', c.lugar, c.modo, cu(c.fecha), c.version ? 'versión ' + c.version : ''].filter(Boolean).map(esc).join(' · ') + '</small></button>' +
      (on ? '<div class="kg-d">' + fotos(c) + '<dl>' + fila('Qué vio', c.vio) + fila('Por qué pasaba', c.causa) + fila('El debate', c.debate) + fila('Qué hizo', c.hizo) + fila('Cómo se probó', c.prueba) + '</dl>' +
        (c.pregunta ? '<div class="kg-q"><p>' + esc(c.pregunta) + '</p>' + (esp ? '<textarea placeholder="Si querés, aclarale algo" aria-label="Nota para el agente"></textarea><div class="kg-b"><button class="tt-btn" data-r="si">Sí</button><button class="tt-btn no" data-r="no">No</button></div>' : '<span>Respondiste <b>' + (c.respuesta === 'si' ? 'sí' : 'no') + '</b>' + (c.nota ? ': ' + esc(c.nota) : '') + '</span><div class="kg-b"><button class="tt-btn no" data-r="">Cambiar la respuesta</button></div>') + '</div>' : '') + '</div>' : '') + '</article>';
  }
  function seg(id, L, v) { return '<div class="kg-seg" id="' + id + '" role="group">' + L.map(function (o) { return '<button type="button" data-v="' + o[0] + '"' + (o[0] === v ? ' class="on"' : '') + '>' + o[1] + '</button>'; }).join('') + '</div>'; }

  // las cuatro mediciones de cada ronda, siempre iguales (vienen en «numeros»): fps {lugar:[hero,kids]}, nuevos, volvieron, uso
  function nums(r) { try { return JSON.parse(r.numeros || '{}'); } catch (e) { return {}; } }
  function prom(n, i) { var V = Object.keys(n.fps || {}).map(function (k) { return +n.fps[k][i]; }).filter(function (x) { return x > 0; }); return V.length ? V.reduce(function (a, b) { return a + b; }, 0) / V.length : 0; }
  function dec(x) { return x ? (Math.round(x * 10) / 10).toString().replace('.', ',') : '–'; }
  function uso(u) { return u ? (u >= 1e6 ? dec(u / 1e6) + ' M' : Math.round(u / 1e3) + ' mil') : '–'; }
  function dif(a, b, mejorSube) { if (!a || !b) return ''; var d = Math.round((b - a) / a * 100); if (!d) return '<em>igual</em>'; return '<em class="' + ((d > 0) === mejorSube ? 'ok' : 'mal') + '">' + (d > 0 ? '+' : '') + d + '%</em>'; }
  function medidas() {
    var R = D.rondas.filter(function (r) { return r.numeros; }); if (!R.length) return '<p class="tt-empty">Las mediciones aparecen con la primera ronda, esta noche.</p>';
    var u = nums(R[0]), p = nums(R[R.length - 1]), v = R.length > 1;
    var K = function (t, val, d) { return '<div class="kg-m"><b>' + val + '</b><span>' + t + '</span>' + (d || '') + '</div>'; };
    var o = '<div class="kg-ms">' + K('cuadros por segundo en Hero', dec(prom(u, 0)), v ? dif(prom(p, 0), prom(u, 0), true) : '') + K('cuadros por segundo en Kids', dec(prom(u, 1)), v ? dif(prom(p, 1), prom(u, 1), true) : '') + K('defectos nuevos', u.nuevos == null ? '–' : u.nuevos) + K('defectos que volvieron', u.volvieron == null ? '–' : u.volvieron) + K('uso de la ronda', uso(u.uso), v ? dif(p.uso, u.uso, false) : '') + '</div>';
    var Ls = Object.keys(u.fps || {});
    if (Ls.length) o += '<div class="kg-sc"><table class="kg-t"><thead><tr><th>Lugar</th><th>Hero</th><th>Kids</th>' + (v ? '<th>Hero, 1.ª ronda</th><th>Kids, 1.ª ronda</th>' : '') + '</tr></thead><tbody>' + Ls.map(function (k) { var a = (p.fps || {})[k] || []; return '<tr><td>' + esc(k) + '</td>' + [0, 1].map(function (i) { var x = +u.fps[k][i]; return '<td class="' + (x && x < 27 ? 'mal' : '') + '">' + dec(x) + '</td>'; }).join('') + (v ? '<td>' + dec(+a[0]) + '</td><td>' + dec(+a[1]) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>';
    return o + '<p class="tt-tip">Se mide siempre igual: la PC sin placa, calidad muy baja, los mismos lugares. ' + (v ? 'Los porcentajes comparan la última ronda con la primera.' : 'Desde la segunda ronda se compara con la primera.') + '</p>';
  }

  function pinta() {
    var C = D.casos, esp = C.filter(function (c) { return c.pregunta && !c.respuesta; });
    var L = C.filter(function (c) { return esp.indexOf(c) < 0 && (!F.ag || (F.ag === 'control' ? !!c.prueba : c.agente === F.ag)) && (!F.es || (F.es === 'ab' ? CERR.indexOf(c.estado) < 0 : CERR.indexOf(c.estado) >= 0)); });
    var o = '<div class="kg-3">' + Object.keys(AG).map(function (k) {
      var g = AG[k], M = C.filter(function (c) { return k === 'control' ? !!c.prueba : c.agente === k; }), ok = M.filter(function (c) { return CERR.indexOf(c.estado) >= 0; }).length;
      return '<button type="button" class="kg-c' + (F.ag === k ? ' on' : '') + '" data-ag="' + k + '" aria-pressed="' + (F.ag === k) + '"><h2><i aria-hidden="true">' + g[0] + '</i>' + g[1] + '</h2><p>' + g[2] + '</p><div><span><b>' + M.length + '</b>' + (k === 'control' ? 'probados' : 'casos') + '</span><span><b>' + ok + '</b>' + (k === 'control' ? 'aprobados' : 'cerrados') + '</span></div></button>';
    }).join('') + '</div>';
    if (esp.length) o += '<section class="kg-s"><header><h2>Esperan tu decisión</h2></header><div class="kg-l">' + esp.map(function (c) { return caso(c, true); }).join('') + '</div></section>';
    o += '<section class="kg-s"><header><h2>Lo que vieron</h2>' + seg('agE', [['', 'Todo'], ['ab', 'Abiertos'], ['ce', 'Cerrados']], F.es) + '</header><div class="kg-l">' + (L.length ? L.map(function (c) { return caso(c); }).join('') : '<p class="tt-empty">No hay casos con este filtro.</p>') + '</div></section>';
    o += '<section class="kg-s"><header><h2>Mediciones</h2></header><div class="kg-p">' + medidas() + '</div></section>';
    o += '<section class="kg-s"><header><h2>Pedile algo a un agente</h2></header><form class="kg-p" id="agP">' + seg('agQ', [['grafica', 'Gráfica'], ['codigo', 'Código']], F.q || 'grafica') + '<textarea required maxlength="1500" placeholder="Por ejemplo: en Caná el agua de las tinajas se ve negra" aria-label="Tu pedido"></textarea><div class="kg-b"><button class="tt-btn">Dejar el pedido</button></div>' + (D.pedidos.length ? '<div>' + D.pedidos.slice(0, 8).map(function (p) { return '<div class="kg-r"><span>' + cu(p.fecha) + '</span><p>' + esc(p.vio) + ' <span>· ' + (p.estado === 'pendiente' ? 'lo toma en la próxima ronda' : 'tomado') + '</span></p></div>'; }).join('') + '</div>' : '') + '</form></section>';
    o += '<section class="kg-s"><header><h2>Rondas</h2></header><div class="kg-p">' + (D.rondas.length ? '<div>' + D.rondas.map(function (r) { return '<div class="kg-r"><b>' + cu(r.fecha) + '</b><p>' + esc(r.vio || r.title) + '</p></div>'; }).join('') + '</div>' : '<p class="tt-empty">La primera ronda es esta noche.</p>') + '</div></section>';
    var AP = D.aprendizajes.filter(function (a) { return !F.me || a.estado === F.me; }), ME = { funciono: ['Funcionó', 'ok'], fallo: ['Falló', 'mal'] };
    o += '<section class="kg-s"><header><h2>Memoria compartida</h2>' + seg('agM', [['', 'Todo'], ['funciono', 'Funcionó'], ['fallo', 'Falló']], F.me || '') + '</header><div class="kg-p">' + (AP.length ? '<div>' + AP.map(function (a) { var m = ME[a.estado] || ['Dato', '']; return '<div class="kg-r"><span class="kg-e ' + m[1] + '">' + m[0] + '</span><p><b>' + esc(a.title) + '</b>' + (a.causa ? '<br>' + esc(a.causa) : '') + '</p></div>'; }).join('') + '</div>' : '<p class="tt-empty">Nada con este filtro.</p>') + '</div></section>';
    var borr = $('#agP textarea') ? $('#agP textarea').value : ''; $('#agOut').innerHTML = o; if (borr) $('#agP textarea').value = borr;
    $$('.kg-c').forEach(function (b) { b.onclick = function () { F.ag = F.ag === b.dataset.ag ? '' : b.dataset.ag; pinta(); }; });
    $$('#agE button').forEach(function (b) { b.onclick = function () { F.es = b.dataset.v; pinta(); }; });
    $$('#agM button').forEach(function (b) { b.onclick = function () { F.me = b.dataset.v; pinta(); }; });
    $$('#agQ button').forEach(function (b) { b.onclick = function () { F.q = b.dataset.v; $$('#agQ button').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    $$('.kg-f input').forEach(function (i) { i.oninput = function () { i.parentNode.style.setProperty('--x', i.value + '%'); }; });
    $$('.kg-k').forEach(function (k) {
      var id = k.dataset.id; k.firstChild.onclick = function () { AB[id] = !AB[id]; pinta(); };
      $$('[data-r]', k).forEach(function (b) { b.onclick = async function () {
        var t = $('textarea', k); b.disabled = true;
        try { await api({ k: 'responder', id: id, respuesta: b.dataset.r, nota: t ? t.value : '' }); AB[id] = true; toast(b.dataset.r ? 'Guardado. Lo leen en la próxima ronda.' : 'Volvió a quedar pendiente.'); await carga(); }
        catch (e) { b.disabled = false; toast('No se guardó. Probá de nuevo.'); }
      }; });
    });
    $('#agP').onsubmit = async function (e) {
      e.preventDefault(); var t = $('textarea', this), b = $('.tt-btn', this); b.disabled = true;
      try { await api({ k: 'pedido', agente: F.q || 'grafica', texto: t.value }); t.value = ''; toast('Pedido guardado. Lo toma en la próxima ronda.'); await carga(); }
      catch (x) { b.disabled = false; toast(x.message); }
    };
  }
  async function carga() { D = await api(); pinta(); }
  (async function () {
    if (!A.loggedIn()) { try { sessionStorage.setItem('habitat:ret', '/agentes.html'); } catch (e) {} location.replace('/ingresar.html'); return; }
    try { await carga(); }
    catch (e) { var p = e.status === 403; $('#ttHola').textContent = p ? 'Este panel es privado' : 'No se pudo cargar el panel'; $('#ttWho').textContent = p ? 'Lo ve solamente Gui.' : 'Revisá tu conexión y recargá la página.'; $('.tt-main').innerHTML = ''; return; }
    var h = new Date().getHours(), u = D.rondas[0]; $('#ttHola').textContent = (h < 12 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches') + ', Gui';
    var n = D.casos.filter(function (c) { return c.pregunta && !c.respuesta; }).length;
    $('#ttWho').textContent = n ? (n === 1 ? 'Hay 1 decisión esperándote' : 'Hay ' + n + ' decisiones esperándote') : u ? 'Última ronda: ' + cu(u.fecha) : 'La primera ronda es esta noche';
  })();
})();
