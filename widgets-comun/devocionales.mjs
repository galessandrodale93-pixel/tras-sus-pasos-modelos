// Los devocionales de la web, para el widget de Habitat en Android. node widgets-comun/devocionales.mjs <archivo de salida>
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const A = path.dirname(fileURLToPath(import.meta.url)), w = {}; new Function('window', fs.readFileSync(path.join(A, '../habitat-web/assets/app/devocionales.js'), 'utf8'))(w);
const D = w.HabitatDevocionales, c = d => ({ t: d.t, r: d.r, v: d.v, q: d.q, o: d.o }); if (!D.c.length || !D.inicio) throw Error('Cambió devocionales.js');
fs.mkdirSync(path.dirname(process.argv[2]), { recursive: true }); fs.writeFileSync(process.argv[2], JSON.stringify({ inicio: D.inicio, c: D.c.map(c), f: Object.fromEntries(Object.entries(D.f).map(([k, d]) => [k, c(d)])) })); console.log('Listo:', D.c.length, 'devocionales');
