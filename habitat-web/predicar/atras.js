// «Atrás» del navegador o del celular, como en Everoom: primero cierra lo que está abierto encima (una ventana, Esdras, la presentación de una lección, el recorrido) y después vuelve al lugar anterior de Preacheroom, a la misma altura.
// Cada entrada del historial guarda el lugar (k8 lo identifica); c marca que había algo abierto encima, p es el lugar de antes, y la altura.
let t8=0,mudo8=0,va8=0,vu8=0,y8=0;const DE8=['mesa','exe','her','reu','jun','rit','edi','rep','pul','dev','dvp','igl','pla'];
// la altura de cada lugar queda en esta pestaña: así vuelve también al recargar, o si el celular cerró la página
let Y8={},sub8=0,ks8='',g8=0;try{Y8=JSON.parse(sessionStorage.getItem('pr-alto'))||{}}catch(e){}
const graba8=()=>{clearTimeout(g8);try{sessionStorage.setItem('pr-alto',JSON.stringify(Y8))}catch(e){}},mide8=()=>{if(sub8||capa8())return;Y8[lugar8().k8]=Math.round(scrollY);clearTimeout(g8);g8=setTimeout(graba8,200)};
const CAPAS8=[['#esg',()=>sale16()],['#ape0:not([inert])',()=>cierraAp()],['#ho:not([hidden])',()=>A.cerrar()],['#gui:not(.sal0)',()=>A.gux()]];
const capa8=()=>CAPAS8.find(([s])=>document.querySelector(s))?.[1],cierra8=()=>{for(let i=0,q;i<4&&(q=capa8());i++)q()};
// el pedido de ingreso no se cierra con Atrás, y debajo no se mueve nada
const muro8=()=>document.querySelector('#hbIn[open]');
const lugar8=()=>{const d={v:S.v};let k=S.v;if(DE8.includes(S.v))d.id=S.id;if(S.v==='mesa')k+=' '+(d.paso=S.paso);if(S.v==='exe'||S.v==='her')k+=' '+(d.q=S.q);if(S.v==='cur')k+=' '+(d.cu=S.cu||0);if(S.v==='leo')k+=' '+(d.lb=S.lb);if(S.v==='hoja')k+=' '+(d.hm=HM);if(S.v==='lec')d.le=L0?.i;if(S.v==='reg')d.sig=S.sig??null;return {...d,k8:k}};
// de una entrada del historial a la pantalla: una lección que ya no está abierta vuelve a su camino, y una prédica que ya no es la abierta, a la lista
const aLugar8=d=>{let v=W8(d.v)?d.v:'home';const x={sig:d.sig??null};if(v==='lec'&&L0?.i!==d.le){v=LEC[d.le]?'cur':'apr';x.cu=LEC[d.le]?.a||0}if(DE8.includes(v)&&d.id!==S.id)v='mis';for(const k of['paso','q','cu','lb'])if(d[k]!=null)x[k]=d[k];if(d.hm)HM=d.hm;if(v==='leo'&&Y8[d.k8]==null&&LEE[d.lb]&&!LTX[d.lb])leePag.n=Math.min(leyo(d.lb),LEE[d.lb].k.length-1);return {...x,v}};
const pon8=(m,d)=>{try{history[m+'State'](d,'')}catch(e){}},est8=()=>history.state?.k8?history.state:null;
const calla8=f=>{mudo8=1;f();setTimeout(()=>{if(mudo8){mudo8=0;cita8()}},900)};
const anota8=()=>{if(!va8||mudo8||muro8())return;const n=lugar8(),s=est8(),c=!!capa8(),vu=vu8;vu8=0;if((!sub8||ks8!==n.k8)&&s?.k8!==n.k8){Y8[n.k8]=Math.round(scrollY);graba8()}
 if(!s)pon8('replace',n);
 else if(s.k8===n.k8){if(!c&&s.c)return calla8(()=>history.back());pon8('replace',c&&!s.c?{...s,...n,y:y8}:{...s,...n});if(!c||s.c)return}
 else if(vu&&!s.c&&!c&&s.p===n.k8)return calla8(()=>history.back());// un «Volver» de la página es lo mismo que Atrás
 else if(s.v==='lec'&&n.v==='lec')pon8('replace',{...s,...n});// las lecciones seguidas cuentan como un solo lugar
 else if(s.c)pon8('replace',{...n,p:s.k8});
 else{pon8('replace',{...s,y:y8});pon8('push',{...n,p:s.k8})}
 if(c)pon8('push',{...history.state,c:1})};
