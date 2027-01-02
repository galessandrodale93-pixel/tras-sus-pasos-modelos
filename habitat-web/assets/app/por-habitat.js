/* «Por Habitat»: cubrir en oración a los estudiantes, el equipo, los profes y todo lo que hacemos. Lo ve solo el equipo.
   dia() dibuja el motivo del día (también lo usa la página del equipo) y montar() suma la opción en Tiempo con Dios › Intercesión. */
(function () {
  var A = window.HabitatAuth, D = null, KN = 'habitat:noequipo';
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var hoyK = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }, uno = function (n) { return String(n || '').split(' ')[0]; };
  async function api(m, b) {
    await A.api('GET', '/members/v1/members/my'); var tk = ''; try { tk = JSON.parse(localStorage.getItem('habitat:mtok')).a; } catch (e) {}
    var r = await fetch('/api/oracion', { method: m, headers: { 'content-type': 'application/json', 'x-habitat-auth': tk }, body: b ? JSON.stringify(b) : undefined }), j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { var x = new Error(j.error || 'No se guardó. Probá de nuevo.'); x.status = r.status; throw x; } return j;
  }
  function dia(el, D, manda, avisa) {
    var d = D.hoy, o = d.oracion, t = D.turnos.find(function (x) { return x.fecha === hoyK(); }) || {}, mio = !!D.me.id && t.responsableId === D.me.id, L = t.oraron || [];
    el.innerHTML = '<div class="hbo"><small class="hbo-k">Hoy cubrimos en oración</small><h2 data-notr>' + esc(String(d.foco).replace(/^./, function (c) { return c.toUpperCase(); })) + '</h2><p class="hbo-r">' + (mio ? 'Hoy estás a cargo vos.' : t.responsable ? 'Hoy está a cargo <bdi data-notr>' + esc(uno(t.responsable)) + '</bdi>. Sumate cuando puedas.' : '') + '</p>' +
      '<blockquote data-notr><p>«' + esc(d.verso.texto.replace(/»$/, '')) + '»</p><cite>' + esc(d.verso.ref) + ' (NTV)</cite></blockquote>' +
      '<ol class="hbo-p">' + [['Adorá', o.adoracion], ['Agradecé', o.gratitud], ['Intercedé', o.intercesion], ['Entregá', o.entrega]].map(function (p) { return '<li><button type="button" aria-pressed="false"><b>' + p[0] + '</b><span data-notr>' + esc(p[1]) + '</span></button></li>'; }).join('') + '</ol>' +
      (D.me.id ? '<button type="button" class="hbo-b" aria-pressed="' + !!t.yaOre + '"' + (t.yaOre ? ' disabled' : '') + '>' + (t.yaOre ? 'Ya oraste hoy 🙌🏽' : 'Ya oré') + '</button>' : '') +
      '<p class="hbo-q" aria-live="polite">' + (L.length ? 'Hoy ya ' + (L.length === 1 ? 'oró ' : 'oraron ') + '<bdi data-notr>' + esc(L.map(uno).join(', ').replace(/, ([^,]*)$/, { en: ' and $1', pt: ' e $1' }[window.HAB_LANG] || ' y $1')) + '</bdi>.' : 'Todavía nadie marcó su oración de hoy.') + '</p></div>';
    el.querySelectorAll('.hbo-p button').forEach(function (b) { b.onclick = function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); }; });
    var b = el.querySelector('.hbo-b'); if (b && !t.yaOre) b.onclick = function () { b.disabled = true; manda({ op: 'ore', fecha: hoyK() }).then(function () { if (window.HabitatAnio) window.HabitatAnio.suma('or'); avisa && avisa('¡Gracias por cubrirnos! 🙌🏽'); }).catch(function (e) { b.disabled = false; if (avisa) avisa(e.message); else b.textContent = 'No se guardó. Tocá de nuevo'; }); };
  }
  function pintar(el) {
    el.innerHTML = '<div class="hbo-d"></div><section class="hbo-pe"><h3>Pedidos del equipo</h3>' + (D.pedidos.filter(function (p) { return p.estado !== 'Respondida'; }).slice(0, 6).map(function (p) { return '<div data-notr><p>' + esc(p.texto) + '</p><small>' + esc(p.title || '') + '</small></div>'; }).join('') || '<p class="hbo-q">No hay pedidos activos.</p>') + '<a class="ap-t" href="/intercesion.html#pedidos">Sumar un pedido</a><a class="ap-t" href="/intercesion.html#turnos">Ver los turnos</a></section>';
    dia(el.querySelector('.hbo-d'), D, function (op) { return api('POST', op).then(function () { return api('GET'); }).then(function (x) { D = x; pintar(el); }); });
  }
  /* T: donde va el selector · B: lo de los barrios · H: lo de Habitat */
  async function montar(T, B, H) {
    if (T.dataset.ok || !A || !A.loggedIn()) return; try { if (sessionStorage.getItem(KN)) return; } catch (e) {}
    T.dataset.ok = '1';
    try { D = await api('GET'); } catch (e) { if (e.status === 403) try { sessionStorage.setItem(KN, '1'); } catch (x) {} else T.dataset.ok = ''; return; }
    T.hidden = false; T.className = 'hbo-t'; T.innerHTML = '<button type="button" data-v="b">Por mi barrio</button><button type="button" data-v="h">Por Habitat</button>';
    var ver = function (v) { T.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === v); }); B.hidden = v === 'h'; H.hidden = v !== 'h'; if (v === 'h') pintar(H); };
    T.onclick = function (e) { var b = e.target.closest('button'); if (b) ver(b.dataset.v); }; ver('b');
  }
  window.HabitatPorHabitat = { dia: dia, montar: montar };
})();
