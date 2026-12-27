// Esdras abre cada lección con una frase suya, como en los estudios de la Biblioteca
// por lección: [altura del encuadre, [[segundo, frase]…]]
const APE={
0:[35,[[0, "Yo era escriba."], [1.45, "Iba letra por letra, despacio."], [4.36, "Así aprendí que el texto habla, cuando uno le da tiempo."], [8.6, "¿Probamos?"]]],
22:[24,[[0, "Hay un relato que ya leíste mil veces."], [2.89, "Hoy te propongo leerlo como si fuera la primera."], [6.03, "Te va a sorprender lo que estaba ahí, esperándote."]]],
1:[30,[[0, "Cuando algo te importa mucho, lo decís más de una vez."], [3.73, "Los autores de la Biblia también."], [5.76, "Vamos a buscar esas palabras…"], [7.91, "y prestale atención a una, bien cortita."]]],
2:[48,[[0, "Imaginate que te llega una carta que era para tu vecino."], [3.55, "Primero querrías saber quién la mandó, y qué estaba pasando en su casa."], [8.22, "Con la Biblia empezamos igual."]]],
10:[28,[[0, "Escuchar media conversación es peligroso."], [2.93, "Uno entiende cualquier cosa."], [5.0, "Hoy vas a mirar un versículo famosísimo, con toda su charla alrededor."]]],
23:[36,[[0, "Una moneda, un pozo, un manto en el camino."], [3.83, "Para ellos era lo de todos los días."], [6.74, "Para nosotros, es un tesoro por descubrir."], [10.23, "¿Me acompañás?"]]],
24:[40,[[0, "Respirá tranquilo."], [1.7, "Hoy te presento unas palabras de mi idioma, como quien presenta a viejos amigos."], [6.73, "Con conocerlas un poquito, ya vas a leer distinto."]]],
25:[24,[[0, "Si te digo «vela»,"], [1.96, "¿pensás en un barco, o en una luz sobre la mesa?"], [5.29, "Depende de lo que venga después."], [7.27, "Con las palabras de la Biblia pasa lo mismo."]]],
26:[40,[[0, "Traducir es cruzar un río con algo valioso en las manos."], [4.15, "Cada uno cruza por donde mejor puede."], [6.53, "Hoy vamos a mirar varios cruces, y a ver qué trajo cada uno."]]],
27:[26,[[0, "Una casa se entiende mejor cuando ves los planos."], [3.3, "Los salmos y los relatos también tienen los suyos."], [6.63, "Hoy aprendés a encontrarlos… y a ver qué pusieron en el centro."]]],
28:[34,[[0, "Pablo piensa en voz alta, y piensa rápido."], [3.3, "El secreto es caminarle al lado, paso a paso."], [7.12, "Fijate en las palabras que unen una idea con la otra."]]],
29:[20,[[0, "El que cuenta una historia siempre elige."], [2.91, "¿Por qué dirá que era de noche?"], [4.72, "¿Por qué nombra justo a ese?"], [6.77, "Hoy vas a leer como quien sigue pistas."]]]
};
let VA=null,FA=0;
// el clip se baja entero antes de sonar, como en la Biblioteca: arranca parejo y anda igual en iPhone. El próximo se va bajando mientras se mira el camino
const BAP={},bajaAp=k=>BAP[k]??=fetch(`/predicar/video/l${k}.mp4`).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>URL.createObjectURL(new Blob([b],{type:'/predicar/video/mp4'}))).catch(()=>`/predicar/video/l${k}.mp4`);
const proxAp=()=>{const i=sigue();if(i>=0&&hayAp(i))bajaAp(LEC[i].k)};
const hayAp=i=>{const l=LEC[i];return l&&!l.r&&APE[l.k]&&!hecha(l.k)};
const cierraAp=()=>{const v=VA;VA=null;suena(0);cancelAnimationFrame(FA);v?.pause();const D=document.getElementById('ape0');if(D){D.classList.add('sa');D.inert=true;setTimeout(()=>D.remove(),500)}document.body.classList.remove('conape')};
const abreAp=i=>{const l=LEC[i],a=APE[l.k];document.getElementById('ape0')?.remove();VA?.pause();
document.body.classList.add('conape');
document.body.insertAdjacentHTML('beforeend',`<div id="ape0" role="dialog" aria-modal="true" aria-label="${E(l.t)}"><img class="fo" src="/predicar/img/ap/l${l.k}.webp" alt="" style="object-position:${a[0]}% 50%"><div class="gr"></div><div class="ti"><small>${EJE[l.a][3][l.q][0]}</small><h2>${l.t}</h2></div><span class="es fg"></span><div class="su"><p tabindex="-1" aria-live="polite"></p><div class="ba"><i></i></div></div><button class="x" data-a="apx">Saltear</button><button class="b g go" data-a="apg" hidden>Escuchar a Esdras</button></div>`);
const D=document.getElementById('ape0'),P=D.querySelector('.su p'),B=D.querySelector('.ba i'),G=D.querySelector('.go'),v=VA=document.createElement('video');v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.muted=false;suena(1);v.load();let k=-1;cine(D,v);P.focus({preventScroll:true});
const di=n=>{k=n;P.textContent=a[1][n][1];P.classList.remove('nu');P.offsetWidth;P.classList.add('nu')};
const paso=()=>{if(VA!==v)return;const t=v.currentTime,n=a[1].findLastIndex(x=>t>=x[0]);if(n>=0&&n!==k)di(n);B.style.width=(v.duration?t/v.duration*100:0)+'%';FA=requestAnimationFrame(paso)};
v.onended=()=>setTimeout(()=>{if(VA===v)cierraAp()},900);v.onerror=()=>{if(VA===v&&v.src)cierraAp()};
bajaAp(l.k).then(u=>{if(VA!==v)return;v.src=u;v.arranca()});
v.arranca=()=>v.play().then(()=>{G.hidden=true;paso()}).catch(e=>{if(VA!==v)return;if(e.name==='NotAllowedError'){di(0);G.hidden=false}else cierraAp()})};
document.addEventListener('keydown',e=>{if(VA&&e.key==='Escape'){e.stopImmediatePropagation();cierraAp()}},true);
