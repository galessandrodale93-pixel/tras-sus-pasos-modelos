// Abre Intimidad con un tiempo del widget y controla que se sume una vez, con la dirección limpia. Uso: node tiempo.mjs <carpeta habitat-web> <tiempo.js nuevo>
import http from 'http';import fs from 'fs';import path from 'path';import {createRequire} from 'module';
const R=createRequire(process.cwd()+'/x.js'),{chromium}=R('playwright-core'),m=await import(R.resolve('@sparticuz/chromium')),sp=m.default.default||m.default;
const [web,nuevo]=process.argv.slice(2),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
const s=http.createServer((q,r)=>{const u=new URL(q.url,'http://x').pathname,f=u.endsWith('/assets/app/tiempo.js')?nuevo:path.join(web,path.normalize(u));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end('{}')}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(8123);
const b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args}),p=await b.newPage({viewport:{width:390,height:844}});let mal=0;const c=(n,v,x='')=>{if(!v)mal++;console.log(v?'BIEN':'MAL',n,x)};
await p.route('**/*',r=>r.request().url().startsWith('http://localhost:8123')?r.continue():r.abort());
const ver=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('habitat:tiempos')||'[]')),ini=Date.now()-900000,ir=async(t)=>{await p.goto('http://localhost:8123/intimidad.html?app=1&tiempo='+t+'#tiempo');await p.waitForTimeout(900)};
await ir(`orar.${ini}.754`);let L=await ver();c('suma el tiempo',L.length===1&&L[0].a==='orar'&&L[0].s===754&&L[0].i===ini,JSON.stringify(L));c('limpia la dirección',!p.url().includes('tiempo='),p.url());await p.screenshot({path:'/tmp/tiempo.png'});
await ir(`orar.${ini}.754`);c('repetido no suma dos veces',(await ver()).length===1);
for(const t of ['robar.'+ini+'.754','orar.'+(ini-9*864e5)+'.754','orar.'+(ini+9e6)+'.754','orar.'+ini+'x.5','orar.'+(ini+1)+'.3']){await ir(t)}c('lo inválido, viejo o futuro no suma',(await ver()).length===1);
await ir(`leer.${ini-5e6}.1300`);L=await ver();c('segundo tiempo suma',L.length===2);console.log('texto:',(await p.evaluate(()=>document.body.innerText)).match(/.*(Hoy|hoy).*/g)?.slice(0,4));
await b.close();s.close();process.exit(mal?1:0);