function cita8(){clearTimeout(t8);t8=setTimeout(anota8,30)}
// vuelve a una altura: espera a que el contenido haya cargado y alcance (un libro llega por red, las letras mueven renglones) y suelta apenas la persona toca o desliza
const TOCA8=['wheel','touchmove','keydown','pointerdown'],suelta8=()=>{clearInterval(sub8);sub8=0;TOCA8.forEach(e=>removeEventListener(e,toca8,true))};
// un toque sin deslizar, mientras el libro todavía está llegando, no cancela la vuelta al renglón
const toca8=e=>{if(e.type==='pointerdown'&&S.v==='leo'&&!LTX[S.lb??16])return;suelta8()};
const sube8=y=>{suelta8();const k=ks8=lugar8().k8,t0=Date.now();let al=0,t=t0;const f=()=>{if(lugar8().k8!==k)return suelta8();const h=document.documentElement.scrollHeight,ya=S.v!=='leo'||!!LTX[S.lb??16],z=Math.min(y,h-innerHeight),w=Date.now();if(h!==al){al=h;t=w}if(ya&&Math.abs(scrollY-z)>1)scrollTo({top:z,behavior:'instant'});if(ya&&w-t>1200&&document.fonts?.status!=='loading'||w-t0>20000){suelta8();mide8()}};
 if(!y)scrollTo({top:0,behavior:'instant'});else{sub8=setInterval(f,60);TOCA8.forEach(e=>addEventListener(e,toca8,{capture:true,passive:true}));f()}};
addEventListener('popstate',()=>{if(!va8)return;if(mudo8){mudo8=0;return cita8()}if(muro8())return;const d=est8(),x=capa8();
 if(!d)return cita8();// un enlace con #: lo abre web.js
 if(x){x();if(capa8())calla8(()=>history.forward());return}
 if(d.k8===lugar8().k8)return cita8();
 const l=document.getElementById('le');if(l&&L0)L0.tx=l.value;// lo escrito en la lección, por si vuelve con Adelante
 const {v,...z}=aLugar8(d);if(v!==d.v&&v===S.v)return history.back();// ese lugar ya no existe y se vería lo mismo: sigue de largo
 go(v,z);if(v!==d.v)pon8('replace',{...lugar8(),p:d.p});sube8(Y8[d.k8]??d.y??0);cita8()});
const empieza8=()=>{va8=1;history.scrollRestoration='manual';
 for(const e of['click','keydown'])addEventListener(e,q=>{y8=scrollY;mide8();if(e==='click'){const b=q.target.closest?.('button,a');vu8=!!b&&/^\s*(‹|Volver|Salir|Atrás|Inicio|Listo|Dejarlo)/.test(b.getAttribute('aria-label')||b.textContent)}},true);
 addEventListener('scroll',mide8,{passive:true});addEventListener('pagehide',graba8);document.addEventListener('visibilitychange',()=>{if(document.hidden)graba8()});
 new MutationObserver(cita8).observe(app,{childList:true});new MutationObserver(cita8).observe(document.body,{childList:true});new MutationObserver(cita8).observe(ho,{attributes:true,attributeFilter:['hidden']});
 const s=est8(),n=lugar8();if(s){sube8(Y8[n.k8]??(s.k8===n.k8?s.y:0)??0);
  // lo que estaba abierto ya no existe (una lección, otra prédica): si el lugar de antes es este mismo, se vuelve a él; si no, lo reemplaza
  if(s.k8!==n.k8){if(s.p===n.k8)return history.back();pon8('replace',{...n,p:s.p})}}
 cita8()};
