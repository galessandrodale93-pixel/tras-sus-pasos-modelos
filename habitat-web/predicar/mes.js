// El recorrido del año, por libros o por temas, y la hoja de cada mes para el pastor
let MV=-1,HM=null,AN9=0;
const may=s=>s[0].toUpperCase()+s.slice(1);
const enMes=(a,m)=>reco().filter(r=>+r.f.slice(0,4)===a&&(m<0||+r.f.slice(5,7)===m+1)).sort((x,y)=>x.f<y.f?-1:1);
const orden=l=>{const c={};l.forEach(x=>c[x]=(c[x]||0)+1);return Object.entries(c).sort((a,b)=>b[1]-a[1])};
const min=t=>t.replace(/^(La|El|Los|Las) /,x=>x.toLowerCase());
const cuantasP=n=>n===1?'1 prédica':n+' prédicas';
// el mes pasado, si hubo prédicas y todavía falta mirar su hoja
const lista1=()=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);const a=d.getFullYear(),m=d.getMonth();return enMes(a,m).length&&!lee('taller-hojas-1',{})[a+'-'+m]?[a,m]:null};
const avisoMes=()=>{const l=lista1();return l?`<button class="nue1" data-a="hoj" data-y="${l[0]}" data-m="${l[1]}"><b>Tu hoja de ${MES[l[1]]} está lista</b><span>Mirala y compartila con tu equipo</span></button>`:''};
// cada tema con su imagen; los que suma el predicador llevan una tapa de cuero
const foto=t=>{if(t==='La ascensión')return 'background:url(/biblioteca/ascension/6.webp) 50% 62%/cover';const z=TEM.findIndex(x=>x[0]===t),i=TEM[z]?.[2]??z;return i<0?`background:linear-gradient(150deg,${COL8[[...t].reduce((a,c)=>a+c.charCodeAt(0),0)%8]})`:`background-image:url(/predicar/img/temas.webp);background-size:500% 400%;background-position:${i%5*25}% ${Math.floor(i/5)*33.3333}%`};
const veces=n=>n===1?'1 vez':n+' veces';
const tarj=(t,n,i)=>`<button class="tj ${n?'y':''}" style="--d:${Math.min(i,10)*60}ms" data-a="tem" data-t="${E(t)}"><i style="${foto(t)}"></i><b>${E(t)}</b>${n?`<span>${veces(n)}</span>`:''}</button>`;
const GEN=['#4a3a14,#8a6b33','#3a1a14,#8a5240','#0f2f30,#3f7d76','#2c1630,#7d4757','#0f2733,#3d6b7d','#1c2a14,#5d6d40'];
// tres temas que todavía esperan, de grupos distintos; van cambiando con las semanas
const esperan=T=>{const ya=new Set(T.flatMap(r=>r.s||[])),s=Math.floor(Date.now()/6048e5),G=GRU.slice(0,9);return [0,1,2].map(k=>{const g=G[(s+k*3)%9][1].filter(t=>!ya.has(t));return g[(s+k)%(g.length||1)]}).filter(Boolean)};
const fila=r=>{const m=MES[+r.f.slice(5,7)-1];return `<button data-a="${(r.s||[]).length?'rli':'rdo'}" data-i="${r.l}" data-id="${r.id}"><i style="${foto((r.s||[])[0]||'La Palabra')}"></i><span><b>${E(r.t||'Prédica en '+L66[r.l][0])}</b><small>${+r.f.slice(8)} de ${m} · ${L66[r.l][0]}</small></span></button>`};
const PA3=[['Anotás','qué predicaste cada semana','<path d="M20 4C12 4 7 9 6 17l-2 3M6 17c6 1 12-3 14-13M9 13l5-4"/>'],['Descubrís','de qué viniste hablando y qué falta','<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>'],['Compartís','una hoja del mes con tu iglesia','<path d="M12 15V3M7.500 7.500 12 3l4.500 4.500M5 12v8h14v-8"/>']];
const tres3=()=>`<ol class="pa3">${PA3.map(x=>`<li><svg viewBox="0 0 24 24" aria-hidden="true">${x[2]}</svg><p><b>${x[0]}</b>${x[1]}</p></li>`).join('')}</ol>`;
// si en el año que empieza todavía no hay ninguna, se abre en el último que sí tiene
const recorrido=()=>{if(!AN9&&reco().length){AN9=1;const a=reco().map(r=>+r.f.slice(0,4)).filter(y=>y<=ANO);if(a.length&&!a.includes(ANO))ANO=Math.max(...a)}const T=enMes(ANO,-1),te=orden(T.flatMap(r=>r.s||[])),li=Object.fromEntries(orden(T.map(r=>L66[r.l][0]))),nl=Object.keys(li).length,ms=[...Array(12).keys()].reverse().filter(m=>enMes(ANO,m).length),otros=reco().some(r=>+r.f.slice(0,4)!==ANO);let k=0;
const gs=BIB.slice(0,5).map(g=>[g[0],g[1]]);gs.push(['Cartas y Apocalipsis',[...BIB[5][1],...BIB[6][1]]]);
return `${cabe('Lo tuyo','Tus prédicas','Anotá las que vas dando, y mirá de qué viene escuchando tu iglesia.',DIB.crono)}<div class="cx wc rcv">
${T.length?'':tres3()}<button class="b g anc" data-a="sup">Anotar una prédica</button>${avisoMes()}
${S.visto===2||lee('taller-predicas-1',[]).length?`<button class="arm0" data-a="v" data-v="mis"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4C12 4 7 9 6 17l-2 3M6 17c6 1 12-3 14-13M9 13l5-4"/></svg><span><b>Las que estás armando</b><small>${(n=>n===1?'1 prédica guardada':n+' prédicas guardadas')(lee('taller-predicas-1',[]).length+(S.visto===2?1:0))}</small></span><i>›</i></button>`:''}
${otros||ANO!==new Date().getFullYear()?`<div class="ano"><button data-a="ano" data-d="-1" aria-label="Año anterior">‹</button><b>${ANO}</b><button data-a="ano" data-d="1" aria-label="Año siguiente" ${ANO>=new Date().getFullYear()?'disabled':''}>›</button></div>`:''}
${T.length?`<section class="rq"><h2>Las que diste</h2>${ms.map(m=>{const Z=enMes(ANO,m).reverse();return `<article class="ms1"><header><h3>${may(MES[m])}</h3><button data-a="hoj" data-y="${ANO}" data-m="${m}">Hoja del mes ›</button></header><div class="pds">${Z.map(fila).join('')}</div></article>`}).join('')}</section>
${te.length?`<section class="rq"><h2>De qué hablaste</h2><div class="tjs">${te.map(([t,n],i)=>tarj(t,n,i)).join('')}</div></section>`:''}`:''}
<button class="nue1" data-a="tem" data-t="La ascensión"><b>Una serie sobre la ascensión</b><span>Cinco encuentros y un material para profundizar</span></button>
<section class="rq"><h2>${T.length?'Temas que te esperan':'¿De qué te gustaría hablar?'}</h2><div class="pds esp">${esperan(T).map(t=>`<button data-a="tem" data-t="${E(t)}"><i style="${foto(t)}"></i><span><b>${E(t)}</b><small>${TEM.find(x=>x[0]===t)[1].slice(0,2).join(' · ')}</small></span></button>`).join('')}</div><button class="b anc" data-a="tds">Ver los ${TEM.length} temas</button></section>
<section class="rq"><h2>Los libros que abriste</h2><p class="ld mir">${nl?`${nl} de 66 en ${ANO}. Tocá un grupo para ver cuáles.`:'Acá vas a ver qué partes de la Biblia fuiste predicando.'}</p>${gs.map(([g,l],w)=>{const n=l.filter(x=>li[x[0]]).length;return `<details class="lbs" style="--k:${GEN[w].split(',')[0]};--k2:${GEN[w].split(',')[1]}"><summary><b>${g}</b><small>${n} de ${l.length}</small><i><u style="width:${n/l.length*100}%"></u></i></summary><div class="b66"><div class="lib6">${l.map(x=>{const i=k++,q=li[x[0]];return `<button class="${q?'y':''}" data-a="rli" data-i="${i}"><b>${x[0]}</b><small>${q?veces(q):''}</small></button>`}).join('')}</div></div></details>`}).join('')}</section></div>`};
// lo que lleva la hoja
const datosMes=([a,m])=>{const R=enMes(a,m),te=orden(R.flatMap(r=>r.s||[])),li=orden(R.map(r=>L66[r.l][0])),fu=[];
const pa=te.map(([t])=>(TEM.find(x=>x[0]===t)||[0,[]])[1].map(p=>[p,t])).filter(x=>x.length),pl=li.map(([b])=>{const x=L66.find(z=>z[0]===b);return [[x[0]+' '+x[1],x[2]]]});
const src=[...pa,...pl];for(let k=0;k<3&&fu.length<4;k++)for(const s of src)if(s[k]&&fu.length<4&&!fu.some(f=>f[0]===s[k][0]))fu.push(s[k]);
const sg=esperan(reco())[0];return {a,m,R,te,li,fu,sig:TEM.find(t=>t[0]===sg)}};
const ORA='En Habitat, como ministerio, oramos por vos y por todos los pastores, para que la Palabra que predican no vuelva vacía y dé su fruto.';
const texMes=D=>[`*${may(MES[D.m])} ${D.a}*`,cuantasP(D.R.length),'',...D.R.map(r=>`• ${r.t||'Prédica en '+L66[r.l][0]} (${L66[r.l][0]})`),'',D.te.length?'*De qué hablamos*\n'+D.te.map(x=>x[0]).join(', ')+'\n':'','*Para seguir leyendo, uno por semana*',...D.fu.map((f,i)=>`${i+1}. ${f[0]}: ${f[1]}`)].join('\n').replace(/\n{3,}/g,'\n\n');
const hojaMes=()=>{if(!HM)return recorrido();const D=datosMes(HM),g=D.R.filter(r=>r.hizo);return `${cabe('La hoja del mes',may(MES[D.m])+' '+D.a,'Un resumen para vos y para tu iglesia. Se puede compartir.',DIB.leer,['v','data-v="rec"','Tus prédicas'])}<div class="cx wc hjv">
<article class="hm"><header><p>${cuantasP(D.R.length)}</p></header>
${D.te.length?`<section><h3>De qué hablaste</h3><div class="tjs">${D.te.map(([t,n],i)=>tarj(t,n,i)).join('')}</div></section>`:''}
<section><h3>Lo que predicaste</h3>${D.R.map(r=>`<p class="pr1"><b>${E(r.t||'Prédica en '+L66[r.l][0])}</b><span>${+r.f.slice(8)} de ${MES[D.m]} · ${L66[r.l][0]}</span></p>`).join('')}</section>
${g.length?`<section><h3>Lo que viste hacer a Dios</h3>${g.map(r=>`<p class="ci1">${E(r.hizo)}</p>`).join('')}</section>`:''}
<section><h3>Para que tu iglesia siga leyendo</h3><p class="de1">Un pasaje por semana, sobre lo que ya escucharon.</p><ol>${D.fu.map(f=>`<li><b>${f[0]}</b><span>${E(f[1])}</span></li>`).join('')}</ol></section>
${D.sig?`<section><h3>Una puerta para el mes que viene</h3><p class="pr1"><b>${D.sig[0]}</b><span>${D.sig[1].join(' · ')}</span></p></section>`:''}
<footer><img src="/predicar/img/esdras-r.webp" alt="Esdras"><p>${ORA}<cite>Isaías 55:11</cite></p></footer></article>
<div class="hba"><button class="b g" id="img1" data-a="hpn">Guardar como imagen</button><button class="b" data-a="hco">Copiar para WhatsApp</button><p>${g.length?'Lo que viste hacer a Dios queda solo para vos. La imagen y el texto llevan los temas, las prédicas y las lecturas.':'La imagen y el texto llevan los temas, las prédicas y las lecturas.'}</p></div></div>`};
// la hoja como imagen, para mandar por WhatsApp
async function pinto(D){await Promise.all(['500 60px "Cormorant Garamond"','italic 500 40px "Cormorant Garamond"','600 30px Raleway'].map(f=>document.fonts.load(f,'á').catch(()=>0)));const c=document.createElement('canvas'),g=c.getContext('2d'),W=1080,SE='"Cormorant Garamond",Georgia,serif',SA='Raleway,Arial,sans-serif';c.width=W;
const dib=pinta=>{let y=110;const tx=(s,f,co,lh,mx=6)=>{g.font=f;g.fillStyle=co;g.textAlign='center';let l='',n=0;const sal=()=>{if(pinta)g.fillText(l,W/2,y+lh*.76);y+=lh;n++};for(const p of s.split(' ')){const z=l?l+' '+p:p;if(g.measureText(z).width>W-190&&l){if(n===mx-1){l+='…';break}sal();l=p}else l=z}sal()};
const ti=s=>{y+=58;tx(s.toUpperCase(),`600 27px ${SA}`,'#d9b878',44);y+=10};
if(pinta){g.save();g.translate(W/2-60,y);g.scale(5,5);g.fillStyle='#f0a93f';g.shadowColor='rgba(255,160,60,.8)';g.shadowBlur=50;g.fill(new Path2D(FLA));g.restore()}y+=150;
tx(may(MES[D.m]),`500 130px ${SE}`,'#f6f0e4',140);tx(`${D.a} · ${cuantasP(D.R.length)}`,`500 34px ${SA}`,'#d8cfb8',50);
if(D.te.length){ti('De qué hablamos');D.te.slice(0,6).forEach(([t],i)=>tx(t,`500 ${i?58:78}px ${SE}`,i?'#f3e2ba':'#ffd995',i?68:88,2))}
ti('Las prédicas');D.R.slice(0,8).forEach(r=>{tx(r.t||'Prédica en '+L66[r.l][0],`500 48px ${SE}`,'#f6f0e4',56,2);tx(L66[r.l][0],`500 28px ${SA}`,'#c3c9bc',50)});if(D.R.length>8)tx(`y ${D.R.length-8} más`,`500 34px ${SA}`,'#e9d5a8',56);
ti('Para seguir leyendo');D.fu.forEach((f,i)=>tx(`Semana ${i+1}: ${f[0]}`,`500 46px ${SE}`,'#f3e2ba',62,2));
y+=60;tx('«Así será mi palabra que sale de mi boca: no volverá a mí vacía»',`italic 500 42px ${SE}`,'#e9d5a8',54);tx('Isaías 55:11',`600 26px ${SA}`,'#d9b878',50);y+=40;tx('PREACHEROOM',`500 40px ${SE}`,'#d9b878',60);return y+90};
const h=Math.max(1350,Math.ceil(dib(0)));c.height=h;const f=g.createLinearGradient(0,0,0,h);f.addColorStop(0,'#0a1410');f.addColorStop(.35,'#1b3a2e');f.addColorStop(1,'#0a1410');g.fillStyle=f;g.fillRect(0,0,W,h);g.strokeStyle='rgba(217,184,120,.55)';g.lineWidth=2;g.strokeRect(40,40,W-80,h-80);dib(1);return c}
// en el teléfono se abre el menú de compartir; en la compu se descarga
const DW=Promise.resolve({save:async({filename,data})=>{const f=new File([data],filename,{type:'image/png'});if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')throw e}return}const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2e4)}});window.hayImg=1;
const AM={
// por defecto, el último domingo
sup:()=>{const h=new Date();h.setDate(h.getDate()-h.getDay());abre('Anotar una prédica',forma({f:new Date(h-h.getTimezoneOffset()*6e4).toISOString().slice(0,10)}))},
hoj:d=>{HM=[+d.y,+d.m];const v=lee('taller-hojas-1',{});v[HM.join('-')]=1;pon('taller-hojas-1',v);go('hoja')},
hco:()=>copia(texMes(datosMes(HM))),
hpn:async()=>{const D=datosMes(HM),c=await pinto(D);c.toBlob(async b=>{try{const d=await DW;await d.save({filename:`${MES[D.m]}-${D.a}.png`,data:b});aviso('Lista para compartir.')}catch(e){aviso('La imagen quedó sin guardar. Podés probar otra vez.')}},'image/png')},
lis:()=>{const nu=!S.fes;go('pul',{fes:1});if(nu){window.HabitatAnio?.una('pf',S.id||Date.now());const n=lee('taller-hitos-1',0)+1;pon('taller-hitos-1',n);festeja(n)}}};
// festejos
const WM={rec:recorrido,hoja:hojaMes};
const festeja=n=>{abre('Tu prédica está lista',`<div class="ora1"><img class="es2" src="/predicar/img/esdras-s.webp" alt="Esdras te felicita"><h4>${n===1?'¡Tu primera prédica en Preacheroom!':`¡Otro sermón listo! Ya son ${n}`}</h4>${S.idea.trim()?`<p class="ide1">${E(S.idea)}</p>`:''}<p>${n===1?'Escuchaste el texto, buscaste la idea y le diste forma con tus palabras. ¡Qué alegría verte llegar hasta acá!':'Volviste al texto, y otra vez le diste forma con tus palabras. ¡Qué alegría!'}</p><button class="b g anc" data-a="cerrar">Ver mi prédica</button><button class="b anc" style="margin-top:12px" data-a="igq">Crear el devocional para mi iglesia</button><p class="hab">${ORA}</p></div>`);ho.classList.add('pop')};
const bendice=()=>abre('Que dé su fruto',`<div class="ora1"><div class="gra">${flama}</div><h4>¡Gracias por predicar!</h4><p>${ORA}</p><p class="ver1">«Así será mi palabra que sale de mi boca: no volverá a mí vacía»<cite>Isaías 55:11</cite></p><button class="b g anc" data-a="cerrar">Amén</button></div>`);
