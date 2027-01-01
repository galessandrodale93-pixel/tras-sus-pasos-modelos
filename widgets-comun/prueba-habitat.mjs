// Abre la app de Habitat armada en un Android de prueba y controla sus widgets. node prueba-habitat.mjs <apk> <carpeta de salida>
import { execFileSync as ex } from 'child_process'; import fs from 'fs';
const [, , APK, SAL] = process.argv, P = 'org.habitatcfm.app', bien = [], mal = []; fs.mkdirSync(SAL, { recursive: true });
const sh = s => ex('adb', ['shell', s], { encoding: 'utf8', maxBuffer: 6e7 }), dor = ms => new Promise(r => setTimeout(r, ms)), foto = n => fs.writeFileSync(`${SAL}/${n}.png`, ex('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 6e7 }));
const ok = (n, v, x = '') => { console.log((v ? 'BIEN ' : 'MAL  ') + n + (x ? ' · ' + x : '')); (v ? bien : mal).push(n + ' ' + x); };
const toca = (w, q, d = '') => sh(`am broadcast -n ${P}/.Widget${w} -a org.habitatcfm.widgets.TOCA -d widget://Widget${w}/${q}/${d}`), muestra = async (n, v) => { sh(`am start -W -S -n ${P}/.Muestrario --es ver "${v}"`); await dor(3000); foto(n); }, prefs = () => sh(`cat /data/data/${P}/shared_prefs/widgets.xml 2>/dev/null || true`);
ex('adb', ['install', '-r', APK]); ex('adb', ['root']); await dor(3000); ex('adb', ['wait-for-device']); sh('settings put system time_12_24 24'); sh('settings put secure immersive_mode_confirmations confirmed');
const d = sh('dumpsys appwidget'); for (const w of ['Devocional', 'Tiempo', 'Accesos']) ok('el celular ofrece el widget ' + w, d.includes(`${P}/.Widget${w}`) || d.includes(`${P}.Widget${w}`));
await muestra('1-widgets', 'Devocional:370:235,Tiempo:370:205,Accesos:370:215');
toca('Devocional', 'ver', 1); toca('Tiempo', 'empezar', 'orar'); ok('empieza el reloj', /name="t.es" value="1"/.test(prefs())); await dor(23000); await muestra('2-tocados', 'Devocional:370:235,Tiempo:370:205,Accesos:370:215');
toca('Devocional', 'ver', 2); toca('Tiempo', 'pausa'); ok('pausa', /name="t.es" value="2"/.test(prefs())); const a = /name="t.ac" value="(\d+)"/.exec(prefs())?.[1]; ok('cuenta el tiempo', +a > 20000 && +a < 60000, a); await dor(3000); await muestra('3-pausa', 'Devocional:330:170,Tiempo:330:160,Accesos:330:150,Devocional:370:330');
toca('Tiempo', 'pausa'); toca('Tiempo', 'fin'); ok('termina', /name="t.es" value="3"/.test(prefs())); await muestra('4-terminado', 'Tiempo:370:205,Accesos:370:160');
ok('sin cierres inesperados', !/FATAL EXCEPTION/.test(sh('logcat -d -b crash')), sh('logcat -d -b crash | head -20'));
fs.writeFileSync(`${SAL}/resultado.txt`, `BIEN ${bien.length}\n${bien.join('\n')}\n\nMAL ${mal.length}\n${mal.join('\n')}\n`); process.exit(mal.length ? 1 : 0);
