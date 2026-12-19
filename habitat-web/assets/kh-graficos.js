/* Gráficos del panel «Juego» (Kids & Hero): columnas con escala, montaña día a día, círculos y barras con línea de referencia.
   Todo en SVG/HTML propio, sin librerías. Cada gráfico se redibuja al cambiar el ancho y muestra el número al pasar el dedo o el mouse. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var C = { g: '#2f7a4f', gold: '#c08a2e', blue: '#2f6fb3', terra: '#b4523a', grid: '#ece6da', axis: '#cfc6b4', txt: '#22302a', mut: '#5d6b64', bien: '#2f8a4a', lento: '#d9773f' };
  function el(tag, at, par) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (par) par.appendChild(e); return e; }
  function txt(par, x, y, s, at) { var t = el('text', Object.assign({ x: x, y: y }, at || {}), par); t.textContent = s; return t; }
  function num(n) { return (Number(n) || 0).toLocaleString('es-AR'); }
  function nice(mx) { if (mx <= 0) return { top: 1, step: 1 }; var e = Math.pow(10, Math.floor(Math.log10(mx))), f = mx / e, st = f <= 1.5 ? .5 : f <= 3 ? 1 : f <= 6 ? 2 : 5; st *= e; if (st < 1 && mx >= 1) st = 1; var top = Math.ceil(mx / st) * st; return { top: top, step: st }; }
  /* barra con la punta redondeada y la base recta */
  function barPath(x, y, w, h, r) { r = Math.min(r, w / 2, h); if (h <= 0) return ''; return 'M' + x + ',' + (y + h) + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + (y + h) + 'Z'; }

  /* un solo cartelito flotante para todos los gráficos */
  var tip;
  function showTip(ev, lines) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'kg-tip'; tip.setAttribute('role', 'status'); document.body.appendChild(tip); }
    tip.innerHTML = '';
    lines.forEach(function (l, i) { var d = document.createElement('div'); if (l.color) { var k = document.createElement('i'); k.style.background = l.color; d.appendChild(k); } var b = document.createElement(i === 0 && !l.color ? 'span' : 'b'); b.textContent = l.v; d.appendChild(b); if (l.t) { var s = document.createElement('span'); s.textContent = ' ' + l.t; d.appendChild(s); } tip.appendChild(d); });
    var r = ev.target.getBoundingClientRect ? ev.target.getBoundingClientRect() : null;
    var x = ev.clientX != null && ev.clientX ? ev.clientX : r ? r.left + r.width / 2 : 0, y = ev.clientY != null && ev.clientY ? ev.clientY : r ? r.top : 0;
    tip.classList.add('on');
    var w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x - w / 2)) + 'px';
    tip.style.top = Math.max(8, y - h - 14) + 'px';
  }
  function hideTip() { if (tip) tip.classList.remove('on'); }
  window.addEventListener('scroll', hideTip, { passive: true });
  function hover(node, lines) {
    node.setAttribute('tabindex', '0');
    node.addEventListener('pointermove', function (e) { showTip(e, lines()); });
    node.addEventListener('pointerdown', function (e) { showTip(e, lines()); });
    node.addEventListener('pointerleave', hideTip);
    node.addEventListener('focus', function (e) { showTip(e, lines()); });
    node.addEventListener('blur', hideTip);
  }

  /* se redibuja solo cuando cambia el ancho de la tarjeta */
  function mount(box, draw) {
    var last = 0;
    function go() { var w = Math.round(box.clientWidth) || 300; if (w === last) return; last = w; box.innerHTML = ''; draw(w); }
    go();
    if (window.ResizeObserver) new ResizeObserver(function () { go(); }).observe(box);
  }
  /* los números del gráfico, para leerlos sin pasar el mouse */
  function tabla(rows, head) {
    return '<details class="kg-tab"><summary>Ver los números</summary><table><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return i ? '<td>' + c + '</td>' : '<th>' + c + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></details>';
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* COLUMNAS: una serie, eje con escala, la más alta en dorado con su número arriba.
     o = { values, names (para el cartelito y la tabla), ticks (rótulos abajo, '' = sin rótulo), fmt, unidad, todas: mostrar el número en cada columna } */
  function cols(o) {
    var id = 'kg' + Math.random().toString(36).slice(2, 8);
    var html = '<div class="kg-box" id="' + id + '"></div>' + tabla(o.values.map(function (v, i) { return [esc(o.names[i]), esc(o.fmt(v))]; }), ['', o.unidad || 'Valor']);
    setTimeout(function () {
      var box = document.getElementById(id); if (!box) return;
      mount(box, function (W) {
        var H = o.alto || 190, L = 36, R = 6, T = 18, B = 24, pw = W - L - R, ph = H - T - B;
        var mx = Math.max.apply(null, o.values), n = nice(mx), hi = mx > 0 ? o.values.indexOf(mx) : -1;
        var svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': o.titulo || '' }, box);
        for (var t = 0; t <= n.top + 1e-9; t += n.step) {
          var y = T + ph - t / n.top * ph;
          el('line', { x1: L, x2: W - R, y1: y, y2: y, stroke: t ? C.grid : C.axis, 'stroke-width': 1 }, svg);
          txt(svg, L - 6, y + 4, o.tick ? o.tick(t) : num(t), { 'text-anchor': 'end', class: 'kg-ax' });
        }
        var band = pw / o.values.length, bw = Math.max(3, Math.min(24, band - 2));
        o.values.forEach(function (v, i) {
          var x = L + i * band + (band - bw) / 2, h = n.top ? v / n.top * ph : 0, y = T + ph - h;
          if (h > 0) el('path', { d: barPath(x, y, bw, h, 4), fill: i === hi ? C.gold : C.g }, svg);
          if (o.ticks[i]) txt(svg, L + i * band + band / 2, H - 6, o.ticks[i], { 'text-anchor': 'middle', class: 'kg-ax' });
          if ((o.todas || i === hi) && v > 0) txt(svg, L + i * band + band / 2, y - 5, o.corto ? o.corto(v) : o.fmt(v), { 'text-anchor': 'middle', class: 'kg-val' });
          var hit = el('rect', { x: L + i * band, y: T, width: band, height: ph, fill: 'transparent', class: 'kg-hit' }, svg);
          hover(hit, function () { return [{ v: o.names[i] }, { v: o.fmt(v) }]; });
        });
      });
    });
    return html;
  }

  /* MONTAÑA día a día: todos los días seguidos (los días sin juego cuentan como 0), dos series en el mismo eje */
  function area(o) {
    var id = 'kg' + Math.random().toString(36).slice(2, 8);
    var D = o.fechas; if (!D.length) return '<p class="kj-none">Todavía no hay datos.</p>';
    var m = {}; D.forEach(function (f) { m[f[0]] = f; });
    var dias = [], d = new Date(D[0][0] + 'T12:00:00Z'), fin = new Date((o.hasta || D[D.length - 1][0]) + 'T12:00:00Z');
    while (d <= fin) { dias.push(d.toISOString().slice(0, 10)); d = new Date(d.getTime() + 864e5); }
    var S = o.series.map(function (s) { return { n: s.n, c: s.c, v: dias.map(function (k) { return m[k] ? m[k][s.i] : 0; }) }; });
    var lab = function (k) { return Number(k.slice(8, 10)) + '/' + Number(k.slice(5, 7)); };
    var html = '<div class="kg-leg">' + S.map(function (s) { return '<span><i style="background:' + s.c + '"></i>' + esc(s.n) + '</span>'; }).join('') + '</div><div class="kg-box" id="' + id + '"></div>' +
      tabla(dias.map(function (k, i) { return [lab(k)].concat(S.map(function (s) { return num(s.v[i]); })); }), ['Día'].concat(S.map(function (s) { return esc(s.n); })));
    setTimeout(function () {
      var box = document.getElementById(id); if (!box) return;
      mount(box, function (W) {
        var H = 200, L = 36, R = 14, T = 14, B = 24, pw = W - L - R, ph = H - T - B;
        var mx = Math.max.apply(null, S.map(function (s) { return Math.max.apply(null, s.v); })), n = nice(mx);
        var X = function (i) { return L + (dias.length < 2 ? pw / 2 : i / (dias.length - 1) * pw); }, Y = function (v) { return T + ph - v / n.top * ph; };
        var svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': o.titulo || '' }, box);
        for (var t = 0; t <= n.top + 1e-9; t += n.step) { var y = Y(t); el('line', { x1: L, x2: W - R, y1: y, y2: y, stroke: t ? C.grid : C.axis }, svg); txt(svg, L - 6, y + 4, num(t), { 'text-anchor': 'end', class: 'kg-ax' }); }
        /* rótulos de fechas: los que entran sin pisarse, siempre el primero y el último */
        var cada = Math.max(1, Math.ceil(dias.length / Math.max(2, Math.floor(pw / 46))));
        dias.forEach(function (k, i) { if (i === 0 || i === dias.length - 1 || (i % cada === 0 && dias.length - 1 - i >= cada * .6)) txt(svg, X(i), H - 6, lab(k), { 'text-anchor': i === 0 ? 'start' : i === dias.length - 1 ? 'end' : 'middle', class: 'kg-ax' }); });
        S.forEach(function (s, si) {
          var pts = s.v.map(function (v, i) { return X(i) + ',' + Y(v); }).join(' L');
          if (si === 0) el('path', { d: 'M' + X(0) + ',' + Y(0) + ' L' + pts + ' L' + X(dias.length - 1) + ',' + Y(0) + 'Z', fill: s.c, 'fill-opacity': .12 }, svg);
          el('path', { d: 'M' + pts, fill: 'none', stroke: s.c, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
        });
        /* el pico, marcado con su número */
        var v0 = S[0].v, ip = v0.indexOf(Math.max.apply(null, v0));
        if (v0[ip] > 0) { el('circle', { cx: X(ip), cy: Y(v0[ip]), r: 4, fill: S[0].c, stroke: '#fff', 'stroke-width': 2 }, svg); txt(svg, X(ip), Y(v0[ip]) - 9, num(v0[ip]) + ' ' + (o.pico || ''), { 'text-anchor': X(ip) > W - 60 ? 'end' : X(ip) < L + 40 ? 'start' : 'middle', class: 'kg-val' }); }
        /* línea que sigue al mouse y muestra el día */
        var cross = el('line', { y1: T, y2: T + ph, stroke: C.mut, 'stroke-width': 1, opacity: 0 }, svg), dots = S.map(function (s) { return el('circle', { r: 4, fill: s.c, stroke: '#fff', 'stroke-width': 2, opacity: 0 }, svg); });
        var hit = el('rect', { x: L, y: T, width: pw, height: ph, fill: 'transparent', class: 'kg-hit' }, svg);
        function at(e) { var r = svg.getBoundingClientRect(), x = e.clientX - r.left; return Math.max(0, Math.min(dias.length - 1, Math.round((x - L) / pw * (dias.length - 1)))); }
        function mv(e) { var i = at(e); cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.setAttribute('opacity', .5); dots.forEach(function (dt, si) { dt.setAttribute('cx', X(i)); dt.setAttribute('cy', Y(S[si].v[i])); dt.setAttribute('opacity', 1); }); showTip(e, [{ v: lab(dias[i]) }].concat(S.map(function (s) { return { v: num(s.v[i]), t: s.n.toLowerCase(), color: s.c }; }))); }
        hit.addEventListener('pointermove', mv); hit.addEventListener('pointerdown', mv);
        hit.addEventListener('pointerleave', function () { cross.setAttribute('opacity', 0); dots.forEach(function (dt) { dt.setAttribute('opacity', 0); }); hideTip(); });
      });
    });
    return html;
  }

  /* CÍRCULO: partes de un total (hasta 4; lo demás va a «Otros»). Cada parte tiene su color fijo por nombre. */
  var FIJO = { Android: C.g, Windows: C.blue, iOS: C.gold, Mac: C.terra, Hero: C.gold, Kids: C.blue, 'Celular o tablet': C.g, Computadora: C.blue, Bajo: C.g, Medio: C.gold, Alto: C.blue, Personalizada: C.terra };
  var RESTO = [C.g, C.gold, C.blue, C.terra];
  function donut(o) {
    var P = o.partes.filter(function (p) { return p[1] > 0; });
    if (!P.length) return '<p class="kj-none">Todavía no hay datos.</p>';
    if (P.length > 4) { var otros = P.slice(3).reduce(function (a, p) { return a + p[1]; }, 0); P = P.slice(0, 3).concat([['Otros', otros]]); }
    var tot = P.reduce(function (a, p) { return a + p[1]; }, 0), usados = {};
    P = P.map(function (p, i) { var c = FIJO[p[0]] && !usados[FIJO[p[0]]] ? FIJO[p[0]] : RESTO.filter(function (x) { return !usados[x]; })[0] || '#9aa39e'; usados[c] = 1; return { n: p[0], v: p[1], c: c }; });
    var id = 'kg' + Math.random().toString(36).slice(2, 8), S = 150, r = 66, w = 22, cx = S / 2, cy = S / 2;
    setTimeout(function () {
      var box = document.getElementById(id); if (!box) return;
      var svg = el('svg', { width: S, height: S, viewBox: '0 0 ' + S + ' ' + S, role: 'img', 'aria-label': o.titulo || '' }, box);
      var a0 = -Math.PI / 2, gap = P.length > 1 ? .035 : 0;
      P.forEach(function (p) {
        var a = p.v / tot * Math.PI * 2, s = a0 + gap / 2, e = a0 + a - gap / 2; a0 += a;
        var seg;
        if (P.length === 1) seg = el('circle', { cx: cx, cy: cy, r: r - w / 2, fill: 'none', stroke: p.c, 'stroke-width': w }, svg);
        else {
          var ro = r, ri = r - w, big = e - s > Math.PI ? 1 : 0;
          var d = 'M' + (cx + ro * Math.cos(s)) + ',' + (cy + ro * Math.sin(s)) + ' A' + ro + ',' + ro + ' 0 ' + big + ' 1 ' + (cx + ro * Math.cos(e)) + ',' + (cy + ro * Math.sin(e)) + ' L' + (cx + ri * Math.cos(e)) + ',' + (cy + ri * Math.sin(e)) + ' A' + ri + ',' + ri + ' 0 ' + big + ' 0 ' + (cx + ri * Math.cos(s)) + ',' + (cy + ri * Math.sin(s)) + 'Z';
          seg = el('path', { d: d, fill: p.c }, svg);
        }
        seg.setAttribute('class', 'kg-seg');
        hover(seg, function () { return [{ v: p.n }, { v: num(p.v), t: (o.unidad || '') + ' · ' + Math.round(p.v / tot * 100) + '%' }]; });
      });
      txt(svg, cx, cy + 2, o.centro ? o.centro.v : num(tot), { 'text-anchor': 'middle', class: 'kg-mid' });
      txt(svg, cx, cy + 20, o.centro ? o.centro.t : (o.unidad || ''), { 'text-anchor': 'middle', class: 'kg-ax' });
    });
    return '<div class="kg-dona"><div id="' + id + '" class="kg-dbox"></div><ul>' + P.map(function (p) {
      return '<li><i style="background:' + p.c + '"></i><span>' + esc(p.n) + '</span><b>' + Math.round(p.v / tot * 100) + '%</b><small>' + num(p.v) + '</small></li>';
    }).join('') + '</ul></div>' + (o.pie ? '<p class="kg-pie">' + esc(o.pie) + '</p>' : '');
  }

  /* BARRAS ACOSTADAS: listas ordenadas, con el nombre entero arriba de cada barra.
     o = { filas: [[nombre, valor, detalle?]], fmt, max, ref: {v, t}, estado: fn(valor) → 'lento'|'justo'|'bien'|'' } */
  var EST = { lento: 'Lento', justo: 'Justo', bien: 'Bien' };
  function barras(o) {
    var F = (o.filas || []).slice();
    if (!F.length) return '<p class="kj-none">Todavía no hay datos.</p>';
    var mx = o.max || Math.max.apply(null, F.map(function (x) { return x[1]; }).concat(o.ref ? [o.ref.v * 1.25] : [])) || 1;
    var fmt = o.fmt || num;
    var ref = o.ref ? '<p class="kg-refl"><i></i>' + esc(o.ref.t) + '</p>' : '';
    return ref + '<div class="kg-bars' + (o.ref ? ' con-ref" style="--x:' + (o.ref.v / mx * 100) + '%' : '') + '">' + F.map(function (x) {
      var st = o.estado ? o.estado(x[1]) : '', p = x[1] > 0 ? Math.max(1.5, Math.min(100, x[1] / mx * 100)) : 0;
      var tt = esc(x[0]) + ': ' + esc(fmt(x[1])) + (x[2] ? ' · ' + esc(x[2]) : '');
      return '<div class="kg-r" title="' + tt + '"><span class="kg-n">' + (st ? '<em class="kg-st ' + st + '">' + EST[st] + '</em>' : '') + esc(x[0]) + (x[2] ? ' <small>' + esc(x[2]) + '</small>' : '') + '</span>' +
        '<b>' + esc(fmt(x[1])) + '</b><span class="kg-t">' + (p ? '<i class="' + st + '" style="width:' + p + '%"></i>' : '') + '</span></div>';
    }).join('') + '</div>';
  }

  window.KhGraf = { cols: cols, area: area, donut: donut, barras: barras, num: num };
})();
