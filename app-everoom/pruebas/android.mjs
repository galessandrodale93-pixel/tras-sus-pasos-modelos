// Abre la app armada en un Android de prueba, con y sin internet, controla lo importante y saca capturas.
// node android.mjs <apk> <carpeta de salida>
import { execFileSync as ex } from 'child_process'; import fs from 'fs';
const [, , APK, SAL] = process.argv, P = 'org.habitatcfm.everoom', malas = [], notas = [];
const adb = (...a) => ex('adb', a, { encoding: 'utf8', maxBuffer: 6e7 }), sh = s => adb('shell', s), dor = ms => new Promise(r => setTimeout(r, ms));
const foto = n => fs.writeFileSync(`${SAL}/${n}.png`, ex('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 6e7 }));
const ok = (n, v, x = '') => { console.log((v ? 'BIEN ' : 'MAL  ') + n + (x ? ' · ' + x : '')); (v ? notas : malas).push(n + ' ' + x); };
fs.mkdirSync(SAL, { recursive: true });
async function pagina() { // la página de la app, por el canal de depuración de la versión de prueba
  for (let i = 0; i < 40; i++) { try {
    const pid = sh('pidof ' + P).trim(); adb('forward', 'tcp:9333', 'localabstract:webview_devtools_remote_' + pid);
    const L = await (await fetch('http://localhost:9333/json')).json(), t = L.find(x => x.type === 'page'); if (!t) throw 0;
    const w = new WebSocket(t.webSocketDebuggerUrl); await new Promise((a, b) => { w.onopen = a; w.onerror = b; }); let n = 0; const E = {};
    w.onmessage = m => { const d = JSON.parse(m.data); if (E[d.id]) { E[d.id](d); delete E[d.id]; } };
    return { cierra: () => w.close(), js: s => new Promise((a, b) => { const id = ++n, z = setTimeout(() => b(Error('sin respuesta: ' + s.slice(0, 60))), 20000); E[id] = d => { clearTimeout(z); d.result?.exceptionDetails ? b(Error(d.result.exceptionDetails.exception?.description || 'error')) : a(d.result?.result?.value); }; w.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: s, awaitPromise: true, returnByValue: true } })); }) };
  } catch { await dor(1000); } } throw Error('la app no abre');
}
const espera = async (g, s, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await g.js(s)) return true; } catch {} await dor(500); } return false; };
const abrir = q => sh(`am start -W -n ${P}/.Principal --ez prueba true${q ? ' --es q ' + q : ''}`), cerrar = () => sh('am force-stop ' + P), avion = si => sh('cmd connectivity airplane-mode ' + (si ? 'enable' : 'disable'));
const toca = async re => { for (let i = 0; i < 8; i++) { sh('uiautomator dump /sdcard/u.xml >/dev/null 2>&1 || true'); const x = sh('cat /sdcard/u.xml'); for (const m of x.matchAll(/<node [^>]*>/g)) { const t = /text="([^"]*)"/.exec(m[0])?.[1] + '|' + /content-desc="([^"]*)"/.exec(m[0])?.[1]; if (re.test(t)) { const b = /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(m[0]).slice(1).map(Number); sh(`input tap ${(b[0] + b[2]) >> 1} ${(b[1] + b[3]) >> 1}`); return true; } } await dor(1000); } return false; };

