// El devocional para la iglesia de quien predica: sus datos una sola vez, una página propia con los días y la plantilla con el QR. Nada de esto nombra a Habitat.
const KI='taller-iglesia-1',CIG={verde:['#10251d','#2c5a4d','Verde'],bordo:['#3a1519','#7a3238','Bordó'],azul:['#0f2438','#2f5c80','Azul'],marron:['#35230f','#7a5a26','Marrón'],violeta:['#241f3a','#564a86','Violeta'],petroleo:['#0e2f30','#2c7470','Petróleo']};
const FIG={cel:['Para WhatsApp',1080,1350],pan:['Para la pantalla',1920,1080],a4:['Para imprimir',1654,2339]};
let FMT='cel',HOJ={},PUB=null;
const igle=()=>{const p=lee(KP,{});return {iglesia:p.iglesia||'',lugar:'',reunion:'',contacto:'',color:'verde',logo:'',...lee(KI,{})}};
const titD=()=>{if((S.dti||'').trim())return S.dti.trim();const i=S.idea.trim(),t=S.tema.trim();return i&&i.length<=80?i.replace(/\.$/,''):t&&t.length<=80?t.replace(/\.$/,''):refP(S.pj)};
const conIgl=async(m,b)=>{await HabitatAuth.api('GET','/members/v1/members/my');const t=JSON.parse(localStorage.getItem('habitat:mtok')||'{}').a,r=await fetch('/api/devocional-iglesia',{method:m,headers:{'Content-Type':'application/json','x-habitat-auth':t||''},body:b?JSON.stringify(b):undefined});if(!r.ok)throw Error(r.status);return r.json()};
const hue=x=>{let h=5381;for(const c of x)h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)};
const linkD=()=>location.origin+'/d/'+S.pb.id;
// guarda la página. Si nada cambió, sigue la misma; si algo cambió, el QR que ya imprimió sirve igual
async function publica(){const I=igle(),b={iglesia:I.iglesia.trim(),lugar:I.lugar,reunion:I.reunion,contacto:I.contacto,color:I.color,logo:I.logo,titulo:titD(),pasaje:refP(S.pj),dias:dias().map(d=>({d:d.d,t:d.t,r:refV(d.v-1),v:plano(d.v-1),x:d.x||'',q:d.q||'',s:d.s||''}))},h=hue(JSON.stringify(b)),de=S.id;
 if(S.pb&&S.pb.h===h)return;const r=await conIgl('POST',{...b,id:S.pb?.id});if(S.id===de){S.pb={id:r.id,h};save()}}
