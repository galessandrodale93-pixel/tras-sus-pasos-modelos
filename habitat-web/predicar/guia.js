// Esdras muestra la casa: habla, va a cada espacio y la pantalla ilumina lo que cuenta. El mismo recorrido que en la Biblioteca.
let VOZ=null,GRA=0,VOL=null;
// [segundo en que empieza, qué dice, qué ilumina, a qué altura queda]. Lo largo va en dos partes, [segundo, frase]: así el texto ocupa poco y Esdras queda grande, como en la Biblioteca
const PAS=[
[0,[[0,'¡Hola! Soy Esdras. Bienvenido a Preacheroom.'],[3.75,'Vos ya tenés tu manera de predicar. Acá queremos ayudarte a potenciarla.']],null,0],
[9.55,[[9.55,'Cuando tengas un mensaje por delante, entrá por acá.'],[12.55,'Yo te acerco preguntas para mirar mejor el texto. Las palabras las ponés vos.']],['.sal h2','.sal .ld'],104],
[17.85,[[17.85,'Esta es la sección de aprendizaje.'],[20.15,'Es para crecer, aunque esta semana no prediques.']],['.apr0 .gr3'],96],
[23.97,'Exégesis, para descubrir qué dijo el texto.',['.apr0 .lb10:nth-child(1)'],96],
[27.75,'Hermenéutica, para entender qué nos dice hoy.',['.apr0 .lb10:nth-child(2)'],96],
[31.15,'Y homilética, para saber cómo decirlo. Una lección corta por día.',['.apr0 .lb10:nth-child(3)'],96],
[36.85,[[36.85,'¿Dios te mostró algo en medio de la semana?'],[39.2,'Guardalo acá, y va a estar cuando lo necesites.']],['.cdr .lib0'],70],
[42.67,[[42.67,'Y cada mes podés mirar para atrás…'],[44.95,'Qué libros abriste, qué temas diste, y cuáles te esperan.']],['.rcd h2','.rcd .pa3'],82],
[48.95,'Cuando me necesites, tocá acá. ¿Con qué empezamos?',['#ab .gb'],0]];
// Esdras filmado, en una sola toma. El clip trae arriba la imagen y abajo la silueta: se unen acá, y así flota sin fondo en cualquier teléfono, como en Everoom
const CLIP='/predicar/video/esdras-recorrido.mp4';let VID=null,TEL=null,BLO=null;
const baja1=()=>BLO??=fetch(CLIP).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>{BLO=URL.createObjectURL(new Blob([b],{type:'/predicar/video/mp4'}));if(VID&&VID.paused)VID.src=BLO;return BLO}).catch(()=>{BLO=CLIP});
const toma=()=>{if(!VID){VID=document.createElement('video');VID.playsInline=true;VID.setAttribute('playsinline','');VID.preload='auto';VID.src=typeof BLO==='string'?BLO:CLIP}return VID};
// la voz sale por el parlante aunque el teléfono esté en silencio, y siempre en un video nuevo: el que arrancó mudo a veces sigue mudo
const suena=on=>{try{if(navigator.audioSession)navigator.audioSession.type=on?'playback':'auto'}catch(e){}};
const conVoz=()=>{if(VID&&VID.mudo){VID.pause();VID.removeAttribute('src');VID.load();VID=null}const v=toma();v.muted=false;v.volume=1;suena(1);return v};
const tela=()=>{if(TEL)return TEL;const C=document.createElement('canvas');C.width=C.height=720;const g=C.getContext('webgl',{premultipliedAlpha:true,alpha:true});if(!g)return null;const S=(t,x)=>{const h=g.createShader(t);g.shaderSource(h,x);g.compileShader(h);return h},P=g.createProgram();g.attachShader(P,S(g.VERTEX_SHADER,'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}'));g.attachShader(P,S(g.FRAGMENT_SHADER,'precision mediump float;varying vec2 v;uniform sampler2D T;void main(){vec2 q=vec2(v.x,clamp(v.y,.003,.997)*.5);float a=smoothstep(.06,.94,texture2D(T,q+vec2(0.,.5)).r);gl_FragColor=vec4(texture2D(T,q).rgb*a,a);}'));g.linkProgram(P);g.useProgram(P);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);const l=g.getAttribLocation(P,'p');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);g.bindTexture(g.TEXTURE_2D,g.createTexture());for(const[a,b]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b);C.g=g;C.addEventListener('webglcontextlost',()=>{TEL=null;C.remove()});return TEL=C};
// dibuja el clip sobre la tarjeta. Esdras aparece recién con su primer cuadro, sin foto quieta antes; la foto queda solo para teléfonos que no pueden dibujar
const cine=(G,otro)=>{const F=G.querySelector('.fg');let y=0;const f=()=>{if(!G.isConnected)return;requestAnimationFrame(f);const v=otro||VID;if(!v)return;if(v.readyState<2||v.seeking||!v.currentTime)return;try{const C=tela();if(!C){if(!y){y=1;F.innerHTML='<img src="/predicar/img/esdras-s.webp" alt="Esdras">'}return}if(y&&v.paused)return;const g=C.g;g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,v);g.drawArrays(g.TRIANGLE_STRIP,0,4);if(!y||!C.isConnected){y=1;F.append(C)}}catch(e){}};f()};
const calla=()=>{if(VOZ){VOZ.pause();VOZ=null}suena(0);cancelAnimationFrame(GRA);document.getElementById('gui')?.remove();document.getElementById('luz')?.remove();document.body.classList.remove('guiado')};
// al terminar, todo vuelve a como estaba
const cierraG=()=>{const v=VOL;calla();if(v){VR=v[1];S.paso=v[2];VOL=null;S.v='home';pinta();scrollTo(0,0)}};
// baja por la portada; si el salto es largo, se funde
const vaA=(k)=>{const[,,q,al]=PAS[k],w=VOZ,y0=()=>{const e=q&&al&&document.querySelector(q[0]);return e?Math.max(0,e.getBoundingClientRect().top+scrollY-al):0},y=y0(),d=Math.abs(y-scrollY);
if(d<8)return;if(d<innerHeight*1.7&&!quietud)scrollTo({top:y,behavior:'smooth'});else{app.style.transition='opacity .22s';app.style.opacity=0;setTimeout(()=>{scrollTo(0,y0());app.style.transition='opacity .45s';app.style.opacity=''},230)}
setTimeout(()=>{if(VOZ===w&&w.k()===k&&Math.abs(y0()-scrollY)>14)scrollTo({top:y0(),behavior:quietud?'auto':'smooth'})},900)};
// la luz sigue a lo que está contando
const alumbra=(L,q)=>{const E=q?q.map(s=>document.querySelector(s)).filter(Boolean):[];if(app.style.opacity==='0'){L.style.cssText='opacity:1;transition:none;left:50%;top:-40px;width:0;height:0';return}if(!E.length){L.style.opacity=0;return}const r=E.map(e=>e.getBoundingClientRect()),ro=q[0].includes('.gb'),m=ro?5:10,x=Math.min(...r.map(a=>a.left))-m,y=Math.min(...r.map(a=>a.top))-m,X=Math.max(...r.map(a=>a.right))+m,Y=Math.max(...r.map(a=>a.bottom))+m;L.style.cssText=`opacity:1;left:${Math.max(6,x)}px;top:${y}px;width:${Math.min(innerWidth-6,X)-Math.max(6,x)}px;height:${Y-y}px;border-radius:${ro?99:24}px`};
// apenas se entra, Esdras recibe. La primera vez ofrece el recorrido; después, saluda y sigue
const KS0='taller-esdras-2';
let SAL=0;
const saluda=()=>{
document.body.insertAdjacentHTML('beforeend',`<div id="gui" class="sal0" role="dialog" aria-label="Esdras te recibe"><span class="fg"><img src="/predicar/img/esdras-s.webp" alt=""></span><div><p>¡Hola! Soy Esdras. ¿Te muestro Preacheroom? Es un minuto.</p><div class="sa0"><button class="b g" data-a="oye">Escuchar</button><button class="lk" data-a="chau0">Ahora no</button></div></div></div>`);
const G=document.getElementById('gui'),y=scrollY,baja=()=>{if(!G.isConnected){removeEventListener('scroll',baja);return}if(Math.abs(scrollY-y)>140){removeEventListener('scroll',baja);calla()}};addEventListener('scroll',baja,{passive:true});cabeE(G);
baja1()};
// en la portada, Esdras entra siempre por debajo de la frase, sin taparla. En el recorrido tiene un solo tamaño, como en la Biblioteca: el más grande que entra en todos los pasos. Solo el saludo es más grande
const cabeE=G=>{const im=G.querySelector('.fg'),pon0=(lu,to,fj)=>{const vi=fj||Math.max(.46,Math.min(.68,lu/300)),co=1-vi,w=Math.min(to,lu/vi);im.style.cssText=lu<64?'visibility:hidden':`width:${w}px;left:50%;right:auto;margin:0 0 ${-co*w-2}px ${-w/2}px;clip-path:inset(0 0 ${co*100}% 0)`},
f=()=>{if(!G.isConnected){removeEventListener('resize',f);return}
const gr=innerWidth>999,fo=G.classList.contains('sal0'),s0=S.v==='home'&&document.querySelector('.po .sub0'),fr=s0?s0.getBoundingClientRect().bottom+scrollY:innerHeight*.4;
if(fo)return pon0(G.offsetTop-fr-4,gr?430:350);
const k=VOZ?.k?.()??0,ch=G.classList.contains('chi');if(ch&&gr){im.style.cssText='';return}
// dónde va a quedar la tarjeta, sin esperar a que termine de moverse
G.style.transition='none';const al=G.classList.contains('alta');G.classList.remove('alta');const c0=G.offsetTop;G.classList.add('alta');const c1=G.offsetTop;G.classList.toggle('alta',al);G.offsetTop;G.style.transition='';
if(k<1)return pon0(c0-fr-4,gr?500:450);
let lu=c1-fr-8,mio=k===PAS.length-1?lu:0;if(!gr)PAS.forEach((p,i)=>{if(!p[3])return;const q=p[2].map(x=>document.querySelector(x)?.getBoundingClientRect()).filter(Boolean);if(!q.length)return;const l=c0-(p[3]+Math.max(...q.map(a=>a.bottom))-q[0].top+10);lu=Math.min(lu,l);if(i===k)mio=l});
// arriba de la cabeza el video trae aire: ese aire puede pisar el borde de lo iluminado. Se lo ve hasta la cintura
if(gr)return pon0(lu,500);// el tamaño es siempre el mismo; donde sobra lugar, asoma más
const w=Math.min(430,Math.max(168,lu+26)/.54),vi=Math.max(.54,Math.min(.7,(mio+26)/w));pon0(w*vi,430,vi)};f();addEventListener('resize',f);G.cabe=f;document.fonts?.ready.then(f)};
document.addEventListener('click',e=>{const G=document.querySelector('#gui.sal0');if(G&&!G.contains(e.target)&&!e.target.closest('[data-a]')){pon(KS0,1);calla()}});
// el que ya lo conoce ve solo un globito sobre la cara de Esdras, que se va solo. Como en la Biblioteca
const vuelve=()=>{const h=new Date().getHours();document.getElementById('glo')?.remove();document.body.insertAdjacentHTML('beforeend',`<div id="glo" role="status"><p data-a="glo0">${h<6||h>19?'¡Buenas noches':h<13?'¡Buen día':'¡Buenas tardes'}! Qué bueno verte de nuevo.</p><button data-a="glo1" aria-label="Cerrar saludo">×</button></div>`);const G=document.getElementById('glo'),y=scrollY,f=()=>{if(!G.isConnected||S.v!=='home'||Math.abs(scrollY-y)>60)ya()},ya=()=>{removeEventListener('scroll',f);G.classList.add('va');setTimeout(()=>G.remove(),350)};addEventListener('scroll',f,{passive:true});setTimeout(ya,8000);document.addEventListener('click',()=>setTimeout(()=>{if(S.v!=='home'||!ho.hidden||document.getElementById('gui'))ya()}),{once:true})};
const recibe=()=>{const bj=S.v==='home'&&!lee(KS0,0)&&baja1();return setTimeout(async()=>{SAL=lee(KS0,0);if(!SAL)await Promise.race([bj,new Promise(r=>setTimeout(r,7000))]);if(S.v!=='home'||document.getElementById('gui')||scrollY>140)return;SAL?vuelve():AG.oye(1)},900)};
const AG={
oye:d=>{const solo=d===1;calla();if(!solo)pon(KS0,1);VOL=[S.v,VR,S.paso];let k=-1;document.body.classList.add('guiado');if(S.v!=='home'){S.v='home';pinta()}document.querySelectorAll('.rv').forEach(e=>{e.style.transition='none';e.classList.remove('no')});
document.body.insertAdjacentHTML('beforeend',`<div id="luz"></div><div id="gui" role="dialog" aria-label="Esdras te muestra Preacheroom"><span class="fg"></span><div><p aria-live="polite"></p><div class="gb0"><button class="vz0" data-a="voz0"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/></svg>Tocá para escucharme</button><button data-a="gua">Atrás</button><span>${PAS.map(()=>'<i></i>').join('')}</span><button data-a="gup">Pausar</button><button data-a="gux">Saltear</button></div></div></div>`);
const G=document.getElementById('gui'),L=document.getElementById('luz');cine(G);
const une=v=>{v.loop=false;
v.onended=()=>setTimeout(()=>{if(VOZ===v)cierraG()},1200);v.onerror=()=>{cierraG();aviso('La voz no se pudo cargar. Probá otra vez en un ratito.')};
v.ir=n=>{v.currentTime=PAS[Math.max(0,n)][0]+.02};v.k=()=>k;return v};
const paso=()=>{const v=VOZ;if(!v||!G.isConnected)return;const t=v.currentTime;let n=0;PAS.forEach((p,i)=>{if(t>=p[0])n=i});const f=PAS[n][1],fr=typeof f==='string'?f:(f.findLast(x=>t>=x[0])||f[0])[1],pe=G.querySelector('p');if(pe.textContent!==fr){pe.textContent=fr;pe.classList.remove('nu');pe.offsetWidth;pe.classList.add('nu')}if(n!==k){k=n;const p=PAS[n];G.querySelectorAll('span i').forEach((e,i)=>e.className=i<=n?'y':'');G.querySelector('[data-a=gua]').disabled=!n;G.classList.toggle('chi',!!p[3]||n>0&&innerWidth>999);G.classList.toggle('alta',n===PAS.length-1);vaA(n);G.cabe?G.cabe():cabeE(G)}alumbra(L,PAS[k][2]);GRA=requestAnimationFrame(paso)};
const v=VOZ=une(conVoz());try{v.currentTime=0}catch(e){}
// si el teléfono todavía no deja sonar, Esdras arranca igual, con el texto. El primer toque, en cualquier lado, le da la voz
const da=e=>{if(!G.isConnected||!G.classList.contains('mudo'))return sa();if(e&&e.target.closest?.('.gb0 button:not(.vz0)'))return;const w=VOZ,t=k>0?PAS[k][0]+.02:0;w.onended=w.onerror=null;w.mudo=1;w.pause();const n=VOZ=une(conVoz());try{n.currentTime=t}catch(e){}n.play().then(()=>{G.classList.remove('mudo');pon(KS0,1);G.querySelector('[data-a=gup]').textContent='Pausar';G.cabe?.();sa()}).catch(()=>{if(VOZ===n&&G.isConnected){n.muted=true;n.mudo=1;suena(0);n.play().catch(()=>{})}})},sa=()=>['touchend','click','keydown'].forEach(x=>document.removeEventListener(x,da,true));
v.play().then(()=>{pon(KS0,1);paso()}).catch(()=>{if(VOZ!==v)return;if(!solo)return cierraG();v.muted=true;v.mudo=1;suena(0);v.play().then(()=>{if(VOZ!==v)return;G.classList.add('mudo');paso();['touchend','click','keydown'].forEach(x=>document.addEventListener(x,da,true))}).catch(()=>{if(VOZ!==v)return;calla();VOL=null;saluda()})})},
voz0:()=>{},
glo1:()=>document.getElementById('glo')?.remove(),glo0:()=>{AG.glo1();document.querySelector('#ab .gb')?.click()},
chau0:()=>{pon(KS0,1);calla()},
gua:()=>VOZ?.ir(VOZ.k()-1),
gup:(d,b)=>{if(!VOZ)return;if(VOZ.paused){VOZ.play();b.textContent='Pausar'}else{VOZ.pause();b.textContent='Seguir'}},
gux:()=>{pon(KS0,1);cierraG()}};
