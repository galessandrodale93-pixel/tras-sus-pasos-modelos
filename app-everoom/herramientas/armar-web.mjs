// Junta lo que la app lleva adentro para funcionar sin internet: la página de Everoom tal como está en habitat-web/, sus datos, fotos y letras.
// node app-everoom/herramientas/armar-web.mjs <carpeta de salida>
// Queda afuera lo muy pesado: comentarios (biblioteca/c), videos (vid), audio, las 7 versiones en otros idiomas (g/ot-*) y la guía de la Ascensión.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.join(AQUI, '..', '..'), WEB = path.join(RAIZ, 'habitat-web'), SAL = path.resolve(process.argv[2] || 'web');
if (fs.existsSync(SAL) && fs.readdirSync(SAL).length) throw Error('La carpeta de salida ya tiene algo: ' + SAL);
const copia = (de, a = de, filtro) => fs.cpSync(path.join(WEB, de), path.join(SAL, a), { recursive: true, filter: filtro });

let html = fs.readFileSync(path.join(WEB, 'biblioteca.html'), 'utf8');
const cambia = (que, por, nombre) => { if (!que.test(html)) throw Error('biblioteca.html cambió y no encuentro: ' + nombre); html = html.replace(que, por); };
cambia(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/css2[^>]*>/, '<link rel="stylesheet" href="/fuentes/fuentes.css">', 'las letras de Google');
cambia(/<link rel="icon"[^>]*>/, '<link rel="icon" href="/biblioteca/img6/logo.webp">', 'el ícono');
html = html.replace(/<link rel="preconnect"[^>]*>/g, '');
fs.mkdirSync(SAL, { recursive: true });
fs.writeFileSync(path.join(SAL, 'biblioteca.html'), html);

for (const f of ['espacios.js', 'espacios-pasos.js', 'anio.js', 'auth.js', 'app/cuenta.js']) if (fs.existsSync(path.join(WEB, 'assets', f))) copia('assets/' + f);
for (const d of ['datos', 'b', 'crono', 'img', 'img6']) copia('biblioteca/' + d);
copia('biblioteca/g', 'biblioteca/g', f => !/\/ot-\d+\.json$/.test(f));
fs.cpSync(path.join(AQUI, '..', 'fuentes'), path.join(SAL, 'fuentes'), { recursive: true });
fs.copyFileSync(path.join(AQUI, '..', 'comun', 'app.js'), path.join(SAL, 'app.js'));

// la versión de los datos: la web la pone al final de cada pedido (?v=…). Si coincide, la app usa su copia en lugar de bajarla.
const dv = html.match(/fetch\(u\+'\?v=(\w+)'\)/)?.[1]; if (!dv) throw Error('No encuentro la versión de los datos');

// el versículo del día del widget y del aviso: la misma lista y la misma cuenta que la portada de Everoom
const dia = JSON.parse(html.match(/const DIA=(\[\[.*?\]\]);/)[1]), LB = html.match(/const LB='([^']+)'/)[1].split(',');
const cuenta = html.match(/DIA\[Math\.floor\(\(Date\.now\(\)-([\de]+)\)\/864e5\)%DIA\.length\]/); if (!cuenta) throw Error('Cambió la cuenta del versículo del día');
const bll = {}; for (const [b, c, v] of JSON.parse(fs.readFileSync(path.join(WEB, 'biblioteca/datos/v-bll.json'), 'utf8'))) (bll[b] ??= [])[c] = v;
// un versículo suelto: sin el título del salmo y con las comillas cerradas
const suelto = t => { t = t.replace(/^((Al director musical|Salmo|Cántico|Canción|Oración)[^.]*\. )+/, '').replace(/[:;,]$/, '.'); const a = t.split('“').length, c = t.split('”').length; return a > c ? t + '”' : c > a ? '“' + t : t; };
const lista = dia.map(([b, c, v]) => { const t = bll[b]?.[c]?.[v - 1]; if (!t) throw Error(`Sin texto: ${b}.${c}.${v}`); return { q: `${b}.${c}.${v}`, r: `${LB[b]} ${c}:${v}`, t: suelto(t) }; });
fs.writeFileSync(path.join(SAL, 'versiculos.json'), JSON.stringify({ desfase: Number(cuenta[1]), lista }));
fs.writeFileSync(path.join(SAL, 'version.json'), JSON.stringify({ datos: dv }));
let n = 0, p = 0; const mide = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) mide(f); else { n++; p += fs.statSync(f).size; } } }; mide(SAL);
console.log(`Listo: ${n} archivos, ${(p / 1e6).toFixed(0)} MB, datos ${dv}, ${lista.length} versículos del día`);