const carga=s=>new Promise((o,n)=>{const e=document.createElement('script');e.src=s;e.onload=o;e.onerror=n;document.head.append(e)});
const foto9=u=>new Promise(o=>{if(!u)return o(null);const i=new Image();i.onload=()=>o(i);i.onerror=()=>o(null);i.src=u});
async function plantilla(k){const [,W,H]=FIG[k],I=igle(),D=dias(),lg=await foto9(I.logo),C=CIG[I.color]||CIG.verde;if(!window.QRGen)await carga('/assets/app/qr.js');
 await Promise.all(['500 60px "Cormorant Garamond"','600 60px "Cormorant Garamond"','600 30px Raleway','500 30px Raleway'].map(f=>document.fonts.load(f,'á').catch(()=>0)));
 const c=document.createElement('canvas'),g=c.getContext('2d'),SE='"Cormorant Garamond",Georgia,serif',SA='Raleway,Arial,sans-serif',an=k==='pan',u=an?1:W/1080;c.width=W;c.height=H;
 const qr=(QRGen.default||QRGen.qrcode)(0,'M');qr.addData(linkD());qr.make();
 const Q=an?600:(k==='a4'?500:430)*u,qx=an?W-150-Q:(W-Q)/2;
 // texto que entra siempre: baja el tamaño hasta que quepa en sus renglones
 const mide=(t,f,z,mw,mx,fijo)=>{for(;;z*=.94){g.font=f(z);const L=[];let l='',ok=1;for(const p of t.split(' ')){const n=l?l+' '+p:p;if(g.measureText(n).width>mw&&l){L.push(l);l=p}else l=n;if(g.measureText(l).width>mw)ok=0}L.push(l);if(ok&&L.length<=mx||z<16){if(L.length>1&&!fijo){let m=mw,b=L;for(let i=0;i<14;i++){m*=.95;const r=mide(t,f,z,m,mx,1);if(r.z!==z||r.L.length!==L.length)break;b=r.L}return{L:b,z,f}}return{L,z,f}}}};
 const mw=an?W-Q-150*2-110:W-190*u,B=[],mas=(t,f,z,co,lh,ar,mx=2)=>{if(!t)return;const m=mide(t,f,z*u,mw,mx);B.push({...m,co,al:m.z*lh,ar:ar*u,h:m.L.length*m.z*lh})};
 if(lg){const s=Math.min(210*u/lg.width,(an?130:120)*u/lg.height);B.push({lg,w:lg.width*s,h:lg.height*s,ar:0})}
 const X=an?1.12:1;
 mas(I.iglesia.trim(),z=>`500 ${z}px ${SE}`,66*X,'#f6f0e4',1.08,lg?24:0);
 mas(`Devocional de ${D.length} ${D.length===1?'día':'días'}`.toUpperCase(),z=>`600 ${z}px ${SA}`,28*X,'#ecd09a',1.3,an?46:30,1);
 mas(titD(),z=>`600 ${z}px ${SE}`,(k==='a4'?104:92)*X,'#ffe9c2',1.03,14,3);
 if(titD()!==refP(S.pj))mas(refP(S.pj),z=>`500 ${z}px ${SA}`,32*X,'#e4dcc8',1.3,16,1);
 if(!an)B.push({qr:1,h:Q,ar:(k==='a4'?64:42)*u});
 const ape='Apuntá la cámara del teléfono y empezá hoy';if(!an)mas(ape,z=>`600 ${z}px ${SA}`,32,'#f6f0e4',1.3,26,1);
 [I.reunion,I.lugar,I.contacto].map(x=>(x||'').trim()).filter(Boolean).forEach((x,i)=>mas(x,z=>`500 ${z}px ${SA}`,27*X,'#d8cfb8',1.4,i?0:an?46:k==='a4'?52:30,1));
 let T=B.reduce((a,b)=>a+b.h+b.ar,0);const cabe9=H-150*u,e=Math.min(1,cabe9/T);let y=(H-T*e)/2;
 const f=g.createRadialGradient(W*(an?.76:.5),H*(an?.5:.12),0,W*(an?.76:.5),H*(an?.5:.12),Math.max(W,H)*.85);f.addColorStop(0,C[1]);f.addColorStop(1,C[0]);g.fillStyle=f;g.fillRect(0,0,W,H);
 // luz que sale del QR
 let cy=an?H/2:y,ya=0;if(!an)for(const b of B){ya+=b.ar*e;if(b.qr){cy=y+ya+b.h*e/2;break}ya+=b.h*e}g.save();g.strokeStyle='#ecd09a';g.lineWidth=1.6*u;for(let i=0;i<9;i++){g.globalAlpha=.2-i*.019;g.beginPath();g.arc(an?qx+Q/2:W/2,cy,Q*(.78+i*.17),0,7);g.stroke()}g.restore();
 g.strokeStyle='rgba(236,208,154,.6)';g.lineWidth=2.5*u;g.strokeRect(36*u,36*u,W-72*u,H-72*u);
 const cod=(x,y0,s)=>{const n=qr.getModuleCount(),m=Math.floor(s/(n+8)),o=(s-m*n)/2;g.save();g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=40*u;g.shadowOffsetY=14*u;g.fillStyle='#fffdf8';g.beginPath();g.roundRect?g.roundRect(x,y0,s,s,30*u):g.rect(x,y0,s,s);g.fill();g.restore();g.fillStyle='#0b1712';for(let r=0;r<n;r++)for(let q=0;q<n;q++)if(qr.isDark(r,q))g.fillRect(Math.round(x+o)+q*m,Math.round(y0+o)+r*m,m,m)};
 const x0=150;g.textBaseline='alphabetic';g.textAlign=an?'left':'center';
 for(const b of B){y+=b.ar*e;if(b.lg){const w=b.w*e,h=b.h*e,x=an?x0:(W-w)/2,p=14*u*e;g.fillStyle='#fffdf8';g.beginPath();g.roundRect?g.roundRect(x-p,y-p,w+2*p,h+2*p,18*u):g.rect(x-p,y-p,w+2*p,h+2*p);g.fill();g.drawImage(b.lg,x,y,w,h)}else if(b.qr)cod((W-b.h*e)/2,y,b.h*e);else{g.font=b.f(b.z*e);g.fillStyle=b.co;b.L.forEach((l,i)=>g.fillText(l,an?x0:W/2,y+(i*b.al+b.al*.76)*e))}y+=b.h*e}
 if(an){cod(qx,(H-Q)/2-30,Q);g.textAlign='center';const m=mide(ape,z=>`600 ${z}px ${SA}`,30,Q+60,1);g.font=m.f(m.z);g.fillStyle='#f6f0e4';g.fillText(m.L[0],qx+Q/2,(H+Q)/2+34)}
 return c}