adb('install', '-r', APK); adb('root'); await dor(3000); adb('wait-for-device');
sh(`pm grant ${P} android.permission.POST_NOTIFICATIONS`); sh('settings put system time_12_24 24'); sh('settings put secure immersive_mode_confirmations confirmed');
// 1. primera vez, con internet
abrir(); let g = await pagina(); ok('abre con internet', await espera(g, "document.body.dataset.v==='inicio'&&!!window.EveroomApp", 60000), await g.js('location.href')); await dor(6000); foto('01-primera-vez');
await g.js("localStorage['hb-rec15']='1';localStorage['hb-sol16']='{\"pr\":1,\"bi\":1,\"ti\":1}';localStorage['hb-equipo']='1';localStorage['hb-nt']='{\"42.3.16\":\"Nota de prueba\"}';localStorage['hb-mk']='{\"42.3.16\":1}';1"); await dor(1500); g.cierra(); cerrar();
abrir(); g = await pagina(); ok('tarjeta de la app', await espera(g, "!!document.querySelector('.ea-se')")); await dor(3000); foto('02-inicio');
await dor(5000); for (let i = 0; i < 3; i++) { await g.js("window.scrollTo({top:document.querySelector('.ea-se').getBoundingClientRect().top+scrollY-90,behavior:'instant'})"); await dor(2000); } ok('la tarjeta se ve', await g.js("Math.abs(document.querySelector('.ea-se').getBoundingClientRect().top-90)<30")); foto('03-en-tu-celular');
const e1 = await g.js("EveroomApp.llamar('avisos',{on:true,hora:'07:30'})"); ok('aviso a la hora elegida', e1?.avisos?.on && e1.avisos.hora === '07:30' && e1.permiso === 'si', JSON.stringify(e1)); ok('alarma puesta en el celular', sh('dumpsys alarm').includes(P));
ok('los datos iguales salen de la app', await g.js("performance.getEntriesByType('resource').filter(x=>/v-bll/.test(x.name)).length>0&&fetch('/biblioteca/datos/v-bll.json?v='+'2701a').then(r=>r.headers.get('cache-control')==='no-store')"));
// 2. lo que no es Everoom se abre afuera; Everoom queda donde estaba. La web en vivo no se visita: le pide a este celular de prueba que demuestre que es una persona, y eso no se toca
await g.js("location.href='/intimidad.html'"); await dor(4000); ok('Deeperoom se abre afuera', !/everoom/.test(sh('dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity"'))); foto('04-afuera'); abrir(); await dor(1500);
g.cierra(); g = await pagina(); ok('y Everoom sigue donde estaba', /biblioteca/.test(await g.js('location.pathname')));
// 3. sin internet, desde cero
g.cierra(); cerrar(); avion(1); await dor(3000); abrir('42.3.16'); g = await pagina();
ok('abre sin internet en el versículo del widget', await espera(g, "document.body.dataset.v==='verso'&&/Juan 3:16/.test(document.body.innerText)")); ok('sigue la nota', /Nota de prueba/.test(await g.js("localStorage['hb-nt']"))); await dor(3500); foto('06-sin-internet-versiculo');
ok('letras propias sin internet', await g.js("document.fonts.load('20px \"Cormorant Garamond\"').then(f=>f.length>0)"));
for (const [v, n, re] of [['leer', '07-sin-internet-leer', 'Juan 3'], ['enciclopedia', '08-sin-internet-enciclopedia', 'nciclopedia'], ['atlas', '09-sin-internet-atlas', 'tlas'], ['crono', '10-sin-internet-cronologia', 'ronolog']]) { await g.js(`scrollTo(0,0);document.querySelector('#nav .mrc').click();location.hash='#${v}'`).catch(() => {}); ok('sin internet: ' + v, await espera(g, `document.body.dataset.v==='${v}'&&/${re}/.test(document.body.innerText)&&!/No pudimos traerlo/.test(document.querySelector('#vista').innerText)`, 15000)); await dor(7000); foto(n); ok('fotos sin internet: ' + v, await g.js("[...document.querySelectorAll('#vista img')].filter(x=>x.getBoundingClientRect().top<innerHeight&&x.getBoundingClientRect().left<innerWidth).every(x=>x.complete&&x.naturalWidth>0)"), await g.js("document.querySelector('#hd h1')?.innerText")); }
for (const k of ['rv1909', 'vbl', 'pdt', 'bes', 'rv1865', 'bll']) ok('Biblia guardada ' + k, await g.js(`fetch('/biblioteca/datos/${k === 'rv1909' ? k : 'v-' + k}.json').then(r=>r.json()).then(a=>a.length)`) > 1100);
// 4. a los 2 minutos se pide ingresar, también sin internet
await g.js("sessionStorage['hb-uso']=118;1"); ok('a los 2 minutos pide ingresar, sin internet', await espera(g, "document.querySelector('#lu').open&&/hace falta conexión/.test(document.querySelector('#lu').innerText)", 20000)); await dor(800); foto('11-dos-minutos-sin-internet');
avion(0); ok('vuelve la red', await espera(g, "!document.documentElement.classList.contains('ea-sin')", 60000)); ok('y pide la cuenta de siempre', await espera(g, "document.querySelector('#lu').open&&/Ingresar/.test(document.querySelector('#lu').innerText)", 20000)); await dor(800); foto('12-dos-minutos');
ok('esa pantalla tampoco muestra Google', await g.js("[...document.querySelectorAll('[data-a26=google],[data-a26=facebook]')].every(x=>getComputedStyle(x).display==='none')"));
// 5. el aviso y el widget
g.cierra(); sh('input keyevent 3'); await dor(1500); sh(`am broadcast -n ${P}/.Despertador -a aviso`); await dor(2000); sh('cmd statusbar expand-notifications'); await dor(2500); foto('13-aviso'); ok('llega el aviso', sh('dumpsys notification --noredact').includes(P)); sh('cmd statusbar collapse'); await dor(1000);
abrir(); g = await pagina(); g.js("EveroomApp.llamar('widget')").catch(() => {}); await dor(3000); foto('14-agregar-widget'); await toca(/add to home|agregar|añadir|add auto/i); await dor(3000); sh('input keyevent 3'); await dor(2500); foto('15-widget'); ok('widget puesto', /org\.habitatcfm\.everoom/.test(sh('dumpsys appwidget | grep -A3 -i "widgets:" ; dumpsys appwidget | grep -i "provider=.*everoom" | tail -2')));
// 6. los otros widgets: cómo se ven, si contestan a los toques y si la lámpara sigue lo que se hizo en la página
const hoy = new Date(), dia = n => { const d = new Date(hoy); d.setDate(d.getDate() - n); return d.toLocaleDateString('sv'); };
abrir(); g.cierra(); g = await pagina(); await espera(g, "document.body.dataset.v&&!!window.EveroomApp"); await g.js(`localStorage['hb-cam']=JSON.stringify({m:1,s:1,h:{'0.0':1},x:0,r:{},d:${JSON.stringify(Object.fromEntries([0, 1, 2, 4, 5].map(n => [dia(n), 1])))}});localStorage['hb-st']=JSON.stringify({b:44,c:8});1`); await g.js('EveroomApp.progreso();1'); await dor(1500);
ok('la lámpara recibe los días', /hb|dias/.test(sh(`cat /data/data/${P}/shared_prefs/widgets.xml`)) && sh(`cat /data/data/${P}/shared_prefs/widgets.xml`).includes(dia(1)));
ok('la lámpara sabe por dónde seguir', /leccion[^,]*0\.1/.test(sh(`cat /data/data/${P}/shared_prefs/widgets.xml`)) && /Romanos 8/.test(sh(`cat /data/data/${P}/shared_prefs/widgets.xml`)));
const muestra = async (n, v) => { sh(`am start -W -S -n ${P}/.Muestrario --es ver "${v}"`); await dor(3000); foto(n); }, tocaW = (w, que, d = '') => sh(`am broadcast -n ${P}/.Widget${w} -a org.habitatcfm.widgets.TOCA -d widget://Widget${w}/${que}/${d}`);
await muestra('20-widgets-1', 'Versiculo:370:200,Pregunta:370:290,Palabra:370:210'); await muestra('21-widgets-2', 'Lampara:370:200,Esdras:370:215,Versiculo:178:190,+Lampara:178:190');
tocaW('Pregunta', 'elige', 1); tocaW('Palabra', 'ver'); tocaW('Versiculo', 'mas', 1); await dor(1500); await muestra('22-widgets-tocados', 'Versiculo:370:200,Pregunta:370:290,Palabra:370:210');
for (const [q, j, n] of [['l', "document.body.dataset.v==='camino'", 'lecciones'], ['c44.8', "document.body.dataset.v==='leer'&&/Romanos 8/.test(document.body.innerText)", 'un capítulo'], ['e3', "!document.querySelector('#gu').hidden&&document.querySelector('#gq').value.length>5", 'una pregunta para Esdras']]) { cerrar(); abrir(q); g = await pagina(); ok('el widget abre ' + n, await espera(g, j)); await dor(3500); ok('y queda ahí', await espera(g, j, 1000)); foto('23-abre-' + q.replace('.', '-')); g.cierra(); }
sh('input keyevent 3'); await dor(1000); abrir(); g = await pagina(); g.js("EveroomApp.llamar('widget',{cual:'Pregunta'})").catch(() => {}); await dor(3000); await toca(/add to home|agregar|añadir|add auto/i); await dor(3000); g.cierra(); sh('input keyevent 3'); await dor(2500); foto('24-pregunta-en-la-pantalla');
tocaW('Pregunta', 'otra'); await dor(2500); sh('uiautomator dump /sdcard/u.xml >/dev/null 2>&1 || true'); const op = [...sh('cat /sdcard/u.xml').matchAll(/<node [^>]*resource-id="[^"]*op2"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/g)][0];
if (op) { const b = op.slice(1).map(Number); sh(`input tap ${(b[0] + b[2]) >> 1} ${(b[1] + b[3]) >> 1}`); await dor(3000); sh('uiautomator dump /sdcard/u.xml >/dev/null 2>&1 || true'); } ok('la pregunta se contesta en la pantalla de inicio', !!op && /Otra pregunta/.test(sh('cat /sdcard/u.xml'))); foto('25-pregunta-contestada');
ok('sin cierres inesperados', !/FATAL EXCEPTION/.test(sh(`logcat -d -b crash`)), sh('logcat -d -b crash | head -20'));
fs.writeFileSync(`${SAL}/resultado.txt`, `BIEN ${notas.length}\n${notas.join('\n')}\n\nMAL ${malas.length}\n${malas.join('\n')}\n`); process.exit(malas.length ? 1 : 0);
