/* Stickers propios de Habitat (dibujados para la app). */
(function () {
  var F = 'Cormorant Garamond,Georgia,serif', V = '#10251d', D = '#b8904f', O = '#e9c987', C = '#f6f0e4', M = '#1c7a72', R = '#c4674f';
  var s = function (b) { return '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">' + b + '</svg>'; };
  var tx = function (t, y, z, c) { return '<text x="100" y="' + y + '" text-anchor="middle" font-family="' + F + '" font-size="' + z + '" font-style="italic" font-weight="600" fill="' + c + '">' + t + '</text>'; };
  var disco = function (c, b) { return s('<circle cx="100" cy="100" r="92" fill="#fff"/><circle cx="100" cy="100" r="85" fill="' + c + '"/>' + b); };
  var cinta = function (c, b) { return s('<rect x="8" y="46" width="184" height="108" rx="30" fill="#fff"/><rect x="15" y="53" width="170" height="94" rx="24" fill="' + c + '"/>' + b); };
  var llama = '<path d="M100 40c8 26 38 38 38 74a38 38 0 0 1-76 0c0-20 12-30 18-42 4 8 8 12 12 14 2-18 2-32 8-46z" fill="' + D + '"/><path d="M100 90c4 14 18 20 18 38a18 18 0 0 1-36 0c0-14 14-22 18-38z" fill="' + O + '"/>';
  window.HabitatStickers = [
    ['amen', 'Amén', cinta(V, tx('¡Amén!', 115, 56, O))],
    ['llama', 'Fuego', disco(V, llama)],
    ['orando', 'Orando por vos', disco(M, '<path d="M100 48c-6 0-9 8-11 22l-6 44-22 20 14 22 24-16 1-92zM100 48c6 0 9 8 11 22l6 44 22 20-14 22-24-16-1-92z" fill="' + C + '"/>' + '<path d="M62 62 50 52M138 62l12-10M100 34V20" stroke="' + O + '" stroke-width="7" stroke-linecap="round"/>')],
    ['orandotxt', 'Estoy orando', cinta(M, tx('Estoy orando', 96, 33, '#fff') + tx('por vos', 130, 33, '#fff'))],
    ['gloria', 'Gloria a Dios', cinta(D, tx('Gloria', 97, 42, '#fff') + tx('a Dios', 134, 36, '#fff'))],
    ['paloma', 'Paz', disco('#9fc4d3', '<path d="M46 108c26 4 38-8 46-30 4-12 16-24 32-22 10 1 14 8 14 14l16 6-16 6c-2 34-26 58-62 58l-22 12 4-18c-8-6-12-14-12-26z" fill="#fff"/><path d="M84 106c16 2 30-6 36-22" stroke="#9fc4d3" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="126" cy="70" r="4" fill="' + V + '"/>')],
    ['corazon', 'Con amor', disco(C, '<path d="M100 150C56 120 46 98 46 82a27 27 0 0 1 54-6 27 27 0 0 1 54 6c0 16-10 38-54 68z" fill="' + R + '"/><path d="M62 82a12 12 0 0 1 12-12" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>')],
    ['corona', 'Digno es', disco(M, '<path d="M48 132 40 72l32 24 28-44 28 44 32-24-8 60z" fill="' + O + '"/><rect x="48" y="138" width="104" height="14" rx="6" fill="' + D + '"/><circle cx="100" cy="112" r="8" fill="' + R + '"/>')],
    ['bendicion', 'Dios te bendiga', cinta(C, tx('Dios te', 97, 40, V) + tx('bendiga', 134, 40, D))],
    ['lampara', 'Tu Palabra', disco(V, '<path d="M50 112h84c12 0 18-8 22-20l8 4c-6 30-28 44-52 44H88c-22 0-36-12-38-28z" fill="' + D + '"/><rect x="78" y="138" width="44" height="12" rx="5" fill="' + D + '"/><path d="M158 46c4 14 16 18 16 32a15 15 0 0 1-30 0c0-12 12-18 14-32z" fill="' + O + '"/>')],
    ['maranata', 'Maranata', cinta(V, tx('Maranata', 112, 43, O) + '<path d="M40 128h120" stroke="' + D + '" stroke-width="3"/>')],
    ['abrazo', 'Un abrazo', cinta(R, tx('Un abrazo', 113, 42, '#fff'))],
    ['buendia', 'Buen día', disco(O, '<circle cx="100" cy="96" r="30" fill="#fff"/><path d="M100 46V30M100 162v-16M50 96H34M166 96h-16M65 61 54 50M146 142l-11-11M135 61l11-11M54 142l11-11" stroke="#fff" stroke-width="8" stroke-linecap="round"/>' + tx('Buen día', 104, 18, V))],
    ['cantando', 'Adoremos', disco(D, '<path d="M84 134V62l62-12v70" stroke="#fff" stroke-width="9" fill="none" stroke-linejoin="round"/><ellipse cx="70" cy="136" rx="17" ry="13" fill="#fff"/><ellipse cx="132" cy="122" rx="17" ry="13" fill="#fff"/><path d="m84 82 62-12" stroke="#fff" stroke-width="9"/>')]
  ];
  window.HabitatSticker = function (id) { var x = window.HabitatStickers.filter(function (k) { return k[0] === id; })[0]; return x ? '<span class="stk" role="img" aria-label="Sticker: ' + x[1] + '">' + x[2] + '</span>' : 'Sticker'; };
})();