const blob9=(c,t,q)=>new Promise(o=>c.toBlob(o,t,q));
// la hoja A4 como PDF, lista para la imprenta o la impresora de casa
async function pdf9(c){const j=new Uint8Array(await(await blob9(c,'image/jpeg',.94)).arrayBuffer()),P=[],X=[];let n=0;const en=new TextEncoder(),a=s=>{const b=typeof s==='string'?en.encode(s):s;P.push(b);n+=b.length},ob=(s,b)=>{X.push(n);a(`${X.length} 0 obj\n${s}`);if(b){a('\nstream\n');a(b);a('\nendstream')}a('\nendobj\n')},cu=en.encode('q 595.28 0 0 841.89 0 0 cm /I Do Q');
 a('%PDF-1.4\n');ob('<</Type/Catalog/Pages 2 0 R>>');ob('<</Type/Pages/Kids[3 0 R]/Count 1>>');ob('<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>');ob(`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>`,j);ob(`<</Length ${cu.length}>>`,cu);
 const x=n;a(`xref\n0 ${X.length+1}\n0000000000 65535 f \n${X.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${X.length+1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);return new Blob(P,{type:'application/pdf'})}
const puedeE=()=>{try{return matchMedia('(pointer:coarse)').matches&&!!navigator.canShare?.({files:[new File(['a'],'a.png',{type:'image/png'})]})}catch(e){return false}},esI=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
// en el iPhone la foto llega a Fotos desde el menú de compartir; en el resto se descarga directo
const saca9=async(b,n,en)=>{const f=new File([b],n,{type:b.type});if((en||esI)&&puedeE()){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')throw e}return}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2e4)};
async function muestra(){const v=$('#ploj');if(!v)return;try{PUB??=publica();await PUB;PUB=null}catch(e){PUB=null;if(S.v!=='pla')return;v.className='ploj mal9';v.innerHTML=e.message==='401'?'<p>Tu sesión se cerró. Ingresá otra vez y seguimos.</p><button class="b g" data-a="igc">Ingresar</button>':e.message==='429'?'<p>Llegaste al máximo de devocionales abiertos. Cerrá alguno de una prédica anterior y probá de nuevo.</p>':'<p>No pudimos guardarlo. Fijate tu conexión y probá de nuevo.</p><button class="b g" data-a="igr">Probar de nuevo</button>';return}
 if(S.v!=='pla')return;const k=FMT,h=S.pb.h+k;try{const o=HOJ.h===h?HOJ:{h};if(!o.c){o.c=await plantilla(k);o.b=k==='a4'?await pdf9(o.c):await blob9(o.c,'image/png');o.u=URL.createObjectURL(k==='a4'?await blob9(o.c,'image/jpeg',.9):o.b);if(HOJ.u)URL.revokeObjectURL(HOJ.u);HOJ=o}if(FMT!==k||S.v!=='pla')return;const d=$('#ploj');d.className='ploj ya';const im=new Image();im.alt=`Plantilla de ${igle().iglesia}: ${titD()}, con el código QR`;im.src=o.u;d.replaceChildren(im);$('#plb').hidden=false;const a=$('#plv');a.href=linkD()}catch(e){console.warn(e);$('#ploj').innerHTML='<p>La plantilla quedó sin dibujar. Probá de nuevo.</p><button class="b g" data-a="igr">Probar de nuevo</button>'}}
const cardI=()=>`<div class="hon"><h3>Para tu iglesia</h3><p>Tu prédica se vuelve un devocional para toda la semana, con el nombre de tu iglesia y un QR para que tu gente lo lea en el teléfono.</p><div class="row"><button class="b g" data-a="igq">${S.pb?'Ver mi plantilla con QR':'Crear la plantilla con QR'}</button><button class="b" data-a="dd" data-i="0" data-v="dev">Ver los días</button></div></div>`;
const faltan=()=>dias().filter(x=>!(x.x||'').trim()).map(x=>x.d.toLowerCase());
const WI={
igl:()=>{const I=igle(),c=(k,t,ph,ac='off',mx=110)=>`<label class="lb" for="i-${k}">${t}</label><input id="i-${k}" name="${k}" maxlength="${mx}" autocomplete="${ac}" value="${E(I[k])}" placeholder="${ph}">`,f=faltan();
 if(conCta()){if(!lee(KI,null))conIgl('GET').then(r=>{if(r.iglesia&&!lee(KI,null)){pon(KI,r.iglesia);if(S.v==='igl')quieto()}}).catch(()=>{});let q=0;try{q=sessionStorage.getItem('pr-igl');sessionStorage.removeItem('pr-igl')}catch(e){}if(q&&I.iglesia.trim())setTimeout(()=>go('pla'))}
 return `<div class="w"><button class="lk" data-a="v" data-v="pul">Volver</button><h2 style="margin-top:8px">Tu iglesia</h2><p>Completalo una sola vez. Con esto armamos la plantilla y la página que abre el QR.</p>
<form id="ig" novalidate>${c('iglesia','Nombre de tu iglesia','','organization',90)}<label class="lb" for="i-titulo">Título del devocional</label><input id="i-titulo" name="titulo" maxlength="100" value="${E(titD())}">
<p class="lb">Logo <span class="opc9">opcional</span></p><div class="lgo">${I.logo?`<img src="${I.logo}" alt="El logo de tu iglesia">`:''}<label class="b" for="i-logo">${I.logo?'Cambiar el logo':'Subir el logo'}</label><input id="i-logo" type="file" accept="image/*">${I.logo?'<button type="button" class="b" data-a="igl0">Sacarlo</button>':''}</div>
<p class="lb">Color</p><div class="col9" role="group" aria-label="Color">${Object.entries(CIG).map(([k,x])=>`<button type="button" data-a="igk" data-c="${k}" aria-pressed="${I.color===k}" aria-label="${x[2]}" style="background:linear-gradient(150deg,${x[1]},${x[0]})"></button>`).join('')}</div>
${c('reunion','Cuándo se reúnen <span class="opc9">opcional</span>','Domingos, 10:30 h')}${c('lugar','Dirección <span class="opc9">opcional</span>','Calle, número y ciudad')}${c('contacto','Instagram o teléfono <span class="opc9">opcional</span>','@tuiglesia','off',80)}
${f.length?`<div class="ap"><p>Todavía falta tu reflexión en: ${f.join(', ')}. Podés crear la plantilla igual y completarla después: el QR sigue siendo el mismo.</p><div class="ch"><button type="button" style="background:#fff" data-a="dd" data-i="0" data-v="dev">Completar los días</button></div></div>`:''}
<p id="ie" role="alert" class="er9" hidden></p><div class="row"><button class="b g anc">Crear mi plantilla</button></div></form></div>`},
pla:()=>{setTimeout(muestra);return `<div class="w"><button class="lk" data-a="v" data-v="pul">Volver</button><h2 style="margin-top:8px">Tu plantilla</h2><p>Tu gente apunta la cámara al código y se le abre el devocional de la semana.</p><div class="ch" role="group" aria-label="Formato">${Object.entries(FIG).map(([k,x])=>`<button data-a="igf" data-f9="${k}" aria-pressed="${FMT===k}">${x[0]}</button>`).join('')}</div>
<div id="ploj" class="ploj" style="aspect-ratio:${FIG[FMT][1]}/${FIG[FMT][2]}"><p role="status">Armando tu plantilla…</p></div>
<div id="plb" hidden><div class="row"><button class="b g anc" data-a="igs">${FMT==='a4'?'Descargar el PDF':'Descargar la foto'}</button></div><div class="row">${puedeE()?`<button class="b" data-a="igs" data-en="1">${FMT==='a4'?'Enviar el PDF':'Enviar la foto'}</button>`:''}<a class="b" id="plv" target="_blank" rel="noopener">Ver lo que abre el QR</a></div>
<div class="hon"><h3>¿Querés cambiar algo?</h3><p>El QR sigue siendo el mismo, también en lo que ya imprimiste.</p><div class="row"><button class="b" data-a="dd" data-i="0" data-v="dev">Los días</button><button class="b" data-a="v" data-v="igl">Los datos de mi iglesia</button><button class="b" data-a="igx">Cerrar este devocional</button></div></div></div></div>`}};
const entraI=()=>{const f=S.v==='igl';save();try{sessionStorage.setItem('pr-igl','1')}catch(e){}abre('Un último paso',`<p style="margin-top:14px">Ingresá a tu cuenta para guardar el devocional. Así el QR funciona siempre, y podés cambiarlo cuando quieras. Es gratis.</p>${botCta()}`);if(!f)S.v='igl'};
const AI={
igq:()=>{if(!ho.hidden)A.cerrar();if(!S.pj){aviso('Elegí primero el pasaje de tu prédica.');return}go(conCta()&&igle().iglesia.trim()&&lee(KI,null)?'pla':'igl')},
igk:(d,b)=>{pon(KI,{...igle(),color:d.c});b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))},
igl0:()=>{pon(KI,{...igle(),logo:''});quieto()},
igf:d=>{FMT=d.f9;quieto()},igr:()=>quieto(),igc:()=>{S.v='igl';entraI()},
igs:async d=>{if(!HOJ.b)return;try{await saca9(HOJ.b,`devocional-${refP(S.pj).normalize('NFD').replace(/[^a-zA-Z0-9]+/g,'-').toLowerCase()}.${FMT==='a4'?'pdf':'png'}`,d.en)}catch(e){aviso('Quedó sin guardar. Podés probar otra vez.')}},
igx:()=>abre('Cerrar este devocional','<p style="margin-top:14px">La página se borra y el QR deja de funcionar, también en lo que ya imprimiste. Tu prédica y tus días quedan guardados acá.</p><div class="row"><button class="b" data-a="igy">Sí, cerrarlo</button><button class="b g" data-a="cerrar">Dejarlo abierto</button></div>'),
igy:async(d,b)=>{b.disabled=true;try{await conIgl('DELETE',{id:S.pb?.id});S.pb=null;HOJ={};save();if(!ho.hidden)A.cerrar();go('pul');aviso('Listo, ese QR ya está cerrado.')}catch(e){b.disabled=false;aviso('No pudimos cerrarlo. Fijate tu conexión y probá de nuevo.')}}};
document.addEventListener('input',e=>{const t=e.target;if(t.form?.id!=='ig'||t.type==='file')return;if(t.name==='titulo'){S.dti=t.value;save()}else pon(KI,{...igle(),[t.name]:t.value})});
document.addEventListener('change',async e=>{const t=e.target;if(t.id!=='i-logo'||!t.files[0])return;const u=URL.createObjectURL(t.files[0]),i=await foto9(u);URL.revokeObjectURL(u);if(!i||!i.width){aviso('No pudimos abrir esa imagen. Probá con un PNG o un JPG.');return}
 let r='';for(const [m,ty,q] of [[420,'image/png'],[280,'image/png'],[420,'image/jpeg',.86],[280,'image/jpeg',.8]]){const s=Math.min(1,m/Math.max(i.width,i.height)),c=document.createElement('canvas'),g=c.getContext('2d');c.width=Math.max(1,Math.round(i.width*s));c.height=Math.max(1,Math.round(i.height*s));if(ty==='image/jpeg'){g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)}g.drawImage(i,0,0,c.width,c.height);r=c.toDataURL(ty,q);if(r.length<=120000)break}
 if(r.length>140000){aviso('Ese logo es muy pesado. Probá con otro.');return}pon(KI,{...igle(),logo:r});if(S.v==='igl')quieto()});
document.addEventListener('submit',e=>{if(e.target.id!=='ig')return;e.preventDefault();if(!igle().iglesia.trim()){const r=$('#ie');r.textContent='Falta el nombre de tu iglesia.';r.hidden=false;$('#i-iglesia').focus();return}pon(KI,igle());conCta()?go('pla'):entraI()});
