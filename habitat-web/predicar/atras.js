// «Atrás» del navegador o del celular, como en Everoom: primero cierra lo que está abierto encima (una ventana, Esdras, la presentación de una lección, el recorrido) y después vuelve al lugar anterior de Preacheroom, a la misma altura.
// Cada entrada del historial guarda el lugar (k8 lo identifica); c marca que había algo abierto encima, p es el lugar de antes, y la altura.
let t8=0,mudo8=0,va8=0,vu8=0,y8=0;const Y8={},DE8=['mesa','exe','her','reu','jun','rit','edi','rep','pul','dev','dvp','igl','pla'];
const CAPAS8=[['#esg',()=>sale16()],['#ape0:not([inert])',()=>cierraAp()],['#ho:not([hidden])',()=>A.cerrar()],['#gui:not(.sal0)',()=>A.gux()]];
const capa8=()=>CAPAS8.find(([s])=>document.querySelector(s))?.[1],cierra8=()=>{for(let i=0,q;i<4&&(q=capa8());i++)q()};
// el pedido de ingreso no se cierra con Atrás, y debajo no se mueve nada
const muro8=()=>document.querySelector('#hbIn[open]');
const lugar8=()=>{const d={v:S.v};let k=S.v;if(DE8.includes(S.v))d.id=S.id;if(S.v==='mesa')k+=' '+(d.paso=S.paso);if(S.v==='exe'||S.v==='her')k+=' '+(d.q=S.q);if(S.v==='cur')k+=' '+(d.cu=S.cu||0);if(S.v==='leo')k+=' '+(d.lb=S.lb);if(S.v==='hoja')k+=' '+(d.hm=HM);if(S.v==='lec')d.le=L0?.i;if(S.v==='reg')d.sig=S.sig??null;return {...d,k8:k}};
// de una entrada del historial a la pantalla: una lección que ya no está abierta vuelve a su camino, y una prédica que ya no es la abierta, a la lista
const aLugar8=d=>{let v=W8(d.v)?d.v:'home';const x={sig:d.sig??null};if(v==='lec'&&L0?.i!==d.le){v=LEC[d.le]?'cur':'apr';x.cu=LEC[d.le]?.a||0}if(DE8.includes(v)&&d.id!==S.id)v='mis';for(const k of['paso','q','cu','lb'])if(d[k]!=null)x[k]=d[k];if(d.hm)HM=d.hm;if(v==='leo'&&LEE[d.lb]&&!LTX[d.lb])leePag.n=Math.min(leyo(d.lb),LEE[d.lb].k.length-1);return {...x,v}};
const pon8=(m,d)=>{try{history[m+'State'](d,'')}catch(e){}},est8=()=>history.state?.k8?history.state:null;
const calla8=f=>{mudo8=1;f();setTimeout(()=>{if(mudo8){mudo8=0;cita8()}},900)};
const anota8=()=>{if(!va8||mudo8||muro8())return;const n=lugar8(),s=est8(),c=!!capa8(),vu=vu8;vu8=0;
 if(!s)pon8('replace',n);
 else if(s.k8===n.k8){if(!c&&s.c)return calla8(()=>history.back());pon8('replace',c&&!s.c?{...s,...n,y:y8}:{...s,...n});if(!c||s.c)return}
 else if(vu&&!s.c&&!c&&s.p===n.k8)return calla8(()=>history.back());// un «Volver» de la página es lo mismo que Atrás
 else if(s.v==='lec'&&n.v==='lec')pon8('replace',{...s,...n});// las lecciones seguidas cuentan como un solo lugar
 else if(s.c)pon8('replace',{...n,p:s.k8});
 else{pon8('replace',{...s,y:y8});pon8('push',{...n,p:s.k8})}
 if(c)pon8('push',{...history.state,c:1})};
function cita8(){clearTimeout(t8);t8=setTimeout(anota8,30)}
const sube8=y=>{const f=()=>scrollTo({top:y,behavior:'instant'});f();const T=[80,300].map(m=>setTimeout(f,m)),q=()=>T.forEach(clearTimeout);for(const e of['wheel','touchstart','keydown','pointerdown'])addEventListener(e,q,{once:true,passive:true})};
addEventListener('popstate',()=>{if(!va8)return;if(mudo8){mudo8=0;return cita8()}if(muro8())return;const d=est8(),x=capa8();
 if(!d)return cita8();// un enlace con #: lo abre web.js
 if(x){x();if(capa8())calla8(()=>history.forward());return}
 if(d.k8===lugar8().k8)return cita8();
 const l=document.getElementById('le');if(l&&L0)L0.tx=l.value;// lo escrito en la lección, por si vuelve con Adelante
 const {v,...z}=aLugar8(d);if(v!==d.v&&v===S.v)return history.back();// ese lugar ya no existe y se vería lo mismo: sigue de largo
 go(v,z);if(v!==d.v)pon8('replace',{...lugar8(),p:d.p});sube8(Y8[d.k8]??d.y??0);cita8()});
const empieza8=()=>{va8=1;history.scrollRestoration='manual';
 for(const e of['click','keydown'])addEventListener(e,q=>{y8=scrollY;if(e==='click'){const b=q.target.closest?.('button,a');vu8=!!b&&/^\s*(‹|Volver|Salir|Atrás|Inicio|Listo|Dejarlo)/.test(b.getAttribute('aria-label')||b.textContent)}},true);
 addEventListener('scroll',()=>{if(!capa8())Y8[lugar8().k8]=scrollY},{passive:true});
 addEventListener('pagehide',()=>{const s=est8();if(s&&s.k8===lugar8().k8)pon8('replace',{...s,y:scrollY})});
 new MutationObserver(cita8).observe(app,{childList:true});new MutationObserver(cita8).observe(document.body,{childList:true});new MutationObserver(cita8).observe(ho,{attributes:true,attributeFilter:['hidden']});
 const s=est8();if(s&&s.k8===lugar8().k8)sube8(s.y||0);cita8()};
