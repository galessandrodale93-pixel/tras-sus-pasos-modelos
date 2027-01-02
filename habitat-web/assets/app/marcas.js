/* Marcas de la Biblia: subrayar con colores y guardar versículos para orar. Privado; cuenta.js lo guarda en la cuenta de cada uno:
   «habitat:subrayados» = { "libro.capítulo.versículo": { k: color 1 a 4, t: texto, d: fecha } }
   «habitat:pororar» = [ { id, ref, t, b, c, n, d, r: fecha en que Dios respondió } ] */
(function () {
  var KS = 'habitat:subrayados', KO = 'habitat:pororar', COL = ['', 'Dorado', 'Verde', 'Celeste', 'Rosa'];
  var FL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21c-4-1.500-6-4-6-7.500C6 9 12 3 12 3s6 6 6 10.500c0 3.500-2 6-6 7.500z"/></svg>';
  var get = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  var varios = function (k) { var v = get(k, []); return Array.isArray(v) ? v.filter(function (x) { return x && typeof x === 'object'; }) : []; };
  var set = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var href = function (b, c, n) { return '/biblia.html?b=' + b + '&c=' + c + '&n=' + n; };
  var LLENO = 'No hay más lugar para guardar en este aparato';
  var tt; function aviso(t) { var e = document.getElementById('mkT'); if (!e) { e = document.createElement('div'); e.id = 'mkT'; e.className = 'mk-t'; e.setAttribute('role', 'status'); document.body.appendChild(e); } e.textContent = t; e.offsetWidth; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { e.classList.remove('on'); }, 2400); }

  var M = window.HabitatMarcas = {};
  /* ---------- en Intimidad › Orar hoy ---------- */
  M.seccion = function () {
    var L = varios(KO), v = L.filter(function (x) { return !x.r; }), r = L.filter(function (x) { return x.r; });
    var it = function (x) { return '<div class="mk-o' + (x.r ? ' ok' : '') + '"><blockquote data-notr>' + esc(x.t) + '</blockquote><a data-notr href="' + href(x.b, x.c, x.n) + '">' + esc(x.ref) + '</a><div><button type="button" data-mr="' + esc(x.id) + '">' + (x.r ? 'Volver a orar' : 'Dios respondió') + '</button><button type="button" data-mq="' + esc(x.id) + '">Quitar</button></div></div>'; };
    return '<section class="or-s"><h3>Tus versículos para orar</h3>' + (v.length ? v.map(it).join('') : '<p>' + (r.length ? 'Marcá otro versículo en la Biblia para seguir orando.' : 'En la Biblia, tocá un versículo y elegí «Para orar». Te queda guardado acá.') + '</p><a class="mk-ir" href="/biblia.html">Abrir la Biblia</a>') + (r.length ? '<details class="mk-d"><summary>Oraciones respondidas (' + r.length + ')</summary>' + r.map(it).join('') + '</details>' : '') + '</section>';
  };
  M.activar = function (el, listo) {
    el.querySelectorAll('[data-mr]').forEach(function (b) { b.onclick = function () { var L = varios(KO); L.forEach(function (x) { if (x.id === b.dataset.mr) x.r = x.r ? 0 : Date.now(); }); set(KO, L); document.dispatchEvent(new CustomEvent('habitat:hecho')); listo(); }; });
    el.querySelectorAll('[data-mq]').forEach(function (b) { b.onclick = function () { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = '¿Seguro?'; return; } set(KO, varios(KO).filter(function (x) { return x.id !== b.dataset.mq; })); listo(); }; });
  };

  /* ---------- en la Biblia ---------- */
  M.biblia = function (B) {
    var bar = null, side = document.getElementById('bS');
    var clave = function (n) { return B.st.b + '.' + B.st.c + '.' + n; }, txt = function (n) { return document.querySelector('.vs[data-n="' + n + '"]').textContent.replace(/^\d+/, '').trim(); };
    function pintar() {
      var S = get(KS, {}), O = {}; varios(KO).forEach(function (x) { if (!x.r && x.b === B.st.b && x.c === B.st.c) (x.ns || [x.n]).forEach(function (n) { O[n] = 1; }); });
      document.querySelectorAll('.vs').forEach(function (e) { var m = S[clave(e.dataset.n)]; e.dataset.k = m ? m.k : ''; var f = e.querySelector('.mk-f'); if (O[e.dataset.n] && !f) { f = document.createElement('i'); f.className = 'mk-f'; f.title = 'Guardado para orar'; f.innerHTML = FL; e.querySelector('sup').after(f); } else if (!O[e.dataset.n] && f) f.remove(); });
    }
    function barra(on) {
      side.classList.remove('abre'); document.documentElement.classList.toggle('mk-on', on);
      if (!on) { if (bar) { bar.remove(); bar = null; } return; }
      if (!bar) { bar = document.createElement('div'); bar.className = 'mk-b'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Qué hacer con el versículo'); document.body.appendChild(bar); bar.addEventListener('click', clic); }
      var ns = B.sel(), S = get(KS, {}), ks = ns.map(function (n) { var m = S[clave(n)]; return m ? m.k : 0; }), k = ks.every(function (x) { return x === ks[0]; }) ? ks[0] : 0;
      bar.innerHTML = '<div class="mk-r"><b>' + esc(B.ref().replace(/ \(.*\)$/, '')) + '</b><button type="button" data-x aria-label="Cerrar">✕</button></div><div class="mk-c">' + [1, 2, 3, 4].map(function (i) { return '<button type="button" data-k="' + i + '" aria-pressed="' + (k === i) + '" aria-label="Subrayar en ' + COL[i].toLowerCase() + '"></button>'; }).join('') + '<button type="button" class="nk" data-k="0"' + (ks.some(Boolean) ? '' : ' disabled') + '>Borrar</button></div><div class="mk-a"><button type="button" data-o>' + FL + 'Para orar</button><button type="button" data-d><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l1-4L16.500 4.500l3 3L9 18z"/><path d="M14 7l3 3"/></svg>Mi diario</button><button type="button" data-s><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.500 12 3.500l4 4"/><path d="M6 11.500H5v9h14v-9h-1"/></svg>Compartir</button></div>';
      // que la barra no tape lo que tocó
      var ult = document.querySelector('.vs[data-n="' + ns[ns.length - 1] + '"]').getBoundingClientRect(), tapa = ult.bottom - (innerHeight - bar.offsetHeight - 40); if (tapa > 0) window.scrollBy({ top: Math.min(tapa, ult.top - 130), behavior: 'smooth' });
    }
    function clic(e) {
      var b = e.target.closest('button'); if (!b) return; var d = b.dataset, ns = B.sel(), t = ns.map(txt).join(' ');
      if ('x' in d) B.limpiar();
      else if (d.k != null) { var S = get(KS, {}), k = +d.k; if (b.getAttribute('aria-pressed') === 'true') k = 0; ns.forEach(function (n) { if (k) S[clave(n)] = { k: k, t: txt(n), d: Date.now(), l: B.libro() }; else delete S[clave(n)]; }); if (!set(KS, S)) aviso(LLENO); B.limpiar(); pintar(); }
      else if ('o' in d) { var L = varios(KO), r = B.ref(); if (L.some(function (x) { return !x.r && x.ref === r; })) aviso('Ya lo tenés para orar'); else { L.unshift({ id: 'o' + Date.now(), ref: r, t: t, b: B.st.b, c: B.st.c, n: ns[0], ns: ns, d: Date.now() }); aviso(set(KO, L) ? 'Lo vas a encontrar en Deeperoom › Intercesión 🙏' : LLENO); } B.limpiar(); pintar(); }
      else if ('d' in d) { bar.remove(); bar = null; side.classList.add('abre'); document.getElementById('bR').focus(); }
      else if ('s' in d) { var m = '“' + t + '”\n' + B.ref(); if (navigator.share) navigator.share({ text: m }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(m).then(function () { aviso('Copiado'); }); }
    }
    function lista() {
      var S = get(KS, {}), O = varios(KO).filter(function (x) { return !x.r; }), ver = 0, m = document.createElement('div'); m.className = 'mk-m'; document.body.appendChild(m);
      var K = Object.keys(S).map(function (k) { var p = k.split('.').map(Number); return { b: p[0], c: p[1], n: p[2], m: S[k] }; });
      function dib() {
        var L = ver === 5 ? O.map(function (x) { return { b: x.b, c: x.c, n: x.n, r: x.ref.replace(/ \(.*\)$/, ''), t: x.t, k: 0 }; }) : K.filter(function (x) { return !ver || x.m.k === ver; }).sort(function (a, b) { return a.b - b.b || a.c - b.c || a.n - b.n; }).map(function (x) { return { b: x.b, c: x.c, n: x.n, r: (x.m.l || '') + ' ' + x.c + ':' + x.n, t: x.m.t, k: x.m.k }; });
        m.innerHTML = '<div class="mk-h" role="dialog" aria-modal="true" aria-label="Mis marcas"><div class="mk-r"><h2>Mis marcas</h2><button type="button" data-x aria-label="Cerrar">✕</button></div><div class="mk-c">' + '<button type="button" class="nk" data-v="0" aria-pressed="' + !ver + '">Todas</button>' + [1, 2, 3, 4].map(function (i) { return '<button type="button" data-k="' + i + '" data-v="' + i + '" aria-pressed="' + (ver === i) + '" aria-label="Ver en ' + COL[i].toLowerCase() + '"></button>'; }).join('') + '<button type="button" class="nk" data-v="5" aria-pressed="' + (ver === 5) + '">Para orar</button></div><div class="mk-l">' + (L.length ? L.map(function (x) { return '<button type="button" data-g="' + x.b + '.' + x.c + '.' + x.n + '" data-notr><b>' + esc(x.r) + '</b><span' + (x.k ? ' data-k="' + x.k + '"' : '') + '>' + esc(x.t) + '</span></button>'; }).join('') : '<p>' + (ver === 5 ? 'Todavía no marcaste versículos para orar.' : 'Tocá un versículo y elegí un color para subrayarlo.') + '</p>') + '<p data-cuenta class="cu"></p></div></div>'; if (window.HabitatCuenta) window.HabitatCuenta.pintar();
      }
      dib(); m.onclick = function (e) { if (e.target === m) return m.remove(); var b = e.target.closest('button'); if (!b) return; if ('x' in b.dataset) m.remove(); else if (b.dataset.v) { ver = +b.dataset.v; dib(); } else if (b.dataset.g) { var p = b.dataset.g.split('.').map(Number); m.remove(); B.ir(p[0], p[1], p[2]); } };
      m.addEventListener('keydown', function (e) { if (e.key === 'Escape') m.remove(); }); m.querySelector('[data-x]').focus();
    }
    var bt = document.getElementById('mkB'); bt.hidden = false; bt.onclick = lista;
    return { pintar: pintar, barra: barra };
  };
})();
