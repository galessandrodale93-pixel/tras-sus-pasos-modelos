// Dibuja el ícono y las imágenes de las tiendas. node iconos.mjs <carpeta de node_modules con playwright-core y @sparticuz/chromium>
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), rq = createRequire(path.resolve(process.argv[2]) + '/x.js');
const { chromium } = rq('playwright-core'), sp = (await import(pathToFileURL(rq.resolve('@sparticuz/chromium')))).default;
const b = await chromium.launch({ executablePath: await sp.executablePath(), args: sp.args });
// un arco con luz y un libro abierto en el umbral: la puerta de la biblioteca
const arco = 'M-150 190V-60a150 150 0 0 1 300 0V190Z', fondo = `<rect width="1024" height="1024" fill="url(#f)"/>`;
const defs = `<defs><linearGradient id="f" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="#285245"/><stop offset=".6" stop-color="#163428"/><stop offset="1" stop-color="#0c1f18"/></linearGradient><linearGradient id="l" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#c9a25e"/><stop offset=".45" stop-color="#ecd29a"/><stop offset="1" stop-color="#fff8e6"/></linearGradient><linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fffdf7"/><stop offset="1" stop-color="#e9dcc0"/></linearGradient><linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e6c98d"/><stop offset="1" stop-color="#b8904f"/></linearGradient></defs>`;
const dibujo = `<path d="M-206 130V-60a206 206 0 0 1 412 0V130" fill="none" stroke="url(#o)" stroke-width="20" stroke-linecap="round"/><path d="${arco}" fill="url(#l)"/>
<path d="M0 262C-62 204-160 190-268 208V76C-160 58-62 76 0 138C62 76 160 58 268 76V208C160 190 62 204 0 262Z" fill="#0c1f18" opacity=".28" transform="translate(0 16)"/>
<path d="M0 250C-62 192-160 178-268 196V64C-160 46-62 64 0 126Z" fill="url(#p)"/><path d="M0 250C62 192 160 178 268 196V64C160 46 62 64 0 126Z" fill="url(#p)"/>
<path d="M0 126V250" stroke="#b8904f" stroke-width="9"/><g fill="none" stroke="#b8904f" stroke-width="8" stroke-linecap="round" opacity=".75"><path d="M-224 104C-150 94-90 106-46 134M-224 146C-150 136-90 148-46 176M224 104C150 94 90 106 46 134M224 146C150 136 90 148 46 176"/></g>`;
const mono = `<path d="M-206 130V-60a206 206 0 0 1 412 0V130" fill="none" stroke="#fff" stroke-width="26" stroke-linecap="round"/><path d="M-12 250C-70 192-160 178-268 196V64C-160 46-70 64-12 120ZM12 250C70 192 160 178 268 196V64C160 46 70 64 12 120Z" fill="#fff"/>`;
const svg = (e, c, x, y, v = 1024) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${v} ${v}" width="100%" height="100%">${defs}${c}<g transform="translate(${v / 2 + x} ${v / 2 + y}) scale(${e})">`;
const saca = async (html, w, h, a, transparente) => { const g = await b.newPage({ viewport: { width: w, height: h } }); await g.setContent(`<style>*{margin:0}body{width:${w}px;height:${h}px;overflow:hidden}svg{display:block}</style>${html}`); fs.mkdirSync(path.dirname(path.join(R, a)), { recursive: true }); await g.screenshot({ path: path.join(R, a), omitBackground: !!transparente }); await g.close(); };
const lleno = svg(1.28, fondo, 0, 4) + dibujo + '</g></svg>', frente = svg(.93, '', 0, 0) + dibujo + '</g></svg>', m = svg(.93, '', 0, 0) + mono + '</g></svg>', avi = svg(1.72, '', 0, 0) + mono + '</g></svg>';
const res = 'android/app/src/main/res/';
await saca(lleno, 1024, 1024, 'ios/Recursos/Assets.xcassets/AppIcon.appiconset/icono-1024.png');
await saca(lleno, 512, 512, 'tienda/icono-512.png');
for (const [d, n] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) await saca(`<div style="width:100%;height:100%;border-radius:22%;overflow:hidden">${lleno}</div>`, n, n, res + `mipmap-${d}/ic_launcher.png`, 1);
await saca(`<svg viewBox="0 0 1024 1024" width="100%" height="100%">${defs}${fondo}</svg>`, 432, 432, res + 'mipmap-xxxhdpi/ic_atras.png');
await saca(frente, 432, 432, res + 'drawable-xxxhdpi/ic_frente.png', 1);
await saca(m, 432, 432, res + 'drawable-xxxhdpi/ic_mono.png', 1);
for (const [d, n] of [['mdpi', 24], ['hdpi', 36], ['xhdpi', 48], ['xxhdpi', 72], ['xxxhdpi', 96]]) await saca(avi, n, n, res + `drawable-${d}/ic_aviso.png`, 1);
await saca(frente, 360, 360, 'ios/Recursos/Assets.xcassets/Marca.imageset/marca.png', 1);
await b.close();
