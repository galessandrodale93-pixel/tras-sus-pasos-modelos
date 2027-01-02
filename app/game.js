/* en el celular el juego no se tiene que agrandar al tocar: sin zoom con dos dedos, sin zoom al tocar dos veces y sin zoom al escribir */
(function noZoom(){try{const m=document.querySelector('meta[name=viewport]')||Object.assign(document.createElement('meta'),{name:'viewport'});m.setAttribute('content','width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');if(!m.parentNode)document.head.appendChild(m);
const st=document.createElement('style');st.textContent='html,body{touch-action:manipulation;-webkit-text-size-adjust:100%;text-size-adjust:100%}button,a,[role=button],.sv-do,.sv-btn{touch-action:manipulation}input,textarea,select{font-size:max(16px,1em)}';document.head.appendChild(st);
['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1&&!(e.target&&e.target.closest&&e.target.closest('.v3map,#c3d,.inv-pv')))e.preventDefault();},{passive:false});
/* el ícono de un botón (svg) no sabe hacer clic solo: se lo hace el botón. Y si el dedo se movió (joystick, bajar una lista) no es un toque */
let last=0;const ini=new Map(),dedo=e=>(e.changedTouches||[])[0]||{};document.addEventListener('touchstart',e=>{const q=dedo(e);ini.set(q.identifier,[q.clientX,q.clientY]);},{passive:true,capture:true});
document.addEventListener('touchend',e=>{const n=Date.now(),t=e.target,q=dedo(e),a=ini.get(q.identifier);ini.delete(q.identifier);const movio=!!a&&Math.hypot(q.clientX-a[0],q.clientY-a[1])>10;if(n-last<320&&!movio&&!(t&&t.closest&&t.closest('input,textarea,select,[contenteditable]'))){e.preventDefault();try{const b=t.click?t:t.closest&&t.closest('button,a,label,[role=button]');if(b&&b.click)b.click();else t.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}catch(x){}}last=n;},{passive:false});}catch(e){}})();
/* etapa de prueba: solo entran los testers (link con ?tester=galilea2611, queda guardado en el aparato). El resto va a la web nueva de Habitat. */
/* la app instalada (PWA). En iPhone la app guardada en la pantalla de inicio no comparte datos con Safari: si no sabe que sos tester, te pide el código una vez en lugar de mandarte a la web */
function tspApp(){try{return !!window.KH_DESKTOP||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;}catch(e){return false;}}
function tspAppGate(){const go=()=>{const d=document.createElement('div');document.documentElement.style.background=document.body.style.background='#0E0C08';d.style.cssText='position:fixed;inset:0;min-height:100lvh;z-index:9999;display:grid;place-items:center;background:#0E0C08;color:#F3E6C8;font:600 16px Nunito,system-ui,sans-serif;padding:24px;text-align:center';d.innerHTML='<div style="max-width:320px"><div style="font:700 22px Cinzel,serif;color:#E9C37A;margin-bottom:10px">Kids &amp; Hero</div><p style="margin:0 0 14px">El juego está en prueba. Escribí el código de tester que te pasaron.</p><input id="tspCode" autocomplete="off" autocapitalize="off" style="width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid #6B5233;background:#1B150E;color:#fff;font-size:16px;text-align:center"><button id="tspGo" style="margin-top:12px;width:100%;padding:12px;border-radius:999px;border:0;background:linear-gradient(180deg,#E9C37A,#B88A3E);color:#241B12;font:900 16px Nunito,sans-serif">Entrar</button><p id="tspBad" style="color:#E88;min-height:1.2em;margin:8px 0 0"></p></div>';document.body.appendChild(d);const t=d.querySelector('#tspCode'),ok=()=>{if(t.value.trim().toLowerCase()==='galilea2611'){try{localStorage.setItem('tsp:tester','1');}catch(e){}location.reload();}else d.querySelector('#tspBad').textContent='Ese código no es. Revisalo y probá de nuevo.';};d.querySelector('#tspGo').onclick=ok;t.onkeydown=e=>{if(e.key==='Enter')ok();};};if(document.body)go();else document.addEventListener('DOMContentLoaded',go);}
/* botón «Instalar la app»: en Android y en la compu usa el aviso del navegador; en iPhone explica cómo agregarla a la pantalla de inicio */
(function tspInstall(){try{if(tspApp())return;let ev=null,shown=false;const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const later=()=>{try{return Date.now()<+(localStorage.getItem('tsp:noinst')||0);}catch(e){return false;}};
const css=document.createElement('style');css.textContent='#tspInst{position:fixed;z-index:60;left:max(14px,env(safe-area-inset-left,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:6px;padding:9px 10px 9px 14px;border-radius:999px;border:1px solid #E9C37A;background:rgba(20,15,10,.9);color:#F3E6C8;font:800 14px Nunito,system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.35);cursor:pointer}#tspInst b{color:#E9C37A}#tspInst i{font-style:normal;opacity:.7;padding:0 6px;font-size:16px}body.v3on #tspInst,body:has(#view3d:not([hidden])) #tspInst{display:none}#tspIos{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}#tspIos>div{margin:12px;max-width:420px;padding:18px 18px 16px;border-radius:20px;background:#1B150E;color:#F3E6C8;font:600 15px/1.45 Nunito,system-ui,sans-serif;border:1px solid #6B5233}#tspIos b{color:#E9C37A}#tspIos button{margin-top:12px;width:100%;padding:11px;border-radius:999px;border:0;background:linear-gradient(180deg,#E9C37A,#B88A3E);color:#241B12;font:900 15px Nunito,sans-serif}';document.head.appendChild(css);
const show=()=>{if(shown||later())return;shown=true;const b=document.createElement('div');b.id='tspInst';b.innerHTML='<span>📲 <b>Instalar la app</b></span><i aria-label="Ahora no">✕</i>';(document.querySelector('body.lago #profPie')||document.body).appendChild(b);/* en la entrada va en la fila de abajo, al lado de «Ya tengo cuenta»: flotando tapaba los botones */
 b.querySelector('i').onclick=e=>{e.stopPropagation();b.remove();try{localStorage.setItem('tsp:noinst',String(Date.now()+7*864e5));}catch(x){}};
 b.onclick=async()=>{if(ev){ev.prompt();try{const r=await ev.userChoice;if(r&&r.outcome==='accepted')b.remove();}catch(x){}ev=null;return;}
  const s=document.createElement('div');s.id='tspIos';s.innerHTML='<div><b>Instalar Kids &amp; Hero en tu iPhone</b><p style="margin:8px 0 0">1. Abrí esta página en <b>Safari</b>.<br>2. Tocá el botón <b>Compartir</b> (el cuadrado con la flecha para arriba).<br>3. Elegí <b>«Agregar a inicio»</b> y después <b>«Agregar»</b>.</p><p style="margin:8px 0 0;opacity:.8">La primera vez que la abras, entrá con tu cuenta: así seguís con tu avance.</p><button>Entendido</button></div>';document.body.appendChild(s);s.onclick=x=>{if(x.target===s||x.target.tagName==='BUTTON')s.remove();};};};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;const w=()=>document.body?show():setTimeout(w,300);w();});
window.addEventListener('appinstalled',()=>{const b=document.getElementById('tspInst');if(b)b.remove();});
if(ios){const w=()=>document.body?setTimeout(show,2500):setTimeout(w,300);w();}}catch(e){}})();
function tspGate(){let q=null;try{q=new URLSearchParams(location.search).get('tester');}catch(e){}try{if(q==='galilea2611')localStorage.setItem('tsp:tester','1');if(q==='salir')localStorage.removeItem('tsp:tester');}catch(e){}if(q!=null){try{const u=new URL(location.href);u.searchParams.delete('tester');history.replaceState(null,'',u.pathname+u.search+u.hash);}catch(e){}}let ok=q==='galilea2611';try{ok=ok||localStorage.getItem('tsp:tester')==='1';}catch(e){}if(ok)return true;/* lanzamiento: desde el 12/12/2026 entra todo el mundo, sin código */if(Date.now()>=Date.parse('2026-12-12T00:00:00-03:00'))return true;if(tspApp()){tspAppGate();return false;}const raw=(location.hash||'').replace('#','');location.replace('https://www.habitat-cfm.org/kids-hero.html'+(/kids/.test(raw)?'#kids':'#hero'));return false;}
const TSP_OK=tspGate();
/* idiomas: español por defecto; el resto sale de app/i18n/<idioma>.json (ver app/i18n.js) */
const I18N=await import('./i18n.js');await I18N.ready;const TT=s=>I18N.t(s);window.TSP_YO=()=>current&&current.name;
// Tras Sus Pasos: lógica del juego (servida desde el repositorio; el sitio de Wix solo carga este archivo)
// guarda los archivos del juego en el aparato (service worker propio; Wix usa /sw.js)
try{if('serviceWorker' in navigator&&location.protocol==='https:'&&!/localhost|127\.0\.0\.1/.test(location.hostname)){const reg=()=>navigator.serviceWorker.register('/tsp-sw.js',window.TSP_SW_SCOPE?{scope:window.TSP_SW_SCOPE}:undefined).catch(()=>{});if(document.readyState==='complete')reg();else window.addEventListener('load',reg);}}catch(e){}
{ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./walk3d.css', import.meta.url).href; document.head.appendChild(l); }
const { subscribeMember, getMemberState, login, register, verifyEmail, logout, refreshMember } = await import((window.TSP_WIX || location.origin + "/js/wix") + "/member-store.js");
const { wixRequest, mintTokens, setTokens, accessToken } = await import((window.TSP_WIX || location.origin + "/js/wix") + "/client.js");
const { WIX_CLIENT_ID } = await import((window.TSP_WIX || location.origin + "/js/wix") + "/config.js");
const { queryItems, insertItem, patchItemFields } = await import((window.TSP_WIX || location.origin + "/js/wix") + "/items.js");
const REGIONS=[{id:'nacimiento',name:'Nacimiento'},{id:'infancia',name:'Infancia'},{id:'bautismo',name:'Bautismo'},{id:'galilea',name:'Galilea'},{id:'milagros',name:'Milagros'},{id:'parabolas',name:'Parábolas'},{id:'jerusalen',name:'Jerusalén'},{id:'cruz',name:'La cruz'},{id:'resurreccion',name:'Resurrección'}];
const SOON=['Hechos · próximo curso'];
const LOCAL={n1:[96,180],n2:[262,276],n3:[152,376],fA:[66,486],fB:[292,486],n4:[180,596],n5:[92,690]};
const ORDER=['n1','n2','n3','fA','fB','n4','n5'];
const STORY={
nacimiento:{
 n1:{place:'Nazaret',title:'El anuncio',scene:'nac_n1',
  text:'{name}, llegás a Nazaret, un pueblito de Galilea. Una luz llena la casa de una joven llamada María: el ángel Gabriel le trae una noticia que cambia la historia.',
  game:{type:'catch',title:'La luz del anuncio',how:'Mové la canasta y atrapá las luces. Esquivá las nubes grises.',sky:['#FFD9C9','#E7EEFF'],good:'orb',bad:'gloom'},
  ch:{t:'who',quote:'Soy la sierva del Señor. Que se cumpla todo lo que has dicho acerca de mí.',options:['María','Elisabet','Ana','Zacarías'],answer:'María',exp:'María le responde al ángel Gabriel cuando le anuncia que será madre del Hijo del Altísimo. Con ese sí empieza toda la historia.',ref:'Lucas 1:38'}},
 n2:{place:'El camino',title:'El censo',scene:'nac_n2',
  text:'El emperador César Augusto ordenó un censo, y cada familia tenía que registrarse en su ciudad. Te sumás al camino junto a José y María, que esperan un bebé.',
  game:{type:'run',title:'Rumbo a Belén',how:'Tocá a la izquierda o a la derecha para cambiar de carril. Esquivá las piedras y juntá estrellas.',sky:['#FFD2B8','#FFEBD9'],road:'#EBCB98',side:'#B8CF8A',obs:'rock',item:'star'},
  ch:{t:'mc',q:'¿Por qué viajaron José y María a Belén?',options:['Por el censo de César Augusto','Para escapar de Herodes','Para la fiesta de la Pascua','Para visitar a Elisabet'],answer:'Por el censo de César Augusto',exp:'El censo obligaba a cada uno a ir a su ciudad. José descendía de David, y la ciudad de David era Belén.',ref:'Lucas 2:1-5'}},
 n3:{place:'Belén',title:'El pesebre',scene:'nac_n3',
  text:'Es de noche y el pueblo está repleto. Como en el mesón no había lugar para nadie más, María acuesta a su bebé en un pesebre.',
  game:{type:'cross',title:'Las calles de Belén',how:'Tocá la flecha de arriba para avanzar y las de los costados para moverte. Cruzá las calles sin chocar con los carros. ¡Las nubes vienen detrás!',sky:['#2E3F86','#5266B0'],night:true,river:0,mover:'cart',land:'#E6CE9E',lane:'#CDB27F'},
  ch:{t:'map',q:'¿Dónde queda Belén?',target:'belen',exp:'Belén está a unos 9 km al sur de Jerusalén, en las colinas de Judea. Su nombre significa “casa del pan”.',ref:'Mateo 2:1 · Lucas 2:4'}},
 fA:{place:'Los campos',title:'Los pastores',fork:1,scene:'nac_fA',
  text:'En los campos cercanos, unos pastores cuidan sus ovejas. De repente el cielo se ilumina y un ángel les da la mejor noticia de todas.',
  game:{type:'herd',title:'Ovejas perdidas',how:'Arrastrá cada oveja hasta el corral antes de que se termine el tiempo.',sky:['#2B3C80','#4E67B2'],night:true,good:'sheep',bad:'thorn'},
  ch:{t:'verse',parts:['¡El ',0,' —sí, el Mesías, el Señor— ha nacido hoy en Belén, la ciudad de ',1,'!'],blanks:['Salvador','David'],bank:['Salvador','Abraham','David','Profeta','Moisés','Maestro'],exp:'Es el anuncio del ángel a los pastores. “La ciudad de David” es Belén, donde había nacido el rey David mil años antes.',ref:'Lucas 2:8-11'}},
 fB:{place:'El oriente',title:'Los magos',fork:1,scene:'nac_fB',
  text:'Desde el oriente llegan unos sabios siguiendo una estrella. Entran a Jerusalén preguntando por un rey recién nacido.',
  game:{type:'fly',title:'Seguí la estrella',how:'Tocá la pantalla para elevar la estrella. Pasá entre las nubes sin chocar.',sky:['#1F2E6E','#5A6FC0'],night:true,player:'star'},
  ch:{t:'who',quote:'¿Dónde está el rey de los judíos que acaba de nacer? Vimos su estrella mientras salía y hemos venido a adorarlo.',options:['Los magos','Los pastores','Herodes','Los sacerdotes'],answer:'Los magos',exp:'Con esa pregunta llegaron los magos a Jerusalén. Herodes se alarmó y reunió a los escribas para averiguar dónde tenía que nacer el Cristo.',ref:'Mateo 2:1-4'}},
 n4:{place:'Belén',title:'Los regalos',scene:'nac_n4',
  text:'La estrella se detiene sobre una casa de Belén. Los magos entran, se arrodillan ante el niño y abren sus cofres.',
  game:{type:'memo',title:'Los tesoros de los magos',how:'Dá vuelta las cartas y encontrá los pares antes de que se termine el tiempo.',pairs:['gift','star','lantern','scroll','dove','honey','sheep','orb'],sky:['#2E3F86','#7B8FD4'],night:true,good:'gift',bad:'gloom'},
  ch:{t:'mc',q:'¿Qué le ofrecieron los magos al niño?',options:['Oro, incienso y mirra','Oro, plata y perfume','Corderos, pan y vino','Telas finas y aceite'],answer:'Oro, incienso y mirra',exp:'Los magos encontraron al niño con María en una casa, lo adoraron y le ofrecieron sus tesoros. Tres regalos dignos de un rey.',ref:'Mateo 2:9-11'}},
 n5:{place:'Hito del camino',title:'Repasá la etapa',scene:'hito1',
  text:'Antes de seguir, mirá hacia atrás todo lo que viviste en esta etapa.',
  game:{type:'simon',title:'El coro de los ángeles',how:'Mirá qué luces se encienden y repetí la secuencia. Cada ronda suma una luz más.',pads:['star','orb','lantern','dove'],sky:['#F7B99A','#FFE6CF'],player:'lantern'},
  ch:{t:'order',q:'Ordená cómo sucedió',items:['Gabriel le anuncia a María que será madre','José y María viajan a Belén por el censo','Jesús nace y es acostado en un pesebre','Los ángeles les anuncian la noticia a los pastores'],exp:'Lucas lo cuenta en secuencia: el anuncio en Nazaret, el viaje por el censo, el nacimiento y la visita de los pastores esa misma noche.',ref:'Lucas 1:26-38; 2:1-20'}}
},
infancia:{
 n1:{place:'Jerusalén',title:'Simeón en el templo',scene:'inf_n1',
  text:'A los cuarenta días, José y María llevan al bebé al templo de Jerusalén. Un anciano lo toma en brazos con alegría y alaba a Dios.',
  game:{type:'pop',title:'Las dos palomas',how:'Tocá las palomas cuando se asoman. No toques los espinos.',sky:['#A9D2F7','#F2F8FF'],good:'dove',bad:'thorn'},
  ch:{t:'who',quote:'Soberano Señor, permite ahora que tu siervo muera en paz, como prometiste. He visto tu salvación.',options:['Simeón','Zacarías','José','Juan el Bautista'],answer:'Simeón',exp:'Simeón, un hombre justo de Jerusalén, esperaba con ansias que Dios rescatara a Israel. Al ver al niño, lo tomó en brazos y bendijo a Dios.',ref:'Lucas 2:25-32'}},
 n2:{place:'Rumbo al sur',title:'La huida',scene:'inf_n2',
  text:'Una noche, un ángel le avisa a José en sueños: Herodes quiere matar al niño. La familia sale enseguida, de madrugada.',
  game:{type:'maze',title:'Huida a Egipto',how:'Guiá a la familia por el laberinto hasta la estrella. Juntá las luces del camino.',goal:'star',item:'orb',sky:['#2B3C80','#6A72B8'],night:true,road:'#C9A77A',side:'#8C7A9E',obs:'storm',item:'star'},
  ch:{t:'mc',q:'Avisado en sueños, ¿a dónde huyó José con María y el niño?',options:['Egipto','Babilonia','Damasco','Samaria'],answer:'Egipto',exp:'La familia vivió en Egipto hasta la muerte de Herodes. Así se cumplió lo dicho por el profeta: “De Egipto llamé a mi Hijo”.',ref:'Mateo 2:13-15'}},
 n3:{place:'Nazaret',title:'El taller',scene:'inf_n3',
  text:'Herodes murió y la familia vuelve. Se instalan en un pueblo del norte, donde José trabaja como carpintero.',
  game:{type:'diff',title:'El taller de José',how:'Encontrá las cinco diferencias entre los dos dibujos del taller.',pairs:['plank','nail','scroll','lamb','dove','gift','honey','lantern'],sky:['#BFE0FF','#FFF3DD'],good:'plank',bad:'nail'},
  ch:{t:'map',q:'¿Dónde queda Nazaret?',target:'nazaret',exp:'Nazaret era un pueblo chico de Galilea, en el norte. Ahí creció Jesús, por eso lo llamaban “Jesús de Nazaret”.',ref:'Mateo 2:23 · Lucas 2:39'}},
 fA:{place:'Colinas de Galilea',title:'Crecer',fork:1,scene:'inf_fA',
  text:'Pasan los años entre el taller, la sinagoga y las colinas de Galilea. Lucas resume toda esta etapa en una sola frase.',
  game:{type:'stack',title:'Construyendo en Nazaret',how:'Tocá para soltar cada tabla justo encima de la anterior.',sky:['#9FD0FA','#EAF6FF'],player:'dove'},
  ch:{t:'verse',parts:['Jesús crecía en ',0,' y en estatura, y en el ',1,' de Dios y de toda la gente.'],blanks:['sabiduría','favor'],bank:['fuerza','sabiduría','fama','favor','riqueza','poder'],exp:'Jesús creció entero: en mente, en cuerpo, con Dios y con la gente.',ref:'Lucas 2:52'}},
 fB:{place:'Camino a Jerusalén',title:'La caravana',fork:1,scene:'inf_fB',
  text:'Cada año la familia sube a Jerusalén para la Pascua, en caravana con parientes y vecinos. Este viaje va a ser especial.',
  game:{type:'order',title:'El orden de la historia',how:'Tocá los momentos en el orden en que pasaron.',sky:['#F3B993','#FFE3CC'],road:'#E9C894',side:'#C7B98A',obs:'cart',item:'star'},
  ch:{t:'mc',q:'¿Qué edad tenía Jesús en ese viaje, cuando se quedó en el templo?',options:['12 años','7 años','15 años','30 años'],answer:'12 años',exp:'Tenía doce años. Sus padres lo buscaron tres días, y los maestros se asombraban de su inteligencia.',ref:'Lucas 2:42-47'}},
 n4:{place:'Jerusalén',title:'Entre maestros',scene:'inf_n4',
  text:'Después de tres días de búsqueda, José y María encuentran a Jesús sentado entre los maestros, escuchando y preguntando.',
  game:{type:'slide',title:'El templo en piezas',how:'Mové las piezas hasta armar la imagen del templo.',sky:['#BFE0FF','#FFF3DD'],river:0,mover:'cart',land:'#EFE2C6',lane:'#D9C59C'},
  ch:{t:'who',quote:'¿Pero por qué tuvieron que buscarme? ¿No sabían que tengo que estar en la casa de mi Padre?',options:['Jesús','Samuel','José','Juan'],answer:'Jesús',exp:'Son las primeras palabras de Jesús que registran los evangelios. Con doce años ya habla de Dios como su Padre.',ref:'Lucas 2:49'}},
 n5:{place:'Hito del camino',title:'Repasá la etapa',scene:'hito2',
  text:'Mirá todo lo que recorriste desde el templo hasta Nazaret.',
  game:{type:'verso',title:'Rollos de la Escritura',how:'Tocá las partes del versículo en orden para armarlo. Si te equivocás, perdés tiempo.',verses:[{text:'Jesús crecía en sabiduría y en estatura, y en el favor de Dios y de toda la gente.',ref:'Lucas 2:52'},{text:'¿Pero por qué tuvieron que buscarme? ¿No sabían que tengo que estar en la casa de mi Padre?',ref:'Lucas 2:49'},{text:'Soy la sierva del Señor. Que se cumpla todo lo que has dicho acerca de mí.',ref:'Lucas 1:38'},{text:'¡El Salvador —sí, el Mesías, el Señor— ha nacido hoy en Belén, la ciudad de David!',ref:'Lucas 2:11'}],sky:['#C9E3FF','#FFF1D6'],good:'scroll',bad:'gloom'},
  ch:{t:'order',q:'Ordená estos momentos de la infancia',items:['Huyen a Egipto por la amenaza de Herodes','Vuelven y se establecen en Nazaret','Viajan a Jerusalén para la Pascua','Lo encuentran en el templo entre los maestros'],exp:'Después de Egipto, la familia volvió a Galilea. Cada año subían a Jerusalén para la Pascua, y en uno de esos viajes Jesús se quedó en el templo.',ref:'Mateo 2:13-23 · Lucas 2:41-46'}}
},
bautismo:{
 n1:{place:'Desierto de Judea',title:'Una voz',scene:'bau_n1',
  text:'Una voz resuena en el desierto: Juan, hijo de Zacarías, llama a todos a volver a Dios. Vive con muy poco y se viste con pelo de camello.',
  game:{type:'swarm',title:'Miel silvestre',how:'Arrastrá a tu personaje para juntar panales. Esquivá las abejas.',sky:['#F6C58C','#FFEBCB'],good:'honey',bad:'bee'},
  ch:{t:'mc',q:'¿De qué se alimentaba Juan el Bautista?',options:['Langostas y miel silvestre','Pan y pescado','Higos y aceitunas','Maná del cielo'],answer:'Langostas y miel silvestre',exp:'Juan llevaba un cinto de cuero y comía langostas y miel silvestre. Su vida austera recordaba al profeta Elías.',ref:'Mateo 3:4'}},
 n2:{place:'Orillas del río',title:'Multitudes',scene:'bau_n2',
  text:'Multitudes bajan desde Jerusalén y Judea para escuchar a Juan y bautizarse. Te acercás a la orilla y ves el agua correr.',
  game:{type:'balance',title:'Cruzando el tronco',how:'Mantené el equilibrio sobre el tronco. Usá las flechas o tocá a los costados.',sky:['#A9D4F8','#EAF6FF'],river:.6,mover:'cart',land:'#C9DE9C',lane:'#E7D3A2'},
  ch:{t:'mc',q:'¿En qué río bautizaba Juan?',options:['Jordán','Nilo','Éufrates','Tigris'],answer:'Jordán',exp:'La gente de Jerusalén, de Judea y de toda la región del Jordán salía a escuchar a Juan, y se bautizaba confesando sus pecados.',ref:'Mateo 3:5-6'}},
 n3:{place:'Betábara',title:'Cerca de Jericó',scene:'bau_n3',
  text:'Juan bautiza en Betábara, del otro lado del río, cerca de Jericó.',
  game:{type:'words',title:'Sopa de letras del Jordán',how:'Encontrá las palabras deslizando el dedo sobre las letras.',sky:['#F3C0A0','#FFE9D6'],road:'#E3CB9A',side:'#9CC9E8',obs:'rock',item:'star'},
  ch:{t:'map',q:'¿Dónde bautizaba Juan?',target:'bautismo',exp:'La tradición ubica el bautismo cerca de Jericó, poco antes de que el Jordán desemboque en el Mar Muerto.',ref:'Juan 1:28'}},
 fA:{place:'La orilla',title:'El Cordero',fork:1,scene:'bau_fA',
  text:'Juan ve a Jesús que se acerca y lo señala frente a todos con una frase que nadie olvida.',
  game:{type:'connect',title:'Uní los puntos',how:'Tocá los puntos en orden para descubrir la figura.',verses:[{text:'¡Miren! ¡El Cordero de Dios, que quita el pecado del mundo!',ref:'Juan 1:29'},{text:'Este es mi Hijo amado, quien me da un gran gozo.',ref:'Mateo 3:17'},{text:'Jesús crecía en sabiduría y en estatura, y en el favor de Dios y de toda la gente.',ref:'Lucas 2:52'},{text:'¡El Salvador —sí, el Mesías, el Señor— ha nacido hoy en Belén, la ciudad de David!',ref:'Lucas 2:11'}],sky:['#FFD7C2','#EEF5FF'],good:'lamb',bad:'thorn'},
  ch:{t:'verse',parts:['¡Miren! ¡El ',0,' de Dios, que quita el ',1,' del mundo!'],blanks:['Cordero','pecado'],bank:['León','pecado','Hijo','Cordero','dolor','mal'],exp:'Juan usa una imagen que todo israelita entendía: el cordero de la Pascua y de los sacrificios. Jesús es quien carga con el pecado del mundo.',ref:'Juan 1:29'}},
 fB:{place:'El agua',title:'Juan se sorprende',fork:1,scene:'bau_fB',
  text:'Jesús llega desde Galilea y le pide a Juan que lo bautice. Juan se sorprende y le contesta algo inesperado.',
  game:{type:'tf',title:'Verdadero o falso',how:'Respondé rápido si cada frase es verdadera o falsa.',pairs:['dove','lamb','honey','bee','scroll','star','sheep','orb'],sky:['#A9D4F8','#EAF6FF'],river:.75,mover:'cart',land:'#C9DE9C',lane:'#E7D3A2'},
  ch:{t:'who',quote:'Yo soy el que necesita que tú me bautices, entonces, ¿por qué vienes tú a mí?',options:['Juan el Bautista','Pedro','Andrés','José de Arimatea'],answer:'Juan el Bautista',exp:'Juan reconoce que Jesús es mayor que él. Jesús le responde que así conviene cumplir toda justicia, y Juan lo bautiza.',ref:'Mateo 3:13-15'}},
 n4:{place:'El Jordán',title:'Cielos abiertos',scene:'bau_n4',
  text:'Jesús sale del agua, el cielo se abre y el Espíritu de Dios desciende como una paloma. Entonces se escucha una voz.',
  game:{type:'rhythm',title:'Cantos de alegría',how:'Tocá cada carril cuando la luz llega al círculo.',pads:['dove','star','orb','lamb'],sky:['#8FC6F7','#FFF6DA'],player:'dove'},
  ch:{t:'mc',q:'¿Qué dijo la voz del cielo?',options:['Este es mi Hijo amado, quien me da un gran gozo','¡Preparen el camino para la venida del Señor!','No tengan miedo, les traigo buenas noticias','Soy la sierva del Señor'],answer:'Este es mi Hijo amado, quien me da un gran gozo',exp:'En el bautismo aparecen juntos el Padre que habla, el Hijo en el agua y el Espíritu como paloma.',ref:'Mateo 3:16-17'}},
 n5:{place:'El desierto',title:'Cuarenta días',scene:'bau_n5',
  text:'El Espíritu lleva a Jesús al desierto, donde ayuna cuarenta días.',
  game:{type:'lantern',title:'Noche en el desierto',how:'Arrastrá la luz y tocá los objetos escondidos en la oscuridad.',goal:'lantern',item:'star',sky:['#26357A','#5F6DB5'],night:true,road:'#BE9C6E',side:'#8A7A93',obs:'storm',item:'star'},
  ch:{t:'order',q:'Ordená lo que pasó en el Jordán',items:['Juan predica en el desierto de Judea','Jesús llega desde Galilea al Jordán','El Espíritu desciende como paloma y habla el Padre','Jesús ayuna cuarenta días en el desierto'],exp:'Mateo une todo en un mismo movimiento: la predicación de Juan, el bautismo, la voz del cielo y enseguida la prueba en el desierto.',ref:'Mateo 3:1 – 4:2'}}
},
galilea:{
 n1:{place:'Caná',title:'La boda',scene:'gal_n1',
  text:'{name}, llegás a Caná de Galilea: hay una fiesta de bodas y todo el pueblo celebra. De pronto, a los novios se les termina el vino. María se acerca a Jesús.',
  game:{type:'pour',title:'Las seis tinajas',how:'Mantené apretado para llenar cada tinaja con agua. Soltá cuando llegue a la franja dorada, sin que rebalse.',sky:['#F7C9A8','#FFF0DC']},
  ch:{t:'who',quote:'Hagan lo que él les diga.',options:['María','Marta','Elisabet','Ana'],answer:'María',exp:'María confía en Jesús y les pide a los sirvientes que lo obedezcan. Jesús convierte el agua en vino: es la primera de sus señales, y sus discípulos creyeron en él.',ref:'Juan 2:5, 11'}},
 n2:{place:'Nazaret',title:'La sinagoga',scene:'gal_n2',
  text:'Jesús vuelve a Nazaret, el pueblo donde creció. El día de descanso entra a la sinagoga, se pone de pie y le dan el rollo del profeta Isaías para que lea.',
  game:{type:'spell',title:'Palabras del rollo',how:'Tocá las letras en orden para formar cada palabra del rollo de Isaías.',sky:['#E9D7B4','#FFF6E4']},
  ch:{t:'verse',parts:['El ',0,' del Señor está sobre mí, porque me ha ungido para llevar la ',1,' a los pobres.'],blanks:['Espíritu','Buena Noticia'],bank:['Espíritu','ángel','Buena Noticia','ley','comida','corona'],exp:'Jesús leyó estas palabras de Isaías y dijo que se cumplían ese mismo día, delante de todos: él es el Ungido que trae la Buena Noticia.',ref:'Lucas 4:18, 21'}},
 n3:{place:'Capernaúm',title:'Junto al lago',scene:'gal_n3',
  text:'Jesús deja Nazaret y se va a vivir a Capernaúm, un pueblo de pescadores a la orilla del mar de Galilea. Desde ahí empieza a anunciar el reino de Dios.',
  game:{type:'net',title:'Redes en el lago',how:'Tocá la pantalla para tirar la red desde la barca. Atrapá todos los peces que puedas antes de quedarte sin redes.',sky:['#9FD3F2','#E6F6FF']},
  ch:{t:'map',q:'¿Dónde queda Capernaúm?',target:'capernaum',exp:'Capernaúm estaba en la orilla norte del mar de Galilea. Jesús se fue a vivir ahí y desde ese pueblo recorrió toda Galilea.',ref:'Mateo 4:13'}},
 fA:{place:'El lago',title:'Redes llenas',fork:1,scene:'gal_fA',
  text:'Simón pescó toda la noche y no sacó nada. Jesús le pide que vuelva al lago y tire las redes otra vez, en lo profundo.',
  game:{type:'row',title:'Remá mar adentro',how:'Tocá a la izquierda y a la derecha, alternando, para remar. Esquivá las piedras y llegá a lo profundo.',sky:['#7FB8E0','#D9EEFA']},
  ch:{t:'who',quote:'Maestro, hemos trabajado mucho durante toda la noche y no hemos pescado nada; pero si tú lo dices, echaré las redes nuevamente.',options:['Simón Pedro','Andrés','Juan el Bautista','Mateo'],answer:'Simón Pedro',exp:'Simón obedeció aunque estaba cansado, y las redes se llenaron de tantos peces que comenzaron a romperse. Desde ese día dejó todo para seguir a Jesús.',ref:'Lucas 5:5-11'}},
 fB:{place:'El pozo de Jacob',title:'Agua viva',fork:1,scene:'gal_fB',
  text:'Camino a Galilea, Jesús pasa por Samaria. Cansado del viaje, se sienta junto al pozo de Jacob al mediodía y le habla a una mujer que viene a sacar agua.',
  game:{type:'pipes',title:'Agua para el pueblo',how:'Tocá los caños para girarlos y llevá el agua desde el pozo hasta el pueblo.',sky:['#F6D28E','#FFF2D6']},
  ch:{t:'who',quote:'Esa agua se convierte en un manantial que brota con frescura dentro de ellos y les da vida eterna.',options:['Jesús','Juan el Bautista','Moisés','Jacob'],answer:'Jesús',exp:'Jesús le ofrece a la mujer samaritana un agua que quita la sed para siempre: la vida eterna que él da. Ella corrió a contárselo a todo el pueblo.',ref:'Juan 4:14, 28-29'}},
 n4:{place:'El monte',title:'Las bienaventuranzas',scene:'gal_n4',
  text:'Una multitud lo sigue. Jesús sube a la ladera de un monte, se sienta y empieza a enseñarles cómo es la vida en el reino de Dios.',
  game:{type:'lights',title:'Luz del mundo',how:'Tocá una lámpara para cambiarla junto con las de al lado. Encendé todas las lámparas.',sky:['#2E3F86','#7B8FD4'],night:true},
  ch:{t:'verse',parts:['Ustedes son la ',0,' del mundo, como una ',1,' en lo alto de una colina que no puede esconderse.'],blanks:['luz','ciudad'],bank:['sal','luz','ciudad','casa','estrella','montaña'],exp:'Jesús dice que sus seguidores reflejan su luz. Así como una ciudad en la colina se ve desde lejos, tu vida puede mostrar a Dios.',ref:'Mateo 5:14'}},
 n5:{place:'Hito del camino',title:'Repasá la etapa',scene:'hito4',
  text:'Mirá todo lo que viviste en Galilea, desde la boda de Caná hasta el monte.',
  game:{type:'match',title:'Lugares y momentos',how:'Tocá un momento a la izquierda y después su pareja a la derecha. Uní todos los pares.',sky:['#BFE0FF','#FFF3DD']},
  ch:{t:'order',q:'Ordená estos momentos en Galilea',items:['Jesús convierte el agua en vino en Caná','Lee el rollo de Isaías en la sinagoga de Nazaret','Llama a los pescadores a la orilla del lago','Enseña a la multitud en el monte'],exp:'Juan cuenta la boda de Caná como la primera señal. Lucas sigue con la sinagoga de Nazaret y el llamado de los pescadores, y Mateo reúne sus grandes enseñanzas en el monte.',ref:'Juan 2 · Lucas 4–5 · Mateo 5'}}
},
milagros:{
 n1:{place:'El lago',title:'La tormenta',scene:'mil_n1',
  text:'{name}, al atardecer cruzás el lago con Jesús y sus discípulos. Se levanta una tormenta terrible y las olas empiezan a llenar la barca. Jesús duerme en la parte de atrás.',
  game:{type:'flood',title:'Calmá el mar',how:'Elegí colores para pintar el mar desde la esquina de arriba, hasta que quede todo de un solo color.',sky:['#5A6E8A','#A9BCD0']},
  ch:{t:'mc',q:'¿Qué pasó cuando Jesús le habló al viento y a las olas?',options:['El viento se detuvo y hubo una gran calma','La barca se hundió','Llovió todavía más fuerte','Los discípulos remaron hasta la orilla'],answer:'El viento se detuvo y hubo una gran calma',exp:'Los discípulos, asombrados, se preguntaban: «¿Quién es este hombre?». Hasta el viento y las olas le obedecen.',ref:'Marcos 4:37-41'}},
 n2:{place:'Capernaúm',title:'El techo abierto',scene:'mil_n2',
  text:'La casa donde está Jesús está repleta y no entra nadie más. Cuatro amigos traen a un hombre paralítico en una camilla… y se les ocurre una idea: subir al techo.',
  game:{type:'roof',title:'El techo abierto',how:'Tocá solo las tejas marcadas para abrir el hueco y bajar la camilla.',sky:['#BFE0FF','#FFF3DD']},
  ch:{t:'mc',q:'¿Qué hicieron los amigos para llegar hasta Jesús?',options:['Abrieron el techo y bajaron la camilla','Esperaron afuera hasta el otro día','Le pidieron a la gente que se fuera','Llamaron a Jesús por la ventana'],answer:'Abrieron el techo y bajaron la camilla',exp:'Jesús vio la fe de ellos. Primero le perdonó los pecados al hombre y después lo sanó: se levantó, tomó su camilla y salió caminando delante de todos.',ref:'Marcos 2:1-12'}},
 n3:{place:'Una colina',title:'Cinco panes',scene:'mil_n3',
  text:'Miles de personas siguieron a Jesús hasta un lugar alejado y se hizo tarde. No hay comida para tanta gente… pero un muchachito tiene algo para compartir.',
  game:{type:'count',title:'Panes y pescados',how:'Mirá rápido la imagen y contá cuántos panes o cuántos pescados hay.',sky:['#C9E6A8','#FFF6DC']},
  ch:{t:'who',quote:'Aquí hay un muchachito que tiene cinco panes de cebada y dos pescados. ¿Pero de qué sirven ante esta enorme multitud?',options:['Andrés','Felipe','Pedro','Judas'],answer:'Andrés',exp:'Lo dijo Andrés, el hermano de Simón Pedro. Jesús dio gracias, repartió los panes y los pescados, y comieron todos hasta quedar satisfechos. ¡Sobraron doce canastas!',ref:'Juan 6:8-13'}},
 fA:{place:'Entre la multitud',title:'El manto',fork:1,scene:'mil_fA',
  text:'Una mujer que estaba enferma desde hacía doce años se abre paso entre la gente. Está segura de que, si toca la ropa de Jesús, va a quedar sana.',
  game:{type:'trace',title:'Tocá el manto',how:'Arrastrá el dedo desde la mujer hasta el manto de Jesús sin chocar con nadie.',sky:['#F3D3B0','#FFF2E2']},
  ch:{t:'mc',q:'Según Jesús, ¿qué sanó a la mujer?',options:['Su fe en él','El dinero que gastó en médicos','Un remedio nuevo','Ser de una familia importante'],answer:'Su fe en él',exp:'Jesús la llamó «hija» y le dijo que su fe la había sanado. Ella se acercó con miedo, pero con confianza, y Jesús no la rechazó.',ref:'Marcos 5:25-34'}},
 fB:{place:'Camino de Jericó',title:'Bartimeo',fork:1,scene:'mil_fB',
  text:'Un ciego llamado Bartimeo pide limosna al costado del camino. Cuando escucha que pasa Jesús de Nazaret, empieza a gritar con todas sus fuerzas.',
  game:{type:'reveal',title:'Recuperar la vista',how:'La imagen se va aclarando. Tocá lo que es antes de que se vea del todo.',sky:['#F6D28E','#FFF2D6']},
  ch:{t:'who',quote:'¡Jesús, Hijo de David, ten compasión de mí!',options:['Bartimeo','Zaqueo','Jairo','Lázaro'],answer:'Bartimeo',exp:'Muchos le decían que se callara, pero él gritó todavía más fuerte. Jesús lo llamó, le devolvió la vista y Bartimeo lo siguió por el camino.',ref:'Marcos 10:46-52'}},
 n4:{place:'De noche en el lago',title:'Sobre el agua',scene:'mil_n4',
  text:'De madrugada, los discípulos ven a alguien caminando sobre el agua: ¡es Jesús! Pedro le pide ir hacia él… y baja de la barca.',
  game:{type:'hop',title:'Caminar sobre el agua',how:'Tocá para saltar las olas. Mantené la mirada en Jesús y llegá hasta él.',sky:['#26357A','#5F6DB5'],night:true},
  ch:{t:'mc',q:'¿Por qué Pedro empezó a hundirse?',options:['Porque vio el viento fuerte y tuvo miedo','Porque se cansó de caminar','Porque la barca se alejó','Porque Jesús se fue'],answer:'Porque vio el viento fuerte y tuvo miedo',exp:'Mientras miraba a Jesús, Pedro caminó sobre el agua. Cuando se fijó en el viento, tuvo miedo y empezó a hundirse. Jesús le extendió la mano enseguida.',ref:'Mateo 14:28-31'}},
 n5:{place:'Hito del camino',title:'Repasá la etapa',scene:'hito5',
  text:'Mirá todo lo que Jesús hizo: calmó el mar, sanó, alimentó a miles y caminó sobre el agua.',
  game:{type:'sort',title:'Clasificá los milagros',how:'Tocá a la izquierda o a la derecha según dónde va cada milagro.',sky:['#BFE0FF','#FFF3DD']},
  ch:{t:'order',q:'Ordená lo que pasó esa noche en el lago',items:['Jesús camina sobre el agua hacia la barca','Pedro le pide ir hacia él','Pedro mira el viento, tiene miedo y se hunde','Jesús lo toma de la mano y suben a la barca'],exp:'Mateo lo cuenta así, y termina con los discípulos adorando a Jesús como el Hijo de Dios.',ref:'Mateo 14:25-33'}}
},
parabolas:{
 n1:{place:'Junto al lago',title:'El sembrador',scene:'par_n1',
  text:'{name}, tanta gente se junta a escuchar a Jesús que él sube a una barca y les enseña desde el agua. Les cuenta historias de la vida de todos los días: parábolas.',
  game:{type:'sow',title:'Semillas en buena tierra',how:'Arrastrá hacia abajo y soltá para tirar las semillas. Que caigan en la tierra fértil.',sky:['#BFE0FF','#FFF3DD']},
  ch:{t:'verse',parts:['Pero otras semillas cayeron en ',0,', ¡y produjeron una cosecha que fue treinta, sesenta y hasta ',1,' veces más numerosa de lo que se había sembrado!'],blanks:['tierra fértil','cien'],bank:['tierra fértil','el camino','cien','mil','las rocas','diez'],exp:'La semilla es la Palabra de Dios. La tierra fértil es quien la escucha, la entiende y la vive: ahí da fruto.',ref:'Mateo 13:8, 23'}},
 n2:{place:'Las colinas',title:'La oveja perdida',scene:'par_n2',
  text:'Jesús cuenta de un pastor que tiene cien ovejas. Una se pierde… y él deja las noventa y nueve para salir a buscarla hasta encontrarla.',
  game:{type:'hotcold',title:'La oveja perdida',how:'Tocá los arbustos para buscar la oveja. Te voy diciendo si estás frío o caliente.',sky:['#C9E6A8','#FFF6DC']},
  ch:{t:'verse',parts:['De la misma manera, ¡hay más ',0,' en el cielo por un pecador perdido que se arrepiente y regresa a Dios que por noventa y ',1,' justos que no se extraviaron!'],blanks:['alegría','nueve'],bank:['alegría','tristeza','nueve','diez','paz','ocho'],exp:'Para Dios cada persona importa. Él sale a buscar a quien se perdió y hace fiesta cuando vuelve.',ref:'Lucas 15:4-7'}},
 n3:{place:'Camino a Jericó',title:'El buen samaritano',scene:'par_n3',
  text:'Un maestro de la ley le pregunta a Jesús quién es su prójimo. Jesús le cuenta de un hombre herido al costado del camino… y de quién se detuvo a ayudarlo.',
  game:{type:'kind',title:'Ser un buen prójimo',how:'Leé cada situación y tocá rápido la respuesta que muestra amor.',sky:['#F6D28E','#FFF2D6']},
  ch:{t:'who',quote:'El que mostró compasión.',options:['El experto en la ley','Un sacerdote','Un levita','El dueño de la posada'],answer:'El experto en la ley',exp:'Jesús le preguntó cuál de los tres había sido el prójimo del herido, y el experto en la ley respondió bien. Jesús le pidió que hiciera lo mismo.',ref:'Lucas 10:36-37'}},
 fA:{place:'Lejos de casa',title:'El hijo pródigo',fork:1,scene:'par_fA',
  text:'Un hijo pide su herencia, se va lejos y la gasta toda. Con hambre y sin nada, decide volver a la casa de su padre, pensando qué le va a decir.',
  game:{type:'rotate',title:'El camino a casa',how:'Tocá cada pieza para girarla hasta armar la imagen.',sky:['#F7B99A','#FFE6CF']},
  ch:{t:'verse',parts:['Lleno de ',0,' y de compasión, ',1,' hacia su hijo, lo abrazó y lo besó.'],blanks:['amor','corrió'],bank:['amor','enojo','corrió','caminó','miedo','gritó'],exp:'El padre lo vio cuando todavía estaba lejos. Así es Dios: nos espera y corre a recibirnos cuando volvemos a él.',ref:'Lucas 15:20'}},
 fB:{place:'El mercado',title:'La perla',fork:1,scene:'par_fB',
  text:'Un comerciante busca perlas finas. Un día encuentra una de muchísimo valor… y hace algo que sorprende a todos.',
  game:{type:'scale',title:'La perla de gran valor',how:'Una perla pesa más que las otras. Usá la balanza y descubrí cuál es.',sky:['#E9D7B4','#FFF6E4']},
  ch:{t:'mc',q:'¿Qué hizo el comerciante cuando encontró la perla de gran valor?',options:['Vendió todo lo que tenía y la compró','La escondió y se fue','La regaló enseguida','La rompió para ver qué tenía adentro'],answer:'Vendió todo lo que tenía y la compró',exp:'El reino de Dios vale más que cualquier otra cosa. Quien lo descubre lo pone primero.',ref:'Mateo 13:45-46'}},
 n4:{place:'La ladera',title:'La casa sobre la roca',scene:'par_n4',
  text:'Jesús termina su enseñanza con dos casas: una construida sobre la roca y otra sobre la arena. Llega la tormenta…',
  game:{type:'blocks',title:'Construí sobre la roca',how:'Tocá a los costados para mover, al centro para girar y abajo para soltar. Completá filas.',sky:['#8C8FDB','#C9D3F0']},
  ch:{t:'mc',q:'Según Jesús, ¿quién es como el que construye su casa sobre la roca?',options:['El que escucha sus enseñanzas y las pone en práctica','El que tiene mucho dinero','El que va al templo una vez al año','El que sabe muchos versículos pero no los vive'],answer:'El que escucha sus enseñanzas y las pone en práctica',exp:'Escuchar y obedecer a Jesús es construir sobre la roca: cuando vienen las tormentas, la casa no se cae.',ref:'Mateo 7:24-27'}},
 n5:{place:'Hito del camino',title:'Repasá la etapa',scene:'hito6',
  text:'Repasá las historias que contó Jesús y lo que nos enseñan sobre Dios y su reino.',
  game:{type:'emoji',title:'Adiviná la parábola',how:'Mirá las pistas con dibujitos y tocá de qué parábola se trata.',sky:['#BFE0FF','#FFF3DD']},
  ch:{t:'order',q:'Ordená la historia del hijo pródigo',items:['El hijo menor pide su herencia y se va lejos','Gasta todo y pasa hambre cuidando cerdos','Decide volver a la casa de su padre','El padre corre a abrazarlo y hace una fiesta'],exp:'La historia termina con una fiesta: el que estaba perdido fue encontrado.',ref:'Lucas 15:11-24'}}
},
jerusalen:{
 n1:{place:'Jericó',title:'Zaqueo',scene:'jer_n1',
  text:'{name}, de camino a Jerusalén pasás por Jericó. Un hombre bajito y muy rico, jefe de los cobradores de impuestos, quiere ver a Jesús… pero la multitud no lo deja.',
  game:{type:'spot',title:'Desde el sicómoro',how:'La multitud se mueve. Tocá a Jesús (el de la luz suave) lo más rápido que puedas.',sky:['#F6D28E','#FFF2D6']},
  ch:{t:'verse',parts:['Pues el Hijo del Hombre vino a ',0,' y a salvar a los que están ',1,'.'],blanks:['buscar','perdidos'],bank:['buscar','juzgar','perdidos','sanos','castigar','lejos'],exp:'Jesús se invitó a la casa de Zaqueo, y Zaqueo cambió: devolvió lo que había robado y dio la mitad a los pobres.',ref:'Lucas 19:1-10'}},
 n2:{place:'Monte de los Olivos',title:'La entrada',scene:'jer_n2',
  text:'Jesús llega a Jerusalén montado en un burrito. La gente extiende sus mantos y ramas de palmera en el camino, y todos gritan de alegría.',
  game:{type:'pave',title:'Mantos y palmas',how:'Tocá cada lugar del camino antes de que pase el burrito para extender un manto o una palma.',sky:['#BFE0FF','#FFF3DD']},
  ch:{t:'verse',parts:['¡Alaben a Dios por el ',0,' de David! ¡Bendiciones al que viene en el ',1,' del Señor!'],blanks:['Hijo','nombre'],bank:['Hijo','rey','nombre','templo','poder','pueblo'],exp:'La multitud reconoció a Jesús como el Mesías prometido, el Hijo de David. Él eligió llegar humilde, en un burrito.',ref:'Mateo 21:8-9'}},
 n3:{place:'El templo',title:'La ofrenda de la viuda',scene:'jer_n3',
  text:'En el templo, Jesús mira cómo la gente pone sus ofrendas. Los ricos echan mucho dinero. Entonces llega una viuda pobre con dos monedas pequeñas.',
  game:{type:'coins',title:'La ofrenda justa',how:'Tocá monedas hasta juntar exactamente el monto que se pide.',sky:['#E9D7B4','#FFF6E4']},
  ch:{t:'mc',q:'¿Por qué Jesús dijo que la viuda dio más que todos?',options:['Porque dio todo lo que tenía para vivir','Porque sus monedas eran de oro','Porque llegó primera','Porque lo hizo delante de todos'],answer:'Porque dio todo lo que tenía para vivir',exp:'Los demás dieron de lo que les sobraba. Ella, de su pobreza, dio todo. Para Dios cuenta el corazón.',ref:'Marcos 12:41-44'}},
 fA:{place:'El aposento alto',title:'Los pies',fork:1,scene:'jer_fA',
  text:'Antes de la cena de la Pascua, Jesús se levanta, toma una toalla y una palangana, y empieza a lavarles los pies a sus discípulos.',
  game:{type:'wash',title:'Lavar los pies',how:'Frotá con el dedo hasta que los pies queden limpios.',sky:['#F3D3B0','#FFF2E2']},
  ch:{t:'verse',parts:['Así que ahora les doy un nuevo ',0,': ámense unos a otros. Tal como yo los he ',1,', ustedes deben amarse unos a otros.'],blanks:['mandamiento','amado'],bank:['mandamiento','consejo','amado','enseñado','juzgado','castigo'],exp:'Jesús, el Maestro, hizo el trabajo de un sirviente. Así nos enseñó a amar y a servir.',ref:'Juan 13:4-5, 34'}},
 fB:{place:'La mesa',title:'La última cena',fork:1,scene:'jer_fB',
  text:'Jesús celebra la Pascua con sus doce discípulos. Toma el pan, da gracias, lo parte y se lo da. Después hace lo mismo con la copa.',
  game:{type:'missing',title:'Los doce',how:'Memorizá quiénes están en la mesa. Después descubrí quién falta.',sky:['#8C8FDB','#FFC59C']},
  ch:{t:'mc',q:'¿Qué les pidió Jesús a sus discípulos al compartir el pan?',options:['Que lo hicieran en memoria de él','Que lo guardaran para el viaje','Que lo vendieran en el mercado','Que lo dieran a los sacerdotes'],answer:'Que lo hicieran en memoria de él',exp:'Por eso la iglesia celebra la Cena del Señor: para recordar su cuerpo entregado y su sangre derramada por nosotros.',ref:'Lucas 22:19-20'}},
 n4:{place:'Getsemaní',title:'El huerto',scene:'jer_n4',
  text:'De noche, Jesús va al huerto de Getsemaní a orar. Les pide a sus discípulos que velen con él, pero ellos se duermen una y otra vez.',
  game:{type:'awake',title:'Velar y orar',how:'Tocá las lámparas para mantenerlas encendidas. Si se apagan tres, termina.',sky:['#1E2C66','#4A5A9A'],night:true},
  ch:{t:'verse',parts:['Padre, si quieres, te pido que quites esta ',0,' de sufrimiento de mí. Sin embargo, quiero que se haga tu ',1,', no la mía.'],blanks:['copa','voluntad'],bank:['copa','carga','voluntad','fuerza','gloria','noche'],exp:'Jesús sintió una angustia enorme, y aun así eligió obedecer al Padre por amor a nosotros.',ref:'Lucas 22:42'}},
 n5:{place:'Hito del camino',title:'Repasá la etapa',scene:'hito7',
  text:'Repasá los días de Jesús en Jerusalén, desde Jericó hasta el huerto.',
  game:{type:'guess',title:'Adiviná la palabra',how:'Tocá letras para descubrir la palabra escondida. Tenés seis errores.',sky:['#BFE0FF','#FFF3DD']},
  ch:{t:'order',q:'Ordená estos momentos en Jerusalén',items:['Jesús entra en un burrito y la gente lo aclama','Jesús ve la ofrenda de la viuda en el templo','Lava los pies de sus discípulos y comparte la cena','Ora en el huerto de Getsemaní'],exp:'Así fue la última semana de Jesús antes de la cruz.',ref:'Mateo 21 · Marcos 12 · Juan 13 · Lucas 22'}}
},
cruz:{
 n1:{place:'Patio del sumo sacerdote',title:'Pedro y el gallo',scene:'cr_n1',
  text:'{name}, es de noche. Arrestaron a Jesús y lo llevaron a la casa del sumo sacerdote. Pedro lo sigue de lejos y se sienta junto al fuego del patio. Tres veces le preguntan si conoce a Jesús…',
  game:{type:'rooster',title:'El canto del gallo',how:'Esperá tranquilo. Cuando cante el gallo, tocá la pantalla lo más rápido que puedas. Si tocás antes, perdés una vida.',sky:['#1E2C66','#5468B4'],night:true},
  ch:{t:'mc',q:'¿Qué hizo Pedro cuando cantó el gallo y recordó las palabras de Jesús?',options:['Salió afuera y lloró amargamente','Se rió y se fue a dormir','Se escondió en el templo','Se olvidó enseguida'],answer:'Salió afuera y lloró amargamente',exp:'Pedro negó a Jesús tres veces, pero se arrepintió. Después de resucitar, Jesús lo perdonó y le volvió a confiar su misión.',ref:'Lucas 22:54-62 · Juan 21:15-17'}},
 n2:{place:'La calle de Jerusalén',title:'Simón de Cirene',scene:'cr_n2',
  text:'Pilato no encontró ningún delito en Jesús, pero cedió ante la multitud. Jesús sale cargando su cruz. En el camino, los soldados obligan a un hombre que venía del campo, Simón de Cirene, a llevarla detrás de él.',
  game:{type:'carry',title:'Paso a paso',how:'Tocá izquierda y derecha, alternando, para avanzar con el madero. Si repetís el mismo lado, te tropezás.',sky:['#F3BC7E','#FFE8C2']},
  ch:{t:'verse',parts:['Él, cargando su propia ',0,', fue al sitio llamado Lugar de la Calavera (en hebreo, ',1,').'],blanks:['cruz','Gólgota'],bank:['cruz','carga','Gólgota','Getsemaní','Betania','espada'],exp:'Jesús caminó hacia el Gólgota por amor a nosotros. Simón llevó la cruz detrás de él: seguir a Jesús es caminar tras sus pasos.',ref:'Juan 19:17 · Lucas 23:26'}},
 n3:{place:'El Gólgota',title:'El perdón',scene:'cr_n3',
  text:'En el Gólgota crucifican a Jesús entre dos criminales. Desde la cruz, Jesús hace algo sorprendente: le pide al Padre que perdone a los que lo están lastimando.',
  game:{type:'forgive',title:'Nudos sueltos',how:'Tocá los números en orden, del 1 en adelante. Cada número que tocás suelta un nudo. Si te equivocás, perdés tiempo.',sky:['#8C8FDB','#FFC59C']},
  ch:{t:'mc',q:'¿Qué le pidió Jesús al Padre por los que lo crucificaban?',options:['Que los perdonara, porque no sabían lo que hacían','Que los castigara enseguida','Que mandara ángeles a pelear','Que nadie los recordara'],answer:'Que los perdonara, porque no sabían lo que hacían',exp:'Jesús no devolvió mal por mal. En la cruz perdonó, y así nos abrió el camino para que nosotros también seamos perdonados.',ref:'Lucas 23:33-34'}},
 fA:{place:'La cruz del medio',title:'El ladrón arrepentido',fork:1,scene:'cr_fA',
  text:'Uno de los criminales se burla de Jesús. El otro lo reprende, reconoce que Jesús no hizo nada malo y le pide que se acuerde de él cuando venga en su reino.',
  game:{type:'hold',title:'Acordate de mí',how:'Mantené apretado para que suba la luz y soltá justo cuando esté en la franja dorada.',sky:['#8C8FDB','#FFD4C2']},
  ch:{t:'mc',q:'¿Qué le prometió Jesús al criminal que se arrepintió?',options:['Que ese mismo día estaría con él en el paraíso','Que lo bajaría de la cruz','Que le daría mucho dinero','Que sus enemigos fueran castigados'],answer:'Que ese mismo día estaría con él en el paraíso',exp:'Nunca es tarde para volverse a Jesús. Ese hombre solo confió en él, y Jesús lo recibió.',ref:'Lucas 23:39-43'}},
 fB:{place:'Al pie de la cruz',title:'María y Juan',fork:1,scene:'cr_fB',
  text:'Cerca de la cruz están María, la madre de Jesús, y Juan, el discípulo que él amaba. Aun en medio de su dolor, Jesús se ocupa de su mamá y la deja al cuidado de Juan.',
  game:{type:'puzzle',title:'A su casa',how:'Arrastrá cada pieza a su lugar para armar la imagen antes de que termine el tiempo.',sky:['#F3D3B0','#FFF2E2']},
  ch:{t:'mc',q:'¿Qué hizo Jesús por su madre desde la cruz?',options:['Le encargó a Juan que la cuidara','Le pidió que se fuera a Egipto','Le dijo que volviera sola a Nazaret','No le dijo nada'],answer:'Le encargó a Juan que la cuidara',exp:'Jesús le dijo: «Apreciada mujer, ahí tienes a tu hijo». Desde ese momento, Juan la llevó a vivir a su casa.',ref:'Juan 19:25-27'}},
 n4:{place:'El Calvario',title:'Todo está cumplido',scene:'cr_n4',
  text:'Al mediodía, la oscuridad cubre toda la tierra durante tres horas. Jesús entrega su espíritu, la cortina del templo se rasga de arriba abajo y un oficial romano reconoce quién era él.',
  game:{type:'dark',title:'Luz en la oscuridad',how:'Arrastrá la luz por la pantalla y quedate un momento sobre cada lámpara escondida para encenderla.',sky:['#1E2C66','#4A5A9A'],night:true},
  ch:{t:'verse',parts:['Después de probar el vino, Jesús dijo: «¡Todo está ',0,'!». Entonces inclinó la cabeza y entregó su ',1,'.'],blanks:['cumplido','espíritu'],bank:['cumplido','perdido','espíritu','manto','olvidado','cuerpo'],exp:'Jesús completó la obra que el Padre le encargó: dar su vida por nuestros pecados. Por eso la cortina del templo se rasgó: ahora podemos acercarnos a Dios.',ref:'Juan 19:28-30 · Marcos 15:38'}},
 n5:{place:'Hito del camino',title:'Repasá la etapa',scene:'hito8',
  text:'Repasá lo que pasó en la cruz y por qué Jesús dio su vida por nosotros.',
  game:{type:'breakout',title:'Libres',how:'Arrastrá la barra para que la luz rebote y rompa todas las cadenas. Tenés tres vidas.',sky:['#BFE0FF','#FFF3DD']},
  ch:{t:'order',q:'Ordená lo que pasó',items:['Pedro niega a Jesús y canta el gallo','Simón de Cirene lleva la cruz','Jesús perdona y le promete el paraíso a un criminal','Jesús entrega su espíritu y la cortina del templo se rasga'],exp:'Lo pusieron en una tumba nueva… pero la historia no termina en la cruz.',ref:'Lucas 22–23 · Juan 19'}}
},
resurreccion:{
 n1:{place:'El huerto de la tumba',title:'¡Resucitó!',scene:'res_n1',
  text:'{name}, es domingo muy temprano. Unas mujeres van a la tumba. De repente la tierra tiembla: un ángel corrió la piedra de la entrada y está sentado sobre ella.',
  game:{type:'stone',title:'Correr la piedra',how:'Empujá cada piedra hasta una marca de luz. Tocá al lado de tu personaje o deslizá para moverte.',sky:['#F6C38A','#FFF2D6']},
  ch:{t:'verse',parts:['¡No está aquí! Ha ',0,' tal como dijo que sucedería. Vengan, vean el ',1,' donde estaba su cuerpo.'],blanks:['resucitado','lugar'],bank:['resucitado','escapado','lugar','camino','templo','ido'],exp:'La tumba estaba vacía. Jesús venció a la muerte, tal como lo había anunciado.',ref:'Mateo 28:1-7'}},
 n2:{place:'Junto a la tumba',title:'María Magdalena',scene:'res_n2',
  text:'María Magdalena se queda llorando junto a la tumba. Alguien le habla y ella piensa que es el jardinero… hasta que él la llama por su nombre.',
  game:{type:'mirror',title:'La luz de la mañana',how:'Tocá los espejos para girarlos y llevá la luz del amanecer hasta la entrada de la tumba.',sky:['#FFD4C2','#FFF3DD']},
  ch:{t:'mc',q:'¿Cuándo reconoció María a Jesús?',options:['Cuando él la llamó por su nombre','Cuando vio a los ángeles','Cuando llegaron los discípulos','Cuando salió el sol'],answer:'Cuando él la llamó por su nombre',exp:'Jesús conoce a cada uno por su nombre. María lo reconoció y corrió a contarles a los discípulos que lo había visto.',ref:'Juan 20:11-18'}},
 n3:{place:'Camino a Emaús',title:'Los caminantes',scene:'res_n3',
  text:'Dos discípulos caminan tristes hacia Emaús. Un viajero se les une y les explica las Escrituras. Recién lo reconocen cuando parte el pan en la mesa.',
  game:{type:'match3',title:'Partir el pan',how:'Tocá dos vecinos para cambiarlos de lugar y formá líneas de tres iguales.',sky:['#F3D3B0','#FFF2E2']},
  ch:{t:'verse',parts:['Entonces se dijeron el uno al otro: «¿No ardía nuestro ',0,' cuando nos hablaba en el camino y nos explicaba las ',1,'?».'],blanks:['corazón','Escrituras'],bank:['corazón','fuego','Escrituras','historias','cuerpo','parábolas'],exp:'Cuando Jesús nos explica su Palabra, el corazón se enciende.',ref:'Lucas 24:13-35'}},
 fA:{place:'La casa cerrada',title:'Tomás',fork:1,scene:'res_fA',
  text:'Los discípulos le cuentan a Tomás que vieron a Jesús, pero él dice que no lo va a creer si no ve las marcas de los clavos. Ocho días después, Jesús aparece otra vez.',
  game:{type:'code',title:'Las pruebas de Tomás',how:'Elegí símbolos para adivinar la combinación escondida. Las luces verdes y naranjas te dan pistas.',sky:['#8C8FDB','#C9D3F0']},
  ch:{t:'mc',q:'¿Qué dijo Jesús de los que creen sin haberlo visto?',options:['Que son bendecidos','Que deben esperar a verlo','Que tienen que tocar sus manos','Que no van a entender'],answer:'Que son bendecidos',exp:'Tomás creyó al ver a Jesús. Nosotros no lo vimos con los ojos, pero podemos creer por su Palabra, y Jesús dijo que eso es una bendición.',ref:'Juan 20:24-29'}},
 fB:{place:'La orilla del lago',title:'El desayuno en la playa',fork:1,scene:'res_fB',
  text:'Siete discípulos pescaron toda la noche sin sacar nada. Al amanecer, alguien desde la orilla les dice que echen la red a la derecha… ¡y la red se llena!',
  game:{type:'snake',title:'La red llena',how:'Deslizá o tocá para girar la barca. Juntá peces y no choques con tu propia red.',sky:['#BFE0FF','#FFF3DD']},
  ch:{t:'mc',q:'¿Cuántos peces grandes sacaron en la red?',options:['153','120','40','300'],answer:'153',exp:'Era Jesús. Les tenía preparado un fuego con pescado y pan, y los invitó a desayunar.',ref:'Juan 21:1-14'}},
 n4:{place:'Un monte en Galilea',title:'La gran misión',scene:'res_n4',
  text:'Jesús le preguntó tres veces a Pedro si lo amaba y le confió a sus ovejas. Después, en un monte de Galilea, les dio a sus discípulos una misión para todos los tiempos.',
  game:{type:'chain',title:'La buena noticia',how:'Tocá una sola vez donde quieras: la buena noticia se contagia de persona en persona. Llegá a la meta.',sky:['#A7CFF7','#FFE4AE']},
  ch:{t:'verse',parts:['Por lo tanto, vayan y hagan ',0,' de todas las naciones, bautizándolos en el nombre del Padre y del Hijo y del ',1,' Santo.'],blanks:['discípulos','Espíritu'],bank:['discípulos','amigos','Espíritu','Reino','soldados','Pueblo'],exp:'Esa misión también es para nosotros. Y Jesús prometió: «estoy con ustedes siempre, hasta el fin de los tiempos».',ref:'Mateo 28:18-20 · Juan 21:15-17'}},
 n5:{place:'Hito del camino',title:'Repasá el curso',scene:'hito9',
  text:'¡Llegaste al final de Tras sus pasos! Repasá lo que pasó después de la resurrección.',
  game:{type:'plinko',title:'Caída de respuestas',how:'Leé la pregunta y tocá arriba para soltar la piedrita sobre la respuesta correcta. Rebota en los clavitos, pero siempre cae en la columna donde la soltaste.',sky:['#BFE0FF','#FFF3DD']},
  ch:{t:'order',q:'Ordená lo que pasó después de la resurrección',items:['Las mujeres encuentran la tumba vacía','Jesús camina con dos discípulos hacia Emaús','Tomás ve a Jesús y cree','Jesús da la gran misión en Galilea'],exp:'La historia de Jesús sigue en sus discípulos: la vas a vivir en el próximo curso, Hechos.',ref:'Mateo 28 · Lucas 24 · Juan 20–21'}}
}};
const MAP_PLACES=[
 {id:'nazaret',name:'Nazaret',x:165,y:112,lx:-50,ly:4},{id:'capernaum',name:'Capernaúm',x:196,y:86,lx:-62,ly:-8},
 {id:'jerico',name:'Jericó',x:180,y:244,lx:-38,ly:-10},{id:'bautismo',name:'Jordán (Betábara)',x:201,y:252,lx:14,ly:4},
 {id:'jerusalen',name:'Jerusalén',x:153,y:258,lx:-60,ly:4},{id:'belen',name:'Belén',x:146,y:284,lx:-38,ly:6}
];
const MEDALS=[
 {id:'primer',name:'Primer paso',desc:'Tu primera respuesta correcta.',c:'#FFCF5C',g:'M26 14l3.5 7.4 8.1.9-6 5.6 1.6 8-7.2-4-7.2 4 1.6-8-6-5.6 8.1-.9z',f:1},
 {id:'racha5',name:'En llamas',desc:'Cinco respuestas correctas seguidas.',c:'#EF6F61',g:'M26 12c2 5 9 8.5 9 16a9 9 0 0 1-18 0c0-4.4 2.6-6.2 3.4-9.6 1.8 2 2.1 4.2 1.8 6.3C25 22 27 18 26 12z',f:1},
 {id:'jugador',name:'Gran jugador',desc:'Superá 300 puntos en un solo minijuego.',c:'#7FB7F5',g:'M17 22h18v8a9 9 0 0 1-18 0z M21 18v4 M31 18v4',w:3},
 {id:'perfecto',name:'Etapa perfecta',desc:'Una etapa entera sin errores en las preguntas.',c:'#2FAE7C',g:'M17 26l6 6 12-13',w:4},
 {id:'explorador',name:'Explorador',desc:'Recorré los dos caminos de una bifurcación.',c:'#FFE39A',g:'M26 38V24 M26 24L16 14 M26 24l10-10',w:3.4},
 {id:'cartografo',name:'Cartógrafo',desc:'Acertá los tres mapas.',c:'#9FCBF2',g:'M26 13l4 13-4 13-4-13z M13 26l13-4 13 4-13 4z',f:1},
 {id:'memoria',name:'Memoria de oro',desc:'Completá los tres versículos.',c:'#F3C79A',g:'M16 15h20v22H16z M20 21h12 M20 26h12 M20 31h8',w:2.6},
 {id:'peregrino',name:'Peregrino',desc:'Llegá al final de todas las etapas.',c:'#E8E0F8',g:'M18 38c2-6 4-8 8-8s6 2 8 8 M26 27a5 5 0 1 0 0-10 5 5 0 0 0 0 10',w:2.6}
];
const SKINS=['#D9A777','#C99466','#B88257','#A6724B','#93623F','#7E5133','#6A4229','#53321F'];/* tez de la época: sin pieles muy claras */const SK_OLD=['#F7D7BE','#EEC7A3','#E6B691','#D19A6E','#C08559','#9C6640','#7E4E30','#5A3620'];function skinFix(c){c=String(c||'').toUpperCase();const i=SK_OLD.indexOf(c);if(i>=0)return SKINS[i];const m=/^#([0-9A-F]{6})$/.exec(c);if(!m)return SKINS[2];const n=parseInt(m[1],16),r=n>>16,g=n>>8&255,b=n&255,L=.299*r+.587*g+.114*b,MX=.299*0xD9+.587*0xA7+.114*0x77;if(L<=MX)return c;const k=MX/L;return '#'+[r,g,b].map(v=>Math.round(v*k).toString(16).padStart(2,'0')).join('');}
const HAIRS=['#14100E','#2A1B14','#5B3521','#7A3B1E','#A8743A','#E7C680','#8E8780','#D8D4CE'];
const EYES=['#5A3A22','#8A5A2E','#3F6E3A','#4E7FA8','#6E7A86','#2B2320'];
const OUTFITS=['#5B8DEF','#EF6F61','#2FAE7C','#F2B33D','#9B7BE8'];

const CACHE='tsp-cache-v4';
let branch=null,profiles=[],current=null,saveT=null;
const P=()=>current;
const blank=()=>({done:{},visited:['start'],pos:'start',regions:{},medals:[],maps:[],verses:[],games:{},trivia:0,streak:0,best:0,rankId:null,items:{},gear:{own:[],eq:{}},missions:{},mact:null,exams:{},want:{},lvSeen:0,photo:'',surv:null,attr:null,bonus:0,ins:null,glow:null,story:null,vil:null,behav:null,dones:null,rep:null,secrets:null,relics:null,seen:null,fidDay:null,fidRun:null,fidWeek:null,prayDay:null,badges:null,playMs:0,kh:null,khAv:0,lastBag:null,mat:null,vida:null});
const KEYS=Object.keys(blank());
/* se guarda todo el progreso: las claves de siempre y todas las que el mundo 3D fue sumando (oficios, caminos, huerta, historia…);
   lo que no se puede guardar (o es enorme) se saltea para que el guardado nunca falle */
const NO_SAVE=new Set(['id','name','rama','avatar','demo']);
/* solo datos simples (números, textos, listas y objetos comunes). Un objeto del 3D, del DOM o un arreglo binario
   pegado al perfil hacía que JSON.stringify recorriera escenas enteras (en iPhone eso cierra la pestaña por memoria) */
function plain(v,b){if(v===null)return true;const t=typeof v;if(t==='string'||t==='number'||t==='boolean')return true;if(t!=='object')return false;
  if(--b.n<0)return false;const pr=Object.getPrototypeOf(v);if(Array.isArray(v)){for(let i=0;i<v.length;i++)if(v[i]!==undefined&&!plain(v[i],b))return false;return true;}
  if(pr!==Object.prototype&&pr!==null)return false;for(const k in v){const x=v[k];if(x===undefined||typeof x==='function')continue;if(!plain(x,b))return false;}return true;}
const SKIP=new Set();
function serialize(p){const o={};KEYS.forEach(k=>o[k]=p[k]);let tot=0;
  for(const k of Object.keys(p)){if(k in o||NO_SAVE.has(k))continue;const v=p[k];if(v===undefined||typeof v==='function')continue;
    const b={n:2e4};let ok=false;try{ok=plain(v,b);}catch(e){}
    if(ok){let n=0;try{n=JSON.stringify(v).length;}catch(e){ok=false;}if(ok&&n<3e5&&tot+n<15e5){o[k]=v;tot+=n;continue;}}
    if(!SKIP.has(k)){SKIP.add(k);console.warn('guardado: se saltea',k);try{window.tspMark&&window.tspMark('sinGuardar:'+k);}catch(e){}}}
  return JSON.stringify(o);}
/* el guardado local se agrupa: muchas acciones seguidas del 3D escriben una sola vez (y se escribe sí o sí al salir o pasar a segundo plano) */
let saveL=null,saveP=null;
/* personajes con algo sin mandar a la nube: una pestaña vieja que nadie tocó no tiene nada que mandar y no pisa lo que se jugó en otro aparato */
let svN=0;const porMandar=new Set();
function saveLocal(){clearTimeout(saveL);saveL=null;const p=saveP;saveP=null;if(!p)return;try{localStorage.setItem(CACHE+':'+p.id,serialize(p));}catch(e){}}
function save(){
  if(!current)return;
  playTick();current.gv=Math.max((current.gv||0)+1,current.playMs||0);/* hasta qué momento de juego llega este guardado: fromItem se queda con el más avanzado */porMandar.add(current.id);svN++;
  if(saveP&&saveP!==current)saveLocal();saveP=current;
  if(!saveL)saveL=setTimeout(saveLocal,400);
  clearTimeout(saveT);saveT=setTimeout(pushCloud,1200);
}
/* tiempo jugado: se cuenta cada 15 s, en cada guardado y al salir; la sala de carga no gasta las horas gratis */
var playT=Date.now();
function playTick(sale){const n=Date.now(),d=n-playT;playT=n;if(!current||(document.hidden&&!sale)||d>60000||document.querySelector('.v3lobby'))return;current.playMs=(current.playMs||0)+d;}
/* al salir o esconderse se guarda siempre (también los minutos caminados sin ningún logro). Si otra pestaña de este aparato ya guardó algo más nuevo, no se pisa */
function guardaYa(){if(!document.hidden||!playTick.h)playTick(true);playTick.h=document.hidden;if(!saveP&&current){try{const o=JSON.parse(localStorage.getItem(CACHE+':'+current.id)||'null');if(o&&(avance(o)>avance(current)||(o.playMs||0)>(current.playMs||0)))return;}catch(e){}saveP=current;}saveLocal();}
const avance=p=>p.gv!=null?p.gv:(p.playMs||0);
addEventListener('pagehide',()=>guardaYa());document.addEventListener('visibilitychange',()=>{if(document.hidden)guardaYa();else{playT=Date.now();playTick.h=false;}});
/* resumen legible para el Campus (campo "campus" de la colección Perfiles, JSON):
   horas de juego, etapas, exámenes (aprobado, nota, intentos), nivel, insignias, dones (elecciones de rol) y frutos (acciones) */
function campusSummary(p){const ex=p.exams||{},exams={};REGIONS.forEach(R=>{const e=ex[R.id];if(e)exams[R.id]={etapa:R.name,aprobado:!!e.passed,nota:e.best||0,de:e.of||0,intentos:e.tries||(e.hist||[]).length||1,fecha:e.at||null};});
  let lv=1;try{lv=lvOf(total(p));}catch(e){}
  return {v:1,rama:branch,horas:Math.round((p.playMs||0)/36e5*10)/10,etapas:stagesDone(p),etapasTotal:REGIONS.length,examenes:exams,nivel:lv,puntos:total(p),insignias:(p.badges||[]).map(b=>({curso:b.name,don:b.donName||null,fecha:b.at})),dones:p.dones||{},frutos:(branch==='ados'&&window.W3&&W3.fruitVals)?W3.fruitVals():{},acciones:p.behav||{},vidaReal:Object.entries(p.vida||{}).map(([id,v])=>({id,fecha:v.d,texto:v.t})),sabiduriaMaterial:(p.mat&&p.mat.sabi)||0,actualizado:new Date().toISOString()};}
/* el progreso de cada personaje llega al panel de tutores de Habitat (pestaña Kids & Hero), para que lo acompañen y lo afirmen.
   Solo con cuenta; se manda cada 3 minutos o enseguida si hubo un logro nuevo (etapa, nivel, examen o insignia). */
const KHT_API='https://www.habitat-cfm.org/api/kh-jugador';let khtLast=0,khtFp='';
function khTutores(p,cs){try{const u=khUid();if(!u||p.demo)return;const fp=[cs.etapas,cs.nivel,Object.keys(cs.examenes||{}).filter(k=>cs.examenes[k].aprobado).length,(cs.insignias||[]).length].join('-');if(fp===khtFp&&Date.now()-khtLast<18e4)return;khtFp=fp;khtLast=Date.now();
  fetch(KHT_API,{method:'POST',body:JSON.stringify({perfil:p.id,socio:u,email:khMail(),apodo:p.name,rama:branch==='ados'?'hero':'kids',edad:(p.avatar||{}).age||0,campus:cs,tester:KH_TESTER}),headers:{'Content-Type':'text/plain'},keepalive:true,credentials:'omit',mode:'cors'}).catch(()=>{});}catch(e){}}
async function pushCloud(){
  const p=current,n=svN;if(!p||p.demo||!porMandar.has(p.id))return;
  try{
    const cs=campusSummary(p);
    await patchItemFields('Perfiles',p.id,{estado:serialize(p),avatar:JSON.stringify(p.avatar),edad:p.avatar.age,puntos:total(p),etapas:stagesDone(p),medallas:p.medals.length,nivel:cs.nivel,horas:cs.horas,campus:JSON.stringify(cs)});
    if(p.rankId)await patchItemFields('Ranking',p.rankId,{apodo:p.name,avatar:JSON.stringify(p.avatar),puntos:total(p),etapas:stagesDone(p)});
    if(svN===n)porMandar.delete(p.id);khTutores(p,cs);
  }catch(e){console.warn(e);clearTimeout(saveT);saveT=setTimeout(pushCloud,8000);}
}
/* jugó en dos aparatos y cada copia tiene algo que la otra no (una parada hecha sin señal, por ejemplo): a la que va adelante («a») se le suma lo que solo está en la otra.
   Son cosas que una vez hechas quedan: paradas, misiones, desafíos aprobados, estrellas, objetos, lugares secretos y prendas. Lo que se gasta (dinero, comida, casa) queda como en «a». Devuelve si sumó algo */
function une(a,b){let n=0;const m=Math.max,O=k=>a[k]=a[k]||{},L=k=>a[k]=a[k]||[];
  for(const k of ['done','missions','items','secrets','vida'])for(const x in b[k]||{})if(!O(k)[x]&&(b[k][x]||!(x in a[k]))){a[k][x]=b[k][x];n++;}
  for(const x in b.games||{})if(b.games[x]>(O('games')[x]||0)){a.games[x]=b.games[x];n++;}
  for(const x in b.exams||{}){const e=b.exams[x],y=O('exams')[x];if(e&&(!y||e.passed&&!y.passed)){a.exams[x]=e;n++;}else if(e&&!e.passed===!y.passed)for(const k of ['best','pts'])if(e[k]>(y[k]||0)){y[k]=e[k];n++;}}
  for(const x in b.regions||{}){const e=b.regions[x],y=O('regions')[x];if(e&&(!y||e.complete&&!y.complete)){a.regions[x]={...y,...e,trivia:m(e.trivia||0,y&&y.trivia||0)};n++;}else if(e&&y.complete&&e.stars>(y.stars||0)){y.stars=e.stars;n++;}}
  for(const k of ['visited','medals','maps','verses'])for(const x of b[k]||[])if(!L(k).includes(x)){a[k].push(x);n++;}
  for(const [k,c] of [['badges','course'],['relics','n']])for(const x of b[k]||[])if(x&&!L(k).some(y=>y[c]===x[c])){a[k].push(x);n++;}
  const bolsa=(a.surv&&a.surv.bag&&a.surv.bag.own)||[];for(const x of [...(b.gear&&b.gear.own)||[],...(b.surv&&b.surv.bag&&b.surv.bag.own)||[]]){const g=O('gear');g.own=g.own||[];if(!g.own.includes(x)&&!bolsa.includes(x)){g.own.push(x);n++;}}
  for(const k of ['trivia','bonus','best','lvSeen','playMs'])if((b[k]||0)>(a[k]||0))n++;
  if(n){if(a.mact&&(a.missions||{})[a.mact.id])a.mact=null;const gv=m(avance(a),avance(b))+1;for(const k of ['trivia','bonus','best','lvSeen','playMs'])a[k]=m(a[k]||0,b[k]||0);a.gv=gv;}return n>0;}
function fromItem(it){
  let st={},loc=null,av={};
  try{st=JSON.parse(it.estado||'{}');}catch(e){}
  try{loc=JSON.parse(localStorage.getItem(CACHE+':'+it._id)||'null');}catch(e){}
  try{av=JSON.parse(it.avatar||'{}');}catch(e){}
  const cloud={...blank(),...st},local=loc?{...blank(),...loc}:null;
  /* va adelante la copia con más juego encima. Empate (o perfiles viejos, sin horas): la que tiene más hecho, y después la de más minutos. De la otra se suma lo que falte */
  const hecho=p=>Object.keys(p.done).length+gamesTotal(p)+Object.keys(p.missions||{}).length+Object.keys(p.exams||{}).length;
  const useLocal=!!local&&([avance(local)-avance(cloud),hecho(local)-hecho(cloud),(local.playMs||0)-(cloud.playMs||0)].find(d=>d!==0)||0)>0,p=useLocal?local:cloud;let sumo=false;try{sumo=!!local&&une(p,useLocal?cloud:local);}catch(e){console.warn(e);}if(useLocal||sumo)porMandar.add(it._id);
  return {...p,id:it._id,name:it.apodo||'Jugador',rama:it.rama,avatar:{g:'chica',age:12,skin:'#E6B691',hair:'#2A1B14',outfit:'#5B8DEF',...av}};
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=s=>document.querySelector(s);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mult=s=>s>=5?2:s>=3?1.5:1;
const fmt=n=>Math.round(n).toLocaleString('es-AR');
const ageFactor=a=>.7+(Math.min(18,Math.max(6,a||12))-6)/12*.42;
const gamesTotal=p=>Object.values(p.games).reduce((a,b)=>a+b,0);
const totalRaw=p=>p.trivia+gamesTotal(p)+Object.keys(p.items||{}).length*25+Object.keys(p.missions||{}).length*50+Object.values(p.exams||{}).reduce((s,e)=>s+(e.pts||0),0)+(p.bonus||0);
/* los puntos se muestran con una cifra más (×10): lo guardado no cambia, solo cómo se cuenta y se ve. Los niveles quedan iguales. */
const PX=10;
const total=p=>{const t=totalRaw(p),c=khCap(p);return PX*(c==null?t:Math.min(t,c));};
function shade(hex,amt){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const t=amt<0?0:255,k=Math.abs(amt);r=Math.round(r+(t-r)*k);g=Math.round(g+(t-g)*k);b=Math.round(b+(t-b)*k);return '#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1);}
const STAR=on=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z" fill="${on?'#F2B33D':'#DCE6F7'}" stroke="${on?'#FFE39A':'#C9D6EC'}" stroke-width="1"/></svg>`;
/* estrellas de los minijuegos: 1, 2 o 3 según tu mejor marca. Kids pide menos. Cada estrella nueva suma puntos y, al juntar varias, llega un premio */
const MG_ST={slide:[200,450,800],blocks:[150,350,600],run:[150,350,600],hop:[160,380,650],voices:[80,160,240]};
const mgT=type=>{const b=MG_ST[type]||[100,220,350],k=branch==='ados'?1:.65;return b.map(v=>Math.round(v*k/5)*5);};
const mgStars=(type,sc)=>{const t=mgT(type);return sc>=t[2]?3:sc>=t[1]?2:sc>=t[0]?1:0;};
const mgNext=(type,sc)=>{const t=mgT(type);return t.find(v=>sc<v);};
const mgStarRow=(n,cls)=>`<span class="mgst${cls?' '+cls:''}">${[1,2,3].map(k=>`<i class="${k<=n?'on':''}">${STAR(k<=n)}</i>`).join('')}</span>`;
const MG_PRIZE=[10,25,50,80,120,160];
function mgStarsTotal(p){let n=0;for(const id in (p.games||{})){const nd=NODES[id];if(nd&&nd.game)n+=mgStars(nd.game.type,p.games[id]);}return n;}
const coin=(m,size=52)=>`<svg class="coin" width="${size}" height="${size}" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" fill="${m.c}"/><circle cx="26" cy="26" r="19" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/><path d="${m.g}" fill="${m.f?'#22407F':'none'}" stroke="#22407F" stroke-width="${m.w||0}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

let uid=0;
function body(a){const age=a.age||14,kid=age<13,teen=age<18;return {leg:kid?14:teen?18:21,bh:kid?18:teen?22:25,hr:kid?12.5:teen?11.6:11};}
/* el aspecto puede venir de otra cuenta (Ranking): colores que son colores y fotos que son fotos */
const COLOR=(c,d)=>/^#[0-9a-f]{3,8}$/i.test(c||'')?c:d,FOTO=f=>typeof f==='string'&&/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(f);
const avOk=a=>({...(a&&typeof a==='object'?a:{}),hair:COLOR(a&&a.hair,'#2A1B14'),outfit:COLOR(a&&a.outfit,'#5B8DEF'),eye:COLOR(a&&a.eye,'#5A3A22'),age:+(a&&a.age)||14});
function avatarSVG(a){a=Object.assign({},avOk(a),{skin:skinFix(a&&a.skin)});
  const u='a'+(uid++),{leg,bh,hr}=body(a),top=-(leg+bh),hy=top-hr+2.5;
  const dark=shade(a.outfit,-.22),pants='#34426E';
  const back=a.g==='chica'?`<path d="M${-hr-2} ${hy-2} Q${-hr-4} ${hy+hr+10} ${-hr+1} ${hy+hr+12} L${hr-1} ${hy+hr+12} Q${hr+4} ${hy+hr+10} ${hr+2} ${hy-2}Z" fill="${a.hair}"/>`:'';
  const front=a.g==='chica'
   ?`<path d="M${-hr-1} ${hy+2} Q${-hr-1} ${hy-hr-4} 0 ${hy-hr-1.5} Q${hr+1} ${hy-hr-4} ${hr+1} ${hy+2} Q${hr-2} ${hy-5} 3 ${hy-6.5} Q-4 ${hy-5} ${-hr-1} ${hy+2}Z" fill="${a.hair}"/><circle cx="${hr-1.5}" cy="${hy-6.5}" r="2.6" fill="#FFCF5C"/>`
   :`<path d="M${-hr-.6} ${hy+.5} Q${-hr-1.5} ${hy-hr-5} 1 ${hy-hr-2.5} Q${hr+2} ${hy-hr-4} ${hr+.6} ${hy+.5} L${hr-1.2} ${hy-3.5} Q3 ${hy-9} ${-hr+1.4} ${hy-3.8}Z" fill="${a.hair}"/>`;
  return `<g class="av"><defs><linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(a.outfit,.12)}"/><stop offset="1" stop-color="${dark}"/></linearGradient><radialGradient id="${u}f" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="${shade(a.skin,.22)}"/><stop offset="1" stop-color="${a.skin}"/></radialGradient></defs>
  <ellipse rx="15" ry="3.8" fill="#22407F" opacity=".16"/><g class="bob">
   <g class="leg l"><rect x="-7" y="${-leg}" width="5.6" height="${leg}" rx="2.8" fill="${pants}"/><ellipse cx="-4.4" cy="-1" rx="3.8" ry="2.2" fill="#fff"/></g>
   <g class="leg r"><rect x="1.4" y="${-leg}" width="5.6" height="${leg}" rx="2.8" fill="${pants}"/><ellipse cx="4.4" cy="-1" rx="3.8" ry="2.2" fill="#fff"/></g>
   ${back}
   <g class="arm l"><rect x="-15.5" y="${top+3}" width="5.2" height="${bh-6}" rx="2.6" fill="${dark}"/><circle cx="-12.9" cy="${top+bh-2}" r="2.8" fill="${a.skin}"/></g>
   <g class="arm r"><rect x="10.3" y="${top+3}" width="5.2" height="${bh-6}" rx="2.6" fill="${dark}"/><circle cx="12.9" cy="${top+bh-2}" r="2.8" fill="${a.skin}"/></g>
   <rect x="-11" y="${top}" width="22" height="${bh+3}" rx="9" fill="url(#${u}b)"/>
   <path d="M-5.5 ${top+1} Q0 ${top+6.5} 5.5 ${top+1}" stroke="rgba(255,255,255,.55)" fill="none" stroke-width="1.8" stroke-linecap="round"/>
   <circle cx="0" cy="${hy}" r="${hr}" fill="url(#${u}f)"/>
   ${front}
   <ellipse cx="-4" cy="${hy+1.6}" rx="1.6" ry="2" fill="#1A2B57"/><ellipse cx="4" cy="${hy+1.6}" rx="1.6" ry="2" fill="#1A2B57"/>
   <circle cx="-3.5" cy="${hy+.9}" r=".6" fill="#fff"/><circle cx="4.5" cy="${hy+.9}" r=".6" fill="#fff"/>
   <circle cx="-6.8" cy="${hy+5.2}" r="2" fill="#EF6F61" opacity=".28"/><circle cx="6.8" cy="${hy+5.2}" r="2" fill="#EF6F61" opacity=".28"/>
   <path d="M-2.8 ${hy+5.4} Q0 ${hy+7.8} 2.8 ${hy+5.4}" stroke="#1A2B57" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  </g></g>`;
}
/* si el personaje tiene foto de la cara (sacada del modelo 3D al crearlo), se usa esa; si no, el dibujo de siempre */
const headBox=a=>{a=avOk(a);if(FOTO(a.face)){const u='f'+(uid++);return `<defs><clipPath id="${u}"><circle cx="0" cy="-62" r="21"/></clipPath></defs><circle cx="0" cy="-62" r="21.5" fill="#E9DDC4"/><image href="${a.face}" x="-22" y="-84" width="44" height="44" clip-path="url(#${u})" preserveAspectRatio="xMidYMid slice"/>`;}const {leg,bh,hr}=body(a),hy=-(leg+bh)-hr+2.5;return `<g transform="translate(0,${-62-hy})">${avatarSVG(a)}</g>`;};

const T=(x,y,s,inner)=>`<g transform="translate(${x},${y}) scale(${s})">${inner}</g>`;
const SKY={dawn:['#9DBDF2','#FFD4C2'],day:['#86C1F4','#EAF5FF'],dusk:['#8C8FDB','#FFC59C'],night:['#1E2C66','#5468B4'],desert:['#F3BC7E','#FFE8C2'],gold:['#A7CFF7','#FFE4AE'],temple:['#F7E6C6','#FFF7E8']};
function defs(u){return `<defs>
<radialGradient id="${u}gl"><stop offset="0" stop-color="#FFF8DE" stop-opacity=".95"/><stop offset=".45" stop-color="#FFE9A8" stop-opacity=".42"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
<linearGradient id="${u}cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DDE9FA"/></linearGradient>
<radialGradient id="${u}sun" cx=".42" cy=".38"><stop offset="0" stop-color="#FFFCEB"/><stop offset="1" stop-color="#FFC94D"/></radialGradient>
<linearGradient id="${u}wa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93D3F6"/><stop offset="1" stop-color="#3F88CF"/></linearGradient>
<linearGradient id="${u}sa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6D9A6"/><stop offset="1" stop-color="#D9A562"/></linearGradient>
<linearGradient id="${u}wo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C38E58"/><stop offset="1" stop-color="#8B5B32"/></linearGradient>
<linearGradient id="${u}st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF2E1"/><stop offset="1" stop-color="#DCC7A2"/></linearGradient>
<linearGradient id="${u}lp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF7D6" stop-opacity="0"/><stop offset=".7" stop-color="#FFF4C8" stop-opacity=".75"/><stop offset="1" stop-color="#FFE8A0" stop-opacity=".95"/></linearGradient>
<linearGradient id="${u}lf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7DBE6A"/><stop offset="1" stop-color="#3F8348"/></linearGradient>
</defs>`;}
let hn=0;
const A={
 sky:(u,k)=>{const [a,b]=SKY[k];return `<linearGradient id="${u}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><rect x="-400" y="-100" width="1200" height="400" fill="url(#${u}sky)"/>`;},
 stars:u=>[[18,20],[46,48],[80,16],[120,40],[150,12],[178,52],[262,64],[296,22],[306,60],[30,82],[100,76],[140,88],[220,18],[240,80]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3?.8:1.4}" fill="#fff" opacity="${i%2?.55:.95}"/>`).join(''),
 cloud:(u,w,o=1)=>{const r=w/4;return `<g fill="url(#${u}cl)" opacity="${o}"><ellipse cx="0" cy="${r*.4}" rx="${w*.5}" ry="${r*.72}"/><circle cx="${-w*.22}" cy="${r*.1}" r="${r*.92}"/><circle cx="${w*.04}" cy="${-r*.4}" r="${r*1.22}"/><circle cx="${w*.28}" cy="${r*.12}" r="${r*.84}"/></g>`;},
 glow:(u,r,o=1)=>`<circle r="${r}" fill="url(#${u}gl)" opacity="${o}"/>`,
 sun:(u,r)=>A.glow(u,r*3)+`<circle r="${r}" fill="url(#${u}sun)"/>`,
 moon:u=>A.glow(u,40)+`<path d="M4 -13 A13 13 0 1 0 4 13 A10 10 0 1 1 4 -13Z" fill="#FFF6DD"/>`,
 star:(u,s)=>A.glow(u,s*5)+`<path d="M0 ${-s*2.2} Q${s*.28} ${-s*.28} ${s*2.2} 0 Q${s*.28} ${s*.28} 0 ${s*2.2} Q${-s*.28} ${s*.28} ${-s*2.2} 0 Q${-s*.28} ${-s*.28} 0 ${-s*2.2}Z" fill="#FFF7D6"/><path d="M0 ${-s} Q${s*.15} ${-s*.15} ${s} 0 Q${s*.15} ${s*.15} 0 ${s} Q${-s*.15} ${s*.15} ${-s} 0 Q${-s*.15} ${-s*.15} 0 ${-s}Z" fill="#fff" transform="rotate(45)"/>`,
 sparkles:(u,n=7,R=40)=>Array.from({length:n},(_,i)=>{const a=i/n*6.28,r=R*(.5+((i*37)%10)/14),s=2+(i%3);return `<path transform="translate(${Math.cos(a)*r},${Math.sin(a)*r*.7})" d="M0 ${-s*2} Q${s*.2} ${-s*.2} ${s*2} 0 Q${s*.2} ${s*.2} 0 ${s*2} Q${-s*.2} ${s*.2} ${-s*2} 0 Q${-s*.2} ${-s*.2} 0 ${-s*2}Z" fill="#FFF4C4"/>`;}).join(''),
 hills:(u,y,c1,c2,amp=28,ph=0)=>{const id=u+'h'+(hn++);return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><path d="M-20 ${y} C 50 ${y-amp+ph} 110 ${y-amp*.15} 170 ${y-amp*.55} S 290 ${y-amp*1.05+ph} 340 ${y-amp*.3} V200 H-20Z" fill="url(#${id})"/>`;},
 ground:(u,y,c1,c2)=>{const id=u+'h'+(hn++);return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><path d="M-20 ${y} Q160 ${y-8} 340 ${y} V200 H-20Z" fill="url(#${id})"/>`;},
 house:u=>`<g><rect x="-18" y="-26" width="36" height="26" rx="2" fill="url(#${u}st)"/><rect x="-20" y="-30" width="40" height="5" rx="2" fill="#CDB38B"/><path d="M-5 0 V-9 a5 5 0 0 1 10 0 V0Z" fill="#7A563E"/><rect x="8" y="-20" width="6" height="6" rx="1.4" fill="#FFD77A"/><rect x="-14" y="-20" width="5" height="5" rx="1.2" fill="#FFE4A0" opacity=".8"/></g>`,
 stable:u=>`<g><path d="M-48 -40 Q0 -64 48 -40 Z" fill="#A27447"/><path d="M-48 -40 Q0 -60 48 -40" stroke="#C99A62" stroke-width="3" fill="none"/><rect x="-44" y="-40" width="5" height="40" rx="2" fill="#7E5634"/><rect x="39" y="-40" width="5" height="40" rx="2" fill="#7E5634"/><rect x="-39" y="-40" width="78" height="40" fill="#3A2D52" opacity=".78"/>${T(0,-12,1,A.glow(u,38))}<path d="M-15 -14 L15 -14 L10 -1 L-10 -1Z" fill="url(#${u}wo)"/><path d="M-13 -15 Q0 -23 13 -15" stroke="#F6D47E" stroke-width="3.2" fill="none"/><ellipse cx="0" cy="-17" rx="6" ry="3.4" fill="#FFF8E6"/><rect x="-50" y="-2" width="100" height="4" rx="2" fill="#D7B06A"/></g>`,
 temple:u=>`<g><rect x="-64" y="-8" width="128" height="8" rx="2" fill="#D8C49A"/><rect x="-58" y="-14" width="116" height="7" rx="2" fill="#E7D7B3"/><rect x="-52" y="-60" width="104" height="47" fill="url(#${u}st)"/>${[-44,-26,-8,10,28,44].map(c=>`<rect x="${c-3.2}" y="-58" width="6.4" height="44" rx="2" fill="#E9DDC2"/><rect x="${c-1}" y="-58" width="1.2" height="44" fill="#fff" opacity=".7"/>`).join('')}<path d="M-60 -60 L0 -82 L60 -60Z" fill="#EBDDBB"/><path d="M-60 -60 L60 -60" stroke="#E9A52C" stroke-width="3"/><rect x="-10" y="-34" width="20" height="21" rx="9" fill="#6E5440"/></g>`,
 walls:u=>`<g fill="url(#${u}st)"><rect x="-70" y="-24" width="140" height="24"/>${[-70,-30,10,50].map(c=>`<rect x="${c}" y="-38" width="20" height="38" rx="2"/>`).join('')}<rect x="-8" y="-58" width="26" height="58" rx="2" fill="#F5E6C6"/><path d="M-8 -58 L5 -68 L18 -58Z" fill="#E9A52C"/></g>`,
 palm:u=>`<g><path d="M0 0 Q-4 -24 2 -46" stroke="url(#${u}wo)" stroke-width="5.5" fill="none" stroke-linecap="round"/><g fill="url(#${u}lf)"><path d="M2 -46 Q-16 -56 -30 -40 Q-14 -48 2 -46Z"/><path d="M2 -46 Q20 -58 32 -40 Q16 -50 2 -46Z"/><path d="M2 -46 Q-8 -66 -22 -62 Q-8 -58 2 -46Z"/><path d="M2 -46 Q12 -68 26 -60 Q12 -58 2 -46Z"/></g></g>`,
 tree:u=>`<g><rect x="-3.5" y="-26" width="7" height="26" rx="3" fill="url(#${u}wo)"/><circle cx="0" cy="-36" r="17" fill="#5E9B52"/><circle cx="-11" cy="-27" r="11" fill="#6FB062"/><circle cx="11" cy="-28" r="11" fill="#6FB062"/><circle cx="-5" cy="-42" r="7" fill="#8DC77B" opacity=".8"/></g>`,
 sheep:u=>`<g><rect x="-8" y="-5" width="3" height="9" rx="1.5" fill="#4B4440"/><rect x="5" y="-5" width="3" height="9" rx="1.5" fill="#4B4440"/><g fill="#FBF8F2"><circle cx="-7" cy="-9" r="6.5"/><circle cx="0" cy="-12" r="7.5"/><circle cx="7" cy="-9" r="6.5"/><ellipse cx="0" cy="-7" rx="12" ry="6"/></g><ellipse cx="13" cy="-11" rx="4.6" ry="4" fill="#4B4440"/><circle cx="14.4" cy="-12" r=".8" fill="#fff"/></g>`,
 lamb:u=>`<g>${A.glow(u,34)}<g transform="scale(1.3)">${A.sheep(u)}</g></g>`,
 camel:(u,c='#B98B5A')=>`<g fill="${c}"><path d="M-24 -18 Q-20 -36 -8 -25 Q0 -40 11 -25 L18 -25 Q20 -38 29 -38 L34 -36 L30 -31 L26 -15 L11 -12 L-21 -12Z"/>${[-19,-11,8,16].map(x=>`<rect x="${x}" y="-14" width="3.4" height="14" rx="1.5"/>`).join('')}</g>`,
 donkey:u=>`<g fill="#9C9188"><ellipse cx="0" cy="-16" rx="15" ry="8"/><path d="M12 -20 L22 -30 L26 -27 L18 -16Z"/><path d="M21 -31 l-1 -7 l3 6Z M24 -30 l1 -7 l1 7Z" fill="#7D736B"/>${[-10,-4,6,11].map(x=>`<rect x="${x}" y="-10" width="3" height="10" rx="1.4"/>`).join('')}</g>`,
 dove:u=>`<g>${A.glow(u,34)}<g fill="#FFFFFF"><path d="M-28 -6 Q-12 -24 0 -2 Q12 -24 28 -6 Q12 -9 4 4 L0 13 L-4 4 Q-12 -9 -28 -6Z"/><circle cx="0" cy="-2" r="4.2"/></g><path d="M-1 1 l1 2.5 l1 -2.5Z" fill="#F2B33D"/></g>`,
 figure:(u,robe,o={})=>`<g>${o.staff?`<path d="M14 0 L14 -46 Q14 -52 9 -50" stroke="#8B5B32" stroke-width="2.4" fill="none" stroke-linecap="round"/>`:''}<path d="M-11 0 Q-12 -20 -7 -31 Q0 -35 7 -31 Q12 -20 11 0Z" fill="${robe}"/><path d="M-11 0 Q-12 -20 -7 -31 Q-3 -33 -1 -33 Q-6 -18 -4 0Z" fill="#fff" opacity=".18"/><circle cy="-38" r="5.6" fill="#E3B48C"/><path d="M-7 -36 Q-7 -46 0 -46 Q7 -46 7 -36 Q8 -30 6 -26 L-6 -26 Q-8 -30 -7 -36Z" fill="${o.scarf||shade(robe,.35)}"/>${o.crown?`<path d="M-5 -45 l1.5 -5 l2 3 l1.5 -4 l1.5 4 l2 -3 l1.5 5Z" fill="#F2B33D"/>`:''}</g>`,
 people:(u,n=3)=>Array.from({length:n},(_,i)=>T(i*16-((n-1)*8),i%2*3,.8-(i%2)*.06,A.figure(u,['#7E9BD0','#C9876A','#9AB072','#B08CC9','#D3A35E'][i%5]))).join(''),
 lightP:(u,h=150)=>`<g><rect x="-17" y="${-h}" width="34" height="${h}" rx="17" fill="url(#${u}lp)"/>${A.glow(u,32)}</g>`,
 presence:u=>`<g>${A.glow(u,46)}<ellipse cx="0" cy="-20" rx="9" ry="20" fill="#FFF8E2" opacity=".85"/><circle cy="-44" r="6.5" fill="#FFFDF4"/>${A.sparkles(u,6,26)}</g>`,
 rays:u=>`<path d="M-16 -20 L16 -20 L80 200 L-80 200Z" fill="#FFF6D2" opacity=".28"/><path d="M-6 -20 L6 -20 L34 200 L-34 200Z" fill="#FFF6D2" opacity=".35"/>`,
 gifts:u=>`<g>${A.glow(u,32)}<rect x="-28" y="-15" width="17" height="15" rx="2" fill="#F2B33D"/><rect x="-21" y="-15" width="3" height="15" fill="#C47F14"/><path d="M-5 0 L-5 -12 Q2 -21 9 -12 L9 0Z" fill="#C08559"/><rect x="14" y="-11" width="15" height="11" rx="3" fill="#7FB7F5"/><rect x="20" y="-11" width="2.4" height="11" fill="#fff" opacity=".7"/></g>`,
 scroll:u=>`<g>${A.glow(u,72)}<rect x="-58" y="-27" width="116" height="62" rx="5" fill="#FBF3E2"/><rect x="-65" y="-31" width="11" height="70" rx="5.5" fill="url(#${u}wo)"/><rect x="54" y="-31" width="11" height="70" rx="5.5" fill="url(#${u}wo)"/><path d="M-44 -12 H40 M-44 0 H30 M-44 12 H36 M-44 24 H18" stroke="#C9AE80" stroke-width="3" stroke-linecap="round"/></g>`,
 river:(u,y)=>`<path d="M-20 ${y} Q80 ${y-6} 160 ${y+2} T340 ${y-2} V${y+24} Q240 ${y+19} 160 ${y+26} T-20 ${y+24}Z" fill="url(#${u}wa)"/>`,
 waves:u=>`<path d="M0 0 h40 M70 4 h28 M130 -2 h44 M210 3 h34 M270 -1 h30" stroke="#E4F5FF" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>`,
 ripples:u=>`<g>${A.glow(u,44)}<ellipse rx="40" ry="7" fill="none" stroke="#E4F5FF" stroke-width="2"/><ellipse rx="22" ry="4" fill="none" stroke="#fff" stroke-width="2"/></g>`,
 reeds:u=>`<g stroke="#5F8A3F" stroke-width="3" stroke-linecap="round" fill="none"><path d="M0 0 q-4 -20 -2 -34"/><path d="M6 0 q2 -22 6 -30"/><path d="M-6 0 q-6 -14 -10 -22"/></g><ellipse cx="-2" cy="-34" rx="2.6" ry="6.5" fill="#7A5436"/>`,
 rocks:u=>`<g><path d="M-24 0 L-17 -15 L-3 -19 L8 -8 L10 0Z" fill="#B49A7C"/><path d="M-17 -15 L-3 -19 L-6 -10Z" fill="#D4BFA1"/><path d="M4 0 L14 -12 L26 -10 L30 0Z" fill="#9C8167"/></g>`,
 bench:u=>`<g><rect x="-32" y="-10" width="64" height="7" rx="2" fill="url(#${u}wo)"/><rect x="-26" y="-3" width="5" height="12" fill="#7E5634"/><rect x="21" y="-3" width="5" height="12" fill="#7E5634"/></g>`,
 plank:u=>`<g><rect x="-24" y="-4" width="48" height="8" rx="2" fill="#D9A56A"/><path d="M-18 -1 h10 M2 1 h12" stroke="#B57E45" stroke-width="1.2"/></g>`,
 tent:(u,c)=>`<g><path d="M-22 0 L0 -28 L22 0Z" fill="${c}"/><path d="M0 -28 L22 0 L8 0Z" fill="#000" opacity=".1"/><path d="M-4 0 L0 -12 L4 0Z" fill="#5B3B2A"/></g>`,
 fire:u=>`<g>${A.glow(u,24)}<path d="M-6 0 Q-7 -12 0 -18 Q7 -12 6 0Z" fill="#FFB547"/><path d="M-3 0 Q-3 -7 0 -10 Q3 -7 3 0Z" fill="#FFF0B0"/><rect x="-10" y="0" width="20" height="3" rx="1.5" fill="#7E5634"/></g>`,
 columns:u=>`<rect x="-20" y="128" width="360" height="60" fill="#E2CFA8"/>${[18,82,238,302].map(c=>`<rect x="${c-11}" y="-10" width="22" height="142" rx="3" fill="url(#${u}st)"/><rect x="${c-3}" y="-10" width="2" height="142" fill="#fff" opacity=".6"/><rect x="${c-15}" y="-10" width="30" height="9" rx="2" fill="#EBDDBB"/>`).join('')}`
};

const fam=u=>`<g>${T(-16,0,1,A.figure(u,'#9B7650',{staff:1,scarf:'#E8D6B8'}))}${T(14,0,1,A.donkey(u))}${T(14,-12,.82,A.figure(u,'#5E8FD6',{scarf:'#EEF4FF'}))}</g>`;
const SCENES={
 nac_n1:u=>({sky:'dawn',dur:8,
  bg:T(258,118,1,A.sun(u,15))+T(60,40,1,A.cloud(u,74))+T(232,30,1,A.cloud(u,52,.9))+A.hills(u,122,'#C9B7EA','#A592D0',26)+T(150,130,1.25,A.house(u))+T(208,134,.92,A.house(u))+T(272,140,.9,A.palm(u))+A.hills(u,150,'#9A89C8','#7B6AB0',12,4)+T(176,150,.9,A.figure(u,'#5E8FD6',{scarf:'#EEF4FF'})),
  actors:{light:u=>A.lightP(u,150),spk:u=>A.sparkles(u,8,40)},
  tl:[['light',1,2.6,{x:160,y:96,o:0},{x:160,y:130,o:1}],['spk',2.4,3.6,{x:160,y:110,o:0,s:.5},{x:160,y:110,o:1,s:1.1}],['spk',3.6,8,{x:160,y:110,o:1,s:1.1,r:0},{x:160,y:110,o:.7,s:1.2,r:30}]],
  caps:[[0,'Nazaret, una mañana tranquila en Galilea.'],[2.5,'Una luz llena la casa de una joven llamada María.'],[5.2,'El ángel Gabriel le trae una noticia que cambia la historia.']]}),
 nac_n2:u=>({sky:'dusk',dur:8,
  bg:T(60,46,1,A.cloud(u,70,.9))+T(250,36,1,A.cloud(u,50,.8))+A.hills(u,116,'#D9A9C4','#B07BA6',30)+`<path d="M110 190 C150 156 170 132 168 114 L176 114 C180 134 200 156 252 190Z" fill="url(#${u}sa)" opacity=".95"/>`+T(46,142,.95,A.palm(u))+T(292,152,1.1,A.palm(u))+`<g transform="translate(236,152)"><rect x="-2" y="-30" width="4" height="30" fill="#7E5634"/><rect x="-27" y="-40" width="54" height="15" rx="4" fill="#F6E3B8"/><text y="-29" font-family="Fraunces,serif" font-weight="700" font-size="9" text-anchor="middle" fill="#7A5200">BELÉN</text></g>`,
  actors:{sun:u=>A.sun(u,18),fam:u=>fam(u)},
  tl:[['sun',0,8,{x:252,y:86},{x:252,y:104}],['fam',0,7,{x:340,y:162,s:.95},{x:200,y:150,s:.78}]],
  caps:[[0,'César Augusto ordena un censo en todo el imperio.'],[2.6,'Cada familia debe registrarse en su ciudad.'],[5.2,'José y María emprenden el camino a Belén.']]}),
 nac_n3:u=>({sky:'night',dur:8,
  bg:A.stars(u)+A.hills(u,130,'#4A5FA8','#2E3F86',24)+T(66,140,.72,A.house(u))+T(102,144,.6,A.house(u))+T(288,142,.66,A.house(u))+T(196,158,1.12,A.stable(u)),
  actors:{star:u=>A.star(u,5),beam:u=>`<path d="M0 0 L-34 118 L34 118Z" fill="#FFF3C4" opacity=".25"/>`,baby:u=>A.glow(u,34)},
  tl:[['star',.4,2.6,{x:200,y:-10,o:0,s:.4},{x:200,y:32,o:1,s:1}],['beam',2.6,3.6,{x:200,y:34,o:0},{x:200,y:34,o:1}],['baby',3.6,5.2,{x:196,y:142,o:0,s:.5},{x:196,y:142,o:1,s:1.2}],['baby',5.2,8,{x:196,y:142,o:1,s:1.2},{x:196,y:142,o:.85,s:1}]],
  caps:[[0,'Belén está repleta de viajeros por el censo.'],[2.6,'Una estrella brilla sobre un establo.'],[5.2,'En un pesebre, María acuesta a su bebé.']]}),
 nac_fA:u=>({sky:'night',dur:8,
  bg:A.stars(u)+A.hills(u,132,'#4B76A2','#2D5277',22)+T(170,154,1,A.sheep(u))+T(214,160,.9,A.sheep(u))+T(256,152,.95,A.sheep(u))+T(118,162,1,A.fire(u))+T(142,162,.9,A.figure(u,'#9B8661',{staff:1}))+T(290,158,.85,A.figure(u,'#7E906A',{staff:1})),
  actors:{burst:u=>A.glow(u,100),spk:u=>A.sparkles(u,10,46)},
  tl:[['burst',1.6,3.4,{x:226,y:44,o:0,s:.2},{x:226,y:44,o:1,s:1}],['spk',3,4.2,{x:226,y:46,o:0,s:.6},{x:226,y:46,o:1,s:1}],['spk',4.2,8,{x:226,y:46,o:1,s:1,r:0},{x:226,y:46,o:.8,s:1.25,r:40}]],
  caps:[[0,'Esa noche, unos pastores cuidan sus ovejas en el campo.'],[2.3,'De repente, la gloria del Señor los rodea de luz.'],[5.2,'«No tengan miedo. Les traigo buenas noticias que darán gran alegría a toda la gente.»']]}),
 nac_fB:u=>({sky:'night',dur:8,
  bg:A.stars(u)+A.hills(u,142,'#D2A577','#A5784C',16)+A.hills(u,160,'#B88954','#8C5F34',8,3),
  actors:{star:u=>A.star(u,5),car:u=>`<g>${T(0,0,1,A.camel(u,'#8E6440'))+T(-6,-30,.62,A.figure(u,'#7B5EA8',{crown:1}))}${T(-58,4,.9,A.camel(u,'#A1754B'))+T(-64,-23,.56,A.figure(u,'#C0574F',{crown:1}))}${T(-112,6,.82,A.camel(u,'#8E6440'))+T(-118,-19,.5,A.figure(u,'#3F8F7A',{crown:1}))}</g>`},
  tl:[['star',0,1.2,{x:60,y:40,o:0},{x:60,y:40,o:1}],['star',1.2,7.5,{x:60,y:40},{x:256,y:30}],['car',.4,7.8,{x:-20,y:158},{x:250,y:158}]],
  caps:[[0,'En el oriente, unos sabios estudian el cielo.'],[2.4,'Aparece una estrella nueva y deciden seguirla.'],[5.2,'Van a buscar al Rey que acaba de nacer.']]}),
 nac_n4:u=>({sky:'night',dur:8,
  bg:A.stars(u)+A.hills(u,134,'#4A5FA8','#2E3F86',20)+T(204,150,1.55,A.house(u)),
  actors:{star:u=>A.star(u,5),magi:u=>`<g>${T(0,0,.86,A.figure(u,'#7B5EA8',{crown:1}))}${T(-20,2,.8,A.figure(u,'#C0574F',{crown:1}))}${T(-40,0,.84,A.figure(u,'#3F8F7A',{crown:1}))}</g>`,gifts:u=>A.gifts(u)},
  tl:[['star',0,2.4,{x:110,y:18},{x:208,y:26}],['magi',.6,4.6,{x:20,y:166},{x:168,y:166}],['gifts',4.8,6.2,{x:244,y:168,o:0,s:.5},{x:244,y:168,o:1,s:1}]],
  caps:[[0,'La estrella se detiene sobre una casa de Belén.'],[2.6,'Los magos entran y se arrodillan ante el niño.'],[5.2,'Abren sus cofres y le ofrecen sus tesoros.']]}),
 hito1:u=>({sky:'gold',dur:7,
  bg:T(50,40,1,A.cloud(u,80))+T(270,30,1,A.cloud(u,60,.9))+T(80,150,1,A.cloud(u,140))+T(250,160,1,A.cloud(u,150))+T(160,175,1,A.cloud(u,220)),
  actors:{scroll:u=>A.scroll(u),spk:u=>A.sparkles(u,9,70)},
  tl:[['scroll',.4,2.2,{x:180,y:92,sx:.08,o:.4},{x:180,y:92,sx:1,o:1}],['spk',2,3.2,{x:180,y:92,o:0},{x:180,y:92,o:1}]],
  caps:[[0,'Hiciste un largo camino desde Nazaret.'],[2.4,'Todo lo que viviste queda escrito.'],[4.6,'Antes de seguir, repasá la historia.']]}),
 inf_n1:u=>({sky:'day',dur:8,
  bg:T(56,42,1,A.sun(u,14))+T(110,36,1,A.cloud(u,70))+T(270,48,1,A.cloud(u,56,.9))+A.hills(u,144,'#EAD3A6','#CDAE7C',18)+T(196,152,1.12,A.temple(u))+T(130,162,.85,A.figure(u,'#9B7650',{scarf:'#E8D6B8'}))+T(150,162,.8,A.figure(u,'#5E8FD6',{scarf:'#EEF4FF'})),
  actors:{doves:u=>`<g>${T(0,0,.42,A.dove(u))}${T(22,10,.36,A.dove(u))}</g>`,sim:u=>A.figure(u,'#ECE6D8',{staff:1,scarf:'#FFFFFF'})},
  tl:[['doves',.3,3.4,{x:-30,y:46},{x:150,y:128}],['sim',2.8,5.4,{x:330,y:164,s:.9},{x:232,y:164,s:.9}]],
  caps:[[0,'A los cuarenta días, José y María suben al templo.'],[2.6,'Llevan dos palomas como ofrenda, como pedía la Ley.'],[5.4,'Un anciano llamado Simeón se acerca lleno de alegría.']]}),
 inf_n2:u=>({sky:'night',dur:8,
  bg:A.stars(u)+T(254,42,1,A.moon(u))+A.hills(u,146,'#A8899E','#76607E',18)+A.hills(u,162,'#8E7090','#5E4B6E',8,4)+T(52,152,.9,A.palm(u)),
  actors:{fam:u=>fam(u)},
  tl:[['fam',.2,7.8,{x:330,y:164,s:.9},{x:120,y:164,s:.9}]],
  caps:[[0,'Un ángel le avisa a José en sueños: Herodes busca al niño.'],[2.8,'La familia sale de noche, sin esperar al amanecer.'],[5.4,'Cruzan el desierto rumbo al sur.']]}),
 inf_n3:u=>({sky:'day',dur:8,
  bg:T(240,34,1,A.cloud(u,70))+A.hills(u,124,'#BCD596','#8FAE66',22)+T(110,132,.85,A.house(u))+T(162,126,.75,A.house(u))+T(272,136,.9,A.house(u))+A.hills(u,158,'#A6C47E','#7E9E55',10,3)+T(220,166,1,A.bench(u)),
  actors:{sun:u=>A.sun(u,14),plank:u=>A.plank(u),spk:u=>A.sparkles(u,5,16)},
  tl:[['sun',0,7,{x:60,y:110},{x:60,y:38}],['plank',1,2,{x:210,y:152},{x:226,y:152}],['plank',2,3,{x:226,y:152},{x:210,y:152}],['plank',3,4,{x:210,y:152},{x:226,y:152}],['plank',4,5,{x:226,y:152},{x:214,y:152}],['spk',1,5,{x:232,y:148,o:0,s:.6},{x:232,y:148,o:1,s:1}]],
  caps:[[0,'Herodes murió y la familia vuelve a su tierra.'],[2.6,'Se establecen en un pueblo de Galilea.'],[5.2,'José trabaja la madera en su taller.']]}),
 inf_fA:u=>({sky:'dawn',dur:8,
  bg:T(70,40,1,A.cloud(u,64,.9))+A.hills(u,130,'#8DBA7C','#5E8F58',24)+A.hills(u,160,'#6FA463','#4B7F49',10,4),
  actors:{sun:u=>A.sun(u,22),tree:u=>A.tree(u),birds:u=>`<g>${T(0,0,.25,A.dove(u))}${T(26,8,.2,A.dove(u))}</g>`},
  tl:[['sun',0,6,{x:170,y:132},{x:170,y:60}],['tree',1,6,{x:226,y:158,s:.25},{x:226,y:158,s:1.25}],['birds',3,8,{x:-30,y:70},{x:340,y:40}]],
  caps:[[0,'Los años pasan entre el taller y las colinas.'],[2.8,'El niño de Nazaret va creciendo día a día.'],[5.4,'Lucas lo resume en una sola frase.']]}),
 inf_fB:u=>({sky:'dusk',dur:8,
  bg:T(70,40,1,A.cloud(u,64,.8))+A.hills(u,132,'#D9A9C4','#B07BA6',22)+`<path d="M-20 190 C80 160 160 150 230 128 L240 132 C180 156 120 170 140 190Z" fill="url(#${u}sa)"/>`,
  actors:{walls:u=>A.walls(u),car:u=>`<g>${T(0,0,.85,A.camel(u))}${T(-48,0,.9,A.tent(u,'#E8875A'))}${T(-80,0,.8,A.people(u,3))}</g>`},
  tl:[['walls',0,7.5,{x:250,y:122,s:.45},{x:250,y:122,s:.85}],['car',0,7.5,{x:20,y:170},{x:200,y:158}]],
  caps:[[0,'Cada año la familia sube a Jerusalén para la Pascua.'],[2.6,'Viajan en caravana con parientes y vecinos.'],[5.2,'Esta vez, el viaje va a ser distinto.']]}),
 inf_n4:u=>({sky:'temple',dur:8,
  bg:A.columns(u)+T(176,128,1,A.glow(u,80))+T(132,140,.78,A.figure(u,'#ECE6D8',{scarf:'#fff'}))+T(222,140,.78,A.figure(u,'#C9B79A',{scarf:'#F2E8D6'}))+T(252,142,.74,A.figure(u,'#9BA7C9',{scarf:'#E9EEF8'})),
  actors:{pres:u=>A.presence(u),fam:u=>`<g>${T(0,0,.9,A.figure(u,'#9B7650',{scarf:'#E8D6B8'}))}${T(20,0,.86,A.figure(u,'#5E8FD6',{scarf:'#EEF4FF'}))}</g>`},
  tl:[['pres',0,1.6,{x:176,y:142,o:0,s:.7},{x:176,y:142,o:1,s:.9}],['pres',1.6,8,{x:176,y:142,o:1,s:.9},{x:176,y:142,o:1,s:1}],['fam',3,6,{x:-30,y:170},{x:76,y:170}]],
  caps:[[0,'Tres días después, José y María llegan al templo.'],[2.6,'Lo encuentran sentado entre los maestros.'],[5.2,'Todos se asombran de lo que pregunta y responde.']]}),
 hito2:u=>({sky:'gold',dur:7,
  bg:T(60,46,1,A.cloud(u,80))+T(260,34,1,A.cloud(u,60,.9))+T(70,156,1,A.cloud(u,150))+T(260,160,1,A.cloud(u,150))+T(160,178,1,A.cloud(u,230)),
  actors:{scroll:u=>A.scroll(u),spk:u=>A.sparkles(u,9,70)},
  tl:[['scroll',.4,2.2,{x:180,y:92,sx:.08,o:.4},{x:180,y:92,sx:1,o:1}],['spk',2,3.2,{x:180,y:92,o:0},{x:180,y:92,o:1}]],
  caps:[[0,'Del templo a Egipto, y de Egipto a Nazaret.'],[2.4,'Cada paso quedó escrito.'],[4.6,'Repasá cómo sucedió.']]}),
 bau_n1:u=>({sky:'desert',dur:8,
  bg:T(244,48,1,A.sun(u,19))+A.hills(u,138,'#E9BE84','#C98F52',18)+A.hills(u,160,'#D8A46A','#B37A40',8,4)+T(70,160,1,A.rocks(u))+T(204,160,1,A.figure(u,'#A7804F',{scarf:'#C9A577'})),
  actors:{crowd:u=>A.people(u,4)},
  tl:[['crowd',1.6,6.4,{x:360,y:164,s:.8},{x:276,y:164,s:.8}]],
  caps:[[0,'En el desierto de Judea se escucha una voz.'],[2.6,'Juan llama a todos a volver a Dios.'],[5.2,'Viste ropa de pelo de camello y vive con muy poco.']]}),
 bau_n2:u=>({sky:'day',dur:8,
  bg:T(80,38,1,A.cloud(u,70))+T(260,50,1,A.cloud(u,54,.9))+A.hills(u,118,'#BFCB8C','#93A262',22)+A.river(u,138)+A.ground(u,160,'#C3D98E','#9FBF6C')+T(60,160,1,A.reeds(u))+T(276,162,1,A.reeds(u))+T(206,150,.85,A.figure(u,'#A7804F',{scarf:'#C9A577'})),
  actors:{w:u=>A.waves(u),crowd:u=>A.people(u,4)},
  tl:[['w',0,8,{x:-10,y:150},{x:30,y:150}],['crowd',1,6,{x:360,y:170,s:.82},{x:262,y:170,s:.82}]],
  caps:[[0,'Multitudes bajan desde Jerusalén y toda Judea.'],[2.6,'Llegan a la orilla del río para escuchar a Juan.'],[5.2,'Uno por uno, se bautizan confesando sus pecados.']]}),
 bau_n3:u=>({sky:'dusk',dur:8,
  bg:'',
  actors:{cam:u=>T(80,46,1,A.cloud(u,70,.85))+T(420,40,1,A.cloud(u,80,.85))+A.hills(u,126,'#C7A1C0','#9A7398',22)+T(320,0,1,A.hills(u,126,'#C7A1C0','#9A7398',26))+`<path d="M-20 140 Q300 130 660 142 V166 Q300 158 -20 166Z" fill="url(#${u}wa)"/><path d="M-20 166 Q300 158 660 166 V200 H-20Z" fill="#B9CF86"/>`+T(470,126,.95,A.walls(u))+T(560,140,1,A.palm(u))+T(380,146,.9,A.palm(u))+T(140,160,.85,A.figure(u,'#A7804F',{scarf:'#C9A577'}))},
  tl:[['cam',.5,7,{x:0,y:0},{x:-320,y:0}]],
  caps:[[0,'Juan bautiza junto al río, del otro lado.'],[2.6,'Muy cerca de la antigua ciudad de Jericó.'],[5.2,'Ese lugar se llama Betábara.']]}),
 bau_fA:u=>({sky:'dawn',dur:8,
  bg:T(80,40,1,A.cloud(u,64,.9))+A.hills(u,128,'#93B983','#6A955E',22)+A.river(u,152)+A.ground(u,170,'#A8C984','#86AD62')+T(110,166,.9,A.figure(u,'#A7804F',{scarf:'#C9A577'})),
  actors:{sun:u=>A.sun(u,22),lamb:u=>A.lamb(u)},
  tl:[['sun',0,6,{x:236,y:126},{x:236,y:70}],['lamb',1.6,3.6,{x:214,y:166,o:0,s:.6},{x:214,y:166,o:1,s:1}]],
  caps:[[0,'Juan ve que alguien se acerca por la orilla.'],[2.6,'Lo señala delante de todos.'],[5.2,'Y pronuncia una frase que nadie va a olvidar.']]}),
 bau_fB:u=>({sky:'day',dur:8,
  bg:T(70,40,1,A.cloud(u,70))+T(250,46,1,A.cloud(u,60,.9))+A.hills(u,116,'#BFCB8C','#93A262',22)+A.river(u,134)+T(190,152,.9,A.figure(u,'#A7804F',{scarf:'#C9A577'}))+`<path d="M150 146 Q190 140 230 146 L230 158 L150 158Z" fill="url(#${u}wa)" opacity=".85"/>`+A.ground(u,164,'#C3D98E','#9FBF6C'),
  actors:{pres:u=>A.presence(u),rip:u=>A.ripples(u)},
  tl:[['pres',.6,4.4,{x:340,y:156,o:0,s:.85},{x:236,y:156,o:1,s:.85}],['rip',4.4,6,{x:212,y:152,o:0,s:.6},{x:212,y:152,o:1,s:1}]],
  caps:[[0,'Jesús llega desde Galilea hasta el río.'],[2.6,'Le pide a Juan que lo bautice.'],[5.2,'Juan se sorprende y le responde.']]}),
 bau_n4:u=>({sky:'day',dur:8.5,
  bg:A.hills(u,126,'#B5CF8E','#89A964',22)+A.river(u,144)+A.ground(u,168,'#C3D98E','#9FBF6C')+T(190,156,1,A.presence(u)),
  actors:{cl:u=>A.cloud(u,120),cr:u=>A.cloud(u,120),rays:u=>A.rays(u),dove:u=>A.dove(u)},
  tl:[['cl',.4,2.4,{x:130,y:24},{x:20,y:24}],['cr',.4,2.4,{x:200,y:24},{x:310,y:24}],['rays',1.8,3.2,{x:190,y:0,o:0},{x:190,y:0,o:1}],['dove',2.8,5.4,{x:190,y:-30,s:.5},{x:190,y:84,s:.62}]],
  caps:[[0,'Jesús sale del agua.'],[2,'Los cielos se abren.'],[4,'El Espíritu de Dios desciende como una paloma.'],[6.2,'Y se escucha una voz desde el cielo.']]}),
 bau_n5:u=>({sky:'night',dur:8,
  bg:A.stars(u)+A.hills(u,140,'#A8899E','#76607E',16)+A.hills(u,160,'#8E7090','#5E4B6E',8,4)+T(96,164,1,A.rocks(u))+T(256,166,.9,A.rocks(u))+T(176,160,.85,A.presence(u)),
  actors:{moon:u=>A.moon(u)},
  tl:[['moon',0,8,{x:50,y:70},{x:270,y:36}]],
  caps:[[0,'El Espíritu lleva a Jesús al desierto.'],[2.8,'Cuarenta días y cuarenta noches de ayuno.'],[5.4,'Ahí empieza su camino.']]}),
 gal_n1:u=>({sky:'dusk',dur:8.5,
  bg:T(70,40,1,A.cloud(u,64,.85))+A.hills(u,124,'#D9A9C4','#B07BA6',22)+T(66,146,.8,A.house(u))+T(286,148,.85,A.house(u))+T(320,150,1,A.palm(u))+A.ground(u,162,'#E6C99A','#C9A877')+T(118,160,1,A.people(u,3))+T(236,158,.9,A.presence(u)),
  actors:{jars:u=>`<g>${[0,1,2,3,4,5].map(i=>`<g transform="translate(${i*17},0)"><path d="M-6 0 Q-9 -12 -5 -19 H5 Q9 -12 6 0Z" fill="#B8AFA2" stroke="#7E7568" stroke-width="1"/><rect x="-6" y="-21" width="12" height="3" rx="1" fill="#9C9286"/></g>`).join('')}</g>`,
   wine:u=>`<g>${[0,1,2,3,4,5].map(i=>`<ellipse cx="${i*17}" cy="-19" rx="5" ry="2" fill="#8E1E3A"/>`).join('')}</g>`,spk:u=>A.sparkles(u,8,44)},
  tl:[['jars',0,8.5,{x:132,y:174},{x:132,y:174}],['wine',4.2,5.6,{x:132,y:174,o:0},{x:132,y:174,o:1}],['spk',4.2,8.5,{x:174,y:150,o:0,s:.6},{x:174,y:150,o:1,s:1.1}]],
  caps:[[0,'En Caná de Galilea hay una fiesta de bodas.'],[2.6,'Se termina el vino y María le cuenta a Jesús.'],[5,'Las seis tinajas de agua se convierten en el mejor vino.']]}),
 gal_n2:u=>({sky:'temple',dur:8,
  bg:A.columns(u)+T(70,160,.9,A.people(u,2))+T(276,162,.9,A.people(u,2)),
  actors:{jesus:u=>A.presence(u),scroll:u=>A.scroll(u),spk:u=>A.sparkles(u,8,40)},
  tl:[['jesus',.2,2.4,{x:300,y:160,o:0},{x:180,y:160,o:1}],['jesus',2.4,8,{x:180,y:160},{x:180,y:160}],['scroll',2.6,4.2,{x:180,y:96,sx:.08,o:.4},{x:180,y:96,sx:1,o:1}],['spk',4.6,8,{x:180,y:96,o:0},{x:180,y:96,o:1}]],
  caps:[[0,'Jesús vuelve a Nazaret, el pueblo donde creció.'],[2.6,'En la sinagoga le dan el rollo del profeta Isaías.'],[5.2,'Lee que el Espíritu del Señor está sobre él.']]}),
 gal_n3:u=>({sky:'day',dur:8,
  bg:T(80,40,1,A.cloud(u,70))+T(270,48,1,A.cloud(u,56,.9))+A.hills(u,112,'#A9C98A','#7FA463',22)+`<path d="M-20 122 Q180 112 380 124 V170 H-20Z" fill="url(#${u}wa)"/>`+A.ground(u,170,'#E6D2A0','#C9B07A')+T(60,170,.8,A.house(u))+T(102,172,.7,A.house(u))+T(300,172,1,A.palm(u)),
  actors:{boat:u=>`<g><path d="M-30 0 Q0 14 30 0Z" fill="#7A5234"/><path d="M0 0 V-34" stroke="#5A3A22" stroke-width="2"/><path d="M1 -32 L22 -6 L1 -6Z" fill="#F3EBDD"/></g>`,w:u=>A.waves(u)},
  tl:[['w',0,8,{x:-10,y:136},{x:30,y:136}],['boat',0,8,{x:330,y:138,s:.8},{x:200,y:132,s:.8}]],
  caps:[[0,'Jesús deja Nazaret y se va a vivir a Capernaúm.'],[2.6,'Un pueblo de pescadores a la orilla del mar de Galilea.'],[5.2,'Desde ahí anuncia: el reino de Dios está cerca.']]}),
 gal_fA:u=>({sky:'dawn',dur:8.5,
  bg:A.hills(u,104,'#B8A7D8','#8F7EB6',20)+`<path d="M-20 112 Q180 104 380 114 V200 H-20Z" fill="url(#${u}wa)"/>`,
  actors:{boat:u=>`<g><path d="M-40 0 Q0 18 40 0Z" fill="#7A5234"/><path d="M0 0 V-42" stroke="#5A3A22" stroke-width="2.4"/><path d="M1 -40 L28 -8 L1 -8Z" fill="#F3EBDD"/></g>`,net:u=>`<g fill="none" stroke="#E8DCC0" stroke-width="1.2"><path d="M-30 0 Q0 40 30 0"/><path d="M-20 4 L-10 30 M0 6 L0 34 M20 4 L10 30 M-26 14 H26 M-18 26 H18"/></g>`,fish:u=>`<g>${[0,1,2,3,4,5,6].map(i=>`<ellipse cx="${(i%4)*12-18}" cy="${Math.floor(i/4)*9+12}" rx="6" ry="3" fill="#B8C8D0"/>`).join('')}</g>`,sun:u=>A.sun(u,18)},
  tl:[['sun',0,8.5,{x:290,y:110},{x:290,y:70}],['boat',0,8.5,{x:180,y:128},{x:186,y:130}],['net',2.4,3.6,{x:200,y:132,o:0},{x:200,y:132,o:1}],['fish',4.6,6,{x:200,y:132,o:0,s:.5},{x:200,y:132,o:1,s:1}]],
  caps:[[0,'Simón pescó toda la noche y no sacó nada.'],[2.6,'Jesús le dice: «Echen las redes en lo profundo».'],[5.2,'¡Las redes se llenan de tantos peces que empiezan a romperse!']]}),
 gal_fB:u=>({sky:'desert',dur:8,
  bg:T(250,46,1,A.sun(u,20))+A.hills(u,130,'#E9BE84','#C98F52',16)+A.ground(u,158,'#E6C99A','#C9A877')+`<g transform="translate(176,160)"><ellipse cx="0" cy="0" rx="26" ry="7" fill="#8C8374"/><rect x="-26" y="-16" width="52" height="16" fill="#9C9286"/><ellipse cx="0" cy="-16" rx="26" ry="7" fill="#B8AFA2"/><ellipse cx="0" cy="-16" rx="19" ry="4.5" fill="#3E6E8A"/></g>`+T(140,160,.9,A.presence(u)),
  actors:{wom:u=>A.figure(u,'#9A5A6A',{scarf:'#E8C9B0'}),drop:u=>A.glow(u,30)},
  tl:[['wom',.4,3.4,{x:360,y:162,s:.9},{x:220,y:160,s:.9}],['wom',3.4,8,{x:220,y:160,s:.9},{x:220,y:160,s:.9}],['drop',4.8,8,{x:176,y:140,o:0,s:.5},{x:176,y:140,o:1,s:1.2}]],
  caps:[[0,'En Samaria, junto al pozo de Jacob, Jesús descansa al mediodía.'],[2.6,'Una mujer llega a sacar agua y Jesús le habla.'],[5.2,'Le ofrece un agua que se convierte en vida eterna.']]}),
 gal_n4:u=>({sky:'gold',dur:8.5,
  bg:T(70,40,1,A.cloud(u,70,.9))+T(270,34,1,A.cloud(u,60,.85))+A.hills(u,104,'#B5CF8E','#89A964',34)+A.hills(u,150,'#A9C98A','#7FA463',14,3)+T(186,98,.75,A.presence(u)),
  actors:{crowd:u=>A.people(u,5),crowd2:u=>A.people(u,4),rays:u=>A.rays(u)},
  tl:[['crowd',.4,5,{x:-40,y:168,s:.8},{x:96,y:166,s:.8}],['crowd2',.8,5.4,{x:400,y:170,s:.8},{x:270,y:168,s:.8}],['rays',3.6,5.2,{x:186,y:20,o:0},{x:186,y:20,o:.8}]],
  caps:[[0,'Una gran multitud sigue a Jesús.'],[2.6,'Él sube a la ladera del monte y se sienta.'],[5.2,'Les enseña cómo es vivir en el reino de Dios.']]}),
 hito4:u=>({sky:'gold',dur:7,
  bg:T(60,46,1,A.cloud(u,80))+T(260,34,1,A.cloud(u,60,.9))+T(70,156,1,A.cloud(u,150))+T(260,160,1,A.cloud(u,150))+T(160,178,1,A.cloud(u,230)),
  actors:{scroll:u=>A.scroll(u),spk:u=>A.sparkles(u,9,70)},
  tl:[['scroll',.4,2.2,{x:180,y:92,sx:.08,o:.4},{x:180,y:92,sx:1,o:1}],['spk',2,3.2,{x:180,y:92,o:0},{x:180,y:92,o:1}]],
  caps:[[0,'De la boda de Caná al monte, pasando por el lago.'],[2.4,'Cada encuentro con Jesús cambió una vida.'],[4.6,'Repasá todo lo que viviste.']]}),
 mil_n1:u=>({sky:'night',dur:8.5,
  bg:`<path d="M-20 120 Q180 110 380 122 V200 H-20Z" fill="#2E4A6E"/>`,
  actors:{boat:u=>`<g><path d="M-44 0 Q0 18 44 0Z" fill="#6A4A2E"/><path d="M0 0 V-44" stroke="#4A3220" stroke-width="2.4"/><path d="M1 -42 L26 -8 L1 -8Z" fill="#D8D0C0"/>${T(-26,-4,.55,A.presence(u))}</g>`,w:u=>A.waves(u),bolt:u=>`<path d="M0 0 L-10 30 L4 30 L-8 64 L18 22 L4 22 L14 0Z" fill="#FFF6C8"/>`,calm:u=>A.glow(u,120,.6)},
  tl:[['w',0,5,{x:-10,y:118},{x:30,y:118}],['boat',0,5,{x:180,y:136,r:-8},{x:182,y:132,r:8}],['boat',5,8.5,{x:182,y:132,r:0},{x:182,y:132,r:0}],['bolt',1.2,1.6,{x:90,y:10,o:1},{x:90,y:10,o:0}],['bolt',2.6,3,{x:270,y:16,o:1},{x:270,y:16,o:0}],['calm',5.2,8.5,{x:180,y:90,o:0},{x:180,y:90,o:1}]],
  caps:[[0,'Una tormenta terrible sacude la barca.'],[2.6,'Los discípulos despiertan a Jesús, llenos de miedo.'],[5.2,'Jesús le habla al viento y a las olas, y todo queda en calma.']]}),
 mil_n2:u=>({sky:'day',dur:8,
  bg:T(70,40,1,A.cloud(u,64))+A.hills(u,128,'#BFCB8C','#93A262',16)+A.ground(u,160,'#E6D2A0','#C9B07A')+T(180,150,1.9,A.house(u))+T(70,164,1,A.people(u,4))+T(300,166,1,A.people(u,3)),
  actors:{mat:u=>`<g><rect x="-22" y="-5" width="44" height="10" rx="3" fill="#E8DDC6" stroke="#9C8A6A"/><path d="M-20 -5 V-60 M20 -5 V-60" stroke="#9C8A6A" stroke-width="1.4"/></g>`,friends:u=>A.people(u,4),spk:u=>A.sparkles(u,8,40)},
  tl:[['friends',.4,2.8,{x:360,y:166,s:.8},{x:240,y:120,s:.6}],['mat',3,6,{x:180,y:96,o:0},{x:180,y:132,o:1}],['spk',6,8,{x:180,y:120,o:0},{x:180,y:120,o:1}]],
  caps:[[0,'La casa está tan llena que no se puede entrar.'],[2.6,'Cuatro amigos suben al techo y abren un hueco.'],[5.2,'Bajan a su amigo en la camilla hasta Jesús.']]}),
 mil_n3:u=>({sky:'gold',dur:8.5,
  bg:A.hills(u,110,'#B5CF8E','#89A964',30)+A.hills(u,150,'#A9C98A','#7FA463',12,3)+T(180,124,.8,A.presence(u))+T(60,160,.9,A.people(u,5))+T(290,160,.9,A.people(u,5)),
  actors:{bread:u=>`<g>${[0,1,2,3,4].map(i=>`<ellipse cx="${i*12-24}" cy="0" rx="6" ry="3.6" fill="#D9A25A"/>`).join('')}${[0,1].map(i=>`<ellipse cx="${i*14-7}" cy="10" rx="7" ry="3" fill="#B8C8D0"/>`).join('')}</g>`,baskets:u=>`<g>${[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>`<path d="M${i*22-121} 0 h14 l-2 10 h-10z" fill="#B89A5E"/>`).join('')}</g>`},
  tl:[['bread',1.6,4,{x:180,y:142,o:0,s:.6},{x:180,y:142,o:1,s:1}],['baskets',5,8.5,{x:180,y:176,o:0},{x:180,y:176,o:1}]],
  caps:[[0,'Miles de personas siguieron a Jesús y se hizo tarde.'],[2.6,'Un muchachito comparte cinco panes y dos pescados.'],[5.2,'Comen todos, y sobran doce canastas llenas.']]}),
 mil_fA:u=>({sky:'dusk',dur:8,
  bg:A.hills(u,126,'#D9A9C4','#B07BA6',18)+A.ground(u,158,'#E6C99A','#C9A877')+T(250,156,.9,A.presence(u))+T(130,162,1,A.people(u,5)),
  actors:{wom:u=>A.figure(u,'#9A5A6A',{scarf:'#E8C9B0'}),glow:u=>A.glow(u,40)},
  tl:[['wom',.4,4.6,{x:40,y:168,s:.85},{x:226,y:160,s:.85}],['glow',4.6,8,{x:236,y:140,o:0,s:.5},{x:236,y:140,o:1,s:1.2}]],
  caps:[[0,'Una mujer enferma desde hace doce años se abre paso.'],[2.6,'Con fe, toca la ropa de Jesús.'],[5.2,'Jesús la mira y le dice que su fe la sanó.']]}),
 mil_fB:u=>({sky:'desert',dur:8,
  bg:T(250,46,1,A.sun(u,20))+A.hills(u,130,'#E9BE84','#C98F52',16)+A.ground(u,158,'#E6C99A','#C9A877')+T(470,126,.9,A.walls(u)),
  actors:{bart:u=>A.figure(u,'#7A6A5A',{scarf:'#C9B48A'}),jesus:u=>A.presence(u),light:u=>A.glow(u,60),crowd:u=>A.people(u,4)},
  tl:[['crowd',.4,4,{x:400,y:166,s:.8},{x:260,y:166,s:.8}],['jesus',.4,4,{x:360,y:160},{x:220,y:160}],['bart',0,8,{x:110,y:164,s:.9},{x:120,y:164,s:.9}],['light',4.8,8,{x:120,y:110,o:0,s:.4},{x:120,y:110,o:1,s:1}]],
  caps:[[0,'Bartimeo, un ciego, pide limosna junto al camino.'],[2.6,'Grita: «¡Jesús, Hijo de David, ten compasión de mí!».'],[5.2,'Jesús lo llama y le devuelve la vista.']]}),
 mil_n4:u=>({sky:'night',dur:8.5,
  bg:A.stars(u)+`<path d="M-20 122 Q180 114 380 124 V200 H-20Z" fill="#2E4A6E"/>`+`<g transform="translate(70,132)"><path d="M-40 0 Q0 16 40 0Z" fill="#6A4A2E"/><path d="M0 0 V-40" stroke="#4A3220" stroke-width="2.4"/></g>`,
  actors:{jesus:u=>A.presence(u),peter:u=>A.figure(u,'#6E8A9A',{}),moon:u=>A.moon(u)},
  tl:[['moon',0,8.5,{x:290,y:40},{x:300,y:30}],['jesus',0,4,{x:360,y:130},{x:240,y:126}],['jesus',4,8.5,{x:240,y:126},{x:240,y:126}],['peter',3,6.4,{x:90,y:128,s:.75},{x:190,y:128,s:.75}],['peter',6.4,8.5,{x:190,y:128,s:.75},{x:196,y:136,s:.75}]],
  caps:[[0,'De madrugada, Jesús camina sobre el agua hacia la barca.'],[2.6,'Pedro baja de la barca y camina hacia él.'],[5.4,'Cuando mira el viento se asusta… y Jesús le extiende la mano.']]}),
 hito5:u=>({sky:'gold',dur:7,
  bg:T(60,46,1,A.cloud(u,80))+T(260,34,1,A.cloud(u,60,.9))+T(70,156,1,A.cloud(u,150))+T(260,160,1,A.cloud(u,150))+T(160,178,1,A.cloud(u,230)),
  actors:{scroll:u=>A.scroll(u),spk:u=>A.sparkles(u,9,70)},
  tl:[['scroll',.4,2.2,{x:180,y:92,sx:.08,o:.4},{x:180,y:92,sx:1,o:1}],['spk',2,3.2,{x:180,y:92,o:0},{x:180,y:92,o:1}]],
  caps:[[0,'El mar, los enfermos, la multitud y las olas.'],[2.4,'Todo le obedece a Jesús.'],[4.6,'Repasá lo que viviste.']]}),
 par_n1:u=>({sky:'day',dur:8,
  bg:T(70,40,1,A.cloud(u,64))+A.hills(u,118,'#BFCB8C','#93A262',20)+`<path d="M-20 140 Q180 132 380 142 V200 H-20Z" fill="#7B5A3A"/>`+`<path d="M-20 150 Q180 144 380 152" stroke="#5A3E24" stroke-width="2" fill="none"/><path d="M-20 164 Q180 158 380 166" stroke="#5A3E24" stroke-width="2" fill="none"/>`,
  actors:{sower:u=>A.figure(u,'#9B7650',{scarf:'#E8D6B8'}),seeds:u=>A.sparkles(u,8,30),wheat:u=>`<g>${[0,1,2,3,4,5,6,7,8].map(i=>`<path d="M${i*20-80} 0 V-20" stroke="#C9A04A" stroke-width="2"/><ellipse cx="${i*20-80}" cy="-22" rx="3" ry="6" fill="#E6C46A"/>`).join('')}</g>`},
  tl:[['sower',0,5,{x:40,y:150,s:.9},{x:240,y:150,s:.9}],['seeds',.6,5,{x:80,y:140,o:1},{x:260,y:140,o:1}],['wheat',5.2,8,{x:220,y:168,o:0,s:.4},{x:220,y:168,o:1,s:1}]],
  caps:[[0,'Un sembrador sale a sembrar.'],[2.6,'Algunas semillas caen en el camino, entre piedras y espinos.'],[5.2,'Otras caen en tierra fértil y dan mucho fruto.']]}),
 par_n2:u=>({sky:'dusk',dur:8,
  bg:A.hills(u,120,'#D9A9C4','#B07BA6',26)+A.hills(u,150,'#C3B07A','#A08A5A',12,3)+T(70,156,.8,A.sheep(u))+T(100,160,.8,A.sheep(u))+T(130,154,.8,A.sheep(u)),
  actors:{shep:u=>A.figure(u,'#8A7A5A',{staff:1}),lost:u=>A.sheep(u),spk:u=>A.sparkles(u,6,30)},
  tl:[['shep',.4,4.6,{x:120,y:158,s:.9},{x:280,y:132,s:.8}],['lost',0,8,{x:300,y:128,s:.8},{x:300,y:128,s:.8}],['shep',4.6,8,{x:280,y:132,s:.8},{x:200,y:150,s:.9}],['spk',5,8,{x:290,y:120,o:0},{x:290,y:120,o:1}]],
  caps:[[0,'Un pastor tiene cien ovejas y una se pierde.'],[2.6,'Deja las noventa y nueve y sale a buscarla.'],[5.2,'Cuando la encuentra, vuelve feliz con ella en los hombros.']]}),
 par_n3:u=>({sky:'desert',dur:8.5,
  bg:T(250,46,1,A.sun(u,20))+A.hills(u,126,'#E9BE84','#C98F52',22)+A.ground(u,158,'#E6C99A','#C9A877')+T(90,160,1,A.rocks(u)),
  actors:{hurt:u=>`<g><ellipse cx="0" cy="0" rx="18" ry="6" fill="#9A8A7A"/><circle cx="-16" cy="-4" r="5" fill="#D6A57C"/></g>`,priest:u=>A.figure(u,'#E8E0D0',{}),sam:u=>A.figure(u,'#5A7A9A',{scarf:'#C9B48A'}),donk:u=>A.donkey(u)},
  tl:[['hurt',0,8.5,{x:180,y:166},{x:180,y:166}],['priest',.2,2.8,{x:380,y:160,s:.85},{x:-40,y:160,s:.85}],['sam',3,5.6,{x:380,y:160,s:.9},{x:210,y:160,s:.9}],['donk',3,5.6,{x:420,y:162},{x:250,y:162}]],
  caps:[[0,'Un hombre herido queda tirado al costado del camino.'],[2.6,'Un sacerdote y un levita pasan de largo.'],[5.2,'Un samaritano se detiene, lo cura y lo lleva a una posada.']]}),
 par_fA:u=>({sky:'dawn',dur:8,
  bg:A.hills(u,124,'#B5CF8E','#89A964',20)+A.ground(u,160,'#C3D98E','#9FBF6C')+T(290,150,1.2,A.house(u)),
  actors:{son:u=>A.figure(u,'#7A6A5A',{}),dad:u=>A.figure(u,'#8A6A9A',{scarf:'#E8D6B8'}),hug:u=>A.glow(u,50)},
  tl:[['son',0,5,{x:40,y:162,s:.85},{x:180,y:160,s:.85}],['dad',2.4,5,{x:300,y:160,s:.9},{x:196,y:160,s:.9}],['hug',5,8,{x:188,y:130,o:0},{x:188,y:130,o:1}]],
  caps:[[0,'El hijo vuelve a casa, cansado y con hambre.'],[2.6,'Cuando todavía está lejos, su padre lo ve.'],[5.2,'Corre hacia él, lo abraza y lo besa.']]}),
 par_fB:u=>({sky:'temple',dur:8,
  bg:A.columns(u)+T(120,162,.9,A.people(u,3)),
  actors:{pearl:u=>`<g>${A.glow(u,30)}<circle r="8" fill="#FFFFFF" stroke="#D8D0C4"/></g>`,merchant:u=>A.figure(u,'#5A2A6A',{scarf:'#E6B04A'})},
  tl:[['merchant',0,4,{x:-30,y:160,s:.9},{x:200,y:160,s:.9}],['pearl',3,8,{x:240,y:120,o:0,s:.5},{x:240,y:120,o:1,s:1.3}]],
  caps:[[0,'Un comerciante busca perlas finas.'],[2.6,'Encuentra una de muchísimo valor.'],[5.2,'Vende todo lo que tiene para comprarla.']]}),
 par_n4:u=>({sky:'night',dur:8,
  bg:A.hills(u,128,'#4A5FA8','#2E3F86',20)+`<rect x="-20" y="160" width="400" height="40" fill="#3E4A6A"/>`+T(110,150,1,A.rocks(u))+T(110,138,1,A.house(u)),
  actors:{rain:u=>`<g stroke="#BFD3F0" stroke-width="1.4" opacity=".7">${Array.from({length:30},(_,i)=>`<path d="M${(i*37)%360} ${(i*53)%160} l-4 12"/>`).join('')}</g>`,sand:u=>A.house(u),bolt:u=>`<path d="M0 0 L-10 30 L4 30 L-8 64 L18 22 L4 22 L14 0Z" fill="#FFF6C8"/>`},
  tl:[['rain',0,8,{x:0,y:0},{x:-20,y:40}],['sand',0,4.6,{x:260,y:150},{x:262,y:152,r:0}],['sand',4.6,8,{x:262,y:152,r:0,o:1},{x:290,y:190,r:40,o:0}],['bolt',3.8,4.3,{x:240,y:10,o:1},{x:240,y:10,o:0}]],
  caps:[[0,'Dos casas: una sobre la roca y otra sobre la arena.'],[2.6,'Llegan la lluvia, los ríos y el viento.'],[5.2,'La casa sobre la roca sigue en pie.']]}),
 hito6:u=>({sky:'gold',dur:7,
  bg:T(60,46,1,A.cloud(u,80))+T(260,34,1,A.cloud(u,60,.9))+T(70,156,1,A.cloud(u,150))+T(260,160,1,A.cloud(u,150))+T(160,178,1,A.cloud(u,230)),
  actors:{scroll:u=>A.scroll(u),spk:u=>A.sparkles(u,9,70)},
  tl:[['scroll',.4,2.2,{x:180,y:92,sx:.08,o:.4},{x:180,y:92,sx:1,o:1}],['spk',2,3.2,{x:180,y:92,o:0},{x:180,y:92,o:1}]],
  caps:[[0,'Semillas, ovejas, perlas y casas.'],[2.4,'Historias simples con verdades enormes.'],[4.6,'Repasá lo que enseñó Jesús.']]}),
 jer_n1:u=>({sky:'desert',dur:8,
  bg:T(250,46,1,A.sun(u,20))+A.hills(u,126,'#E9BE84','#C98F52',18)+A.ground(u,160,'#E6C99A','#C9A877')+`<g transform="translate(90,160)"><rect x="-5" y="-60" width="10" height="60" fill="#6A4A2E"/><circle cx="0" cy="-70" r="36" fill="#5E8A4A"/></g>`,
  actors:{zaq:u=>A.figure(u,'#8E2E22',{}),crowd:u=>A.people(u,5),jesus:u=>A.presence(u)},
  tl:[['crowd',0,8,{x:380,y:166,s:.85},{x:200,y:166,s:.85}],['jesus',0,8,{x:420,y:160},{x:240,y:160}],['zaq',0,3.4,{x:140,y:166,s:.7},{x:96,y:110,s:.6}],['zaq',3.4,8,{x:96,y:110,s:.6},{x:150,y:166,s:.7}]],
  caps:[[0,'Zaqueo quiere ver a Jesús, pero la multitud no lo deja.'],[2.6,'Se sube a un árbol sicómoro.'],[5.2,'Jesús lo mira y le dice que va a ir a su casa.']]}),
 jer_n2:u=>({sky:'day',dur:8.5,
  bg:T(70,40,1,A.cloud(u,64))+A.hills(u,118,'#BFCB8C','#93A262',18)+T(300,120,.9,A.walls(u))+A.ground(u,160,'#E6D2A0','#C9B07A')+T(60,150,1,A.palm(u))+T(320,154,1,A.palm(u)),
  actors:{donk:u=>A.donkey(u),jesus:u=>A.presence(u),crowd:u=>A.people(u,4),crowd2:u=>A.people(u,4),spk:u=>A.sparkles(u,8,50)},
  tl:[['donk',0,8.5,{x:-30,y:166},{x:220,y:164}],['jesus',0,8.5,{x:-30,y:146},{x:220,y:144}],['crowd',0,8.5,{x:110,y:176,s:.8},{x:110,y:176,s:.8}],['crowd2',0,8.5,{x:280,y:176,s:.8},{x:280,y:176,s:.8}],['spk',4,8.5,{x:200,y:120,o:0},{x:200,y:120,o:1}]],
  caps:[[0,'Jesús llega a Jerusalén montado en un burrito.'],[2.6,'La gente extiende mantos y ramas en el camino.'],[5.2,'«¡Bendiciones al que viene en el nombre del Señor!»']]}),
 jer_n3:u=>({sky:'temple',dur:8,
  bg:A.columns(u)+`<g transform="translate(180,160)"><path d="M-26 0 L-20 -30 H20 L26 0Z" fill="#B07A3A"/><path d="M-12 -30 Q0 -44 12 -30" fill="#8A5A2A"/></g>`+T(300,162,.9,A.people(u,3)),
  actors:{widow:u=>A.figure(u,'#5A4A6A',{scarf:'#9A9A9A'}),coins:u=>`<g><circle cx="-4" r="3" fill="#C8CCD4"/><circle cx="4" r="3" fill="#C8CCD4"/></g>`,glow:u=>A.glow(u,40)},
  tl:[['widow',0,3.6,{x:-30,y:162,s:.85},{x:140,y:162,s:.85}],['coins',3.4,4.6,{x:160,y:120,o:1},{x:180,y:132,o:1}],['glow',4.6,8,{x:180,y:130,o:0},{x:180,y:130,o:1}]],
  caps:[[0,'Los ricos echan mucho dinero en las ofrendas del templo.'],[2.6,'Una viuda pobre pone dos monedas pequeñas.'],[5.2,'Jesús dice que ella dio más que todos.']]}),
 jer_fA:u=>({sky:'dusk',dur:8,
  bg:`<rect x="-20" y="100" width="400" height="100" fill="#C9A877"/><rect x="40" y="128" width="280" height="14" rx="4" fill="#8A6A44"/>`+T(110,150,.9,A.people(u,4))+T(250,150,.9,A.people(u,4)),
  actors:{jesus:u=>A.presence(u),bowl:u=>`<ellipse cx="0" cy="0" rx="16" ry="5" fill="#B07A3A"/>`,glow:u=>A.glow(u,40)},
  tl:[['jesus',0,4,{x:330,y:166},{x:190,y:170}],['bowl',2,8,{x:210,y:178,o:0},{x:210,y:178,o:1}],['glow',4.4,8,{x:200,y:160,o:0},{x:200,y:160,o:1}]],
  caps:[[0,'Jesús se levanta de la mesa y toma una toalla.'],[2.6,'Les lava los pies a sus discípulos.'],[5.2,'Les pide que se amen unos a otros como él los amó.']]}),
 jer_fB:u=>({sky:'night',dur:8,
  bg:`<rect x="-20" y="110" width="400" height="90" fill="#5A4632"/><rect x="40" y="130" width="280" height="14" rx="4" fill="#8A6A44"/>`+T(110,152,.9,A.people(u,5))+T(260,152,.9,A.people(u,5))+T(180,150,.9,A.presence(u)),
  actors:{bread:u=>`<ellipse cx="0" cy="0" rx="12" ry="6" fill="#D9A25A"/>`,cup:u=>`<path d="M-7 -10 H7 L4 0 H-4Z M-1 0 V8 M-6 8 H6" fill="#C9A04A" stroke="#C9A04A" stroke-width="2"/>`,lamp:u=>A.glow(u,60,.7)},
  tl:[['lamp',0,8,{x:180,y:110,o:.7},{x:180,y:110,o:1}],['bread',1,4,{x:166,y:126,o:0},{x:166,y:126,o:1}],['cup',4,8,{x:196,y:126,o:0},{x:196,y:126,o:1}]],
  caps:[[0,'Jesús celebra la Pascua con sus doce discípulos.'],[2.6,'Parte el pan y les dice que es su cuerpo entregado por ellos.'],[5.2,'Comparte la copa: es el nuevo pacto.']]}),
 jer_n4:u=>({sky:'night',dur:8.5,
  bg:A.stars(u)+A.hills(u,130,'#2E4A2E','#1C2A1C',18)+`<g fill="#3E5A3A">${[40,110,250,320].map(x=>`<circle cx="${x}" cy="120" r="28"/>`).join('')}</g>`+T(80,166,.8,A.people(u,3)),
  actors:{jesus:u=>A.presence(u),moon:u=>A.moon(u),glow:u=>A.glow(u,50,.6)},
  tl:[['moon',0,8.5,{x:290,y:40},{x:300,y:34}],['jesus',0,8.5,{x:220,y:160},{x:222,y:162}],['glow',3,8.5,{x:222,y:130,o:0},{x:222,y:130,o:.9}]],
  caps:[[0,'De noche, Jesús va a orar al huerto de Getsemaní.'],[2.6,'Sus discípulos se duermen una y otra vez.'],[5.2,'«Quiero que se haga tu voluntad, no la mía.»']]}),
 hito7:u=>({sky:'gold',dur:7,
  bg:T(60,46,1,A.cloud(u,80))+T(260,34,1,A.cloud(u,60,.9))+T(70,156,1,A.cloud(u,150))+T(260,160,1,A.cloud(u,150))+T(160,178,1,A.cloud(u,230)),
  actors:{scroll:u=>A.scroll(u),spk:u=>A.sparkles(u,9,70)},
  tl:[['scroll',.4,2.2,{x:180,y:92,sx:.08,o:.4},{x:180,y:92,sx:1,o:1}],['spk',2,3.2,{x:180,y:92,o:0},{x:180,y:92,o:1}]],
  caps:[[0,'Palmas, monedas, una toalla y una copa.'],[2.4,'La última semana antes de la cruz.'],[4.6,'Repasá lo que viviste.']]}),
 cr_n1:u=>({sky:'night',dur:8,
  bg:A.stars(u)+`<rect x="-20" y="120" width="400" height="80" fill="#3A3028"/><rect x="250" y="70" width="110" height="52" fill="#5A4A3A"/>`+T(140,166,1,A.fire(u)),
  actors:{pedro:u=>A.figure(u,'#6E8A9A',{}),maid:u=>A.figure(u,'#8E2E22',{scarf:'#C9B48A'}),rooster:u=>`<g><ellipse cx="0" cy="0" rx="12" ry="9" fill="#B4502E"/><circle cx="10" cy="-9" r="6" fill="#B4502E"/><circle cx="9" cy="-16" r="3" fill="#D93A2A"/><path d="M15 -10 L22 -8 L15 -6Z" fill="#E9A52C"/><path d="M-10 -2 Q-22 -16 -16 -22" stroke="#3A6A4A" stroke-width="4" fill="none"/></g>`,glow:u=>A.glow(u,40,.8)},
  tl:[['pedro',0,8,{x:100,y:170,s:.85},{x:100,y:170,s:.85}],['maid',0,3,{x:-30,y:170,s:.8},{x:60,y:170,s:.8}],['rooster',4.6,8,{x:300,y:64,o:0},{x:300,y:64,o:1}],['glow',4.8,8,{x:300,y:60,o:0},{x:300,y:60,o:.8}]],
  caps:[[0,'Pedro se calienta junto al fuego del patio.'],[2.6,'Tres veces dice que no conoce a Jesús.'],[5.2,'Canta el gallo, y Pedro recuerda sus palabras.']]}),
 cr_n2:u=>({sky:'desert',dur:8.5,
  bg:T(250,46,1,A.sun(u,18))+T(80,128,1,A.walls(u))+T(300,128,1,A.walls(u))+A.ground(u,160,'#E6C99A','#C9A877'),
  actors:{jesus:u=>A.presence(u),simon:u=>`<g>${A.figure(u,'#8A6A44',{})}<rect x="-42" y="-52" width="84" height="7" rx="2" fill="#7A5A3A" transform="rotate(-14)"/></g>`,crowd:u=>A.people(u,4)},
  tl:[['crowd',0,8.5,{x:300,y:178,s:.8},{x:300,y:178,s:.8}],['jesus',0,8.5,{x:60,y:160},{x:250,y:160}],['simon',2.4,8.5,{x:-20,y:168,s:.8},{x:190,y:168,s:.8}]],
  caps:[[0,'Jesús sale de la ciudad hacia el Gólgota.'],[2.6,'Los soldados le piden a Simón de Cirene que lleve la cruz.'],[5.2,'Simón camina detrás de Jesús.']]}),
 cr_n3:u=>({sky:'dusk',dur:8,
  bg:A.hills(u,140,'#9A8C74','#7A6E5A',30)+`<g fill="#5A4632">${[130,180,230].map((x,i)=>`<rect x="${x-3}" y="${i===1?62:74}" width="6" height="${i===1?72:60}"/><rect x="${x-18}" y="${i===1?76:86}" width="36" height="5"/>`).join('')}</g>`+T(90,178,.8,A.people(u,4)),
  actors:{glow:u=>A.glow(u,60),spk:u=>A.sparkles(u,8,50)},
  tl:[['glow',0,8,{x:180,y:96,o:.3},{x:180,y:96,o:1}],['spk',4.6,8,{x:180,y:96,o:0},{x:180,y:96,o:1}]],
  caps:[[0,'En el Gólgota crucifican a Jesús entre dos criminales.'],[2.6,'La gente se burla y los soldados se reparten su ropa.'],[5.2,'Jesús le pide al Padre que los perdone.']]}),
 cr_fA:u=>({sky:'dusk',dur:8,
  bg:A.hills(u,140,'#9A8C74','#7A6E5A',30)+`<g fill="#5A4632">${[130,180,230].map((x,i)=>`<rect x="${x-3}" y="${i===1?62:74}" width="6" height="${i===1?72:60}"/><rect x="${x-18}" y="${i===1?76:86}" width="36" height="5"/>`).join('')}</g>`,
  actors:{glow:u=>A.glow(u,50),glow2:u=>A.glow(u,34,.8),spk:u=>A.sparkles(u,8,60)},
  tl:[['glow',0,8,{x:180,y:96,o:.6},{x:180,y:96,o:1}],['glow2',3,8,{x:230,y:104,o:0},{x:230,y:104,o:.9}],['spk',5,8,{x:205,y:96,o:0},{x:205,y:96,o:1}]],
  caps:[[0,'Uno de los criminales se burla de Jesús.'],[2.6,'El otro le pide que se acuerde de él en su reino.'],[5.2,'Jesús le promete que ese día estará con él en el paraíso.']]}),
 cr_fB:u=>({sky:'dusk',dur:8,
  bg:A.hills(u,140,'#9A8C74','#7A6E5A',30)+`<g fill="#5A4632"><rect x="177" y="56" width="6" height="80"/><rect x="162" y="72" width="36" height="5"/></g>`+T(180,100,1,A.glow(u,50)),
  actors:{maria:u=>A.figure(u,'#3E5A8A',{scarf:'#7A9AC8'}),juan:u=>A.figure(u,'#8A5A3A',{}),glow:u=>A.glow(u,40,.8)},
  tl:[['maria',0,8,{x:150,y:176,s:.8},{x:150,y:176,s:.8}],['juan',0,3,{x:300,y:176,s:.8},{x:200,y:176,s:.8}],['glow',4.6,8,{x:175,y:160,o:0},{x:175,y:160,o:.9}]],
  caps:[[0,'María, la madre de Jesús, está al pie de la cruz.'],[2.6,'A su lado está Juan, el discípulo que Jesús amaba.'],[5.2,'Jesús le encarga a Juan que cuide a su madre.']]}),
 cr_n4:u=>({sky:'night',dur:8.5,
  bg:A.hills(u,150,'#2E2A3A','#1C1A26',24)+`<g fill="#141220"><rect x="177" y="70" width="6" height="80"/><rect x="162" y="86" width="36" height="5"/></g>`,
  actors:{veilL:u=>`<rect x="-46" y="-60" width="46" height="120" fill="#7A2E3A"/>`,veilR:u=>`<rect x="0" y="-60" width="46" height="120" fill="#7A2E3A"/>`,light:u=>A.glow(u,70),cent:u=>A.figure(u,'#8E2E22',{})},
  tl:[['veilL',0,3.6,{x:300,y:110,s:.5},{x:300,y:110,s:.5}],['veilR',0,3.6,{x:300,y:110,s:.5},{x:300,y:110,s:.5}],['veilL',3.6,5,{x:300,y:110,s:.5},{x:282,y:110,s:.5}],['veilR',3.6,5,{x:300,y:110,s:.5},{x:318,y:110,s:.5}],['veilL',5,8.5,{x:282,y:110,s:.5},{x:282,y:110,s:.5}],['veilR',5,8.5,{x:318,y:110,s:.5},{x:318,y:110,s:.5}],['light',3.8,8.5,{x:300,y:110,o:0},{x:300,y:110,o:1}],['cent',5.4,8.5,{x:110,y:178,s:.8,o:0},{x:120,y:178,s:.8,o:1}]],
  caps:[[0,'La oscuridad cubre la tierra durante tres horas.'],[2.6,'Jesús dice: «¡Todo está cumplido!» y entrega su espíritu.'],[5.2,'La cortina del templo se rasga, y un oficial romano lo reconoce como Hijo de Dios.']]}),
 hito8:u=>({sky:'gold',dur:7,
  bg:T(60,46,1,A.cloud(u,80))+T(260,34,1,A.cloud(u,60,.9))+T(70,156,1,A.cloud(u,150))+T(260,160,1,A.cloud(u,150))+T(160,178,1,A.cloud(u,230)),
  actors:{scroll:u=>A.scroll(u),spk:u=>A.sparkles(u,9,70)},
  tl:[['scroll',.4,2.2,{x:180,y:92,sx:.08,o:.4},{x:180,y:92,sx:1,o:1}],['spk',2,3.2,{x:180,y:92,o:0},{x:180,y:92,o:1}]],
  caps:[[0,'Un gallo, un madero, un perdón y una promesa.'],[2.4,'Jesús dio su vida por amor a nosotros.'],[4.6,'Repasá lo que viviste.']]}),
 res_n1:u=>({sky:'dawn',dur:8,
  bg:A.hills(u,140,'#9AB86A','#7A9A5A',24)+`<g transform="translate(250,150)"><path d="M-50 10 Q-40 -50 0 -56 Q40 -50 50 10Z" fill="#A69A86"/><ellipse cx="0" cy="-8" rx="14" ry="20" fill="#1A1612"/></g>`,
  actors:{stone:u=>`<circle r="20" fill="#B4A890" stroke="#8C8374" stroke-width="3"/>`,angel:u=>A.presence(u),women:u=>A.people(u,3),glow:u=>A.glow(u,60)},
  tl:[['stone',0,2.6,{x:250,y:142},{x:250,y:142}],['stone',2.6,4,{x:250,y:142},{x:300,y:150}],['stone',4,8,{x:300,y:150},{x:300,y:150}],['glow',2.6,8,{x:250,y:140,o:0},{x:250,y:140,o:1}],['angel',3.4,8,{x:304,y:126,o:0},{x:304,y:126,o:1}],['women',0,8,{x:40,y:178,s:.8},{x:150,y:178,s:.8}]],
  caps:[[0,'Muy temprano, las mujeres van a la tumba.'],[2.6,'La tierra tiembla y un ángel corre la piedra.'],[5.2,'«¡No está aquí! Ha resucitado.»']]}),
 res_n2:u=>({sky:'dawn',dur:8,
  bg:A.hills(u,140,'#9AB86A','#7A9A5A',24)+T(80,150,1,A.tree(u))+`<g transform="translate(290,150)"><path d="M-40 10 Q-30 -40 0 -46 Q30 -40 40 10Z" fill="#A69A86"/><ellipse cx="0" cy="-6" rx="11" ry="16" fill="#1A1612"/></g>`,
  actors:{maria:u=>A.figure(u,'#8A5A6A',{scarf:'#C9A0A8'}),jesus:u=>A.presence(u),glow:u=>A.glow(u,50)},
  tl:[['maria',0,8,{x:220,y:176,s:.85},{x:200,y:176,s:.85}],['jesus',1.6,8,{x:120,y:170,o:0},{x:150,y:170,o:1}],['glow',4.6,8,{x:175,y:150,o:0},{x:175,y:150,o:1}]],
  caps:[[0,'María llora junto a la tumba vacía.'],[2.6,'Cree que habla con el jardinero.'],[5.2,'Jesús la llama por su nombre, y ella lo reconoce.']]}),
 res_n3:u=>({sky:'dusk',dur:8.5,
  bg:A.hills(u,130,'#C9A877','#A88E66',20)+A.ground(u,160,'#E6C99A','#C9A877')+T(320,150,.8,A.house(u)),
  actors:{two:u=>A.people(u,2),jesus:u=>A.presence(u),bread:u=>`<ellipse rx="12" ry="6" fill="#D9A25A"/>`,glow:u=>A.glow(u,46)},
  tl:[['two',0,5,{x:30,y:176,s:.85},{x:220,y:176,s:.85}],['jesus',0,5,{x:0,y:170},{x:190,y:170}],['bread',5,8.5,{x:205,y:140,o:0},{x:205,y:140,o:1}],['glow',5.6,8.5,{x:205,y:140,o:0},{x:205,y:140,o:1}]],
  caps:[[0,'Dos discípulos caminan tristes hacia Emaús.'],[2.6,'Un viajero les explica las Escrituras.'],[5.2,'Lo reconocen cuando parte el pan.']]}),
 res_fA:u=>({sky:'night',dur:8,
  bg:`<rect x="-20" y="100" width="400" height="100" fill="#5A4632"/><rect x="150" y="60" width="60" height="70" fill="#3A2E22"/>`+T(100,160,.9,A.people(u,4))+T(270,160,.9,A.people(u,3)),
  actors:{jesus:u=>A.presence(u),tomas:u=>A.figure(u,'#5A6E8A',{}),glow:u=>A.glow(u,60)},
  tl:[['glow',0,8,{x:180,y:120,o:0},{x:180,y:120,o:1}],['jesus',.6,8,{x:180,y:150,o:0},{x:180,y:150,o:1}],['tomas',0,8,{x:260,y:172,s:.85},{x:212,y:172,s:.85}]],
  caps:[[0,'Las puertas estaban cerradas.'],[2.6,'Jesús aparece y le muestra a Tomás sus manos.'],[5.2,'Tomás cree y lo reconoce como su Señor y su Dios.']]}),
 res_fB:u=>({sky:'dawn',dur:8.5,
  bg:A.river(u,150)+A.ground(u,168,'#E6D2A0','#C9B07A')+`<path d="M60 130 Q90 146 130 130 L120 140 Q90 150 70 140Z" fill="#8A5A3A"/>`,
  actors:{fire:u=>A.fire(u),jesus:u=>A.presence(u),fish:u=>`<g><path d="M-10 0 Q0 -7 10 0 Q0 7 -10 0Z M10 0 L16 -5 L16 5Z" fill="#C8CCD4"/></g>`},
  tl:[['jesus',0,8.5,{x:250,y:166},{x:250,y:166}],['fire',2,8.5,{x:220,y:178,o:0},{x:220,y:178,o:1}],['fish',3,6,{x:100,y:132,o:0},{x:200,y:170,o:1}]],
  caps:[[0,'Pescaron toda la noche y no sacaron nada.'],[2.6,'Echan la red a la derecha… ¡y se llena!'],[5.2,'Jesús los espera con fuego, pescado y pan.']]}),
 res_n4:u=>({sky:'day',dur:8,
  bg:A.hills(u,120,'#9AB86A','#7A9A5A',40)+T(70,40,1,A.cloud(u,70))+T(280,30,1,A.cloud(u,60)),
  actors:{jesus:u=>A.presence(u),crowd:u=>A.people(u,6),rays:u=>A.rays(u),spk:u=>A.sparkles(u,9,70)},
  tl:[['crowd',0,8,{x:180,y:178,s:.85},{x:180,y:178,s:.85}],['jesus',0,8,{x:180,y:120},{x:180,y:118}],['rays',3,8,{x:180,y:100,o:0},{x:180,y:100,o:1}],['spk',5,8,{x:180,y:100,o:0},{x:180,y:100,o:1}]],
  caps:[[0,'En un monte de Galilea, Jesús reúne a sus discípulos.'],[2.6,'«Vayan y hagan discípulos de todas las naciones.»'],[5.2,'Y promete estar con ellos siempre.']]}),
 hito9:u=>({sky:'gold',dur:7,
  bg:T(60,46,1,A.cloud(u,80))+T(260,34,1,A.cloud(u,60,.9))+T(70,156,1,A.cloud(u,150))+T(260,160,1,A.cloud(u,150))+T(160,178,1,A.cloud(u,230)),
  actors:{scroll:u=>A.scroll(u),spk:u=>A.sparkles(u,9,70)},
  tl:[['scroll',.4,2.2,{x:180,y:92,sx:.08,o:.4},{x:180,y:92,sx:1,o:1}],['spk',2,3.2,{x:180,y:92,o:0},{x:180,y:92,o:1}]],
  caps:[[0,'Una tumba vacía, un camino, una red llena.'],[2.4,'Jesús vive y nos envía.'],[4.6,'Repasá todo lo que viviste.']]})
};
const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
const DEF={x:0,y:0,s:1,sx:1,r:0,o:1};
function stateAt(segs,t){
  let last=null;
  for(const sg of segs){
    const f={...DEF,...(last||{}),...sg[3]},to={...f,...sg[4]};
    if(t<sg[1])return last||f;
    if(t<=sg[2]){const k=ease((t-sg[1])/Math.max(.001,sg[2]-sg[1]));const o={};for(const key in f)o[key]=f[key]+(to[key]-f[key])*k;return o;}
    last=to;
  }
  return last;
}
// Hero: intro cinematográfica con tomas reales del lugar en el mundo 3D (luz baja, viñeta, bandas de cine y textos), sin el dibujo infantil
let HSHOTS=null;
function mountFilm(box,sc,shots,n){
  const parts=shots.map((src,i)=>`<div class="hf-shot hf-k${i%3}" style="background-image:url(${src})"></div>`).join('');
  box.classList.add('hfilm');box.innerHTML=`<div class="hf">${parts}<div class="hf-grade"></div><div class="hf-bars"></div><div class="hf-title"><small>${esc(n?('Etapa '+(n.r+1)+' · '+n.place):'')}</small><b>${esc(n?n.title:'')}</b></div></div><div class="cap"></div><div class="prog"></div><button class="vbtn">Saltar</button>`;
  const sh=[...box.querySelectorAll('.hf-shot')],cap=box.querySelector('.cap'),prog=box.querySelector('.prog'),btn=box.querySelector('.vbtn'),title=box.querySelector('.hf-title');let t0=performance.now(),raf=0,ended=false,lastCap=-1;const D=Math.max(7,sc.dur);
  const apply=t=>{const per=D/sh.length;sh.forEach((e,i)=>{const a=t-i*per;e.style.opacity=a<-.8?0:a<0?1+a/.8:a<per?1:i===sh.length-1?1:Math.max(0,1-(a-per)/.8);e.style.transform=`scale(${1.06+Math.max(0,Math.min(per+1,a+1))*.018}) translate(${(i%2?-1:1)*Math.max(0,a)*.35}%,0)`;});
    title.style.opacity=t<.4?t/.4:t<3?1:Math.max(0,1-(t-3)/.8);let ci=-1;sc.caps.forEach((c,i)=>{if(t*sc.dur/D>=c[0])ci=i;});if(ci!==lastCap){lastCap=ci;cap.textContent=ci>=0?sc.caps[ci][1]:'';}prog.style.width=Math.min(100,t/D*100)+'%';};
  const finish=()=>{if(ended)return;ended=true;cancelAnimationFrame(raf);apply(D);btn.textContent='Ver de nuevo';};
  const loop=now=>{const t=(now-t0)/1000;if(t>=D){finish();return;}apply(t);raf=requestAnimationFrame(loop);};
  btn.onclick=()=>{if(ended){ended=false;btn.textContent='Saltar';lastCap=-1;t0=performance.now();raf=requestAnimationFrame(loop);}else finish();};
  if(reduce)finish();else raf=requestAnimationFrame(loop);return {stop(){cancelAnimationFrame(raf);}};
}
function mountVideo(box,key,avatar,n){
  /* Kids y Hero: la intro usa fotos reales del lugar en el mundo 3D (el dibujo viejo queda solo si no hay mundo cargado) */
  {let shots=null;try{shots=window.W3&&W3.stageShots&&n?W3.stageShots(n.id):null;}catch(e){}if(shots&&shots.length){HSHOTS=shots;try{return mountFilm(box,SCENES[key]('v'+(uid++)),shots,n);}catch(e){}}}
  box.classList.remove('hfilm');
  const u='v'+(uid++),sc=SCENES[key](u),segs={};
  sc.tl.forEach(s=>(segs[s[0]]=segs[s[0]]||[]).push(s));
  segs.me=[['me',0,1.8,{x:-34,y:174,s:1.18},{x:46,y:174,s:1.18}]];
  const actors=Object.entries(sc.actors).map(([id,fn])=>`<g data-a="${id}">${fn(u)}</g>`).join('');
  box.innerHTML=`<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Escena animada">${defs(u)}${A.sky(u,sc.sky)}${sc.bg}${actors}<g data-a="me"><g class="me">${avatarSVG(avatar)}</g></g></svg><div class="cap"></div><div class="prog"></div><button class="vbtn">Saltar</button>`;
  const els={};box.querySelectorAll('[data-a]').forEach(g=>els[g.dataset.a]=g);
  const meg=box.querySelector('.me'),cap=box.querySelector('.cap'),prog=box.querySelector('.prog'),btn=box.querySelector('.vbtn');
  let t0=performance.now(),raf=0,ended=false,lastCap=-1;
  const apply=t=>{
    for(const id in els){const sg=segs[id];if(!sg)continue;const s=stateAt(sg,t);els[id].setAttribute('transform',`translate(${s.x},${s.y}) rotate(${s.r}) scale(${s.s*s.sx},${s.s})`);els[id].setAttribute('opacity',Math.max(0,Math.min(1,s.o)));}
    meg.classList.toggle('walking',t<1.8);meg.classList.toggle('idle',t>=1.8);
    let ci=-1;sc.caps.forEach((c,i)=>{if(t>=c[0])ci=i;});
    if(ci!==lastCap){const first=lastCap<0;lastCap=ci;cap.classList.add('fade');setTimeout(()=>{cap.textContent=ci>=0?sc.caps[ci][1]:'';cap.classList.remove('fade');},first?0:180);}
    prog.style.width=Math.min(100,t/sc.dur*100)+'%';
  };
  const finish=()=>{if(ended)return;ended=true;cancelAnimationFrame(raf);apply(sc.dur);btn.textContent='Ver de nuevo';};
  const loop=now=>{const t=(now-t0)/1000;if(t>=sc.dur){finish();return;}apply(t);raf=requestAnimationFrame(loop);};
  btn.onclick=()=>{if(ended){ended=false;btn.textContent='Saltar';lastCap=-1;t0=performance.now();raf=requestAnimationFrame(loop);}else finish();};
  if(reduce)finish();else raf=requestAnimationFrame(loop);
  return {stop(){cancelAnimationFrame(raf);}};
}

const RH=780,TOP=40,WIDTH=360;
const NODES={},ADJ={},EDGES=[];
function addEdge(a,b){EDGES.push([a,b]);(ADJ[a]=ADJ[a]||[]).push(b);(ADJ[b]=ADJ[b]||[]).push(a);}
NODES.start={id:'start',x:180,y:TOP+80,kind:'start',r:0,label:'Inicio'};
REGIONS.forEach((R,r)=>{
  const y0=TOP+r*RH;
  ORDER.forEach(k=>{const [x,y]=LOCAL[k],s=STORY[R.id][k];NODES[`${R.id}-${k}`]={id:`${R.id}-${k}`,x,y:y0+y,kind:'ch',r,k,label:s.place,...s};});
  NODES[`${R.id}-gate`]={id:`${R.id}-gate`,x:206,y:y0+RH,kind:'gate',r,label:REGIONS[r+1]?'Hacia '+REGIONS[r+1].name:'Fin de la prueba'};
  const prev=r===0?'start':`${REGIONS[r-1].id}-gate`,id=k=>`${R.id}-${k}`;
  addEdge(prev,id('n1'));addEdge(id('n1'),id('n2'));addEdge(id('n2'),id('n3'));
  addEdge(id('n3'),id('fA'));addEdge(id('n3'),id('fB'));addEdge(id('fA'),id('n4'));addEdge(id('fB'),id('n4'));
  addEdge(id('n4'),id('n5'));addEdge(id('n5'),id('gate'));
});
const WORLD_H=TOP+REGIONS.length*RH+320;
const edgeD=(a,b)=>{const P1=NODES[a],P2=NODES[b],my=(P1.y+P2.y)/2;return `M${P1.x} ${P1.y} C${P1.x} ${my} ${P2.x} ${my} ${P2.x} ${P2.y}`;};
const NICON={
 mc:'<circle r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle r="2.6" fill="currentColor"/>',
 who:'<path d="M-7 -5h14v8h-7l-4 4v-4h-3z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
 order:'<path d="M-7 0h14" stroke="currentColor" stroke-width="2"/><circle cx="-5" r="2.4" fill="currentColor"/><circle r="2.4" fill="currentColor"/><circle cx="5" r="2.4" fill="currentColor"/>',
 verse:'<path d="M-6 -6h12v12h-12z M-3 -2h6 M-3 2h4" fill="none" stroke="currentColor" stroke-width="2"/>',
 map:'<path d="M0 7s5-5 5-9a5 5 0 0 0-10 0c0 4 5 9 5 9z" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cy="-2" r="1.8" fill="currentColor"/>',
 done:'<path d="M-6 0l4 4 8-8" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
 gate:'<path d="M-7 8v-8a7 7 0 0 1 14 0v8" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M-9 8h18" stroke="currentColor" stroke-width="2.4"/>',
 start:'<path d="M0 -9 Q1.2 -1.2 9 0 Q1.2 1.2 0 9 Q-1.2 1.2 -9 0 Q-1.2 -1.2 0 -9Z" fill="currentColor"/>'
};
const GICON={
 stone:'<circle cx="2" cy="1" r="7" fill="currentColor"/><path d="M-10 9 H-3" stroke="currentColor" stroke-width="2.4"/>',
 mirror:'<path d="M-8 8 L8 -8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M-10 0 H0 V-10" stroke="currentColor" stroke-width="1.6" fill="none" stroke-dasharray="2 2"/>',
 match3:'<circle cx="-7" cy="0" r="3.4" fill="currentColor"/><circle cx="0" cy="0" r="3.4" fill="currentColor"/><circle cx="7" cy="0" r="3.4" fill="currentColor"/>',
 code:'<circle cx="-7" cy="-3" r="3" fill="currentColor"/><circle cx="0" cy="-3" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="7" cy="-3" r="3" fill="currentColor"/><circle cx="-4" cy="6" r="1.8" fill="currentColor"/><circle cx="2" cy="6" r="1.8" fill="currentColor"/>',
 snake:'<path d="M-9 6 H0 V-3 H9" stroke="currentColor" stroke-width="3.4" fill="none" stroke-linejoin="round"/><circle cx="9" cy="-3" r="2.6" fill="currentColor"/>',
 chain:'<circle r="3" fill="currentColor"/><circle r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><circle r="10.5" fill="none" stroke="currentColor" stroke-width="1" opacity=".6"/>',
 plinko:'<circle cx="-6" cy="-6" r="1.8" fill="currentColor"/><circle cx="0" cy="-2" r="1.8" fill="currentColor"/><circle cx="6" cy="-6" r="1.8" fill="currentColor"/><circle cx="-3" cy="3" r="2.6" fill="currentColor"/><path d="M-10 9 H10" stroke="currentColor" stroke-width="2"/>',
 rooster:'<ellipse cx="-1" cy="2" rx="7" ry="5" fill="currentColor"/><circle cx="5" cy="-4" r="3.5" fill="currentColor"/><path d="M8 -4 L12 -3 L8 -1Z M-7 0 Q-12 -8 -9 -11" fill="currentColor" stroke="currentColor" stroke-width="1.6"/>',
 carry:'<path d="M-10 4 L10 -6" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><circle cx="0" cy="-2" r="3" fill="currentColor"/><path d="M-3 9 L0 2 L3 9" stroke="currentColor" stroke-width="2" fill="none"/>',
 forgive:'<path d="M0 8 C-12 0 -8 -10 0 -4 C8 -10 12 0 0 8Z" fill="none" stroke="currentColor" stroke-width="2"/><text y="3" text-anchor="middle" font-size="8" font-weight="900" fill="currentColor">1</text>',
 hold:'<rect x="-4" y="-10" width="8" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="-2" y="-2" width="4" height="10" rx="1.5" fill="currentColor"/>',
 puzzle:'<path d="M-9 -9 H0 V-5 A2.5 2.5 0 1 1 0 0 V0 H-9Z" fill="currentColor"/><path d="M1 1 H9 V9 H1Z" fill="none" stroke="currentColor" stroke-width="2"/>',
 dark:'<circle r="9" fill="currentColor" opacity=".25"/><circle cx="2" cy="-1" r="4.5" fill="currentColor"/>',
 breakout:'<rect x="-10" y="-9" width="6" height="4" fill="currentColor"/><rect x="-2" y="-9" width="6" height="4" fill="currentColor"/><rect x="6" y="-9" width="4" height="4" fill="currentColor"/><circle cx="1" cy="2" r="2.4" fill="currentColor"/><rect x="-7" y="7" width="14" height="3" rx="1.5" fill="currentColor"/>',
 pave:'<path d="M-10 5 H10" stroke="currentColor" stroke-width="3"/><path d="M-6 3 L-2 -8 M2 3 L6 -8" stroke="currentColor" stroke-width="2" fill="none"/>',
 spot:'<circle cx="-2" cy="-2" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M3 3 L9 9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
 coins:'<circle cx="-4" cy="2" r="5" fill="currentColor"/><circle cx="4" cy="-2" r="5" fill="none" stroke="currentColor" stroke-width="2"/>',
 wash:'<path d="M-8 4 Q0 12 8 4" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M0 -9 Q4 -4 0 -1 Q-4 -4 0 -9Z" fill="currentColor"/>',
 missing:'<circle cx="-5" cy="-4" r="3" fill="currentColor"/><circle cx="5" cy="-4" r="3" fill="currentColor"/><circle cx="-5" cy="5" r="3" fill="currentColor"/><circle cx="5" cy="5" r="3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2"/>',
 awake:'<path d="M-6 6 Q0 10 6 6 L4 2 H-4Z" fill="currentColor"/><path d="M4 0 Q8 -6 5 -10 Q3 -5 4 0Z" fill="currentColor"/>',
 guess:'<rect x="-10" y="-6" width="5" height="12" rx="1" fill="currentColor"/><rect x="-3" y="-6" width="5" height="12" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="4" y="-6" width="5" height="12" rx="1" fill="currentColor"/>',
 sow:'<circle cx="-6" cy="-5" r="2" fill="currentColor"/><circle cx="0" cy="-2" r="2" fill="currentColor"/><circle cx="6" cy="1" r="2" fill="currentColor"/><path d="M-9 8 Q0 2 9 8" stroke="currentColor" stroke-width="2.2" fill="none"/>',
 hotcold:'<path d="M-2 -9 h4 v10 a5 5 0 1 1 -4 0z" fill="none" stroke="currentColor" stroke-width="2"/><circle cy="5" r="2.6" fill="currentColor"/>',
 kind:'<path d="M0 8 C-12 0 -8 -10 0 -4 C8 -10 12 0 0 8Z" fill="currentColor"/>',
 rotate:'<path d="M7 -3 A7 7 0 1 0 6 4" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M7 -9 V-3 H1" stroke="currentColor" stroke-width="2.4" fill="none"/>',
 scale:'<path d="M0 -9 V8 M-9 -5 H9 M-9 -5 L-12 2 H-6Z M9 -5 L6 2 H12Z" stroke="currentColor" stroke-width="2" fill="none"/>',
 blocks:'<rect x="-9" y="1" width="6" height="6" fill="currentColor"/><rect x="-3" y="1" width="6" height="6" fill="currentColor"/><rect x="3" y="1" width="6" height="6" fill="currentColor"/><rect x="-3" y="-5" width="6" height="6" fill="currentColor" opacity=".55"/>',
 emoji:'<circle r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="-3" cy="-2" r="1.4" fill="currentColor"/><circle cx="3" cy="-2" r="1.4" fill="currentColor"/><path d="M-4 3 Q0 6 4 3" stroke="currentColor" stroke-width="1.8" fill="none"/>',
 flood:'<rect x="-9" y="-9" width="8" height="8" fill="currentColor"/><rect x="1" y="-9" width="8" height="8" fill="currentColor" opacity=".5"/><rect x="-9" y="1" width="8" height="8" fill="currentColor" opacity=".5"/><rect x="1" y="1" width="8" height="8" fill="currentColor"/>',
 roof:'<path d="M-10 0 L0 -9 L10 0" stroke="currentColor" stroke-width="2.4" fill="none"/><rect x="-7" y="0" width="14" height="9" fill="none" stroke="currentColor" stroke-width="2"/><rect x="-2" y="-4" width="4" height="4" fill="currentColor"/>',
 count:'<ellipse cx="-4" cy="-3" rx="6" ry="3.6" fill="currentColor"/><ellipse cx="4" cy="5" rx="6" ry="3" fill="currentColor" opacity=".55"/>',
 trace:'<path d="M-9 8 C-4 -8 4 8 9 -8" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
 reveal:'<circle r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle r="3.4" fill="currentColor"/>',
 hop:'<path d="M-10 6 Q-5 -2 0 6 Q5 -2 10 6" stroke="currentColor" stroke-width="2.2" fill="none"/><circle cy="-6" r="3" fill="currentColor"/>',
 sort:'<path d="M0 -9 V0 M0 0 L-8 8 M0 0 L8 8" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
 pour:'<path d="M-6 9 Q-9 0 -6 -6 H6 Q9 0 6 9Z" fill="currentColor"/><path d="M-1 -12 V-7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
 spell:'<rect x="-10" y="-7" width="8" height="10" rx="2" fill="currentColor"/><rect x="2" y="-4" width="8" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>',
 net:'<path d="M-9 -4 Q0 12 9 -4 M-6 0 L-2 8 M0 1 V9 M6 0 L2 8 M-8 3 H8" stroke="currentColor" stroke-width="1.8" fill="none"/>',
 row:'<path d="M-9 9 L9 -9 M9 9 L-9 -9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><ellipse rx="4" ry="7" fill="currentColor"/>',
 pipes:'<path d="M-10 -4 H0 V8 M0 -4 V-10" stroke="currentColor" stroke-width="3.4" fill="none" stroke-linecap="round"/>',
 lights:'<circle cx="-5" cy="-5" r="3.4" fill="currentColor"/><circle cx="5" cy="-5" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="-5" cy="5" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="5" cy="5" r="3.4" fill="currentColor"/>',
 match:'<circle cx="-7" cy="-5" r="2.6" fill="currentColor"/><circle cx="7" cy="5" r="2.6" fill="currentColor"/><path d="M-5 -4 L5 4" stroke="currentColor" stroke-width="2"/><circle cx="-7" cy="6" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="7" cy="-5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/>',
 run:'<path d="M-8 6 L-2 -8 M2 -8 L8 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle r="2.2" fill="currentColor"/>',
 fly:'<path d="M-9 0 Q-4 -8 0 -1 Q4 -8 9 0 Q4 -2 0 6 Q-4 -2 -9 0Z" fill="currentColor"/>',
 cross:'<path d="M-9 4 Q-4 0 0 4 T9 4 M-9 -3 Q-4 -7 0 -3 T9 -3" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
 catch:'<path d="M-9 -2 h18 l-3 9 h-12z" fill="currentColor"/><circle cy="-7" r="3" fill="currentColor"/>',
 memo:'<rect x="-10" y="-8" width="9" height="13" rx="2" fill="currentColor"/><rect x="1" y="-5" width="9" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>',
 maze:'<path d="M-9 -9h18v18h-18zM-4 -9v9h8M4 4v5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linejoin="round"/>',
 simon:'<rect x="-9" y="-9" width="8" height="8" rx="2" fill="currentColor"/><rect x="1" y="-9" width="8" height="8" rx="2" fill="currentColor" opacity=".45"/><rect x="-9" y="1" width="8" height="8" rx="2" fill="currentColor" opacity=".45"/><rect x="1" y="1" width="8" height="8" rx="2" fill="currentColor"/>',
 verso:'<path d="M-9 -6h7M0 -6h9M-9 0h11M5 0h4M-9 6h5M-1 6h10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
 herd:'<path d="M-10 9V-2h20V9" stroke="currentColor" stroke-width="2.2" fill="none"/><ellipse cx="0" cy="-6" rx="5" ry="3.5" fill="currentColor"/>',
 pop:'<circle cx="-5" cy="-4" r="4" fill="currentColor"/><circle cx="6" cy="2" r="4" fill="currentColor" opacity=".5"/><circle cx="-3" cy="7" r="3" fill="currentColor" opacity=".5"/>',
 swarm:'<path d="M0 -9l7 4v8l-7 4-7-4v-8Z" fill="currentColor"/><circle cx="9" cy="-8" r="2" fill="currentColor"/>',
 slide:'<rect x="-10" y="-10" width="9" height="9" rx="2" fill="currentColor"/><rect x="1" y="-10" width="9" height="9" rx="2" fill="currentColor"/><rect x="-10" y="1" width="9" height="9" rx="2" fill="currentColor"/>',
 balance:'<path d="M-10 6h20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M0 4l-5-12h10Z" fill="currentColor"/>',
 order:'<path d="M-9 -7h3M-3 -7h12M-9 0h3M-3 0h12M-9 7h3M-3 7h12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
 words:'<path d="M-9 -9h18v18h-18z" stroke="currentColor" stroke-width="2" fill="none"/><path d="M-6 -6l12 12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
 stack:'<rect x="-8" y="4" width="16" height="5" rx="1.5" fill="currentColor"/><rect x="-6" y="-2" width="14" height="5" rx="1.5" fill="currentColor"/><rect x="-7" y="-8" width="13" height="5" rx="1.5" fill="currentColor"/>',
 diff:'<rect x="-10" y="-9" width="8" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="2" y="-9" width="8" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6" cy="0" r="2" fill="currentColor"/>',
 tf:'<path d="M-9 0l3 3 5-6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M3 -4l6 6M9 -4l-6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
 lantern:'<circle r="9" fill="currentColor" opacity=".25"/><circle r="4" fill="currentColor"/>',
 rhythm:'<path d="M-4 6V-8l10-2v13" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="-6" cy="6" r="3" fill="currentColor"/><circle cx="4" cy="4" r="3" fill="currentColor"/>',
 connect:'<path d="M-8 6L-2 -7 4 4 9 -6" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="-8" cy="6" r="2.4" fill="currentColor"/><circle cx="-2" cy="-7" r="2.4" fill="currentColor"/><circle cx="4" cy="4" r="2.4" fill="currentColor"/><circle cx="9" cy="-6" r="2.4" fill="currentColor"/>'
};
function rng(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
const VIGN=[[8,262,176,'tree',.8],[8,74,292,'riv',1],[8,272,676,'house',1],[7,262,176,'rocks',1],[7,74,292,'tree',.8],[7,272,676,'house',1],[6,262,176,'temple',.55],[6,74,292,'palms',.8],[6,272,676,'tree',.8],[5,262,176,'tree',.8],[5,74,292,'house',1],[5,272,676,'rocks',1],[4,262,176,'riv',1],[4,74,292,'house',1],[4,272,676,'palms',.8],[3,262,176,'house',1],[3,74,292,'riv',1],[3,272,676,'palms',.8],[0,258,170,'house',1],[0,74,292,'stable',.7],[0,272,676,'camels',.6],[1,262,178,'temple',.55],[1,76,290,'pyr',.7],[1,272,676,'tree',.8],[2,262,176,'palms',.8],[2,74,292,'riv',1],[2,272,676,'rocks',1]];
/* el mapa 2D que quedaba detrás del mundo 3D se quitó: nadie lo veía y en Hero animaba 70 luciérnagas todo el tiempo. El mapa de hoy es el del botón «Mapa» (walk3d.js). VIGN sigue: ubica casas y árboles del mundo 3D */
const isDone=id=>{const p=P();return id in p.done;};
const visited=id=>{const n=NODES[id];return n.kind==='ch'?isDone(id):P().visited.includes(id);};
const gateLock=id=>{try{return window.KH_GATE?window.KH_GATE(id):null;}catch(e){return null;}};
const reachable=id=>visited(id)||id===P().pos||((ADJ[id]||[]).some(visited)&&!gateLock(id));
const SECRETOS=32; /* los de story/secrets.js, que acá no se carga; la prueba 53 avisa si cambia */
function regionReq(r){const R=REGIONS[r].id,ids=k=>`${R}-${k}`;const main=['n1','n2','n3','n4','n5'].filter(k=>isDone(ids(k))).length,forks=['fA','fB'].filter(k=>isDone(ids(k))).length;return {done:main+Math.min(1,forks),total:6};}
const curRegion=()=>{const n=NODES[P().pos];return n.kind==='start'?0:n.r;};
/* títulos por rango de nivel (1 a 75) */
const LV_R=[[1,'Peregrino'],[2,'Caminante'],[3,'Aprendiz'],[4,'Discípulo'],[5,'Servidor'],[6,'Mensajero'],[7,'Testigo'],[8,'Sembrador'],[9,'Pescador de personas'],[10,'Embajador'],[11,'Atalaya'],[12,'Pionero'],[15,'Siervo fiel'],[20,'Obrero de la mies'],[25,'Pastor'],[30,'Maestro de la Palabra'],[35,'Guardián'],[40,'Columna'],[45,'Mayordomo fiel'],[50,'Anciano'],[55,'Edificador'],[60,'Enviado'],[65,'Vencedor'],[70,'Fiel hasta el fin'],[75,'Amigo de Jesús']];
const lvTitle=n=>{let t=LV_R[0][1];for(const [k,v] of LV_R)if(n>=k)t=v;return t;};
const LV_T=new Proxy([],{get:(o,k)=>k==='length'?75:/^\d+$/.test(String(k))?lvTitle(+k+1):o[k]});
/* curva: igual que antes hasta el nivel 30 (60·n·(n-1)); de ahí en adelante sube de a 3.600 puntos (36.000 a la vista) por nivel, para que el 75 se alcance sumando varios cursos */
const LV_MAX=75,LV_K=30,LV_KP=60*LV_K*(LV_K-1),LV_STEP=3600;
const lvNeed=n=>PX*(n<=LV_K?60*n*(n-1):LV_KP+(n-LV_K)*LV_STEP);
const lvOf=t=>{t=t/PX;if(t<LV_KP)return Math.min(LV_MAX,Math.max(1,Math.floor((1+Math.sqrt(1+4*t/60))/2)));return Math.min(LV_MAX,LV_K+Math.floor((t-LV_KP)/LV_STEP));};
function lvUp(n){const d=document.createElement('div');d.className='lvup';let pts=0;try{pts=window.W3&&W3.ptsFree?W3.ptsFree():0;}catch(e){}const kid=branch!=='ados';
  d.innerHTML=`<div><small>¡Subiste de nivel!</small><b>${n}</b><span>${LV_T[Math.min(n-1,LV_T.length-1)]}</span>${pts?`<p class="lvup-pts">${kid?`¡Ganaste <b>${pts}</b> puntos para hacerte más fuerte!`:`Tenés <b>${pts}</b> puntos para repartir`}</p><button class="primary lvup-go">${kid?'Elegir mis fuerzas':'Repartir puntos'}</button><button class="ghost lvup-later">Después</button>`:''}</div>`;
  document.body.appendChild(d);const out=()=>{d.classList.add('out');setTimeout(()=>d.remove(),700);};const go=d.querySelector('.lvup-go');
  if(go){go.onclick=()=>{out();try{W3.attrOpen();}catch(e){}};d.querySelector('.lvup-later').onclick=out;setTimeout(out,9000);}else{setTimeout(()=>d.classList.add('out'),2600);setTimeout(()=>d.remove(),3300);}
  try{W3.attrSync();}catch(e){}}
function refreshHud(){
  const p=P(),r=curRegion(),q=regionReq(r);
  {const T=total(p),n=lvOf(T),a=lvNeed(n),b=lvNeed(n+1),el=$('#hudLv');{const pc=n>=LV_MAX?100:Math.min(100,Math.round((T-a)/(b-a)*100));el.style.setProperty('--xp',pc);try{const row=el.closest('.hud-row');if(row)el.style.setProperty('--xpw',Math.max(0,(row.clientWidth-8)*pc/100)+'px');}catch(e){}}$('#lvN').textContent=n;$('#hudName').textContent=`Nivel ${n}`;$('#lvT').textContent=LV_T[Math.min(n-1,LV_T.length-1)];el.title=`Nivel ${n}: ${T-a} de ${b-a} puntos para el próximo`;if(p.lvSeen&&n>p.lvSeen)lvUp(n);if(p.lvSeen!==n){p.lvSeen=n;save();}}
  try{window.W3&&W3.attrSync&&W3.attrSync();}catch(e){}
  $('#hudStage').textContent=`Etapa ${r+1} de ${REGIONS.length}`;hudPhoto();
  $('#barFill').style.width=(q.done/q.total*100)+'%';$('#count').textContent=`${q.done}/${q.total}`;
  $('#score').textContent=fmt(total(p));$('#streakN').textContent=p.streak;
  const m=mult(p.streak);$('#mult').textContent=m>1?'×'+m:'';$('#streak').classList.toggle('hot',p.streak>=3);
}
function refreshMap(){refreshHud();}
function bfs(from,to){
  const prev={[from]:null},q=[from];
  while(q.length){const c=q.shift();if(c===to)break;for(const n of ADJ[c]||[]){if(n in prev)continue;if(n!==to&&!visited(n))continue;prev[n]=c;q.push(n);}}
  if(!(to in prev))return null;const path=[];for(let c=to;c!=null;c=prev[c])path.unshift(c);return path;
}
function arrive(id){
  const n=NODES[id],p=P();
  if(khBlocks(n)){khShow('etapa');return;}
  if(n.kind==='ch'){setTimeout(()=>openStop(n),160);return;}
  if(!p.visited.includes(id)){p.visited.push(id);save();}
  if(n.kind==='gate'&&!REGIONS[n.r+1]){const m=p.missions||{},rd=['leer23','leer1'].filter(k=>m[k]).length,ph=['fotopastores','fotofelipe'].filter(k=>m[k]).length;if(rd<2||ph<2){const f=[];if(rd<2)f.push(`${2-rd} ${2-rd>1?'lecturas':'lectura'} en voz alta`);if(ph<2)f.push(`${2-ph} ${2-ph>1?'testimonios':'testimonio'}`);toast('Para terminar el recorrido te falta: '+f.join(' y ')+'. Buscá en el mapa a los personajes con «!».');refreshMap();return;}}
  if(n.kind==='gate'){const R=REGIONS[n.r].id;p.regions[R]=p.regions[R]||{};if(!p.regions[R].complete){if((p.exams||{})[R]&&p.exams[R].passed)finishRegion(n.r);else openExam(n.r,()=>{finishRegion(n.r);courseDone();});return;}}
  refreshMap();
}

let active=null,locked=false,video=null;
function gameCard(n){
  const best=P().games[n.id]||0;
  return `<div class="gamecard glass"><div class="top"><span class="gico" style="color:#22407F"><svg width="26" height="26" viewBox="-12 -12 24 24" aria-hidden="true">${GICON[n.game.type]}</svg></span><div class="gt"><span>Minijuego</span><b>${esc(n.game.title)}</b></div><div class="best">Mejor marca<b>${fmt(best)}</b>${mgStarRow(mgStars(n.game.type,best))}</div></div><span>${esc(n.game.how)}</span><div class="mgline">${mgStarRow(mgStars(n.game.type,best))}<small class="mgnext">${mgNext(n.game.type,best)?`Próxima estrella: ${fmt(mgNext(n.game.type,best))} puntos`:'¡Las tres estrellas!'}</small></div></div>`;
}
function flowButtons(n){
  return isDone(n.id)?`<div class="actions two"><button class="primary" id="play">Jugar de nuevo</button><button class="ghost" id="back">Volver al mapa</button></div>`:`<div class="actions"><button class="primary" id="play">Jugar</button></div>`;
}
function wireFlow(n){$('#play').onclick=()=>startArcade(n,()=>afterGame(n));const b=$('#back');if(b)b.onclick=closeStop;}
function openStop(n){
  if(khBlocks(n)){khShow('etapa');return;}
  active=n;locked=false;const p=P();
  const el=$('#stop');el.hidden=false;document.body.style.overflow='hidden';
  el.innerHTML=`<div class="sheet-in"><div class="video" id="video"></div><div class="sheet-body"><span class="kicker">Etapa ${n.r+1} · ${esc(n.place)}</span><h2>${esc(n.title)}</h2><p class="story">${esc(n.text.replace('{name}',p.name))}</p><div id="flow">${gameCard(n)}${flowButtons(n)}</div></div></div>`;
  el.scrollTop=0;
  if(!openStop.ya)huella('abre-mision');HSHOTS=null;video=mountVideo($('#video'),n.scene,p.avatar,n);if(!openStop.ya){openStop.ya=1;setTimeout(()=>huella('mision-abierta'),1500);}vo(n.text.replace('{name}',p.name));if(n.game&&n.game.how&&!isDone(n.id))vo(n.game.how,'narrador',{queue:1});
  const x=document.createElement('button');x.className='close';x.setAttribute('aria-label','Volver al mapa');x.innerHTML='<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="#22407F" stroke-width="2.6" stroke-linecap="round"/></svg>';x.onclick=closeStop;$('#video').appendChild(x);
  wireFlow(n);
}
function afterGame(n){
  const flow=$('#flow');if(!flow)return;
  if(isDone(n.id)){flow.innerHTML=gameCard(n)+flowButtons(n);wireFlow(n);return;}
  flow.innerHTML=`<div id="chal"></div>`;
  ({mc:renderMC,who:renderMC,order:renderOrder,verse:renderVerse,map:renderMap})[n.ch.t](n.ch,$('#chal'));
  setTimeout(()=>$('#chal').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}),80);
}
function closeStop(){voStop();if(video)video.stop();video=null;const el=$('#stop');el.hidden=true;el.innerHTML='';document.body.style.overflow='';active=null;refreshMap();}

const KIND={mc:'Opción múltiple',who:'¿Quién lo dijo?',order:'Línea de tiempo',verse:'Completá el versículo',map:'Mapa'};
const kindLabel=t=>`<span class="kicker kind"><svg viewBox="-9 -9 18 18" aria-hidden="true" style="color:#E9A52C">${NICON[t]}</svg>Desafío · ${KIND[t]}</span>`;
function renderMC(c,el){
  const opts=shuffle(c.options.slice()),head=c.t==='who'?`<div class="quote">${esc(c.quote)}</div>`:`<h3>${esc(c.q)}</h3>`;
  el.innerHTML=`<div class="card">${kindLabel(c.t)}${head}<div class="opts">${opts.map((o,k)=>`<button class="opt" data-v="${esc(o)}"><span class="k">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('')}</div></div>`;
  if(c.t==='who'){vo('¿Quién lo dijo?','narrador');/* primero la pregunta: quien no lee sabe qué tiene que escuchar */vo(c.quote,FEMV.test(c.answer||'')?'mujer':'varon',{queue:1});}else vo(c.q,'narrador');if(voKids())opts.forEach(o=>vo(o,'narrador',{queue:1}));
  el.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(locked)return;locked=true;const ok=b.dataset.v===c.answer;el.querySelectorAll('.opt').forEach(x=>{x.disabled=true;if(x.dataset.v===c.answer)x.classList.add('correct');});if(!ok)b.classList.add('wrong');resolve(ok,`<p>Respuesta: <span class="answer">${esc(c.answer)}</span></p>`);});
}
function renderOrder(c,el){
  const items=shuffle(c.items.map((t,i)=>({t,i})));let picked=[];
  el.innerHTML=`<div class="card order">${kindLabel('order')}<h3>${esc(c.q)}</h3><p class="hint">Tocá los hechos del primero al último. Tocá uno marcado para corregir.</p><div class="opts">${items.map(it=>`<button class="opt" data-i="${it.i}"><span class="k"></span><span>${esc(it.t)}</span></button>`).join('')}</div><button class="primary" id="check" disabled>Comprobar</button></div>`;
  const btns=[...el.querySelectorAll('.opt')];vo(c.q);
  const paint=()=>{btns.forEach(b=>{const p=picked.indexOf(+b.dataset.i);b.classList.toggle('picked',p>=0);b.querySelector('.k').textContent=p>=0?p+1:'';});$('#check').disabled=picked.length!==c.items.length;};
  btns.forEach(b=>b.onclick=()=>{if(locked)return;const i=+b.dataset.i,p=picked.indexOf(i);if(p>=0)picked=picked.slice(0,p);else picked.push(i);paint();});
  $('#check').onclick=()=>{if(locked)return;locked=true;const ok=picked.every((v,k)=>v===k);btns.forEach(b=>{b.disabled=true;const i=+b.dataset.i;b.classList.remove('picked');b.classList.add(picked.indexOf(i)===i?'correct':'wrong');});$('#check').hidden=true;resolve(ok,ok?'':`<p>El orden correcto:</p><ol class="ordered">${c.items.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>`);};
}
function renderVerse(c,el){c=I18N.verseQ(c);
  const fill=c.blanks.map(()=>null);
  el.innerHTML=`<div class="card">${kindLabel('verse')}<h3>Elegí las palabras que faltan</h3><div class="verse" id="vtext"></div><div class="bank" id="bank"></div><button class="primary" id="check" disabled>Comprobar</button></div>`;
  const draw=()=>{
    $('#vtext').innerHTML=c.parts.map(p=>typeof p==='number'?`<button class="blank ${fill[p]!=null?'filled':''}" data-b="${p}">${fill[p]!=null?esc(c.bank[fill[p]]):'&nbsp;'}</button>`:esc(p)).join('');
    $('#bank').innerHTML=c.bank.map((w,k)=>`<button class="chip ${fill.includes(k)?'used':''}" data-k="${k}" ${fill.includes(k)?'disabled':''}>${esc(w)}</button>`).join('');
    $('#check').disabled=fill.includes(null);
    $('#vtext').querySelectorAll('.blank').forEach(x=>x.onclick=()=>{if(locked)return;fill[+x.dataset.b]=null;draw();});
    $('#bank').querySelectorAll('.chip').forEach(x=>x.onclick=()=>{if(locked)return;const e=fill.indexOf(null);if(e<0)return;fill[e]=+x.dataset.k;draw();});
  };
  draw();vo('Elegí las palabras que faltan');
  $('#check').onclick=()=>{if(locked)return;locked=true;const ok=fill.every((k,i)=>c.bank[k]===c.blanks[i]);$('#vtext').querySelectorAll('.blank').forEach(x=>{const i=+x.dataset.b;x.disabled=true;x.classList.add(c.bank[fill[i]]===c.blanks[i]?'correct':'wrong');});$('#bank').querySelectorAll('.chip').forEach(x=>x.disabled=true);$('#check').hidden=true;if(ok){const p=P();if(!p.verses.includes(active.id))p.verses.push(active.id);}resolve(ok,`<p>“${c.parts.map(p=>typeof p==='number'?`<b class="answer">${esc(c.blanks[p])}</b>`:esc(p)).join('')}”</p>`);};
}
function renderMap(c,el){
  const land='M150,0 L300,0 L300,400 L0,400 L0,352 L8,340 L37,304 L60,262 L87,211 L104,160 L120,104 L117,94 L128,72 L146,28 Z';
  const dots=MAP_PLACES.map(p=>`<g class="dot" data-id="${p.id}" tabindex="0" role="button" aria-label="Lugar en el mapa"><circle class="hit" cx="${p.x}" cy="${p.y}" r="14"/><circle class="ring" cx="${p.x}" cy="${p.y}" r="6"/><text x="${p.x+p.lx}" y="${p.y+p.ly}">${p.name}</text></g>`).join('');
  el.innerHTML=`<div class="card">${kindLabel('map')}<h3>${esc(c.q)}</h3><div class="mapbox"><svg viewBox="0 0 300 400" id="qmap" role="img" aria-label="Mapa de la tierra de Israel en tiempos de Jesús">
    <defs><linearGradient id="qland" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4E7C8"/><stop offset="1" stop-color="#E5CF9F"/></linearGradient></defs>
    <rect width="300" height="400" fill="#9FCBF2"/><path d="${land}" fill="url(#qland)" stroke="#fff" stroke-width="2"/>
    <path d="M211,109 C204,130 216,150 208,170 S214,210 205,228 S199,250 198,262" fill="none" stroke="#6FAFE6" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="210" cy="94" rx="9" ry="15" fill="#6FAFE6"/><ellipse cx="197" cy="312" rx="9" ry="50" fill="#6FAFE6"/>
    <g font-family="Nunito,sans-serif" font-weight="900" letter-spacing="2" fill="#8C7650" opacity=".8">
      <text x="148" y="150" font-size="10">GALILEA</text><text x="138" y="200" font-size="10">SAMARIA</text><text x="118" y="336" font-size="10">JUDEA</text>
      <text x="34" y="170" font-size="9" fill="#fff" transform="rotate(-62 34 170)">MAR MEDITERRÁNEO</text><text x="224" y="300" font-size="8" fill="#3F7FC2" transform="rotate(90 224 300)">MAR MUERTO</text>
      <text x="224" y="74" font-size="8" fill="#3F7FC2">MAR DE GALILEA</text><text x="221" y="168" font-size="8" fill="#3F7FC2" transform="rotate(80 221 168)">JORDÁN</text>
    </g>${dots}</svg></div><p class="hint">Cada punto es un lugar de los evangelios. Elegí uno.</p></div>`;vo(c.q);
  el.querySelectorAll('.dot').forEach(d=>{const act=()=>{if(locked)return;locked=true;const ok=d.dataset.id===c.target;$('#qmap').classList.add('revealed');el.querySelector(`.dot[data-id="${c.target}"]`).classList.add('correct');if(!ok)d.classList.add('wrong');if(ok){const p=P();if(!p.maps.includes(active.id))p.maps.push(active.id);}const t=MAP_PLACES.find(p=>p.id===c.target);resolve(ok,ok?'':`<p>El lugar marcado en verde es <span class="answer">${esc(t.name)}</span>.</p>`);};d.onclick=act;d.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act();}};});
}
let pendingMedals=[];
function resolve(ok,extra){
  const n=active,c=n.ch,p=P(),R=REGIONS[n.r].id;let pts=0;p.regions[R]=p.regions[R]||{};
  if(ok){p.streak++;p.best=Math.max(p.best,p.streak);pts=Math.round(100*mult(p.streak));p.trivia+=pts;p.regions[R].trivia=(p.regions[R].trivia||0)+pts;award('primer');if(p.streak>=5)award('racha5');}else p.streak=0;
  p.done[n.id]=ok;try{window.W3&&W3.metaEv&&W3.metaEv('parada');}catch(e){}
  if(isDone(`${R}-fA`)&&isDone(`${R}-fB`))award('explorador');
  if(p.maps.length>=3)award('cartografo');if(p.verses.length>=3)award('memoria');
  save();
  const fb=document.createElement('div');fb.className='feedback';
  fb.innerHTML=`<div class="res ${ok?'ok':'bad'}"><span class="badge">${ok?'<svg width="22" height="22" viewBox="0 0 22 22"><path d="M5 11.5l4 4 8-9" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>':'<svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 4v7M10 15v.5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'}</span><h3>${ok?(p.streak>=3?`¡Racha de ${p.streak}!`:'¡Correcto!'):'Casi'}</h3>${ok?`<span class="pts" id="ptsBadge">+${fmt(pts*PX)}</span>`:''}</div>${extra}<p>${esc(c.exp)}</p><span class="ref"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 2h4a1 1 0 0 1 1 1v8a1 1 0 0 0-1-1H1zM11 2H7a1 1 0 0 0-1 1v8a1 1 0 0 1 1-1h4z" fill="currentColor"/></svg>${esc(c.ref)}</span><button class="primary" id="cont">Seguir el camino</button>`;
  $('#chal').appendChild(fb);try{if(ok&&window.W3&&W3.glowAdd)W3.glowAdd(c.t==='verse'?3:2,'respuesta');}catch(e){}vo(ok?'¡Correcto!':'Casi');vo(c.exp,'narrador',{queue:1});if(c.t==='verse'&&c.parts)vo(c.parts.map(x=>typeof x==='number'?c.blanks[x]:x).join(''),'narrador',{queue:1});
  setTimeout(()=>{fb.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});if(ok)setTimeout(()=>{const b=$('#ptsBadge');if(!b)return;const r=b.getBoundingClientRect();sparks(r.left+r.width/2,r.top+r.height/2,30);floatText('+'+fmt(pts*PX),r.left,r.top-6);},350);},120);
  $('#cont').onclick=()=>{closeStop();if(n.k==='n3')toast('El camino se bifurca. Elegí por dónde seguir.');else if(n.k==='n5')toast('¡Se abrió la puerta de la etapa!');};
}
function award(id){const p=P();if(p.medals.includes(id))return;p.medals.push(id);pendingMedals.push(id);save();const m=MEDALS.find(x=>x.id===id);toast('Medalla nueva: '+m.name,m);}

/* ===== MINIJUEGOS ===== */
const GW=360,GH=520;
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function skyBg(c,th,t){const g=c.createLinearGradient(0,0,0,GH);g.addColorStop(0,th.sky[0]);g.addColorStop(1,th.sky[1]);c.fillStyle=g;c.fillRect(0,0,GW,GH);if(th.night){c.fillStyle='#fff';for(let i=0;i<30;i++){const x=(i*97)%GW,y=(i*53)%260;c.globalAlpha=.3+.5*(.5+.5*Math.sin(t*2+i));c.fillRect(x,y,1.6,1.6);}c.globalAlpha=1;}}
function puff(c,x,y,w,col){c.fillStyle=col||'#fff';c.beginPath();c.ellipse(x,y+w*.1,w*.5,w*.2,0,0,7);c.fill();c.beginPath();c.arc(x-w*.22,y,w*.22,0,7);c.fill();c.beginPath();c.arc(x+w*.04,y-w*.1,w*.3,0,7);c.fill();c.beginPath();c.arc(x+w*.28,y+.02*w,w*.2,0,7);c.fill();}
function glowC(c,x,y,r,col='255,236,170'){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},.9)`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill();}
function star4(c,x,y,s,col='#FFF3C4'){c.fillStyle=col;c.beginPath();c.moveTo(x,y-s*2);c.quadraticCurveTo(x+s*.3,y-s*.3,x+s*2,y);c.quadraticCurveTo(x+s*.3,y+s*.3,x,y+s*2);c.quadraticCurveTo(x-s*.3,y+s*.3,x-s*2,y);c.quadraticCurveTo(x-s*.3,y-s*.3,x,y-s*2);c.fill();}
function shadowE(c,x,y,w){c.fillStyle='rgba(34,64,127,.18)';c.beginPath();c.ellipse(x,y,w,w*.28,0,0,7);c.fill();}
const DRAW={
 star:(c,x,y,t)=>{glowC(c,x,y,22);star4(c,x,y,7+Math.sin(t*6)*.8,'#FFD45C');star4(c,x,y,3.5,'#FFFBEA');},
 orb:(c,x,y)=>{glowC(c,x,y,24);c.fillStyle='#FFF8DC';c.beginPath();c.arc(x,y,8,0,7);c.fill();},
 rock:(c,x,y)=>{shadowE(c,x,y+16,24);c.fillStyle='#B49A7C';c.beginPath();c.moveTo(x-24,y+14);c.lineTo(x-16,y-8);c.lineTo(x+2,y-16);c.lineTo(x+20,y-4);c.lineTo(x+24,y+14);c.closePath();c.fill();c.fillStyle='#D4BFA1';c.beginPath();c.moveTo(x-16,y-8);c.lineTo(x+2,y-16);c.lineTo(x-2,y-2);c.closePath();c.fill();},
 storm:(c,x,y,t)=>{c.save();c.translate(x,y);c.rotate(t*5);for(let i=0;i<3;i++){c.strokeStyle=`rgba(176,128,78,${.6-i*.12})`;c.lineWidth=6-i;c.beginPath();c.arc(0,0,10+i*7,i,i+4.2);c.stroke();}c.restore();},
 cart:(c,x,y)=>{shadowE(c,x,y+18,26);c.fillStyle='#B57E45';rr(c,x-24,y-12,48,22,5);c.fill();c.fillStyle='#D9A56A';rr(c,x-24,y-12,48,7,4);c.fill();c.fillStyle='#5B3B2A';c.beginPath();c.arc(x-14,y+12,6,0,7);c.fill();c.beginPath();c.arc(x+14,y+12,6,0,7);c.fill();},
 gloom:(c,x,y,t)=>{puff(c,x,y+Math.sin(t*4)*2,46,'#8A93AE');c.fillStyle='#fff';c.beginPath();c.arc(x-7,y,2,0,7);c.fill();c.beginPath();c.arc(x+7,y,2,0,7);c.fill();},
 thorn:(c,x,y)=>{c.strokeStyle='#4F6B33';c.lineWidth=3;c.lineCap='round';for(let i=0;i<7;i++){const a=i/7*6.28;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*15,y+Math.sin(a)*15);c.stroke();}c.fillStyle='#3F5A28';c.beginPath();c.arc(x,y,6,0,7);c.fill();},
 nail:(c,x,y,t)=>{c.save();c.translate(x,y);c.rotate(.5+Math.sin(t*3)*.2);c.fillStyle='#8E97AE';rr(c,-2.5,-14,5,26,2);c.fill();c.fillStyle='#6F7894';rr(c,-7,-16,14,5,2);c.fill();c.restore();},
 bee:(c,x,y,t)=>{c.fillStyle='rgba(255,255,255,.85)';c.beginPath();c.ellipse(x-4,y-9,6,4+Math.sin(t*30),-.5,0,7);c.fill();c.beginPath();c.ellipse(x+4,y-9,6,4+Math.sin(t*30),.5,0,7);c.fill();c.fillStyle='#F2B33D';c.beginPath();c.ellipse(x,y,11,8,0,0,7);c.fill();c.fillStyle='#3A2A1A';c.fillRect(x-3,y-8,3,16);c.fillRect(x+4,y-7,3,14);},
 sheep:(c,x,y)=>{c.fillStyle='#4B4440';c.fillRect(x-8,y+4,3,8);c.fillRect(x+5,y+4,3,8);c.fillStyle='#FFFDF8';[[x-8,y,8],[x,y-4,9],[x+8,y,8]].forEach(([a,b,r])=>{c.beginPath();c.arc(a,b,r,0,7);c.fill();});c.beginPath();c.ellipse(x,y+2,14,7,0,0,7);c.fill();c.fillStyle='#4B4440';c.beginPath();c.ellipse(x+15,y-3,5.5,4.6,0,0,7);c.fill();},
 lamb:(c,x,y,t)=>{glowC(c,x,y,26);DRAW.sheep(c,x,y,t);},
 gift:(c,x,y)=>{glowC(c,x,y,24);c.fillStyle='#F2B33D';rr(c,x-14,y-10,28,22,4);c.fill();c.fillStyle='#C47F14';c.fillRect(x-2,y-10,4,22);c.fillStyle='#FFE39A';rr(c,x-16,y-14,32,7,3);c.fill();},
 dove:(c,x,y,t)=>{const f=Math.sin(t*14)*6;glowC(c,x,y,22,'255,255,255');c.fillStyle='#fff';c.beginPath();c.moveTo(x-20,y-4-f);c.quadraticCurveTo(x-8,y-14-f,x,y);c.quadraticCurveTo(x+8,y-14-f,x+20,y-4-f);c.quadraticCurveTo(x+8,y-4,x+3,y+6);c.lineTo(x,y+12);c.lineTo(x-3,y+6);c.quadraticCurveTo(x-8,y-4,x-20,y-4-f);c.fill();c.beginPath();c.arc(x,y-1,4,0,7);c.fill();c.fillStyle='#F2B33D';c.beginPath();c.moveTo(x-1,y+1);c.lineTo(x,y+4);c.lineTo(x+1,y+1);c.fill();},
 plank:(c,x,y,t)=>{c.save();c.translate(x,y);c.rotate(Math.sin(t*2+x)*.3);c.fillStyle='#D9A56A';rr(c,-22,-5,44,10,3);c.fill();c.strokeStyle='#B57E45';c.lineWidth=1.2;c.beginPath();c.moveTo(-16,-1);c.lineTo(-4,-1);c.moveTo(4,2);c.lineTo(16,2);c.stroke();c.restore();},
 scroll:(c,x,y)=>{glowC(c,x,y,24);c.fillStyle='#FBF3E2';rr(c,x-14,y-10,28,20,3);c.fill();c.fillStyle='#B57E45';rr(c,x-18,y-12,6,24,3);c.fill();rr(c,x+12,y-12,6,24,3);c.fill();},
 honey:(c,x,y)=>{for(const [a,b] of [[0,0],[11,0],[5.5,-9.5],[-5.5,-9.5],[-11,0],[5.5,9.5]]){c.fillStyle='#F2B33D';c.strokeStyle='#C47F14';c.lineWidth=1.4;c.beginPath();for(let i=0;i<6;i++){const an=i/6*6.28+.52;c.lineTo(x+a+Math.cos(an)*6,y+b+Math.sin(an)*6);}c.closePath();c.fill();c.stroke();}},
 lantern:(c,x,y)=>{glowC(c,x,y,30);c.fillStyle='#F2B33D';rr(c,x-11,y-14,22,28,6);c.fill();c.fillStyle='#FFF6D0';rr(c,x-7,y-9,14,18,4);c.fill();c.fillStyle='#B57E45';c.fillRect(x-8,y-18,16,4);}
};
// el jugador en los minijuegos: si ya están los cuadros del avatar 3D, se dibuja ese (mismo personaje que en el mundo)
let AVSPR=null;
function avSprReq(av){AVSPR=null;try{if(window.W3&&W3.avSprites){const pr=W3.avSprites(av);if(pr&&pr.then)pr.then(r=>{AVSPR=r||null;}).catch(()=>{});}}catch(e){}}
function drawMe(c,x,y,s,a,t,walk,basket){a=Object.assign({},a,{skin:skinFix(a&&a.skin)});
  if(AVSPR&&!basket){const A=AVSPR,i=walk?Math.floor(t*11)%A.NF:A.NF,h=46*s*(branch==='ados'?1.12:1),w=h*A.FW/A.FH;c.save();shadowE(c,x,y,15*s);c.drawImage(A.cv,i*A.FW,0,A.FW,A.FH,x-w/2,y-h*.97,w,h);c.restore();return;}
  const {leg,bh,hr}=body(a),top=-(leg+bh),hy=top-hr+2.5,sw=walk?Math.sin(t*16)*.45:0,dk=shade(a.outfit,-.22);
  c.save();c.translate(x,y);c.scale(s,s);shadowE(c,0,0,15);c.translate(0,walk?-Math.abs(Math.sin(t*16))*1.5:0);
  [[-4.2,sw],[4.2,-sw]].forEach(([lx,an])=>{c.save();c.translate(lx,-leg);c.rotate(an);c.fillStyle='#34426E';rr(c,-2.8,0,5.6,leg,2.8);c.fill();c.fillStyle='#fff';c.beginPath();c.ellipse(0,leg-1,3.8,2.2,0,0,7);c.fill();c.restore();});
  if(a.g==='chica'){c.fillStyle=a.hair;c.beginPath();c.ellipse(0,hy+6,hr+2.4,hr+7,0,0,7);c.fill();}
  [[-12.9,-sw],[12.9,sw]].forEach(([ax,an])=>{c.save();c.translate(ax,top+4);c.rotate(basket?(ax<0?2.7:-2.7):an*.8);c.fillStyle=dk;rr(c,-2.6,0,5.2,bh-6,2.6);c.fill();c.fillStyle=a.skin;c.beginPath();c.arc(0,bh-5,2.8,0,7);c.fill();c.restore();});
  const g=c.createLinearGradient(0,top,0,top+bh);g.addColorStop(0,shade(a.outfit,.12));g.addColorStop(1,dk);c.fillStyle=g;rr(c,-11,top,22,bh+3,9);c.fill();
  c.fillStyle=a.skin;c.beginPath();c.arc(0,hy,hr,0,7);c.fill();
  c.fillStyle=a.hair;c.beginPath();c.arc(0,hy-1,hr+.7,Math.PI*1.04,Math.PI*1.96);c.quadraticCurveTo(2,hy-hr*.75,-hr,hy);c.fill();
  c.fillStyle='#1A2B57';c.beginPath();c.ellipse(-4,hy+1.6,1.6,2,0,0,7);c.fill();c.beginPath();c.ellipse(4,hy+1.6,1.6,2,0,0,7);c.fill();
  c.strokeStyle='#1A2B57';c.lineWidth=1.4;c.lineCap='round';c.beginPath();c.moveTo(-2.8,hy+5.4);c.quadraticCurveTo(0,hy+7.8,2.8,hy+5.4);c.stroke();
  if(basket){const by=top-hr*2-10;c.fillStyle='#C38E58';rr(c,-22,by,44,16,6);c.fill();c.strokeStyle='#8B5B32';c.lineWidth=1.5;for(let i=-16;i<=16;i+=8){c.beginPath();c.moveTo(i,by+2);c.lineTo(i,by+14);c.stroke();}c.fillStyle='#E0B07A';rr(c,-24,by-3,48,6,3);c.fill();}
  c.restore();
}
function Runner(th,f,av){
  const lanes=[80,180,280],hero=!!th.hx;let lane=1,px=180,objs=[],tt=0,spawn=.8,haz=3.2,score=0,over=false,scroll=0;const decor=[];
  for(let i=0;i<8;i++)decor.push({x:i%2?346:14,y:i*70,k:i%3});
  return {get score(){return Math.floor(score)},get over(){return over},
   demo(){spawn=9;haz=9;objs=[{lane:1,y:40,k:'obs'},{lane:0,y:-60,k:'obs'},{lane:2,y:-40,k:'item'}];return [...MN_T(305,300,.7),['espera',()=>!objs.some(o=>o.k==='item'),3.2],['espera',.3]];},
   input(k,d){if(over)return;if(k==='left')lane=Math.max(0,lane-1);else if(k==='right')lane=Math.min(2,lane+1);else if(k==='tap')lane=d.x<px?Math.max(0,lane-1):Math.min(2,lane+1);},
   update(dt){if(over)return;tt+=dt;const v=(240+tt*10)*f;scroll+=v*dt;px+=(lanes[lane]-px)*Math.min(1,dt*16);score+=v*dt/40;spawn-=dt;
    if(spawn<=0){spawn=Math.max(.36,1-tt*.013)/f;const L=Math.floor(Math.random()*3),it=Math.random()<.3;objs.push({lane:L,y:-40,k:it?'item':'obs'});if(!it&&tt>6&&Math.random()<.4){const L2=(L+1+Math.floor(Math.random()*2))%3;objs.push({lane:L2,y:-40-Math.random()*20,k:'obs'});}}
    // Hero: piedras que caen (con sombra que avisa) y piedras que ruedan de costado (con flecha que avisa)
    if(hero){haz-=dt;if(haz<=0&&tt>2.5){haz=Math.max(1.1,2.6-tt*.02)/Math.sqrt(f);if(Math.random()<.55){objs.push({k:'warn',lane:Math.floor(Math.random()*3),y:120+Math.random()*120,w:.95});}else{const sd=Math.random()<.5?-1:1;objs.push({k:'rwarn',sd,y:170+Math.random()*110,w:.8});}}}
    for(const o of objs){o.y+=v*dt;
      if(o.k==='warn'){o.w-=dt;if(o.w<=0){o.k='obs';o.drop=.22;}continue;}
      if(o.k==='rwarn'){o.w-=dt;if(o.w<=0){o.k='roll';o.x=o.sd<0?-30:390;o.vx=-o.sd*(150+tt*2)*f;o.rot=0;}continue;}
      if(o.k==='roll'){o.x+=o.vx*dt;o.rot+=o.vx*dt/22;if(o.x<-60||o.x>420)o.dead=true;}
      if(o.drop>0){o.drop-=dt;continue;}
      const ox=o.k==='roll'?o.x:lanes[o.lane];
      if(!o.dead&&Math.abs(o.y-430)<28&&Math.abs(ox-px)<(o.k==='roll'?34:42)){if(o.k==='obs'||o.k==='roll')over=true;else{o.dead=true;score+=10;burstAt(lanes[o.lane],430);}}}
    objs=objs.filter(o=>o.y<580&&!o.dead);decor.forEach(d=>{d.y+=v*dt*.9;if(d.y>560)d.y-=560;});},
   draw(c,t){const g=c.createLinearGradient(0,0,0,GH);g.addColorStop(0,th.side);g.addColorStop(1,shade(th.side,-.12));c.fillStyle=g;c.fillRect(0,0,GW,GH);
    if(th.night){c.fillStyle='rgba(20,30,80,.25)';c.fillRect(0,0,GW,GH);}
    c.fillStyle=th.road;rr(c,28,-20,304,GH+40,26);c.fill();c.fillStyle='rgba(255,255,255,.28)';rr(c,34,-20,8,GH+40,4);c.fill();rr(c,318,-20,8,GH+40,4);c.fill();
    c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=4;c.setLineDash([22,26]);c.lineDashOffset=-scroll;[130,230].forEach(x=>{c.beginPath();c.moveTo(x,-20);c.lineTo(x,GH+20);c.stroke();});c.setLineDash([]);
    decor.forEach(d=>{if(d.k===0)puff(c,d.x,d.y,40,'rgba(255,255,255,.85)');else{c.fillStyle=shade(th.side,-.25);c.beginPath();c.arc(d.x,d.y,9+d.k*3,0,7);c.fill();}});
    for(const o of objs){const x=o.k==='roll'?o.x:o.k==='rwarn'?(o.sd<0?22:338):lanes[o.lane];
      if(o.k==='warn'){const k=1-o.w/.95;c.fillStyle=`rgba(20,10,0,${.18+k*.3})`;c.beginPath();c.ellipse(x,o.y+10,10+k*20,4+k*7,0,0,7);c.fill();c.strokeStyle=`rgba(232,71,59,${.5+Math.sin(t*20)*.3})`;c.lineWidth=3;c.beginPath();c.ellipse(x,o.y+10,24,9,0,0,7);c.stroke();continue;}
      if(o.k==='rwarn'){c.save();c.translate(x,o.y);c.scale(-o.sd,1);c.fillStyle=`rgba(232,71,59,${.55+Math.sin(t*22)*.35})`;c.beginPath();c.moveTo(-12,-12);c.lineTo(10,0);c.lineTo(-12,12);c.closePath();c.fill();c.restore();continue;}
      if(o.k==='roll'){c.save();c.translate(x,o.y);c.rotate(o.rot);DRAW[th.obs](c,0,0,t);c.restore();continue;}
      if(o.k==='obs'){if(o.drop>0){c.fillStyle='rgba(20,10,0,.4)';c.beginPath();c.ellipse(x,o.y+10,26,9,0,0,7);c.fill();DRAW[th.obs](c,x,o.y-o.drop*600,t);}else DRAW[th.obs](c,x,o.y,t);}else DRAW[th.item](c,x,o.y,t);}
    drawMe(c,px,452,1.2,av,t,!over);}};
}
function Flyer(th,f){
  const G=1450*Math.sqrt(f),J=-420,gap=Math.round(190-(f-.72)*60),W=64;let y=240,vy=0,pipes=[],sp=0,score=0,over=false,tt=0,started=false;const far=[];
  for(let i=0;i<6;i++)far.push({x:i*70,y:60+Math.random()*380,w:60+Math.random()*60});
  return {get score(){return score},get over(){return over},
   demo(){pipes=[{x:330,gy:212,passed:false,star:true,got:false}];sp=9;const A=[['espera',()=>!started||(y>236&&vy>0),1.4],['baja'],['espera',.1],['sube']];return [['va',245,400,.6],...A,...A,...A,...A,...A,['espera',.2]];},
   input(k){if(over)return;if(k==='tap'||k==='up'){started=true;vy=J;}},
   update(dt){tt+=dt;if(!started){y=240+Math.sin(tt*3)*8;return;}if(over)return;const spd=(150+tt*3.2)*f;vy+=G*dt;y+=vy*dt;sp-=dt;
    if(sp<=0){sp=1.5;pipes.push({x:GW+40,gy:150+Math.random()*220,passed:false,star:Math.random()<.55,got:false});}
    for(const p of pipes){p.x-=spd*dt;if(!p.passed&&p.x+W/2<110){p.passed=true;score+=10;}
     if(p.star&&!p.got&&Math.abs(p.x-110)<20&&Math.abs(p.gy-y)<24){p.got=true;score+=5;burstAt(110,y);}
     if(Math.abs(p.x-110)<W/2+12&&(y<p.gy-gap/2+12||y>p.gy+gap/2-12))over=true;}
    pipes=pipes.filter(p=>p.x>-80);if(y>GH-16||y<-20)over=true;far.forEach(c=>{c.x-=spd*dt*.3;if(c.x<-80)c.x+=GW+160;});},
   draw(c,t){skyBg(c,th,t);far.forEach(d=>puff(c,d.x,d.y,d.w,th.night?'rgba(255,255,255,.18)':'rgba(255,255,255,.55)'));
    for(const p of pipes){const top=p.gy-gap/2,bot=p.gy+gap/2,col=th.night?'#E4E9FF':'#FFFFFF';
     for(let yy=top-10;yy>-40;yy-=26)puff(c,p.x,yy,W+18,col);for(let yy=bot+10;yy<GH+40;yy+=26)puff(c,p.x,yy,W+18,col);
     if(p.star&&!p.got)DRAW.star(c,p.x,p.gy,t);}
    c.save();c.translate(110,y);c.rotate(Math.max(-.5,Math.min(.9,vy/700)));DRAW[th.player](c,0,0,t);c.restore();
    if(!started){c.fillStyle='rgba(34,64,127,.8)';c.font='800 16px Nunito, sans-serif';c.textAlign='center';c.fillText('Tocá para volar',GW/2,GH-40);}}};
}
function Crosser(th,f,av){
  const COLS=7,CW=GW/COLS,RHh=58,rows=[];let row=0,maxRow=0,px=CW*3.5,cam=0,over=false,hop=0,tt=0,lastType='safe',run=0,floor=0;
  function gen(i){if(i<2)return {t:'safe'};const rv=th.river,r=Math.random();let t;
    if(lastType==='safe')t=r<rv?'river':'road';else t=r<.28?'safe':(Math.random()<rv?'river':'road');
    if(t===lastType&&t!=='safe'){run++;if(run>=3){t='safe';run=0;}}else run=0;lastType=t;
    if(t==='safe')return {t};
    const dir=Math.random()<.5?-1:1,sp=(42+Math.min(i,90)*1.3)*f*(.8+Math.random()*.5)*dir,segs=[];
    if(t==='river'){let x=-40;while(x<GW+60){const w=CW*(1.8+Math.random()*1.2);segs.push({x:x+w/2,w});x+=w+CW*(1.1+Math.random()*.9);}}
    else{let x=-20;while(x<GW+60){const w=CW*.95;segs.push({x:x+w/2,w});x+=w+CW*(1.8+Math.random()*2.2);}}
    const last=segs[segs.length-1];return {t,sp,segs,span:Math.max(GW+120,last.x+last.w/2+60)};}
  const rowAt=i=>{while(rows.length<=i)rows.push(gen(rows.length));return rows[i];};
  const yOf=i=>GH-70-(i-cam)*RHh;
  function move(d){if(over)return;if(d==='up'){row++;hop=1;}else if(d==='down'&&row>0){row--;hop=1;}else if(d==='left')px=Math.max(CW/2,px-CW);else if(d==='right')px=Math.min(GW-CW/2,px+CW);
    if(rowAt(row).t!=='river')px=Math.round((px-CW/2)/CW)*CW+CW/2;maxRow=Math.max(maxRow,row);}
  return {get score(){return maxRow*10},get over(){return over},
   demo(){rows.length=0;rows.push({t:'safe'},{t:'safe'},{t:'road',sp:55,segs:[{x:300,w:49}],span:480},{t:'road',sp:-55,segs:[{x:70,w:49}],span:480},{t:'safe'},{t:'safe'});lastType='safe';return [0,1,2,3].flatMap(i=>MN_T(275,400,i?.12:.6,.28)).concat([['espera',.2]]);},
   input(k){move(k==='tap'?'up':k);},
   update(dt){tt+=dt;hop=Math.max(0,hop-dt*7);if(!over&&tt>2.5)floor+=dt*(.22+tt*.004)*f;cam+=(Math.max(0,row-2)-cam)*Math.min(1,dt*6);if(floor-1.2>cam)cam=floor-1.2;if(over)return;if(row<floor-1.6){over=true;return;}
    for(let i=Math.max(0,Math.floor(cam)-2);i<Math.floor(cam)+12;i++){const R=rowAt(i);if(!R.segs)continue;for(const s of R.segs){s.x+=R.sp*dt;if(R.sp>0&&s.x-s.w/2>GW+40)s.x-=R.span;if(R.sp<0&&s.x+s.w/2<-40)s.x+=R.span;}}
    const R=rowAt(row);
    if(R.t==='river'&&hop<.5){const on=R.segs.find(s=>Math.abs(s.x-px)<s.w/2-4);if(!on){over=true;splash(px,yOf(row));}else{px+=R.sp*dt;if(px<4||px>GW-4)over=true;}}
    if(R.t==='road'&&hop<.4&&R.segs.some(s=>Math.abs(s.x-px)<s.w/2+10))over=true;},
   draw(c,t){skyBg(c,th,t);
    for(let i=Math.max(0,Math.floor(cam)-2);i<Math.floor(cam)+11;i++){const R=rowAt(i),y=yOf(i);
     if(R.t==='safe'){c.fillStyle=i%2?th.land:shade(th.land,-.05);c.fillRect(0,y-RHh/2,GW,RHh);c.fillStyle=shade(th.land,-.18);for(let k=0;k<5;k++){const x=(k*83+i*37)%GW;c.beginPath();c.arc(x,y+((k*13)%20)-10,3,0,7);c.fill();}}
     else if(R.t==='river'){const g=c.createLinearGradient(0,y-RHh/2,0,y+RHh/2);g.addColorStop(0,'#8FD0F5');g.addColorStop(1,'#4B92D4');c.fillStyle=g;c.fillRect(0,y-RHh/2,GW,RHh);c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=2;for(let k=0;k<4;k++){const x=((k*97+tt*20*(i%2?1:-1))%GW+GW)%GW;c.beginPath();c.moveTo(x,y+(k%2?8:-8));c.lineTo(x+20,y+(k%2?8:-8));c.stroke();}
      for(const s of R.segs){c.fillStyle='#A9733F';rr(c,s.x-s.w/2,y-14,s.w,28,13);c.fill();c.fillStyle='#C9935C';rr(c,s.x-s.w/2+4,y-12,s.w-8,9,5);c.fill();c.fillStyle='#8B5B32';c.beginPath();c.arc(s.x-s.w/2+10,y,5,0,7);c.fill();}}
     else{c.fillStyle=th.lane;c.fillRect(0,y-RHh/2,GW,RHh);c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2;c.setLineDash([14,14]);c.beginPath();c.moveTo(0,y);c.lineTo(GW,y);c.stroke();c.setLineDash([]);for(const s of R.segs)DRAW[th.mover](c,s.x,y-4,t);}}
    drawMe(c,px,yOf(row)+14-Math.sin(hop*Math.PI)*12,1.05,av,t,hop>0);
    const fy=yOf(floor-1.6)+RHh/2,fg=c.createLinearGradient(0,fy-60,0,fy+20);fg.addColorStop(0,'rgba(255,255,255,0)');fg.addColorStop(1,'rgba(255,255,255,.95)');c.fillStyle=fg;c.fillRect(0,fy-60,GW,GH);for(let k=0;k<5;k++)puff(c,k*90+((t*10)%90),fy,110,'rgba(255,255,255,.9)');}};
}
function Catcher(th,f,av){
  let bx=180,tx=180,items=[],sp=.6,score=0,lives=3+pazNew(),over=false,tt=0,flash=0;const B=body(av),by=488-(B.leg+B.bh+B.hr*2+10)*1.2;
  return {get score(){return score},get over(){return over},
   demo(){sp=9;items=[[90,190],[270,20]].map(([x,y])=>({x,y,v:165,bad:false,ph:0}));return [['va',180,470,.45],['baja'],['va',94,470,.4],['espera',()=>score>=10,2.5],['va',272,470,.5],['espera',()=>score>=20,2.5],['espera',.25],['sube'],['espera',.2]];},
   input(k,d){if(over)return;if(k==='move'||k==='tap')tx=Math.max(26,Math.min(GW-26,d.x));if(k==='nudge')tx=Math.max(26,Math.min(GW-26,bx+d.dx));if(k==='left')tx=Math.max(26,tx-48);if(k==='right')tx=Math.min(GW-26,tx+48);},
   update(dt){if(over)return;tt+=dt;flash=Math.max(0,flash-dt);bx+=(tx-bx)*Math.min(1,dt*14);sp-=dt;
    if(sp<=0){sp=Math.max(.34,.95-tt*.012)/f;const bad=Math.random()<Math.min(.42,.18+tt*.006);items.push({x:30+Math.random()*(GW-60),y:-30,v:(120+tt*4.5)*f*(.85+Math.random()*.3),bad,ph:Math.random()*6});}
    for(const it of items){it.y+=it.v*dt;it.x+=Math.sin(tt*2+it.ph)*20*dt;
     if(!it.dead&&it.y>by-14&&it.y<by+18&&Math.abs(it.x-bx)<30){it.dead=true;if(it.bad){lives-=pazHit();flash=.35;}else{score+=10;burstAt(it.x,it.y);}}
     if(!it.dead&&it.y>GH+20){it.dead=true;if(!it.bad){lives-=pazHit();flash=.35;}}}
    items=items.filter(i=>!i.dead);if(lives<=0)over=true;},
   draw(c,t){skyBg(c,th,t);for(let i=0;i<4;i++)puff(c,(i*110+t*8)%(GW+120)-60,90+i*90,90,th.night?'rgba(255,255,255,.15)':'rgba(255,255,255,.55)');
    c.fillStyle=th.hx?'#2B2418':th.night?'#3B4C8E':'#CFE5B6';c.beginPath();c.ellipse(GW/2,GH+40,GW*.8,90,0,0,7);c.fill();
    for(const it of items)DRAW[it.bad?th.bad:th.good](c,it.x,it.y,t);
    drawMe(c,bx,488,1.2,av,t,false,true);
    for(let i=0;i<3;i++){c.fillStyle=i<lives?'#EF6F61':'rgba(34,64,127,.18)';const x=22+i*24,y=24;c.beginPath();c.moveTo(x,y+6);c.bezierCurveTo(x-10,y-2,x-6,y-10,x,y-4);c.bezierCurveTo(x+6,y-10,x+10,y-2,x,y+6);c.fill();}
    if(flash>0){c.fillStyle=`rgba(239,111,97,${flash})`;c.fillRect(0,0,GW,GH);}}};
}
/* ===== juegos nuevos: memoria, laberinto, Simón y versículo ===== */
/* Paz (fruto del Espíritu, solo Hero): invulnerabilidad breve tras un golpe, corazones extra y escudo del primer golpe; el juego no se pausa */
const PZ={until:0,shield:false};
const pazV=()=>{try{if(branch!=='ados')return 0;const a=P().attr||{};return Math.min(50,(a.paz||0)+((a.xl||{}).paz||0));}catch(e){return 0;}};
function pazNew(){const v=pazV();PZ.until=0;PZ.shield=v>=50;return v>=40?2:v>=20?1:0;}
function pazHit(){const v=pazV();if(branch!=='ados')return 1;const now=performance.now();try{window.W3&&W3.axGain&&W3.axGain('paz',1);}catch(e){}if(now<PZ.until)return 0;if(PZ.shield){PZ.shield=false;PZ.until=now+1000;try{toast('🕊️ Escudo de paz: este golpe no cuenta.');}catch(e){}return 0;}const w=[0,500,1000,1000,2000,2000][Math.min(5,Math.floor(v/10))];PZ.until=now+w;return 1;}
function hearts(c,n,max){max=Math.max(max,n);for(let i=0;i<max;i++){c.fillStyle=i<n?'#EF6F61':'rgba(34,64,127,.18)';const x=22+i*24,y=24;c.beginPath();c.moveTo(x,y+6);c.bezierCurveTo(x-10,y-2,x-6,y-10,x,y-4);c.bezierCurveTo(x+6,y-10,x+10,y-2,x,y+6);c.fill();}}
function timeBar(c,th,left,full){const w=GW-180,x=GW-w-16,y=18,k=Math.max(0,Math.min(1,left/full));c.fillStyle=th.hx?'rgba(233,195,122,.16)':'rgba(34,64,127,.14)';rr(c,x,y,w,10,5);c.fill();c.fillStyle=k<.25?'#EF6F61':th.hx?'#E2AC55':'#FF9636';if(k>0){rr(c,x,y,Math.max(10,w*k),10,5);c.fill();}c.fillStyle=th.hx?'#F1D7A2':th.night?'#FFFFFF':'#22407F';c.font='800 12px Nunito,sans-serif';c.textAlign='right';c.fillText(Math.ceil(Math.max(0,left))+' s',x-8,y+9);c.textAlign='left';}
function banner(c,th,txt,a){if(a<=0)return;c.globalAlpha=Math.min(1,a);c.font='900 22px Nunito,sans-serif';c.textAlign='center';const w=c.measureText(txt).width+40;c.fillStyle=th.hx?'rgba(20,16,10,.85)':'rgba(255,255,255,.92)';rr(c,GW/2-w/2,GH/2-26,w,48,24);c.fill();c.fillStyle=th.hx?'#FFE3A6':'#22407F';c.fillText(txt,GW/2,GH/2+6);c.textAlign='left';c.globalAlpha=1;}
let AC=null;function tone(fq,d=.22){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=fq;g.gain.setValueAtTime(.0001,AC.currentTime);g.gain.exponentialRampToValueAtTime(.18,AC.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+d+.05);}catch(e){}}

function Memo(th,f,av){
  const keys=th.pairs;let cards=[],open=[],lock=0,score=0,over=false,tt=0,round=0,ban=0,full=0,left=0;
  function deal(){round++;const n=Math.min(keys.length,2+round*2),pick=shuffle(keys.slice()).slice(0,n),deck=shuffle([...pick,...pick]);
    const cols=4,rows=Math.ceil(deck.length/cols),gx=10,gy=10,w=(GW-32-gx*(cols-1))/cols,h=Math.min(96,(GH-92-gy*(rows-1))/rows),top=70+(GH-80-(rows*h+(rows-1)*gy))/2;
    cards=deck.map((k,i)=>({k,x:16+(i%cols)*(w+gx),y:top+Math.floor(i/cols)*(h+gy),w,h,up:false,done:false,flip:0}));open=[];
    const add=(th.hx?22:10+n*6)/f;left=round===1?add:left+add;/* Hero: el mismo tiempo corto en cada ronda, aunque la ronda sea más difícil */full=Math.max(full,left);ban=1.4;}
  deal();
  return {get score(){return score},get over(){return over},
   demo(){ban=0;const a=cards[0],b=cards.find(q=>q!==a&&q.k===a.k),T=q=>MN_T(q.x+q.w/2,q.y+q.h/2,.6);return [...T(a),...T(b),['espera',.5]];},
   input(k,d){if(over||k!=='tap'||lock>0||ban>.9)return;const cd=cards.find(q=>d.x>q.x&&d.x<q.x+q.w&&d.y>q.y&&d.y<q.y+q.h);if(!cd||cd.up||cd.done)return;
    cd.up=true;open.push(cd);tone(520+open.length*110,.12);
    if(open.length===2){const [a,b]=open;if(a.k===b.k){a.done=b.done=true;score+=20;open=[];burstAt(a.x+a.w/2,a.y+a.h/2);burstAt(b.x+b.w/2,b.y+b.h/2);tone(880,.25);left+=2;
      if(cards.every(q=>q.done)){score+=10*round+Math.round(left);lock=.9;setTimeout(()=>{if(!over)deal();},800);}}else lock=.75;}},
   update(dt){if(over)return;tt+=dt;ban=Math.max(0,ban-dt);if(ban<.9)left-=dt;if(left<=0){left=0;over=true;}
    if(lock>0){lock-=dt;if(lock<=0&&open.length===2){open.forEach(q=>q.up=false);open=[];}}
    cards.forEach(q=>{const tg=q.up||q.done?1:0;q.flip+=(tg-q.flip)*Math.min(1,dt*14);});},
   draw(c,t){skyBg(c,th,t);timeBar(c,th,left,full);c.fillStyle=th.hx?'#F1D7A2':th.night?'#FFFFFF':'#22407F';c.font='900 12px Nunito,sans-serif';c.fillText('RONDA '+round,16,27);
    for(const q of cards){const s=Math.abs(Math.cos(q.flip*Math.PI)),front=q.flip>.5,cx=q.x+q.w/2,cy=q.y+q.h/2;c.save();c.translate(cx,cy);c.scale(Math.max(.02,s),1);
     if(front){c.fillStyle=q.done?(th.hx?'#3A3020':'#E9F8EF'):(th.hx?'#2A2418':'#FFFFFF');rr(c,-q.w/2,-q.h/2,q.w,q.h,14);c.fill();c.strokeStyle=q.done?'#5FD39A':(th.hx?'rgba(233,195,122,.5)':'rgba(34,64,127,.15)');c.lineWidth=2;c.stroke();c.save();c.scale(1/Math.max(.02,s),1);c.restore();DRAW[q.k](c,0,4,t);}
     else{const g=c.createLinearGradient(0,-q.h/2,0,q.h/2);g.addColorStop(0,th.hx?'#3B3122':'#6C8CF0');g.addColorStop(1,th.hx?'#1E1912':'#3E5BC8');c.fillStyle=g;rr(c,-q.w/2,-q.h/2,q.w,q.h,14);c.fill();c.strokeStyle=th.hx?'rgba(233,195,122,.55)':'rgba(255,255,255,.55)';c.lineWidth=2;rr(c,-q.w/2+6,-q.h/2+6,q.w-12,q.h-12,10);c.stroke();star4(c,0,0,9,th.hx?'#E2AC55':'#FFD45C');}
     c.restore();}
    banner(c,th,'Ronda '+round,ban);}};
}

function Maze(th,f,av){
  let round=0,C,R,cs,ox,oy,W,px=0,py=0,dx=0,dy=0,items=[],score=0,over=false,left=0,full=0,ban=0,tt=0,face=1;
  function gen(){round++;C=Math.min(13,5+round*2);R=Math.min(17,7+round*2);cs=Math.floor(Math.min((GW-24)/C,(GH-80)/R));ox=Math.floor((GW-C*cs)/2);oy=56+Math.floor((GH-64-R*cs)/2);
    W=Array.from({length:C*R},()=>15);const seen=new Uint8Array(C*R),st=[0];seen[0]=1;
    while(st.length){const i=st[st.length-1],x=i%C,y=Math.floor(i/C),nb=[];if(y>0&&!seen[i-C])nb.push([i-C,1,4]);if(x<C-1&&!seen[i+1])nb.push([i+1,2,8]);if(y<R-1&&!seen[i+C])nb.push([i+C,4,1]);if(x>0&&!seen[i-1])nb.push([i-1,8,2]);
     if(!nb.length){st.pop();continue;}const [j,a,b]=nb[Math.floor(Math.random()*nb.length)];W[i]&=~a;W[j]&=~b;seen[j]=1;st.push(j);}
    for(let k=0;k<Math.floor(C*R/14);k++){const i=Math.floor(Math.random()*C*R),x=i%C,y=Math.floor(i/C);if(x<C-1&&Math.random()<.5){W[i]&=~2;W[i+1]&=~8;}else if(y<R-1){W[i]&=~4;W[i+C]&=~1;}}
    px=0;py=0;dx=0;dy=0;items=[];const used=new Set([0,C*R-1]);for(let k=0;k<2+round;k++){let i;do i=Math.floor(Math.random()*C*R);while(used.has(i));used.add(i);items.push({x:i%C,y:Math.floor(i/C)});}
    const add=(th.hx?18:C*R/6+8)/f;left=round===1?add:left+add;full=Math.max(full,left);ban=1.3;}
  gen();
  const move=k=>{if(over||ban>.8)return;const i=py*C+px,m={up:[0,-1,1],right:[1,0,2],down:[0,1,4],left:[-1,0,8]}[k];if(!m||W[i]&m[2])return;px+=m[0];py+=m[1];if(m[0])face=m[0];tone(330+((px+py)%5)*40,.06);
    const it=items.findIndex(q=>q.x===px&&q.y===py);if(it>=0){items.splice(it,1);score+=10;burstAt(ox+px*cs+cs/2,oy+py*cs+cs/2);tone(780,.18);}
    if(px===C-1&&py===R-1){score+=50+Math.round(left);burstAt(ox+px*cs+cs/2,oy+py*cs+cs/2);tone(990,.35);ban=2;setTimeout(()=>{if(!over)gen();},700);}};
  return {get score(){return score},get over(){return over},
   demo(){ban=0;const de={0:-1},q=[0],F=C*R-1;while(q.length){const i=q.shift();if(i===F)break;[[1,-C],[2,1],[4,C],[8,-1]].forEach(([m,d])=>{if(!(W[i]&m)&&!((i+d) in de)){de[i+d]=i;q.push(i+d);}});}const L=[];for(let i=F;i>0;i=de[i])L.unshift(i);return L.slice(0,4).flatMap((i,j)=>MN_T(ox+(i%C+.5)*cs,oy+(Math.floor(i/C)+.5)*cs,j?.28:.6,.1)).concat([['espera',.3]]);},
   input(k,d){if(k==='tap'){const ax=ox+(px+.5)*cs,ay=oy+(py+.5)*cs,ddx=d.x-ax,ddy=d.y-ay;if(Math.abs(ddx)<cs*.5&&Math.abs(ddy)<cs*.5)return;move(Math.abs(ddx)>Math.abs(ddy)?(ddx<0?'left':'right'):(ddy<0?'up':'down'));}else move(k);},
   update(dt){if(over)return;tt+=dt;ban=Math.max(0,ban-dt);if(ban<.8)left-=dt;if(left<=0){left=0;over=true;}dx+=(px-dx)*Math.min(1,dt*18);dy+=(py-dy)*Math.min(1,dt*18);},
   draw(c,t){skyBg(c,th,t);timeBar(c,th,left,full);c.fillStyle=th.hx?'#F1D7A2':th.night?'#FFFFFF':'#22407F';c.font='900 12px Nunito,sans-serif';c.fillText('LABERINTO '+round,16,27);
    c.fillStyle=th.hx?'#1A1610':'#F3E5C2';rr(c,ox-6,oy-6,C*cs+12,R*cs+12,10);c.fill();
    const gxp=ox+(C-.5)*cs,gyp=oy+(R-.5)*cs;glowC(c,gxp,gyp,cs*1.2);DRAW[th.goal](c,gxp,gyp,t);
    for(const q of items){c.save();c.translate(ox+(q.x+.5)*cs,oy+(q.y+.5)*cs);c.scale(.62,.62);DRAW[th.item](c,0,0,t);c.restore();}
    c.strokeStyle=th.hx?'#8A6A3A':'#5FA956';c.lineWidth=Math.max(3,cs*.16);c.lineCap='round';c.beginPath();
    for(let y=0;y<R;y++)for(let x=0;x<C;x++){const w=W[y*C+x],X=ox+x*cs,Y=oy+y*cs;if(w&1){c.moveTo(X,Y);c.lineTo(X+cs,Y);}if(w&8){c.moveTo(X,Y);c.lineTo(X,Y+cs);}if(x===C-1&&w&2){c.moveTo(X+cs,Y);c.lineTo(X+cs,Y+cs);}if(y===R-1&&w&4){c.moveTo(X,Y+cs);c.lineTo(X+cs,Y+cs);}}c.stroke();
    const ax=ox+(dx+.5)*cs,ay=oy+(dy+.5)*cs;
    if(th.hx){const r=cs*3.2,g=c.createRadialGradient(ax,ay,r*.35,ax,ay,r);g.addColorStop(0,'rgba(8,6,4,0)');g.addColorStop(1,'rgba(8,6,4,.94)');c.fillStyle=g;c.fillRect(0,0,GW,GH);glowC(c,ax,ay-cs*.3,cs*.9,'255,200,120');}
    c.save();c.translate(ax,ay+cs*.42);c.scale(face,1);drawMe(c,0,0,cs/44,av,t,Math.abs(px-dx)+Math.abs(py-dy)>.05);c.restore();
    if(th.hx){timeBar(c,th,left,full);c.fillStyle='#F1D7A2';c.font='900 12px Nunito,sans-serif';c.fillText('LABERINTO '+round,16,27);}
    banner(c,th,ban>1.5&&round>1?'¡Lo encontraste!':'Laberinto '+round,ban);}};
}

function Simon(th,f,av){
  const COL=th.hx?['#C9452E','#C99A3C','#3C8C9E','#4E8C4A']:['#EF6F61','#F2B33D','#4FB5E8','#5FC27E'],FQ=[392,494,587,698];
  let seq=[],step=0,phase='wait',timer=1,lit=-1,litT=0,score=0,lives=2+pazNew(),over=false,tt=0,msg='',flash=0;
  const pads=[0,1,2,3].map(i=>({x:i%2?GW/2+6:20,y:120+(i>1?186:0),w:GW/2-26,h:176}));
  const next=()=>{seq.push(Math.floor(Math.random()*4));step=0;phase='show';timer=.7;msg='Mirá';};
  const light=(i,d)=>{lit=i;litT=d;tone(FQ[i],Math.min(.45,d));};
  next();
  return {get score(){return score},get over(){return over},
   demo(){seq=[1,2];step=0;phase='show';timer=.5;const P=i=>[pads[i].x+pads[i].w/2,pads[i].y+pads[i].h/2];return [['va',190,300,.5],['espera',()=>phase==='input',4],...MN_T(...P(1),.4),...MN_T(...P(2),.5),['espera',.25]];},
   input(k,d){if(over||phase!=='input')return;let i=-1;if(k==='tap'){i=pads.findIndex(p=>d.x>p.x&&d.x<p.x+p.w&&d.y>p.y&&d.y<p.y+p.h);}else i={up:0,right:1,left:2,down:3}[k]??-1;if(i<0)return;
    light(i,.25);if(i===seq[step]){step++;if(step===seq.length){score+=10*seq.length;phase='wait';timer=.9;msg='¡Bien!';burstAt(GW/2,110);}}
    else{lives-=pazHit();flash=.4;tone(140,.4);if(lives<=0){over=true;return;}phase='wait';timer=1.1;msg='Otra vez';step=0;seq.again=true;}},
   update(dt){if(over)return;tt+=dt;flash=Math.max(0,flash-dt);if(litT>0){litT-=dt;if(litT<=0)lit=-1;}
    if(phase==='wait'){timer-=dt;if(timer<=0){if(seq.again){seq.again=false;step=0;phase='show';timer=.4;msg='Mirá';}else next();}}
    else if(phase==='show'){timer-=dt;if(timer<=0){if(step<seq.length){const sp=Math.max(.28,.62-seq.length*.025)/f;light(seq[step],sp*.8);step++;timer=sp;}else{phase='input';step=0;msg='¡Tu turno!';}}}},
   draw(c,t){skyBg(c,th,t);hearts(c,lives,2);c.fillStyle=th.hx?'#F1D7A2':th.night?'#FFFFFF':'#22407F';c.font='900 12px Nunito,sans-serif';c.textAlign='right';c.fillText('SECUENCIA '+seq.length,GW-16,28);
    c.font='900 24px Nunito,sans-serif';c.textAlign='center';c.fillStyle=th.hx?'#FFE3A6':th.night?'#FFFFFF':'#22407F';c.fillText(msg,GW/2,92);c.textAlign='left';
    pads.forEach((p,i)=>{const on=lit===i,cx=p.x+p.w/2,cy=p.y+p.h/2;if(on)glowC(c,cx,cy,p.w*.75,'255,240,190');c.fillStyle=on?shade(COL[i],.35):shade(COL[i],th.hx?-.35:-.05);rr(c,p.x,p.y,p.w,p.h,26);c.fill();
     c.fillStyle=on?'rgba(255,255,255,.95)':'rgba(255,255,255,.35)';c.beginPath();c.arc(cx,cy,40,0,7);c.fill();c.save();c.translate(cx,cy);c.scale(on?1.25:1.05,on?1.25:1.05);DRAW[th.pads[i]](c,0,0,t);c.restore();});
    if(flash>0){c.fillStyle=`rgba(239,111,97,${flash})`;c.fillRect(0,0,GW,GH);}}};
}

function Verso(th,f,av){
  const pool=shuffle(th.verses.slice());let vi=-1,V=null,tiles=[],built=[],score=0,over=false,left=0,full=0,ban=0,tt=0,shake=null,shT=0,ctx=null;
  const split=txt=>{const w=txt.split(' '),n=Math.min(9,w.length),out=[];let k=0;for(let i=0;i<n;i++){const take=Math.round((w.length-k)/(n-i));out.push(w.slice(k,k+take).join(' '));k+=take;}return out;};
  function load(){vi++;V=pool[vi%pool.length];const parts=split(TT(V.text));built=[];tiles=shuffle(parts.map((s,i)=>({s,i,used:false})));layout();const add=(th.hx?18:14+parts.length*2.4)/f;left=vi===0?add:left+add;full=Math.max(full,left);ban=1.3;V.parts=parts;}
  function layout(){if(!ctx)return;ctx.font='800 15px Nunito,sans-serif';const rows=[];let row=[],rw=0;const maxW=GW-32;
    tiles.filter(q=>!q.used).forEach(q=>{q.w=ctx.measureText(q.s).width+26;if(rw+q.w>maxW&&row.length){rows.push([row,rw]);row=[];rw=0;}row.push(q);rw+=q.w+8;});if(row.length)rows.push([row,rw]);
    let y=GH-24-rows.length*50;rows.forEach(([r,w])=>{let x=(GW-(w-8))/2;r.forEach(q=>{q.x=x;q.y=y;x+=q.w+8;});y+=50;});}
  function wrap(c,txt,maxW){const w=TT(txt).split(' '),lines=[];let l='';w.forEach(s=>{const tt=l?l+' '+s:s;if(c.measureText(tt).width>maxW&&l){lines.push(l);l=s;}else l=tt;});if(l)lines.push(l);return lines;}
  load();
  return {get score(){return score},get over(){return over},
   demo(){ban=0;const q=()=>tiles.find(z=>!z.used&&z.s===V.parts[built.length])||tiles[0];return [0,1,2].flatMap(j=>MN_T(()=>q().x+(q().w||60)/2,()=>q().y+22,j?.5:.7)).concat([['espera',.2]]);},
   input(k,d){if(over||k!=='tap'||ban>.8)return;const q=tiles.find(q=>!q.used&&d.x>q.x&&d.x<q.x+q.w&&d.y>q.y&&d.y<q.y+40);if(!q)return;
    const want=V.parts[built.length];if(q.s===want){q.used=true;built.push(q.s);score+=10;tone(520+built.length*40,.12);burstAt(q.x+q.w/2,q.y+20);layout();
      if(built.length===V.parts.length){score+=30;tone(990,.35);ban=2.2;setTimeout(()=>{if(!over)load();},1500);}}
    else{shake=q;shT=.4;left=Math.max(0,left-3);tone(160,.25);}},
   update(dt){if(over)return;tt+=dt;ban=Math.max(0,ban-dt);shT=Math.max(0,shT-dt);if(ban<.8)left-=dt;if(left<=0){left=0;over=true;}},
   draw(c,t){if(!ctx){ctx=c;layout();}skyBg(c,th,t);timeBar(c,th,left,full);c.fillStyle=th.hx?'#F1D7A2':th.night?'#FFFFFF':'#22407F';c.font='900 12px Nunito,sans-serif';c.fillText('VERSÍCULO '+(vi+1),16,27);
    c.fillStyle=th.hx?'rgba(20,16,10,.82)':'rgba(255,255,255,.9)';rr(c,16,52,GW-32,214,20);c.fill();
    c.fillStyle=th.hx?'#E2AC55':'#FF9636';c.font='900 13px Nunito,sans-serif';c.textAlign='center';c.fillText(TT(V.ref).toUpperCase()+' · '+I18N.BV,GW/2,80);
    c.font='700 18px Nunito,sans-serif';const done=built.join(' '),rest=V.parts.slice(built.length).map(s=>s.replace(/[^\s]/g,'_')).join(' ');
    const lines=wrap(c,(done+(done&&rest?' ':'')+rest),GW-64);let y=114;lines.slice(0,6).forEach(l=>{const cut=Math.max(0,Math.min(l.length,done.length-(lines.slice(0,lines.indexOf(l)).join(' ').length+(lines.indexOf(l)?1:0))));
      const a=l.slice(0,cut),b=l.slice(cut),wa=c.measureText(a).width,wb=c.measureText(b).width,x0=GW/2-(wa+wb)/2;c.textAlign='left';c.fillStyle=th.hx?'#FFF1D6':'#22407F';c.fillText(a,x0,y);c.fillStyle=th.hx?'rgba(241,215,162,.35)':'rgba(34,64,127,.28)';c.fillText(b,x0+wa,y);y+=27;});
    c.textAlign='center';c.font='800 15px Nunito,sans-serif';
    tiles.filter(q=>!q.used).forEach(q=>{const sx=q===shake&&shT>0?Math.sin(shT*60)*5:0;c.fillStyle=q===shake&&shT>0?'#FFD9D3':(th.hx?'#2A2418':'#FFFFFF');rr(c,q.x+sx,q.y,q.w,40,14);c.fill();c.strokeStyle=th.hx?'rgba(233,195,122,.5)':'rgba(34,64,127,.18)';c.lineWidth=1.5;c.stroke();c.fillStyle=th.hx?'#F1D7A2':'#22407F';c.fillText(q.s,q.x+sx+q.w/2,q.y+26);});
    c.textAlign='left';banner(c,th,ban>1.5&&vi>0||ban>1.5&&built.length?'¡Completo!':'Versículo '+(vi+1),ban>1.5&&built.length===V.parts.length?1:ban);}};
}
/* ===== 13 juegos más: ninguno se repite en el recorrido ===== */
const INK = th => th.hx ? '#F1D7A2' : th.night ? '#FFFFFF' : '#22407F';
const lab = (c, th, t, x, y, al) => { c.fillStyle = INK(th); c.font = '900 12px Nunito,sans-serif'; c.textAlign = al || 'left'; c.fillText(t, x, y); c.textAlign = 'left'; };
const card = (c, th, x, y, w, h, r) => { c.fillStyle = th.hx ? 'rgba(20,16,10,.82)' : 'rgba(255,255,255,.92)'; rr(c, x, y, w, h, r || 16); c.fill(); };
function wrapT(c, txt, maxW) { const w = TT(txt).split(' '), L = []; let l = ''; w.forEach(s => { const t = l ? l + ' ' + s : s; if (c.measureText(t).width > maxW && l) { L.push(l); l = s; } else l = t; }); if (l) L.push(l); return L; }

// 1. Arrear ovejas al corral: arrastrá cada oveja hasta el corral
function Herd(th, f) {
  let sheep = [], held = null, score = 0, over = false, left = 0, full = 0, round = 0, ban = 0, tt = 0;
  const pen = { x: GW / 2 - 70, y: 420, w: 140, h: 76 };
  const inPen = (x, y) => x > pen.x + 10 && x < pen.x + pen.w - 10 && y > pen.y + 8 && y < pen.y + pen.h;
  function deal() { round++; const n = 3 + round * 2; sheep = []; for (let i = 0; i < n; i++) sheep.push({ x: 40 + Math.random() * (GW - 80), y: 80 + Math.random() * 260, vx: 0, vy: 0, done: false, t: Math.random() * 3 }); const add = (th.hx ? 26 : 14 + n * 3) / f; /* Hero: el mismo tiempo corto en cada ronda, aunque la ronda sea más difícil */ left = round === 1 ? add : left + add; full = Math.max(full, left); ban = 1.3; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; sheep = [[262, 168], [92, 128], [70, 262]].map(([x, y]) => ({ x, y, vx: 0, vy: 0, done: false, t: 99 })); return [['va', 262, 168, .6], ['baja'], ['espera', .25], ['va', pen.x + pen.w / 2, pen.y + pen.h / 2 + 6, 1.15], ['espera', .15], ['sube'], ['espera', .7]]; },
    input(k, d) { if (over || ban > .8) return; if (k === 'down') { held = sheep.filter(s => !s.done).find(s => Math.hypot(s.x - d.x, s.y - d.y) < 34) || null; }
      else if (k === 'move' && held) { held.x = Math.max(16, Math.min(GW - 16, d.x)); held.y = Math.max(60, Math.min(GH - 16, d.y)); }
      else if (k === 'up' && held) { if (inPen(held.x, held.y)) { held.done = true; score += 15; burstAt(held.x, held.y); tone(660 + sheep.filter(s => s.done).length * 40, .15); if (sheep.every(s => s.done)) { score += 10 * round + Math.round(left); setTimeout(() => { if (!over) deal(); }, 700); } } held = null; } },
    update(dt) { if (over) return; tt += dt; ban = Math.max(0, ban - dt); if (ban < .8) left -= dt; if (left <= 0) { left = 0; over = true; }
      for (const s of sheep) { if (s.done || s === held) continue; s.t -= dt; if (s.t <= 0) { s.t = 1 + Math.random() * 2; const a = Math.random() * 6.28, v = (20 + round * 8) * f; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; } s.x = Math.max(20, Math.min(GW - 20, s.x + s.vx * dt)); s.y = Math.max(70, Math.min(360, s.y + s.vy * dt)); } },
    draw(c, t) { skyBg(c, th, t); c.fillStyle = th.hx ? '#2B2418' : th.night ? '#3B4C8E' : '#CFE5B6'; c.fillRect(0, 300, GW, GH - 300); timeBar(c, th, left, full); lab(c, th, 'RONDA ' + round, 16, 27);
      c.strokeStyle = '#8B5B32'; c.lineWidth = 6; c.beginPath(); c.moveTo(pen.x, pen.y); c.lineTo(pen.x, pen.y + pen.h); c.lineTo(pen.x + pen.w, pen.y + pen.h); c.lineTo(pen.x + pen.w, pen.y); c.stroke(); c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(pen.x, pen.y + i * 18); c.lineTo(pen.x + pen.w, pen.y + i * 18); c.globalAlpha = .4; c.stroke(); c.globalAlpha = 1; }
      lab(c, th, 'CORRAL', GW / 2, pen.y - 8, 'center');
      for (const s of sheep) DRAW.sheep(c, s.x, s.y, t); banner(c, th, 'Ronda ' + round, ban); } };
}

// 2. Palomas en el palomar: tocá las palomas, no los halcones
function Pop(th, f) {
  let holes = [], score = 0, lives = 3+pazNew(), over = false, tt = 0, sp = 1, flash = 0;
  for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) holes.push({ x: 70 + q * 110, y: 150 + r * 115, k: null, t: 0 });
  return { get score() { return score }, get over() { return over },
    demo() { sp = 99; [[4, 'dove'], [6, 'dove'], [2, 'thorn']].forEach(([i, k]) => { holes[i].k = k; holes[i].t = 9; }); return [...MN_T(holes[4].x, holes[4].y - 8), ...MN_T(holes[6].x, holes[6].y - 8, .55), ['espera', .2]]; },
    input(k, d) { if (over || k !== 'tap') return; const h = holes.find(h => h.k && Math.hypot(h.x - d.x, h.y - 10 - d.y) < 46); if (!h) return; if (h.k === 'dove') { score += 10; burstAt(h.x, h.y); tone(880, .1); } else { lives-=pazHit(); flash = .4; tone(150, .3); if (lives <= 0) over = true; } h.k = null; },
    update(dt) { if (over) return; tt += dt; flash = Math.max(0, flash - dt); sp -= dt; if (sp <= 0) { sp = Math.max(.32, .9 - tt * .012) / f; const free = holes.filter(h => !h.k); if (free.length) { const h = free[Math.floor(Math.random() * free.length)]; h.k = Math.random() < Math.min(.35, .12 + tt * .005) ? 'thorn' : 'dove'; h.t = Math.max(.6, 1.3 - tt * .01) / f; } }
      for (const h of holes) if (h.k) { h.t -= dt; if (h.t <= 0) { if (h.k === 'dove') { lives-=pazHit(); flash = .3; if (lives <= 0) over = true; } h.k = null; } } },
    draw(c, t) { skyBg(c, th, t); hearts(c, lives, 3); c.fillStyle = th.hx ? '#4A3E2C' : '#E8D3A8'; rr(c, 20, 90, GW - 40, 380, 24); c.fill();
      for (const h of holes) { c.fillStyle = th.hx ? '#1A1610' : '#5A4632'; c.beginPath(); c.ellipse(h.x, h.y + 18, 40, 16, 0, 0, 7); c.fill(); if (h.k) { c.save(); c.translate(h.x, h.y - 6); c.scale(1.3, 1.3); DRAW[h.k](c, 0, 0, t); c.restore(); } }
      if (flash > 0) { c.fillStyle = `rgba(239,111,97,${flash})`; c.fillRect(0, 0, GW, GH); } } };
}

// 3. Miel y abejas: arrastrá al personaje, juntá panales y esquivá abejas
function Swarm(th, f, av) {
  let px = GW / 2, py = 400, tx = px, ty = py, bees = [], combs = [], score = 0, lives = 3+pazNew(), inv = 0, over = false, tt = 0, sp = 0;
  const addBee = () => bees.push({ x: Math.random() * GW, y: 60, vx: (Math.random() - .5) * 160 * f, vy: (60 + Math.random() * 80) * f });
  addBee(); addBee();
  return { get score() { return score }, get over() { return over },
    demo() { sp = 9; bees = [{ x: 310, y: 90, vx: -25, vy: 8 }, { x: 40, y: 470, vx: 20, vy: -6 }]; combs = [[100, 260], [255, 210]].map(([x, y]) => ({ x, y, t: 9 })); return [['va', 185, 425, .5], ['baja'], ['va', 100, 312, .8], ['espera', .15], ['va', 255, 262, .9], ['espera', .3], ['sube'], ['espera', .3]]; },
    input(k, d) { if (over) return; if (k === 'down' || k === 'move') { tx = d.x; ty = d.y - 30; } },
    update(dt) { if (over) return; tt += dt; inv = Math.max(0, inv - dt); px += (tx - px) * Math.min(1, dt * 10); py += (ty - py) * Math.min(1, dt * 10); px = Math.max(16, Math.min(GW - 16, px)); py = Math.max(80, Math.min(GH - 20, py));
      sp -= dt; if (sp <= 0) { sp = 1.4; combs.push({ x: 30 + Math.random() * (GW - 60), y: 100 + Math.random() * (GH - 160), t: 6 }); } if (bees.length < 2 + Math.floor(tt / 9)) addBee();
      for (const b of bees) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < 10 || b.x > GW - 10) b.vx *= -1; if (b.y < 60 || b.y > GH - 10) b.vy *= -1; if (!inv && Math.hypot(b.x - px, b.y - (py - 20)) < 24) { lives-=pazHit(); inv = 1.4; tone(150, .3); if (lives <= 0) over = true; } }
      combs = combs.filter(m => { m.t -= dt; if (Math.hypot(m.x - px, m.y - (py - 20)) < 30) { score += 10; burstAt(m.x, m.y); tone(760, .12); return false; } return m.t > 0; }); },
    draw(c, t) { skyBg(c, th, t); c.fillStyle = th.hx ? '#3A2E1C' : '#F2DCA0'; c.fillRect(0, GH - 60, GW, 60); hearts(c, lives, 3);
      for (const m of combs) DRAW.honey(c, m.x, m.y, t); if (!(inv > 0 && Math.floor(t * 12) % 2)) drawMe(c, px, py, .9, av, t, true);
      for (const b of bees) DRAW.bee(c, b.x, b.y, t); } };
}

// 4. Rompecabezas deslizante del templo
function Slide(th, f) {
  let n = 3, tiles = [], empty = 0, score = 0, over = false, left = 0, full = 0, round = 0, ban = 0, moves = 0; const S0 = 300, ox = 30, oy = 120;
  const pic = document.createElement('canvas'); pic.width = pic.height = 300;
  function paint() { const c = pic.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, th.hx ? '#2A2015' : '#FFD9B8'); g.addColorStop(1, th.hx ? '#6A4A2A' : '#FFF3DD'); c.fillStyle = g; c.fillRect(0, 0, 300, 300);
    c.fillStyle = th.hx ? '#E9A55A' : '#FFB347'; c.beginPath(); c.arc(230, 70, 34, 0, 7); c.fill(); c.fillStyle = th.hx ? '#C9B892' : '#F4E8CC'; c.fillRect(40, 140, 220, 120); c.fillStyle = th.hx ? '#A8987A' : '#E0D0AE'; c.beginPath(); c.moveTo(30, 140); c.lineTo(150, 90); c.lineTo(270, 140); c.fill(); c.fillRect(30, 255, 240, 18);
    for (let i = 0; i < 6; i++) { c.fillStyle = th.hx ? '#DCCDA6' : '#FFFFFF'; c.fillRect(52 + i * 36, 150, 14, 105); } c.fillStyle = '#6B4A2C'; c.fillRect(132, 200, 36, 55); c.fillStyle = th.hx ? '#3E4A2A' : '#7CB35E'; c.fillRect(0, 273, 300, 27); }
  function deal() { round++; n = round === 1 ? 3 : 4; paint(); tiles = [...Array(n * n).keys()]; empty = n * n - 1; let e = empty; for (let i = 0; i < 120 * n; i++) { const r = Math.floor(e / n), q = e % n, nb = []; if (r) nb.push(e - n); if (r < n - 1) nb.push(e + n); if (q) nb.push(e - 1); if (q < n - 1) nb.push(e + 1); const o = nb[Math.floor(Math.random() * nb.length)]; [tiles[e], tiles[o]] = [tiles[o], tiles[e]]; e = o; } empty = e; const add = (th.hx ? 80 : n === 3 ? 70 : 140) / f; /* Hero: el mismo tiempo corto en cada ronda, aunque la ronda sea más difícil */ left = round === 1 ? add : left + add; full = Math.max(full, left); ban = 1.3; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; tiles = [0, 1, 2, 3, 8, 4, 6, 7, 5]; empty = 4; return [...MN_T(ox + 250, oy + 150, .6), ...MN_T(ox + 250, oy + 250, .45), ['espera', .5]]; },
    input(k, d) { if (over || k !== 'tap' || ban > .8) return; const sz = S0 / n, q = Math.floor((d.x - ox) / sz), r = Math.floor((d.y - oy) / sz); if (q < 0 || r < 0 || q >= n || r >= n) return; const i = r * n + q, er = Math.floor(empty / n), eq = empty % n; if (Math.abs(er - r) + Math.abs(eq - q) !== 1) return;
      [tiles[i], tiles[empty]] = [tiles[empty], tiles[i]]; empty = i; moves++; tone(500 + (moves % 5) * 40, .05); if (tiles.every((v, j) => v === j)) { score += 100 * round + Math.round(left) * 2; burstAt(GW / 2, oy + 150); tone(990, .4); setTimeout(() => { if (!over) deal(); }, 900); } },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); if (ban < .8) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'TEMPLO ' + round, 16, 27); lab(c, th, 'Tocá una pieza junto al hueco para moverla', GW / 2, 96, 'center');
      const sz = S0 / n; c.drawImage(pic, GW - 76, 40, 60, 60); for (let i = 0; i < n * n; i++) { const v = tiles[i]; if (v === n * n - 1 && i === empty) continue; const r = Math.floor(i / n), q = i % n, sr = Math.floor(v / n), sq = v % n; c.drawImage(pic, sq * sz, sr * sz, sz, sz, ox + q * sz + 1, oy + r * sz + 1, sz - 2, sz - 2); }
      banner(c, th, 'Templo ' + round, ban); } };
}

// 5. Equilibrio sobre el tronco: mantené el cántaro derecho
function Balance(th, f, av) {
  let a = 0, va = 0, push = 0, dist = 0, score = 0, lives = 3+pazNew(), over = false, tt = 0, wind = 0, fall = 0, guia = null; /* guia: solo en la muestra, hacia dónde se inclina */
  return { get score() { return Math.floor(score) }, get over() { return over },
    demo() { guia = -.36; a = -.2; return [['va', 285, 420, .7], ['espera', .15], ['baja'], ['espera', .12], ['sube'], ['va', 80, 420, .6], ['espera', .2], ['baja'], ['espera', .12], ['sube'], ['espera', .6]]; },
    input(k, d) { if (over) return; if (guia !== null) { guia = d.x > GW / 2 ? .3 : -.02; return; } if (k === 'lean') push = d.d; else if (k === 'left') va -= .5; else if (k === 'right') va += .5; else if (k === 'tap' || k === 'down') va += d.x < GW / 2 ? -.5 : .5; },
    update(dt) { if (over) return; tt += dt; if (guia !== null) { a += (guia - a) * Math.min(1, dt * 3.2); dist += 50 * dt; return; } if (fall > 0) { fall -= dt; if (fall <= 0) { a = 0; va = 0; } return; } wind += (Math.random() - .5) * dt * 3; wind *= .98;
      va += (Math.sin(a) * 2.2 + wind * (1 + tt * .03) + push * 4) * dt * f; push = 0; a += va * dt; va *= .985; dist += (50 + tt) * dt; score += dt * 10;
      if (Math.abs(a) > 1) { lives-=pazHit(); fall = 1; tone(150, .3); splash(GW / 2, 360); if (lives <= 0) over = true; } },
    draw(c, t) { const g = c.createLinearGradient(0, 0, 0, GH); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]); c.fillStyle = g; c.fillRect(0, 0, GW, GH); c.fillStyle = th.hx ? '#2E5A5A' : '#7FC4F0'; c.fillRect(0, 330, GW, GH - 330);
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { const x = ((i * 70 - dist * 2) % (GW + 80) + GW + 80) % (GW + 80) - 40; c.beginPath(); c.moveTo(x, 360 + (i % 3) * 40); c.lineTo(x + 30, 360 + (i % 3) * 40); c.stroke(); }
      c.fillStyle = '#8B5B32'; rr(c, -20, 330, GW + 40, 26, 13); c.fill(); for (let i = 0; i < 6; i++) { const x = ((i * 90 - dist * 3) % (GW + 90) + GW + 90) % (GW + 90) - 45; c.fillStyle = '#6E4626'; c.beginPath(); c.arc(x, 343, 5, 0, 7); c.fill(); }
      hearts(c, lives, 3); lab(c, th, Math.floor(dist / 10) + ' m', GW - 16, 28, 'right');
      c.save(); c.translate(GW / 2, 332); c.rotate(fall > 0 ? Math.sign(a) * 1.4 : a); drawMe(c, 0, 0, 1.3, av, t, true); c.fillStyle = '#C98C5A'; c.beginPath(); c.ellipse(0, -112, 14, 18, 0, 0, 7); c.fill(); c.restore();
      c.fillStyle = INK(th); c.globalAlpha = .7; c.font = '800 12px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText('Inclinate hacia el otro lado para no caerte', GW / 2, 480); c.textAlign = 'left'; c.globalAlpha = 1; } };
}

// 6. Ordená la historia
const ORDER_SETS = [['El ángel visita a María', 'Viaje a Belén', 'Nace Jesús', 'Los pastores lo visitan', 'Los magos lo adoran'],
  ['Presentación en el templo', 'Huida a Egipto', 'Regreso a Nazaret', 'Viaje a Jerusalén a los doce años', 'Jesús con los maestros en el templo'],
  ['Juan predica en el desierto', 'Jesús llega al Jordán', 'Juan lo bautiza', 'El Espíritu baja como paloma', 'Una voz habla desde el cielo']];
function Order(th, f) {
  let set = [], cards = [], got = 0, score = 0, over = false, left = 0, full = 0, round = 0, ban = 0, shake = null, shT = 0; const order = shuffle([0, 1, 2]);
  function deal() { set = ORDER_SETS[order[round % 3]]; round++; got = 0; cards = shuffle(set.map((s, i) => ({ s, i, used: false }))); cards.forEach((q, j) => { q.x = 20; q.y = 220 + j * 56; q.w = GW - 40; q.h = 46; }); const add = 26 / f; left = round === 1 ? add : left + add; full = Math.max(full, left); ban = 1.3; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; const q = cards.find(z => z.i === 0); return [['va', 200, 480, .5], ['va', 200, 250, .8], ...MN_T(200, q.y + 24, .5), ['espera', .6]]; },
    input(k, d) { if (over || k !== 'tap' || ban > .8) return; const q = cards.find(q => !q.used && d.x > q.x && d.x < q.x + q.w && d.y > q.y && d.y < q.y + q.h); if (!q) return;
      if (q.i === got) { q.used = true; got++; score += 20; tone(520 + got * 60, .12); burstAt(q.x + q.w / 2, q.y + 20); if (got === set.length) { score += 30 + Math.round(left); setTimeout(() => { if (!over) deal(); }, 900); } } else { shake = q; shT = .4; left = Math.max(0, left - 3); tone(160, .25); } },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); shT = Math.max(0, shT - dt); if (ban < .8) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'HISTORIA ' + round, 16, 27); card(c, th, 16, 50, GW - 32, 150); lab(c, th, '¿Qué pasó primero? Tocá en orden', GW / 2, 72, 'center');
      c.font = '700 13px Nunito,sans-serif'; set.slice(0, got).forEach((s, i) => { c.fillStyle = th.hx ? '#FFF1D6' : '#22407F'; c.fillText((i + 1) + '. ' + s, 30, 98 + i * 20); });
      c.font = '800 14px Nunito,sans-serif'; for (const q of cards) { if (q.used) continue; const sx = q === shake && shT > 0 ? Math.sin(shT * 60) * 5 : 0; c.fillStyle = q === shake && shT > 0 ? '#FFD9D3' : (th.hx ? '#2A2418' : '#FFFFFF'); rr(c, q.x + sx, q.y, q.w, q.h, 14); c.fill(); c.fillStyle = th.hx ? '#F1D7A2' : '#22407F'; c.textAlign = 'center'; c.fillText(q.s, q.x + sx + q.w / 2, q.y + 28); c.textAlign = 'left'; }
      banner(c, th, 'Historia ' + round, ban); } };
}

// 7. Sopa de letras
const WORD_SETS = [['JUAN', 'JORDAN', 'AGUA', 'PALOMA', 'CIELO', 'HIJO'], ['MIEL', 'DESIERTO', 'CORDERO', 'VOZ', 'AMADO', 'RIO']].map(a => a.map(I18N.word));
function Words(th, f) {
  const N = 8, cs = 38, ox = (GW - N * cs) / 2, oy = 150; let grid, words, found, sel = null, cur = null, score = 0, over = false, left = 0, full = 0, round = 0, ban = 0;
  function deal() { words = WORD_SETS[round % 2]; round++; found = []; grid = Array.from({ length: N * N }, () => ''); const dirs = [[1, 0], [0, 1], [1, 1]];
    for (const w of words) { for (let tr = 0; tr < 200; tr++) { const [dx, dy] = dirs[Math.floor(Math.random() * 3)], x = Math.floor(Math.random() * (N - dx * (w.length - 1))), y = Math.floor(Math.random() * (N - dy * (w.length - 1))); let ok = true; for (let i = 0; i < w.length; i++) { const g = grid[(y + dy * i) * N + x + dx * i]; if (g && g !== w[i]) { ok = false; break; } } if (ok) { for (let i = 0; i < w.length; i++) grid[(y + dy * i) * N + x + dx * i] = w[i]; break; } } }
    const AB = 'ABCDEFGHIJLMNOPRSTUV'; grid = grid.map(g => g || AB[Math.floor(Math.random() * AB.length)]); const add = 80 / f; left = round === 1 ? add : left + add; full = Math.max(full, left); ban = 1.3; }
  const cell = d => { const q = Math.floor((d.x - ox) / cs), r = Math.floor((d.y - oy) / cs); return q >= 0 && r >= 0 && q < N && r < N ? [q, r] : null; };
  const line = (a, b) => { const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]), n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); if (!(a[0] === b[0] || a[1] === b[1] || Math.abs(b[0] - a[0]) === Math.abs(b[1] - a[1]))) return null; const L = []; for (let i = 0; i <= n; i++) L.push([a[0] + dx * i, a[1] + dy * i]); return L; };
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; const w = words[0].slice(0, N); [...w].forEach((ch, i) => { grid[2 * N + i] = ch; }); const Y = oy + 2.5 * cs; return [['va', ox + .5 * cs, Y, .6], ['baja'], ['espera', .15], ['va', ox + (w.length - .5) * cs, Y, 1.2], ['espera', .15], ['sube'], ['espera', .6]]; },
    input(k, d) { if (over || ban > .8) return; const p = cell(d); if (k === 'down') { sel = p; cur = p; } else if (k === 'move' && sel && p) cur = p; else if (k === 'up' && sel) { const L = cur && line(sel, cur); if (L) { const w = L.map(([q, r]) => grid[r * N + q]).join(''), rw = w.split('').reverse().join(''); const hit = words.find(x => !found.some(f => f.w === x) && (x === w || x === rw)); if (hit) { found.push({ w: hit, L }); score += 20; tone(700 + found.length * 50, .15); burstAt(ox + (L[0][0] + .5) * cs, oy + (L[0][1] + .5) * cs); if (found.length === words.length) { score += 40 + Math.round(left); setTimeout(() => { if (!over) deal(); }, 900); } } } sel = cur = null; } },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); if (ban < .8) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'SOPA ' + round, 16, 27); card(c, th, ox - 8, oy - 8, N * cs + 16, N * cs + 16);
      const mark = (L, col) => { c.strokeStyle = col; c.lineWidth = 26; c.lineCap = 'round'; c.beginPath(); c.moveTo(ox + (L[0][0] + .5) * cs, oy + (L[0][1] + .5) * cs); c.lineTo(ox + (L[L.length - 1][0] + .5) * cs, oy + (L[L.length - 1][1] + .5) * cs); c.stroke(); };
      found.forEach(fw => mark(fw.L, th.hx ? 'rgba(233,195,122,.4)' : 'rgba(255,150,54,.35)')); if (sel && cur) { const L = line(sel, cur); if (L) mark(L, 'rgba(95,211,154,.45)'); }
      c.font = '800 18px Nunito,sans-serif'; c.textAlign = 'center'; c.fillStyle = th.hx ? '#F1D7A2' : '#22407F'; for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) c.fillText(grid[r * N + q], ox + (q + .5) * cs, oy + (r + .5) * cs + 6);
      c.font = '800 13px Nunito,sans-serif'; words.forEach((w, i) => { const x = 60 + (i % 3) * 120, y = 70 + Math.floor(i / 3) * 24; const ok = found.some(f => f.w === w); c.fillStyle = ok ? (th.hx ? '#5FD39A' : '#24B37E') : INK(th); c.fillText((ok ? '✓ ' : '') + w, x, y); }); c.textAlign = 'left';
      lab(c, th, 'Deslizá el dedo de la primera a la última letra', GW / 2, oy + N * cs + 34, 'center'); banner(c, th, 'Sopa ' + round, ban); } };
}

// 8. Construí la casa: apilá las tablas
function Stack(th, f) {
  let blocks = [{ x: GW / 2 - 70, w: 140 }], cur = null, dir = 1, score = 0, over = false, cam = 0, tt = 0, falling = [];
  const H = 26, base = 470; const spawn = () => { const w = blocks[blocks.length - 1].w; cur = { x: dir > 0 ? -w : GW, w, sp: (120 + blocks.length * 9) * f }; };
  spawn();
  return { get score() { return score }, get over() { return over },
    demo() { blocks = [0, 1, 2].map(() => ({ x: GW / 2 - 70, w: 140 })); dir = 1; spawn(); cur.x = -30; return [['va', 270, 300, .6], ['espera', () => cur.x >= GW / 2 - 73, 3], ['baja'], ['espera', .14], ['sube'], ['espera', .8]]; },
    input(k) { if (over || (k !== 'tap' && k !== 'up' && k !== 'down')) return; const top = blocks[blocks.length - 1], l = Math.max(cur.x, top.x), r = Math.min(cur.x + cur.w, top.x + top.w);
      if (r - l <= 4) { falling.push({ ...cur, y: base - blocks.length * H, vy: 0 }); over = true; tone(140, .4); return; }
      if (cur.x < l) falling.push({ x: cur.x, w: l - cur.x, y: base - blocks.length * H, vy: 0 }); if (cur.x + cur.w > r) falling.push({ x: r, w: cur.x + cur.w - r, y: base - blocks.length * H, vy: 0 });
      const perfect = Math.abs(cur.x - top.x) < 4; blocks.push({ x: perfect ? top.x : l, w: perfect ? top.w : r - l }); score += perfect ? 20 : 10; tone(perfect ? 990 : 600 + blocks.length * 15, .12); if (perfect) burstAt(top.x + top.w / 2, base - blocks.length * H - cam); dir *= -1; spawn(); },
    update(dt) { tt += dt; cam += (Math.max(0, blocks.length * H - 260) - cam) * Math.min(1, dt * 4); falling.forEach(b => { b.vy += 900 * dt; b.y += b.vy * dt; }); if (over || !cur) return; cur.x += cur.sp * dir * dt; if (cur.x > GW) dir = -1; if (cur.x + cur.w < 0) dir = 1; },
    draw(c, t) { skyBg(c, th, t); lab(c, th, 'ALTURA ' + (blocks.length - 1), GW - 16, 28, 'right'); c.fillStyle = th.hx ? '#3E3222' : '#C9A877'; c.fillRect(0, base + H - (-cam) * 0 + cam, GW, 200);
      const draw = (b, y, col) => { c.fillStyle = col; rr(c, b.x, y + cam, b.w, H - 2, 4); c.fill(); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(b.x + 3, y + cam + H - 8, b.w - 6, 3); };
      blocks.forEach((b, i) => draw(b, base - i * H, i % 2 ? '#B88A55' : '#A8784A')); if (cur && !over) draw(cur, base - blocks.length * H, '#D2A06A'); falling.forEach(b => draw(b, b.y, '#9A6A3E'));
      if (blocks.length < 3) { c.fillStyle = INK(th); c.globalAlpha = .75; c.font = '800 13px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText('Tocá para soltar la tabla justo encima', GW / 2, 120); c.textAlign = 'left'; c.globalAlpha = 1; } } };
}

// 9. Encontrá las diferencias
function Diff(th, f) {
  const icons = ['plank', 'nail', 'scroll', 'lantern', 'gift', 'honey', 'star', 'dove', 'lamb', 'orb'];
  let A, B, diffs, found, score = 0, over = false, left = 0, full = 0, round = 0, ban = 0, miss = null, mT = 0; const W = 300, Hh = 190, ox = 30, oyA = 60, oyB = 280;
  function deal() { round++; A = []; for (let i = 0; i < 12; i++) A.push({ k: icons[Math.floor(Math.random() * icons.length)], x: 30 + Math.random() * (W - 60), y: 30 + Math.random() * (Hh - 60), s: .8 + Math.random() * .5 });
    B = A.map(o => ({ ...o })); const idx = shuffle([...A.keys()]).slice(0, 5); diffs = idx.map((i, j) => { const o = B[i]; if (j % 3 === 0) o.hide = true; else if (j % 3 === 1) o.k = icons[(icons.indexOf(o.k) + 3) % icons.length]; else o.s *= 1.6; return { x: o.x, y: o.y }; }); found = [];
    const add = 50 / f; left = round === 1 ? add : left + add; full = Math.max(full, left); ban = 1.3; }
  deal();
  const scene = (c, L, oy, t) => { c.save(); c.beginPath(); rr(c, ox, oy, W, Hh, 14); c.clip(); c.fillStyle = th.hx ? '#3A2E20' : '#F1E2C2'; c.fillRect(ox, oy, W, Hh); c.fillStyle = th.hx ? '#4A3A28' : '#D9C29A'; c.fillRect(ox, oy + Hh - 40, W, 40); for (const o of L) { if (o.hide) continue; c.save(); c.translate(ox + o.x, oy + o.y); c.scale(o.s, o.s); DRAW[o.k](c, 0, 0, 0); c.restore(); } c.restore(); };
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; return [0, 1].flatMap(i => MN_T(ox + diffs[i].x, oyB + diffs[i].y, .7)).concat([['espera', .3]]); },
    input(k, d) { if (over || k !== 'tap' || ban > .8) return; const oy = d.y > oyB ? oyB : oyA, lx = d.x - ox, ly = d.y - oy; const hit = diffs.find((q, i) => !found.includes(i) && Math.hypot(q.x - lx, q.y - ly) < 28);
      if (hit) { found.push(diffs.indexOf(hit)); score += 20; tone(820, .12); burstAt(d.x, d.y); if (found.length === diffs.length) { score += 30 + Math.round(left); setTimeout(() => { if (!over) deal(); }, 900); } } else { miss = d; mT = .5; left = Math.max(0, left - 2); tone(160, .2); } },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); mT = Math.max(0, mT - dt); if (ban < .8) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, found.length + ' DE 5', 16, 27); scene(c, A, oyA, t); scene(c, B, oyB, t);
      c.strokeStyle = '#5FD39A'; c.lineWidth = 3; found.forEach(i => { [oyA, oyB].forEach(oy => { c.beginPath(); c.arc(ox + diffs[i].x, oy + diffs[i].y, 24, 0, 7); c.stroke(); }); });
      if (mT > 0 && miss) { c.strokeStyle = `rgba(239,111,97,${mT * 2})`; c.beginPath(); c.arc(miss.x, miss.y, 18, 0, 7); c.stroke(); }
      lab(c, th, 'Tocá lo que cambió en el dibujo de abajo', GW / 2, oyB - 12, 'center'); banner(c, th, 'Taller ' + round, ban); } };
}

// 10. Verdadero o falso rápido
const TF = [['Juan bautizaba en el río Jordán.', 1], ['Juan comía langostas y miel silvestre.', 1], ['Juan se vestía con ropa de seda.', 0], ['El Espíritu bajó sobre Jesús como una paloma.', 1], ['Jesús nació en Nazaret.', 0], ['Los magos siguieron una estrella.', 1], ['Los pastores trajeron oro, incienso y mirra.', 0], ['Jesús tenía doce años cuando se quedó en el templo.', 1], ['María y José encontraron a Jesús en el mercado.', 0], ['José era carpintero.', 1], ['Juan dijo que él era el Mesías.', 0], ['Juan llamó a Jesús «el Cordero de Dios».', 1], ['La familia huyó a Babilonia.', 0], ['Simeón tomó al niño en sus brazos en el templo.', 1], ['Jesús fue bautizado en el mar de Galilea.', 0], ['Una voz del cielo dijo: «Este es mi Hijo amado».', 1]];
function TrueFalse(th, f) {
  let deck = shuffle(TF.slice()), i = 0, q = deck[0], qt = 0, score = 0, lives = 3+pazNew(), streak = 0, over = false, fb = 0, fbOk = 0;
  const lim = () => Math.max(3.2, 7 - i * .15) / f, bt = [{ v: 1, x: 24, y: 400, w: 150, h: 70, s: 'Verdadero' }, { v: 0, x: GW - 174, y: 400, w: 150, h: 70, s: 'Falso' }];
  const answer = v => { if (over || fb > 0) return; const ok = v === q[1]; if (ok) { streak++; score += 10 + Math.min(30, streak * 3); tone(700 + streak * 30, .12); } else { streak = 0; lives-=pazHit(); tone(150, .3); if (lives <= 0) over = true; } fb = .7; fbOk = ok; };
  return { get score() { return score }, get over() { return over },
    demo() { return [...MN_P(99, 438), ...MN_P(261, 438), ...MN_P(99, 438), ...MN_P(261, 438)]; },
    input(k, d) { if (k === 'left') answer(1); else if (k === 'right') answer(0); else if (k === 'tap') { const b = bt.find(b => d.x > b.x && d.x < b.x + b.w && d.y > b.y && d.y < b.y + b.h); if (b) answer(b.v); } },
    update(dt) { if (over) return; if (fb > 0) { fb -= dt; if (fb <= 0) { i++; if (i >= deck.length) { deck = shuffle(TF.slice()); i = 0; } q = deck[i]; qt = 0; } return; } qt += dt; if (qt > lim()) { answer(q[1] ? 0 : 1); } },
    draw(c, t) { skyBg(c, th, t); hearts(c, lives, 3); lab(c, th, 'RACHA ' + streak, GW - 16, 28, 'right'); card(c, th, 20, 90, GW - 40, 230, 22);
      const k = fb > 0 ? 0 : 1 - qt / lim(); c.fillStyle = th.hx ? '#E2AC55' : '#FF9636'; rr(c, 40, 296, (GW - 80) * Math.max(0, k), 8, 4); c.fill();
      c.font = '800 21px Nunito,sans-serif'; c.fillStyle = th.hx ? '#FFF1D6' : '#22407F'; c.textAlign = 'center'; wrapT(c, q[0], GW - 90).forEach((l, j, L) => c.fillText(l, GW / 2, 205 - (L.length - 1) * 14 + j * 28));
      if (fb > 0) { c.font = '900 18px Nunito,sans-serif'; c.fillStyle = fbOk ? '#24B37E' : '#EF6F61'; c.fillText(fbOk ? '¡Bien!' : (q[1] ? 'Era verdadero' : 'Era falso'), GW / 2, 130); }
      bt.forEach(b => { c.fillStyle = b.v ? '#5FC27E' : '#EF6F61'; rr(c, b.x, b.y, b.w, b.h, 18); c.fill(); c.fillStyle = '#FFFFFF'; c.font = '900 18px Nunito,sans-serif'; c.fillText(b.s, b.x + b.w / 2, b.y + 42); }); c.textAlign = 'left'; } };
}

// 11. Linterna en el desierto: encontrá lo escondido en la oscuridad
function Lantern(th, f) {
  let lx = GW / 2, ly = 300, items = [], score = 0, over = false, left = 0, full = 0, round = 0, ban = 0, tt = 0; const pool = ['star', 'scroll', 'lamb', 'dove', 'honey', 'gift', 'lantern', 'orb'];
  function deal() { round++; items = []; for (let i = 0; i < 4 + round; i++) items.push({ k: pool[Math.floor(Math.random() * pool.length)], x: 30 + Math.random() * (GW - 60), y: 80 + Math.random() * (GH - 120), got: false }); const add = (th.hx ? 24 : 20 + round * 6) / f; /* Hero: el mismo tiempo corto en cada ronda, aunque la ronda sea más difícil */ left = round === 1 ? add : left + add; full = Math.max(full, left); ban = 1.3; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; items = [['star', 110, 210], ['dove', 262, 330], ['honey', 290, 130], ['scroll', 70, 420]].map(([k, x, y]) => ({ k, x, y, got: false })); return [['va', 200, 440, .5], ['baja'], ['va', 110, 216, 1], ['espera', .15], ['sube'], ['espera', .2], ['baja'], ['va', 262, 336, .9], ['espera', .1], ['sube'], ['espera', .5]]; },
    input(k, d) { if (over || ban > .8) return; if (k === 'down' || k === 'move') { lx = d.x; ly = d.y - 40; } if (k === 'down' || k === 'up') { const it = items.find(o => !o.got && Math.hypot(o.x - lx, o.y - ly) < 70 && Math.hypot(o.x - d.x, o.y - d.y) < 36); if (it) { it.got = true; score += 15; tone(820, .12); burstAt(it.x, it.y); if (items.every(o => o.got)) { score += 20 + Math.round(left); setTimeout(() => { if (!over) deal(); }, 800); } } } },
    update(dt) { if (over) return; tt += dt; ban = Math.max(0, ban - dt); if (ban < .8) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { c.fillStyle = '#C9A86E'; c.fillRect(0, 0, GW, GH); for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(140,110,70,.35)'; c.beginPath(); c.ellipse((i * 97) % GW, 60 + (i * 53) % (GH - 60), 40, 12, 0, 0, 7); c.fill(); }
      for (const o of items) if (!o.got) DRAW[o.k](c, o.x, o.y, t);
      const g = c.createRadialGradient(lx, ly, 30, lx, ly, 95); g.addColorStop(0, 'rgba(6,5,12,0)'); g.addColorStop(1, 'rgba(6,5,12,.97)'); c.fillStyle = g; c.fillRect(0, 0, GW, GH); glowC(c, lx, ly, 40, '255,210,140');
      c.fillStyle = '#FFFFFF'; c.font = '900 12px Nunito,sans-serif'; c.fillText('ENCONTRADOS ' + items.filter(o => o.got).length + '/' + items.length, 16, 27); timeBar(c, { ...th, night: true }, left, full);
      if (round === 1 && tt < 4) { c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '800 13px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText('Arrastrá la luz y tocá lo que encuentres', GW / 2, GH - 30); c.textAlign = 'left'; } banner(c, { ...th, hx: true }, 'Noche ' + round, ban); } };
}

// 12. Ritmo: tocá cuando las notas llegan a la línea
function Rhythm(th, f) {
  const lanes = [70, 180, 290], hitY = 440; let notes = [], sp = 0, score = 0, combo = 0, miss = 0, over = false, tt = 0, flash = [0, 0, 0], beat = 0;
  const hit = l => { flash[l] = .2; const n = notes.find(n => !n.done && n.l === l && Math.abs(n.y - hitY) < 38); if (n) { n.done = true; combo++; score += 10 + Math.min(20, combo); tone([523, 659, 784][l] * (combo % 8 === 0 ? 2 : 1), .18); burstAt(lanes[l], hitY); } else { combo = 0; } };
  return { get score() { return score }, get over() { return over },
    demo() { sp = 99; notes = [1.15, 1.95, 2.75].map((w, l) => ({ l, y: hitY - w * 262 * f })); return notes.slice().flatMap((q, i) => [['va', lanes[q.l], hitY, i ? .3 : .55], ['espera', () => q.y > hitY - 10, 3], ['baja'], ['espera', .1], ['sube']]).concat([['espera', .4]]); },
    input(k, d) { if (over) return; if (k === 'left') hit(0); else if (k === 'up' || k === 'down') hit(1); else if (k === 'right') hit(2); else if (k === 'tap') hit(d.x < GW / 3 ? 0 : d.x < GW * 2 / 3 ? 1 : 2); },
    update(dt) { if (over) return; tt += dt; const bpm = (84 + tt * 1.2) * f, iv = 60 / bpm, v = 260 * f + tt * 3; sp -= dt; if (sp <= 0) { sp = iv * (Math.random() < .25 ? .5 : 1); notes.push({ l: Math.floor(Math.random() * 3), y: -20 }); }
      for (const n of notes) { n.y += v * dt; if (!n.done && n.y > hitY + 40) { n.done = true; n.missed = true; combo = 0; miss++; if (miss >= 6) over = true; } } notes = notes.filter(n => n.y < GH + 30 && !(n.done && !n.missed)); flash = flash.map(x => Math.max(0, x - dt)); },
    draw(c, t) { skyBg(c, th, t); lab(c, th, 'COMBO ' + combo, 16, 27); lab(c, th, 'FALLAS ' + miss + '/6', GW - 16, 27, 'right');
      lanes.forEach((x, l) => { c.fillStyle = th.hx ? 'rgba(233,195,122,.08)' : 'rgba(255,255,255,.35)'; rr(c, x - 46, 50, 92, GH - 70, 20); c.fill(); c.fillStyle = flash[l] ? '#FFE79A' : (th.hx ? 'rgba(233,195,122,.35)' : 'rgba(34,64,127,.18)'); c.beginPath(); c.arc(x, hitY, 32, 0, 7); c.fill(); });
      for (const n of notes) if (!n.done) { c.save(); c.translate(lanes[n.l], n.y); c.scale(1.1, 1.1); DRAW[['star', 'dove', 'orb'][n.l]](c, 0, 0, t); c.restore(); } } };
}

// 13. Uní los puntos en orden
const SHAPES = [{ n: 'La paloma', p: [[180, 120], [215, 140], [235, 175], [290, 160], [330, 190], [270, 225], [230, 260], [180, 290], [140, 250], [80, 270], [60, 230], [110, 200], [140, 170], [150, 135]] },
  { n: 'La estrella', p: [[180, 90], [205, 165], [285, 165], [220, 210], [245, 290], [180, 240], [115, 290], [140, 210], [75, 165], [155, 165]] },
  { n: 'La lámpara', p: [[110, 230], [150, 200], [215, 200], [245, 175], [275, 170], [265, 195], [250, 230], [215, 262], [150, 262], [115, 250]] }];
function Connect(th, f) {
  let sh, k = 0, score = 0, over = false, left = 0, full = 0, round = 0, ban = 0, done = 0, miss = null, mT = 0; const order = shuffle([0, 1, 2]);
  function deal() { sh = SHAPES[order[round % 3]]; round++; k = 0; done = 0; const add = (12 + sh.p.length * 1.2) / f; left = round === 1 ? add : left + add; full = Math.max(full, left); ban = 1.3; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; return [0, 1, 2, 3].flatMap(j => MN_T(sh.p[j][0], sh.p[j][1] + 60, j ? .38 : .6, .14)).concat([['espera', .3]]); },
    input(kk, d) { if (over || kk !== 'tap' || ban > .8 || done) return; const p = sh.p[k]; if (Math.hypot(p[0] - d.x, p[1] + 60 - d.y) < 26) { k++; score += 5; tone(500 + k * 30, .08); if (k === sh.p.length) { done = 1.2; score += 40 + Math.round(left); burstAt(GW / 2, 260); tone(990, .4); setTimeout(() => { if (!over) deal(); }, 1300); } } else { miss = d; mT = .4; left = Math.max(0, left - 1.5); } },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); mT = Math.max(0, mT - dt); done = Math.max(0, done - dt); if (ban < .8 && !done) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, sh.n.toUpperCase(), 16, 27); const P = sh.p.map(([x, y]) => [x, y + 60]);
      if (k === P.length) { c.fillStyle = th.hx ? 'rgba(233,195,122,.35)' : 'rgba(255,200,80,.45)'; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fill(); }
      c.strokeStyle = th.hx ? '#E9C37A' : '#FF9636'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); P.slice(0, k).forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); if (k === P.length) c.closePath(); c.stroke();
      P.forEach((p, i) => { c.fillStyle = i < k ? (th.hx ? '#E9C37A' : '#FF9636') : (th.hx ? '#2A2418' : '#FFFFFF'); c.strokeStyle = INK(th); c.lineWidth = 2; c.beginPath(); c.arc(p[0], p[1], 13, 0, 7); c.fill(); c.stroke(); c.fillStyle = i < k ? '#1B1206' : INK(th); c.font = '900 12px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(i + 1, p[0], p[1] + 4); c.textAlign = 'left'; });
      if (mT > 0 && miss) { c.strokeStyle = `rgba(239,111,97,${mT * 2})`; c.beginPath(); c.arc(miss.x, miss.y, 16, 0, 7); c.stroke(); }
      lab(c, th, 'Tocá los puntos del 1 en adelante', GW / 2, GH - 24, 'center'); banner(c, th, sh.n, ban); } };
}
/* ===== juegos de Galilea: tinajas, letras del rollo, redes, remos, caños, lámparas y pares ===== */
const FISH_C = ['#9AB8C2', '#C9A26A', '#8FA88A', '#B88A7A'];
DRAW.fish = (c, x, y, t, k) => { const col = FISH_C[(k || 0) % 4]; c.save(); c.translate(x, y); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 14, 7, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-12, 0); c.lineTo(-22, -7 + Math.sin(t * 9) * 2); c.lineTo(-22, 7 + Math.sin(t * 9) * 2); c.closePath(); c.fill(); c.fillStyle = '#1B1206'; c.beginPath(); c.arc(8, -2, 1.8, 0, 7); c.fill(); c.restore(); };
const jarPath = (c, x, y, w, h) => { c.beginPath(); c.moveTo(x - w * .38, y); c.quadraticCurveTo(x - w * .62, y - h * .55, x - w * .4, y - h * .92); c.lineTo(x + w * .4, y - h * .92); c.quadraticCurveTo(x + w * .62, y - h * .55, x + w * .38, y); c.closePath(); };
// 1. Llená las tinajas (mantener apretado y soltar a tiempo)
function Pour(th, f) {
  let jars = [], cur = 0, pouring = false, score = 0, lives = 3+pazNew(), over = false, left = 50 / f, full = 50 / f, round = 0, ban = 0, wine = 0, msg = '', mT = 0, splashT = 0;
  function deal() { round++; jars = Array.from({ length: 6 }, (_, i) => ({ lv: 0, ok: false, x: 52 + (i % 3) * 128, y: i < 3 ? 250 : 430 })); cur = 0; wine = 0; ban = 1.4; }
  deal();
  const sp = () => (.32 + round * .08 + cur * .03) * f;
  const finish = () => { const j = jars[cur]; if (j.lv >= .86 && j.lv <= 1) { j.ok = true; const perfect = j.lv >= .93; score += perfect ? 30 : 20; msg = perfect ? '¡Perfecto!' : '¡Bien!'; mT = .7; tone(perfect ? 880 : 660, .15); burstAt(j.x, j.y - 120); } else if (j.lv < .86) { msg = 'Falta agua'; mT = .7; tone(300, .2); return; } cur++; if (cur >= 6) { wine = 1.6; score += 50; left += 14 / f; full = Math.max(full, left); tone(990, .5); setTimeout(() => { if (!over) deal(); }, 1700); } };
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; jars[0].lv = .3; return [['va', jars[0].x + 4, jars[0].y - 44, .6], ['baja'], ['espera', () => jars[0].lv >= .95, 4], ['sube'], ['espera', .8]]; },
    input(k) { if (over || ban > .6 || wine > 0 || cur >= 6) return; if (k === 'down') pouring = true; if (k === 'up' && pouring) { pouring = false; finish(); } },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); mT = Math.max(0, mT - dt); splashT = Math.max(0, splashT - dt); if (wine > 0) wine = Math.max(0, wine - dt);
      if (ban < .6 && !wine) left -= dt; if (left <= 0) { left = 0; over = true; }
      if (pouring && cur < 6) { const j = jars[cur]; j.lv += sp() * dt; if (j.lv > 1.06) { pouring = false; j.lv = 0; lives-=pazHit(); splashT = .5; msg = '¡Rebalsó!'; mT = .8; tone(180, .3); if (lives <= 0) over = true; } } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); hearts(c, lives, 3); lab(c, th, 'TINAJAS ' + Math.min(cur, 6) + '/6', GW / 2, 50, 'center');
      jars.forEach((j, i) => { const w = 84, h = 130; c.fillStyle = th.hx ? '#6E665A' : '#C9C1B4'; jarPath(c, j.x, j.y, w, h); c.fill();
        c.save(); jarPath(c, j.x, j.y, w, h); c.clip(); const lv = Math.min(1.06, j.lv), turned = j.ok && (wine > 0 && wine < 1.2 || (round > 0 && cur >= 6 && wine === 0)); c.fillStyle = turned ? '#8E1E3A' : '#5FA8D8'; c.fillRect(j.x - w, j.y - h * .92 * lv, w * 2, h * lv); c.restore();
        c.strokeStyle = INK(th); c.lineWidth = 2; jarPath(c, j.x, j.y, w, h); c.stroke(); c.strokeStyle = '#E6B84A'; c.lineWidth = 3; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(j.x - 30, j.y - h * .92 * .86); c.lineTo(j.x + 30, j.y - h * .92 * .86); c.stroke(); c.setLineDash([]);
        if (i === cur && !wine) { c.fillStyle = th.hx ? '#E9C37A' : '#FF9636'; c.beginPath(); c.moveTo(j.x, j.y - h - 34); c.lineTo(j.x - 8, j.y - h - 48); c.lineTo(j.x + 8, j.y - h - 48); c.fill(); if (pouring) { c.fillStyle = 'rgba(95,168,216,.85)'; c.fillRect(j.x - 3, j.y - h - 30, 6, h * .92 * (1 - Math.min(1, j.lv)) + 30); } } });
      if (splashT > 0) { c.fillStyle = `rgba(95,168,216,${splashT})`; c.fillRect(0, 0, GW, GH); }
      if (mT > 0) banner(c, th, msg, mT * 1.5); lab(c, th, 'Mantené apretado para llenar · soltá en la franja dorada', GW / 2, GH - 18, 'center');
      banner(c, th, wine > 0 ? '¡El agua se volvió vino!' : 'Ronda ' + round, wine > 0 ? wine : ban); } };
}
// 2. Letras del rollo (formá la palabra tocando las letras en orden)
const SPELL_W = ['ISAÍAS', 'ROLLO', 'ESPÍRITU', 'UNGIDO', 'LIBERTAD', 'POBRES', 'NAZARET', 'SINAGOGA', 'NOTICIA', 'VISTA'].map(I18N.word);
function Spell(th, f) {
  let word = '', got = 0, tiles = [], score = 0, over = false, left = 40 / f, full = 40 / f, round = 0, ban = 0, miss = null, mT = 0; const order = shuffle(SPELL_W.slice());
  function deal() { word = order[round % order.length]; round++; got = 0; const ab = 'AEIOURSNLTDCMPBG', L = word.split(''); while (L.length < 14) L.push(ab[Math.floor(Math.random() * ab.length)]); tiles = shuffle(L).map((ch, i) => ({ ch, x: 40 + (i % 5) * 70, y: 250 + Math.floor(i / 5) * 78, ph: Math.random() * 6, used: false })); ban = 1.2; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; const q = () => tiles.find(z => !z.used && z.ch === word[got]) || tiles[0]; return [0, 1, 2].flatMap(j => MN_T(() => q().x, () => q().y, j ? .45 : .6)).concat([['espera', .2]]); },
    input(k, d) { if (over || k !== 'tap' || ban > .7) return; const q = tiles.find(q => !q.used && Math.hypot(q.x - d.x, q.y + Math.sin(q.ph) * 6 - d.y) < 30); if (!q) return;
      if (q.ch === word[got]) { q.used = true; got++; score += 8; tone(440 + got * 50, .1); if (got === word.length) { score += 30 + word.length * 4; left += 7 / f; full = Math.max(full, left); burstAt(GW / 2, 150); tone(990, .35); setTimeout(() => { if (!over) deal(); }, 700); } } else { miss = q; mT = .4; left = Math.max(0, left - 2); tone(170, .2); } },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); mT = Math.max(0, mT - dt); tiles.forEach(q => q.ph += dt * 1.6); if (ban < .7) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'PALABRA ' + round, 16, 27); card(c, th, 16, 60, GW - 32, 120);
      c.textAlign = 'center'; c.font = '900 30px Nunito,sans-serif'; const s = word.split('').map((ch, i) => i < got ? ch : '_').join(' '); c.fillStyle = th.hx ? '#FFE3A6' : '#22407F'; c.fillText(s, GW / 2, 132); c.font = '700 12px Nunito,sans-serif'; c.fillText('Del rollo de Isaías · Lucas 4:18', GW / 2, 162); c.textAlign = 'left';
      tiles.forEach(q => { if (q.used) return; const y = q.y + Math.sin(q.ph) * 6, sx = q === miss && mT > 0 ? Math.sin(mT * 60) * 4 : 0; c.fillStyle = q === miss && mT > 0 ? '#FFD9D3' : th.hx ? '#2A2418' : '#FFF6E0'; c.beginPath(); c.arc(q.x + sx, y, 27, 0, 7); c.fill(); c.strokeStyle = th.hx ? '#E9C37A' : '#C9A04A'; c.lineWidth = 2; c.stroke(); c.fillStyle = INK(th); c.font = '900 22px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(q.ch, q.x + sx, y + 8); c.textAlign = 'left'; });
      banner(c, th, 'Palabra ' + round, ban); } };
}
// 3. Redes en el lago (tocá para tirar la red)
function Net(th, f) {
  let bx = GW / 2, dir = 1, fish = [], net = null, nets = 8, score = 0, over = false, tt = 0, sp = 0, combo = 0, msg = '', mT = 0; const sea = 150;
  return { get score() { return score }, get over() { return over },
    demo() { bx = GW / 2; dir = 0; sp = 99; fish = [[-14, 84, 1], [10, 132, 3], [-6, 186, 0]].map(([x, y, k]) => ({ x: bx + x, y: sea + y, v: 5, k, big: false })).concat([[70, 250, 2], [300, 110, 0], [310, 290, 1]].map(([x, y, k]) => ({ x, y: sea + y, v: k ? 14 : -14, k, big: false }))); return [['va', bx + 4, sea + 62, .6], ['baja'], ['espera', .14], ['sube'], ['aparta', bx + 78, sea + 92, .35], ['espera', () => score > 0, 3.4], ['espera', .85]]; },
    input(k, d) { if (over || k !== 'tap' || net) return; if (nets <= 0) return; nets--; net = { x: bx, y: sea + 6, v: 260 * f, down: true, got: [] }; tone(300, .08); },
    update(dt) { if (over) return; tt += dt; mT = Math.max(0, mT - dt); bx += dir * (70 + tt * 1.2) * f * dt; if (bx > GW - 40) { bx = GW - 40; dir = -1; } if (bx < 40) { bx = 40; dir = 1; }
      sp -= dt; if (sp <= 0) { sp = (.5 + Math.random() * .6) / f; const l = Math.random() < .5; fish.push({ x: l ? -30 : GW + 30, y: sea + 50 + Math.random() * 300, v: (40 + Math.random() * 70) * f * (l ? 1 : -1), k: Math.floor(Math.random() * 4), big: Math.random() < .12 }); }
      fish.forEach(q => q.x += q.v * dt); fish = fish.filter(q => q.x > -60 && q.x < GW + 60 && !q.caught);
      if (net) { if (net.down) { net.y += net.v * dt; if (net.y > GH - 30) net.down = false; } else net.y -= net.v * 1.3 * dt;
        fish.forEach(q => { if (!q.caught && Math.abs(q.x - net.x) < 30 && Math.abs(q.y - net.y) < 22) { q.caught = true; net.got.push(q); } });
        if (!net.down && net.y <= sea + 6) { const n = net.got.length; if (n) { const pts = net.got.reduce((s, q) => s + (q.big ? 30 : 10), 0) * (n > 2 ? 2 : 1); score += pts; combo++; msg = n > 2 ? '¡Redes llenas! ×2' : '+' + pts; mT = .8; tone(600 + n * 80, .2); burstAt(net.x, sea); if (n > 2) nets++; } else { combo = 0; msg = 'Nada esta vez'; mT = .6; } net = null; if (nets <= 0) setTimeout(() => { over = true; }, 300); } } },
    draw(c, t) { skyBg(c, th, t); const g = c.createLinearGradient(0, sea, 0, GH); g.addColorStop(0, th.hx ? '#1E3E48' : '#5FB4E6'); g.addColorStop(1, th.hx ? '#0C1C22' : '#2E6E9A'); c.fillStyle = g; c.fillRect(0, sea, GW, GH - sea);
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= GW; x += 8) c.lineTo(x, sea + Math.sin(x * .05 + t * 2) * 3); c.stroke();
      fish.forEach(q => { c.save(); c.translate(q.x, q.y); if (q.v < 0) c.scale(-1, 1); if (q.big) c.scale(1.6, 1.6); DRAW.fish(c, 0, 0, t, q.k); c.restore(); });
      c.fillStyle = '#7A5234'; c.beginPath(); c.moveTo(bx - 46, sea - 10); c.quadraticCurveTo(bx, sea + 16, bx + 46, sea - 10); c.closePath(); c.fill(); c.strokeStyle = '#5A3A22'; c.lineWidth = 3; c.beginPath(); c.moveTo(bx, sea - 10); c.lineTo(bx, sea - 70); c.stroke(); c.fillStyle = '#F3EBDD'; c.beginPath(); c.moveTo(bx + 2, sea - 68); c.lineTo(bx + 34, sea - 18); c.lineTo(bx + 2, sea - 18); c.fill();
      if (net) { c.strokeStyle = '#D9CBA6'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx, sea - 4); c.lineTo(net.x, net.y - 20); c.stroke(); c.save(); c.translate(net.x, net.y); c.beginPath(); c.arc(0, 0, 30, 0, Math.PI); c.stroke(); for (let i = -24; i <= 24; i += 8) { c.beginPath(); c.moveTo(i, -2); c.lineTo(i * .7, 24); c.stroke(); } net.got.forEach((q, i) => DRAW.fish(c, -14 + (i % 3) * 14, 8 + Math.floor(i / 3) * 8, t, q.k)); c.restore(); }
      lab(c, th, 'REDES ' + nets, 16, 27); lab(c, th, 'Tocá para tirar la red', GW - 16, 27, 'right'); if (mT > 0) banner(c, th, msg, mT * 1.5); } };
}
// 4. Remá mar adentro (tocá alternando izquierda y derecha)
function Row(th, f) {
  let x = GW / 2, speed = 0, last = null, dist = 0, goal = 500, rocks = [], sp = 0, score = 0, over = false, left = 45 / f, full = 45 / f, round = 1, ban = 1.2, hit = 0, tt = 0, oarL = 0, oarR = 0;
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; sp = 1e4; return [0, 1, 0, 1, 0].flatMap((k, i) => MN_T(k ? 285 : 75, 440, i ? .24 : .5, .05)).concat([['espera', .3]]); },
    input(k, d) { if (over || ban > .6) return; let s = null; if (k === 'tap') s = d.x < GW / 2 ? 'L' : 'R'; if (k === 'left') s = 'L'; if (k === 'right') s = 'R'; if (!s) return;
      if (s === 'L') { oarL = .25; x += 14; } else { oarR = .25; x -= 14; } x = Math.max(40, Math.min(GW - 40, x));
      if (last && last !== s) { speed = Math.min(260, speed + 34); tone(s === 'L' ? 392 : 440, .05); } else speed = Math.max(40, speed - 20); last = s; },
    update(dt) { if (over) return; tt += dt; ban = Math.max(0, ban - dt); hit = Math.max(0, hit - dt); oarL = Math.max(0, oarL - dt); oarR = Math.max(0, oarR - dt); if (ban < .6) left -= dt; if (left <= 0) { left = 0; over = true; }
      speed = Math.max(0, speed - 55 * dt); const v = speed * f; dist += v * dt * .25; rocks.forEach(r => r.y += v * dt);
      sp -= v * dt; if (sp <= 0) { sp = 140 + Math.random() * 120; rocks.push({ x: 30 + Math.random() * (GW - 60), y: -30, r: 14 + Math.random() * 12 }); }
      rocks.forEach(r => { if (!r.hit && Math.abs(r.x - x) < r.r + 18 && Math.abs(r.y - 420) < r.r + 26) { r.hit = true; hit = .5; speed *= .2; left = Math.max(0, left - 3); tone(150, .3); } }); rocks = rocks.filter(r => r.y < GH + 40);
      if (dist >= goal) { score += 60 + Math.round(left) * 2; round++; goal = dist + 500 + round * 80; left += 18 / f; full = Math.max(full, left); ban = 1.4; burstAt(GW / 2, 200); tone(990, .4); } score = Math.max(score, Math.floor(dist / 10) + (round - 1) * 60); },
    draw(c, t) { const g = c.createLinearGradient(0, 0, 0, GH); g.addColorStop(0, th.hx ? '#1E3E48' : '#7FC4F0'); g.addColorStop(1, th.hx ? '#0C1C22' : '#3E86B8'); c.fillStyle = g; c.fillRect(0, 0, GW, GH);
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = ((i * 70 + dist * 4) % (GH + 70)) - 35; c.beginPath(); for (let xx = 0; xx <= GW; xx += 12) c.lineTo(xx, y + Math.sin(xx * .04 + i) * 5); c.stroke(); }
      rocks.forEach(r => { c.fillStyle = th.hx ? '#4A4438' : '#8C8374'; c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * .8, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(r.x, r.y + 4, r.r + 6, r.r * .5, 0, 0, Math.PI); c.stroke(); });
      c.save(); c.translate(x, 420); if (hit > 0) c.rotate(Math.sin(hit * 40) * .1); c.fillStyle = '#7A5234'; c.beginPath(); c.ellipse(0, 0, 22, 44, 0, 0, 7); c.fill(); c.fillStyle = '#C08A55'; c.fillRect(-16, -6, 32, 6); c.strokeStyle = '#C08A55'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-18, 0); c.lineTo(-48, oarL > 0 ? 20 : -14); c.stroke(); c.beginPath(); c.moveTo(18, 0); c.lineTo(48, oarR > 0 ? 20 : -14); c.stroke(); c.restore();
      const k = Math.min(1, (dist % 100000) / goal); lab(c, th, 'MAR ADENTRO ' + Math.round(Math.min(100, (dist / goal) * 100)) + '%', 16, 27); timeBar(c, th, left, full);
      c.fillStyle = th.hx ? 'rgba(233,195,122,.25)' : 'rgba(255,255,255,.5)'; rr(c, 16, 44, GW - 32, 8, 4); c.fill(); c.fillStyle = th.hx ? '#E9C37A' : '#FF9636'; rr(c, 16, 44, Math.max(8, (GW - 32) * Math.min(1, dist / goal)), 8, 4); c.fill();
      lab(c, th, 'Tocá izquierda y derecha, alternando', GW / 2, GH - 18, 'center'); banner(c, th, round > 1 ? '¡Más adentro! Etapa ' + round : 'A los remos', ban); } };
}
// 5. Agua para el pueblo (girá los caños para unir el pozo con el pueblo)
function Pipes(th, f) {
  const N = 5, CS = 62, ox = (GW - N * CS) / 2, oy = 150; let grid = [], score = 0, over = false, left = 0, full = 0, round = 0, ban = 0, flow = 0, src = 0, dst = 0;
  const D = [[0, -1], [1, 0], [0, 1], [-1, 0]], conn = (t) => ({ I: [0, 2], L: [0, 1], T: [0, 1, 2] }[t.k].map(s => (s + t.r) % 4));
  function deal() { round++; flow = 0; src = Math.floor(Math.random() * N); dst = Math.floor(Math.random() * N); const path = []; let x = 0, y = src; const seen = new Set(); path.push([x, y]); seen.add(x + ',' + y);
    while (!(x === N - 1 && y === dst)) { const opts = []; if (x < N - 1) opts.push([1, 0], [1, 0]); if (y < N - 1) opts.push([0, 1]); if (y > 0) opts.push([0, -1]); if (x === N - 1) opts.length = 0, opts.push(y < dst ? [0, 1] : [0, -1]); const nb = opts.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => !seen.has(a + ',' + b)); const n = nb.length ? nb[Math.floor(Math.random() * nb.length)] : [x + 1, y]; x = n[0]; y = n[1]; seen.add(x + ',' + y); path.push([x, y]); }
    grid = Array.from({ length: N }, () => Array.from({ length: N }, () => ({ k: ['I', 'L', 'T'][Math.floor(Math.random() * 3)], r: Math.floor(Math.random() * 4), on: false })));
    path.forEach(([px, py], i) => { const prev = i ? path[i - 1] : [-1, src], next = i < path.length - 1 ? path[i + 1] : [N, dst], a = D.findIndex(([dx, dy]) => px + dx === prev[0] && py + dy === prev[1]), b = D.findIndex(([dx, dy]) => px + dx === next[0] && py + dy === next[1]); grid[py][px] = { k: (a + 2) % 4 === b ? 'I' : 'L', r: Math.floor(Math.random() * 4), on: false }; });
    const add = (th.hx ? 24 : 22 + round * 4) / f; /* Hero: el mismo tiempo corto en cada ronda, aunque la ronda sea más difícil */ left = round === 1 ? add : left + add; full = Math.max(full, left); ban = 1.3; check(); }
  function check() { grid.forEach(r => r.forEach(t => t.on = false)); const q = [[0, src, 3]]; let ok = false; const vis = new Set();
    while (q.length) { const [x, y, from] = q.shift(); if (x < 0 || y < 0 || x >= N || y >= N) continue; const t = grid[y][x], cs = conn(t); if (!cs.includes(from)) continue; const key = x + ',' + y; if (vis.has(key)) continue; vis.add(key); t.on = true; for (const s of cs) { if (s === from) continue; const [dx, dy] = D[s]; if (x + dx === N && y + dy === dst && s === 1) ok = true; q.push([x + dx, y + dy, (s + 2) % 4]); } }
    return ok; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; src = dst = 2; grid[2] = grid[2].map((_, x) => ({ k: 'I', r: x === 2 ? 0 : 1, on: false })); check(); return [...MN_T(ox + 2.5 * CS, oy + 2.5 * CS, .8), ['espera', .8]]; },
    input(k, d) { if (over || k !== 'tap' || ban > .7 || flow) return; const gx = Math.floor((d.x - ox) / CS), gy = Math.floor((d.y - oy) / CS); if (gx < 0 || gy < 0 || gx >= N || gy >= N) return; grid[gy][gx].r = (grid[gy][gx].r + 1) % 4; tone(500, .05); if (check()) { flow = 1.4; score += 60 + Math.round(left) * 2; tone(880, .4); burstAt(GW - 30, oy + dst * CS + CS / 2); setTimeout(() => { if (!over) deal(); }, 1500); } },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); flow = Math.max(0, flow - dt); if (ban < .7 && !flow) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'POZO ' + round, 16, 27); lab(c, th, 'Girá los caños hasta que el agua llegue al pueblo', GW / 2, 120, 'center');
      c.fillStyle = th.hx ? '#6E665A' : '#9C9286'; c.beginPath(); c.arc(ox - 8, oy + src * CS + CS / 2, 16, 0, 7); c.fill(); c.fillStyle = '#5FA8D8'; c.beginPath(); c.arc(ox - 8, oy + src * CS + CS / 2, 9, 0, 7); c.fill();
      c.fillStyle = th.hx ? '#C8B08A' : '#F4E3C3'; c.fillRect(ox + N * CS + 2, oy + dst * CS + 14, 22, 30); c.fillStyle = '#8A6A44'; c.beginPath(); c.moveTo(ox + N * CS - 2, oy + dst * CS + 16); c.lineTo(ox + N * CS + 13, oy + dst * CS + 2); c.lineTo(ox + N * CS + 28, oy + dst * CS + 16); c.fill();
      grid.forEach((row, y) => row.forEach((tl, x) => { const cx = ox + x * CS + CS / 2, cy = oy + y * CS + CS / 2; c.fillStyle = th.hx ? '#2A2418' : 'rgba(255,255,255,.75)'; rr(c, cx - CS / 2 + 2, cy - CS / 2 + 2, CS - 4, CS - 4, 10); c.fill();
        c.strokeStyle = tl.on ? '#5FA8D8' : (th.hx ? '#8A7A5A' : '#B8AFA2'); c.lineWidth = 12; c.lineCap = 'round'; conn(tl).forEach(s => { const [dx, dy] = D[s]; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + dx * CS / 2, cy + dy * CS / 2); c.stroke(); }); }));
      banner(c, th, flow ? '¡Agua viva para el pueblo!' : 'Pozo ' + round, flow || ban); } };
}
// 6. Luz del mundo (encendé todas las lámparas)
function Lights(th, f) {
  const N = 4, CS = 72, ox = (GW - N * CS) / 2, oy = 170; let on = [], moves = 0, score = 0, over = false, left = 0, full = 0, round = 0, ban = 0, done = 0;
  const press = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < N && b < N) on[b * N + a] = !on[b * N + a]; });
  function deal() { round++; moves = 0; done = 0; on = Array(N * N).fill(true); const k = Math.min(8, 2 + round); for (let i = 0; i < k; i++) press(Math.floor(Math.random() * N), Math.floor(Math.random() * N)); if (on.every(Boolean)) press(1, 1); const add = (th.hx ? 22 : 18 + round * 5) / f; /* Hero: el mismo tiempo corto en cada ronda, aunque la ronda sea más difícil */ left = round === 1 ? add : left + add; full = Math.max(full, left); ban = 1.3; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; on.fill(true); press(1, 1); return [...MN_T(ox + 1.5 * CS, oy + 1.5 * CS, .8), ['espera', .8]]; },
    input(k, d) { if (over || k !== 'tap' || ban > .7 || done) return; const x = Math.floor((d.x - ox) / CS), y = Math.floor((d.y - oy) / CS); if (x < 0 || y < 0 || x >= N || y >= N) return; press(x, y); moves++; tone(on[y * N + x] ? 660 : 330, .06);
      if (on.every(Boolean)) { done = 1.4; score += 50 + Math.round(left) * 2 + Math.max(0, 20 - moves) * 2; tone(990, .45); burstAt(GW / 2, oy + CS * 2); setTimeout(() => { if (!over) deal(); }, 1500); } },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); done = Math.max(0, done - dt); if (ban < .7 && !done) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'COLINA ' + round, 16, 27); lab(c, th, 'Cada lámpara cambia junto con sus vecinas', GW / 2, 140, 'center'); lab(c, th, 'Toques: ' + moves, GW / 2, oy + N * CS + 28, 'center');
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const cx = ox + x * CS + CS / 2, cy = oy + y * CS + CS / 2, lit = on[y * N + x];
        if (lit) { const g = c.createRadialGradient(cx, cy - 6, 2, cx, cy - 6, 34); g.addColorStop(0, 'rgba(255,214,120,.9)'); g.addColorStop(1, 'rgba(255,214,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy - 6, 34, 0, 7); c.fill(); }
        c.fillStyle = th.hx ? '#8A6A44' : '#B4704A'; c.beginPath(); c.ellipse(cx, cy + 10, 22, 10, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(cx + 16, cy + 6); c.lineTo(cx + 30, cy + 2); c.lineTo(cx + 18, cy + 14); c.fill();
        c.fillStyle = lit ? '#FFC94A' : 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(cx + 28, cy + 2); c.quadraticCurveTo(cx + 34, cy - 12 - Math.sin(t * 8 + x + y) * 2, cx + 28, cy - 18); c.quadraticCurveTo(cx + 22, cy - 10, cx + 28, cy + 2); if (lit) c.fill(); }
      lab(c, th, 'Mateo 5:14-16', GW / 2, GH - 18, 'center'); banner(c, th, done ? '¡Que brille tu luz!' : 'Colina ' + round, done || ban); } };
}
// 7. Lugares y momentos (uní cada par)
const MATCH_SETS = [
  [['Caná', 'Agua convertida en vino'], ['Nazaret', 'El rollo de Isaías'], ['Capernaúm', 'Su casa junto al lago'], ['Pozo de Jacob', 'El agua viva'], ['El monte', 'Las bienaventuranzas']],
  [['María', '«Hagan lo que él les diga»'], ['Simón', 'Tiró las redes otra vez'], ['La samaritana', 'Contó a todo el pueblo'], ['Santiago y Juan', 'Dejaron la barca de su padre'], ['Isaías', 'El profeta del rollo']],
  [['Las tinajas', 'La primera señal'], ['Las redes llenas', 'Pescadores de personas'], ['La lámpara', 'Luz del mundo'], ['El pozo', 'Vida eterna'], ['El rollo', 'Buena Noticia a los pobres']]
];
function Match(th, f) {
  let L = [], Rr = [], sel = null, pairs = [], score = 0, over = false, left = 0, full = 0, round = 0, ban = 0, bad = null, bT = 0; const order = shuffle([0, 1, 2]);
  function deal() { const set = MATCH_SETS[order[round % 3]]; round++; pairs = []; sel = null; L = set.map(([a], i) => ({ s: a, i, x: 14, y: 140 + i * 66, w: 150, h: 52 })); Rr = shuffle(set.map(([, b], i) => ({ s: b, i }))).map((q, j) => ({ ...q, x: GW - 14 - 168, y: 140 + j * 66, w: 168, h: 52 })); const add = 30 / f; left = round === 1 ? add : left + add; full = Math.max(full, left); ban = 1.3; }
  deal();
  const hitBox = (list, d) => list.find(q => !q.done && d.x > q.x && d.x < q.x + q.w && d.y > q.y && d.y < q.y + q.h);
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; return [...MN_T(90, 168), ...MN_P(262, 168), ...MN_P(262, 234), ...MN_P(262, 300)]; },
    input(k, d) { if (over || k !== 'tap' || ban > .7) return; const a = hitBox(L, d); if (a) { sel = a; tone(520, .05); return; } const b = hitBox(Rr, d); if (!b || !sel) return;
      if (b.i === sel.i) { sel.done = b.done = true; pairs.push([sel, b]); score += 25; tone(700 + pairs.length * 60, .12); burstAt(b.x + b.w / 2, b.y + 26); sel = null; if (pairs.length === L.length) { score += 30 + Math.round(left); setTimeout(() => { if (!over) deal(); }, 900); } }
      else { bad = b; bT = .4; left = Math.max(0, left - 3); tone(160, .25); } },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); bT = Math.max(0, bT - dt); if (ban < .7) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'PARES ' + pairs.length + '/' + L.length, 16, 27); lab(c, th, 'Tocá a la izquierda y después su pareja a la derecha', GW / 2, 118, 'center');
      c.strokeStyle = th.hx ? '#E9C37A' : '#FF9636'; c.lineWidth = 3; pairs.forEach(([a, b]) => { c.beginPath(); c.moveTo(a.x + a.w, a.y + 26); c.lineTo(b.x, b.y + 26); c.stroke(); });
      const box = (q, side) => { const sx = q === bad && bT > 0 ? Math.sin(bT * 60) * 4 : 0, active = q === sel; c.fillStyle = q.done ? (th.hx ? 'rgba(233,195,122,.25)' : 'rgba(255,200,80,.35)') : active ? (th.hx ? '#4A3A1E' : '#FFE7B0') : q === bad && bT > 0 ? '#FFD9D3' : (th.hx ? '#2A2418' : '#FFFFFF'); rr(c, q.x + sx, q.y, q.w, q.h, 12); c.fill(); if (active) { c.strokeStyle = th.hx ? '#E9C37A' : '#FF9636'; c.lineWidth = 2; c.stroke(); }
        c.fillStyle = INK(th); c.font = (side ? '700 11.5px' : '800 13px') + ' Nunito,sans-serif'; c.textAlign = 'center'; const words = TT(q.s).split(' '); let l1 = '', l2 = ''; words.forEach(w => { if ((l1 + ' ' + w).trim().length <= (side ? 22 : 18) && !l2) l1 = (l1 + ' ' + w).trim(); else l2 = (l2 + ' ' + w).trim(); }); c.fillText(l1, q.x + sx + q.w / 2, q.y + (l2 ? 22 : 31)); if (l2) c.fillText(l2, q.x + sx + q.w / 2, q.y + 38); c.textAlign = 'left'; };
      L.forEach(q => box(q, 0)); Rr.forEach(q => box(q, 1)); banner(c, th, 'Ronda ' + round, ban); } };
}

/* ===== juegos de los milagros: calma, techo, panes, manto, vista, agua y clasificar ===== */
DRAW.bread = (c, x, y) => { c.save(); c.translate(x, y); c.fillStyle = '#D9A25A'; c.beginPath(); c.ellipse(0, 0, 15, 9, 0, 0, 7); c.fill(); c.strokeStyle = '#A8733A'; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, -5); c.lineTo(-3, 4); c.moveTo(1, -6); c.lineTo(4, 4); c.stroke(); c.restore(); };
// 1. Calmá la tormenta (pintá todo el mar de un solo color)
function Flood(th, f) {
  const PAL = ['#2E4A6E', '#4A6E8A', '#7FA8C4', '#5A5A72', '#9AC8D8'];
  let N = 8, K = 4, grid = [], moves = 0, maxM = 0, score = 0, over = false, round = 0, ban = 0, done = 0, left = 60 / f, full = 60 / f;
  function deal() { round++; N = Math.min(11, 7 + round); K = Math.min(5, 3 + round); grid = Array.from({ length: N * N }, () => Math.floor(Math.random() * K)); moves = 0; maxM = Math.round(N * 1.9 + K * 1.4); ban = 1.3; done = 0; left += round > 1 ? 18 / f : 0; full = Math.max(full, left); }
  function paint(col) { const old = grid[0]; if (old === col) return; const st = [0], seen = new Set([0]); while (st.length) { const i = st.pop(); grid[i] = col; const x = i % N, y = Math.floor(i / N); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= N || b >= N) return; const j = b * N + a; if (!seen.has(j) && grid[j] === old) { seen.add(j); st.push(j); } }); } }
  deal();
  const cs = () => Math.floor(300 / N), ox = () => (GW - cs() * N) / 2, oy = 92;
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; grid = grid.map((_, i) => Math.floor((i % N + Math.floor(i / N)) / 2) % K); const Y = oy + cs() * N + 50, bw = (GW - 32) / K; return [1, 2, 3].flatMap((i, j) => MN_T(16 + (i + .5) * bw, Y, j ? .4 : .6)).concat([['espera', .3]]); },
    input(k, d) { if (over || k !== 'tap' || ban > .7 || done) return; const by = oy + cs() * N + 22; if (d.y < by || d.y > by + 54) return; const bw = (GW - 32) / K, i = Math.floor((d.x - 16) / bw); if (i < 0 || i >= K) return; paint(i); moves++; tone(330 + i * 70, .07);
      if (grid.every(v => v === grid[0])) { done = 1.6; score += 60 + Math.max(0, maxM - moves) * 8; tone(990, .45); burstAt(GW / 2, 220); setTimeout(() => { if (!over) deal(); }, 1600); } else if (moves >= maxM) { left = Math.max(0, left - 10); moves = 0; tone(160, .3); grid = Array.from({ length: N * N }, () => Math.floor(Math.random() * K)); } },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); done = Math.max(0, done - dt); if (ban < .7 && !done) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'MAR ' + round + ' · ' + moves + '/' + maxM, 16, 27); lab(c, th, 'Empezá arriba a la izquierda y calmá todo el mar', GW / 2, 78, 'center');
      const s = cs(), x0 = ox(); grid.forEach((v, i) => { c.fillStyle = PAL[v]; c.fillRect(x0 + (i % N) * s, oy + Math.floor(i / N) * s, s + .5, s + .5); }); c.strokeStyle = INK(th); c.lineWidth = 2; c.strokeRect(x0, oy, s * N, s * N);
      const by = oy + s * N + 22, bw = (GW - 32) / K; for (let i = 0; i < K; i++) { c.fillStyle = PAL[i]; rr(c, 16 + i * bw + 4, by, bw - 8, 50, 14); c.fill(); }
      banner(c, th, done ? '¡Hubo una gran calma!' : 'Mar ' + round, done || ban); } };
}
// 2. El techo abierto (sacá solo las tejas marcadas)
function Roof(th, f) {
  const C = 6, R = 6, S = 52, ox = (GW - C * S) / 2, oy = 120; let tiles = [], tgt = null, score = 0, over = false, round = 0, ban = 0, done = 0, left = 0, full = 0, bad = null, bT = 0, low = 0;
  function deal() { round++; done = 0; low = 0; const w = 2 + Math.floor(Math.random() * 2), h = 2 + (round > 2 ? 1 : 0); const x = Math.floor(Math.random() * (C - w + 1)), y = Math.floor(Math.random() * (R - h + 1)); tgt = { x, y, w, h }; tiles = Array.from({ length: C * R }, () => true); const add = (th.hx ? 22 : 10 + w * h * 1.2) / f; /* Hero: el mismo tiempo corto en cada ronda, aunque la ronda sea más difícil */ left = round === 1 ? add + 6 : left + add; full = Math.max(full, left); ban = 1.2; }
  deal();
  const inT = (x, y) => x >= tgt.x && x < tgt.x + tgt.w && y >= tgt.y && y < tgt.y + tgt.h;
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; tgt = { x: 2, y: 2, w: 2, h: 1 }; return [...MN_T(ox + 2.5 * S, oy + 2.5 * S, .6), ...MN_T(ox + 3.5 * S, oy + 2.5 * S, .4), ['aparta', 300, 410, .4], ['espera', .5]]; },
    input(k, d) { if (over || k !== 'tap' || ban > .7 || done) return; const x = Math.floor((d.x - ox) / S), y = Math.floor((d.y - oy) / S); if (x < 0 || y < 0 || x >= C || y >= R || !tiles[y * C + x]) return;
      if (inT(x, y)) { tiles[y * C + x] = false; score += 6; tone(500 + Math.random() * 200, .05); burstAt(ox + x * S + S / 2, oy + y * S + S / 2); let all = true; for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) if (inT(i, j) && tiles[j * C + i]) all = false; if (all) { done = 2; score += 40 + Math.round(left); tone(880, .4); setTimeout(() => { if (!over) deal(); }, 2000); } }
      else { bad = [x, y]; bT = .5; left = Math.max(0, left - 3); tone(150, .25); } },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); bT = Math.max(0, bT - dt); if (done) { done = Math.max(0, done - dt); low = Math.min(1, low + dt * .8); } if (ban < .7 && !done) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'CASA ' + round, 16, 27); lab(c, th, 'Sacá solo las tejas marcadas para bajar la camilla', GW / 2, 100, 'center');
      c.fillStyle = th.hx ? '#3A2E20' : '#E9D7B4'; c.fillRect(ox, oy, C * S, R * S); const g = c.createRadialGradient(ox + C * S / 2, oy + R * S / 2, 10, ox + C * S / 2, oy + R * S / 2, 160); g.addColorStop(0, 'rgba(255,240,190,.9)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(ox, oy, C * S, R * S);
      for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { if (!tiles[j * C + i]) continue; const x = ox + i * S, y = oy + j * S, sx = bad && bad[0] === i && bad[1] === j && bT > 0 ? Math.sin(bT * 60) * 3 : 0; c.fillStyle = (i + j) % 2 ? '#A8724A' : '#B8805A'; rr(c, x + 2 + sx, y + 2, S - 4, S - 4, 6); c.fill(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 4 + sx, y + S / 2); c.lineTo(x + S - 4 + sx, y + S / 2); c.stroke(); }
      c.setLineDash([6, 5]); c.strokeStyle = '#FFF2B0'; c.lineWidth = 3; c.strokeRect(ox + tgt.x * S + 2, oy + tgt.y * S + 2, tgt.w * S - 4, tgt.h * S - 4); c.setLineDash([]);
      if (done) { const cx = ox + (tgt.x + tgt.w / 2) * S, top = oy - 40 + low * (tgt.y * S + tgt.h * S / 2 + 40); c.strokeStyle = '#C9B48A'; c.lineWidth = 2; [-1, 1].forEach(s => { c.beginPath(); c.moveTo(cx + s * 26, oy - 40); c.lineTo(cx + s * 26, top); c.stroke(); }); c.fillStyle = '#E8DDC6'; rr(c, cx - 30, top - 8, 60, 16, 4); c.fill(); }
      banner(c, th, done ? '¡Lo bajaron hasta Jesús!' : 'Casa ' + round, done ? Math.min(1, done) : ban); } };
}
// 3. Panes y pescados (contá rápido)
function Count(th, f) {
  let items = [], ask = 'bread', ans = 0, opts = [], phase = 'show', pT = 0, score = 0, lives = 3+pazNew(), over = false, round = 0, streak = 0, fb = '', fT = 0;
  function deal() { round++; const nb = 2 + Math.floor(Math.random() * Math.min(9, 3 + round)), nf = 1 + Math.floor(Math.random() * Math.min(7, 2 + round)); items = []; const put = k => { for (let tries = 0; tries < 60; tries++) { const x = 40 + Math.random() * (GW - 80), y = 120 + Math.random() * 260; if (items.every(q => Math.hypot(q.x - x, q.y - y) > 36)) { items.push({ k, x, y }); return; } } }; for (let i = 0; i < nb; i++) put('bread'); for (let i = 0; i < nf; i++) put('fish');
    ask = Math.random() < .5 ? 'bread' : 'fish'; ans = items.filter(q => q.k === ask).length; const s = new Set([ans]); while (s.size < 3) s.add(Math.max(0, ans + Math.floor(Math.random() * 5) - 2)); opts = shuffle([...s]); phase = 'show'; pT = Math.max(1.1, 2.4 - round * .08) / f; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { pT = 1; const X = i => 16 + (i + .5) * (GW - 32) / 3; return [['va', 180, 440, .7], ['espera', () => phase === 'ask', 2], ...MN_P(X(0), 440, .35), ...MN_P(X(1), 440, .3), ...MN_P(X(2), 440, .3)]; },
    input(k, d) { if (over || k !== 'tap' || phase !== 'ask') return; const i = Math.floor((d.x - 16) / ((GW - 32) / 3)); if (d.y < 400 || d.y > 470 || i < 0 || i > 2) return;
      if (opts[i] === ans) { streak++; score += 20 + streak * 4; fb = '¡Correcto!'; tone(700 + streak * 30, .15); } else { streak = 0; lives-=pazHit(); fb = 'Eran ' + ans; tone(170, .3); if (lives <= 0) { over = true; return; } } fT = .9; phase = 'fb'; setTimeout(() => { if (!over) deal(); }, 900); },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (phase === 'show') { pT -= dt; if (pT <= 0) phase = 'ask'; } },
    draw(c, t) { skyBg(c, th, t); hearts(c, lives, 3); lab(c, th, 'RONDA ' + round + (streak > 1 ? ' · RACHA ' + streak : ''), GW - 16, 27, 'right');
      card(c, th, 16, 100, GW - 32, 290);
      if (phase === 'show') items.forEach(q => q.k === 'bread' ? DRAW.bread(c, q.x, q.y) : DRAW.fish(c, q.x, q.y, t, 1)); else { c.fillStyle = INK(th); c.font = '900 20px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(ask === 'bread' ? '¿Cuántos panes había?' : '¿Cuántos pescados había?', GW / 2, 250); c.textAlign = 'left'; }
      if (phase !== 'show') { const bw = (GW - 32) / 3; opts.forEach((o, i) => { c.fillStyle = th.hx ? '#2A2418' : '#FFFFFF'; rr(c, 16 + i * bw + 6, 404, bw - 12, 60, 16); c.fill(); c.fillStyle = INK(th); c.font = '900 26px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(o, 16 + i * bw + bw / 2, 444); c.textAlign = 'left'; }); }
      else lab(c, th, 'Mirá bien…', GW / 2, 430, 'center');
      if (fT > 0) banner(c, th, fb, fT * 1.5); lab(c, th, 'Cinco panes y dos pescados · Juan 6:9', GW / 2, GH - 18, 'center'); } };
}
// 4. Tocá el manto (dibujá un camino entre la gente sin chocar)
function Trace(th, f) {
  let people = [], path = [], drawing = false, score = 0, over = false, round = 0, ban = 0, left = 0, full = 0, done = 0, hit = 0; const A = { x: 40, y: 470 }; let B = { x: 300, y: 110 };
  function deal() { round++; done = 0; path = []; B = { x: 60 + Math.random() * (GW - 120), y: 100 }; people = []; const n = Math.min(16, 7 + round * 2); for (let i = 0; i < n * 8 && people.length < n; i++) { const p = { x: 30 + Math.random() * (GW - 60), y: 150 + Math.random() * 280, r: 16 + Math.random() * 8, ph: Math.random() * 6 }; if (Math.hypot(p.x - A.x, p.y - A.y) > 60 && Math.hypot(p.x - B.x, p.y - B.y) > 60 && people.every(q => Math.hypot(q.x - p.x, q.y - p.y) > q.r + p.r + 16)) people.push(p); } const add = 16 / f; left = round === 1 ? add + 6 : left + add; full = Math.max(full, left); ban = 1.2; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; B = { x: 285, y: 100 }; people = [[110, 385], [235, 400], [125, 260], [255, 235], [90, 160], [195, 135]].map(([x, y], i) => ({ x, y, r: 18 + i % 3 * 2, ph: i })); return [['va', A.x, A.y, .6], ['baja'], ['espera', .15], ['va', 170, 442, .5], ['va', 178, 320, .5], ['va', 192, 205, .45], ['va', 265, 135, .4], ['va', B.x, B.y, .25], ['sube'], ['espera', .6]]; },
    input(k, d) { if (over || ban > .7 || done) return; if (k === 'down') { if (Math.hypot(d.x - A.x, d.y - A.y) < 40) { drawing = true; path = [{ x: A.x, y: A.y }]; } return; } if (k === 'move' && drawing) { const l = path[path.length - 1]; if (Math.hypot(d.x - l.x, d.y - l.y) < 6) return; path.push({ x: d.x, y: d.y });
        if (people.some(p => Math.hypot(p.x - d.x, p.y + Math.sin(p.ph) * 3 - d.y) < p.r + 6)) { drawing = false; hit = .5; path = []; left = Math.max(0, left - 2); tone(150, .25); return; }
        if (Math.hypot(d.x - B.x, d.y - B.y) < 26) { drawing = false; done = 1.4; score += 50 + Math.round(left) * 2; tone(990, .4); burstAt(B.x, B.y); setTimeout(() => { if (!over) deal(); }, 1400); } return; }
      if (k === 'up') { if (drawing && !done) { drawing = false; path = []; } } },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); hit = Math.max(0, hit - dt); done = Math.max(0, done - dt); people.forEach(p => p.ph += dt * 2); if (ban < .7 && !done) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'MULTITUD ' + round, 16, 27); lab(c, th, 'Arrastrá desde la mujer hasta el manto sin tocar a nadie', GW / 2, 72, 'center');
      c.fillStyle = th.hx ? 'rgba(233,195,122,.25)' : 'rgba(255,214,120,.45)'; c.beginPath(); c.arc(B.x, B.y, 26 + Math.sin(t * 4) * 3, 0, 7); c.fill(); c.fillStyle = '#E8DDC6'; c.beginPath(); c.moveTo(B.x - 14, B.y - 10); c.lineTo(B.x + 14, B.y - 10); c.lineTo(B.x + 18, B.y + 14); c.lineTo(B.x - 18, B.y + 14); c.fill(); c.fillStyle = '#3E5A9A'; c.fillRect(B.x - 18, B.y + 8, 36, 4);
      people.forEach((p, i) => { const y = p.y + Math.sin(p.ph) * 3; c.fillStyle = ['#C9876A', '#7E9BD0', '#9AB072', '#B08CC9', '#D3A35E'][i % 5]; c.beginPath(); c.arc(p.x, y, p.r, 0, 7); c.fill(); c.fillStyle = '#E6B691'; c.beginPath(); c.arc(p.x, y - p.r * .5, p.r * .42, 0, 7); c.fill(); });
      c.fillStyle = '#9A5A6A'; c.beginPath(); c.arc(A.x, A.y, 18, 0, 7); c.fill(); c.fillStyle = '#E6B691'; c.beginPath(); c.arc(A.x, A.y - 9, 8, 0, 7); c.fill();
      if (path.length > 1) { c.strokeStyle = th.hx ? '#E9C37A' : '#FF9636'; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); path.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); }
      if (hit > 0) { c.fillStyle = `rgba(239,111,97,${hit * .5})`; c.fillRect(0, 0, GW, GH); }
      banner(c, th, done ? '¡Tu fe te ha sanado!' : 'Multitud ' + round, done || ban); } };
}
// 5. Bartimeo ve (adiviná la imagen mientras se aclara)
const REVEAL_K = [['star', 'Estrella'], ['dove', 'Paloma'], ['lamb', 'Cordero'], ['sheep', 'Oveja'], ['lantern', 'Lámpara'], ['scroll', 'Rollo'], ['fish', 'Pescado'], ['bread', 'Pan'], ['honey', 'Panal'], ['gift', 'Cofre'], ['plank', 'Tabla'], ['bee', 'Abeja']];
function Reveal(th, f) {
  const off = document.createElement('canvas'), sm = document.createElement('canvas'); off.width = off.height = 200; let item = null, opts = [], clear = 0, score = 0, lives = 3+pazNew(), over = false, round = 0, fb = '', fT = 0, lock = false; const order = shuffle(REVEAL_K.slice());
  function deal() { item = order[round % order.length]; round++; clear = 0; lock = false; const o = new Set([item[1]]); while (o.size < 4) o.add(REVEAL_K[Math.floor(Math.random() * REVEAL_K.length)][1]); opts = shuffle([...o]); const x = off.getContext('2d'); x.clearRect(0, 0, 200, 200); x.fillStyle = th.hx ? '#F1D7A2' : '#FFF8E8'; x.fillRect(0, 0, 200, 200); x.save(); x.translate(100, 100); x.scale(4, 4); DRAW[item[0]](x, 0, 0, 0, 1); x.restore(); }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { return [0, 1, 2, 3].flatMap((i, j) => MN_P(190, 398 + i * 34, j ? .28 : .6)); },
    input(k, d) { if (over || k !== 'tap' || lock) return; const i = Math.floor((d.y - 380) / 34); if (i < 0 || i > 3 || d.x < 30 || d.x > GW - 30) return; lock = true;
      if (opts[i] === item[1]) { const pts = Math.round(20 + (1 - clear) * 60); score += pts; fb = '¡Ahora veo! +' + pts; tone(880, .3); } else { lives-=pazHit(); fb = 'Era: ' + item[1]; tone(170, .3); if (lives <= 0) { over = true; return; } } clear = 1; fT = 1; setTimeout(() => { if (!over) deal(); }, 1000); },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (!lock) { clear = Math.min(1, clear + dt * .12 * f); if (clear >= 1) { lock = true; lives-=pazHit(); fb = 'Era: ' + item[1]; fT = 1; tone(170, .3); if (lives <= 0) { over = true; return; } setTimeout(() => { if (!over) deal(); }, 1000); } } },
    draw(c, t) { skyBg(c, th, t); hearts(c, lives, 3); lab(c, th, 'IMAGEN ' + round, GW - 16, 27, 'right'); lab(c, th, '¿Qué es? Cuanto antes lo adivines, más puntos', GW / 2, 64, 'center');
      const res = Math.max(4, Math.round(4 + clear * clear * 196)); sm.width = sm.height = res; const sx = sm.getContext('2d'); sx.imageSmoothingEnabled = true; sx.drawImage(off, 0, 0, res, res); c.save(); c.imageSmoothingEnabled = clear > .95; rr(c, 60, 90, 240, 240, 24); c.clip(); c.drawImage(sm, 60, 90, 240, 240); c.restore(); c.imageSmoothingEnabled = true; c.strokeStyle = INK(th); c.lineWidth = 2; rr(c, 60, 90, 240, 240, 24); c.stroke();
      opts.forEach((o, i) => { c.fillStyle = th.hx ? '#2A2418' : '#FFFFFF'; rr(c, 30, 380 + i * 34, GW - 60, 30, 12); c.fill(); c.fillStyle = INK(th); c.font = '800 15px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(o, GW / 2, 400 + i * 34); c.textAlign = 'left'; });
      if (fT > 0) banner(c, th, fb, fT * 1.5); } };
}
// 6. Caminar sobre el agua (saltá las olas con la mirada en Jesús)
function Hop(th, f) {
  let y = 0, vy = 0, waves = [], sp = 1, dist = 0, goal = 600, faith = 3, score = 0, over = false, tt = 0, hit = 0, round = 1, ban = 1.2; const GY = 400;
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; sp = 9; waves = [{ x: 290, h: 32 }, { x: 470, h: 36 }]; const [a, b] = waves, J = w => [['espera', () => w.x < 152, 3], ['baja'], ['espera', .12], ['sube']]; return [['va', 230, 250, .5], ...J(a), ['espera', .2], ...J(b), ['espera', .7]]; },
    input(k) { if (over || ban > .6) return; if ((k === 'tap' || k === 'up') && y <= 0) { vy = 520; tone(520, .06); } },
    update(dt) { if (over) return; tt += dt; ban = Math.max(0, ban - dt); hit = Math.max(0, hit - dt); if (ban > .6) return; const v = (150 + round * 22) * f; dist += v * dt * .2; vy -= 1300 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = 0;
      sp -= dt; if (sp <= 0) { sp = (.9 + Math.random() * 1.1) / f; waves.push({ x: GW + 30, h: 22 + Math.random() * 26 }); } waves.forEach(w => w.x -= v * dt);
      waves.forEach(w => { if (!w.hit && Math.abs(w.x - 90) < 20 && y < w.h - 4) { w.hit = true; faith--; hit = .6; tone(150, .3); if (faith <= 0) over = true; } }); waves = waves.filter(w => w.x > -40);
      score = Math.floor(dist / 4) + (round - 1) * 80; if (dist >= goal) { round++; goal = dist + 600 + round * 60; faith = Math.min(3, faith + 1); ban = 1.4; score += 80; burstAt(GW - 60, GY - 60); tone(990, .4); } },
    draw(c, t) { skyBg(c, th, t); const sea = c.createLinearGradient(0, GY, 0, GH); sea.addColorStop(0, th.hx ? '#1E3E48' : '#5FB4E6'); sea.addColorStop(1, th.hx ? '#0C1C22' : '#2E6E9A'); c.fillStyle = sea; c.fillRect(0, GY, GW, GH - GY);
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= GW; x += 8) c.lineTo(x, GY + Math.sin(x * .06 + t * 3) * 3); c.stroke();
      const jx = GW - 50 + Math.sin(t) * 4; c.fillStyle = 'rgba(255,240,190,.55)'; c.beginPath(); c.arc(jx, GY - 40, 34, 0, 7); c.fill(); c.fillStyle = '#FFF8E2'; c.beginPath(); c.ellipse(jx, GY - 30, 9, 22, 0, 0, 7); c.fill(); c.beginPath(); c.arc(jx, GY - 58, 7, 0, 7); c.fill();
      waves.forEach(w => { c.fillStyle = th.hx ? '#2E5C6A' : '#3E86B8'; c.beginPath(); c.moveTo(w.x - 24, GY + 2); c.quadraticCurveTo(w.x - 6, GY - w.h * 1.4, w.x + 10, GY - w.h); c.quadraticCurveTo(w.x + 4, GY - w.h * .4, w.x + 24, GY + 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(w.x + 8, GY - w.h + 2, 4, 0, 7); c.fill(); });
      c.save(); c.translate(90, GY - y); if (hit > 0) c.rotate(Math.sin(hit * 40) * .15); c.fillStyle = '#6E8A9A'; c.beginPath(); c.ellipse(0, -22, 10, 20, 0, 0, 7); c.fill(); c.fillStyle = '#E6B691'; c.beginPath(); c.arc(0, -46, 8, 0, 7); c.fill(); c.restore();
      for (let i = 0; i < 3; i++) { c.fillStyle = i < faith ? '#FFC94A' : 'rgba(127,127,127,.3)'; c.beginPath(); c.arc(24 + i * 22, 28, 7, 0, 7); c.fill(); } lab(c, th, 'FE', 90, 32);
      c.fillStyle = th.hx ? 'rgba(233,195,122,.25)' : 'rgba(255,255,255,.5)'; rr(c, 120, 22, GW - 140, 8, 4); c.fill(); c.fillStyle = th.hx ? '#E9C37A' : '#FF9636'; rr(c, 120, 22, Math.max(8, (GW - 140) * Math.min(1, dist / goal)), 8, 4); c.fill();
      lab(c, th, 'Tocá para saltar las olas · mirá a Jesús', GW / 2, GH - 18, 'center'); banner(c, th, round > 1 ? '¡Seguí caminando!' : 'Vení', ban); } };
}
// 7. Clasificá (izquierda o derecha)
const SORT_SETS = [
  { a: 'Sanó a alguien', b: 'Poder sobre la naturaleza', items: [['Bartimeo ve otra vez', 'a'], ['Calma la tormenta', 'b'], ['El paralítico camina', 'a'], ['Camina sobre el agua', 'b'], ['La mujer que tocó su manto', 'a'], ['Multiplica panes y pescados', 'b'], ['La suegra de Pedro', 'a'], ['La pesca milagrosa', 'b']] },
  { a: 'Pasó en el agua', b: 'Pasó en tierra', items: [['Pedro camina hacia Jesús', 'a'], ['El techo abierto en Capernaúm', 'b'], ['La tormenta se calma', 'a'], ['Comen cinco mil personas', 'b'], ['Las redes se llenan', 'a'], ['Bartimeo junto al camino', 'b'], ['Jesús duerme en la barca', 'a'], ['La hija de Jairo', 'b']] },
  { a: 'Con una palabra', b: 'Tomando de la mano o tocando', items: [['La tormenta se calma', 'a'], ['El paralítico se levanta', 'a'], ['Bartimeo recupera la vista', 'a'], ['El siervo del oficial romano', 'a'], ['La hija de Jairo', 'b'], ['La suegra de Pedro', 'b'], ['El leproso queda limpio', 'b'], ['Pedro, que se hundía', 'b']] }
];
function Sort(th, f) {
  let set = null, queue = [], cur = null, cx = GW / 2, fly = 0, flyTo = 0, score = 0, streak = 0, over = false, left = 0, full = 0, round = 0, ban = 0, fb = '', fT = 0, lives = th.hx ? 3 : 5; /* con errores contados: tocar al azar ya no suma sin fin */ const order = shuffle([0, 1, 2]);
  function deal() { set = SORT_SETS[order[round % 3]]; round++; queue = shuffle(set.items.slice()); next(); const add = 28 / f; left = round === 1 ? add : left + add; full = Math.max(full, left); ban = 1.3; }
  function next() { cur = queue.shift() || null; cx = GW / 2; fly = 0; if (!cur) setTimeout(() => { if (!over) deal(); }, 600); }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { ban = 0; return [...MN_P(92, 430), ...MN_P(272, 430), ...MN_P(92, 430), ...MN_P(272, 430)]; },
    input(k, d) { if (over || ban > .7 || !cur || fly) return; let s = null; if (k === 'tap') s = d.x < GW / 2 ? 'a' : 'b'; if (k === 'left') s = 'a'; if (k === 'right') s = 'b'; if (!s) return;
      if (s === cur[1]) { streak++; score += 15 + streak * 3; fb = '¡Bien!'; tone(600 + streak * 30, .1); } else { streak = 0; left = Math.max(0, left - 3); lives--; fb = 'Era: ' + (cur[1] === 'a' ? set.a : set.b); tone(170, .25); if (lives <= 0) { fT = 1.2; setTimeout(() => { over = true; }, 900); } } fT = Math.max(fT, .7); fly = .35; flyTo = s === 'a' ? -1 : 1; },
    update(dt) { if (over) return; ban = Math.max(0, ban - dt); fT = Math.max(0, fT - dt); if (fly) { fly = Math.max(0, fly - dt); cx += flyTo * 900 * dt; if (!fly) next(); } if (ban < .7) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'RONDA ' + round + ' · ' + '♥'.repeat(Math.max(0, lives)) + (streak > 2 ? ' · RACHA ' + streak : ''), 16, 27);
      [[set.a, 16], [set.b, GW / 2 + 6]].forEach(([s, x]) => { c.fillStyle = th.hx ? 'rgba(233,195,122,.18)' : 'rgba(255,255,255,.6)'; rr(c, x, 380, GW / 2 - 22, 100, 18); c.fill(); c.fillStyle = INK(th); c.font = '900 13px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(s, x + (GW / 2 - 22) / 2, 436); c.textAlign = 'left'; });
      if (cur) { c.fillStyle = th.hx ? '#2A2418' : '#FFFFFF'; rr(c, cx - 140, 180, 280, 110, 20); c.fill(); c.strokeStyle = th.hx ? '#E9C37A' : '#FF9636'; c.lineWidth = 2; c.stroke(); c.fillStyle = INK(th); c.font = '800 17px Nunito,sans-serif'; c.textAlign = 'center'; const w = cur[0].split(' '); let l1 = '', l2 = ''; w.forEach(x => { if ((l1 + ' ' + x).trim().length <= 22 && !l2) l1 = (l1 + ' ' + x).trim(); else l2 = (l2 + ' ' + x).trim(); }); c.fillText(l1, cx, l2 ? 228 : 240); if (l2) c.fillText(l2, cx, 252); c.textAlign = 'left'; }
      lab(c, th, 'Tocá a la izquierda o a la derecha', GW / 2, GH - 18, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.5); else banner(c, th, 'Ronda ' + round, ban); } };
}

/* ===== juegos de las parábolas: sembrar, buscar la oveja, ser prójimo, volver a casa, la perla, la roca y adivinar ===== */
// 1. Sembrador (arrastrá y soltá para tirar la semilla en la tierra fértil)
function Sow(th, f) {
  const zones = [['El camino', '#C9B48A', 0], ['Entre piedras', '#8C8374', 0], ['Entre espinos', '#6E7A4A', 0], ['Tierra fértil', '#6B4A2C', 1]];
  let seeds = [], aim = null, score = 0, left = 50 / f, full = 50 / f, over = false, order = [], grow = [], wind = 0, tt = 0, fb = '', fT = 0;
  function layout() { order = shuffle([0, 1, 2, 3]); }
  layout();
  const zy = 140, zh = 60, zoneAt = y => { const i = Math.floor((y - zy) / zh); return i >= 0 && i < 4 ? order[i] : -1; };
  return { get score() { return score }, get over() { return over },
    demo() { order = [0, 1, 2, 3]; return [['va', 180, 406, .6], ['baja'], ['espera', .2], ['va', 180, 514, .9], ['espera', .25], ['sube'], ['aparta', 250, 450, .4], ['espera', .9]]; },
    input(k, d) { if (over) return; if (k === 'down' && d.y > 400) aim = { x0: d.x, y0: d.y, x: d.x, y: d.y }; if (k === 'move' && aim) { aim.x = d.x; aim.y = d.y; } if (k === 'up' && aim) { const dx = aim.x0 - aim.x, dy = aim.y0 - aim.y; if (Math.hypot(dx, dy) > 14) { seeds.push({ x: 180, y: 470, vx: dx * 2.4 + wind * 20, vy: dy * 2.4, t: 0 }); tone(420, .05); } aim = null; } },
    update(dt) { if (over) return; tt += dt; fT = Math.max(0, fT - dt); left -= dt; if (left <= 0) { left = 0; over = true; } wind = Math.sin(tt * .7) * 1.6;
      seeds.forEach(s => { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 220 * dt; s.vx *= .995; if (s.t > .55 && !s.done) { s.done = true; const z = zoneAt(s.y); if (z === 3) { score += 25; grow.push({ x: s.x, y: s.y, g: 0 }); fb = '¡Buena tierra!'; tone(700, .15); burstAt(s.x, s.y); } else if (z >= 0) { fb = zones[z][0]; tone(200, .15); } fT = .6; } });
      seeds = seeds.filter(s => !s.done); grow.forEach(g => g.g = Math.min(1, g.g + dt * .8)); if (grow.length > 18) { order = shuffle(order); grow = []; score += 40; fb = '¡Cosecha! Nuevo campo'; fT = 1; left += 10 / f; full = Math.max(full, left); } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'VIENTO ' + (wind > 0 ? '→' : '←'), 16, 27);
      order.forEach((z, i) => { const [n, col] = zones[z]; c.fillStyle = col; c.fillRect(0, zy + i * zh, GW, zh); c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '800 12px Nunito,sans-serif'; c.fillText(n, 10, zy + i * zh + 18);
        if (z === 1) for (let k = 0; k < 9; k++) { c.fillStyle = '#6E665A'; c.beginPath(); c.ellipse(30 + k * 40, zy + i * zh + 36, 12, 8, 0, 0, 7); c.fill(); } if (z === 2) for (let k = 0; k < 10; k++) { c.strokeStyle = '#3E4A22'; c.lineWidth = 2; c.beginPath(); c.moveTo(20 + k * 36, zy + i * zh + 52); c.lineTo(26 + k * 36, zy + i * zh + 30); c.lineTo(32 + k * 36, zy + i * zh + 52); c.stroke(); } });
      grow.forEach(g => { c.strokeStyle = '#7AA84A'; c.lineWidth = 2; c.beginPath(); c.moveTo(g.x, g.y + 10); c.lineTo(g.x, g.y + 10 - 22 * g.g); c.stroke(); c.fillStyle = '#E6C46A'; c.beginPath(); c.ellipse(g.x, g.y + 8 - 22 * g.g, 3, 6 * g.g, 0, 0, 7); c.fill(); });
      seeds.forEach(s => { c.fillStyle = '#F3E3B0'; c.beginPath(); c.arc(s.x, s.y, 4, 0, 7); c.fill(); });
      c.fillStyle = th.hx ? '#3A2E20' : '#E9D7B4'; c.fillRect(0, 400, GW, GH - 400); c.fillStyle = '#B89A5E'; c.beginPath(); c.arc(180, 470, 22, 0, 7); c.fill(); c.fillStyle = '#F3E3B0'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(172 + (k % 3) * 8, 464 + Math.floor(k / 3) * 8, 3, 0, 7); c.fill(); }
      if (aim) { c.strokeStyle = th.hx ? '#E9C37A' : '#FF9636'; c.lineWidth = 3; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(180, 470); c.lineTo(180 + (aim.x0 - aim.x) * 1.4, 470 + (aim.y0 - aim.y) * 1.4); c.stroke(); c.setLineDash([]); }
      lab(c, th, 'Arrastrá hacia abajo y soltá para tirar la semilla', GW / 2, GH - 14, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.6); } };
}
// 2. La oveja perdida (frío o caliente)
function HotCold(th, f) {
  const N = 7, S = 44, ox = (GW - N * S) / 2, oy = 130; let sheep = null, tried = [], tries = 0, score = 0, over = false, round = 0, left = 0, full = 0, found = 0, fb = '', fT = 0;
  function deal() { round++; sheep = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; tried = []; tries = 0; found = 0; const add = 22 / f; left = round === 1 ? add + 6 : left + add; full = Math.max(full, left); }
  deal();
  const heat = (x, y) => Math.abs(x - sheep[0]) + Math.abs(y - sheep[1]);
  return { get score() { return score }, get over() { return over },
    demo() { sheep = [4, 3]; const P = (x, y) => MN_T(ox + (x + .5) * S, oy + (y + .5) * S, .45, .3); return [...P(1, 5), ...P(3, 4), ...P(4, 3), ['espera', .5]]; },
    input(k, d) { if (over || k !== 'tap' || found) return; const x = Math.floor((d.x - ox) / S), y = Math.floor((d.y - oy) / S); if (x < 0 || y < 0 || x >= N || y >= N || tried.some(q => q[0] === x && q[1] === y)) return; tries++; const h = heat(x, y); tried.push([x, y, h]);
      if (h === 0) { found = 1.5; score += Math.max(20, 120 - tries * 10); fb = '¡La encontraste!'; tone(990, .45); burstAt(ox + x * S + S / 2, oy + y * S + S / 2); setTimeout(() => { if (!over) deal(); }, 1500); } else { fb = h <= 1 ? '¡Muy caliente!' : h <= 2 ? 'Caliente' : h <= 4 ? 'Tibio' : 'Frío'; tone(200 + (8 - h) * 60, .1); } fT = .8; },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (!found) left -= dt; else found = Math.max(0, found - dt); if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'OVEJA ' + round, 16, 27); lab(c, th, 'Intentos: ' + tries, GW / 2, oy + N * S + 52, 'center'); lab(c, th, 'Tocá un arbusto. Te digo si estás frío o caliente', GW / 2, 110, 'center');
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const cx = ox + x * S + S / 2, cy = oy + y * S + S / 2, q = tried.find(q => q[0] === x && q[1] === y);
        if (q) { const h = q[2], col = h === 0 ? '#FFE79A' : h <= 1 ? '#EF6F61' : h <= 2 ? '#F2A93B' : h <= 4 ? '#E6D27A' : '#7FB7F5'; c.fillStyle = col; rr(c, cx - S / 2 + 3, cy - S / 2 + 3, S - 6, S - 6, 10); c.fill(); if (h === 0) DRAW.sheep(c, cx, cy + 4, t); }
        else { c.fillStyle = th.hx ? '#2E4A28' : '#6DB862'; c.beginPath(); c.arc(cx - 6, cy + 2, 11, 0, 7); c.arc(cx + 6, cy + 2, 11, 0, 7); c.arc(cx, cy - 6, 12, 0, 7); c.fill(); } }
      lab(c, th, '🔵 frío · 🟡 tibio · 🟠 caliente · 🔴 muy caliente', GW / 2, oy + N * S + 30, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.6); } };
}
// 3. Ser un buen prójimo (elegí la respuesta con amor, rápido)
const KIND_Q = [
  ['Un compañero se cae en el recreo y todos se ríen.', 'Lo ayudás a levantarse', 'Te reís con los demás'],
  ['Hay un chico nuevo que no conoce a nadie.', 'Lo invitás a jugar', 'Esperás a que se arregle solo'],
  ['Tu hermano rompió sin querer algo tuyo.', 'Lo perdonás', 'Le gritás y le rompés algo suyo'],
  ['Una vecina mayor carga bolsas pesadas.', 'Te ofrecés a ayudarla', 'Mirás para otro lado'],
  ['Alguien del grupo está triste y callado.', 'Le preguntás cómo está', 'Hablás de él a sus espaldas'],
  ['Encontrás una billetera en la vereda.', 'Buscás a su dueño', 'Te quedás con la plata'],
  ['Un compañero no entiende la tarea.', 'Le explicás con paciencia', 'Le decís que es un tonto'],
  ['Te enterás de que un amigo no tiene para la merienda.', 'Compartís la tuya', 'No es tu problema'],
  ['Alguien piensa distinto que vos y lo atacan en el chat.', 'Lo defendés con respeto', 'Te sumás a las burlas'],
  ['Tu mamá llega cansada del trabajo.', 'Ayudás a poner la mesa', 'Seguís con el celular'],
  ['Un chico del barrio está solo en su cumpleaños.', 'Lo saludás y lo acompañás', 'Pasás de largo, como el sacerdote']];
function Kind(th, f) {
  let q = null, sideGood = 0, tq = 0, score = 0, streak = 0, lives = 3+pazNew(), over = false, n = 0, fb = '', fT = 0, lock = false; const order = shuffle(KIND_Q.slice());
  function deal() { q = order[n % order.length]; n++; sideGood = Math.random() < .5 ? 0 : 1; tq = Math.max(3, 7 - n * .25) / f; lock = false; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { return [...MN_P(95, 400), ...MN_P(268, 400), ...MN_P(95, 400), ...MN_P(268, 400)]; },
    input(k, d) { if (over || k !== 'tap' || lock) return; if (d.y < 330 || d.y > 470) return; const s = d.x < GW / 2 ? 0 : 1; lock = true;
      if (s === sideGood) { streak++; score += 15 + streak * 3 + Math.round(tq * 3); fb = '¡Eso es ser prójimo!'; tone(700 + streak * 25, .12); } else { streak = 0; lives-=pazHit(); fb = 'Así pasaron de largo…'; tone(170, .3); if (lives <= 0) { over = true; return; } } fT = .9; setTimeout(() => { if (!over) deal(); }, 900); },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (!lock) { tq -= dt; if (tq <= 0) { lock = true; lives-=pazHit(); streak = 0; fb = '¡Se te pasó el tiempo!'; fT = .9; tone(170, .3); if (lives <= 0) { over = true; return; } setTimeout(() => { if (!over) deal(); }, 900); } } },
    draw(c, t) { skyBg(c, th, t); hearts(c, lives, 3); lab(c, th, 'SITUACIÓN ' + n + (streak > 1 ? ' · RACHA ' + streak : ''), GW - 16, 27, 'right');
      card(c, th, 16, 90, GW - 32, 200); c.fillStyle = INK(th); c.font = '800 17px Nunito,sans-serif'; c.textAlign = 'center'; const w = q[0].split(' '); let lines = [''], L = 0; w.forEach(x => { if ((lines[L] + ' ' + x).trim().length > 28) { L++; lines[L] = ''; } lines[L] = (lines[L] + ' ' + x).trim(); }); lines.forEach((l, i) => c.fillText(l, GW / 2, 160 + i * 24 - (lines.length - 1) * 12)); c.textAlign = 'left';
      c.fillStyle = th.hx ? 'rgba(233,195,122,.3)' : 'rgba(34,64,127,.15)'; rr(c, 30, 300, (GW - 60) * Math.max(0, tq) / 7 * f, 8, 4); c.fill();
      [0, 1].forEach(s => { const txt = s === sideGood ? q[1] : q[2], x = s ? GW / 2 + 6 : 16, w2 = GW / 2 - 22; c.fillStyle = th.hx ? '#2A2418' : '#FFFFFF'; rr(c, x, 330, w2, 140, 18); c.fill(); c.fillStyle = INK(th); c.font = '800 14px Nunito,sans-serif'; c.textAlign = 'center'; const ww = txt.split(' '); let l1 = [''], k2 = 0; ww.forEach(y => { if ((l1[k2] + ' ' + y).trim().length > 15) { k2++; l1[k2] = ''; } l1[k2] = (l1[k2] + ' ' + y).trim(); }); l1.forEach((l, i) => c.fillText(l, x + w2 / 2, 400 + i * 18 - (l1.length - 1) * 9)); c.textAlign = 'left'; });
      lab(c, th, 'Sé un buen prójimo · Lucas 10:36-37', GW / 2, GH - 14, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.6); } };
}
// 4. El camino a casa (girá las piezas hasta armar la imagen)
function Rotate(th, f) {
  const N = 3, S = 100, ox = (GW - N * S) / 2, oy = 120, img = document.createElement('canvas'); img.width = img.height = 300; let rot = [], score = 0, over = false, round = 0, left = 0, full = 0, done = 0, moves = 0;
  function paint(k) { const x = img.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 300); const skies = [['#F7B99A', '#FFE6CF'], ['#86C1F4', '#EAF5FF'], ['#8C8FDB', '#FFC59C']][k % 3]; g.addColorStop(0, skies[0]); g.addColorStop(1, skies[1]); x.fillStyle = g; x.fillRect(0, 0, 300, 300); x.fillStyle = '#FFD25E'; x.beginPath(); x.arc(240, 60, 26, 0, 7); x.fill(); x.fillStyle = '#9AB072'; x.beginPath(); x.moveTo(0, 200); x.quadraticCurveTo(150, 150, 300, 210); x.lineTo(300, 300); x.lineTo(0, 300); x.fill(); x.fillStyle = '#E9D7B4'; x.fillRect(30, 140, 70, 60); x.fillStyle = '#B88A55'; x.beginPath(); x.moveTo(20, 140); x.lineTo(65, 108); x.lineTo(110, 140); x.fill(); x.fillStyle = '#6B4A2C'; x.fillRect(55, 170, 18, 30);
    x.strokeStyle = '#C9A877'; x.lineWidth = 14; x.beginPath(); x.moveTo(110, 300); x.quadraticCurveTo(160, 240, 150, 200); x.stroke(); const fig = (fx, fy, col, sc) => { x.fillStyle = col; x.beginPath(); x.ellipse(fx, fy, 12 * sc, 26 * sc, 0, 0, 7); x.fill(); x.fillStyle = '#E6B691'; x.beginPath(); x.arc(fx, fy - 30 * sc, 9 * sc, 0, 7); x.fill(); }; fig(150, 210, '#8A6A9A', 1.1); fig(172, 214, '#9A7A5A', 1); x.strokeStyle = '#8A6A9A'; x.lineWidth = 6; x.beginPath(); x.moveTo(158, 200); x.lineTo(176, 196); x.stroke(); }
  function deal() { round++; done = 0; moves = 0; paint(round); rot = Array.from({ length: N * N }, () => 1 + Math.floor(Math.random() * 3)); const add = 24 / f; left = round === 1 ? add : left + add; full = Math.max(full, left); }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { rot.fill(0); rot[4] = 2; return [...MN_T(ox + 1.5 * S, oy + 1.5 * S, .6), ['espera', .2], ...MN_T(ox + 1.5 * S, oy + 1.5 * S, .15), ['espera', .6]]; },
    input(k, d) { if (over || k !== 'tap' || done) return; const x = Math.floor((d.x - ox) / S), y = Math.floor((d.y - oy) / S); if (x < 0 || y < 0 || x >= N || y >= N) return; rot[y * N + x] = (rot[y * N + x] + 1) % 4; moves++; tone(480, .05);
      if (rot.every(r => r === 0)) { done = 1.6; score += 50 + Math.round(left) * 2; tone(990, .45); burstAt(GW / 2, oy + 150); setTimeout(() => { if (!over) deal(); }, 1600); } },
    update(dt) { if (over) return; done = Math.max(0, done - dt); if (!done) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'IMAGEN ' + round, 16, 27); lab(c, th, 'Tocá cada pieza para girarla y armá el reencuentro', GW / 2, 100, 'center');
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { c.save(); c.translate(ox + x * S + S / 2, oy + y * S + S / 2); c.rotate(rot[y * N + x] * Math.PI / 2); c.drawImage(img, x * 100, y * 100, 100, 100, -S / 2 + 1, -S / 2 + 1, S - 2, S - 2); c.restore(); }
      c.strokeStyle = INK(th); c.lineWidth = 2; c.strokeRect(ox, oy, N * S, N * S); lab(c, th, 'Lucas 15:20', GW / 2, oy + N * S + 26, 'center'); banner(c, th, done ? '¡El padre corrió a abrazarlo!' : 'Imagen ' + round, done); } };
}
// 5. La perla de gran valor (encontrá la perla que pesa distinto con la balanza)
function Scale(th, f) {
  let N = 6, real = 0, L = [], R = [], weigh = null, uses = 0, maxU = 2, score = 0, over = false, round = 0, fb = '', fT = 0, guess = false, left = 0, full = 0;
  function deal() { round++; N = round > 2 ? 9 : 6; maxU = round > 2 ? 2 : 2; real = Math.floor(Math.random() * N); L = []; R = []; weigh = null; uses = 0; guess = false; const add = 30 / f; left = round === 1 ? add : left + add; full = Math.max(full, left); }
  deal();
  const pos = i => ({ x: 40 + (i % 5) * 70, y: 400 + Math.floor(i / 5) * 56 });
  return { get score() { return score }, get over() { return over },
    demo() { real = 0; const A = pos(0), B = pos(1); return [...MN_T(A.x, A.y, .5), ...MN_T(B.x, B.y, .35), ...MN_T(95, 358, .5), ['espera', .6], ...MN_P(268, 358)]; },
    input(k, d) { if (over || k !== 'tap') return; for (let i = 0; i < N; i++) { const p = pos(i); if (Math.hypot(d.x - p.x, d.y - p.y) < 24) {
          if (guess) { if (i === real) { score += 60 + (maxU - uses) * 20; fb = '¡La perla de gran valor!'; tone(990, .45); burstAt(p.x, p.y); } else { left = Math.max(0, left - 8); fb = 'Esa no era…'; tone(170, .3); } fT = 1.2; setTimeout(() => { if (!over) deal(); }, 1200); return; }
          if (L.includes(i)) L = L.filter(x => x !== i); else if (R.includes(i)) R = R.filter(x => x !== i); else if (L.length <= R.length) L.push(i); else R.push(i); weigh = null; tone(520, .04); return; } }
      if (d.y > 330 && d.y < 380) { if (d.x < GW / 2) { if (uses >= maxU || !L.length || L.length !== R.length) { fb = L.length !== R.length ? 'Poné la misma cantidad de cada lado' : 'No quedan pesadas'; fT = 1; return; } uses++; const wl = L.includes(real) ? 1 : 0, wr = R.includes(real) ? 1 : 0; weigh = wl - wr; tone(600, .1); } else { guess = true; fb = 'Tocá la perla que elegís'; fT = 1; } } },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'PESADAS ' + uses + '/' + maxU, 16, 27); lab(c, th, 'Una perla pesa más. Usá la balanza para descubrirla', GW / 2, 70, 'center');
      const tilt = weigh == null ? 0 : weigh > 0 ? .18 : weigh < 0 ? -.18 : 0; c.save(); c.translate(GW / 2, 160); c.fillStyle = INK(th); c.fillRect(-4, 0, 8, 120); c.rotate(tilt); c.fillRect(-120, -4, 240, 8); [-1, 1].forEach(s => { c.strokeStyle = INK(th); c.lineWidth = 2; c.beginPath(); c.moveTo(s * 110, 0); c.lineTo(s * 110 - 30, 60); c.moveTo(s * 110, 0); c.lineTo(s * 110 + 30, 60); c.stroke(); c.fillStyle = th.hx ? '#8A6A44' : '#C9A04A'; c.beginPath(); c.ellipse(s * 110, 62, 40, 10, 0, 0, 7); c.fill(); }); c.restore();
      const plate = (arr, s) => arr.forEach((i, k) => { c.fillStyle = '#F4F0E8'; c.beginPath(); c.arc(GW / 2 + s * 110 - 24 + (k % 4) * 16, 210 + tilt * s * 110 * .9 - Math.floor(k / 4) * 14, 8, 0, 7); c.fill(); }); plate(L, -1); plate(R, 1);
      for (let i = 0; i < N; i++) { if (L.includes(i) || R.includes(i)) continue; const p = pos(i); const g = c.createRadialGradient(p.x - 6, p.y - 6, 2, p.x, p.y, 20); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#D8D0C4'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 18, 0, 7); c.fill(); c.fillStyle = INK(th); c.font = '800 11px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(i + 1, p.x, p.y + 4); c.textAlign = 'left'; }
      [['Pesar', 16], [guess ? 'Elegí una perla' : 'Ya sé cuál es', GW / 2 + 6]].forEach(([s, x]) => { c.fillStyle = th.hx ? '#2A2418' : '#FFFFFF'; rr(c, x, 334, GW / 2 - 22, 42, 14); c.fill(); c.fillStyle = INK(th); c.font = '900 14px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(s, x + (GW / 2 - 22) / 2, 361); c.textAlign = 'left'; });
      lab(c, th, 'Tocá perlas para ponerlas en la balanza', GW / 2, GH - 14, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}
// 6. La casa sobre la roca (encastrá bloques y completá filas)
function Blocks(th, f) {
  const C = 8, R = 12, S = 30, ox = (GW - C * S) / 2, oy = 70, SH = [[[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0]], [[1, 0], [0, 1], [1, 1], [2, 1]]];
  let grid = Array(C * R).fill(0), pc = null, px = 0, py = 0, drop = 0, score = 0, over = false, lines = 0, rain = 0, fb = '', fT = 0;
  const fits = (sh, x, y) => sh.every(([a, b]) => { const X = x + a, Y = y + b; return X >= 0 && X < C && Y < R && (Y < 0 || !grid[Y * C + X]); });
  function spawn() { pc = SH[Math.floor(Math.random() * SH.length)].map(p => p.slice()); px = Math.floor(C / 2) - 1; py = -1; if (!fits(pc, px, py + 1)) over = true; }
  spawn();
  return { get score() { return score }, get over() { return over },
    demo() { grid.fill(0); for (let x = 0; x < 6; x++) grid[(R - 1) * C + x] = 1 + x % 3; [0, 1, 4].forEach(x => { grid[(R - 2) * C + x] = 2; }); pc = [[0, 0], [1, 0]]; px = 3; py = 2; drop = 0; return [...MN_T(312, 280, .55, .15), ...MN_T(312, 280, .08, .15), ...MN_T(312, 280, .08, .2), ...MN_T(190, 440, .5), ['espera', .5]]; },
    input(k, d) { if (over || !pc) return; let a = k; if (k === 'tap') a = d.x < GW / 3 ? 'left' : d.x > GW * 2 / 3 ? 'right' : d.y > 380 ? 'down' : 'up';
      if (a === 'left' && fits(pc, px - 1, py)) px--; if (a === 'right' && fits(pc, px + 1, py)) px++; if (a === 'down') { while (fits(pc, px, py + 1)) py++; drop = 1; }
      if (a === 'up') { const r = pc.map(([x, y]) => [-y, x]), mx = Math.min(...r.map(p => p[0])), my = Math.min(...r.map(p => p[1])), n = r.map(([x, y]) => [x - mx, y - my]); if (fits(n, px, py)) pc = n; } tone(420, .03); },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); rain += dt; drop += dt * (1.6 + lines * .08) * f; if (drop >= 1) { drop = 0; if (fits(pc, px, py + 1)) py++; else { pc.forEach(([a, b]) => { if (py + b >= 0) grid[(py + b) * C + px + a] = 1 + (lines % 3); }); let cl = 0; for (let y = R - 1; y >= 0; y--) { if (grid.slice(y * C, y * C + C).every(Boolean)) { grid.splice(y * C, C); grid.unshift(...Array(C).fill(0)); cl++; y++; } } if (cl) { lines += cl; score += cl * cl * 40; fb = cl > 1 ? '¡Firme sobre la roca!' : '¡Fila completa!'; fT = .8; tone(880, .3); burstAt(GW / 2, oy + R * S - 40); } else score += 2; spawn(); } } },
    draw(c, t) { skyBg(c, th, t); lab(c, th, 'FILAS ' + lines, 16, 27); lab(c, th, 'Construí sobre la roca · Mateo 7:24', GW - 16, 27, 'right');
      c.fillStyle = 'rgba(160,190,230,.35)'; for (let i = 0; i < 40; i++) { const x = (i * 53 + rain * 160) % GW, y = (i * 97 + rain * 420) % GH; c.fillRect(x, y, 1.5, 10); }
      c.fillStyle = th.hx ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.55)'; c.fillRect(ox, oy, C * S, R * S); c.fillStyle = '#8C8374'; rr(c, ox - 10, oy + R * S, C * S + 20, 26, 8); c.fill(); c.fillStyle = '#FFFFFF'; c.font = '900 11px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText('ROCA', GW / 2, oy + R * S + 17); c.textAlign = 'left';
      const cols = ['', '#C9A877', '#B88A55', '#D8C8A6']; grid.forEach((v, i) => { if (!v) return; c.fillStyle = cols[v]; rr(c, ox + (i % C) * S + 1, oy + Math.floor(i / C) * S + 1, S - 2, S - 2, 4); c.fill(); });
      if (pc) pc.forEach(([a, b]) => { if (py + b < 0) return; c.fillStyle = th.hx ? '#E9C37A' : '#FF9636'; rr(c, ox + (px + a) * S + 1, oy + (py + b) * S + 1, S - 2, S - 2, 4); c.fill(); });
      lab(c, th, '◀ mover · ⟳ girar · ▶ mover', GW / 2, GH - 14, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.6); } };
}
// 7. Adiviná la parábola (pistas con emojis)
const EMOJI_Q = [['🌱🪨🌵🌾', 'El sembrador'], ['🐑🔦9️⃣9️⃣', 'La oveja perdida'], ['🏃‍♂️🐖💔🤗🎉', 'El hijo pródigo'], ['🤕🛣️🫏🏠', 'El buen samaritano'], ['🪨🏠🌧️💪', 'La casa sobre la roca'], ['💎🛍️💰', 'La perla de gran valor'], ['🪙🧹🕯️🎉', 'La moneda perdida'], ['🌱➡️🌳🐦', 'La semilla de mostaza'], ['🍞🌾🫓', 'La levadura'], ['🗝️🏞️⛏️', 'El tesoro escondido']];
function Emoji(th, f) {
  let q = null, opts = [], score = 0, lives = 3+pazNew(), over = false, n = 0, fb = '', fT = 0, lock = false, tq = 0; const order = shuffle(EMOJI_Q.slice());
  function deal() { q = order[n % order.length]; n++; const o = new Set([q[1]]); while (o.size < 4) o.add(EMOJI_Q[Math.floor(Math.random() * EMOJI_Q.length)][1]); opts = shuffle([...o]); lock = false; tq = 9 / f; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { return [0, 1, 2, 3].flatMap((i, j) => MN_P(190, 306 + i * 54, j ? .28 : .55)); },
    input(k, d) { if (over || k !== 'tap' || lock) return; const i = Math.floor((d.y - 280) / 54); if (i < 0 || i > 3) return; lock = true;
      if (opts[i] === q[1]) { score += 20 + Math.round(tq * 4); fb = '¡Correcto!'; tone(880, .2); } else { lives-=pazHit(); fb = 'Era: ' + q[1]; tone(170, .3); if (lives <= 0) { over = true; return; } } fT = 1; setTimeout(() => { if (!over) deal(); }, 1000); },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (!lock) { tq -= dt; if (tq <= 0) { lock = true; lives-=pazHit(); fb = 'Era: ' + q[1]; fT = 1; if (lives <= 0) { over = true; return; } setTimeout(() => { if (!over) deal(); }, 1000); } } },
    draw(c, t) { skyBg(c, th, t); hearts(c, lives, 3); lab(c, th, 'PARÁBOLA ' + n, GW - 16, 27, 'right'); card(c, th, 16, 70, GW - 32, 180); c.font = '48px sans-serif'; c.textAlign = 'center'; c.fillText(q[0], GW / 2, 175); c.font = '800 13px Nunito,sans-serif'; c.fillStyle = INK(th); c.fillText('¿Qué parábola es?', GW / 2, 225); c.textAlign = 'left';
      opts.forEach((o, i) => { c.fillStyle = th.hx ? '#2A2418' : '#FFFFFF'; rr(c, 30, 280 + i * 54, GW - 60, 46, 14); c.fill(); c.fillStyle = INK(th); c.font = '800 15px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(o, GW / 2, 308 + i * 54); c.textAlign = 'left'; });
      if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}

/* ===== juegos de Jerusalén: mantos y palmas, Zaqueo, las monedas, lavar los pies, los doce, velar y adivinar ===== */
// 1. Mantos y palmas (tocá el camino justo antes de que pase el burrito)
function Pave(th, f) {
  let marks = [], dx = 0, score = 0, miss = 0, over = false, tt = 0, sp = 0, combo = 0, fb = '', fT = 0; const DY = 300;
  return { get score() { return score }, get over() { return over },
    demo() { marks = [{ x: 255, done: false }, { x: 360, done: false }]; sp = 9; const [a, b] = marks; return [...MN_T(() => a.x, DY + 16, .6), ...MN_T(() => b.x, DY + 16, .55), ['espera', .3]]; },
    input(k, d) { if (over || k !== 'tap') return; const m = marks.find(q => !q.done && Math.abs(q.x - d.x) < 34); if (!m) { combo = 0; return; } m.done = true; m.kind = Math.random() < .5 ? 'palm' : 'cloak'; const dist = m.x - 90; const good = dist > 0 && dist < 120; if (good) { combo++; score += 10 + combo * 2; tone(520 + combo * 20, .07); } else { score += 3; } fb = combo > 4 ? '¡Hosanna! ×' + combo : ''; fT = combo > 4 ? .5 : 0; },
    update(dt) { if (over) return; tt += dt; fT = Math.max(0, fT - dt); const v = (110 + tt * 2.4) * f; marks.forEach(m => m.x -= v * dt); sp -= dt; if (sp <= 0) { sp = Math.max(.35, .9 - tt * .01) / f; marks.push({ x: GW + 30, done: false }); }
      marks.forEach(m => { if (!m.done && !m.lost && m.x < 90) { m.lost = true; miss++; combo = 0; tone(160, .15); if (miss >= 6) over = true; } }); marks = marks.filter(m => m.x > -60); },
    draw(c, t) { skyBg(c, th, t); c.fillStyle = th.hx ? '#3A2E20' : '#E9D7B4'; c.fillRect(0, DY - 20, GW, 70); c.fillStyle = th.hx ? '#2A2418' : '#C9B48A'; c.fillRect(0, DY + 50, GW, GH);
      for (let i = 0; i < 6; i++) { const x = (i * 70 - tt * 30) % (GW + 80) + GW + 40 - GW - 40; c.save(); c.translate(((x % (GW + 80)) + GW + 80) % (GW + 80) - 40, DY + 110); c.scale(.8, .8); DRAW.dove(c, 0, 0, t); c.restore(); }
      marks.forEach(m => { if (m.done) { if (m.kind === 'palm') { c.strokeStyle = '#4E8A3A'; c.lineWidth = 3; c.beginPath(); c.moveTo(m.x - 20, DY + 14); c.lineTo(m.x + 20, DY + 6); c.stroke(); for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(m.x + k * 6, DY + 10); c.lineTo(m.x + k * 6 - 4, DY - 2); c.stroke(); } } else { c.fillStyle = ['#8E2E22', '#3E5A8A', '#C9A04A'][Math.floor(m.x) % 3 >= 0 ? Math.abs(Math.floor(m.x)) % 3 : 0]; rr(c, m.x - 24, DY + 2, 48, 18, 4); c.fill(); } } else { c.strokeStyle = th.hx ? 'rgba(233,195,122,.6)' : 'rgba(34,64,127,.35)'; c.setLineDash([4, 4]); c.lineWidth = 2; c.strokeRect(m.x - 24, DY, 48, 22); c.setLineDash([]); } });
      c.save(); c.translate(60, DY - 4); c.fillStyle = '#8A7A6A'; c.beginPath(); c.ellipse(0, 0, 30, 14, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(30, -14, 10, 6, -.6, 0, 7); c.fill(); [-18, -8, 10, 20].forEach(x => c.fillRect(x - 2, 8 + Math.sin(t * 10 + x) * 2, 4, 16)); c.restore(); c.fillStyle = 'rgba(255,240,190,.9)'; c.beginPath(); c.arc(60, DY - 40, 10, 0, 7); c.fill(); c.fillStyle = '#FFF8E2'; c.beginPath(); c.ellipse(60, DY - 22, 7, 12, 0, 0, 7); c.fill();
      lab(c, th, 'FALTAN ' + Math.max(0, 6 - miss) + ' · COMBO ' + combo, 16, 27); lab(c, th, 'Tocá cada lugar del camino antes de que llegue Jesús', GW / 2, 80, 'center'); lab(c, th, 'Mateo 21:8-9', GW / 2, GH - 14, 'center'); if (fT > 0) banner(c, th, fb, fT * 2); } };
}
// 2. Zaqueo (encontrá a Jesús entre la multitud desde el árbol)
function Spot(th, f) {
  let crowd = [], jx = 0, jy = 0, score = 0, over = false, round = 0, left = 0, full = 0, found = 0, miss = null, mT = 0;
  function deal() { round++; found = 0; crowd = []; const n = Math.min(60, 18 + round * 6); for (let i = 0; i < n; i++) crowd.push({ x: Math.random() * GW, y: 200 + Math.random() * 280, v: (Math.random() - .5) * (30 + round * 6) * f, c: ['#7E9BD0', '#C9876A', '#9AB072', '#B08CC9', '#D3A35E', '#E8E0D0'][i % 6], j: false }); const J = crowd[Math.floor(Math.random() * n)]; J.j = true; const add = 14 / f; left = round === 1 ? add + 6 : left + add; full = Math.max(full, left); }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { const J = crowd.find(q => q.j); J.x = 245; J.y = 330; J.v = 8; crowd.forEach(q => { if (!q.j && Math.hypot(q.x - 245, q.y - 330) < 40) q.y = 440; }); return [['va', 110, 300, .5], ['va', 180, 390, .5], ...MN_T(() => J.x, J.y - 6, .6), ['espera', .6]]; },
    input(k, d) { if (over || k !== 'tap' || found) return; const J = crowd.find(q => q.j); if (Math.hypot(J.x - d.x, J.y - 6 - d.y) < 24) { found = 1.4; score += 30 + Math.round(left) * 3; tone(990, .4); burstAt(J.x, J.y); setTimeout(() => { if (!over) deal(); }, 1400); } else { miss = d; mT = .4; left = Math.max(0, left - 2); tone(170, .2); } },
    update(dt) { if (over) return; mT = Math.max(0, mT - dt); crowd.forEach(q => { q.x += q.v * dt; if (q.x < -10) q.x = GW + 10; if (q.x > GW + 10) q.x = -10; }); if (found) found = Math.max(0, found - dt); else left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'MULTITUD ' + round, 16, 27); c.fillStyle = '#5A4A32'; c.fillRect(0, 100, 22, 110); c.fillStyle = '#4E7A3A'; c.beginPath(); c.arc(22, 112, 38, 0, 7); c.fill(); c.fillStyle = '#7A5A3A'; c.beginPath(); c.arc(32, 140, 8, 0, 7); c.fill();
      lab(c, th, '¿Dónde está Jesús? Es el de la luz suave', GW / 2 + 20, 150, 'center');
      crowd.slice().sort((a, b) => a.y - b.y).forEach(q => { if (q.j) { c.fillStyle = 'rgba(255,240,190,' + (.25 + Math.sin(t * 3) * .1) + ')'; c.beginPath(); c.arc(q.x, q.y - 10, 18, 0, 7); c.fill(); c.fillStyle = '#FFF8E2'; } else c.fillStyle = q.c; c.beginPath(); c.ellipse(q.x, q.y, 9, 16, 0, 0, 7); c.fill(); c.fillStyle = '#D6A57C'; c.beginPath(); c.arc(q.x, q.y - 20, 6.5, 0, 7); c.fill(); });
      if (mT > 0 && miss) { c.strokeStyle = `rgba(239,111,97,${mT * 2})`; c.lineWidth = 3; c.beginPath(); c.arc(miss.x, miss.y, 18, 0, 7); c.stroke(); }
      lab(c, th, 'Lucas 19:1-10', GW / 2, GH - 14, 'center'); banner(c, th, found ? '¡Zaqueo, bajá enseguida!' : '', found); } };
}
// 3. Las monedas (juntá el monto justo)
function Coins(th, f) {
  const VAL = [1, 2, 5, 10, 20]; let target = 0, got = 0, picks = [], coins = [], score = 0, over = false, round = 0, left = 0, full = 0, done = 0, fb = '', fT = 0;
  function deal() { round++; done = 0; picks = []; got = 0; coins = shuffle(Array.from({ length: 10 }, (_, i) => ({ v: VAL[Math.floor(Math.random() * VAL.length)], i }))).map((q, j) => ({ ...q, x: 50 + (j % 5) * 65, y: 340 + Math.floor(j / 5) * 70, used: false })); const sub = shuffle(coins.slice()).slice(0, 2 + Math.floor(Math.random() * Math.min(3, round))); target = sub.reduce((s, q) => s + q.v, 0); const add = 16 / f; left = round === 1 ? add + 8 : left + add; full = Math.max(full, left); }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { [5, 2, 10, 1, 2, 5, 1, 20, 10, 1].forEach((v, j) => { coins[j].v = v; coins[j].x = 50 + (j % 5) * 65; coins[j].y = 340 + Math.floor(j / 5) * 70; }); target = 7; return [...MN_T(50, 340), ...MN_T(115, 340, .45), ['espera', .6]]; },
    input(k, d) { if (over || k !== 'tap' || done) return; if (d.y > 470 && d.x > GW / 2 - 70 && d.x < GW / 2 + 70) { coins.forEach(q => q.used = false); got = 0; picks = []; tone(300, .05); return; } const q = coins.find(q => !q.used && Math.hypot(q.x - d.x, q.y - d.y) < 26); if (!q) return; q.used = true; got += q.v; picks.push(q); tone(500 + q.v * 20, .06);
      if (got === target) { done = 1.2; score += 30 + Math.round(left) * 2 + Math.max(0, 6 - picks.length) * 3; fb = '¡Justo!'; fT = 1; tone(990, .4); burstAt(GW / 2, 200); setTimeout(() => { if (!over) deal(); }, 1200); } else if (got > target) { fb = '¡Te pasaste!'; fT = .8; left = Math.max(0, left - 3); coins.forEach(q => q.used = false); got = 0; picks = []; tone(170, .25); } },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (done) done = Math.max(0, done - dt); else left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'OFRENDA ' + round, 16, 27); card(c, th, 16, 70, GW - 32, 210);
      c.fillStyle = INK(th); c.font = '800 15px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText('Juntá exactamente', GW / 2, 110); c.font = '900 46px Nunito,sans-serif'; c.fillText(target + ' monedas', GW / 2, 168); c.font = '800 16px Nunito,sans-serif'; c.fillText('Llevás: ' + got, GW / 2, 210); c.font = '700 12px Nunito,sans-serif'; c.fillText('La viuda dio todo lo que tenía · Marcos 12:41-44', GW / 2, 254); c.textAlign = 'left';
      coins.forEach(q => { c.globalAlpha = q.used ? .25 : 1; const g = c.createRadialGradient(q.x - 6, q.y - 6, 2, q.x, q.y, 24); g.addColorStop(0, '#FFF2B0'); g.addColorStop(1, q.v >= 10 ? '#C9A04A' : '#A8A8A8'); c.fillStyle = g; c.beginPath(); c.arc(q.x, q.y, 24, 0, 7); c.fill(); c.fillStyle = '#3A2A1A'; c.font = '900 16px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(q.v, q.x, q.y + 6); c.textAlign = 'left'; c.globalAlpha = 1; });
      c.fillStyle = th.hx ? '#2A2418' : '#FFFFFF'; rr(c, GW / 2 - 70, 476, 140, 34, 12); c.fill(); lab(c, th, 'Empezar de nuevo', GW / 2, 497, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.6); } };
}
// 4. Lavar los pies (frotá hasta que quede limpio)
function Wash(th, f) {
  const W = 30, H = 18, cs = 10, ox = (GW - W * cs) / 2, oy = 150; let dirt = [], score = 0, over = false, round = 0, left = 0, full = 0, down = false, done = 0;
  function deal() { round++; done = 0; dirt = Array.from({ length: W * H }, (_, i) => { const x = i % W, y = Math.floor(i / W), fx = (x - W / 2) / (W / 2), fy = (y - H / 2) / (H / 2); return fx * fx + fy * fy * 1.6 < 1 ? .6 + Math.random() * .4 : 0; }); const add = 14 / f; left = round === 1 ? add + 6 : left + add; full = Math.max(full, left); }
  deal();
  const rub = d => { const cx = Math.floor((d.x - ox) / cs), cy2 = Math.floor((d.y - oy) / cs); for (let y = cy2 - 2; y <= cy2 + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) { if (x < 0 || y < 0 || x >= W || y >= H) continue; const i = y * W + x; if (dirt[i] > 0) { dirt[i] = Math.max(0, dirt[i] - .18 * f); } } };
  return { get score() { return score }, get over() { return over },
    demo() { return [['va', 112, 190, .5], ['baja'], ['va', 250, 200, .45], ['va', 112, 225, .45], ['va', 252, 245, .45], ['va', 118, 265, .45], ['va', 245, 290, .45], ['sube'], ['espera', .4]]; },
    input(k, d) { if (over || done) return; if (k === 'down') { down = true; rub(d); } if (k === 'move' && down) rub(d); if (k === 'up') down = false;
      const rest = dirt.reduce((s, v) => s + v, 0); if (rest < 2) { done = 1.4; score += 40 + Math.round(left) * 3; tone(990, .4); burstAt(GW / 2, oy + 90); setTimeout(() => { if (!over) deal(); }, 1400); } else if (Math.random() < .1) tone(300 + Math.random() * 200, .03); },
    update(dt) { if (over) return; if (done) done = Math.max(0, done - dt); else left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'PIES ' + round, 16, 27); lab(c, th, 'Frotá con el dedo para lavar los pies', GW / 2, 110, 'center');
      c.fillStyle = '#E6B691'; c.beginPath(); c.ellipse(GW / 2 - 40, oy + 90, 60, 80, -.2, 0, 7); c.fill(); c.beginPath(); c.ellipse(GW / 2 + 40, oy + 90, 60, 80, .2, 0, 7); c.fill();
      dirt.forEach((v, i) => { if (v <= 0) return; c.fillStyle = `rgba(110,80,50,${v * .85})`; c.fillRect(ox + (i % W) * cs, oy + Math.floor(i / W) * cs, cs, cs); });
      c.fillStyle = '#B07A3A'; c.beginPath(); c.ellipse(GW / 2, oy + 260, 140, 28, 0, 0, 7); c.fill(); c.fillStyle = '#5FA8D8'; c.beginPath(); c.ellipse(GW / 2, oy + 256, 120, 18, 0, 0, 7); c.fill();
      lab(c, th, '«Ámense unos a otros» · Juan 13:34', GW / 2, GH - 14, 'center'); banner(c, th, done ? '¡Como Jesús, servir con amor!' : '', done); } };
}
// 5. Los doce (¿quién falta?)
const TWELVE = ['Pedro', 'Andrés', 'Santiago', 'Juan', 'Felipe', 'Bartolomé', 'Mateo', 'Tomás', 'Santiago, hijo de Alfeo', 'Tadeo', 'Simón, el zelote', 'Judas Iscariote'];
function Missing(th, f) {
  let shown = [], gone = null, phase = 'show', pT = 0, opts = [], score = 0, lives = 3+pazNew(), over = false, round = 0, fb = '', fT = 0;
  function deal() { round++; const n = Math.min(12, 5 + round); shown = shuffle(TWELVE.slice()).slice(0, n); gone = shown[Math.floor(Math.random() * n)]; const o = new Set([gone]); while (o.size < 4) o.add(shown[Math.floor(Math.random() * n)]); opts = shuffle([...o]); phase = 'show'; pT = (2.5 + n * .25) / f; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { pT = 1; return [['va', 190, 440, .7], ['espera', () => phase === 'ask', 2], ...MN_P(190, 360, .35), ...MN_P(190, 402, .3), ...MN_P(190, 444, .3)]; },
    input(k, d) { if (over || k !== 'tap' || phase !== 'ask') return; const i = Math.floor((d.y - 340) / 42); if (i < 0 || i > 3) return; if (opts[i] === gone) { score += 20 + round * 4; fb = '¡Bien visto!'; tone(880, .2); } else { lives-=pazHit(); fb = 'Faltaba: ' + gone; tone(170, .3); if (lives <= 0) { over = true; return; } } phase = 'fb'; fT = 1; setTimeout(() => { if (!over) deal(); }, 1000); },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (phase === 'show') { pT -= dt; if (pT <= 0) phase = 'ask'; } },
    draw(c, t) { skyBg(c, th, t); hearts(c, lives, 3); lab(c, th, 'RONDA ' + round, GW - 16, 27, 'right'); card(c, th, 16, 60, GW - 32, 260);
      c.fillStyle = INK(th); c.font = '800 14px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(phase === 'show' ? 'Memorizá quiénes están en la mesa' : '¿Quién falta?', GW / 2, 88);
      const list = phase === 'show' ? shown : shown.filter(x => x !== gone); list.forEach((nm, i) => { const col = i % 2, row = Math.floor(i / 2); c.font = '700 13px Nunito,sans-serif'; c.fillText(nm, GW / 2 + (col ? 78 : -78), 118 + row * 30); }); c.textAlign = 'left';
      if (phase !== 'show') opts.forEach((o, i) => { c.fillStyle = th.hx ? '#2A2418' : '#FFFFFF'; rr(c, 30, 340 + i * 42, GW - 60, 36, 12); c.fill(); c.fillStyle = INK(th); c.font = '800 14px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(o, GW / 2, 363 + i * 42); c.textAlign = 'left'; });
      lab(c, th, 'Los doce apóstoles · Mateo 10:2-4', GW / 2, GH - 14, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}
// 6. Velar en Getsemaní (mantené encendidas las lámparas)
function Awake(th, f) {
  const P = [[70, 240], [180, 200], [290, 240], [110, 360], [250, 360]]; let lamps = P.map(() => 1), score = 0, over = false, tt = 0, out = 0;
  return { get score() { return score }, get over() { return over },
    demo() { lamps = [.9, .28, .8, .2, .85]; return [...MN_T(180, 204), ...MN_T(110, 364, .6), ['espera', .2]]; },
    input(k, d) { if (over || k !== 'tap') return; P.forEach(([x, y], i) => { if (Math.hypot(d.x - x, d.y - y) < 40 && lamps[i] < .95) { score += Math.round((1 - lamps[i]) * 20) + 2; lamps[i] = 1; tone(560, .06); } }); },
    update(dt) { if (over) return; tt += dt; score += dt * 2; lamps = lamps.map((v, i) => Math.max(0, v - dt * (.08 + tt * .004 + (i % 3) * .02) * f * (.6 + Math.random() * .8))); out = lamps.filter(v => v <= 0).length; if (out >= 3) over = true; },
    draw(c, t) { skyBg(c, th, t); c.fillStyle = th.hx ? '#1C2A1C' : '#2E4A2E'; c.beginPath(); c.moveTo(0, 170); for (let x = 0; x <= GW; x += 30) c.lineTo(x, 160 + Math.sin(x * .05) * 12); c.lineTo(GW, GH); c.lineTo(0, GH); c.fill();
      for (let i = 0; i < 5; i++) { c.fillStyle = '#3E5A3A'; c.beginPath(); c.arc(30 + i * 75, 150, 26, 0, 7); c.fill(); }
      P.forEach(([x, y], i) => { const v = lamps[i]; if (v > 0) { const g = c.createRadialGradient(x, y - 10, 2, x, y - 10, 40 * v + 6); g.addColorStop(0, `rgba(255,214,120,${.8 * v})`); g.addColorStop(1, 'rgba(255,214,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y - 10, 46, 0, 7); c.fill(); } c.fillStyle = '#B4704A'; c.beginPath(); c.ellipse(x, y + 6, 20, 9, 0, 0, 7); c.fill(); if (v > 0) { c.fillStyle = '#FFC94A'; c.beginPath(); c.ellipse(x + 16, y - 6 * v, 4, 10 * v, 0, 0, 7); c.fill(); } c.fillStyle = INK(th); c.globalAlpha = .7; rr(c, x - 20, y + 20, 40 * v, 4, 2); c.fill(); c.globalAlpha = 1; });
      lab(c, th, 'APAGADAS ' + out + '/3', 16, 27); lab(c, th, 'Tocá las lámparas antes de que se apaguen', GW / 2, 120, 'center'); lab(c, th, '«Quiero que se haga tu voluntad, no la mía» · Lucas 22:42', GW / 2, GH - 14, 'center'); } };
}
// 7. Adiviná la palabra (letra por letra)
const GUESS_W = [['HOSANNA', 'Lo gritaba la gente con palmas'], ['BURRITO', 'Jesús entró montado en uno'], ['ZAQUEO', 'Se subió a un sicómoro'], ['VIUDA', 'Dio dos monedas, todo lo que tenía'], ['TOALLA', 'Jesús la usó para secar los pies'], ['PAN', 'Jesús lo partió en la última cena'], ['COPA', 'La compartió con sus discípulos'], ['GETSEMANI', 'El huerto donde oró'], ['MANDAMIENTO', 'Nuevo: ámense unos a otros'], ['PASCUA', 'La fiesta que celebraban en Jerusalén']].map(([w, h]) => [I18N.word(w), h]);
function Guess(th, f) {
  const AB = I18N.LANG === 'es' ? 'ABCDEFGHIJLMNOPQRSTUVZ' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; let w = null, hit = new Set(), wrong = 0, score = 0, over = false, n = 0, lives = 3+pazNew(), fb = '', fT = 0, lock = false; const order = shuffle(GUESS_W.slice());
  function deal() { w = order[n % order.length]; n++; hit = new Set(); wrong = 0; lock = false; }
  deal();
  const kb = i => ({ x: 22 + (i % 8) * 40, y: 330 + Math.floor(i / 8) * 46 });
  return { get score() { return score }, get over() { return over },
    demo() { const Q = [...new Set(w[0])].filter(x => AB.includes(x)).slice(0, 2).map(x => kb(AB.indexOf(x))); return Q.flatMap(q => MN_T(q.x + 18, q.y + 22, .6)).concat([['espera', .3]]); },
    input(k, d) { if (over || k !== 'tap' || lock) return; for (let i = 0; i < AB.length; i++) { const p = kb(i); if (d.x > p.x && d.x < p.x + 36 && d.y > p.y && d.y < p.y + 40) { const L = AB[i]; if (hit.has(L)) return; hit.add(L); if (w[0].includes(L)) { tone(600, .06); if ([...w[0]].every(ch => hit.has(ch))) { lock = true; score += 30 + Math.max(0, 6 - wrong) * 8; fb = '¡' + w[0] + '!'; fT = 1.2; tone(990, .35); setTimeout(() => { if (!over) deal(); }, 1200); } } else { wrong++; tone(200, .1); if (wrong >= 6) { lock = true; lives-=pazHit(); fb = 'Era ' + w[0]; fT = 1.2; if (lives <= 0) { over = true; return; } setTimeout(() => { if (!over) deal(); }, 1200); } } return; } } },
    update(dt) { fT = Math.max(0, fT - dt); },
    draw(c, t) { skyBg(c, th, t); hearts(c, lives, 3); lab(c, th, 'PALABRA ' + n + ' · ERRORES ' + wrong + '/6', GW - 16, 27, 'right'); card(c, th, 16, 60, GW - 32, 240);
      c.fillStyle = INK(th); c.font = '700 14px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText('Pista: ' + w[1], GW / 2, 100); c.font = '900 28px Nunito,sans-serif'; c.fillText([...w[0]].map(ch => hit.has(ch) ? ch : '_').join(' '), GW / 2, 190); c.textAlign = 'left';
      for (let i = 0; i < AB.length; i++) { const p = kb(i), L = AB[i], used = hit.has(L), ok = used && w[0].includes(L); c.fillStyle = used ? (ok ? '#9AD08A' : 'rgba(127,127,127,.3)') : (th.hx ? '#2A2418' : '#FFFFFF'); rr(c, p.x, p.y, 36, 40, 8); c.fill(); c.fillStyle = INK(th); c.font = '900 16px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(L, p.x + 18, p.y + 26); c.textAlign = 'left'; }
      if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}

/* ===== juegos de la Cruz: el gallo, cargar la cruz, el perdón, acordate de mí, a su casa, la luz y las cadenas ===== */
// 1. El gallo (esperá la señal y tocá en el momento justo)
function Rooster(th, f) {
  let st = 'wait', w = 1.6, win = 0, rt = 0, score = 0, over = false, round = 1, miss = 0, fb = '', fT = 0, res = 0, crow = 0;
  const next = () => { round++; if (round > 10) { over = true; return; } st = 'wait'; w = 1 + Math.random() * 2.6; rt = 0; };
  const strike = msg => { miss++; fb = msg; fT = 1; tone(170, .18); st = 'res'; res = .9; if (miss >= 3) over = true; };
  return { get score() { return score }, get over() { return over },
    demo() { w = 1.5; return [['va', 190, 300, .6], ['espera', () => st === 'go', 3], ['espera', .16], ['baja'], ['espera', .14], ['sube'], ['espera', .4]]; },
    input(k, d) { if (over || k !== 'tap') return; if (st === 'wait') { strike('¡Todavía no!'); return; } if (st === 'go') { const p = Math.max(6, Math.round(44 - rt * 34)); score += p; fb = rt < .4 ? '¡Rapidísimo! +' + p : '¡Bien! +' + p; fT = 1; tone(760, .12); st = 'res'; res = .9; } },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); crow = Math.max(0, crow - dt);
      if (st === 'wait') { w -= dt; if (w <= 0) { st = 'go'; win = 1.25 / f; rt = 0; crow = .8; tone(880, .08); setTimeout(() => tone(1180, .16), 90); } }
      else if (st === 'go') { rt += dt; if (rt > win) strike('Se te pasó'); }
      else if (st === 'res') { res -= dt; if (res <= 0) next(); } },
    draw(c, t) { skyBg(c, th, t); hearts(c, 3 - miss, 3); lab(c, th, 'RONDA ' + Math.min(round, 10) + '/10', GW - 16, 27, 'right');
      c.fillStyle = th.hx ? '#2A2418' : '#6A5640'; c.fillRect(0, 330, GW, GH - 330); c.fillStyle = th.hx ? '#3A3020' : '#8A7256'; for (let i = 0; i < 9; i++) c.fillRect(i * 44 - 10, 330, 40, 6);
      // fogata del patio
      const fx = 120, fy = 400; for (let i = 0; i < 3; i++) { const h = 30 + Math.sin(t * 9 + i * 2) * 8; c.fillStyle = ['#E8642C', '#F59B2E', '#FFD45C'][i]; c.beginPath(); c.moveTo(fx - 18 + i * 6, fy); c.quadraticCurveTo(fx - 6 + i * 3, fy - h, fx + 2, fy - h - 6 + i * 6); c.quadraticCurveTo(fx + 10 - i * 3, fy - h * .6, fx + 18 - i * 6, fy); c.fill(); }
      c.fillStyle = '#5A3A22'; rr(c, fx - 26, fy - 2, 52, 8, 4); c.fill();
      // Pedro junto al fuego
      c.fillStyle = '#6E8A9A'; c.beginPath(); c.moveTo(60, 420); c.quadraticCurveTo(52, 360, 66, 344); c.lineTo(82, 344); c.quadraticCurveTo(96, 360, 88, 420); c.fill(); c.fillStyle = '#B98A62'; c.beginPath(); c.arc(74, 334, 11, 0, 7); c.fill(); c.fillStyle = '#2A1B14'; c.beginPath(); c.arc(74, 330, 11, 3.3, 6.1); c.fill();
      // el gallo sobre el muro
      const gx = 262, gy = 214 - (crow > 0 ? Math.sin(crow * 20) * 3 : 0); c.fillStyle = th.hx ? '#4A3A2A' : '#C9B48A'; c.fillRect(190, 236, 150, 94); c.fillStyle = th.hx ? '#3A2E20' : '#B49A72'; c.fillRect(186, 230, 158, 10);
      c.fillStyle = '#3A6A4A'; [[-26, -6], [-30, 6], [-24, 16]].forEach(([a, b]) => { c.beginPath(); c.ellipse(gx + a, gy + b - 10, 14, 5, -.8, 0, 7); c.fill(); });
      c.fillStyle = '#B4502E'; c.beginPath(); c.ellipse(gx, gy, 22, 16, 0, 0, 7); c.fill(); c.beginPath(); c.arc(gx + 18, gy - 16, 10, 0, 7); c.fill();
      c.fillStyle = '#D93A2A'; c.beginPath(); c.arc(gx + 16, gy - 28, 4, 0, 7); c.arc(gx + 22, gy - 27, 4, 0, 7); c.fill(); c.fillStyle = '#E9A52C'; c.beginPath(); c.moveTo(gx + 27, gy - 18); c.lineTo(gx + (crow > 0 ? 40 : 36), gy - 16); c.lineTo(gx + 27, gy - 12); c.fill();
      c.fillStyle = '#111'; c.beginPath(); c.arc(gx + 21, gy - 18, 1.8, 0, 7); c.fill(); c.strokeStyle = '#E9A52C'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(gx - 4, gy + 14); c.lineTo(gx - 4, gy + 22); c.moveTo(gx + 6, gy + 14); c.lineTo(gx + 6, gy + 22); c.stroke();
      if (st === 'go') { c.fillStyle = INK(th); c.font = '900 30px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText('¡KIKIRIKÍ!', GW / 2, 150); c.font = '900 16px Nunito,sans-serif'; c.fillText('¡Tocá ahora!', GW / 2, 176); c.textAlign = 'left'; }
      else if (st === 'wait') lab(c, th, 'Esperá a que cante el gallo…', GW / 2, 150, 'center');
      lab(c, th, 'Pedro recordó lo que Jesús le había dicho · Lucas 22:61', GW / 2, GH - 14, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}
// 2. Cargar la cruz con Simón (pasos alternados izquierda-derecha)
function Carry(th, f) {
  let want = 0, dist = 0, steps = 0, score = 0, over = false, left = 0, full = 0, trip = 0, stun = 0, combo = 0, fb = '', fT = 0, scroll = 0, bob = 0;
  const GOAL = 30; function newTrip() { trip++; dist = 0; const add = 22 / f; left = trip === 1 ? add + 4 : left + add; full = Math.max(full, left); }
  newTrip();
  return { get score() { return score }, get over() { return over },
    demo() { return [0, 1, 0, 1].flatMap((k, i) => MN_T(k ? 270 : 90, 440, i ? .26 : .5, .06)).concat([['espera', .3]]); },
    input(k, d) { if (over || k !== 'tap' || stun > 0) return; const side = d.x < GW / 2 ? 0 : 1;
      if (side === want) { want = 1 - want; dist++; steps++; combo++; scroll += 14; bob = 1; score += 2 + Math.min(6, Math.floor(combo / 5)); tone(side ? 420 : 380, .05);
        if (dist >= GOAL) { score += 30 + Math.round(left) * 2; fb = '¡Tramo ' + trip + ' completo!'; fT = 1.2; tone(990, .3); newTrip(); } }
      else { stun = .6; combo = 0; fb = '¡Paso a paso!'; fT = .8; tone(170, .15); } },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); stun = Math.max(0, stun - dt); bob = Math.max(0, bob - dt * 5); left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'TRAMO ' + trip, 16, 27);
      c.fillStyle = th.hx ? '#3A3020' : '#D9C49A'; c.fillRect(0, 300, GW, 120); c.fillStyle = th.hx ? '#2A2418' : '#B49A72'; c.fillRect(0, 420, GW, GH - 420);
      for (let i = -1; i < 8; i++) { const x = ((i * 60 - scroll) % 480 + 480) % 480 - 60; c.fillStyle = th.hx ? '#4A3A2A' : '#C2A87E'; rr(c, x, 340 + (i % 3) * 22, 40, 14, 6); c.fill(); }
      for (let i = 0; i < 4; i++) { const x = ((i * 130 - scroll * .4) % 520 + 520) % 520 - 60; c.fillStyle = th.hx ? '#3A2E20' : '#CDB58C'; c.fillRect(x, 220, 90, 80); c.fillStyle = th.hx ? '#2A2418' : '#B49A72'; c.fillRect(x + 34, 260, 22, 40); }
      // Simón con el madero
      const px = 170, py = 372 - bob * 4 + (stun > 0 ? 4 : 0); c.fillStyle = '#7A5A3A'; c.save(); c.translate(px, py - 52); c.rotate(-.25); rr(c, -60, -7, 150, 14, 3); c.fill(); c.restore();
      c.fillStyle = '#8A6A44'; c.beginPath(); c.moveTo(px - 16, py); c.quadraticCurveTo(px - 20, py - 40, px - 8, py - 54); c.lineTo(px + 8, py - 54); c.quadraticCurveTo(px + 20, py - 40, px + 16, py); c.fill(); c.fillStyle = '#B98A62'; c.beginPath(); c.arc(px, py - 64, 11, 0, 7); c.fill();
      c.fillStyle = '#4A3A2A'; const lg = want ? 6 : -6; rr(c, px - 10 + lg, py - 2, 8, 16, 3); c.fill(); rr(c, px + 2 - lg, py - 2, 8, 16, 3); c.fill();
      for (let s = 0; s < 2; s++) { const on = s === want && stun <= 0, x = s ? GW - 90 : 20; c.fillStyle = on ? (th.hx ? 'rgba(226,172,85,.5)' : 'rgba(255,214,92,.75)') : 'rgba(127,127,127,.18)'; rr(c, x, 440, 70, 50, 12); c.fill(); c.fillStyle = INK(th); c.font = '900 14px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(s ? 'DERECHO' : 'IZQUIERDO', x + 35, 470); c.textAlign = 'left'; }
      c.fillStyle = th.hx ? 'rgba(226,172,85,.3)' : 'rgba(34,64,127,.15)'; rr(c, 16, 60, GW - 32, 10, 5); c.fill(); c.fillStyle = th.hx ? '#E2AC55' : '#2FAE7C'; rr(c, 16, 60, (GW - 32) * dist / GOAL, 10, 5); c.fill();
      lab(c, th, 'Tocá izquierda y derecha, alternando', GW / 2, 100, 'center'); lab(c, th, 'Simón de Cirene llevó la cruz detrás de Jesús · Lucas 23:26', GW / 2, GH - 8, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}
// 3. Nudos sueltos (tocá los números en orden: cada uno es un perdón)
function Forgive(th, f) {
  let n = 0, cols = 3, rows = 3, nums = [], nextN = 1, score = 0, over = false, left = 0, full = 0, board = 0, fb = '', fT = 0, shake = 0, glow = [];
  function deal() { board++; cols = board === 1 ? 3 : 4; rows = board < 3 ? (board === 1 ? 3 : 4) : 5; n = cols * rows; nums = shuffle(Array.from({ length: n }, (_, i) => i + 1)); nextN = 1; glow = []; const add = (th.hx ? 16 : n * 1.6) / f; /* Hero: el mismo tiempo corto en cada ronda, aunque la ronda sea más difícil */ left = board === 1 ? add + 4 : left + add; full = Math.max(full, left); }
  deal();
  const cw = () => (GW - 40) / cols, ch2 = () => Math.min(64, 330 / rows), cell = i => ({ x: 20 + (i % cols) * cw(), y: 110 + Math.floor(i / cols) * ch2() });
  return { get score() { return score }, get over() { return over },
    demo() { return [1, 2, 3, 4].flatMap((k, i) => { const p = cell(nums.indexOf(k)); return MN_T(p.x + cw() / 2, p.y + ch2() / 2, i ? .4 : .55, .14); }).concat([['espera', .3]]); },
    input(k, d) { if (over || k !== 'tap') return; for (let i = 0; i < n; i++) { const p = cell(i); if (d.x > p.x && d.x < p.x + cw() && d.y > p.y && d.y < p.y + ch2()) { if (nums[i] === nextN) { glow.push(i); nextN++; score += 4; tone(400 + nextN * 18, .05); if (nextN > n) { score += 20 + Math.round(left) * 2; fb = '¡Todo perdonado!'; fT = 1.2; tone(990, .3); deal(); } } else if (nums[i] > nextN) { left = Math.max(0, left - 1); shake = .3; tone(180, .1); } return; } } },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); shake = Math.max(0, shake - dt); left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'BUSCÁ EL ' + nextN, 16, 27);
      lab(c, th, 'Tocá los números en orden para soltar los nudos', GW / 2, 90, 'center'); const sx = shake > 0 ? Math.sin(shake * 60) * 3 : 0;
      for (let i = 0; i < n; i++) { const p = cell(i), on = glow.includes(i), w = cw() - 8, h = ch2() - 8, x = p.x + 4 + sx, y = p.y + 4;
        c.fillStyle = on ? (th.hx ? 'rgba(226,172,85,.55)' : '#FFE7A6') : (th.hx ? '#2A2418' : '#FFFFFF'); rr(c, x, y, w, h, 10); c.fill();
        if (!on) { c.strokeStyle = th.hx ? '#6A5A44' : '#B49A72'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 6, y + h - 8); c.bezierCurveTo(x + w * .3, y + 4, x + w * .7, y + h - 4, x + w - 6, y + 8); c.stroke(); }
        else { c.fillStyle = '#E8875A'; c.beginPath(); const hx = x + w / 2, hy = y + h / 2 + 2; c.moveTo(hx, hy + 8); c.bezierCurveTo(hx - 14, hy - 2, hx - 8, hy - 13, hx, hy - 5); c.bezierCurveTo(hx + 8, hy - 13, hx + 14, hy - 2, hx, hy + 8); c.fill(); }
        c.fillStyle = INK(th); c.font = '900 ' + (on ? 12 : 18) + 'px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(nums[i], x + w / 2, on ? y + 14 : y + h / 2 + 6); c.textAlign = 'left'; }
      lab(c, th, 'Jesús perdonó desde la cruz · Lucas 23:34', GW / 2, GH - 14, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}
// 4. Acordate de mí (mantené apretado para subir la luz y soltá en la franja dorada)
function Hold(th, f) {
  let lv = 0, holding = false, zone = 0, zh = 0, score = 0, over = false, round = 0, miss = 0, fb = '', fT = 0, wait = 0, sp = 0, glow = 0;
  function deal() { round++; if (round > 10) { over = true; return; } lv = 0; zh = Math.max(.07, .16 - round * .008); zone = .3 + Math.random() * (.6 - zh); sp = (.42 + round * .035) * f; wait = 0; }
  deal();
  const res = ok => { holding = false; if (ok) { const mid = zone + zh / 2, p = Math.round(30 - Math.abs(lv - mid) / (zh / 2) * 15); score += p; fb = '¡En la luz! +' + p; tone(880, .25); glow = 1; } else { miss++; fb = lv > zone + zh ? 'Te pasaste' : 'Faltó un poco'; tone(180, .16); if (miss >= 3) over = true; } fT = 1; wait = 1; };
  const B = { x: GW / 2 - 30, y: 110, w: 60, h: 320 };
  return { get score() { return score }, get over() { return over },
    demo() { zone = .6; zh = .15; lv = .12; return [['va', 262, 300, .6], ['baja'], ['espera', () => lv >= zone + zh / 2 - .01, 4], ['sube'], ['espera', .8]]; },
    input(k, d) { if (over || wait > 0) return; if (k === 'down') holding = true; if (k === 'up' && holding) res(lv >= zone && lv <= zone + zh); },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); glow = Math.max(0, glow - dt); if (wait > 0) { wait -= dt; if (wait <= 0) deal(); return; } if (holding) { lv += sp * dt; if (lv >= 1) { lv = 1; res(false); } } },
    draw(c, t) { skyBg(c, th, t); hearts(c, 3 - miss, 3); lab(c, th, 'RONDA ' + Math.min(round, 10) + '/10', GW - 16, 27, 'right');
      lab(c, th, 'Mantené apretado y soltá en la franja dorada', GW / 2, 62, 'center');
      c.fillStyle = th.hx ? '#2A2418' : 'rgba(255,255,255,.75)'; rr(c, B.x, B.y, B.w, B.h, 14); c.fill();
      const zy = B.y + B.h * (1 - zone - zh); c.fillStyle = th.hx ? 'rgba(226,172,85,.55)' : 'rgba(255,200,80,.65)'; c.fillRect(B.x, zy, B.w, B.h * zh);
      const ly = B.y + B.h * (1 - lv), g = c.createLinearGradient(0, ly, 0, B.y + B.h); g.addColorStop(0, '#FFF3C2'); g.addColorStop(1, '#F5B44A'); c.fillStyle = g; rr(c, B.x + 8, ly, B.w - 16, B.y + B.h - ly, 8); c.fill();
      const gr = c.createRadialGradient(GW / 2, ly, 2, GW / 2, ly, 40 + glow * 60); gr.addColorStop(0, 'rgba(255,240,190,.9)'); gr.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = gr; c.beginPath(); c.arc(GW / 2, ly, 100, 0, 7); c.fill();
      c.strokeStyle = th.hx ? '#E2AC55' : '#C9A04A'; c.lineWidth = 3; c.beginPath(); c.moveTo(B.x - 50, B.y + 6); c.lineTo(B.x - 50, B.y - 16); c.quadraticCurveTo(B.x - 30, B.y - 40, B.x - 10, B.y - 16); c.lineTo(B.x - 10, B.y + 6); c.stroke();
      c.fillStyle = INK(th); c.font = '900 12px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText('PARAÍSO', B.x - 30, B.y + 22); c.textAlign = 'left';
      lab(c, th, 'Jesús le prometió el paraíso · Lucas 23:43', GW / 2, GH - 14, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}
// 5. A su casa (rompecabezas: arrastrá cada pieza a su lugar)
function Puzzle(th, f) {
  const BX = 72, BY = 64, BS = 216; let n = 3, pcs = [], drag = null, ox = 0, oy = 0, score = 0, over = false, left = 0, full = 0, round = 0, fb = '', fT = 0, img = null;
  function paint(k) { const cv = document.createElement('canvas'); cv.width = cv.height = BS; const c = cv.getContext('2d'); const g = c.createLinearGradient(0, 0, 0, BS); g.addColorStop(0, ['#F6C38A', '#9DBDF2', '#FFD4C2'][k % 3]); g.addColorStop(1, '#FFF2DD'); c.fillStyle = g; c.fillRect(0, 0, BS, BS);
    c.fillStyle = '#FFE08A'; c.beginPath(); c.arc(160 - k * 30, 50, 22, 0, 7); c.fill(); c.fillStyle = ['#C9A877', '#9AB86A', '#B9A06A'][k % 3]; c.beginPath(); c.moveTo(0, 150); c.quadraticCurveTo(BS / 2, 120 + k * 6, BS, 150); c.lineTo(BS, BS); c.lineTo(0, BS); c.fill();
    c.fillStyle = '#E2CFA8'; c.fillRect(40, 96, 90, 64); c.fillStyle = '#C9B48A'; c.fillRect(34, 90, 102, 10); c.fillStyle = '#6A4A2E'; c.fillRect(74, 124, 22, 36); c.fillStyle = '#8A6A44'; c.fillRect(48, 108, 16, 14);
    [[160, '#3E5A8A', '#E6B691'], [186, '#8A5A3A', '#C99A72']].forEach(([x, robe, skin]) => { c.fillStyle = robe; c.beginPath(); c.moveTo(x - 12, 186); c.quadraticCurveTo(x - 14, 152, x - 6, 144); c.lineTo(x + 6, 144); c.quadraticCurveTo(x + 14, 152, x + 12, 186); c.fill(); c.fillStyle = skin; c.beginPath(); c.arc(x, 136, 8, 0, 7); c.fill(); });
    c.fillStyle = '#3E5A8A'; c.beginPath(); c.arc(160, 133, 9, 3.1, 6.3); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(166, 158); c.lineTo(180, 158); c.stroke(); return cv; }
  function deal() { round++; n = round === 1 ? 3 : 4; img = paint(round); pcs = []; const s = BS / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pcs.push({ i, j, x: 10 + Math.random() * (GW - 20 - s), y: 300 + Math.random() * (GH - 340 - s), ok: false }); const add = (th.hx ? 22 : n * n * 2.4) / f; /* Hero: el mismo tiempo corto en cada ronda, aunque la ronda sea más difícil */ left = round === 1 ? add + 6 : left + add; full = Math.max(full, left); }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { const s = BS / n; pcs.forEach((q, k) => { if (k < 4) { q.ok = true; q.x = BX + q.i * s; q.y = BY + q.j * s; } else { q.x = 14 + ((k - 4) % 4) * 84; q.y = 312 + Math.floor((k - 4) / 4) * 90; } }); return [['va', 50, 348, .6], ['baja'], ['espera', .2], ['va', BX + 1.5 * s, BY + 1.5 * s, 1.1], ['espera', .12], ['sube'], ['espera', .7]]; },
    input(k, d) { if (over) return; const s = BS / n;
      if (k === 'down') { for (let q = pcs.length - 1; q >= 0; q--) { const p = pcs[q]; if (!p.ok && d.x > p.x && d.x < p.x + s && d.y > p.y && d.y < p.y + s) { drag = p; ox = d.x - p.x; oy = d.y - p.y; pcs.splice(q, 1); pcs.push(p); break; } } }
      if (k === 'move' && drag) { drag.x = d.x - ox; drag.y = d.y - oy; }
      if (k === 'up' && drag) { const hx = BX + drag.i * s, hy = BY + drag.j * s; if (Math.hypot(drag.x - hx, drag.y - hy) < s * .35) { drag.x = hx; drag.y = hy; drag.ok = true; score += 8; tone(660, .06); if (pcs.every(p => p.ok)) { score += 30 + Math.round(left) * 2; fb = '¡Una nueva familia!'; fT = 1.4; tone(990, .35); burstAt(GW / 2, BY + BS / 2); setTimeout(() => { if (!over) deal(); }, 1400); } } else tone(240, .05); drag = null; } },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (!pcs.every(p => p.ok)) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'IMAGEN ' + round, 16, 27); const s = BS / n;
      c.fillStyle = th.hx ? '#2A2418' : 'rgba(255,255,255,.6)'; rr(c, BX - 6, BY - 6, BS + 12, BS + 12, 10); c.fill(); c.globalAlpha = .18; c.drawImage(img, BX, BY); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(127,127,127,.35)'; c.lineWidth = 1; for (let i = 1; i < n; i++) { c.beginPath(); c.moveTo(BX + i * s, BY); c.lineTo(BX + i * s, BY + BS); c.moveTo(BX, BY + i * s); c.lineTo(BX + BS, BY + i * s); c.stroke(); }
      pcs.forEach(p => { c.drawImage(img, p.i * s, p.j * s, s, s, p.x, p.y, s, s); if (!p.ok) { c.strokeStyle = p === drag ? '#E9A52C' : '#fff'; c.lineWidth = 2; c.strokeRect(p.x + 1, p.y + 1, s - 2, s - 2); } });
      lab(c, th, 'Arrastrá cada pieza a su lugar', GW / 2, BY + BS + 22, 'center');
      lab(c, th, '«Apreciada mujer, ahí tienes a tu hijo» · Juan 19:26', GW / 2, GH - 8, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}
// 6. Luz en la oscuridad (mové la luz para encontrar las lámparas escondidas)
function Dark(th, f) {
  let px = GW / 2, py = 260, items = [], score = 0, over = false, left = 0, full = 0, round = 0, fb = '', fT = 0; const R = 62;
  function deal() { round++; const k = 3 + round; items = []; while (items.length < k) { const x = 30 + Math.random() * (GW - 60), y = 90 + Math.random() * 360; if (items.every(q => Math.hypot(q.x - x, q.y - y) > 60)) items.push({ x, y, h: 0, on: false }); } const add = (th.hx ? 13 : k * 3.2) / f; /* Hero: el mismo tiempo corto en cada ronda, aunque la ronda sea más difícil */ left = round === 1 ? add + 5 : left + add; full = Math.max(full, left); }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { items = [[110, 190], [255, 335], [290, 150]].map(([x, y]) => ({ x, y, h: 0, on: false })); return [['va', 185, 280, .5], ['baja'], ['va', 110, 190, .6], ['espera', () => items[0].on, 1], ['va', 255, 335, .8], ['espera', () => items[1].on, 1], ['espera', .2], ['sube'], ['espera', .3]]; },
    input(k, d) { if (over) return; if (k === 'down' || k === 'move') { px = d.x; py = d.y; } },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); left -= dt; if (left <= 0) { left = 0; over = true; return; }
      items.forEach(q => { if (q.on) return; if (Math.hypot(q.x - px, q.y - py) < 30) { q.h += dt; if (q.h > .35) { q.on = true; score += 12; tone(700 + items.filter(z => z.on).length * 60, .12); } } else q.h = Math.max(0, q.h - dt); });
      if (items.every(q => q.on)) { score += 20 + Math.round(left) * 2; fb = '¡La luz vence a la oscuridad!'; fT = 1.4; tone(990, .35); deal(); } },
    draw(c, t) { skyBg(c, th, t); c.fillStyle = th.hx ? '#3A3020' : '#8A7256'; c.beginPath(); c.moveTo(0, 300); c.quadraticCurveTo(GW / 2, 200, GW, 300); c.lineTo(GW, GH); c.lineTo(0, GH); c.fill();
      c.fillStyle = th.hx ? '#2A2418' : '#5A4632'; c.fillRect(GW / 2 - 4, 170, 8, 80); c.fillRect(GW / 2 - 24, 186, 48, 7);
      items.forEach(q => { c.fillStyle = '#B4704A'; c.beginPath(); c.ellipse(q.x, q.y + 4, 14, 6, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(q.x + 10, q.y + 2); c.lineTo(q.x + 20, q.y - 2); c.lineTo(q.x + 12, q.y + 6); c.fill(); });
      c.fillStyle = 'rgba(6,8,22,.95)'; c.beginPath(); c.rect(0, 0, GW, GH); c.arc(px, py, R, 0, Math.PI * 2, true); c.fill();
      const g = c.createRadialGradient(px, py, R * .55, px, py, R); g.addColorStop(0, 'rgba(6,8,22,0)'); g.addColorStop(1, 'rgba(6,8,22,.95)'); c.fillStyle = g; c.beginPath(); c.arc(px, py, R + 1, 0, 7); c.fill();
      items.forEach(q => { if (!q.on && q.h <= 0) return; const k = q.on ? 1 : q.h / .35, gl = c.createRadialGradient(q.x + 16, q.y - 8, 1, q.x + 16, q.y - 8, 34); gl.addColorStop(0, `rgba(255,214,120,${.9 * k})`); gl.addColorStop(1, 'rgba(255,214,120,0)'); c.fillStyle = gl; c.beginPath(); c.arc(q.x + 16, q.y - 8, 34, 0, 7); c.fill(); if (q.on) { c.fillStyle = '#B4704A'; c.beginPath(); c.ellipse(q.x, q.y + 4, 14, 6, 0, 0, 7); c.fill(); c.fillStyle = '#FFC94A'; c.beginPath(); c.ellipse(q.x + 18, q.y - 6 + Math.sin(t * 8) * 1, 4, 9, 0, 0, 7); c.fill(); } });
      c.fillStyle = '#F4EEDC'; c.font = '900 12px Nunito,sans-serif'; c.textAlign = 'left'; c.fillText('LÁMPARAS ' + items.filter(q => q.on).length + '/' + items.length, 16, 27); timeBar(c, th, left, full);
      c.textAlign = 'center'; c.fillText('Arrastrá la luz y encontrá las lámparas', GW / 2, 64); c.fillText('«¡Todo está cumplido!» · Juan 19:30', GW / 2, GH - 14); c.textAlign = 'left'; if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}
// 7. Libres (rebotá la luz con la barra y rompé las cadenas)
function Breakout(th, f) {
  const PY = 470, PW = 84, BW = 40, BH = 16; let pxp = GW / 2, bx = 0, by = 0, vx = 0, vy = 0, stuck = 1, bricks = [], lives = 3+pazNew(), score = 0, over = false, lvl = 0, fb = '', fT = 0;
  function deal() { lvl++; bricks = []; const rows = Math.min(6, 3 + lvl); for (let j = 0; j < rows; j++) for (let i = 0; i < 8; i++) bricks.push({ x: 10 + i * (BW + 2) + (j % 2 ? 0 : 0), y: 80 + j * (BH + 6), hp: j < 2 && lvl > 1 ? 2 : 1 }); reset(); }
  function reset() { stuck = .9; bx = pxp; by = PY - 10; vx = 0; vy = 0; }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { stuck = 1.3; return [['va', 180, PY - 10, .5], ['baja'], ['va', 245, PY - 10, .5], ['va', 130, PY - 10, .6], ['va', 190, PY - 10, .5], ['espera', () => score > 0, 2.2], ['espera', .2], ['sube'], ['espera', .2]]; },
    input(k, d) { if (over) return; if (k === 'down' || k === 'move') pxp = Math.max(PW / 2, Math.min(GW - PW / 2, d.x)); },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (stuck > 0) { bx = pxp; by = PY - 10; stuck -= dt; if (stuck <= 0) { const sp = (240 + lvl * 20) * f; vx = sp * (Math.random() < .5 ? -.6 : .6); vy = -sp * .8; } return; }
      const steps = 3; for (let s = 0; s < steps; s++) { bx += vx * dt / steps; by += vy * dt / steps;
        if (bx < 7) { bx = 7; vx = Math.abs(vx); } if (bx > GW - 7) { bx = GW - 7; vx = -Math.abs(vx); } if (by < 50) { by = 50; vy = Math.abs(vy); }
        if (vy > 0 && by > PY - 8 && by < PY + 6 && Math.abs(bx - pxp) < PW / 2 + 6) { const k = (bx - pxp) / (PW / 2), sp = Math.hypot(vx, vy) * 1.01; vx = sp * k * .8; vy = -Math.sqrt(Math.max(1, sp * sp - vx * vx)); by = PY - 8; tone(520, .04); }
        for (const b of bricks) { if (b.hp <= 0) continue; if (bx > b.x - 6 && bx < b.x + BW + 6 && by > b.y - 6 && by < b.y + BH + 6) { b.hp--; const ox = Math.min(Math.abs(bx - b.x), Math.abs(bx - b.x - BW)), oy = Math.min(Math.abs(by - b.y), Math.abs(by - b.y - BH)); if (ox < oy) vx = -vx; else vy = -vy; score += b.hp ? 3 : 6; tone(b.hp ? 300 : 640 + Math.random() * 120, .05); if (!b.hp) burstAt(b.x + BW / 2, b.y + BH / 2); break; } } }
      bricks = bricks.filter(b => b.hp > 0); if (!bricks.length) { score += 40; fb = '¡Libres!'; fT = 1.4; tone(990, .35); deal(); }
      if (by > GH + 10) { lives-=pazHit(); tone(170, .2); fb = lives > 0 ? 'Otra vez' : ''; fT = lives > 0 ? .8 : 0; if (lives <= 0) { over = true; return; } reset(); } },
    draw(c, t) { skyBg(c, th, t); hearts(c, lives, 3); lab(c, th, 'NIVEL ' + lvl, GW - 16, 27, 'right');
      bricks.forEach(b => { c.strokeStyle = b.hp > 1 ? '#5A6276' : '#8E97AE'; c.lineWidth = 4; c.beginPath(); c.ellipse(b.x + BW / 2 - 8, b.y + BH / 2, 10, 6, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(b.x + BW / 2 + 8, b.y + BH / 2, 10, 6, 0, 0, 7); c.stroke(); });
      const g = c.createRadialGradient(bx, by, 1, bx, by, 18); g.addColorStop(0, 'rgba(255,248,220,1)'); g.addColorStop(1, 'rgba(255,214,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(bx, by, 18, 0, 7); c.fill(); c.fillStyle = '#FFFBEA'; c.beginPath(); c.arc(bx, by, 6, 0, 7); c.fill();
      c.fillStyle = th.hx ? '#E2AC55' : '#2FAE7C'; rr(c, pxp - PW / 2, PY, PW, 12, 6); c.fill();
      if (stuck > 0) lab(c, th, 'Arrastrá la barra para que la luz no caiga', GW / 2, 300, 'center');
      lab(c, th, 'Jesús murió para hacernos libres del pecado · Romanos 6:6-7', GW / 2, GH - 14, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}

/* ===== juegos de la Resurrección: la piedra, la luz del amanecer, partir el pan, las pruebas de Tomás, la red llena, la buena noticia y el repaso ===== */
// 1. Correr la piedra (empujá las piedras hasta las marcas de luz)
const STONE_LV = [
  ['#######', '#     #', '# @$ .#', '#     #', '#######'],
  ['#######', '#.  $ #', '#  #  #', '#@ $ .#', '#######'],
  ['########', '#.   . #', '# $  $ #', '#  @   #', '########']
];
function Stone(th, f) {
  let lv = -1, g = [], P = null, score = 0, over = false, moves = 0, left = 0, full = 0, fb = '', fT = 0, won = 0;
  function load() { lv++; if (lv >= STONE_LV.length) { over = true; return; } g = STONE_LV[lv].map(r => r.split('')); g.forEach((r, y) => r.forEach((ch, x) => { if (ch === '@') { P = { x, y }; r[x] = ' '; } })); moves = 0; won = 0; const add = 45 / f; left = lv === 0 ? add : left + add; full = Math.max(full, left); }
  load();
  const cols = () => g[0].length, cs = () => Math.min(46, 330 / cols()), ox = () => (GW - cols() * cs()) / 2, oy = 150;
  const goal = (x, y) => STONE_LV[lv][y][x] === '.' || STONE_LV[lv][y][x] === '*';
  function mv(dx, dy) { if (over || won) return; const nx = P.x + dx, ny = P.y + dy, c = g[ny][nx]; if (c === '#') return;
    if (c === '$') { const bx = nx + dx, by = ny + dy, b = g[by][bx]; if (b === '#' || b === '$') { tone(180, .06); return; } g[by][bx] = '$'; g[ny][nx] = ' '; tone(goal(bx, by) ? 760 : 320, .08); }
    P.x = nx; P.y = ny; moves++;
    const done = g.every((r, y) => r.every((ch, x) => ch !== '$' || goal(x, y))); if (done) { won = 1; score += 40 + Math.max(0, 30 - moves) * 2 + Math.round(left); fb = '¡La piedra está corrida!'; fT = 1.3; tone(990, .35); setTimeout(() => { if (!over) load(); }, 1300); } }
  function reset() { lv--; const l = left; load(); left = l; score = Math.max(0, score - 5); }
  return { get score() { return score }, get over() { return over },
    demo() { const s = cs(), Y = oy + 2.5 * s; return [...MN_T(ox() + 3.5 * s, Y, .7, .35), ...MN_T(ox() + 4.5 * s, Y, .4), ['espera', .6]]; },
    input(k, d) { if (over) return; if (k === 'left') mv(-1, 0); else if (k === 'right') mv(1, 0); else if (k === 'up') mv(0, -1); else if (k === 'down') mv(0, 1);
      else if (k === 'tap') { if (d.y > GH - 70 && Math.abs(d.x - GW / 2) < 80) { reset(); return; } const px = ox() + (P.x + .5) * cs(), py = oy + (P.y + .5) * cs(), dx = d.x - px, dy = d.y - py; if (Math.max(Math.abs(dx), Math.abs(dy)) < cs() * .4) return; if (Math.abs(dx) > Math.abs(dy)) mv(Math.sign(dx), 0); else mv(0, Math.sign(dy)); } },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (!won) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'NIVEL ' + Math.min(lv + 1, STONE_LV.length), 16, 27); lab(c, th, 'Movidas: ' + moves, GW / 2, 96, 'center'); lab(c, th, 'Empujá cada piedra hasta una marca de luz', GW / 2, 120, 'center'); const s = cs(), X = ox();
      g.forEach((r, y) => r.forEach((ch, x) => { const px = X + x * s, py = oy + y * s; if (ch === '#') { c.fillStyle = th.hx ? '#5A4A3A' : '#B49A72'; rr(c, px + 1, py + 1, s - 2, s - 2, 6); c.fill(); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(px + 4, py + s - 8, s - 8, 4); return; }
        c.fillStyle = th.hx ? '#2A2418' : '#E9D7B4'; c.fillRect(px, py, s, s); if (goal(x, y)) { const gg = c.createRadialGradient(px + s / 2, py + s / 2, 2, px + s / 2, py + s / 2, s * .45); gg.addColorStop(0, 'rgba(255,230,140,.95)'); gg.addColorStop(1, 'rgba(255,230,140,0)'); c.fillStyle = gg; c.fillRect(px, py, s, s); }
        if (ch === '$') { c.fillStyle = goal(x, y) ? '#C9B48A' : '#8C8374'; c.beginPath(); c.arc(px + s / 2, py + s / 2, s * .4, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 3; c.beginPath(); c.arc(px + s / 2, py + s / 2, s * .25, 0, 7); c.stroke(); } }));
      const px = X + (P.x + .5) * s, py = oy + (P.y + .5) * s; c.fillStyle = th.hx ? '#E2AC55' : '#2FAE7C'; c.beginPath(); c.arc(px, py - s * .12, s * .2, 0, 7); c.fill(); c.beginPath(); c.moveTo(px - s * .22, py + s * .35); c.lineTo(px, py); c.lineTo(px + s * .22, py + s * .35); c.fill();
      c.fillStyle = 'rgba(127,127,127,.2)'; rr(c, GW / 2 - 70, GH - 60, 140, 36, 18); c.fill(); lab(c, th, '↺ Empezar de nuevo', GW / 2, GH - 37, 'center');
      lab(c, th, '«¡No está aquí! Ha resucitado» · Mateo 28:6', GW / 2, GH - 8, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}
// 2. La luz de la mañana (girá los espejos para llevar la luz hasta la tumba)
function Mirror(th, f) {
  const N = 6; let m = [], src = 0, tgt = 0, score = 0, over = false, round = 0, left = 0, full = 0, fb = '', fT = 0, beam = [], won = 0;
  const cs = 50, ox = (GW - N * cs) / 2, oy = 140;
  function gen() { for (let tries = 0; tries < 400; tries++) { const M = Array.from({ length: N }, () => Array(N).fill(null)), r0 = Math.floor(Math.random() * N); let x = 0, y = r0, dx = 1, dy = 0, seen = new Set(), turns = 0, ok = false;
      for (let s = 0; s < 40; s++) { const k = x + ',' + y; if (seen.has(k)) break; seen.add(k);
        if (s > 0 && Math.random() < .42 && !(x === N - 1 && dx === 1)) { const opts = dx ? [[0, -1], [0, 1]] : [[1, 0]]; const [ndx, ndy] = opts[Math.floor(Math.random() * opts.length)]; M[y][x] = (ndx === -dy && ndy === -dx) ? '/' : '\\'; dx = ndx; dy = ndy; turns++; }
        const nx = x + dx, ny = y + dy; if (nx >= N && dx === 1) { ok = true; break; } if (nx < 0 || ny < 0 || ny >= N || nx >= N) break; x = nx; y = ny; }
      if (ok && turns >= 2 + Math.min(2, round)) { for (let i = 0; i < 3 + round; i++) { const a = Math.floor(Math.random() * N), b = Math.floor(Math.random() * N); if (!M[b][a] && !(b === r0 && a === 0)) M[b][a] = Math.random() < .5 ? '/' : '\\'; } m = M; src = r0; tgt = y; m.forEach(r => r.forEach((v, i) => { if (v && Math.random() < .6) r[i] = v === '/' ? '\\' : '/'; })); return; } } }
  function deal() { round++; won = 0; gen(); trace(); if (won) { m.forEach(r => r.forEach((v, i) => { if (v) r[i] = v === '/' ? '\\' : '/'; })); trace(); } const add = 26 / f; left = round === 1 ? add : left + add; full = Math.max(full, left); }
  function trace() { beam = [[ox - 20, oy + (src + .5) * cs]]; let x = 0, y = src, dx = 1, dy = 0; won = 0; for (let s = 0; s < 80; s++) { beam.push([ox + (x + .5) * cs, oy + (y + .5) * cs]); const v = m[y][x]; if (v === '/') { [dx, dy] = [-dy, -dx]; } else if (v === '\\') { [dx, dy] = [dy, dx]; } const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) { beam.push([ox + (x + .5 + dx * .9) * cs, oy + (y + .5 + dy * .9) * cs]); if (nx >= N && y === tgt) won = 1; break; } x = nx; y = ny; } }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { m = Array.from({ length: N }, () => Array(N).fill(null)); src = 2; tgt = 4; m[2][3] = '/'; m[4][3] = '\\'; m[4][1] = '/'; m[0][4] = '\\'; trace(); return [...MN_T(ox + 3.5 * cs, oy + 2.5 * cs, .7), ['espera', .6]]; },
    input(k, d) { if (over || k !== 'tap' || won) return; const x = Math.floor((d.x - ox) / cs), y = Math.floor((d.y - oy) / cs); if (x < 0 || y < 0 || x >= N || y >= N || !m[y][x]) return; m[y][x] = m[y][x] === '/' ? '\\' : '/'; tone(520, .04); trace();
      if (won) { score += 30 + Math.round(left) * 2; fb = '¡La luz llegó a la tumba!'; fT = 1.3; tone(990, .35); setTimeout(() => { if (!over) deal(); }, 1300); } },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (!won) left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'AMANECER ' + round, 16, 27); lab(c, th, 'Tocá los espejos para llevar la luz hasta la tumba', GW / 2, 118, 'center');
      c.fillStyle = th.hx ? 'rgba(20,16,10,.55)' : 'rgba(255,255,255,.55)'; rr(c, ox - 6, oy - 6, N * cs + 12, N * cs + 12, 12); c.fill();
      c.fillStyle = '#FFD25E'; c.beginPath(); c.arc(ox - 24, oy + (src + .5) * cs, 12 + Math.sin(t * 4) * 2, 0, 7); c.fill();
      c.fillStyle = '#5A4A3A'; rr(c, ox + N * cs + 6, oy + tgt * cs + 4, 26, cs - 8, 10); c.fill(); c.fillStyle = '#1A1612'; rr(c, ox + N * cs + 12, oy + tgt * cs + 12, 14, cs - 20, 6); c.fill();
      m.forEach((r, y) => r.forEach((v, x) => { if (!v) return; const cx = ox + (x + .5) * cs, cy2 = oy + (y + .5) * cs; c.strokeStyle = th.hx ? '#C8CCD4' : '#5A6E8A'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); if (v === '/') { c.moveTo(cx - 16, cy2 + 16); c.lineTo(cx + 16, cy2 - 16); } else { c.moveTo(cx - 16, cy2 - 16); c.lineTo(cx + 16, cy2 + 16); } c.stroke(); }));
      c.strokeStyle = won ? 'rgba(255,240,170,.95)' : 'rgba(255,214,92,.75)'; c.lineWidth = won ? 6 : 4; c.beginPath(); beam.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
      lab(c, th, 'Muy temprano, las mujeres fueron a la tumba · Mateo 28:1', GW / 2, GH - 14, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}
// 3. Partir el pan (intercambiá dos vecinos para formar líneas de tres)
function Match3(th, f) {
  const N = 7, K = 5, cs = 46, ox = (GW - N * cs) / 2, oy = 130; let g = [], sel = null, score = 0, over = false, left = 60 / f + 10, full = left, busy = 0, fb = '', fT = 0, pops = [];
  const rnd = () => Math.floor(Math.random() * K);
  for (let y = 0; y < N; y++) { g.push([]); for (let x = 0; x < N; x++) { let v; do v = rnd(); while ((x > 1 && g[y][x - 1] === v && g[y][x - 2] === v) || (y > 1 && g[y - 1][x] === v && g[y - 2][x] === v)); g[y].push(v); } }
  function find() { const hit = new Set(); for (let y = 0; y < N; y++) for (let x = 0; x < N - 2; x++) { const v = g[y][x]; if (v >= 0 && g[y][x + 1] === v && g[y][x + 2] === v) [0, 1, 2].forEach(i => hit.add(y * N + x + i)); } for (let x = 0; x < N; x++) for (let y = 0; y < N - 2; y++) { const v = g[y][x]; if (v >= 0 && g[y + 1][x] === v && g[y + 2][x] === v) [0, 1, 2].forEach(i => hit.add((y + i) * N + x)); } return hit; }
  function resolve(chain) { const h = find(); if (!h.size) { busy = 0; return; } busy = 1; h.forEach(k => { const x = k % N, y = Math.floor(k / N); pops.push({ x, y, t: 0, v: g[y][x] }); g[y][x] = -1; }); score += h.size * 3 * chain; if (chain > 1) { fb = '¡Cadena ×' + chain + '!'; fT = .8; } tone(500 + chain * 90, .08);
    setTimeout(() => { for (let x = 0; x < N; x++) { const col = []; for (let y = N - 1; y >= 0; y--) if (g[y][x] >= 0) col.push(g[y][x]); for (let y = N - 1, i = 0; y >= 0; y--, i++) g[y][x] = i < col.length ? col[i] : rnd(); } resolve(chain + 1); }, 260); }
  return { get score() { return score }, get over() { return over },
    demo() { g = g.map((q, y) => q.map((_, x) => (x + 2 * y) % K)); g[4][3] = 0; const X = ox + 4.5 * cs; return [...MN_T(X, oy + 3.5 * cs), ...MN_T(X, oy + 4.5 * cs, .4), ['espera', .6]]; },
    input(k, d) { if (over || k !== 'tap' || busy) return; const x = Math.floor((d.x - ox) / cs), y = Math.floor((d.y - oy) / cs); if (x < 0 || y < 0 || x >= N || y >= N) return;
      if (!sel) { sel = { x, y }; return; } if (Math.abs(sel.x - x) + Math.abs(sel.y - y) !== 1) { sel = { x, y }; return; }
      const a = sel; sel = null; [g[a.y][a.x], g[y][x]] = [g[y][x], g[a.y][a.x]]; if (!find().size) { [g[a.y][a.x], g[y][x]] = [g[y][x], g[a.y][a.x]]; tone(200, .06); return; } resolve(1); },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); pops.forEach(p => p.t += dt); pops = pops.filter(p => p.t < .35); left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'PUNTOS ' + score, 16, 27); lab(c, th, 'Tocá dos vecinos para cambiarlos y formá líneas de 3', GW / 2, 112, 'center');
      c.fillStyle = th.hx ? 'rgba(20,16,10,.55)' : 'rgba(255,255,255,.6)'; rr(c, ox - 6, oy - 6, N * cs + 12, N * cs + 12, 12); c.fill();
      const ICON = ['🍞', '🐟', '🍇', '🫒', '🍯']; c.font = '28px serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      g.forEach((r, y) => r.forEach((v, x) => { if (v < 0) return; const cx = ox + (x + .5) * cs, cy2 = oy + (y + .5) * cs; if (sel && sel.x === x && sel.y === y) { c.fillStyle = 'rgba(255,214,92,.6)'; rr(c, cx - cs / 2 + 2, cy2 - cs / 2 + 2, cs - 4, cs - 4, 10); c.fill(); } c.fillText(ICON[v], cx, cy2 + 2); }));
      pops.forEach(p => { c.globalAlpha = 1 - p.t / .35; c.fillText('✨', ox + (p.x + .5) * cs, oy + (p.y + .5) * cs); c.globalAlpha = 1; }); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      lab(c, th, 'Lo reconocieron cuando partió el pan · Lucas 24:30-31', GW / 2, GH - 14, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}
// 4. Las pruebas de Tomás (descubrí la combinación con las pistas)
function Code(th, f) {
  const SY = ['🕊️', '🐟', '🍞', '🪔', '🌿'], L = f < .9 ? 3 : 4, TRIES = 8; let code = [], rows = [], cur = [], score = 0, over = false, round = 0, fb = '', fT = 0, lock = false, lives = 3+pazNew();
  function deal() { round++; code = Array.from({ length: L }, () => Math.floor(Math.random() * SY.length)); rows = []; cur = []; lock = false; }
  deal();
  function check() { let ex = 0, any = 0; const a = code.slice(), b = cur.slice(); for (let i = 0; i < L; i++) if (a[i] === b[i]) { ex++; a[i] = b[i] = -1; } for (let i = 0; i < L; i++) if (b[i] >= 0) { const j = a.indexOf(b[i]); if (j >= 0) { any++; a[j] = -2; } } rows.push({ g: cur.slice(), ex, any }); cur = [];
    if (ex === L) { lock = true; score += 20 + (TRIES - rows.length) * 8; fb = '¡Lo descubriste!'; fT = 1.3; tone(990, .35); setTimeout(() => { if (!over) deal(); }, 1400); }
    else if (rows.length >= TRIES) { lock = true; lives-=pazHit(); fb = 'Era: ' + code.map(i => SY[i]).join(' '); fT = 1.8; tone(180, .2); if (lives <= 0) { setTimeout(() => { over = true; }, 1500); return; } setTimeout(() => { if (!over) deal(); }, 1800); } else tone(420 + ex * 120, .08); }
  const RY = 60, RH = 34, PY = 360;
  return { get score() { return score }, get over() { return over },
    demo() { code = [0, 1, 2, 3].slice(0, L); cur = [1, 3].slice(0, L - 2); return [...MN_T(57, PY + 29), ...MN_T(181, PY + 29, .4), ...MN_T(270, PY + 90, .45), ['espera', .7]]; },
    input(k, d) { if (over || k !== 'tap' || lock) return; for (let i = 0; i < SY.length; i++) { const x = 30 + i * 62; if (d.x > x && d.x < x + 54 && d.y > PY && d.y < PY + 54 && cur.length < L) { cur.push(i); tone(500, .04); return; } }
      if (d.y > PY + 66 && d.y < PY + 110) { if (d.x < GW / 2) cur.pop(); else if (cur.length === L) check(); } },
    update(dt) { fT = Math.max(0, fT - dt); },
    draw(c, t) { skyBg(c, th, t); hearts(c, lives, 3); lab(c, th, 'COMBINACIÓN ' + round + ' · INTENTO ' + Math.min(rows.length + 1, TRIES) + '/' + TRIES, GW - 16, 27, 'right');
      c.textBaseline = 'middle'; for (let r = 0; r < TRIES; r++) { const y = RY + r * RH, row = rows[r] || (r === rows.length ? { g: cur, ex: -1 } : null); c.fillStyle = th.hx ? 'rgba(20,16,10,.5)' : 'rgba(255,255,255,.55)'; rr(c, 20, y, GW - 40, RH - 4, 8); c.fill();
        if (!row) continue; c.font = '20px serif'; c.textAlign = 'center'; for (let i = 0; i < L; i++) c.fillText(row.g[i] != null ? SY[row.g[i]] : '·', 50 + i * 40, y + RH / 2); c.textAlign = 'left';
        if (row.ex >= 0) { for (let i = 0; i < L; i++) { c.fillStyle = i < row.ex ? '#2FAE7C' : i < row.ex + row.any ? '#E9A52C' : 'rgba(127,127,127,.35)'; c.beginPath(); c.arc(GW - 120 + i * 18, y + RH / 2 - 2, 6, 0, 7); c.fill(); } } }
      c.font = '30px serif'; c.textAlign = 'center'; SY.forEach((s, i) => { const x = 30 + i * 62; c.fillStyle = th.hx ? '#2A2418' : '#FFFFFF'; rr(c, x, PY, 54, 54, 12); c.fill(); c.fillText(s, x + 27, PY + 29); });
      c.font = '900 14px Nunito,sans-serif'; c.fillStyle = 'rgba(127,127,127,.2)'; rr(c, 24, PY + 66, GW / 2 - 34, 40, 20); c.fill(); rr(c, GW / 2 + 10, PY + 66, GW / 2 - 34, 40, 20); c.fill(); c.fillStyle = INK(th); c.fillText('← Borrar', GW / 4 + 4, PY + 87); c.fillText(cur.length === L ? 'Probar ✓' : 'Elegí ' + (L - cur.length) + ' más', GW * .75 - 4, PY + 87); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      lab(c, th, 'Verde: lugar justo · Naranja: está, en otro lugar', GW / 2, PY - 8, 'center'); lab(c, th, 'Tomás creyó cuando vio a Jesús · Juan 20:27-29', GW / 2, GH - 8, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.2); } };
}
// 5. La red llena (guiá la barca y juntá los peces sin chocar con la red)
function Snake(th, f) {
  const CS = 24, CW = 15, CH = 16, OX = (GW - CW * CS) / 2, OY = 70; let body = [{ x: 7, y: 8 }], dir = { x: 1, y: 0 }, nd = dir, grow = 3, fish = null, score = 0, over = false, acc = 0, n = 0, fb = '', fT = 0;
  const place = () => { do fish = { x: Math.floor(Math.random() * CW), y: Math.floor(Math.random() * CH) }; while (body.some(b => b.x === fish.x && b.y === fish.y)); };
  place();
  const turn = (x, y) => { if (x === -dir.x && y === -dir.y) return; nd = { x, y }; };
  return { get score() { return score }, get over() { return over },
    demo() { body = [{ x: 5, y: 8 }]; dir = nd = { x: 1, y: 0 }; fish = { x: 9, y: 12 }; return [['va', OX + 9.5 * CS, OY + 14 * CS, .55], ['espera', () => body[0].x >= 9 || body[0].y > 8, 2.5], ['baja'], ['espera', .1], ['sube'], ['espera', () => n > 0, 2.5], ['espera', .4]]; },
    input(k, d) { if (over) return; if (k === 'left') turn(-1, 0); else if (k === 'right') turn(1, 0); else if (k === 'up') turn(0, -1); else if (k === 'down') turn(0, 1);
      else if (k === 'tap') { const h = body[0], dx = d.x - (OX + (h.x + .5) * CS), dy = d.y - (OY + (h.y + .5) * CS); if (dir.x) turn(0, Math.sign(dy) || 1); else turn(Math.sign(dx) || 1, 0); } },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); acc += dt; const step = 1 / (5.5 * f + n * .08); while (acc >= step) { acc -= step; dir = nd; const h = { x: (body[0].x + dir.x + CW) % CW, y: (body[0].y + dir.y + CH) % CH };
        if (body.some((b, i) => i < body.length - 1 && b.x === h.x && b.y === h.y)) { over = true; tone(160, .3); return; } body.unshift(h);
        if (h.x === fish.x && h.y === fish.y) { n++; score += 10; grow += 1; tone(700 + Math.min(n, 20) * 20, .07); if (n % 10 === 0) { fb = n + ' peces'; fT = .8; } place(); } if (grow > 0) grow--; else body.pop(); } },
    draw(c, t) { skyBg(c, th, t); lab(c, th, 'PECES ' + n + ' · ¡ellos sacaron 153!', 16, 27);
      const g = c.createLinearGradient(0, OY, 0, OY + CH * CS); g.addColorStop(0, th.hx ? '#2E5A66' : '#5FB4E6'); g.addColorStop(1, th.hx ? '#1E3A44' : '#3E8AC0'); c.fillStyle = g; rr(c, OX - 4, OY - 4, CW * CS + 8, CH * CS + 8, 12); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; for (let i = 0; i < 6; i++) { c.beginPath(); const yy = OY + 30 + i * 64 + Math.sin(t + i) * 4; c.moveTo(OX, yy); c.quadraticCurveTo(GW / 2, yy + 8, OX + CW * CS, yy); c.stroke(); }
      c.font = '18px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🐟', OX + (fish.x + .5) * CS, OY + (fish.y + .5) * CS + Math.sin(t * 5) * 2);
      body.forEach((b, i) => { const x = OX + (b.x + .5) * CS, y = OY + (b.y + .5) * CS; if (i === 0) { c.fillStyle = '#8A5A3A'; rr(c, x - 11, y - 8, 22, 16, 6); c.fill(); c.fillStyle = '#EFE6D2'; c.fillRect(x - 1, y - 14, 3, 12); } else { c.strokeStyle = 'rgba(232,221,198,.85)'; c.lineWidth = 2; c.strokeRect(x - 8, y - 8, 16, 16); c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + 8, y); c.moveTo(x, y - 8); c.lineTo(x, y + 8); c.stroke(); } });
      c.textAlign = 'left'; c.textBaseline = 'alphabetic'; lab(c, th, 'Deslizá o tocá para girar. ¡No choques con tu red!', GW / 2, OY + CH * CS + 22, 'center'); lab(c, th, 'Echaron la red y sacaron 153 peces · Juan 21:6, 11', GW / 2, GH - 10, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}
// 6. La buena noticia (un toque y la noticia se contagia de persona en persona)
function Chain(th, f) {
  let ppl = [], waves = [], used = false, score = 0, over = false, round = 0, need = 0, reached = 0, fb = '', fT = 0, wait = 0, fails = 0;
  function deal() { round++; used = false; waves = []; reached = 0; const n = 26 + round * 4; need = Math.min(n - 4, Math.round(n * (.25 + round * .07))); ppl = Array.from({ length: n }, () => ({ x: 20 + Math.random() * (GW - 40), y: 90 + Math.random() * 380, vx: (Math.random() - .5) * 40 * f, vy: (Math.random() - .5) * 40 * f, on: false, c: ['#C0392B', '#2E6EB0', '#2FAE7C', '#E9A52C', '#8E44AD'][Math.floor(Math.random() * 5)] })); }
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { ppl.forEach((p, i) => { const r = 27 * Math.sqrt(i + .6); p.x = GW / 2 + Math.cos(i * 2.4) * r; p.y = 285 + Math.sin(i * 2.4) * r; p.vx *= .15; p.vy *= .15; }); return [...MN_T(GW / 2, 285, .7), ['espera', 1.3]]; },
    input(k, d) { if (over || k !== 'tap' || used || wait > 0) return; used = true; waves.push({ x: d.x, y: d.y, r: 0, t: 0 }); tone(660, .1); },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (wait > 0) { wait -= dt; if (wait <= 0) deal(); return; }
      ppl.forEach(p => { if (p.on) return; p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < 14 || p.x > GW - 14) p.vx *= -1; if (p.y < 84 || p.y > 476) p.vy *= -1; });
      waves.forEach(w => { w.t += dt; w.r = Math.min(46, w.t * 90); }); waves = waves.filter(w => w.t < 1.6);
      ppl.forEach(p => { if (p.on) return; if (waves.some(w => (w.x - p.x) ** 2 + (w.y - p.y) ** 2 < (w.r + 8) ** 2)) { p.on = true; reached++; score += 3; waves.push({ x: p.x, y: p.y, r: 0, t: 0 }); tone(500 + reached * 12, .04); } });
      if (used && !waves.length) { if (reached >= need) { score += 20 + (reached - need) * 3; fb = '¡La noticia llegó a ' + reached + '!'; fT = 1.3; tone(990, .3); } else { fails++; fb = 'Llegó a ' + reached + ' de ' + need; fT = 1.3; tone(200, .2); if (fails >= 3) { over = true; return; } } wait = 1.4; if (round >= 6 && reached >= need) { setTimeout(() => { over = true; }, 1300); } } },
    draw(c, t) { skyBg(c, th, t); hearts(c, 3 - fails, 3); lab(c, th, 'RONDA ' + round + ' · META ' + reached + '/' + need, GW - 16, 27, 'right'); if (!used) lab(c, th, 'Tocá una vez: la buena noticia se contagia', GW / 2, 66, 'center');
      waves.forEach(w => { c.strokeStyle = `rgba(255,214,92,${1 - w.t / 1.6})`; c.lineWidth = 3; c.beginPath(); c.arc(w.x, w.y, w.r, 0, 7); c.stroke(); c.fillStyle = `rgba(255,240,180,${.25 * (1 - w.t / 1.6)})`; c.fill(); });
      ppl.forEach(p => { c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y + 4, 7, Math.PI, 0); c.fill(); c.fillStyle = '#E6B691'; c.beginPath(); c.arc(p.x, p.y - 6, 5, 0, 7); c.fill(); if (p.on) { c.fillStyle = '#FFD25E'; c.beginPath(); c.arc(p.x, p.y - 16, 3 + Math.sin(t * 6) * .8, 0, 7); c.fill(); } });
      lab(c, th, 'Vayan y hagan discípulos de todas las naciones · Mateo 28:19', GW / 2, GH - 10, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.4); } };
}
// 7. Repaso con caída (soltá la piedrita sobre la respuesta correcta)
function Plinko(th, f) {
  const pool = () => { const E = (typeof EXAMS !== 'undefined' && EXAMS.resurreccion) || []; return E.filter(q => q.t === 'mc' || q.t === 'tf').map(q => q.t === 'tf' ? { q: q.q, o: ['Verdadero', 'Falso'], a: q.a ? 0 : 1 } : { q: q.q, o: q.o.slice(0, 3), a: q.a < 3 ? q.a : 0 }); };
  let Q = shuffle(pool()), qi = -1, cur = null, ball = null, score = 0, over = false, lives = 3+pazNew(), fb = '', fT = 0, wait = 0; const pegs = [];
  for (let r = 0; r < 6; r++) for (let i = 0; i < 7 + (r % 2); i++) pegs.push({ x: 30 + i * 46 + (r % 2 ? -23 : 0), y: 190 + r * 40 });
  function deal() { qi++; if (qi >= Q.length) { if (!Q.length) { over = true; return; } Q = shuffle(Q); qi = 0; } const q = Q[qi], ord = shuffle(q.o.map((_, i) => i)); cur = { q: q.q, o: ord.map(i => q.o[i]), a: ord.indexOf(q.a) }; ball = null; }
  deal();
  const slotW = () => GW / cur.o.length;
  return { get score() { return score }, get over() { return over },
    demo() { cur = { q: 'Leé la pregunta', o: ['✖', '✔', '✖'], a: 1 }; return [...MN_T(GW / 2, 164, .7), ['espera', () => score > 0, 2.6], ['espera', .5]]; },
    input(k, d) { if (over || k !== 'tap' || ball || wait > 0) return; ball = { x: Math.max(14, Math.min(GW - 14, d.x)), y: 160, vx: 0, vy: 0 }; ball.tx = ball.x; tone(560, .05); },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (wait > 0) { wait -= dt; if (wait <= 0) deal(); return; } if (!ball) return;
      const sub = 4; for (let s = 0; s < sub; s++) { const h = dt / sub; ball.vy += 520 * h; ball.vx += (ball.tx - ball.x) * 9 * h; ball.vx *= 1 - 2.2 * h; /* sin azar: rebota en los clavitos pero vuelve a la columna donde la soltaste */ ball.x += ball.vx * h; ball.y += ball.vy * h; if (ball.x < 8) { ball.x = 8; ball.vx = Math.abs(ball.vx); } if (ball.x > GW - 8) { ball.x = GW - 8; ball.vx = -Math.abs(ball.vx); }
        for (const p of pegs) { const dx = ball.x - p.x, dy = ball.y - p.y, dd = Math.hypot(dx, dy); if (dd < 12 && dd > 0) { const nx = dx / dd, ny = dy / dd, vn = ball.vx * nx + ball.vy * ny; if (vn < 0) { ball.vx -= 1.6 * vn * nx; ball.vy -= 1.6 * vn * ny; } ball.x = p.x + nx * 12; ball.y = p.y + ny * 12; } } }
      if (ball.y > 440) { const slot = Math.min(cur.o.length - 1, Math.floor(ball.x / slotW())); if (slot === cur.a) { score += 20; fb = '¡Correcto!'; tone(880, .25); } else { lives-=pazHit(); fb = 'Era: ' + cur.o[cur.a]; tone(180, .2); if (lives <= 0) { fT = 1.6; setTimeout(() => { over = true; }, 1500); wait = 9; return; } } fT = 1.4; wait = 1.6; ball.y = 440; } },
    draw(c, t) { skyBg(c, th, t); hearts(c, lives, 3); card(c, th, 14, 46, GW - 28, 96); c.fillStyle = INK(th); c.font = '800 14px Nunito,sans-serif'; c.textAlign = 'center';
      const words = TT(cur.q).split(' '); let line = '', y = 72; words.forEach(w => { if (c.measureText(line + w).width > GW - 60) { c.fillText(line, GW / 2, y); line = ''; y += 19; } line += w + ' '; }); c.fillText(line, GW / 2, y);
      pegs.forEach(p => { c.fillStyle = th.hx ? '#C9B48A' : '#8A7256'; c.beginPath(); c.arc(p.x, p.y, 4, 0, 7); c.fill(); });
      cur.o.forEach((o, i) => { const x = i * slotW(); c.fillStyle = wait > 0 && i === cur.a ? 'rgba(47,174,124,.55)' : th.hx ? 'rgba(20,16,10,.55)' : 'rgba(255,255,255,.75)'; rr(c, x + 3, 444, slotW() - 6, 66, 10); c.fill(); c.fillStyle = INK(th); c.font = '800 12px Nunito,sans-serif'; const ws = o.split(' '); let ln = '', yy = 464; ws.forEach(w => { if (c.measureText(ln + w).width > slotW() - 14) { c.fillText(ln, x + slotW() / 2, yy); ln = ''; yy += 14; } ln += w + ' '; }); c.fillText(ln, x + slotW() / 2, yy); });
      c.textAlign = 'left'; if (ball) { c.fillStyle = '#FFD25E'; c.beginPath(); c.arc(ball.x, ball.y, 8, 0, 7); c.fill(); } else lab(c, th, 'Tocá arriba para soltar la piedrita', GW / 2, 166, 'center'); if (fT > 0) banner(c, th, fb, fT * 1.2); } };
}


/* ===== minijuegos por concepto del material (canal 5): uno por etapa, ninguno repite mecánica ===== */
const MG_INK = th => th.hx ? '#F3E6CC' : '#22324F', MG_CARD = th => th.hx ? 'rgba(28,22,14,.86)' : 'rgba(255,255,255,.92)', MG_ED = th => th.hx ? 'rgba(233,195,122,.5)' : 'rgba(34,64,127,.25)';
function mgText(c, th, t, x, y, w, size, al) { c.fillStyle = MG_INK(th); c.font = `800 ${size || 14}px Nunito,sans-serif`; c.textAlign = al || 'left'; wrapT(c, t, w).forEach((l, i) => c.fillText(l, x, y + i * ((size || 14) + 5))); c.textAlign = 'left'; }
function mgBtn(c, th, b, hot) { c.fillStyle = hot ? (th.hx ? 'rgba(233,195,122,.35)' : 'rgba(255,210,94,.6)') : MG_CARD(th); rr(c, b.x, b.y, b.w, b.h, 12); c.fill(); c.strokeStyle = MG_ED(th); c.lineWidth = 1.5; c.stroke(); mgText(c, th, b.t, b.x + 10, b.y + 20, b.w - 20, 13); }
const mgHit = (b, d) => d && d.x >= b.x && d.x <= b.x + b.w && d.y >= b.y && d.y <= b.y + b.h;
// I · La carpa entre nosotros: armá la carpa pieza por pieza y se va completando Juan 1:14
function Tent(th, f) {
  const V = TT('Entonces la Palabra se hizo hombre y vino a vivir entre nosotros.').split(' '), P = [['Estacas', '📍'], ['Palo del frente', '🪵'], ['Palo de atrás', '🪵'], ['Cumbrera', '➖'], ['La lona', '⛺'], ['Las cuerdas', '🪢'], ['La puerta', '🚪'], ['Una lámpara', '🪔'], ['La alfombra', '🟫'], ['¡A vivir adentro!', '🏠']];
  let step = 0, score = 0, left = 45 / f, full = left, over = false, fb = '', fT = 0, opts = [];
  const deal = () => { const want = step, pool = shuffle([...Array(P.length).keys()].filter(i => i !== want)).slice(0, 2); opts = shuffle([want, ...pool]).map((i, k) => ({ i, x: 20 + k * 112, y: 410, w: 104, h: 70, t: P[i][1] + ' ' + P[i][0] })); };
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { const q = () => opts.find(o => o.i === step), X = () => q().x + 52, Y = () => 448; return [...MN_T(X, Y), ...MN_T(X, Y)]; },
    input(k, d) { if (over || k !== 'tap') return; const b = opts.find(o => mgHit(o, d)); if (!b) return; if (b.i === step) { step++; score += 30; burstAt(b.x + b.w / 2, b.y); fb = '¡Bien!'; fT = .6; if (step >= P.length) { score += Math.round(left * 4); over = true; return; } deal(); } else { left -= 3; fb = 'Esa pieza va después'; fT = .9; } },
    update(dt) { if (over) return; left -= dt; fT = Math.max(0, fT - dt); if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'ARMÁ LA CARPA', 16, 27);
      const k = step / P.length, cx = GW / 2, base = 330; c.fillStyle = th.hx ? '#5A4A32' : '#C9B48A'; c.fillRect(30, base, GW - 60, 6);
      // cada pieza armada se ve sólida; la que sigue aparece como un contorno punteado, que es la pista
      const piece = (i, ghost) => { c.save(); if (ghost) { c.globalAlpha = .35 + .2 * Math.sin(t * 5); c.setLineDash([5, 4]); c.strokeStyle = MG_INK(th); c.lineWidth = 2; }
        const sh = (fill, path) => { c.beginPath(); path(); if (ghost) c.stroke(); else { c.fillStyle = fill; c.fill(); } };
        const rect = (x, y, w, h) => () => c.rect(x, y, w, h);
        if (i === 0) [cx - 116, cx + 110, cx - 74, cx + 68].forEach(x => sh('#5A3A22', rect(x, base - 6, 6, 14)));
        if (i === 1) sh('#7A5532', rect(cx - 70, base - 110, 6, 110)); if (i === 2) sh('#7A5532', rect(cx + 64, base - 110, 6, 110)); if (i === 3) sh('#7A5532', rect(cx - 70, base - 116, 140, 6));
        if (i === 4) sh(th.hx ? '#B89A6A' : '#E8D7B0', () => { c.moveTo(cx - 110, base); c.lineTo(cx, base - 118); c.lineTo(cx + 110, base); c.closePath(); });
        if (i === 5) { if (ghost) { c.beginPath(); c.moveTo(cx, base - 118); c.lineTo(cx - 116, base); c.moveTo(cx, base - 118); c.lineTo(cx + 116, base); c.stroke(); } else { c.strokeStyle = '#3A2A1A'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, base - 118); c.lineTo(cx - 116, base); c.moveTo(cx, base - 118); c.lineTo(cx + 116, base); c.stroke(); } }
        if (i === 6) sh('#3A2A1A', () => { c.moveTo(cx - 22, base); c.lineTo(cx, base - 50); c.lineTo(cx + 22, base); c.closePath(); });
        if (i === 7) sh('#FFD27A', () => c.arc(cx, base - 20, 5 + Math.sin(t * 6), 0, 7)); if (i === 8) sh('#8A3A2A', rect(cx - 60, base - 2, 120, 4));
        if (i === 9) sh('#FFD27A', () => c.arc(cx, base - 140, 6, 0, 7)); c.restore(); };
      for (let i = 0; i < Math.min(step, P.length); i++) piece(i, false); if (step < P.length) piece(step, true);
      const shown = Math.round(V.length * k); c.fillStyle = MG_CARD(th); rr(c, 16, 46, GW - 32, 86, 14); c.fill(); mgText(c, th, V.slice(0, shown).join(' ') + (shown < V.length ? ' …' : ''), 28, 74, GW - 56, 16); lab(c, th, TT('Juan 1:14') + ' · ' + I18N.BV, 28, 122);
      lab(c, th, 'La pieza que sigue está punteada en el dibujo', 20, 400); opts.forEach(o => mgBtn(c, th, o)); if (fT > 0) mgText(c, th, fb, GW / 2, 370, 300, 15, 'center'); } };
}
// II · Cuatro raíces: Jesús crecía en sabiduría, estatura, el favor de Dios y el de la gente (Lucas 2:52)
function Roots(th, f) {
  const B = [['Sabiduría', '📜', '#6A8ADA'], ['Estatura', '🪵', '#C08A3A'], ['Dios', '🙏', '#E8C46A'], ['Gente', '🤝', '#7AB84A']];
  let v = [.6, .6, .6, .6], score = 0, left = 50 / f, full = left, over = false, tasks = [], sp = 0, tt = 0;
  return { get score() { return score }, get over() { return over },
    demo() { sp = 99; v = [.62, .22, .6, .3]; tasks = [[1, 110, 225], [3, 250, 285], [0, 290, 180]].map(([b, x, y]) => ({ b, x, y, t: 9 })); return [...MN_T(110, 225), ...MN_T(250, 285)]; },
    input(k, d) { if (over || k !== 'tap') return; const i = tasks.findIndex(q => Math.hypot(q.x - d.x, q.y - d.y) < 30); if (i < 0) return; const q = tasks[i]; v[q.b] = Math.min(1, v[q.b] + .22); burstAt(q.x, q.y); tasks.splice(i, 1); score += 5; },
    update(dt) { if (over) return; tt += dt; left -= dt; if (left <= 0) { left = 0; over = true; } v = v.map(x => Math.max(0, x - dt * (.05 + tt * .0012) * f)); if (Math.min(...v) > .3) score += dt * 6; if (Math.min(...v) <= 0) over = true;
      sp -= dt; if (sp <= 0) { sp = .9 / f; const b = Math.floor(Math.random() * 4); tasks.push({ b, x: 40 + Math.random() * (GW - 80), y: 150 + Math.random() * 180, t: 2.6 }); } tasks.forEach(q => q.t -= dt); tasks = tasks.filter(q => q.t > 0); },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'CUATRO RAÍCES', 16, 27); mgText(c, th, 'Tocá las tareas para que ninguna raíz se seque.', 16, 58, GW - 32, 13);
      tasks.forEach(q => { c.globalAlpha = Math.min(1, q.t); c.font = '30px serif'; c.textAlign = 'center'; c.fillText(B[q.b][1], q.x, q.y + 10); c.textAlign = 'left'; c.globalAlpha = 1; });
      B.forEach(([n, ic, col], i) => { const x = 18 + i * 85, y = 360, h = 130; c.fillStyle = MG_CARD(th); rr(c, x, y, 70, h, 12); c.fill(); c.fillStyle = col; rr(c, x + 8, y + 8 + (h - 46) * (1 - v[i]), 54, (h - 46) * v[i], 8); c.fill(); c.font = '20px serif'; c.textAlign = 'center'; c.fillText(ic, x + 35, y + h - 18); c.textAlign = 'left'; lab(c, th, n, x + 35, y + h - 2, 'center'); }); } };
}
// III · Tres voces en el desierto: a cada tentación, la respuesta de la Escritura bien entendida (Deuteronomio)
function Voices(th, f) {
  const R = [['Si sos el Hijo de Dios, convertí estas piedras en pan.', ['La gente vive de cada palabra que sale de la boca de Dios, además del pan (Deuteronomio 8:3).', 1], ['Está escrito que Dios mandará a sus ángeles para cuidarte: usalo a tu favor.', 0], ['Tenés hambre: usá tu poder para vos.', 0]],
    ['Tirate desde lo más alto del templo: los ángeles te van a sostener.', ['No hay que poner a prueba al Señor (Deuteronomio 6:16).', 1], ['Si un versículo lo dice, hacelo aunque sea para probar a Dios.', 0], ['Así todos van a ver que sos especial.', 0]],
    ['Todo esto te doy si me adorás.', ['Solo a Dios hay que adorar y servir (Deuteronomio 6:13).', 1], ['Es un atajo para llegar al trono sin la cruz.', 0], ['Una vez no cuenta.', 0]],
    // las mismas tres voces, hoy: la respuesta de Jesús sigue sirviendo
    ['Necesitás tener más cosas para ser alguien.', ['La gente vive de cada palabra que sale de la boca de Dios (Deuteronomio 8:3). Lo que soy viene de Él.', 1], ['Primero conseguí todo, después pensá en Dios.', 0], ['Lo que tenés muestra cuánto valés.', 0]],
    ['Si Dios de verdad te quiere, que te lo demuestre ahora con lo que le pediste.', ['No hay que poner a prueba al Señor (Deuteronomio 6:16). Su amor ya se mostró en Jesús.', 1], ['Ponele una fecha: si no responde, no existe.', 0], ['Buscá un versículo que te prometa lo que querés y exigíselo.', 0]],
    ['Todos en el grupo lo hacen. Si no lo hacés, te vas a quedar solo.', ['Solo a Dios hay que adorar y servir (Deuteronomio 6:13). Lo que Él dice vale más que lo que dice el grupo.', 1], ['Hacelo y después pedí perdón: Dios entiende.', 0], ['Si es para pertenecer, una vez no cuenta.', 0]]];
  let i = 0, score = 0, lives = 3, over = false, opts = [], fb = '', fT = 0, order = [0, 1, 2, 3, 4, 5];
  const deal = () => { const r = R[order[i]]; opts = shuffle(r.slice(1).map((o, k) => ({ t: o[0], ok: o[1] }))).map((o, k) => Object.assign(o, { x: 16, y: 256 + k * 86, w: GW - 32, h: 76 })); };
  deal();
  return { get score() { return score }, get over() { return over },
    demo() { return [...MN_P(190, 296), ...MN_P(190, 382), ...MN_P(190, 468)]; },
    input(k, d) { if (over || k !== 'tap' || fT > 0) return; const b = opts.find(o => mgHit(o, d)); if (!b) return; const hoy = order[i] >= 3; if (b.ok) { score += 40; fb = hoy ? '✔ La misma respuesta de Jesús sirve hoy.' : '✔ Así respondió Jesús, con la Escritura bien entendida.'; burstAt(b.x + b.w / 2, b.y); } else { lives--; fb = hoy ? '✖ Esa voz no viene de Dios. Sos hijo amado de Dios: eso va primero.' : '✖ Esa voz no viene de Dios. La identidad de Hijo amado va primero.'; } fT = 1.8; },
    update(dt) { if (over) return; if (fT > 0) { fT -= dt; if (fT <= 0) { i++; if (i >= order.length || lives <= 0) { over = true; return; } deal(); } } },
    draw(c, t) { skyBg(c, th, t); lab(c, th, 'TRES VOCES EN EL DESIERTO · ' + '❤'.repeat(Math.max(0, lives)), 16, 27); c.fillStyle = MG_CARD(th); rr(c, 16, 50, GW - 32, 140, 16); c.fill(); lab(c, th, order[Math.min(i, order.length - 1)] >= 3 ? 'LA MISMA VOZ, HOY · ' + (i + 1) + ' DE ' + order.length : 'LA TENTACIÓN · ' + (i + 1) + ' DE ' + order.length, 30, 76); mgText(c, th, R[order[Math.min(i, order.length - 1)]][0], 30, 104, GW - 60, 17);
      opts.forEach(o => mgBtn(c, th, o, fT > 0 && o.ok)); if (fT > 0) { c.fillStyle = th.hx ? 'rgba(14,10,4,.9)' : 'rgba(255,255,255,.95)'; rr(c, 16, 196, GW - 32, 48, 12); c.fill(); mgText(c, th, fb, 28, 214, GW - 56, 12); } } };
}
// IV · Semilla de mostaza: el reino ya llegó y todavía no del todo; tu semilla crece de una partida a la otra
function Mustard(th, f) {
  const p = P(); p.mat = p.mat || {}; let g = p.mat.must || 0, score = 0, left = 35 / f, full = left, over = false, weeds = [], water = .6, sp = 0, birds = [];
  return { get score() { return score }, get over() { return over },
    demo() { sp = 99; water = .3; weeds = [{ x: 120, y: 446 }, { x: 255, y: 452 }]; return [...MN_T(200, 84), ...MN_T(122, 438), ...MN_T(257, 444)]; },
    input(k, d) { if (over || k !== 'tap') return; const w = weeds.findIndex(q => Math.hypot(q.x - d.x, q.y - d.y) < 26); if (w >= 0) { burstAt(weeds[w].x, weeds[w].y); weeds.splice(w, 1); score += 8; return; } if (d.y < 120) { water = Math.min(1, water + .25); score += 2; } },
    update(dt) { if (over) return; left -= dt; if (left <= 0) { left = 0; over = true; p.mat.must = g; save(); return; } water = Math.max(0, water - dt * .07 * f); sp -= dt; if (sp <= 0) { sp = 1.4 / f; weeds.push({ x: 60 + Math.random() * (GW - 120), y: 420 + Math.random() * 50 }); }
      const ok = water > .25 && weeds.length < 4; if (ok) { g = Math.min(1, g + dt * .006); score += dt * 4; } if (g >= 1 && birds.length < 4 && Math.random() < dt) birds.push({ x: Math.random() * GW, y: 60, t: 0 }); birds.forEach(b => { b.t += dt; }); },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'MOSTAZA · ' + Math.round(g * 100) + '%', 16, 27); c.fillStyle = 'rgba(120,160,220,.6)'; rr(c, 16, 50, GW - 32, 60, 12); c.fill(); mgText(c, th, '☁ Tocá la nube para regar · sacá los yuyos', 28, 86, GW - 56, 13);
      c.fillStyle = 'rgba(90,140,220,.7)'; rr(c, 16, 116, (GW - 32) * water, 6, 3); c.fill(); c.fillStyle = th.hx ? '#4A3626' : '#8A6A44'; c.fillRect(0, 470, GW, 50);
      const h = 12 + g * 300, cx = GW / 2; c.strokeStyle = '#6E5034'; c.lineWidth = 3 + g * 10; c.beginPath(); c.moveTo(cx, 470); c.lineTo(cx, 470 - h); c.stroke();
      if (g > .15) { c.fillStyle = '#6E9A3A'; const r = 8 + g * 90; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(cx + Math.cos(k) * r * .6, 470 - h + Math.sin(k * 2) * r * .3, r * .55, 0, 7); c.fill(); } }
      weeds.forEach(q => { c.font = '22px serif'; c.textAlign = 'center'; c.fillText('🌿', q.x, q.y); c.textAlign = 'left'; }); birds.forEach(b => { c.font = '18px serif'; c.fillText('🐦', cx - 40 + (b.x % 80), 470 - h - 10 + Math.sin(b.t * 3) * 6); });
      if (g >= 1) mgText(c, th, 'Una semilla mínima se hizo árbol y los pájaros anidan en sus ramas.', GW / 2, 160, GW - 40, 13, 'center'); } };
}
// VI · La sorpresa: escuchá la parábola y tocá el momento donde está la sorpresa
function Surprise(th, f) {
  const S2 = [{ n: 'El buen samaritano', L: ['Un hombre bajaba de Jerusalén a Jericó.', 'Lo asaltaron y lo dejaron medio muerto.', 'Pasó un sacerdote y siguió de largo.', 'Pasó un levita y también siguió de largo.', 'Pasó un samaritano, y sintió compasión.', 'Le vendó las heridas y lo llevó a una posada.'], s: 4, why: 'Judíos y samaritanos tenían siglos de enemistad: que el héroe fuera un samaritano era escandaloso.' },
    { n: 'El hijo que vuelve', L: ['El hijo menor gastó toda su herencia.', 'Con hambre, decidió volver a la casa de su padre.', 'Ensayó lo que iba a decir: que lo tomara como empleado.', 'El padre lo vio de lejos y corrió hacia él.', 'Lo abrazó, lo besó y organizó una fiesta.'], s: 3, why: 'En esa cultura un hombre mayor no corría en público: el padre deja de lado su dignidad por su hijo.' }];
  let k = 0, line = 0, lt = 0, score = 0, over = false, fb = '', fT = 0, done = false; const btn = { x: 60, y: 430, w: GW - 120, h: 60, t: '¡Acá está la sorpresa!' };
  return { get score() { return score }, get over() { return over },
    demo() { line = 1; lt = 2 / f; return [['va', 190, 462, .6], ['espera', .9], ...MN_P(190, 462, .1)]; },
    input(kk, d) { if (over || kk !== 'tap' || done) return; if (!mgHit(btn, d)) return; const st = S2[k]; if (line === st.s) { score += 60; fb = '✔ ' + st.why; } else if (line < st.s) { fb = 'Todavía no: esperá un poco más.'; score = Math.max(0, score - 5); return; } else { score += 20; fb = 'Casi: la sorpresa fue un poco antes. ' + st.why; } done = true; fT = 3.2; },
    update(dt) { if (over) return; if (done) { fT -= dt; if (fT <= 0) { k++; line = 0; lt = 0; done = false; if (k >= S2.length) over = true; } return; } lt += dt; if (lt > 2.4 / f) { lt = 0; line++; if (line >= S2[k].L.length) { fb = 'Se te pasó. ' + S2[k].why; done = true; fT = 3.2; line = S2[k].L.length - 1; } } },
    draw(c, t) { skyBg(c, th, t); lab(c, th, 'LA SORPRESA · ' + S2[Math.min(k, S2.length - 1)].n.toUpperCase(), 16, 27); const st = S2[Math.min(k, S2.length - 1)];
      st.L.slice(0, line + 1).forEach((l, i) => { c.globalAlpha = i === line ? 1 : .55; mgText(c, th, l, 20, 70 + i * 52, GW - 40, 15); c.globalAlpha = 1; }); mgBtn(c, th, btn, false); if (done) { c.fillStyle = th.hx ? 'rgba(14,10,4,.9)' : 'rgba(255,255,255,.95)'; rr(c, 16, 360, GW - 32, 60, 12); c.fill(); mgText(c, th, fb, 26, 380, GW - 52, 12); } } };
}
// VII · La mesa de la Pascua: cada cosa en la mesa tiene un significado, y Jesús le da un sentido nuevo al pan y a la copa
function Seder(th, f) {
  const I = [['🍞 Pan sin levadura', 'por el apuro de la salida de Egipto'], ['🌿 Hierbas amargas', 'por la amargura de la esclavitud'], ['🐑 Cordero', 'la sangre en las puertas protegió a las familias'], ['🍷 La copa', 'se bebían varias copas mientras se contaba la historia']];
  let sel = -1, done = [], score = 0, over = false, fb = '', fT = 0, order = shuffle([0, 1, 2, 3]), end = 0;
  const items = I.map((x, i) => ({ i, x: 16, y: 70 + i * 80, w: 130, h: 70, t: x[0] })), mean = order.map((i, k) => ({ i, x: 154, y: 70 + k * 80, w: GW - 170, h: 70, t: I[i][1] }));
  return { get score() { return score }, get over() { return over },
    demo() { return [...MN_T(80, 108), ...MN_P(250, 108), ...MN_P(250, 188), ...MN_P(250, 268)]; },
    input(k, d) { if (over || k !== 'tap') return; if (end) { if (end > 1.5) over = true; return; } const a = items.find(o => mgHit(o, d) && !done.includes(o.i)); if (a) { sel = a.i; return; } const m = mean.find(o => mgHit(o, d) && !done.includes(o.i)); if (m && sel >= 0) { if (m.i === sel) { done.push(sel); score += 40; burstAt(m.x + 40, m.y); fb = '✔'; if (done.length === 4) end = .01; } else { fb = 'No es ese el significado.'; score = Math.max(0, score - 5); } sel = -1; fT = .8; } },
    update(dt) { fT = Math.max(0, fT - dt); if (end) end += dt; },
    draw(c, t) { skyBg(c, th, t); lab(c, th, 'LA MESA DE LA PASCUA', 16, 27); mgText(c, th, 'Tocá una cosa de la mesa y después su significado.', 16, 50, GW - 32, 12);
      items.forEach(o => { c.globalAlpha = done.includes(o.i) ? .4 : 1; mgBtn(c, th, o, sel === o.i); c.globalAlpha = 1; }); mean.forEach(o => { c.globalAlpha = done.includes(o.i) ? .4 : 1; mgBtn(c, th, o); c.globalAlpha = 1; });
      if (end) { c.fillStyle = th.hx ? 'rgba(14,10,4,.92)' : 'rgba(255,255,255,.96)'; rr(c, 16, 366, GW - 32, 146, 14); c.fill(); mgText(c, th, 'En esa misma cena, Jesús le da un sentido nuevo al pan y a la copa: él es el Cordero cuya entrega trae una liberación más grande. Por eso la iglesia sigue partiendo el pan en memoria de él.', 28, 392, GW - 56, 13); lab(c, th, 'Tocá para terminar', GW / 2, 504, 'center'); } } };
}
// IX · Investigación: juntá las cinco pistas y armá el caso de la resurrección
function Clues(th, f) {
  const C = [['La tumba vacía', 'Hasta los enemigos lo reconocían: tuvieron que inventar que habían robado el cuerpo.'], ['Las apariciones', 'Muchas personas, en lugares y momentos distintos, incluso más de quinientas a la vez.'], ['Las primeras testigos', 'Fueron mujeres: si alguien inventaba la historia, habría elegido testigos más creíbles para esa época.'], ['Los discípulos', 'Hombres escondidos y asustados se volvieron valientes y dieron la vida por anunciarlo.'], ['La iglesia en Jerusalén', 'Nació en la misma ciudad donde cualquiera podía ir a ver la tumba.']];
  let sel = -1, done = [], score = 0, over = false, left = 60 / f, full = left, fb = '', fT = 0, end = 0, ord = shuffle([0, 1, 2, 3, 4]);
  const pist = C.map((x, i) => ({ i, x: 16 + (i % 3) * 110, y: 44 + Math.floor(i / 3) * 54, w: 104, h: 48, t: x[0] })), ev = ord.map((i, k) => ({ i, x: 16, y: 156 + k * 70, w: GW - 32, h: 62, t: '🔎 ' + C[i][1] }));
  return { get score() { return score }, get over() { return over },
    demo() { return [...MN_T(68, 72), ...MN_P(190, 190), ...MN_P(190, 260), ...MN_P(190, 330)]; },
    input(k, d) { if (over || k !== 'tap') return; if (end) { if (end > 1.5) over = true; return; } const a = pist.find(o => mgHit(o, d) && !done.includes(o.i)); if (a) { sel = a.i; return; } const e = ev.find(o => mgHit(o, d) && !done.includes(o.i)); if (e && sel >= 0) { if (e.i === sel) { done.push(sel); score += 30; burstAt(e.x + 30, e.y); if (done.length === 5) { score += Math.round(left * 3); end = .01; } } else { left -= 4; fb = 'Esa prueba no va con esa pista.'; fT = 1; } sel = -1; } },
    update(dt) { if (over) return; fT = Math.max(0, fT - dt); if (end) { end += dt; return; } left -= dt; if (left <= 0) { left = 0; over = true; } },
    draw(c, t) { skyBg(c, th, t); timeBar(c, th, left, full); lab(c, th, 'PISTAS ' + done.length + ' DE 5', 16, 27); pist.forEach(o => { c.globalAlpha = done.includes(o.i) ? .4 : 1; mgBtn(c, th, o, sel === o.i); c.globalAlpha = 1; }); ev.forEach(o => { c.globalAlpha = done.includes(o.i) ? .4 : 1; mgBtn(c, th, o); c.globalAlpha = 1; });
      if (fT > 0) mgText(c, th, fb, GW / 2, 512, GW - 40, 12, 'center'); if (end) { c.fillStyle = th.hx ? 'rgba(14,10,4,.92)' : 'rgba(255,255,255,.96)'; rr(c, 16, 380, GW - 32, 120, 14); c.fill(); mgText(c, th, 'Caso armado. La resurrección se recibe con fe, y es una fe con buenas razones.', 28, 410, GW - 56, 14); lab(c, th, 'Tocá para terminar', GW / 2, 488, 'center'); } } };
}

const ENGINES={tent:Tent,roots:Roots,voices:Voices,mustard:Mustard,surprise:Surprise,seder:Seder,clues:Clues,stone:Stone,mirror:Mirror,match3:Match3,code:Code,snake:Snake,chain:Chain,plinko:Plinko,rooster:Rooster,carry:Carry,forgive:Forgive,hold:Hold,puzzle:Puzzle,dark:Dark,breakout:Breakout,pave:Pave,spot:Spot,coins:Coins,wash:Wash,missing:Missing,awake:Awake,guess:Guess,sow:Sow,hotcold:HotCold,kind:Kind,rotate:Rotate,scale:Scale,blocks:Blocks,emoji:Emoji,flood:Flood,roof:Roof,count:Count,trace:Trace,reveal:Reveal,hop:Hop,sort:Sort,pour:Pour,spell:Spell,net:Net,row:Row,pipes:Pipes,lights:Lights,match:Match,run:Runner,fly:Flyer,cross:Crosser,catch:Catcher,memo:Memo,maze:Maze,simon:Simon,verso:Verso,herd:Herd,pop:Pop,swarm:Swarm,slide:Slide,balance:Balance,order:Order,words:Words,stack:Stack,diff:Diff,tf:TrueFalse,lantern:Lantern,rhythm:Rhythm,connect:Connect};
const TAPG=['tent','roots','voices','mustard','surprise','seder','clues','stone','mirror','match3','code','snake','chain','plinko','rooster','carry','forgive','pave','spot','coins','missing','awake','guess','hotcold','kind','rotate','scale','blocks','emoji','flood','roof','count','reveal','hop','sort','spell','net','row','pipes','lights','match','memo','simon','verso','pop','slide','order','diff','tf','rhythm','connect','stack','balance'],DRAGG=['hold','puzzle','dark','breakout','wash','sow','trace','pour','herd','swarm','words','lantern'];
/* ---------- la manito: antes de la primera partida, el minijuego se juega solo unos segundos con una mano (Kids) o una luz (Hero) que hace el gesto.
   Es una partida aparte: el juego de verdad empieza de cero. Vuelve si te va mal dos veces seguidas ---------- */
/* cada minijuego trae su jugada en demo(): deja la escena lista y devuelve los pasos.
   MN_T toca de verdad; MN_P solo señala (para las de pensar: muestra dónde se elige, sin elegir). Las posiciones pueden ser funciones, para seguir lo que se mueve */
const MN_T=(x,y,d,p)=>[['va',x,y,d||.55],['baja'],['espera',.11],['sube'],['espera',p||.28]],MN_P=(x,y,d)=>[['va',x,y,d||.45],['pulsa'],['espera',.12]];
const manoToca=()=>!(window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches);
function manitoVa(){const p=P(),ty=ar.th.type;return !!ar.game.demo&&(!(p.mano||{})[ty]||((p.manoMal||{})[ty]||0)>=2);}
function manitoCuenta(sc){const p=P(),ty=ar.th.type;if(!ar.game.demo)return;const m=p.manoMal=p.manoMal||{};m[ty]=mgStars(ty,sc)?0:(m[ty]||0)+1;}
function runManito(){
  const ty=ar.th.type;ar.game=ENGINES[ty](ar.th,ar.f,P().avatar);bursts.length=0;ar.t=0;
  const M=ar.mano={x:GW+30,y:GH-40,ap:0,abajo:false,T:0,ondas:[],estela:[],fin:0},pasos=ar.game.demo(),C=$('#arCtrl'),antes=[...C.childNodes],toque=TAPG.includes(ty)||ty==='fly',arr=DRAGG.includes(ty),sigue=arr||ty==='catch',num=v=>typeof v==='function'?v():v;let i=0,t=0,de=null,last=performance.now();
  const listo=()=>{if(!ar||ar.mano!==M)return;cancelAnimationFrame(ar.raf);ar.mano=null;C.replaceChildren(...antes);ar.fit();const p=P();(p.mano=p.mano||{})[ty]=1;if(p.manoMal)p.manoMal[ty]=0;save();runGame();};
  M.listo=listo;C.innerHTML='<button class="tapbar" id="arMano">Saltar</button>';$('#arMano').onclick=listo;ar.fit();/* el botón ocupa lugar: el lienzo se vuelve a medir para no quedar tapado */
  /* lo que el minijuego deja para después corre con el reloj de la muestra, y las rondas nuevas (medio segundo o más) no llegan a empezar */
  const cola=[],adentro=f=>{const o=window.setTimeout;window.setTimeout=(g,ms)=>{if(ms<500)cola.push([ar.t+ms/1000,g]);return 0;};try{return f();}finally{window.setTimeout=o;}},da=(k,d)=>adentro(()=>ar.game.input(k,d));
  const q=()=>({x:M.x,y:M.y}),paso=dt=>{
    const s=pasos[i];if(!s){if(!M.fin){/* la última imagen queda quieta: una ronda nueva no aparece detrás del «¡Ahora vos!» */const o=$('#arc'),f=document.createElement('canvas'),x=f.getContext('2d'),g=ar.game;f.width=o.width;f.height=o.height;x.setTransform(ar.k,0,0,ar.k,0,0);g.draw(x,ar.t);const pt=g.score;ar.game={draw:c=>c.drawImage(f,0,0,GW,GH),demo:1,input(){},update(){},score:pt,over:false};bursts.length=0;}M.fin+=dt;if(M.fin>.95)listo();return;}
    if(!de){de=q();t=0;if(s[0]==='baja'){M.abajo=true;M.ondas.push(0);if(arr)da('down',q());else if(toque)da('tap',q());else if(sigue)da('move',q());}if(s[0]==='pulsa'){M.abajo=true;M.ondas.push(0);}if(s[0]==='sube'){M.abajo=false;if(arr)da('up',q());else if(!toque&&!sigue)da('tap',q());}}
    t+=dt;let ok=true;
    if(s[0]==='va'||s[0]==='aparta'){const k=Math.min(1,t/s[3]),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;M.x=de.x+(num(s[1])-de.x)*e;M.y=de.y+(num(s[2])-de.y)*e-Math.sin(k*Math.PI)*(M.abajo?0:14);if(M.abajo&&sigue)da('move',q());ok=k>=1;}
    else if(s[0]==='pulsa'){ok=t>.2;if(ok)M.abajo=false;}
    else if(s[0]==='espera')ok=typeof s[1]==='function'?(s[1]()||t>s[2]):t>=s[1];
    else ok=t>.12;
    if(ok){i++;de=null;}};
  const loop=now=>{if(!ar||ar.mano!==M)return;const dt=Math.min(.033,(now-last)/1000);last=now;ar.t+=dt;M.T+=dt;M.ap+=((M.abajo?1:0)-M.ap)*Math.min(1,dt*18);if(!M.fin)adentro(()=>{ar.game.update(dt);for(let k=0;k<cola.length;k++)if(cola[k][0]<=ar.t)cola.splice(k--,1)[0][1]();});paso(dt);if(!ar||ar.mano!==M)return;
    M.ondas=M.ondas.map(o=>o+dt).filter(o=>o<.7);M.estela.push([M.x,M.y]);if(M.estela.length>16)M.estela.shift();
    bursts.forEach(b=>b.t+=dt);for(let k=bursts.length-1;k>=0;k--)if(bursts[k].t>.5)bursts.splice(k,1);drawFrame();ar.raf=requestAnimationFrame(loop);};
  ar.raf=requestAnimationFrame(loop);
}
function manitoDibuja(c){
  const M=ar.mano,hx=ar.th.hx,x=M.x,y=M.y,sale=M.fin?Math.max(0,1-M.fin/.2):1;
  const g=c.createRadialGradient(x,y,46,x,y,260);g.addColorStop(0,'rgba(8,10,24,0)');g.addColorStop(1,'rgba(8,10,24,'+(M.fin?.5:.2)+')');c.fillStyle=g;c.fillRect(0,0,GW,GH);if(M.fin){c.fillStyle='rgba(8,10,24,'+Math.min(.3,M.fin*1.5)+')';c.fillRect(0,0,GW,GH);}
  c.save();c.globalAlpha=sale;
  for(const o of M.ondas){const k=o/.7;c.globalAlpha=sale*(1-k);c.strokeStyle=hx?'#FFD27A':'#FFFFFF';c.lineWidth=4*(1-k)+1;c.beginPath();c.arc(x,y,10+k*38,0,7);c.stroke();}
  c.globalAlpha=sale;
  if(M.ap>.5){c.strokeStyle=hx?'rgba(255,210,122,.9)':'rgba(255,255,255,.95)';c.lineWidth=3.5;c.beginPath();c.arc(x,y,19+Math.sin(M.T*9)*2.5,0,7);c.stroke();}
  if(hx){c.globalCompositeOperation='lighter';M.estela.forEach(([a,b],i)=>{const k=i/M.estela.length;c.globalAlpha=sale*k*.35;c.fillStyle='#FFB548';c.beginPath();c.arc(a,b,2+k*9,0,7);c.fill();});c.globalCompositeOperation='source-over';
    c.globalAlpha=sale;const R=32+M.ap*10+Math.sin(M.T*7)*2,l=c.createRadialGradient(x,y,1,x,y,R);l.addColorStop(0,'rgba(255,250,228,1)');l.addColorStop(.22,'rgba(255,214,130,.95)');l.addColorStop(.5,'rgba(255,170,60,.35)');l.addColorStop(1,'rgba(255,150,40,0)');c.fillStyle=l;c.beginPath();c.arc(x,y,R,0,7);c.fill();}
  else{ /* la punta del dedo queda justo en (x,y) */
    c.translate(x,y);c.rotate(-.28);const z=1.18-M.ap*.13;c.scale(z,z);c.shadowColor='rgba(20,26,60,.35)';c.shadowBlur=10;c.shadowOffsetY=5;
    const forma=()=>{c.beginPath();c.moveTo(-8,8);c.arc(0,8,8,Math.PI,0);c.lineTo(8,32);c.quadraticCurveTo(15,26,21,33);c.quadraticCurveTo(28,29,33,37);c.quadraticCurveTo(41,35,42,46);c.lineTo(42,60);c.quadraticCurveTo(41,80,27,84);c.lineTo(6,84);c.quadraticCurveTo(-5,80,-12,66);c.quadraticCurveTo(-19,55,-25,49);c.quadraticCurveTo(-27,40,-17,41);c.quadraticCurveTo(-11,43,-8,50);c.closePath();};
    forma();c.fillStyle='#FFF6E6';c.fill();c.shadowColor='transparent';c.lineWidth=3;c.lineJoin='round';c.strokeStyle='#22407F';c.stroke();
    c.lineWidth=2.2;c.lineCap='round';c.beginPath();c.moveTo(8,33);c.lineTo(8,46);c.moveTo(21,35);c.lineTo(21,47);c.moveTo(33,39);c.lineTo(33,50);c.stroke();
    c.fillStyle='#FFB84D';rr(c,3,80,27,13,5);c.fill();c.lineWidth=3;c.stroke();}
  c.restore();
  if(!manoToca()&&!M.fin){ /* con mouse: un mouse al lado, con el botón que se aprieta */
    const a=Math.min(GW-34,x+54),b=Math.max(40,y-44);c.save();c.globalAlpha=.95;c.fillStyle=hx?'#2A2015':'#FFFFFF';c.strokeStyle=hx?'#FFD27A':'#22407F';c.lineWidth=2.5;rr(c,a-13,b-19,26,38,13);c.fill();if(M.ap>.5){c.save();c.beginPath();c.rect(a-13,b-19,13,16);c.clip();rr(c,a-13,b-19,26,38,13);c.fillStyle='#FFB84D';c.fill();c.restore();}rr(c,a-13,b-19,26,38,13);c.stroke();c.beginPath();c.moveTo(a-13,b-3);c.lineTo(a+13,b-3);c.moveTo(a,b-19);c.lineTo(a,b-3);c.stroke();c.restore();}
  if(M.fin){const k=Math.min(1,M.fin/.22),e=1+Math.sin(k*Math.PI)*.18;c.save();c.translate(GW/2,GH/2-20);c.scale(k*e,k*e);c.textAlign='center';c.font=hx?'700 34px Cinzel,serif':'900 40px Nunito,sans-serif';c.lineWidth=8;c.lineJoin='round';c.strokeStyle=hx?'#1A1208':'#22407F';c.fillStyle=hx?'#FFD98A':'#FFFFFF';c.strokeText('¡Ahora vos!',0,0);c.fillText('¡Ahora vos!',0,0);c.restore();}
}
let ar=null;const bursts=[];
function burstAt(x,y){bursts.push({x,y,t:0});}
function splash(x,y){bursts.push({x,y,t:0,w:1});}
function startArcade(n,done){
  const p=P(),th=branch==='ados'?{...n.game,sky:['#0C1410','#2A2015'],night:true,hx:true}:n.game,cv=$('#arc');
  $('#arcade').hidden=false;$('#arTitle').textContent=th.title;$('#arScore').textContent='0';try{arFrame(n,th,p);}catch(e){}
  avSprReq(p.avatar);ar={n,th,f:ageFactor(p.avatar.age)*(branch==='ados'?1.28:1),game:null,raf:0,last:0,t:0,k:1,done,running:false};
  ar.fit=()=>{if(!ar)return;const st=$('#arStage').getBoundingClientRect(),w=Math.max(200,Math.min(st.width,st.height*GW/GH)),h=w*GH/GW,d=Math.min(devicePixelRatio||1,2);cv.style.width=w+'px';cv.style.height=h+'px';cv.width=Math.round(w*d);cv.height=Math.round(h*d);ar.k=cv.width/GW;if(!ar.running)drawFrame();};
  const arrow=(d,rot)=>`<button data-k="${d}" aria-label="${{left:'Izquierda',right:'Derecha',up:'Avanzar',down:'Bajar'}[d]}"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${rot}deg)"><path d="M15 5l-7 7 7 7" stroke="#22407F" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  $('#arCtrl').innerHTML=th.type==='maze'?arrow('left',0)+arrow('up',90)+arrow('down',270)+arrow('right',180):th.type==='balance'?arrow('left',0)+arrow('right',180):[...TAPG,...DRAGG].includes(th.type)?'':th.type==='cross'?arrow('left',0)+arrow('up',90)+arrow('right',180):th.type==='fly'?`<button class="tapbar" data-k="up">Tocá para volar</button>`:arrow('left',0)+arrow('right',180);
  ar.game=ENGINES[th.type](th,ar.f,p.avatar);
  ar.fit();addEventListener('resize',ar.fit);
  const toLocal=e=>{const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*GW,y:(e.clientY-r.top)/r.height*GH};};
  let down=null;
  cv.onpointerdown=e=>{e.preventDefault();if(ar&&ar.mano){ar.mano.listo();return;}if(!ar||!ar.running)return;const q=toLocal(e);down=q;if(th.type==='catch')ar.game.input('move',q);if(th.type==='fly'||TAPG.includes(th.type))ar.game.input('tap',q);if(DRAGG.includes(th.type))ar.game.input('down',q);};
  cv.onpointermove=e=>{if(ar&&ar.running&&(th.type==='catch'||(DRAGG.includes(th.type)&&down))&&(e.buttons||e.pointerType==='touch'))ar.game.input('move',toLocal(e));};
  cv.onpointerup=e=>{if(!ar||!ar.running||!down)return;const q=toLocal(e),dx=q.x-down.x,dy=q.y-down.y;if(DRAGG.includes(th.type))ar.game.input('up',q);
    if(th.type==='run'){if(Math.abs(dx)>28)ar.game.input(dx<0?'left':'right');else ar.game.input('tap',q);}
    if(th.type==='cross'){if(Math.abs(dx)>28&&Math.abs(dx)>Math.abs(dy))ar.game.input(dx<0?'left':'right');else if(dy>28)ar.game.input('down');else ar.game.input('up');}
    if(th.type==='stone'||th.type==='snake'){if(Math.max(Math.abs(dx),Math.abs(dy))>24)ar.game.input(Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down'));}
    if(th.type==='maze'){if(Math.max(Math.abs(dx),Math.abs(dy))>24)ar.game.input(Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down'));else ar.game.input('tap',q);}
    down=null;};
  $('#arCtrl').querySelectorAll('button').forEach(b=>b.onpointerdown=e=>{e.preventDefault();if(ar&&ar.running)ar.game.input(th.type==='fly'?'tap':b.dataset.k,{x:GW/2,y:GH/2});});
  const KM={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',' ':'up',a:'left',d:'right',w:'up',s:'down'};ar.held={};ar.rep=0;
  ar.key=e=>{if(!ar||!ar.running)return;const k=KM[e.key.length===1?e.key.toLowerCase():e.key];if(!k)return;e.preventDefault();if(e.repeat)return;ar.held[k]=true;ar.rep=.22;ar.game.input(th.type==='fly'?'tap':k,{x:GW/2,y:GH/2});};
  ar.keyup=e=>{if(!ar)return;const k=KM[e.key.length===1?e.key.toLowerCase():e.key];if(k)ar.held[k]=false;};
  addEventListener('keydown',ar.key);addEventListener('keyup',ar.keyup);
  $('#arClose').onclick=()=>endArcade(true);
  showArCard('intro');
}
function drawFrame(){
  const c=$('#arc').getContext('2d');c.setTransform(ar.k,0,0,ar.k,0,0);ar.game.draw(c,ar.t);
  for(const b of bursts){const a=1-b.t/.5;if(a<=0)continue;c.globalAlpha=a;for(let i=0;i<6;i++){const an=i/6*6.28;if(b.w){c.fillStyle='#E4F5FF';c.beginPath();c.arc(b.x+Math.cos(an)*b.t*60,b.y+Math.sin(an)*b.t*40-b.t*30,3,0,7);c.fill();}else star4(c,b.x+Math.cos(an)*b.t*70,b.y+Math.sin(an)*b.t*70,3,'#FFD45C');}c.globalAlpha=1;}
  if(ar.mano)manitoDibuja(c);
}
function runGame(){
  ar.game=ENGINES[ar.th.type](ar.th,ar.f,P().avatar);ar.running=true;ar.t=0;ar.last=performance.now();bursts.length=0;
  const loop=now=>{if(!ar)return;const dt=Math.min(.033,(now-ar.last)/1000);ar.last=now;ar.t+=dt;if(ar.running&&ar.held){const H=ar.held,th=ar.th;if(th.type==='catch'){const dir=(H.right?1:0)-(H.left?1:0);if(dir)ar.game.input('nudge',{dx:dir*38});}else if(th.type==='balance'){const dir=(H.right?1:0)-(H.left?1:0);if(dir)ar.game.input('lean',{d:dir});}else if(['run','cross','maze'].includes(th.type)){const k=['left','right','up','down'].find(x=>H[x]);if(k){ar.rep-=dt;if(ar.rep<=0){ar.rep=.14;ar.game.input(k,{x:GW/2,y:GH/2});}}}}ar.game.update(dt);bursts.forEach(b=>b.t+=dt);for(let i=bursts.length-1;i>=0;i--)if(bursts[i].t>.5)bursts.splice(i,1);drawFrame();$('#arScore').textContent=fmt(ar.game.score);
    if(ar.game.over){ar.running=false;setTimeout(()=>ar&&gameOver(),450);return;}ar.raf=requestAnimationFrame(loop);};
  ar.raf=requestAnimationFrame(loop);
}
function showArCard(kind,data={}){
  const card=$('#arCard'),th=ar.th;card.hidden=false;
  if(kind==='intro'){const best=P().games[ar.n.id]||0;
    vo(th.how);card.classList.toggle('hcard',branch==='ados'&&!!HSHOTS);card.style.backgroundImage=branch==='ados'&&HSHOTS?`linear-gradient(180deg,rgba(8,6,4,.35),rgba(8,6,4,.88)),url(${HSHOTS[1]||HSHOTS[0]})`:'';card.innerHTML=`<div class="box glass"><span class="kicker">Minijuego</span><h3>${esc(th.title)}</h3>${mgStarRow(mgStars(th.type,best))}<p>${esc(th.how)}</p><p>${['memo','maze','verso','herd','slide','order','words','diff','lantern','connect'].includes(th.type)?'Se juega contra reloj: cada ronda que superás te da más tiempo.':th.type==='simon'?'Tenés dos vidas. Cada secuencia es una luz más larga.':['pop','swarm','balance','tf'].includes(th.type)?'Tenés tres vidas.':th.type==='rhythm'?'Si se te pasan seis notas, se termina.':th.type==='stack'?'Se termina cuando una tabla cae afuera.':'Se juega hasta perder.'} Tu mejor marca suma puntos${best?` (ahora: ${fmt(best)})`:''}.</p><button class="primary" id="arGo">Jugar</button></div>`;
    $('#arGo').onclick=()=>{card.hidden=true;manitoVa()?runManito():runGame();};}
  else{const st=mgStars(th.type,data.best),nx=mgNext(th.type,data.best);try{const R=document.querySelector('#arcade .ar-side.r');if(R){R.querySelector('.ar-best').textContent=fmt(data.best);const o=R.querySelector('.mgst');if(o)o.outerHTML=mgStarRow(st);const m=R.querySelector('.mgnext');if(m)m.textContent=nx?'Próxima estrella: '+fmt(nx):'¡Tres estrellas!';}}catch(e){}card.innerHTML=`<div class="box glass"><span class="kicker">¡Se terminó!</span><div class="bigscore">${fmt(data.score)}</div>${mgStarRow(st,data.newSt?'pop':'')}${data.newSt?`<span class="newbest">${data.newSt>1?'¡'+data.newSt+' estrellas nuevas!':'¡Estrella nueva!'} · +${fmt(data.newSt*10*PX)} puntos</span>`:''}<p class="mgnext">${nx?`Próxima estrella: ${fmt(nx)} puntos`:'¡Tenés las tres estrellas!'}</p>${data.gain>0?`<span class="newbest">Nueva mejor marca · +${fmt(data.gain*PX)} puntos</span>`:`<p>Tu mejor marca sigue en ${fmt(data.best)}.</p>`}<button class="primary" id="arAgain">Jugar de nuevo</button><button class="ghost" id="arNext">${isDone(ar.n.id)?'Volver a la parada':'Ir al desafío'}</button></div>`;
    $('#arAgain').onclick=()=>{card.hidden=true;manitoVa()?runManito():runGame();};$('#arNext').onclick=()=>endArcade(false);
    if(data.gain>0){const r=card.querySelector('.bigscore').getBoundingClientRect();sparks(r.left+r.width/2,r.top+r.height/2,50,1.6);}}
}
function gameOver(){
  const p=P(),id=ar.n.id,sc=ar.game.score,best=p.games[id]||0,gain=Math.max(0,sc-best);manitoCuenta(sc);
  if(gain>0)p.games[id]=sc;try{const al=branch==='ados'&&window.W3&&W3.fvOf?W3.fvOf('ale'):0;if(gain>0&&al>=20)p.bonus=(p.bonus||0)+Math.round(gain*(al>=50?.2:al>=30?.15:.1));}catch(e){}
  if(sc>=300)award('jugador');
  const ty=ar.th.type,s0=mgStars(ty,best),s1=mgStars(ty,Math.max(best,sc)),newSt=Math.max(0,s1-s0);
  if(newSt){const t0=mgStarsTotal({...p,games:{...p.games,[id]:best}}),t1=mgStarsTotal(p);p.bonus=(p.bonus||0)+newSt*10;
    const hit=MG_PRIZE.filter(m=>t0<m&&t1>=m);p.mgPrize=p.mgPrize||[];hit.forEach(m=>{if(p.mgPrize.includes(m))return;p.mgPrize.push(m);setTimeout(()=>{try{toast('⭐ ¡'+m+' estrellas! Ganaste un premio');window.W3&&W3.examPrize&&W3.examPrize('las '+m+' estrellas');}catch(e){}},1600);});
    setTimeout(()=>{try{toast('⭐ Tenés '+t1+' estrellas en los minijuegos');}catch(e){}},900);}
  save();showArCard('over',{score:sc,best:Math.max(best,sc),gain,newSt});
}
/* la pantalla del minijuego a lo ancho: de fondo, el escenario 3D donde estás (desenfocado); a la izquierda el lugar, cómo se juega
   y la cita; a la derecha el puntaje grande y tu mejor marca. Solo con pantalla apaisada y espacio a los costados. */
function arFrame(n,th,p){
  const A=$('#arcade');let bg='';try{const W=window.W3&&W3.S&&W3.S(),v=document.getElementById('view3d');if(W&&v&&!v.hidden){W.renderer.render(W.scene,W.camera);bg=W.renderer.domElement.toDataURL('image/jpeg',.6);}}catch(e){}
  A.style.setProperty('--arbg',bg?`url(${bg})`:'none');A.classList.toggle('ar-hasbg',!!bg);A.classList.toggle('ar-hx',branch==='ados');
  A.querySelectorAll('.ar-side').forEach(e=>e.remove());const ins=A.querySelector('.ar-in');if(!ins)return;
  const best=(p.games||{})[n.id]||0,ref=(n.ch&&n.ch.ref)||'',where=[n.place||n.label,n.title].filter(Boolean).join(' · ');
  const L=document.createElement('aside');L.className='ar-side l';L.innerHTML=`${where?`<span class="ar-where">${esc(where)}</span>`:''}<h4>Cómo se juega</h4><p>${esc(th.how||'')}</p>${ref?`<span class="ar-ref">📜 ${esc(ref)}</span>`:''}`;
  const Rr=document.createElement('aside');Rr.className='ar-side r';const ty=th.type,nx=mgNext(ty,best);Rr.innerHTML=`<small>Puntaje</small><b class="ar-big" id="arBig">0</b><small>Tu mejor marca</small><b class="ar-best">${fmt(best)}</b>${mgStarRow(mgStars(ty,best))}<small class="mgnext">${nx?'Próxima estrella: '+fmt(nx):'¡Tres estrellas!'}</small>`;
  ins.prepend(L);ins.append(Rr);
  if(!arFrame.obs){arFrame.obs=new MutationObserver(()=>{const b=document.getElementById('arBig'),s=document.getElementById('arScore');if(b&&s&&b.textContent!==s.textContent){b.textContent=s.textContent;b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');}});arFrame.obs.observe($('#arScore'),{childList:true,characterData:true,subtree:true});}
}
function endArcade(abort){
  if(!ar)return;cancelAnimationFrame(ar.raf);removeEventListener('resize',ar.fit);removeEventListener('keydown',ar.key);removeEventListener('keyup',ar.keyup);
  const done=ar.done;ar=null;$('#arcade').hidden=true;
  refreshHud();if(active){const gc=document.querySelector('#flow .gamecard');if(gc)gc.outerHTML=gameCard(active);}
  if(!abort&&done)done();
}

/* ===== FIN DE ETAPA ===== */
const regionGames=(p,R)=>ORDER.reduce((a,k)=>a+(p.games[`${R}-${k}`]||0),0);
/* examen de etapa: repaso profundo antes de pasar a la siguiente */
const EXAMS={
nacimiento:[
 {t:'mc',q:'¿Qué ángel le anunció a María que iba a ser la madre de Jesús?',o:['Gabriel','Miguel','Rafael','Uriel'],a:0,exp:'Dios envió al ángel Gabriel a Nazaret, a una virgen comprometida con José.',ref:'Lucas 1:26-27'},
 {t:'mc',q:'¿En qué pueblo vivía María cuando recibió el anuncio?',o:['Nazaret de Galilea','Belén de Judea','Jerusalén','Capernaúm'],a:0,exp:'El anuncio llegó a Nazaret, un pueblo chico de Galilea. Jesús nacería después en Belén.',ref:'Lucas 1:26-27'},
 {t:'tf',q:'Jesús nació en Nazaret.',a:false,exp:'Jesús nació en Belén de Judea, la ciudad de David, tal como lo había anunciado el profeta Miqueas.',ref:'Mateo 2:1-6 · Miqueas 5:2'},
 {t:'match',q:'Uní cada personaje con lo que hizo',p:[['María','Aceptó ser la sierva del Señor'],['José','Viajó a Belén por ser de la familia de David'],['Los pastores','Fueron a ver al niño y contaron lo que oyeron'],['Los magos','Siguieron la estrella y adoraron al niño']],exp:'Cada uno respondió a Dios a su manera: con un sí, con obediencia, con prisa por ir a ver y con adoración.',ref:'Lucas 1:38; 2:4, 15-17 · Mateo 2:9-11'},
 {t:'verse',parts:['¡El ',0,' —sí, el Mesías, el Señor— ha nacido hoy en Belén, la ciudad de ',1,'!'],blanks:['Salvador','David'],bank:['Salvador','Abraham','David','Profeta','Moisés','Maestro'],exp:'El anuncio del ángel resume quién es Jesús: Salvador, Mesías y Señor.',ref:'Lucas 2:11'},
 {t:'mc',q:'¿Qué profeta había anunciado que el Mesías nacería en Belén?',o:['Miqueas','Isaías','Jeremías','Elías'],a:0,exp:'Cuando Herodes preguntó dónde nacería el Cristo, los escribas citaron al profeta Miqueas.',ref:'Mateo 2:4-6 · Miqueas 5:2'},
 {t:'mc',q:'¿Qué significa el nombre «Emanuel»?',o:['Dios con nosotros','Dios salva','Príncipe de paz','Hijo de David'],a:0,exp:'Mateo explica el nombre que anunció Isaías: en Jesús, Dios vino a estar con nosotros.',ref:'Mateo 1:23'},
 {t:'mc',q:'¿Qué hicieron los pastores después de ver al niño?',o:['Contaron a todos lo que el ángel les había dicho','Se quedaron callados para no meterse en problemas','Fueron a avisarle a Herodes','Le llevaron oro e incienso'],a:0,exp:'Los pastores fueron los primeros en anunciar la noticia, y todos se asombraban de lo que contaban.',ref:'Lucas 2:17-18'},
 {t:'order',q:'Ordená cómo sucedió',items:['Gabriel le anuncia a María que será madre','José y María viajan a Belén por el censo','Jesús nace y es acostado en un pesebre','Los ángeles les anuncian la noticia a los pastores','Los magos llegan guiados por la estrella'],exp:'Lucas cuenta el anuncio, el viaje, el nacimiento y los pastores. Mateo agrega la visita posterior de los magos.',ref:'Lucas 1–2 · Mateo 2'},
 {t:'mc',q:'¿Qué hacía María con todo lo que estaba pasando?',o:['Lo guardaba en su corazón y pensaba en ello','Se lo contaba a Herodes','Lo escribía en un libro','Prefería olvidarlo'],a:0,exp:'María meditaba lo que Dios hacía. Es un ejemplo de alguien que procesa lo que vive a la luz de Dios.',ref:'Lucas 2:19'},
 {t:'app',q:'Un compañero de tu curso te dice que la Navidad es solo regalos y comida. Como los pastores, ¿qué harías?',o:['Le contás con tus palabras y con cariño que Jesús, el Salvador, nació para todos','Le decís que está equivocado y dejás de hablarle','Esperás a que algún día te pregunte','Le mandás una lista de versículos sin explicarle nada'],a:0,exp:'Los pastores contaron lo que vieron y oyeron. Un testimonio sencillo, con amor y con tus palabras, abre puertas.',ref:'Lucas 2:17'},
 {t:'reflect',q:'¿Qué te enseña el «sí» de María sobre cómo responderle a Dios? Escribilo en una o dos frases.',ref:'Lucas 1:38'}],
infancia:[
 {t:'mc',q:'¿Para qué llevaron José y María a Jesús al templo cuando tenía cuarenta días?',o:['Para presentarlo al Señor, como pedía la ley de Moisés','Para bautizarlo','Para que estudiara con los maestros','Para anotarlo en el censo'],a:0,exp:'Cumplieron lo que pedía la ley: presentar al primer hijo varón al Señor y ofrecer un sacrificio.',ref:'Lucas 2:22-24'},
 {t:'mc',q:'¿Qué ofrenda llevaron al templo?',o:['Un par de tórtolas o dos pichones de paloma','Un cordero de un año','Oro e incienso','Diez monedas de plata'],a:0,exp:'Era la ofrenda que la ley permitía a las familias de pocos recursos. Jesús creció en un hogar humilde.',ref:'Lucas 2:24 · Levítico 12:8'},
 {t:'match',q:'Uní cada personaje con lo que hizo',p:[['Simeón','Tomó al niño en brazos y alabó a Dios'],['Ana','Hablaba del niño a todos los que esperaban la redención'],['Herodes','Mandó matar a los niños de Belén'],['José','Fue avisado en sueños para huir a Egipto']],exp:'Dos ancianos fieles reconocieron al Mesías. Un rey celoso quiso eliminarlo. Y José obedeció a tiempo.',ref:'Lucas 2:25-38 · Mateo 2:13-16'},
 {t:'tf',q:'Ana era una profetisa anciana que servía a Dios día y noche en el templo.',a:true,exp:'Ana nunca se iba del templo: adoraba a Dios con ayunos y oraciones día y noche.',ref:'Lucas 2:36-37'},
 {t:'mc',q:'Al volver de Egipto, ¿por qué la familia se instaló en Nazaret?',o:['Porque en Judea reinaba Arquelao, hijo de Herodes, y José fue advertido en sueños','Porque Belén había sido destruida','Porque César Augusto lo ordenó','Porque en Nazaret estaba el templo'],a:0,exp:'José tuvo miedo de ir a Judea y, avisado en sueños, se fue a Galilea, a Nazaret.',ref:'Mateo 2:22-23'},
 {t:'verse',parts:['Jesús crecía en ',0,' y en estatura, y en el ',1,' de Dios y de toda la gente.'],blanks:['sabiduría','favor'],bank:['fuerza','sabiduría','fama','favor','riqueza','poder'],exp:'Un crecimiento completo: mente, cuerpo, relación con Dios y con los demás.',ref:'Lucas 2:52'},
 {t:'mc',q:'¿Cuántos días tardaron José y María en encontrar a Jesús en Jerusalén?',o:['Tres días','Un día','Siete días','Cuarenta días'],a:0,exp:'Después de tres días lo encontraron en el templo, sentado entre los maestros.',ref:'Lucas 2:46'},
 {t:'mc',q:'¿Qué estaba haciendo Jesús entre los maestros del templo?',o:['Los escuchaba y les hacía preguntas','Les daba órdenes','Vendía palomas en el patio','Dormía después del viaje'],a:0,exp:'Jesús escuchaba y preguntaba, y todos se asombraban de su entendimiento y de sus respuestas.',ref:'Lucas 2:46-47'},
 {t:'tf',q:'Después de que lo encontraron en el templo, Jesús volvió a Nazaret con sus padres y les obedecía.',a:true,exp:'Aun sabiendo que Dios era su Padre, Jesús vivía en obediencia a José y María.',ref:'Lucas 2:51'},
 {t:'order',q:'Ordená la infancia de Jesús',items:['Lo presentan en el templo a los cuarenta días','Huyen a Egipto por la amenaza de Herodes','Vuelven y se establecen en Nazaret','Viajan a Jerusalén para la Pascua cuando Jesús tiene 12 años','Lo encuentran en el templo entre los maestros'],exp:'Lucas y Mateo se complementan para mostrar los primeros años de Jesús.',ref:'Lucas 2:22-51 · Mateo 2:13-23'},
 {t:'app',q:'En tu grupo alguien dice que si ya sabés mucho de Dios no hace falta obedecer a tus padres. ¿Qué te enseña la infancia de Jesús?',o:['Jesús, aun sabiendo que Dios era su Padre, volvió a casa y obedecía a sus padres','Que a los doce años uno ya es independiente','Que obedecer solo importa dentro del templo','Que conviene discutir hasta ganar'],a:0,exp:'Saber de Dios y obedecer van juntos. Jesús es el modelo: sabiduría con humildad.',ref:'Lucas 2:49-52'},
 {t:'reflect',q:'Jesús crecía en sabiduría, en estatura y en el favor de Dios y de la gente. ¿En cuál de esas áreas querés crecer este año, y cómo?',ref:'Lucas 2:52'}],
bautismo:[
 {t:'mc',q:'¿Cuál era el centro del mensaje de Juan el Bautista?',o:['Que la gente se arrepintiera y volviera a Dios, porque el reino del cielo estaba cerca','Que había que pelear contra los romanos','Que había que ir al templo una vez por año','Que el Mesías iba a llegar dentro de mil años'],a:0,exp:'Juan preparaba el corazón de la gente para recibir a Jesús llamándolos al arrepentimiento.',ref:'Mateo 3:1-2'},
 {t:'mc',q:'¿Qué profeta había anunciado «una voz que clama en el desierto»?',o:['Isaías','Jeremías','Daniel','Jonás'],a:0,exp:'Mateo explica que Juan cumplía lo anunciado por Isaías: preparar el camino para el Señor.',ref:'Mateo 3:3 · Isaías 40:3'},
 {t:'tf',q:'Juan bautizó a Jesús enseguida y sin dudar.',a:false,exp:'Juan intentó impedirlo, porque sentía que él necesitaba ser bautizado por Jesús. Jesús le respondió que así convenía cumplir lo que Dios pedía.',ref:'Mateo 3:13-15'},
 {t:'match',q:'¿Quién hizo qué en el bautismo de Jesús?',p:[['El Padre','Habló desde el cielo'],['El Hijo','Fue bautizado en el Jordán'],['El Espíritu Santo','Descendió como una paloma'],['Juan','Preparó el camino y bautizó']],exp:'En el Jordán se ve a la Trinidad junta: el Padre habla, el Hijo es bautizado y el Espíritu desciende.',ref:'Mateo 3:16-17'},
 {t:'verse',parts:['¡Miren! ¡El ',0,' de Dios, que quita el ',1,' del mundo!'],blanks:['Cordero','pecado'],bank:['León','pecado','Hijo','Cordero','dolor','mal'],exp:'Juan presenta a Jesús con la imagen del cordero del sacrificio: él carga con el pecado del mundo.',ref:'Juan 1:29'},
 {t:'mc',q:'¿Qué les dijo Juan a los que tenían dos túnicas?',o:['Que compartieran una con el que no tenía','Que vendieran una en el mercado','Que las llevaran al templo','Que se pusieran las dos para el frío'],a:0,exp:'El arrepentimiento verdadero se ve en acciones concretas, como compartir con el que necesita.',ref:'Lucas 3:10-11'},
 {t:'mc',q:'Según Lucas, ¿qué hacía Jesús cuando el cielo se abrió?',o:['Estaba orando','Estaba predicando','Estaba durmiendo','Estaba comiendo'],a:0,exp:'Lucas destaca que Jesús oraba. La oración acompaña cada momento importante de su vida.',ref:'Lucas 3:21-22'},
 {t:'mc',q:'Después del bautismo, ¿a dónde llevó el Espíritu a Jesús?',o:['Al desierto, para ser tentado','A Nazaret, a su casa','A Jerusalén, al templo','A Egipto'],a:0,exp:'Antes de empezar su ministerio, Jesús enfrentó la tentación en el desierto.',ref:'Mateo 4:1'},
 {t:'mc',q:'¿Cuántos días ayunó Jesús en el desierto?',o:['Cuarenta','Siete','Doce','Tres'],a:0,exp:'Jesús ayunó cuarenta días y cuarenta noches, y después tuvo hambre.',ref:'Mateo 4:2'},
 {t:'order',q:'Ordená lo que pasó',items:['Juan predica en el desierto de Judea','Jesús llega desde Galilea al Jordán','El Espíritu desciende como paloma y habla el Padre','Jesús ayuna cuarenta días en el desierto'],exp:'Mateo lo cuenta como un solo movimiento: la predicación, el bautismo, la voz del cielo y la prueba en el desierto.',ref:'Mateo 3:1 – 4:2'},
 {t:'app',q:'Un amigo que empezó a seguir a Jesús te pregunta por qué bautizarse. ¿Qué le contestarías?',o:['Que Jesús mismo se bautizó para cumplir lo que Dios pedía, y bautizarse es un paso de obediencia al seguirlo','Que es una tradición familiar y nada más','Que sirve para que la gente vea que es mejor que los demás','Que después de bautizarse ya no hace falta orar'],a:0,exp:'Jesús dijo que así convenía cumplir toda justicia. El bautismo es una forma pública de decir: «Yo sigo a Jesús».',ref:'Mateo 3:15 · Mateo 28:19'},
 {t:'reflect',q:'Juan preparó el camino para Jesús. ¿A quién de tu entorno podés ayudar a conocerlo, y qué paso concreto vas a dar esta semana?',ref:'Mateo 3:3'}],
galilea:[
 {t:'mc',q:'¿Cuál fue la primera señal milagrosa de Jesús?',o:['Convertir el agua en vino en Caná','Caminar sobre el agua','Multiplicar los panes','Sanar a un ciego'],a:0,exp:'«Esta señal milagrosa en Caná de Galilea marcó la primera vez que Jesús reveló su gloria. Y sus discípulos creyeron en él.»',ref:'Juan 2:11'},
 {t:'tf',q:'En la boda de Caná, María les pidió a los sirvientes que hicieran lo que Jesús les dijera.',a:true,exp:'María les dijo: «Hagan lo que él les diga». Su confianza en Jesús es un ejemplo para nosotros.',ref:'Juan 2:5'},
 {t:'mc',q:'¿De qué profeta era el rollo que leyó Jesús en la sinagoga de Nazaret?',o:['Isaías','Jeremías','Daniel','Malaquías'],a:0,exp:'Le dieron el rollo de Isaías y Jesús leyó el pasaje sobre el Ungido que trae la Buena Noticia a los pobres.',ref:'Lucas 4:17-18'},
 {t:'verse',parts:['El ',0,' del Señor está sobre mí, porque me ha ungido para llevar la ',1,' a los pobres.'],blanks:['Espíritu','Buena Noticia'],bank:['Espíritu','ángel','Buena Noticia','ley','comida','corona'],exp:'Después de leerlo, Jesús dijo que esa Escritura se cumplía ese mismo día.',ref:'Lucas 4:18, 21'},
 {t:'mc',q:'¿A qué pueblo junto al mar de Galilea se fue a vivir Jesús?',o:['Capernaúm','Jericó','Belén','Betania'],a:0,exp:'Jesús dejó Nazaret y se fue a vivir a Capernaúm, junto al lago.',ref:'Mateo 4:13'},
 {t:'match',q:'Uní cada personaje con lo que hizo',p:[['Simón','Tiró las redes otra vez aunque no había pescado nada'],['La mujer samaritana','Corrió al pueblo a contar de Jesús'],['María','Pidió a los sirvientes que obedecieran a Jesús'],['Santiago y Juan','Dejaron la barca y a su padre para seguir a Jesús']],exp:'Cada encuentro con Jesús terminó en confianza, testimonio y seguimiento.',ref:'Lucas 5:5 · Juan 4:28-29 · Juan 2:5 · Mateo 4:21-22'},
 {t:'tf',q:'Cuando Simón obedeció a Jesús, las redes se llenaron tanto que comenzaron a romperse.',a:true,exp:'«Y esta vez las redes se llenaron de tantos peces ¡que comenzaron a romperse!»',ref:'Lucas 5:6'},
 {t:'mc',q:'¿Qué le ofreció Jesús a la mujer junto al pozo de Jacob?',o:['Un agua que se convierte en manantial de vida eterna','Un cántaro nuevo','Comida para el viaje','Un lugar en el templo'],a:0,exp:'Jesús le habló de un agua que quita la sed para siempre: la vida eterna que él da.',ref:'Juan 4:14'},
 {t:'order',q:'Una forma de ordenar estos relatos',items:['La boda de Caná','La mujer samaritana junto al pozo','La lectura en la sinagoga de Nazaret','El llamado de los pescadores','La enseñanza en el monte'],exp:'Juan cuenta Caná y Samaria al comienzo. Después, Lucas narra la sinagoga y el llamado, y Mateo reúne la enseñanza del monte.',ref:'Juan 2; 4 · Lucas 4–5 · Mateo 5'},
 {t:'mc',q:'Según Jesús, ¿qué son sus seguidores en el mundo?',o:['La luz del mundo','Los dueños del mundo','Los jueces del mundo','Los que se esconden del mundo'],a:0,exp:'«Ustedes son la luz del mundo, como una ciudad en lo alto de una colina que no puede esconderse.»',ref:'Mateo 5:14'},
 {t:'app',q:'En tu escuela hay un compañero nuevo que siempre está solo en los recreos. Si sos luz del mundo, ¿qué hacés?',o:['Te acercás, lo invitás a sumarse y te interesás por él','Esperás a que lo haga otro','Le decís que vaya a la iglesia y listo','Lo mirás de lejos para no quedar mal'],a:0,exp:'La luz se ve en lo que hacemos. Un gesto de amor concreto muestra a Jesús mejor que muchas palabras.',ref:'Mateo 5:16'},
 {t:'reflect',q:'Simón tiró las redes otra vez solo porque Jesús se lo pidió. ¿En qué área de tu vida Jesús te pide que confíes y obedezcas? Escribilo en una o dos frases.',ref:'Lucas 5:5'}],
milagros:[
 {t:'mc',q:'¿Qué hacía Jesús cuando se desató la tormenta?',o:['Dormía en la parte de atrás de la barca','Remaba con los discípulos','Pescaba con una red','Oraba en la orilla'],a:0,exp:'Jesús dormía, y los discípulos, aterrados, lo despertaron.',ref:'Marcos 4:38'},
 {t:'tf',q:'Después de que Jesús habló, el viento se detuvo y hubo una gran calma.',a:true,exp:'«De repente, el viento se detuvo y hubo una gran calma.»',ref:'Marcos 4:39'},
 {t:'mc',q:'¿Cuántos amigos llevaron al paralítico hasta Jesús?',o:['Cuatro','Dos','Doce','Siete'],a:0,exp:'Cuatro amigos lo cargaron en una camilla y lo bajaron por el techo.',ref:'Marcos 2:3-4'},
 {t:'mc',q:'¿Qué le dijo Jesús primero al paralítico?',o:['Que sus pecados eran perdonados','Que volviera otro día','Que fuera al templo','Que se lavara en el río'],a:0,exp:'Jesús atendió primero su necesidad más profunda: el perdón. Después lo sanó para mostrar que tenía autoridad para perdonar.',ref:'Marcos 2:5-12'},
 {t:'match',q:'Uní cada personaje con lo que hizo',p:[['Andrés','Llevó al muchachito con los panes y los pescados'],['Bartimeo','Gritó pidiendo compasión'],['Pedro','Caminó sobre el agua hacia Jesús'],['La mujer enferma','Tocó la ropa de Jesús con fe']],exp:'Cada uno se acercó a Jesús a su manera, y él respondió a cada uno.',ref:'Juan 6:8-9 · Marcos 10:47 · Mateo 14:29 · Marcos 5:27'},
 {t:'mc',q:'¿Cuántas canastas sobraron después de que comió la multitud?',o:['Doce','Cinco','Dos','Siete'],a:0,exp:'Comieron todos hasta quedar satisfechos y con lo que sobró llenaron doce canastas.',ref:'Juan 6:12-13'},
 {t:'tf',q:'El muchachito tenía cinco panes de cebada y dos pescados.',a:true,exp:'«Aquí hay un muchachito que tiene cinco panes de cebada y dos pescados.» Jesús multiplicó lo poco que alguien compartió.',ref:'Juan 6:9'},
 {t:'order',q:'Ordená lo que pasó esa noche en el lago',items:['Jesús camina sobre el agua hacia la barca','Pedro le pide ir hacia él','Pedro mira el viento, tiene miedo y se hunde','Jesús lo toma de la mano','Los discípulos lo adoran como Hijo de Dios'],exp:'Mateo termina el relato con los discípulos adorando a Jesús.',ref:'Mateo 14:25-33'},
 {t:'mc',q:'¿Qué hizo Bartimeo después de recuperar la vista?',o:['Siguió a Jesús por el camino','Volvió a pedir limosna','Se fue sin decir nada','Se enojó con la multitud'],a:0,exp:'Bartimeo no solo recuperó la vista: se convirtió en seguidor de Jesús.',ref:'Marcos 10:52'},
 {t:'mc',q:'¿Para qué fueron escritas las señales de Jesús, según el evangelio de Juan?',o:['Para que creamos que Jesús es el Mesías, el Hijo de Dios, y tengamos vida','Para entretener a la gente','Para mostrar que Jesús era un mago','Para asustar a los romanos'],a:0,exp:'Juan explica que escribió estas señales para que creamos en Jesús y, al creer, tengamos vida en su nombre.',ref:'Juan 20:30-31'},
 {t:'app',q:'Una amiga está pasando por algo muy difícil y tiene miedo. ¿Qué hacés?',o:['La escuchás, orás con ella y la animás a confiar en Jesús','Le decís que no es para tanto','Cambiás de tema para no ponerte triste','Le contás a todos lo que le pasa'],a:0,exp:'Como los amigos del paralítico, podemos acercar a otros a Jesús con amor y oración.',ref:'Marcos 2:3-5'},
 {t:'reflect',q:'Pedro empezó a hundirse cuando dejó de mirar a Jesús. ¿Qué cosas te distraen de mirarlo a él y cómo podés volver a enfocarte?',ref:'Mateo 14:30-31'}],
parabolas:[
 {t:'mc',q:'¿Qué es una parábola?',o:['Una historia de la vida diaria que enseña una verdad sobre Dios y su reino','Un milagro de sanidad','Una oración del templo','Un salmo de David'],a:0,exp:'Jesús usaba semillas, ovejas, monedas y casas para enseñar verdades profundas de una forma que todos podían entender.',ref:'Mateo 13:34-35'},
 {t:'verse',parts:['Pero otras semillas cayeron en ',0,', ¡y produjeron una cosecha que fue treinta, sesenta y hasta ',1,' veces más numerosa de lo que se había sembrado!'],blanks:['tierra fértil','cien'],bank:['tierra fértil','el camino','cien','mil','las rocas','diez'],exp:'La tierra fértil es el corazón que escucha la Palabra, la entiende y la vive.',ref:'Mateo 13:8, 23'},
 {t:'tf',q:'El sacerdote se detuvo a ayudar al hombre herido.',a:false,exp:'Pasó un sacerdote y siguió de largo.',ref:'Lucas 10:31'},
 {t:'tf',q:'El padre esperó en la puerta a que el hijo le pidiera perdón antes de abrazarlo.',a:false,exp:'Lo vio de lejos, corrió, lo abrazó y lo besó.',ref:'Lucas 15:20'},
 {t:'tf',q:'En la parábola, los espinos ahogaron parte de la semilla.',a:true,exp:'Otra cayó entre espinos, que la ahogaron.',ref:'Mateo 13:7'},
 {t:'match',q:'Uní cada tipo de tierra con lo que significa',p:[['El camino','Escucha pero no entiende, y la Palabra se pierde'],['Entre piedras','Recibe con alegría pero abandona cuando hay problemas'],['Entre espinos','Las preocupaciones y la riqueza ahogan la Palabra'],['Tierra fértil','Escucha, entiende y da mucho fruto']],exp:'Jesús mismo explicó la parábola del sembrador a sus discípulos.',ref:'Mateo 13:18-23'},
 {t:'tf',q:'En la parábola, el pastor se queda con las noventa y nueve ovejas y espera que la perdida vuelva sola.',a:false,exp:'El pastor deja las noventa y nueve y sale a buscar a la perdida hasta encontrarla.',ref:'Lucas 15:4'},
 {t:'mc',q:'En la parábola del buen samaritano, ¿quiénes pasaron de largo sin ayudar?',o:['Un sacerdote y un levita','Dos soldados romanos','Dos pescadores','Un rey y su siervo'],a:0,exp:'Los que parecían más religiosos pasaron de largo. El samaritano, alguien despreciado en esa época, mostró compasión.',ref:'Lucas 10:31-33'},
 {t:'mc',q:'Según el experto en la ley, ¿quién fue el prójimo del hombre herido?',o:['El que mostró compasión','El sacerdote','El levita','El dueño de la posada'],a:0,exp:'«—El que mostró compasión.» Jesús le pidió que hiciera lo mismo.',ref:'Lucas 10:37'},
 {t:'verse',parts:['Lleno de ',0,' y de compasión, ',1,' hacia su hijo, lo abrazó y lo besó.'],blanks:['amor','corrió'],bank:['amor','enojo','corrió','caminó','miedo','gritó'],exp:'El padre de la parábola muestra cómo es el corazón de Dios con quien vuelve a él.',ref:'Lucas 15:20'},
 {t:'order',q:'Ordená la historia del hijo pródigo',items:['Pide su herencia y se va lejos','Gasta todo y pasa hambre','Decide volver a la casa de su padre','El padre corre a abrazarlo','Hacen una gran fiesta'],exp:'El padre celebra porque el hijo que estaba perdido volvió a casa: así es la alegría de Dios.',ref:'Lucas 15:11-24'},
 {t:'mc',q:'¿Qué enseñan las parábolas del tesoro escondido y de la perla?',o:['Que el reino de Dios vale más que todo lo demás','Que hay que buscar riquezas','Que conviene guardar secretos','Que los comerciantes son sabios'],a:0,exp:'Quien descubre el reino de Dios lo pone en primer lugar, con alegría.',ref:'Mateo 13:44-46'},
 {t:'mc',q:'¿Qué diferencia a la casa sobre la roca de la casa sobre la arena?',o:['Su dueño escuchó a Jesús y puso en práctica lo que enseñó','Tenía paredes más gruesas','Estaba más lejos del río','Era más grande y cara'],a:0,exp:'Los dos escucharon. La diferencia fue obedecer.',ref:'Mateo 7:24-27'},
 {t:'app',q:'En el grupo de tu escuela se burlan de un compañero que siempre está solo. ¿Qué haría un buen prójimo?',o:['Se acerca, lo defiende con respeto y lo incluye','Se ríe para no quedar mal','Hace como que no ve nada','Lo graba y lo comparte'],a:0,exp:'Ser prójimo es acercarse al que sufre, aunque sea incómodo, como el samaritano.',ref:'Lucas 10:33-37'},
 {t:'reflect',q:'¿Con qué personaje de las parábolas te identificás hoy (la oveja, el hijo que vuelve, el samaritano, el sembrador…)? ¿Por qué?',ref:'Lucas 15 · Lucas 10'}],
jerusalen:[
 {t:'mc',q:'¿Qué hizo Zaqueo para poder ver a Jesús?',o:['Se subió a un árbol sicómoro','Se puso en primera fila','Pagó para entrar','Esperó en el templo'],a:0,exp:'Zaqueo era bajito y la multitud no lo dejaba ver. Su curiosidad lo llevó a un encuentro que le cambió la vida.',ref:'Lucas 19:3-4'},
 {t:'verse',parts:['Pues el Hijo del Hombre vino a ',0,' y a salvar a los que están ',1,'.'],blanks:['buscar','perdidos'],bank:['buscar','juzgar','perdidos','sanos','castigar','lejos'],exp:'Jesús terminó el encuentro con Zaqueo con esta frase que resume su misión.',ref:'Lucas 19:10'},
 {t:'tf',q:'Después de conocer a Jesús, Zaqueo devolvió lo que había robado y dio la mitad de sus bienes a los pobres.',a:true,exp:'El encuentro con Jesús cambió su corazón y su bolsillo.',ref:'Lucas 19:8'},
 {t:'mc',q:'¿En qué animal entró Jesús a Jerusalén?',o:['Un burrito','Un caballo blanco','Un camello','Un carro de guerra'],a:0,exp:'Así se cumplió lo anunciado por el profeta Zacarías: el rey llega humilde.',ref:'Mateo 21:5 · Zacarías 9:9'},
 {t:'mc',q:'¿Qué gritaba la gente cuando Jesús entró a Jerusalén?',o:['¡Bendiciones al que viene en el nombre del Señor!','¡Crucifícalo!','¡Preparen el camino para la venida del Señor!','¡Fuera de aquí!'],a:0,exp:'«¡Alaben a Dios por el Hijo de David! ¡Bendiciones al que viene en el nombre del Señor!»',ref:'Mateo 21:9'},
 {t:'tf',q:'La gente murmuró cuando Jesús fue a la casa de Zaqueo.',a:true,exp:'La gente murmuraba, pero Zaqueo cambió.',ref:'Lucas 19:7'},
 {t:'tf',q:'Jesús les lavó los pies a todos menos a Judas.',a:false,exp:'Jesús lavó los pies incluso de Judas, que lo iba a traicionar.',ref:'Juan 13:1-17'},
 {t:'tf',q:'Lavar los pies era un trabajo de sirvientes.',a:true,exp:'Empezó a lavarles los pies, un trabajo de sirvientes.',ref:'Juan 13:1-17'},
 {t:'match',q:'Uní cada personaje con lo que hizo',p:[['Zaqueo','Recibió a Jesús en su casa'],['La viuda','Dio dos monedas, todo lo que tenía'],['Jesús','Lavó los pies de sus discípulos'],['La multitud','Extendió mantos y palmas en el camino']],exp:'Cada encuentro de esa semana muestra cómo responder a Jesús.',ref:'Lucas 19 · Marcos 12 · Juan 13 · Mateo 21'},
 {t:'mc',q:'¿Qué les enseñó Jesús al lavarles los pies a sus discípulos?',o:['A servirse unos a otros con humildad','Que había que bañarse antes de comer','Que él era el sirviente de la casa','Que los pies sucios eran pecado'],a:0,exp:'Si el Maestro sirve, sus seguidores también deben servirse unos a otros.',ref:'Juan 13:12-15'},
 {t:'verse',parts:['Así que ahora les doy un nuevo ',0,': ámense unos a otros. Tal como yo los he ',1,', ustedes deben amarse unos a otros.'],blanks:['mandamiento','amado'],bank:['mandamiento','consejo','amado','enseñado','juzgado','castigo'],exp:'El amor entre los discípulos es la señal de que seguimos a Jesús.',ref:'Juan 13:34'},
 {t:'order',q:'Ordená los momentos de la última cena',items:['Jesús lava los pies de los discípulos','Toma el pan, da gracias y lo parte','Comparte la copa del nuevo pacto','Van al huerto de Getsemaní a orar'],exp:'Después de la cena salieron hacia el monte de los Olivos.',ref:'Juan 13 · Lucas 22:19-39'},
 {t:'mc',q:'¿Qué oró Jesús en Getsemaní?',o:['Que se hiciera la voluntad del Padre, no la suya','Que sus enemigos fueran castigados','Que lo dejaran escapar esa noche','Que sus discípulos se fueran a dormir'],a:0,exp:'«Quiero que se haga tu voluntad, no la mía.» Jesús obedeció por amor.',ref:'Lucas 22:42'},
 {t:'app',q:'En casa hay que ordenar y limpiar después de comer, y nadie quiere hacerlo. ¿Qué harías siguiendo el ejemplo de Jesús?',o:['Me ofrezco a ayudar primero, con buena actitud','Espero a que lo haga otro','Me escondo hasta que terminen','Lo hago pero quejándome todo el tiempo'],a:0,exp:'Servir en lo cotidiano es una forma concreta de amar como Jesús.',ref:'Juan 13:14-15'},
 {t:'reflect',q:'Jesús le dijo al Padre: «que se haga tu voluntad». ¿En qué decisión de tu vida necesitás orar así esta semana?',ref:'Lucas 22:42'}],
cruz:[
 {t:'mc',q:'¿Cuántas veces negó Pedro conocer a Jesús antes de que cantara el gallo?',o:['Tres','Una','Siete','Ninguna'],a:0,exp:'Pedro tuvo miedo y negó a Jesús tres veces. Después lloró arrepentido, y Jesús lo restauró.',ref:'Lucas 22:54-62'},
 {t:'tf',q:'Pilato no encontró ningún delito en Jesús, pero igual cedió ante lo que pedía la multitud.',a:true,exp:'Jesús era inocente. Fue a la cruz por nuestros pecados, no por los suyos.',ref:'Lucas 23:4, 23-25'},
 {t:'verse',parts:['Él, cargando su propia ',0,', fue al sitio llamado Lugar de la Calavera (en hebreo, ',1,').'],blanks:['cruz','Gólgota'],bank:['cruz','carga','Gólgota','Getsemaní','Betania','espada'],exp:'Gólgota quiere decir lugar de la calavera. Estaba fuera de los muros de Jerusalén.',ref:'Juan 19:17'},
 {t:'mc',q:'¿Quién llevó la cruz detrás de Jesús en el camino?',o:['Simón de Cirene','Pedro','Pilato','José de Arimatea'],a:0,exp:'Los soldados obligaron a Simón, que venía del campo, a llevar la cruz detrás de Jesús.',ref:'Lucas 23:26'},
 {t:'mc',q:'¿Qué hizo Jesús por los que lo crucificaban?',o:['Le pidió al Padre que los perdonara','Les gritó que se arrepentirían','Se quedó callado y enojado','Pidió que los castigaran'],a:0,exp:'Jesús perdonó en el momento de más dolor. Su amor alcanza incluso a sus enemigos.',ref:'Lucas 23:34'},
 {t:'match',q:'Uní cada personaje con lo que hizo',p:[['Pedro','Negó conocer a Jesús y después lloró'],['Simón de Cirene','Llevó la cruz detrás de Jesús'],['Juan','Recibió a María en su casa'],['José de Arimatea','Puso el cuerpo de Jesús en una tumba nueva']],exp:'Cada uno vivió ese día de una manera distinta, pero todos estuvieron cerca de Jesús.',ref:'Lucas 22–23 · Juan 19'},
 {t:'verse',parts:['Pero él fue ',0,' por nuestras rebeliones y aplastado por nuestros ',1,'.'],blanks:['traspasado','pecados'],bank:['traspasado','premiado','pecados','enemigos','olvidado','sueños'],exp:'Siglos antes, el profeta Isaías anunció que el Mesías sufriría en nuestro lugar.',ref:'Isaías 53:5'},
 {t:'mc',q:'¿Qué pasó con la cortina del templo cuando murió Jesús?',o:['Se rasgó en dos, de arriba abajo','Se prendió fuego','La guardaron los sacerdotes','No pasó nada'],a:0,exp:'La cortina separaba el Lugar Santísimo. Al rasgarse, mostró que por Jesús podemos acercarnos a Dios.',ref:'Marcos 15:38 · Hebreos 10:19-20'},
 {t:'verse',parts:['El oficial romano que estaba frente a él, al ver cómo había muerto, exclamó: «¡Este hombre era verdaderamente el ',0,' de ',1,'!».'],blanks:['Hijo','Dios'],bank:['Hijo','rey','Dios','Israel','siervo','Roma'],exp:'Un soldado extranjero fue uno de los primeros en reconocer quién era Jesús al pie de la cruz.',ref:'Marcos 15:39'},
 {t:'mc',q:'¿Por qué murió Jesús en la cruz?',o:['Porque nos ama y dio su vida para pagar por nuestros pecados','Porque no pudo escapar','Porque se equivocó en algo','Porque los romanos eran más fuertes'],a:0,exp:'«Pues Dios amó tanto al mundo» que entregó a su único Hijo, para que todo el que crea en él tenga vida eterna.',ref:'Juan 3:16 · Juan 10:17-18'},
 {t:'app',q:'Un compañero te hizo algo feo y ahora te pide perdón. ¿Qué harías siguiendo el ejemplo de Jesús?',o:['Lo perdono de corazón, aunque me haya dolido','Le digo que nunca lo voy a perdonar','Hago como que lo perdono y después me vengo','Le cuento a todos lo que hizo'],a:0,exp:'Si Jesús perdonó desde la cruz, nosotros podemos perdonar con su ayuda.',ref:'Lucas 23:34 · Efesios 4:32'},
 {t:'reflect',q:'Jesús dio su vida por vos. ¿Qué querés decirle hoy en oración?',ref:'Juan 3:16'}],
resurreccion:[
 {t:'mc',q:'¿Qué encontraron las mujeres el domingo temprano?',o:['La tumba vacía y un ángel','La tumba cerrada con soldados','A los discípulos durmiendo','A Pilato esperándolas'],a:0,exp:'El ángel les dijo que Jesús había resucitado, tal como él lo había anunciado.',ref:'Mateo 28:1-7'},
 {t:'verse',parts:['¡No está aquí! Ha ',0,' tal como dijo que sucedería. Vengan, vean el ',1,' donde estaba su cuerpo.'],blanks:['resucitado','lugar'],bank:['resucitado','escapado','lugar','camino','templo','ido'],exp:'Es la noticia más grande de la historia: Jesús está vivo.',ref:'Mateo 28:6'},
 {t:'mc',q:'¿A quién se le apareció Jesús primero, junto a la tumba?',o:['A María Magdalena','A Pilato','A Herodes','A Zaqueo'],a:0,exp:'María pensó que era el jardinero, hasta que Jesús la llamó por su nombre.',ref:'Juan 20:11-18'},
 {t:'tf',q:'Los discípulos que iban a Emaús reconocieron a Jesús apenas lo vieron en el camino.',a:false,exp:'Lo reconocieron recién cuando partió el pan en la mesa.',ref:'Lucas 24:30-31'},
 {t:'verse',parts:['Entonces se dijeron el uno al otro: «¿No ardía nuestro ',0,' cuando nos hablaba en el camino y nos explicaba las ',1,'?».'],blanks:['corazón','Escrituras'],bank:['corazón','fuego','Escrituras','historias','cuerpo','parábolas'],exp:'La Palabra de Dios enciende el corazón cuando Jesús nos la explica.',ref:'Lucas 24:32'},
 {t:'mc',q:'¿Qué necesitaba Tomás para creer que Jesús había resucitado?',o:['Ver y tocar las marcas de los clavos','Que se lo contara Pilato','Un milagro en el templo','Leer un libro'],a:0,exp:'Jesús se le apareció y Tomás creyó. Jesús dijo que son bendecidos los que creen sin haber visto.',ref:'Juan 20:24-29'},
 {t:'mc',q:'¿Cuántos peces grandes sacaron en la red, en la orilla del lago?',o:['153','100','12','7'],a:0,exp:'Y aunque eran tantos, la red no se rompió.',ref:'Juan 21:11'},
 {t:'mc',q:'¿Cuántas veces le preguntó Jesús a Pedro si lo amaba?',o:['Tres','Una','Siete','Doce'],a:0,exp:'Pedro lo había negado tres veces. Jesús lo restauró y le confió el cuidado de sus ovejas.',ref:'Juan 21:15-17'},
 {t:'tf',q:'Las mujeres salieron de la tumba con miedo y con mucha alegría.',a:true,exp:'Ellas salieron corriendo, con miedo y con mucha alegría.',ref:'Mateo 28:8'},
 {t:'tf',q:'María Magdalena fue la primera en anunciar que había visto al Señor.',a:true,exp:'Ella fue la primera en anunciar que había visto al Señor.',ref:'Juan 20:18'},
 {t:'tf',q:'Hubo un gran terremoto cuando el ángel bajó del cielo.',a:true,exp:'Hubo un gran terremoto: un ángel del Señor bajó del cielo.',ref:'Mateo 28:2'},
 {t:'match',q:'Uní cada persona con su encuentro con Jesús resucitado',p:[['María Magdalena','Jesús la llamó por su nombre'],['Los de Emaús','Lo reconocieron al partir el pan'],['Tomás','Vio las marcas de los clavos'],['Pedro','Jesús le preguntó si lo amaba']],exp:'Jesús resucitado se encontró con cada uno de una manera personal.',ref:'Juan 20–21 · Lucas 24'},
 {t:'verse',parts:['Por lo tanto, vayan y hagan ',0,' de todas las naciones, bautizándolos en el nombre del Padre y del Hijo y del ',1,' Santo.'],blanks:['discípulos','Espíritu'],bank:['discípulos','amigos','Espíritu','Reino','soldados','Pueblo'],exp:'Es la gran misión que Jesús les dio a sus discípulos, y también a nosotros.',ref:'Mateo 28:19'},
 {t:'app',q:'Un amigo te cuenta que está muy triste y que siente que Dios está lejos. ¿Qué podés hacer?',o:['Escucharlo, orar con él y contarle que Jesús está vivo y cerca','Decirle que no es para tanto','Cambiar de tema','Dejar de hablarle'],a:0,exp:'Como los de Emaús, a veces estamos tristes y no vemos que Jesús camina a nuestro lado.',ref:'Lucas 24:13-35 · Mateo 28:20'},
 {t:'reflect',q:'Jesús te envía a contar la buena noticia. ¿A quién se la querés contar esta semana?',ref:'Mateo 28:19-20'}]
};
/* bancos de preguntas: EXAMS (base) + preguntas de las paradas + app/exams/<hero|kids>/<etapa>.json (opcional, se puede llenar sin tocar código) */
const EXB={};
const exId=x=>{const t=(x.t||'')+'|'+(x.q||'')+'|'+((x.parts||[]).join('')||'')+'|'+((x.p||[]).map(v=>v[0]).join(','));let h=0;for(let k=0;k<t.length;k++)h=(h*31+t.charCodeAt(k))>>>0;return x.id||('q'+h.toString(36));};
function exNorm(x){x=I18N.verseQ(Object.assign({},x));if(x.t==='who')x={t:'mc',q:'¿Quién dijo: «'+x.quote+'»?',o:x.options,a:x.options.indexOf(x.answer),exp:x.exp,ref:x.ref};
  if(x.t==='mc'&&x.options&&x.o==null){x.o=x.options;x.a=typeof x.answer==='number'?x.answer:x.options.indexOf(x.answer);}
  if(x.t==='tf'&&typeof x.a==='string')x.a=/^(v|true|verdadero|s)/i.test(x.a);x.id=exId(x);return x;}
const exOk=x=>x&&({mc:x.o&&x.a>=0&&x.a<x.o.length,app:x.o&&x.a>=0&&x.a<x.o.length,tf:typeof x.a==='boolean',match:x.p&&x.p.length>1,verse:x.parts&&x.blanks&&x.bank,order:x.items&&x.items.length>1,reflect:1}[x.t]);
async function exBank(id){const br=branch==='kids'?'kids':'hero',key=br+':'+id;if(EXB[key])return EXB[key];
  let ext=[],only=0;const urls=['https://raw.githubusercontent.com/galessandrodale93-pixel/tras-sus-pasos-modelos/main/app/exams/'+br+'/'+id+'.json'];try{urls.push(new URL('./exams/'+br+'/'+id+'.json',import.meta.url).href);}catch(e){}
  for(const u of urls){try{const r=await Promise.race([fetch(u,{cache:'no-cache'}),new Promise((_,j)=>setTimeout(()=>j(0),4000))]);if(r&&r.ok){const j=await r.json();ext=(Array.isArray(j)?j:j.questions||[]);if(j&&j.only&&ext.length>=12)only=1;break;}}catch(e){}}
  const stops=Object.values(STORY[id]||{}).map(n=>n&&n.ch).filter(c=>c&&(c.t==='mc'||c.t==='who'));
  const all=(only?ext:[...(EXAMS[id]||[]),...stops,...ext]).filter(x=>x&&!x.espera/* espera su voz nueva */).map(exNorm).filter(exOk),seen=new Set();
  return EXB[key]=all.filter(x=>!seen.has(x.id)&&seen.add(x.id));}
/* arma un intento: N preguntas (Kids menos y más simples), sin repetir las del intento anterior si el banco alcanza, con una reflexión al final */
/* Kids: parejas que preguntan lo mismo con otras palabras (una parada y el Desafío, o una contesta a la otra): en un intento sale una sola */
const EX_GEM=[['¿Cuántos peces grandes sacaron en la red, en la orilla del lago?','¿Cuántos peces grandes sacaron en la red?'],['¿Qué hizo Jesús por los que lo crucificaban?','¿Qué le pidió Jesús al Padre por los que lo crucificaban?'],['Según el experto en la ley, ¿quién fue el prójimo del hombre herido?','¿Quién dijo: «El que mostró compasión.»?'],['¿Qué diferencia a la casa sobre la roca de la casa sobre la arena?','Según Jesús, ¿quién es como el que construye su casa sobre la roca?'],['Después de que Jesús habló, el viento se detuvo y hubo una gran calma.','¿Qué pasó cuando Jesús le habló al viento y a las olas?'],['¿Qué le ofreció Jesús a la mujer junto al pozo de Jacob?','¿Quién dijo: «Esa agua se convierte en un manantial que brota con frescura dentro de ellos y les da vida eterna.»?']];
function exPick(bank,last,kids){const N=kids?8:12,ref=bank.filter(x=>x.t==='reflect'),gr=bank.filter(x=>x.t!=='reflect'&&(!kids||/^(mc|tf)$/.test(x.t)/* «Unir» queda para los grandes: sus frases no tienen voz y el que recién lee se quedaba solo */)),L=new Set(last||[]),sh=a=>{a=a.slice();for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]];}return a;};
  const fresh=sh(gr.filter(x=>!L.has(x.id))),old=sh(gr.filter(x=>L.has(x.id))),n=Math.min(N-(kids?0:1),gr.length);
  /* variedad: primero una de cada tipo, después el resto */
  const out=[],gem=x=>EX_GEM.some(g=>{const i=g.indexOf(x.q);return i>=0&&out.some(o=>o.q===g[1-i]);}),types=[...new Set(fresh.map(x=>x.t))];for(const t of types){const x=fresh.find(v=>v.t===t&&!out.includes(v)&&!gem(v));if(x&&out.length<n)out.push(x);}
  /* Kids: dos de ocho (alguna más si no hay otras) con la correcta más larga que las demás; si no, eligiendo siempre la más larga se aprobaba sin escuchar */
  const larga=x=>x.t==='mc'&&x.o.every((o,i)=>i===x.a||o.length<x.o[x.a].length),cabe=x=>!kids||!larga(x)||out.filter(larga).length<N/4;
  for(const L1 of [fresh,old])for(const x of L1)if(out.length<n&&!out.includes(x)&&!gem(x)&&cabe(x))out.push(x);
  for(const x of [...fresh,...old])if(out.length<n&&!out.includes(x)&&!gem(x))out.push(x);
  for(const x of [...fresh,...old])if(out.length<n&&!out.includes(x))out.push(x);
  const o=sh(out);if(!kids&&ref.length)o.push(ref[Math.floor(Math.random()*ref.length)]);return o;}
function openExam(r,onPass){
  const R=REGIONS[r];if(!EXAMS[R.id]){onPass();return;}
  exBank(R.id).then(b=>openExam1(r,onPass,b)).catch(()=>openExam1(r,onPass,(EXAMS[R.id]||[]).map(exNorm)));}
function openExam1(r,onPass,BANK){
  const R=REGIONS[r],E=BANK;if(!E||!E.length){onPass();return;}
  /* requisitos para rendir: se muestran como una lista con barras, para que se vea lo que falta */
  {let L=[];try{L=(window.W3&&W3.examReq)?W3.examReq(r,branch!=='ados'):[];}catch(e){}const miss=L.filter(x=>x.have<x.need);if(miss.length){const g=document.createElement('div');g.className='exam hx';const bar=x=>{const k=Math.min(1,x.have/x.need),ok=x.have>=x.need;return `<div class="ex-req${ok?' ok':''}"><div class="ex-req-h"><b>${ok?'✓ ':''}${esc(x.label)}</b><span>${Math.min(x.have,x.need)} de ${x.need}</span></div><i><u style="width:${(k*100).toFixed(0)}%"></u></i>${ok?'':`<small>${esc(x.tip)}</small>`}</div>`;};
    g.innerHTML=`<div class="ex-card ex-hum"><small>Desafío de la etapa · ${esc(R.name)}</small><h3>Antes del desafío</h3><p>Completá esto y el desafío se abre.</p>${L.map(bar).join('')}<div class="ex-btns"><button class="ex-later">Seguir explorando</button></div></div>`;document.body.appendChild(g);g.querySelector('.ex-later').onclick=()=>g.remove();return;}}
  {try{window.W3&&W3.humSirve&&W3.humSirve();}catch(e){}const need=humNeed(r),have=(P().attr&&P().attr.hum)||0;if(need>have){const g=document.createElement('div');g.className='exam hx';g.innerHTML=`<div class="ex-card ex-hum"><small>Desafío de la etapa · ${esc(R.name)}</small><h3>Este desafío pide Humildad ${need}</h3><p><span>Tenés ${have}.</span> ${window.W3&&W3.humPista?W3.humPista(need):''}</p><p>Jesús enseñó que el más grande es el que sirve a los demás.</p><p class="ex-ref">Mateo 23:11</p><div class="ex-btns"><button class="ex-room">👥 Invitar a un amigo</button><button class="ex-later">Más tarde</button></div></div>`;document.body.appendChild(g);g.querySelector('.ex-later').onclick=()=>g.remove();g.querySelector('.ex-room').onclick=()=>{g.remove();try{window.W3&&W3.room&&W3.room();}catch(e){}};return;}}
  const p=P(),kids=branch==='kids',ex0=(p.exams=p.exams||{})[R.id]=(p.exams[R.id]||{}),byId={};E.forEach(x=>byId[x.id]=x);
  let items,i=0,ok=0,wrong=[],reflect='',resumed=false;
  const cur=ex0.cur;if(cur&&cur.ids&&cur.ids.every(k=>byId[k])&&cur.i<cur.ids.length){items=cur.ids.map(k=>byId[k]);i=cur.i;ok=cur.ok||0;wrong=(cur.wrong||[]).map(k=>byId[k]).filter(Boolean);resumed=true;}
  else{items=exPick(E,ex0.last,kids);ex0.cur={ids:items.map(x=>x.id),i:0,ok:0,wrong:[],at:Date.now()};ex0.n=(ex0.n||0)+1;save();}
  const graded=items.filter(x=>x.t!=='reflect').length,need=Math.ceil(graded*(kids?.6:.7));
  const keep=()=>{ex0.cur={ids:items.map(x=>x.id),i,ok,wrong:wrong.map(x=>x.id),at:Date.now()};save();};
  const box=document.createElement('div');box.className='exam'+(branch==='ados'?' hx':'');document.body.appendChild(box);
  const shuf=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]);
  const head=()=>`<div class="ex-top"><small>Desafío de la etapa · ${esc(R.name)}</small><div class="ex-bar"><i style="width:${i/items.length*100}%"></i></div><span>${i+1} / ${items.length}</span></div>`;
  const intro=()=>{box.innerHTML=`<div class="ex-card ex-intro"><div class="ex-seal">✦</div><small>Antes de seguir el camino</small><h2>Desafío de la etapa<br><em>${esc(R.name)}</em></h2><p>${kids?`Son ${items.length} preguntas de lo que viviste en esta etapa. ¡Vos podés!`:`Llegó el momento de mostrar todo lo que viviste en esta etapa. Son ${items.length} pasos: preguntas, pasajes para completar, una situación real para resolver y una reflexión para vos.`}</p><p class="ex-note">Para completar esta etapa hacen falta ${need} aciertos de ${graded}. El camino sigue abierto igual. Si no llegás, no pasa nada: repasás y volvés con pasos nuevos.</p>${resumed?`<p class="ex-note"><b>Seguís donde lo dejaste:</b> paso ${i+1} de ${items.length}.</p>`:(ex0.n>1?`<p class="ex-note">Vuelta ${ex0.n}.</p>`:'')}<div class="ex-btns"><button class="ex-go">Empezar</button><button class="ex-later">Más tarde</button></div></div>`;
    box.querySelector('.ex-go').onclick=()=>show();box.querySelector('.ex-later').onclick=()=>{box.remove();refreshMap();};};
  const next=good=>{if(good===true)ok++;else if(good===false)wrong.push(items[i]);i++;keep();i<items.length?show():end();};
  const feedback=(card,good,x)=>{const f=document.createElement('div');f.className='ex-fb '+(good?'ok':'no');f.innerHTML=`<b>${good?'¡Correcto!':'No es esa'}</b><p>${esc(x.exp||'')}</p><small>${esc(x.ref||'')}</small><button class="ex-next">${i+1<items.length?'Siguiente':'Ver resultado'}</button>`;card.appendChild(f);try{if(good&&window.W3&&W3.glowAdd)W3.glowAdd(1,'examen');}catch(e){}vo(good?'¡Correcto!':'No es esa');vo(x.exp,'narrador',{queue:1});f.querySelector('.ex-next').onclick=()=>next(good);f.scrollIntoView({behavior:'smooth',block:'nearest'});};
  const show=()=>{const x=items[i];let h=head()+'<div class="ex-card">';const tag={mc:'Opción múltiple',tf:'Verdadero o falso',match:'Unir',verse:'Completá el pasaje',order:'Ordená',app:'Situación ministerial',reflect:'Reflexión personal'}[x.t];
    h+=`<span class="ex-tag t-${x.t}">${tag}</span><h3>${esc(x.q||'Completá el versículo')}</h3>`;
    if(x.t==='mc'||x.t==='app'){const o=shuf(x.o.map((t,k)=>({t,k})));h+='<div class="ex-opts">'+o.map(v=>`<button data-k="${v.k}">${esc(v.t)}</button>`).join('')+'</div>';}
    if(x.t==='tf')h+='<div class="ex-opts ex-tf"><button data-v="1">Verdadero</button><button data-v="0">Falso</button></div>';
    if(x.t==='match'){const rights=shuf(x.p.map(v=>v[1]));h+='<div class="ex-match">'+x.p.map((v,k)=>`<label><b>${esc(v[0])}</b><select data-k="${k}"><option value="">Elegí…</option>${rights.map(r=>`<option>${esc(r)}</option>`).join('')}</select></label>`).join('')+'</div><button class="ex-check" disabled>Comprobar</button>';}
    if(x.t==='verse')h+=`<p class="ex-verse">${x.parts.map(v=>typeof v==='number'?`<button class="ex-blank" data-b="${v}">______</button>`:esc(v)).join('')}</p><div class="ex-bank">${shuf(x.bank).map(w=>`<button>${esc(w)}</button>`).join('')}</div><button class="ex-check" disabled>Comprobar</button>`;
    if(x.t==='order'){x._o=shuf(x.items.map((t,k)=>({t,k})));h+='<ol class="ex-order"></ol><button class="ex-check">Comprobar</button>';}
    if(x.t==='reflect')h+=`<textarea class="ex-ta" rows="4" maxlength="500" placeholder="Escribí tu respuesta…"></textarea><p class="ex-note">Esta respuesta no tiene nota: es para vos. Queda guardada en tu perfil.</p><button class="ex-check" disabled>Guardar y seguir</button>`;
    h+=`<small class="ex-ref">${esc(x.ref||'')}</small></div>`;box.innerHTML=h;const card=box.querySelector('.ex-card');box.scrollTop=0;vo(x.q||'Completá el versículo');if(voKids())card.querySelectorAll('.ex-opts button').forEach(b=>vo(b.textContent,'narrador',{queue:1}));
    const lock=()=>card.querySelectorAll('button:not(.ex-next),select,textarea').forEach(b=>b.disabled=true);
    if(x.t==='mc'||x.t==='app')card.querySelectorAll('.ex-opts button').forEach(b=>b.onclick=()=>{const good=+b.dataset.k===x.a;lock();b.classList.add(good?'ok':'no');if(!good)card.querySelector(`.ex-opts button[data-k="${x.a}"]`).classList.add('ok');feedback(card,good,x);});
    if(x.t==='tf')card.querySelectorAll('.ex-opts button').forEach(b=>b.onclick=()=>{const good=(b.dataset.v==='1')===x.a;lock();b.classList.add(good?'ok':'no');if(!good)card.querySelector(`.ex-opts button[data-v="${x.a?1:0}"]`).classList.add('ok');feedback(card,good,x);});
    if(x.t==='match'){const sels=[...card.querySelectorAll('select')],chk=card.querySelector('.ex-check');sels.forEach(s=>s.onchange=()=>{chk.disabled=sels.some(v=>!v.value);});
      chk.onclick=()=>{let good=true;sels.forEach(s=>{const k=+s.dataset.k,g=s.value===x.p[k][1];s.parentNode.classList.add(g?'ok':'no');if(!g){good=false;s.parentNode.insertAdjacentHTML('beforeend',`<em>${esc(x.p[k][1])}</em>`);}});lock();feedback(card,good,x);};}
    if(x.t==='verse'){const fill=Array(x.blanks.length).fill(null),bl=[...card.querySelectorAll('.ex-blank')],bank=[...card.querySelectorAll('.ex-bank button')],chk=card.querySelector('.ex-check');
      const sync=()=>{bl.forEach(b=>{const v=fill[+b.dataset.b];b.textContent=v||'______';b.classList.toggle('on',!!v);});bank.forEach(b=>b.classList.toggle('used',fill.includes(b.textContent)));chk.disabled=fill.some(v=>!v);};
      bank.forEach(b=>b.onclick=()=>{if(fill.includes(b.textContent))return;const k=fill.indexOf(null);if(k<0)return;fill[k]=b.textContent;sync();});bl.forEach(b=>b.onclick=()=>{fill[+b.dataset.b]=null;sync();});
      chk.onclick=()=>{const good=fill.every((v,k)=>v===x.blanks[k]);bl.forEach(b=>b.classList.add(fill[+b.dataset.b]===x.blanks[+b.dataset.b]?'ok':'no'));lock();feedback(card,good,x);};}
    if(x.t==='order'){const ol=card.querySelector('.ex-order'),draw=()=>{ol.innerHTML=x._o.map((v,k)=>`<li><span>${esc(v.t)}</span><button data-u="${k}" aria-label="Subir"${k?'':' disabled'}>▲</button><button data-d="${k}" aria-label="Bajar"${k<x._o.length-1?'':' disabled'}>▼</button></li>`).join('');
        ol.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{const k=+b.dataset.u;[x._o[k-1],x._o[k]]=[x._o[k],x._o[k-1]];draw();});ol.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{const k=+b.dataset.d;[x._o[k+1],x._o[k]]=[x._o[k],x._o[k+1]];draw();});};draw();
      card.querySelector('.ex-check').onclick=()=>{const good=x._o.every((v,k)=>v.k===k);ol.querySelectorAll('li').forEach((li,k)=>li.classList.add(x._o[k].k===k?'ok':'no'));lock();feedback(card,good,good?x:Object.assign({},x,{exp:(x.exp||'')+' Orden correcto: '+x.items.map((t,k)=>(k+1)+'. '+t).join(' · ')}));};}
    if(x.t==='reflect'){const ta=card.querySelector('.ex-ta'),chk=card.querySelector('.ex-check');ta.oninput=()=>{chk.disabled=ta.value.trim().length<15;};chk.onclick=()=>{reflect=ta.value.trim();next(null);};}
  };
  const end=()=>{const pass=ok>=need,ex=p.exams=p.exams||{},prev=ex[R.id]||{},first=pass&&!prev.passed,pts=ok*15+(first?100:0);
    ex[R.id]={best:Math.max(prev.best||0,ok),of:graded,passed:prev.passed||pass,pts:(prev.pts||0)+(first?pts:0),reflect:reflect||prev.reflect||'',at:new Date().toISOString(),n:(()=>{try{if(branch==='ados'&&pass&&window.W3&&W3.axGain)W3.axGain('sab',first?4:1);}catch(e){}return prev.n||1;})(),tries:(prev.tries||(prev.hist||[]).length)+1,last:items.map(x=>x.id),hist:[...(prev.hist||[]),{ok,of:graded,pass,at:Date.now()}].slice(-12)};save();refreshHud();
    if(pass&&first)setTimeout(()=>{try{window.W3&&W3.examPrize&&W3.examPrize(R.name);}catch(e){}},2200);
    box.innerHTML=`<div class="ex-card ex-end ${pass?'pass':'fail'}"><div class="ex-seal">${pass?'🏆':'📖'}</div><small>Desafío de ${esc(R.name)}</small><h2>${pass?'¡Desafío superado!':'Todavía no'}</h2><div class="ex-score"><b>${ok}</b><span>de ${graded} aciertos</span></div>
      <p>${pass?(first?`Sumaste ${fmt(pts*PX)} puntos. ¡Seguí el camino!`:'Ya habías superado este desafío. ¡Bien repasado!'):`Te faltó poquito: hacen falta ${need}. Esto te va a ayudar para la próxima:`}</p>
      ${wrong.length?'<ul class="ex-rev">'+wrong.map(w=>`<li><b>${esc(w.q||'Completar el pasaje')}</b><small>${esc(w.ref||'')}</small></li>`).join('')+'</ul>':''}
      <div class="ex-btns"><button class="ex-go">${pass?'Continuar':'Volver a intentarlo'}</button>${pass?'':'<button class="ex-later">Repasar el camino</button>'}</div></div>`;
    box.querySelector('.ex-go').onclick=()=>{if(pass){box.remove();onPass();}else{box.remove();openExam(r,onPass);}};const l=box.querySelector('.ex-later');if(l)l.onclick=()=>{box.remove();refreshMap();};};
  intro();
}

/* ===== Trama de Hero: capítulos, compañeros, ganchos y rollo de Isaías (datos en app/story/hero_story.js) ===== */
const HST={mod:null,busy:false,q:[]};
/* si la bajada falla no queda anotada: se vuelve a pedir a los 10 s, y mientras tanto ningún capítulo se pierde */
const hstLoad=()=>HST.mod||(Date.now()<(HST.no||0)?Promise.resolve(null):(HST.mod=import('./story/hero_story.js'+(HST.n?'?r='+HST.n:'')).then(m=>{HST.ok=1;return m;}).catch(()=>{HST.mod=null;HST.n=(HST.n||0)+1;HST.no=Date.now()+1e4;return null;})));
const hstP=()=>{const p=P();p.story=p.story||{open:{},close:{},scroll:[]};p.story.open=p.story.open||{};p.story.close=p.story.close||{};p.story.scroll=p.story.scroll||[];return p.story;};
const hstFree=()=>{if(Date.now()<(HST.fes||0))return false;const mv=document.getElementById('mapView'),stp=document.getElementById('stop'),ar=document.getElementById('arcade');if(!mv||mv.hidden)return false;if(stp&&!stp.hidden)return false;if(ar&&!ar.hidden)return false;if(document.body.classList.contains('v3boot'))return false;const lu=document.getElementById('levelup'),mn=document.getElementById('menu');if(lu&&!lu.hidden)return false;if(mn&&!mn.hidden)return false;if(window.W3&&W3.cineBusy&&W3.cineBusy())return false;return !document.querySelector('#v3fail,#dim.on,.khp,.exam,.v3lobby,.hst,.cine-ui.on,#v3sheet:not([hidden]),.film,.mg-wrap');};
function hstCard(html,onClose){const d=document.createElement('div');d.className='hst';d.innerHTML=`<div class="hst-in" role="dialog">${html}<div class="hst-btns"><button class="hst-go">Seguir</button></div></div>`;document.body.appendChild(d);requestAnimationFrame(()=>d.classList.add('on'));const go=d.querySelector('.hst-go');try{go.focus({preventScroll:true});}catch(e){}d.querySelectorAll('[data-hst]').forEach(b=>b.onclick=()=>{if(b.dataset.hst==='scroll')hstScroll();});go.onclick=()=>{d.classList.remove('on');setTimeout(()=>{d.remove();HST.busy=false;onClose&&onClose();hstPump();},350);};HST.busy=true;}
const hstSay=(M,list)=>list.map(([k,t])=>{const c=M.HCOMP[k];return `<div class="hst-say"><span class="hst-ico">${c.ico}</span><div><b>${esc(c.name)}</b><small>${esc(c.who)}</small><p>${esc(t)}</p></div></div>`;}).join('');
/* capítulos en formato cinemático (plano y contraplano en el mundo 3D); si no se puede, quedan las tarjetas */
const hstCast=(steps)=>{const c={};steps.forEach(x=>{if(['esc','zel','rom'].includes(x.who))c[x.who]={};(x.o||[]).forEach(o=>(o.then||[]).forEach(y=>{if(['esc','zel','rom'].includes(y.who))c[y.who]={};}));});return c;};
async function hstCineOpen(M,R,C){const W=window.W3;if(!W||!W.cine||!W.cineOk||!W.cineOk())return false;const nm=P().name||'';
  if(R.id==='resurreccion'&&W.dawnScene){HST.busy=true;const st0=hstP();if(await W.dawnScene()){st0.dawn=1;save();}HST.busy=false;if(!W.cineOk())await new Promise(r=>setTimeout(r,800));}
  const eco=(window.W3&&W3.camEco)?W3.camEco(R.id):[];const steps=((P().inicio||{}).ap&&C.ya||C.open).map(t=>({who:'nar',t:t.replace('{name}',nm)})).concat(eco,C.say.slice(0,2).map(([k,t],i)=>({who:k,t,g:i?null:'point'})));
  const A=M.HASK&&M.HASK[R.id];if(A)steps.push({who:A.who,ask:A.q,o:A.o.map(([t,tag,att,rep])=>({t,fn:()=>{const st=hstP();st.att=st.att||{esc:0,zel:0,rom:0};for(const k in att)st.att[k]=(st.att[k]||0)+att[k];const p=P();p.dones=p.dones||{};p.dones[tag]=(p.dones[tag]||0)+1;st.ans=st.ans||{};st.ans[R.id]=tag;save();try{window.W3&&W3.camStart&&W3.camStart(R.id,tag);}catch(e){}},then:[{who:rep[0],t:rep[1],g:'nod'}]}))});
  HST.busy=true;const ok=W.cine({cast:hstCast(steps),steps,onDone:()=>{HST.busy=false;setTimeout(hstPump,1500);}});if(!ok)HST.busy=false;return ok;}
async function hstCineClose(M,R,C,extra,got,st){const W=window.W3;if(!W||!W.cine||!W.cineOk||!W.cineOk())return false;
  if(R.id==='cruz'&&W.crossScene){HST.busy=true;await W.crossScene(false);HST.busy=false;await new Promise(r=>setTimeout(r,900));if(!W.cineOk())return false;}
  const steps=extra.map(([k,t])=>({who:k,t}));got.forEach(id=>{const f=M.HSCROLL[id];steps.push({who:'esc',t:'Encontramos otro fragmento del rollo. '+f.ref+': '+(f.q?'«'+f.q+'»':f.t),g:'point'});});
  steps.push({who:'nar',t:C.hook});HST.busy=true;
  const ok=W.cine({cast:hstCast(steps),steps,onDone:async()=>{toast('Rollo de Isaías: '+st.scroll.length+' de 9 fragmentos');const D=M.DIARY&&M.DIARY[R.id];if(D&&W.diaryOpen){await new Promise(r=>setTimeout(r,900));vo(D,'narrador');await W.diaryOpen(R.id,`<small class="dia-k">Capítulo ${C.n} · ${esc(C.t)}</small><p class="dia-p">${esc(D)}</p><p class="hst-n">¿Y vos? Escribí en tu diario lo que te dejó esta etapa.</p>`);}HST.busy=false;if(R.id==='cruz')setTimeout(()=>hstScroll(true),600);else setTimeout(hstPump,1500);}});if(!ok)HST.busy=false;return ok;}
async function hstOpen(r){const M=await hstLoad();if(!M)return;const R=REGIONS[r],C=M.HCHAP[R.id];if(!C)return;const st=hstP();if(st.open[R.id])return;st.open[R.id]=1;save();
  if(await hstCineOpen(M,R,C))return;
  const nm=P().name||'';hstCard(`<small class="hst-k">Capítulo ${C.n}</small><h2>${esc(C.t)}</h2>${C.open.map(t=>`<p class="hst-p">${esc(t.replace('{name}',nm))}</p>`).join('')}${hstSay(M,C.say.slice(0,2))}`);try{vo(C.open.join(' ').replace('{name}',nm),'narrador',{queue:1});}catch(e){}}
async function hstClose(r){const M=await hstLoad();if(!M)return;const R=REGIONS[r],C=M.HCHAP[R.id];if(!C)return;const st=hstP();if(st.close[R.id])return;st.close[R.id]=1;
  const got=[R.id].concat(R.id==='cruz'?['resurreccion']:[]).filter(id=>M.HSCROLL[id]&&!st.scroll.includes(id));got.forEach(id=>st.scroll.push(id));try{if(got.length&&window.W3&&W3.axGain)W3.axGain('sab',2*got.length);}catch(e){}save();
  const fr=got.map(id=>{const f=M.HSCROLL[id];return `<div class="hst-scroll"><small>📜 Fragmento del rollo · ${esc(f.ref)}</small>${f.q?`<p class="hst-q">«${esc(f.q)}»</p>`:''}<p>${esc(f.t)}</p></div>`;}).join('');
  const extra=C.say.slice(2);{const at=(st.att||{});if((at.zel||0)>=2)extra.push(['zel','Te vi con los que nadie mira. Yo no me hubiera acercado… pero me quedé pensando.']);else if((at.zel||0)<=-2)extra.push(['zel','A veces pasamos de largo, ¿no? Yo también.']);if((at.esc||0)>=2)extra.push(['esc','La misericordia que mostraste vale más que muchos sacrificios. Así lo enseñaban los profetas.']);}if(await hstCineClose(M,R,C,extra,got,st))return;hstCard(`<small class="hst-k">Fin del capítulo ${C.n} · ${esc(C.t)}</small>${extra.length?hstSay(M,extra):''}<p class="hst-hook">${esc(C.hook)}</p>${fr}<p class="hst-n">Rollo de Isaías: ${st.scroll.length} de 9 fragmentos.${R.id==='cruz'?' Frente a la cruz, Eleazar lo lee completo.':''}</p>${st.scroll.length?'<button class="hst-ghost" data-hst="scroll">Leer el rollo</button>':''}`,R.id==='cruz'?()=>hstScroll(true):null);}
async function hstScroll(full){const M=await hstLoad();if(!M)return;const st=hstP(),have=new Set(st.scroll),O=['nacimiento','infancia','galilea','milagros','cruz5','parabolas','bautismo','jerusalen','resurreccion','cruz12'];
  const rows=O.map(k=>{const id=k.startsWith('cruz')?'cruz':k,f=M.HSCROLL[id];if(!f)return '';if(!have.has(id))return `<li class="miss">— Fragmento que todavía no encontraste —</li>`;if(k==='cruz5')return `<li><small>Isaías 53:5</small><p class="hst-q">«${esc(f.q)}»</p></li>`;if(k==='cruz12')return `<li><small>Isaías 53:12</small><p>${esc(f.t)}</p></li>`;return `<li><small>${esc(f.ref)}</small><p>${esc(f.t)}</p></li>`;}).join('');
  if(HST.busy){document.querySelectorAll('.hst').forEach(x=>x.remove());HST.busy=false;}
  hstCard(`<small class="hst-k">Rollo de Isaías · capítulo 53</small><h2>${full?'Frente a la cruz':'El siervo que sufre'}</h2><p class="hst-p">Unos setecientos años antes, el profeta Isaías describió a un siervo de Dios que iba a sufrir en lugar del pueblo. ${have.size} de 9 fragmentos.</p><ol class="hst-roll">${rows}</ol><p class="hst-note">El versículo 53:5 se cita de la NTV; los demás se cuentan con palabras propias.</p>`);
  if(full){try{vo('Pero él fue traspasado por nuestras rebeliones y aplastado por nuestros pecados.','narrador',{queue:1});}catch(e){}}}
/* quien recién empieza: primero el regalo de bienvenida (viene solo en segundos) y después el capítulo 1; si algo falla, a los 45 s arranca igual */
function hstEspera(){if(window.KHA&&KHA.on){HST.w=0;return true;}const p=P(),q=p.inicio;if(document.getElementById('v3reveal'))return true;if(q?(q.fin||!q.on):Object.keys(p.done||{}).length)return false;if(q&&q.g)return Date.now()-(q.gt||0)<4500;HST.w=HST.w||Date.now();return Date.now()-HST.w<45000;}
function hstPump(){if(HST.busy||!HST.q.length||!hstFree()||hstEspera())return;if(!HST.ok){hstLoad();return;}const [k,r]=HST.q.shift();(k==='open'?hstOpen:hstClose)(r);}
setInterval(()=>{try{if(branch!=='ados'||!current)return;const p=P(),r=curRegion(),R=REGIONS[r];if(R&&!hstP().open[R.id]&&!HST.q.some(x=>x[0]==='open'&&x[1]===r))HST.q.push(['open',r]);hstPump();}catch(e){}},2500);
setInterval(()=>playTick(),15000);
/* Kids: la escena de la cruz (al cerrar esa etapa, después del festejo) y la del amanecer. Esperan a que no haya nada en marcha. Se anotan recién cuando se vieron enteras y sin nada encima; la marca vieja (kcross, dawn) se ponía sin mostrarlas */
async function kEscenas(){try{if(branch==='ados'||!current||HST.busy||!window.W3||!W3.dawnScene||!W3.cineOk2||!W3.cineOk2()||(W3.libre&&!W3.libre())||!hstFree())return;const p=P(),R=REGIONS[curRegion()],st=hstP();if(!R||!/^(cruz|resurreccion)$/.test(R.id))return;
  const k=((p.regions||{}).cruz||{}).complete&&!st.kcruz?'kcruz':R.id==='resurreccion'&&!st.kalba?'kalba':null;HST.kn=HST.kn||{};if(!k||(HST.kn[k]=(HST.kn[k]||0)+1)>3)return;
  HST.busy=true;let ok=false;try{ok=await(k==='kcruz'?W3.crossScene(true):W3.dawnScene());}finally{HST.busy=false;}if(ok&&hstFree()){st[k]=1;save();}}catch(e){}}
setInterval(kEscenas,3000);
function finishRegion(r){setTimeout(()=>{try{khEval();}catch(e){}},4000);HST.fes=Date.now()+4500;/* el festejo primero: «¡Etapa completada!» sale a los 1,8 s, y la escena (Kids) o el cierre del capítulo (Hero) esperan a que se cierre */
  const p=P(),R=REGIONS[r].id,ids=ORDER.map(k=>`${R}-${k}`).filter(isDone),okN=ids.filter(id=>p.done[id]).length,acc=ids.length?okN/ids.length:0;
  Object.assign(p.regions[R],{complete:true,stars:acc>=.9?3:acc>=.7?2:1,correct:okN,answered:ids.length});
  if(ids.length&&okN===ids.length)award('perfecto');
  if(REGIONS.every(x=>p.regions[x.id]&&p.regions[x.id].complete))award('peregrino');
  save();refreshMap();celebrate(r);if(branch==='ados')HST.q.push(['close',r]);
}
function celebrate(r){
  $('#barFill').style.width='100%';
  setTimeout(()=>{
    let rc=$('#bar').getBoundingClientRect();if(!rc.width)rc=$('#hudLv').getBoundingClientRect();const fly=document.createElement('div');fly.className='bar-fly';fly.innerHTML='<i></i>';
    Object.assign(fly.style,{left:rc.left+'px',top:rc.top+'px',width:rc.width+'px',height:rc.height+'px'});document.body.appendChild(fly);
    const W=Math.min(innerWidth*.82,420),H=22,L=(innerWidth-W)/2,Tp=innerHeight*.44-H/2;$('#dim').classList.add('on');
    const an=fly.animate([{left:rc.left+'px',top:rc.top+'px',width:rc.width+'px',height:rc.height+'px'},{left:L+'px',top:Tp+'px',width:W+'px',height:H+'px'}],{duration:reduce?1:850,easing:'cubic-bezier(.55,-0.25,.25,1.25)',fill:'forwards'});
    an.onfinish=()=>{fly.classList.add('glow');const cx=innerWidth/2,cy=Tp+H/2;petals(cx,cy,180);sparks(cx,cy,90,2.2);setTimeout(()=>petals(cx,cy-40,80),220);setTimeout(()=>{fly.classList.add('out');showLevelUp(r);setTimeout(()=>fly.remove(),600);},520);};
  },450);
}
function showLevelUp(r){
  const p=P(),R=REGIONS[r],st=p.regions[R.id],next=REGIONS[r+1],gpts=regionGames(p,R.id),tpts=st.trivia||0;
  const mh=pendingMedals.length?`<div><p class="kicker" style="margin:0 0 8px">Medallas nuevas</p><div class="new-medals">${pendingMedals.map(id=>{const m=MEDALS.find(x=>x.id===id);return `<span class="mchip">${coin(m,26)}${m.name}</span>`;}).join('')}</div></div>`:'';pendingMedals=[];
  $('#levelup').innerHTML=`<div class="lu" role="dialog" aria-label="Etapa completada"><span class="kicker">Etapa ${r+1} · ${R.name}</span><h2>¡Etapa completada, ${esc(p.name)}!</h2>
   <div class="stars">${[1,2,3].map(k=>STAR(k<=st.stars)).join('')}</div>
   <div><div class="big" id="luScore">0</div><span class="muted" style="font-size:14px;font-weight:800">puntos en esta etapa</span></div>
   <div class="stats"><div class="stat glass"><b>${st.correct}/${st.answered}</b><span>Correctas</span></div><div class="stat glass"><b>${fmt(gpts)}</b><span>En juegos</span></div><div class="stat glass"><b>${p.best}</b><span>Mejor racha</span></div></div>${mh}
   <div class="btns"><button class="primary" id="luGo">${next?'Seguir hacia '+next.name:'Ver el ranking'}</button></div>
   ${next?'':'<p class="muted" style="margin:0;font-size:14px;font-weight:700">¡Terminaste Tras sus pasos! La historia de Jesús sigue en sus discípulos: la vas a vivir en el próximo curso, Hechos.</p>'}</div>`;
  $('#levelup').hidden=false;const sc=$('#luScore');
  setTimeout(()=>countTo(sc,0,(tpts+gpts)*PX,1300,()=>{const b=sc.getBoundingClientRect();sparks(b.left+Math.random()*b.width,b.top+Math.random()*b.height,6,1.2);}),300);
  $('#luGo').onclick=()=>{$('#levelup').hidden=true;$('#dim').classList.remove('on');if(next){toast(`Etapa ${r+2}: ${next.name}. Tocá la primera parada.`);}else{renderRank();show('rankView');}};
}

/* ===== PANTALLAS ===== */
const VIEWS=['hubView','adosView','homeView','authView','profilesView','createView','mapView','medalsView','rankView'];
function show(id){VIEWS.forEach(v=>$('#'+v).hidden=v!==id);document.body.classList.toggle('ent',ENTRADA.includes(id));if(id==='profilesView')delete $('#profilesView').dataset.paso;else document.body.classList.remove('lago');if(id!=='mapView')scrollTo(0,0);}
const ENTRADA=['authView','profilesView','contactView'];
const stagesDone=p=>Object.values(p.regions).filter(x=>x.complete).length;
const BR={kids:{name:'Kids',min:6,max:11,def:9},ados:{name:'Hero',min:12,max:18,def:14}};
const HASH={kids:'kids',ados:'hero'},fromHash=h=>h==='hero'||h==='ados'?'ados':h==='kids'?'kids':null;
function setBranch(b){branch=b;document.body.dataset.branch=b;try{history.replaceState(null,'','#'+HASH[b]);}catch(e){}}

/* inicio y sesión */
function renderSession(s){
  let h;
  if(s.loading)h='<span>Cargando tu cuenta…</span>';
  else if(!s.loggedIn)h='<span>Para jugar necesitás una cuenta familiar.</span><button class="linkbtn" data-act="login">Ingresar</button>';
  else{const m=s.member||{},n=m.firstName||m.displayName||'tu familia';h=`<span>Hola, ${esc(n)}</span><button class="linkbtn" data-act="logout">Cerrar sesión</button>`;}
  document.querySelectorAll('[data-session]').forEach(el=>el.innerHTML=h);
}
const LANDING={kids:'homeView',ados:'adosView'};
const onLanding=()=>['hubView','homeView','adosView'].some(v=>$('#'+v).hidden===false);
/* la entrada es una sola, como en el juego de la compu: primero la cuenta, después «¿Quién juega hoy?» con los personajes de Kids y de Hero juntos,
   y la edad del personaje dice si va a Kids o a Hero. «quiere» guarda por cuál de los dos vino (para proponer la edad al crear). */
let quiere=null;
function sinRama(){branch=null;delete document.body.dataset.branch;}
/* por dónde pasó la visita, sin datos de la persona (assets/pasos.js): qué pantalla vio y qué botón tocó, para saber dónde se va la gente */
function huella(k){try{if(window.khMarca)khMarca(k);else (window.khCola=window.khCola||[]).push(k);}catch(e){}}
function play(b){quiere=b;const s=getMemberState();if(s.loading){show('authView');$('#authView').classList.add('espera');setTimeout(()=>play(b),150);return;}if(s.loggedIn)loadProfiles();else if(!b)entradaLibre();else if(conCuenta()&&!TESTER())openAuth();else jugarLibre(b);}
/* desde el 27/12/2026 la primera parada se juega sin cuenta y la cuenta se pide justo después (muroCuenta): el 26/12, pidiéndola en la puerta,
   pasaba menos de 1 de cada 5. Los aparatos de prueba (?tester=…) siguen sin cuenta todo el camino. */
const primeraHecha=p=>!!p&&Object.keys(p.done||{}).length>0;
/* ¿ya entró alguna vez al mundo de este juego? La red llena y el corto de Hero son solo para la primera vez (Gui, 2/1/2027). «entro» viaja con la partida, así que vale también en otro aparato con la misma cuenta;
   a los que jugaban de antes se los reconoce por lo que tienen hecho, el regalo de bienvenida o 2 minutos jugados. Mira todos los personajes de la cuenta y la partida de invitado de este aparato */
const yaJugo=p=>!!p&&(!!p.entro||primeraHecha(p)||!!(p.inicio&&(p.inicio.g||p.inicio.fin))||(p.playMs||0)>12e4);
const yaEntro=b=>[current,...profiles.filter(x=>x.rama===b),invitadoAntes(b)].some(yaJugo);
window.khEntro=()=>{const p=P();if(p&&!p.entro){p.entro=Date.now();save();}};
const invitadoFrena=b=>!TESTER()&&primeraHecha(invitadoAntes(b));
function jugarLibre(b){if(invitadoFrena(b)){pedirCuenta(b);return;}startDemo(b);}
/* sin cuenta: Kids o Hero, y «Ya tengo cuenta» */
function entradaLibre(){
  huella('quien');try{sessionStorage.removeItem('kh:otra');}catch(e){}sinRama();entradaArma();logoLibre(true);show('profilesView');lago();$('#profTitle').textContent='¿Quién juega hoy?';const sub=$('#profSub');if(sub)sub.textContent='';$('#newPlayer').hidden=true;
  const cara=b=>new URL('./ui/cara-'+(b==='kids'?'kids':'hero')+'.webp',import.meta.url).href;/* la cara del personaje con el que se juega, no un dibujo */
  /* viene de la web con Kids o Hero ya elegido (?v=kids, ?v=hero): esa puerta va primero y marcada */
  let eleg=null;try{eleg=fromHash(new URLSearchParams(location.search).get('v')||'');}catch(e){}
  $('#players').innerHTML=(eleg==='ados'?['ados','kids']:['kids','ados']).map(b=>`<li><button class="qj libre ${b==='kids'?'kids':'hero'}${eleg===b?' eleg':''}" type="button" data-libre="${b}"><span class="qj-c"><img src="${cara(b)}" alt="" width="100" height="100"></span><b data-notr>${b==='kids'?'Kids':'Hero'}</b><small><em>${b==='kids'?'De 6 a 11 años':'Desde los 12 años'}</em></small><i class="qj-go">${invitadoAntes(b)?'Seguir':'Jugar'}</i></button></li>`).join('');
  $('#players').querySelectorAll('[data-libre]').forEach(x=>x.onclick=()=>{quiere=x.dataset.libre;huella('toca-'+(quiere==='kids'?'kids':'hero'));try{window.KP&&window.KP.suena();}catch(e){}jugarLibre(quiere);});
  $('#profNote').textContent='Empezá sin cuenta. Después de la primera parada creás una y seguís desde ahí.';profPie('Ya tengo cuenta',()=>openAuth());
  const q=window.khToca;window.khToca=null;if(q==='cuenta'){openAuth();return;}if(q){const x=$('#players').querySelector('[data-libre="'+(q==='kids'?'kids':'ados')+'"]');if(x)x.click();}/* tocó Kids o Hero en la primera foto, antes de que el juego terminara de llegar */
}
/* el lago de la entrada (app/pesca): en el celular, parado o acostado, y en cualquier ventana angosta. La foto va primero y los peces aparecen arriba de ella cuando llegan. En la compu queda la portada de siempre */
const LAGO=matchMedia('(max-aspect-ratio:1/1),(max-height:520px)');
function lago(){document.body.classList.toggle('lago',LAGO.matches);if(!LAGO.matches)return;requestAnimationFrame(lagoAlto);import(new URL('./pesca/pesca.js',import.meta.url).href).then(m=>m.portada()).catch(e=>console.warn('pesca',e));}
/* en las pantallas bajas el lago sube lo justo para que la pregunta quede en el agua y no arriba de la barca (la misma cuenta está en la primera foto, jugar.html) */
function lagoAlto(){if(!document.body.classList.contains('lago')||getComputedStyle($('#profilesView')).display!=='flex')return;/* los estilos todavía no llegaron */const H=innerHeight,agua=H*(innerWidth/H<.8?.6:.627),y=$('#profTitle').getBoundingClientRect().top,v=Math.round(Math.max(0,Math.min(H*.19,agua+12-y)));document.documentElement.style.setProperty('--sube',v+'px');try{window.KP&&window.KP.sube(v);}catch(e){}}
addEventListener('resize',()=>requestAnimationFrame(lagoAlto));try{new ResizeObserver(()=>lagoAlto()).observe($('#players'));}catch(e){setTimeout(lagoAlto,1500);}
LAGO.addEventListener&&LAGO.addEventListener('change',()=>{if(!$('#profilesView').hidden){if(!LAGO.matches&&window.KP)window.KP.quita();lago();}});
/* ¿Cómo querés jugar? Un paso propio, antes de la carga: individual, con amigos o multijugador (solo Hero). Lo elegido queda en window.KHMODO y lo usa walk3d.js al abrir el mundo */
let modoYa=false;
/* «Probar de nuevo» recarga la página: vuelve al mundo con lo que ya había elegido, sin preguntarle otra vez */
function otraGuarda(){try{if(window.KHMODO)sessionStorage.setItem('kh:otra',JSON.stringify({k:KHMODO.k,code:KHMODO.code,crear:KHMODO.crear,b:current&&current.rama,t:Date.now()}));}catch(e){}}
function otraVez(b){try{const o=JSON.parse(sessionStorage.getItem('kh:otra')||'null');sessionStorage.removeItem('kh:otra');return o&&o.b===b&&Date.now()-o.t<6e5&&/^(solo|amigos|multi)$/.test(o.k)?{k:o.k,code:o.code||'',crear:!!o.crear}:null;}catch(e){return null;}}
const MD_IC={solo:'<path d="M12 3.2a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM5.5 20c0-4.6 2.6-8 6.5-8s6.5 3.4 6.5 8z"/>',amigos:'<path d="M8.2 4.4a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6zM16.4 5.6a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8zM2 19.5c0-4.4 2.5-7.5 6.2-7.5s6.2 3.1 6.2 7.5zM16 19.5c0-2.8-.8-5.2-2.2-7 .8-.5 1.7-.7 2.6-.7 3.2 0 5.4 2.8 5.4 7.7z"/>',multi:'<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zM9 11h6c-.1-2.9-1.400-5.400-3-6.400C10.400 5.600 9.100 8.100 9 11zm-2 0c.1-2.200.6-4.100 1.500-5.600A7.500 7.500 0 0 0 4.600 11zm10 0h2.400a7.500 7.500 0 0 0-3.900-5.600c.9 1.500 1.400 3.400 1.500 5.600zm-2 2H9c.1 2.900 1.400 5.400 3 6.400 1.600-1 2.900-3.500 3-6.400zm-8 0H4.600a7.500 7.500 0 0 0 3.900 5.600C7.600 17.100 7.100 15.200 7 13zm10 0c-.1 2.200-.6 4.100-1.500 5.600a7.500 7.500 0 0 0 3.900-5.600z"/>'};
function pasoModo(seguir){
  const kid=branch!=='ados',p=P(),libre=!!p.demo,nivel=lvOf(total(p)),conMulti=!libre&&nivel>=5,prim=!yaEntro(kid?'kids':'ados');let sala='';try{sala=sessionStorage.getItem('tsp:join')||'';}catch(e){}
  const va=(k,code)=>{huella('modo-'+k);modoYa=true;window.KHMODO={k,code:code||'',crear:k==='amigos'&&!code};try{window.KP&&window.KP.elige(kid?'kids':'hero',prim);}catch(e){}seguir();};
  if(sala){va('amigos',sala);return;}/* vino por el enlace de un amigo: ya está elegido */
  entradaArma();logoLibre(true);document.body.classList.remove('v3boot');show('profilesView');lago();huella('modos');adelanta();
  const v=$('#profilesView'),tit=$('#profTitle'),caja=$('#players'),nota=$('#profNote'),sub=$('#profSub');if(sub)sub.textContent='';$('#newPlayer').hidden=true;v.dataset.paso='modo';v.dataset.rama=kid?'kids':'hero';atrasArma();
  const carta=(k,b,s,c)=>`<li><button type="button" class="md ${c||''}" data-md="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${MD_IC[k]||MD_IC.amigos}</svg><span><b>${b}</b><small>${s}</small></span></button></li>`;
  const modos=()=>{tit.textContent='¿Cómo querés jugar?';nota.textContent='';
    caja.innerHTML=carta('solo','Individual','Tu mundo, a tu ritmo')+carta('amigos','Con amigos','Hasta 5, con un código')+(kid?'':carta('multi','Multijugador',conMulti?'Con jugadores de todos lados':'Con tu cuenta, desde el nivel 5',conMulti?'':'falta'));
    caja.querySelector('[data-md=solo]').onclick=()=>va('solo');caja.querySelector('[data-md=amigos]').onclick=amigos;
    const mu=caja.querySelector('[data-md=multi]');if(mu)mu.onclick=()=>{if(conMulti){va('multi');return;}huella('modo-falta');mu.querySelector('small').textContent=libre?'Empezá individual y creá tu cuenta: se abre en el nivel 5':'Se abre en el nivel 5. Vas por el '+nivel;mu.classList.remove('avisa');void mu.offsetWidth;mu.classList.add('avisa');};
    profPie('Volver',()=>{try{window.KP&&window.KP.suena();}catch(e){}goHome();});requestAnimationFrame(lagoAlto);};
  const amigos=()=>{tit.textContent='¿Tenés un código?';nota.textContent='';
    caja.innerHTML=carta('crear','No, crear una sala','Te damos el código para invitar')+`<li><form class="md cod"><input maxlength="12" placeholder="Sí, es este" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Código de la sala"><button type="submit" disabled>Entrar</button></form></li>`;
    caja.querySelector('[data-md=crear]').onclick=()=>va('amigos');const f=caja.querySelector('form'),i=f.querySelector('input'),b=f.querySelector('button');i.oninput=()=>{i.value=i.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);b.disabled=i.value.length<6;};f.onsubmit=e=>{e.preventDefault();if(i.value.length===6){i.blur();va('amigos',i.value);}};
    profPie('Volver',modos);requestAnimationFrame(lagoAlto);};
  modos();
}
/* mientras se elige cómo jugar, el código del mundo ya va bajando */
function adelanta(){if(adelanta.ya)return;adelanta.ya=1;try{const l=document.createElement('link');l.rel='modulepreload';l.href=new URL('./walk3d.js',import.meta.url).href;document.head.appendChild(l);}catch(e){}}
function logoLibre(si){if(si)entradaArma();/* con cuenta se entra directo acá, sin haber pasado por el ingreso: el logo todavía no estaba armado */let l=$('#profLogo');if(!l&&si){l=$('#authView .ent-logo').cloneNode(true);l.id='profLogo';$('#profilesView').prepend(l);}if(l)l.hidden=!si;}
function profPie(t,f){let pie=$('#profPie');if(!pie){pie=document.createElement('div');pie.id='profPie';pie.innerHTML='<button type="button" class="qj-b"></button>';$('#profNote').after(pie);}const b=pie.firstChild;b.textContent=t;b.onclick=f;const ins=document.getElementById('tspInst');if(ins&&ins.parentNode!==pie&&document.body.classList.contains('lago'))pie.append(ins);}
/* volvió alguien que ya hizo su primera parada sin cuenta: se le pide ahí mismo, sin cargar el mundo para frenarlo adentro */
function pedirCuenta(b){huella('frena');otraGuarda();quiere=b;try{sessionStorage.setItem('kh:sigue',b);}catch(e){}openAuth(true);motivo('¡Ya hiciste tu primera parada! Con tu cuenta guardás tu avance y seguís desde ahí.');}
const salaQ=()=>{try{return sessionStorage.getItem('tsp:join')||'';}catch(e){return '';}};
function motivo(t){let m=$('#entMotivo');if(!m){m=document.createElement('p');m.id='entMotivo';$('#authView .auth').before(m);}m.textContent=t||'';m.hidden=!t;}
const TESTER=()=>{try{return localStorage.getItem('tsp:tester')==='1';}catch(e){return false;}};
/* salir del juego es una sola cosa: cierra la sala, la voz y el multijugador */
function salirDeSala(){guardaYa();modoYa=false;try{window.W3&&W3.salir&&W3.salir();}catch(e){}}
function landing(b){salirDeSala();current=null;try{sessionStorage.removeItem('kh-login');}catch(e){}goHome(b);}
function goHome(b){salirDeSala();current=null;sinRama();try{history.replaceState(null,'',location.pathname);}catch(e){}quiere=b||quiere;const s=getMemberState();if(s.loading){show('authView');$('#authView').classList.add('espera');setTimeout(()=>{if(!current&&$('#authView').classList.contains('espera'))goHome();},150);return;}if(s.loggedIn){loadProfiles();return;}let sala='';try{sala=sessionStorage.getItem('tsp:join')||'';}catch(e){}if(sala){openAuth(true);motivo('Te esperan en la sala '+sala+'. Entrá con tu cuenta o creá una.');}else entradaLibre();}
function goBack(){goHome();}
function startDemo(b){setBranch(b);try{history.replaceState(null,'',location.pathname+location.search+'#jugar-'+(b==='kids'?'kids':'hero'));}catch(e){}const id='demo-'+b;let loc=null;try{loc=JSON.parse(localStorage.getItem(CACHE+':'+id)||'null');}catch(e){}current={...blank(),...(loc||{}),id,name:'Caminante',rama:b,demo:true,avatar:{g:b==='ados'?'chico':'chica',age:b==='ados'?14:9,skin:'#E6B691',hair:'#2A1B14',outfit:b==='ados'?'#2FAE7C':'#5B8DEF'/* con la túnica naranja, aclarada, la nena de Kids parecía sin ropa */}};profiles=[current];enterMap();}
function route(){if(!TSP_OK)return;const raw=location.hash.replace('#','');const sala=/^sala-(kids|hero)-([A-Za-z0-9]{6})$/.exec(raw);if(sala){try{sessionStorage.setItem('tsp:join',sala[2].toUpperCase());}catch(e){}landing(fromHash(sala[1]));return;}if(raw==='jugar-kids'||raw==='jugar-hero'){play(raw==='jugar-kids'?'kids':'ados');return;}const h=fromHash(raw);if(h)landing(h);else goHome();}
/* ===== Botón «atrás» del celular: cierra lo que esté abierto. En el mundo, sin nada abierto, pregunta antes de salir (y si se toca de nuevo, sale).
   Se agrega un solo paso al historial («juego») arriba del de la página («base»); cuando el navegador vuelve a «base» es que tocaron atrás. ===== */
let atrasOn=false,atrasT=0,yendo=false,puesto=(()=>{try{return !!history.state&&history.state.tsp==='juego';}catch(e){return false;}})();/* la página se recargó: el paso ya estaba. Se mira acá, al abrir: entrar al juego borra la marca (setBranch, startDemo) */
/* a la portada, limpia: primero vuelve al paso de la página y reemplaza ese. Si no, atrás en la portada volvía a entrar al juego (#jugar-kids) en lugar de salir */
function alInicio(){const u=location.pathname+location.search,va=()=>location.replace(u);yendo=true;if(!atrasOn){va();return;}atrasOn=false;addEventListener('popstate',va,{once:true});setTimeout(va,700);history.back();}
function atrasArma(){if(atrasOn||yendo)return;try{if(puesto){puesto=false;history.replaceState({tsp:'juego'},'');atrasOn=true;return;}history.replaceState({tsp:'base'},'');history.pushState({tsp:'juego'},'');atrasOn=true;}catch(e){}}
function atrasCierra(){const ve=e=>!!e&&!e.hidden&&e.getClientRects().length>0,todos=s=>[...document.querySelectorAll(s)].filter(ve),un=s=>todos(s).pop();
  /* la ✕ (o el «Volver») que se puede tocar en este momento: la que no tiene nada encima */
  const x=todos('.kh-x,.khp.hard .kh-home,#profilesView[data-paso=modo] #profPie .qj-b,.kc-muro [data-m="casa"],.prog-x,.mo-x,.rc-x,.alb-x,.bag-x,.v3full-x,#arClose,#stop .close,#authBack,#createBack,.back').reverse().find(b=>{const r=b.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!t&&(t===b||b.contains(t));});if(x){x.click();return true;}
  const ex=un('.exam');if(ex){const l=ex.querySelector('.ex-later')||(ex.querySelector('.ex-end.pass')&&ex.querySelector('.ex-go'));if(l)l.click();else{ex.remove();refreshMap();}return true;}/* superado: es como tocar «Continuar», se abre la etapa. En la mitad, el intento queda guardado: se sigue donde quedó */
  const h=un('.hst');if(h){const g=h.querySelector('.hst-go');if(g)g.click();return true;}
  const m=un('#menu');if(m){m.hidden=true;return true;}const rv=un('#v3reveal');if(rv){rv.click();return true;}const cs=un('.cine-ui.on .cine-skip');if(cs){cs.click();return true;}
  return !!un('#v3sheet,.khp');}
function atrasPide(){const kid=branch!=='ados',d=document.createElement('div');d.id='atrasPide';d.className='khp'+(kid?' kid':' hx');
  d.innerHTML='<div class="kh-in" role="dialog" aria-modal="true" aria-label="¿Querés salir del juego?"><h3>¿Querés salir del juego?</h3><p>Lo que hiciste queda guardado.</p><div class="kh-act"><button type="button" class="kh-go">Seguir jugando</button></div><button type="button" class="kh-later">Volver al inicio</button></div>';
  document.body.appendChild(d);d.querySelector('.kh-go').onclick=()=>d.remove();d.querySelector('.kh-later').onclick=()=>{guardaYa();alInicio();};}
addEventListener('popstate',e=>{puesto=false;if(!atrasOn||!e.state||e.state.tsp!=='base')return;atrasOn=false;atrasT=Date.now();
  if(document.getElementById('atrasPide')){history.back();return;}
  if(!atrasCierra()){if(!current){history.back();return;}atrasPide();}
  if(current||$('#authView').hidden===false||$('#createView').hidden===false)atrasArma();});
addEventListener('hashchange',()=>{if(Date.now()-atrasT<800)return;const h=fromHash(location.hash.replace('#',''));if(h&&branch===h&&!onLanding())return;route();});
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-session] [data-act]');if(a){if(a.dataset.act==='login')openAuth();else doLogout();return;}
  const g=e.target.closest('[data-go]');if(g){if(location.hash==='#'+g.dataset.go)landing(fromHash(g.dataset.go));else location.hash=g.dataset.go;return;}
  const p=e.target.closest('[data-play]');if(p){play(p.dataset.play);return;}
  if(e.target.closest('[data-hub]'))goHome();
});
let famBusy=false;
async function renderFamily(){
  const el=$('#family');if(!el)return;const s=getMemberState();
  if(s.loading){el.innerHTML='<p class="fam-empty">Cargando tu cuenta…</p>';return;}
  if(!s.loggedIn){el.innerHTML='<div class="fam-cta"><p>Creá tu cuenta familiar para guardar el progreso de cada chico y ver acá cómo avanza cada uno.</p><button class="primary" data-act="login">Crear cuenta o ingresar</button></div>';return;}
  if(famBusy)return;famBusy=true;
  el.innerHTML='<p class="fam-empty">Buscando a tu familia…</p>';
  let ps=[];
  try{const page=await queryItems('Perfiles',{limit:50});ps=(page.items||[]).map(fromItem);}
  catch(e){famBusy=false;el.innerHTML='<p class="fam-empty">No pudimos traer los personajes. Revisá la conexión.</p>';return;}
  famBusy=false;
  if(!ps.length){el.innerHTML='<p class="fam-empty">Todavía no hay personajes. Elegí Kids o Hero más arriba para crear el primero.</p>';return;}
  ps.sort((a,b)=>total(b)-total(a));
  el.innerHTML='<div class="fam-grid">'+ps.map(p=>`<button class="fam-card" data-id="${esc(p.id)}"><svg viewBox="-22 -84 44 44" aria-hidden="true">${headBox(p.avatar)}</svg><span class="info"><b data-notr>${esc(p.name)}</b><span class="meta"><span class="br-${esc(p.rama)}">${p.rama==='kids'?'Kids':'Hero'} · ${p.avatar.age} años</span><span class="pts">${fmt(total(p))} pts</span><span>${stagesDone(p)}/${REGIONS.length} etapas</span><span>${p.medals.length}/${MEDALS.length} medallas</span></span></span></button>`).join('')+'</div>';
  el.querySelectorAll('.fam-card').forEach(c=>c.onclick=()=>{const p=ps.find(x=>x.id===c.dataset.id);if(!p)return;setBranch(p.rama);contacto().then(ok=>{if(!ok)return;profiles=ps.filter(x=>x.rama===p.rama);current=p;enterMap();});});
}
$('#family').addEventListener('click',e=>{if(e.target.closest('[data-act="login"]'))openAuth();});
/* pulso semanal de la portada */
const RETOS=Object.values(STORY).flatMap(r=>Object.values(r)).map(s=>s&&s.ch).filter(c=>c&&c.t==='mc'&&Array.isArray(c.options));
function renderReto(){
  const el=$('#hubReto');if(!el||!RETOS.length)return;
  const wk=Math.floor((Date.now()/864e5+3)/7),c=RETOS[wk%RETOS.length];
  const opts=c.options.map((o,i)=>({o,k:(i*7+wk*3)%11})).sort((a,b)=>a.k-b.k).map(x=>x.o);
  el.innerHTML=`<span class="tag">Reto de la semana</span><h3>${esc(c.q)}</h3><div class="opts">${opts.map(o=>`<button data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><div class="res" hidden></div>`;
  el.querySelectorAll('.opts button').forEach(b=>b.onclick=()=>{
    const ok=b.dataset.o===c.answer;
    el.querySelectorAll('.opts button').forEach(x=>{x.disabled=true;if(x.dataset.o===c.answer)x.classList.add('ok');});
    if(!ok)b.classList.add('no');
    const r=el.querySelector('.res');r.hidden=false;
    r.innerHTML=`<p><b>${ok?'¡Bien ahí!':'Casi.'}</b> ${esc(c.exp||'')}</p><button class="cta">Seguí entrenando</button>`;
    r.querySelector('.cta').onclick=()=>$('#hubView .duo').scrollIntoView({behavior:'smooth',block:'center'});
  });
}
let pulseBusy=false;
async function renderPulse(){
  const st=$('#hubStats'),ld=$('#hubLead');if(!st||pulseBusy)return;pulseBusy=true;
  let items=[];
  try{const page=await queryItems('Ranking',{sort:[{field:'puntos',direction:'desc'}],limit:100});items=page.items||[];}catch(e){}
  pulseBusy=false;
  const sum=f=>items.reduce((a,i)=>a+(+i[f]||0),0);
  st.innerHTML=`<div class="stat"><b>${fmt(items.length)}</b><span class="live">entrenando</span></div><div class="stat"><b>${fmt(sum('etapas'))}</b><span>etapas superadas</span></div><div class="stat"><b>${fmt(sum('puntos'))}</b><span>puntos ganados</span></div>`;
  const list=b=>{const t=items.filter(i=>i.rama===b).slice(0,3);return t.length?'<ol>'+t.map((i,k)=>`<li><span class="pos">${k+1}</span><span class="nm">${esc(i.apodo||'Jugador')}<small>${b==='kids'?'Kids':'Hero'}</small></span><span class="pts">${fmt(+i.puntos||0)}</span></li>`).join('')+'</ol>':`<p class="none">${b==='kids'?'Kids':'Hero'}: todavía nadie. El primer lugar está libre.</p>`;};
  ld.innerHTML=`<span class="tag">Ranking</span><h3>Los que van adelante</h3>${list('ados')}<div style="height:12px"></div>${list('kids')}`;
}
renderReto();
function doLogout(){current=null;logout(location.pathname).catch(()=>{});}

/* ingreso */
function openAuth(nueva){showForm(nueva&&!conCuenta()?'fSignup':'fLogin');$('#demoBtn').hidden=!TESTER();sinRama();entradaArma();motivo('');$('#authView').classList.remove('espera');show('authView');atrasArma();huella(nueva&&!conCuenta()?'crear-cuenta':'ingresar');}
/* ¿en este aparato ya entró alguien con su cuenta? Entonces se abre «Ingresar»; si no, «Crear cuenta» */
const conCuenta=()=>{try{return !!localStorage.getItem('kh:cuenta');}catch(e){return false;}};
const teen=()=>branch==='ados';
function showForm(id){['fLogin','fSignup','fVerify'].forEach(f=>$('#'+f).hidden=f!==id);$('#approval').hidden=true;document.querySelectorAll('.tabs button').forEach(t=>t.setAttribute('aria-selected',String((t.dataset.tab==='login'&&id==='fLogin')||(t.dataset.tab==='signup'&&id==='fSignup'))));document.querySelectorAll('.auth [data-msg]').forEach(m=>m.textContent='');authMode(id);}
/* el mismo control que hace la web (habitat-astro/src/lib/contacto.ts) */
function celOk(v){const t=String(v||'').trim(),inter=/^(\+|00)/.test(t);let d=t.replace(/\D/g,'');if(inter)d=t[0]==='+'?d:d.slice(2);else if(!/^54\d{10,11}$/.test(d)){d=d.replace(/^0/,'');if(d.length===12)for(const a of [2,3,4])if(d.slice(a,a+2)==='15'){d=d.slice(0,a)+d.slice(a+2);break;}if(d.length!==10)return false;d='549'+d;}
  if(/^54/.test(d)){if(d.length===12)d='549'+d.slice(2);if(!/^549\d{10}$/.test(d))return false;}return d.length>=9&&d.length<=15&&!/^(\d)\1+$/.test(d.slice(-8));}
const CEL_MAL='Revisá el celular: va con código de área, por ejemplo 11 2345 6789.';
function celGuarda(v){try{sessionStorage.setItem('kh:cel',String(v||'').trim());}catch(e){}}
function authMode(id){const su=id==='fSignup';$('#social').hidden=id==='fVerify';$('#teenConsent').hidden=true;$('#socialMsg').textContent='';$('#signupHelp').textContent='Una sola cuenta para la familia, en la compu, el celular y la web.';$('#sFirst').placeholder='Tu nombre';}
/* lo propio de la entrada: el logo, el idioma y conocer más. Se agrega una sola vez */
function entradaArma(){const v=$('#authView');if(v.dataset.ent)return;v.dataset.ent='1';
  v.insertAdjacentHTML('afterbegin','<div class="ent-logo"><img src="https://www.habitat-cfm.org/kh/logo-kh.webp" alt="Kids &amp; Hero" width="1200" height="181"><small>Un entrenamiento de Habitat para chicos y adolescentes</small></div>');
  v.insertAdjacentHTML('beforeend','<div class="ent-pie"><button type="button" class="ent-v">← Volver</button><div class="ent-lang" data-notr>'+Object.entries(I18N.SUP).map(([k,n])=>'<button type="button" data-lang="'+k+'"'+(k===I18N.LANG?' class="on"':'')+'>'+n+'</button>').join('')+'</div><a href="https://www.habitat-cfm.org/kids-hero.html">Conocé Kids &amp; Hero →</a></div>');
  v.querySelector('.ent-v').onclick=()=>{try{sessionStorage.removeItem('kh:sigue');sessionStorage.removeItem('tsp:join');}catch(e){}goBack();};
  v.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{if(b.dataset.lang!==I18N.LANG)I18N.setLang(b.dataset.lang);});}
document.querySelectorAll('.tabs button').forEach(t=>t.onclick=()=>showForm(t.dataset.tab==='login'?'fLogin':'fSignup'));
$('#authBack').onclick=goBack;
$('#demoBtn').onclick=()=>{if(TESTER())startDemo(quiere||'ados');};
const ERR={invalidPassword:'La contraseña no coincide con esa cuenta.',invalidEmail:'Revisá el email: no encontramos una cuenta con ese dato.',emailAlreadyExists:'Ese email ya tiene cuenta. Ingresá con tu contraseña.',resetPassword:'Esta cuenta necesita una contraseña nueva. Revisá tu email.'};
function afterAuth(r,form){
  if(r.state==='SUCCESS'){loadProfiles();return;}
  if(r.state==='EMAIL_VERIFICATION_REQUIRED'){showForm('fVerify');return;}
  if(r.state==='OWNER_APPROVAL_REQUIRED'){['fLogin','fSignup','fVerify'].forEach(f=>$('#'+f).hidden=true);$('#approval').hidden=false;return;}
  form.querySelector('[data-msg]').textContent=ERR[r.errorCode]||r.error||'Algo salió mal. Revisá los datos y probá de nuevo.';
}
function bindForm(id,action){
  const f=$('#'+id);
  f.addEventListener('submit',e=>{e.preventDefault();if(!f.reportValidity())return;const btn=f.querySelector('button[type=submit]');btn.disabled=true;f.querySelector('[data-msg]').textContent='';
    action().then(r=>afterAuth(r,f)).catch(err=>afterAuth({state:'FAILURE',error:err&&err.message?err.message:String(err)},f)).then(()=>{btn.disabled=false;});});
}
bindForm('fLogin',()=>login($('#lEmail').value.trim(),$('#lPass').value));
bindForm('fSignup',()=>{return register($('#sEmail').value.trim(),$('#sPass').value,{firstName:$('#sFirst').value.trim()});});
bindForm('fVerify',()=>verifyEmail($('#vCode').value.trim()));

/* ingresar con Google o Facebook (Wix hace todo el inicio de sesión) */
const IDP={google:'0e6a50f5-b523-4e29-990d-f37fa2ffdd69',facebook:'3ecad13f-52c3-483d-911f-31dbcf2a6d23'};
const b64u=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function socialStart(kind,aviso){
  aviso=aviso||$('#socialMsg');aviso.textContent='';document.querySelectorAll('.sbtn').forEach(b=>b.disabled=true);
  try{
    const verifier=b64u(crypto.getRandomValues(new Uint8Array(32))),state=b64u(crypto.getRandomValues(new Uint8Array(16)));
    const challenge=b64u(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
    const redirectUri=location.origin+location.pathname;
    sessionStorage.setItem('tsp:oauth',JSON.stringify({verifier,state,redirectUri,back:quiere?'#'+HASH[quiere]:''}));
    const r=await wixRequest('/headless/v1/redirect-session',{body:{auth:{authRequest:{redirectUri,clientId:WIX_CLIENT_ID,codeChallenge:challenge,codeChallengeMethod:'S256',responseMode:'fragment',responseType:'code',scope:'offline_access',state,idp:IDP[kind]}}}});
    const url=r&&r.redirectSession&&r.redirectSession.fullUrl;if(!url)throw new Error('sin url');
    location.assign(url);
  }catch(e){console.warn(e);document.querySelectorAll('.sbtn').forEach(b=>b.disabled=false);aviso.textContent='No pudimos abrir el ingreso con '+(kind==='google'?'Google':'Facebook')+'. Probá de nuevo o usá tu email.';}
}
document.querySelectorAll('.sbtn').forEach(b=>b.onclick=()=>socialStart(b.dataset.idp));
async function socialFinish(){
  const h=new URLSearchParams(location.hash.slice(1));if(!h.has('code')&&!h.has('error'))return false;
  let st=null;try{st=JSON.parse(sessionStorage.getItem('tsp:oauth'));sessionStorage.removeItem('tsp:oauth');}catch(e){}
  history.replaceState(null,'',location.pathname+((st&&st.back)||''));
  if(!st||h.get('state')!==st.state||h.has('error')){setTimeout(()=>toast('No se pudo completar el ingreso. Probá de nuevo.'),400);return false;}
  try{const t=await mintTokens({grantType:'authorization_code',code:h.get('code'),codeVerifier:st.verifier,redirectUri:st.redirectUri},'member');setTokens(t);await refreshMember();return true;}
  catch(e){console.warn(e);setTimeout(()=>toast('No se pudo completar el ingreso. Probá de nuevo.'),400);return false;}
}

/* ===== El celular de cada cuenta de Hero. Se pide al crear el primer personaje de Hero; acá se manda a la web (api/kh-contacto) con la sesión ya iniciada.
   Si la cuenta no lo tiene (ya tenía personaje), se pide una sola vez con un campo. En Kids alcanza con la cuenta.
   Si la web no responde, se juega igual y se resuelve la próxima. ===== */
const KC_API=(/habitat-cfm\.org$/.test(location.hostname)?location.origin:'https://www.habitat-cfm.org')+'/api/kh-contacto';
let kcEspera=null,KC=null;/* KC: lo que dice la web de esta cuenta ({falta, mail}), se pide al abrir «¿Quién juega hoy?» */
function kcListo(){try{return localStorage.getItem('kh:contacto')===khUid();}catch(e){return false;}}
const celPide=()=>!editing&&branch==='ados'&&!!(KC&&KC.falta)&&!kcListo();
async function kcPide(m,b){const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{const r=await fetch(KC_API,{method:m,headers:{'Content-Type':'text/plain','x-habitat-auth':await accessToken()},body:b?JSON.stringify(b):undefined,signal:c.signal});return await r.json();}finally{clearTimeout(t);}}
async function contacto(){
  const u=khUid();if(!u)return true;try{localStorage.setItem('kh:cuenta','1');if(localStorage.getItem('kh:contacto')===u)return true;}catch(e){}
  if(branch!=='ados')return true;/* en Kids alcanza con la cuenta (Gui, 26/12/2026): el contacto se pide solo en Hero */
  let d=null;try{d=await kcPide('GET');}catch(e){}
  if(!d||d.error)return true;
  if(!d.falta){try{localStorage.setItem('kh:contacto',u);}catch(e){}return true;}
  let cel='';try{cel=sessionStorage.getItem('kh:cel')||'';}catch(e){}
  if(cel&&d.mail){try{const r=await kcPide('POST',{celular:cel,rama:'hero'});if(r&&r.ok){sessionStorage.removeItem('kh:cel');localStorage.setItem('kh:contacto',u);return true;}}catch(e){}}
  if(kcEspera)kcEspera(false);
  return new Promise(ok=>{kcEspera=ok;kcForm(d,u,cel);});
}
function kcForm(d,u,cel){
  let v=$('#contactView');
  if(!v){v=document.createElement('main');v.className='app';v.id='contactView';v.hidden=true;$('#authView').after(v);VIEWS.push('contactView');}
  v.innerHTML=`<div class="panel-head"><button class="icon-btn" type="button" aria-label="Volver" data-kc="volver"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3L5 9l6 6" stroke="#22407F" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>Tu celular</h2></div>
  <div class="auth"><form id="fContacto" novalidate>
    <p class="help">Para jugar en Hero necesitamos tu celular.</p>
    <input type="tel" name="celular" inputmode="tel" autocomplete="tel" maxlength="24" placeholder="Celular, con código de área" aria-label="Celular, con código de área" value="${esc(cel||'')}">
    ${d.mail?'':`<input type="email" name="mail" autocomplete="email" maxlength="120" placeholder="Email" aria-label="Email">`}
    <p class="msg" data-msg role="status"></p>
    <button class="primary" type="submit">Seguir</button>
    <p class="kc-pie"><a href="https://www.habitat-cfm.org/privacidad.html#kids-hero" target="_blank" rel="noopener">Cómo cuidamos tus datos</a></p>
  </form></div>`;
  /* el traductor saltea los campos al crearlos: volver a poner sus ayudas hace que las traduzca */
  v.querySelectorAll('input[placeholder]').forEach(i=>['placeholder','aria-label'].forEach(k=>i.setAttribute(k,i.getAttribute(k))));
  const f=v.querySelector('form'),msg=f.querySelector('[data-msg]'),fin=ok=>{const e=kcEspera;kcEspera=null;if(e)e(ok);};
  v.querySelector('[data-kc]').onclick=()=>{fin(false);goBack();};
  f.onsubmit=async e=>{e.preventDefault();const el=f.elements,b=f.querySelector('button[type=submit]');
    b.disabled=true;msg.textContent='';let r=null;
    try{r=await kcPide('POST',{celular:el.celular.value,mail:el.mail?el.mail.value:'',rama:'hero'});}catch(x){}
    b.disabled=false;
    if(r&&r.ok){try{sessionStorage.removeItem('kh:cel');localStorage.setItem('kh:contacto',u);}catch(x){}fin(true);return;}
    msg.textContent=(r&&r.msg)||'No pudimos guardar los datos. Revisá la conexión y probá de nuevo.';const mal=r&&el[r.error];if(mal&&mal.focus)mal.focus();};
  show('contactView');
}
/* lo que alguien ya había jugado como invitado en este aparato pasa a su primer personaje */
const invK=b=>CACHE+':demo-'+b;
function invitadoAntes(b){try{if(TESTER())return null;const d=JSON.parse(localStorage.getItem(invK(b))||'null');return d&&typeof d==='object'&&((d.playMs||0)>6e4||totalRaw({...blank(),...d})>0)?d:null;}catch(e){return null;}}
let llevar=null;

/* personajes de la cuenta */
async function loadProfiles(){
  salirDeSala();const u=khUid();current=null;sinRama();try{if(u)localStorage.setItem('kh:cuenta','1');}catch(e){}
  logoLibre(true);show('profilesView');lago();
  if(!kcListo()){KC=null;kcPide('GET').then(d=>{if(d&&!d.error)KC=d;}).catch(()=>{});}
  $('#profTitle').textContent='¿Quién juega hoy?';
  const m=(getMemberState().member)||{},n=m.firstName||m.displayName||'';
  $('#profNote').textContent=salaQ()?'Elegí tu personaje para entrar a la sala '+salaQ():'Hasta los 11 años se juega en Kids; desde los 12, en Hero.';
  profPie('Cambiar de cuenta',doLogout);
  let sub=$('#profSub');if(!sub){sub=document.createElement('p');sub.id='profSub';$('#players').before(sub);}sub.textContent=n?'Cuenta de '+n:'';
  $('#players').innerHTML='<li class="loading">Buscando tus personajes…</li>';$('#newPlayer').hidden=true;
  try{
    const page=await queryItems('Perfiles',{limit:50});
    profiles=(page.items||[]).map(fromItem);
  }catch(e){
    console.warn(e);$('#players').innerHTML='<li class="empty">No pudimos traer tus personajes. Revisá la conexión y volvé a intentar.</li>';return;
  }
  huella(profiles.length?'personajes':'sin-personaje');if($('#profilesView').hidden)return;
  /* viene de la primera parada: sigue directo con su personaje (si en esa rama ya tiene uno, elige) */
  let sig=null;try{sig=sessionStorage.getItem('kh:sigue');sessionStorage.removeItem('kh:sigue');}catch(e){}
  if(sig&&!profiles.some(p=>p.rama===sig)){const d=invitadoAntes(sig);if(d){if(!kcListo()&&!KC&&sig==='ados'){try{const c=await kcPide('GET');if(c&&!c.error)KC=c;}catch(e){}}llevar=d;crear(sig);modoYa=true;window.KHMODO=window.KHMODO||otraVez(sig)||{k:'solo',code:'',crear:false};/* sigue lo que venía jugando: no se le vuelve a preguntar */return;}}
  renderProfiles();
}
function renderProfiles(){
  requestAnimationFrame(lagoAlto);
  const list=profiles.slice().sort((a,b)=>(a.rama===b.rama?0:a.rama==='kids'?-1:1)||total(b)-total(a));
  const inv=['kids','ados'].map(b=>[b,invitadoAntes(b)]).filter(x=>x[1]),tag=b=>`<i class="qj-t">${b==='kids'?'Kids':'Hero'}</i>`;
  $('#players').innerHTML=list.map(p=>`<li><button class="qj ${p.rama==='kids'?'kids':'hero'}" type="button" data-id="${esc(p.id)}"><span class="qj-c"><svg viewBox="-22 -84 44 44" aria-hidden="true">${headBox(p.avatar)}</svg></span><b data-notr>${esc(p.name)}</b><small>${tag(p.rama)}<em>Nivel ${lvOf(total(p))}</em></small></button></li>`).join('')
    +inv.map(([b])=>`<li><button class="qj ${b==='kids'?'kids':'hero'}" type="button" data-inv="${b}"><span class="qj-c"><u>↻</u></span><b>Seguir lo que jugaste</b><small>${tag(b)}</small></button></li>`).join('')
    +'<li><button class="qj mas" type="button" data-mas="1"><span class="qj-c"><u>+</u></span><b>'+(list.length?'Agregar':'Crear personaje')+'</b></button></li>';
  $('#players').querySelectorAll('.qj').forEach(b=>b.onclick=()=>{
    if(b.dataset.mas){llevar=null;crear();return;}
    if(b.dataset.inv){llevar=(inv.find(x=>x[0]===b.dataset.inv)||[])[1];crear(b.dataset.inv);return;}
    const p=profiles.find(x=>x.id===b.dataset.id);if(!p)return;setBranch(p.rama);contacto().then(ok=>{if(!ok)return;profiles=profiles.filter(x=>x.rama===p.rama);current=p;enterMap();});});
}
/* personaje nuevo: arranca con la edad de Kids o de Hero según por dónde vino, y al mover la edad cambia solo de uno a otro */
function crear(b){setBranch(b||quiere||'kids');openCreate(false);}
$('#profBack').onclick=goBack;

/* creador */
let draft=null,editing=false;
const cGoT=()=>llevar?'Seguir el camino':'Empezar el camino';
const ageNote=a=>a<13?'Personaje niño · juegos más tranquilos':a<16?'Personaje adolescente · juegos a velocidad media':'Personaje adolescente grande · juegos más rápidos';
function openCreate(edit){
  editing=edit;const p=edit&&P(),R=BR[branch];
  draft=p?{...p.avatar,skin:skinFix(p.avatar&&p.avatar.skin)}:{g:llevar&&branch==='ados'?'chico':'chica',age:R.def,skin:SKINS[2],hair:HAIRS[1],outfit:OUTFITS[0]};
  draft={hs:'a',beard:'0',eye:EYES[0],ht:'n',bd:'n',...draft};delete draft.face;creatorFields();
  draft.age=Math.min(R.max,Math.max(R.min,draft.age));
  const ag=$('#cAge'),libre=!p&&!llevar;ag.min=libre?BR.kids.min:R.min;ag.max=libre?BR.ados.max:R.max;ag.value=draft.age;
  $('#cName').value=p?p.name:'';$('#cName').disabled=!!p;$('#cName').placeholder='Apodo para el juego';
  $('#createTitle').textContent=p?'Editar personaje':'Creá tu personaje';$('#cGo').textContent=p?'Guardar cambios':cGoT();$('#cErr').hidden=true;$('#cGo').disabled=false;
  document.querySelectorAll('.swatches').forEach(s=>{const k=s.dataset.k,arr={skin:SKINS,hair:HAIRS,outfit:OUTFITS,eye:EYES}[k];s.innerHTML=arr.map((c,i)=>`<button class="sw" style="background:${c}" data-v="${c}" aria-label="Color ${i+1}"></button>`).join('');});
  paintCreate();show('createView');atrasArma();pv3Start();
}
/* opciones extra del personaje (se agregan a la pantalla de creación una sola vez) y la ropa queda para lo que se gana jugando */
function creatorFields(){
  const c=document.querySelector('#createView .creator');if(!c||c.dataset.more)return;c.dataset.more='1';
  const of=c.querySelector('.swatches[data-k="outfit"]');if(of&&of.closest('.field'))of.closest('.field').hidden=true;
  const hairF=c.querySelector('.swatches[data-k="hair"]').closest('.field');
  const seg3=(k,opts)=>`<div class="seg" data-k="${k}" style="grid-template-columns:repeat(${opts.length},1fr)">${opts.map(([v,t])=>`<button data-v="${v}">${t}</button>`).join('')}</div>`;
  hairF.insertAdjacentHTML('afterend',`<div class="field" id="fHs"><span>Peinado</span>${seg3('hs',[['a',''],['b',''],['c','']])}</div>
<div class="field" id="fBeard"><span>Barba</span>${seg3('beard',[['0','Sin barba'],['1','Con barba']])}</div>
<div class="field"><span>Ojos</span><div class="swatches" data-k="eye"></div></div>
<div class="field"><span>Altura</span>${seg3('ht',[['b','Más bajo'],['n','Normal'],['a','Más alto']])}</div>
<div class="field"><span>Contextura</span>${seg3('bd',[['d','Delgado'],['n','Normal'],['r','Robusto']])}</div>`);
  const pv=c.querySelector('.preview');if(pv&&!pv.querySelector('.pv3')){pv.insertAdjacentHTML('beforeend','<div class="pv3" aria-hidden="true"></div><div class="pv3-esp" role="status"><i></i><span>Preparando tu personaje…</span></div><small class="pv3-tip" hidden>Arrastrá para girarlo</small>');}
  const st=document.createElement('style');st.textContent='#createView .preview{position:relative;min-height:clamp(240px,42vh,360px)}#createView .pv3{position:absolute;inset:0}#createView .pv3 canvas{width:100%;height:100%;display:block;cursor:grab;touch-action:pan-y}#createView .preview svg{visibility:hidden}#createView .preview.sin3d svg{visibility:visible}#createView .pv3-esp{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:12px;font-weight:700;font-size:14px;opacity:.75}#createView .on3d .pv3-esp,#createView .sin3d .pv3-esp{display:none}#createView .pv3-esp i{width:34px;height:34px;border-radius:50%;border:3px solid currentColor;border-top-color:transparent;animation:pv3g 1s linear infinite}@keyframes pv3g{to{transform:rotate(1turn)}}#createView .pv3-tip{position:absolute;bottom:8px;left:0;right:0;text-align:center;font-size:12px;opacity:.6}';document.head.appendChild(st);
}
let PV=null;
async function pv3Start(){
  const pv=document.querySelector('#createView .preview'),host=pv&&pv.querySelector('.pv3');if(!host)return;
  if(PV){PV.stop();PV=null;}pv.classList.remove('on3d','sin3d');const sin=()=>pv.classList.add('sin3d');/* el dibujo queda solo si el 3D no pudo cargar */
  try{const m=await import(new URL('./walk3d.js',import.meta.url).href);const r=await m.avatarPreview(host,()=>draft);if(!r){sin();return;}if($('#createView').hidden){r.stop();return;}PV=r;pv.classList.add('on3d');const tip=pv.querySelector('.pv3-tip');if(tip)tip.hidden=false;}catch(e){console.warn('vista previa 3D',e);sin();}
}
function paintCreate(){
  document.querySelectorAll('.seg,.swatches').forEach(g=>g.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(draft[g.dataset.k]===b.dataset.v))));
  $('#cAgeOut').textContent=draft.age+' años';$('#cAgeNote').textContent=(editing?'':branch==='kids'?'Va a jugar en Kids. ':'Va a jugar en Hero. ')+ageNote(draft.age);{let c=$('#fCel');if(!c){$('#cGo').insertAdjacentHTML('beforebegin','<label class="field" id="fCel"><span>Celular</span><input type="tel" id="cCel" inputmode="tel" autocomplete="tel" maxlength="24" placeholder="Celular, con código de área"></label>');c=$('#fCel');const i=$('#cCel');setTimeout(()=>i.setAttribute('placeholder',i.getAttribute('placeholder')),0);}c.hidden=!celPide();}
  $('#preview').innerHTML=`<g class="idle">${avatarSVG(draft)}</g>`;
  const hs=document.querySelectorAll('#fHs button');if(hs.length===3){const ch=draft.g==='chica',L=ch?['Pelo largo','Rodete','Corto']:['Raya al costado','Corto',''];hs.forEach((b,i)=>b.textContent=L[i]);hs[2].hidden=!ch;hs[0].parentElement.style.gridTemplateColumns=`repeat(${ch?3:2},1fr)`;if(!ch&&draft.hs==='c')draft.hs='a';}
  const fb=$('#fBeard');if(fb){const ok=draft.g!=='chica'&&branch==='ados'&&draft.age>=15;fb.hidden=!ok;if(!ok)draft.beard='0';}
  if(PV)PV.update();
}
/* un solo escuchador para todas las opciones de la creación (también las que se agregan después) */
document.addEventListener('click',e=>{const b=e.target.closest('#createView .seg button,#createView .swatches button');if(!b||!draft)return;const g=b.parentElement;draft[g.dataset.k]=b.dataset.v;paintCreate();});
$('#cAge').addEventListener('input',e=>{draft.age=+e.target.value;const b=draft.age<BR.ados.min?'kids':'ados';if(!editing&&b!==branch)setBranch(b);paintCreate();});
$('#cGo').onclick=async()=>{
  try{const f=PV&&PV.face();if(f)draft.face=f;}catch(e){}
  if(editing){P().avatar={...draft};save();enterMap();return;}
  const name=$('#cName').value.trim();
  if(!name){$('#cErr').textContent='Escribí un apodo para empezar.';$('#cErr').hidden=false;$('#cName').focus();return;}
  if(profiles.some(p=>p.name.toLowerCase()===name.toLowerCase())){$('#cErr').textContent='Ya tenés un personaje con ese apodo. Elegí otro.';$('#cErr').hidden=false;return;}
  $('#cGo').disabled=true;$('#cGo').textContent='Creando…';
  if(celPide()){const v=$('#cCel').value,mal=t=>{$('#cErr').textContent=t;$('#cErr').hidden=false;$('#cGo').disabled=false;$('#cGo').textContent=cGoT();$('#cCel').focus();};
    if(!celOk(v))return mal(CEL_MAL);
    celGuarda(v);if(KC.mail){let r=null;try{r=await kcPide('POST',{celular:v,rama:'hero'});}catch(e){}
      if(r&&r.ok){try{sessionStorage.removeItem('kh:cel');localStorage.setItem('kh:contacto',khUid());}catch(e){}}else if(r&&r.error==='celular')return mal(r.msg||CEL_MAL);}}
  try{
    const av=JSON.stringify(draft);
    const rk=await insertItem('Ranking',{apodo:name,rama:branch,avatar:av,puntos:0,etapas:0});
    const antes=llevar?Object.fromEntries(Object.keys(blank()).filter(k=>k in llevar).map(k=>[k,llevar[k]])):{};
    const st={...blank(),...antes,rankId:rk._id};
    const it=await insertItem('Perfiles',{apodo:name,rama:branch,edad:draft.age,avatar:av,estado:JSON.stringify(st),puntos:0,etapas:0,medallas:0});
    patchItemFields('Ranking',rk._id,{perfil:it._id}).catch(()=>{});
    current={...st,id:it._id,name,rama:branch,avatar:{...draft}};profiles.push(current);huella('creo-'+(branch==='kids'?'kids':'hero'));if(llevar){llevar=null;try{localStorage.removeItem(invK(branch));}catch(e){}save();}if(await contacto())enterMap();
  }catch(e){console.warn(e);$('#cErr').textContent='No pudimos crear el personaje. Revisá la conexión y probá de nuevo.';$('#cErr').hidden=false;$('#cGo').disabled=false;$('#cGo').textContent=cGoT();}
};
$('#createBack').onclick=()=>{if(editing)enterMap();else loadProfiles();};


/* mapa */
/* portada: cómo se aprende jugando (se agrega debajo de las dos puertas) */
const LEARN=[
 ['📜','Historias que se ven','Cada etapa recorre la vida de Jesús con escenas animadas y narración, de Belén hasta la cruz.'],
 ['📖','La Palabra, palabra por palabra','Completan versículos de la Nueva Traducción Viviente y los escuchan en voz alta. Cada respuesta trae su cita para ir a buscarla en la Biblia.'],
 ['🧩','Desafíos en cada parada','Después de cada historia hay una pregunta para pensar: elegir, ordenar los hechos o completar el versículo.'],
 ['🎮','Minijuegos que nunca se repiten','Más de sesenta juegos distintos, cada uno nacido de su historia: llenar las tinajas de Caná, echar las redes, lavar los pies.'],
 ['📝','Desafío de cada etapa','Para avanzar hay un desafío de 12 pasos. Si se equivocan, el juego explica la respuesta y muestra el pasaje.'],
 ['🗺️','Un mapa para explorar','Caminan libres por Nazaret, el templo, el mar de Galilea y el Gólgota. Cada lugar muestra cómo se vivía en tiempos de Jesús.'],
 ['🤝','Misiones de servicio','Ayudan a personajes bíblicos: llevar el pan, buscar la oveja perdida, orar en el huerto. Aprenden a servir haciendo.'],
 ['🪵','Oficios y supervivencia (Hero)','Pescan, talan, cocinan y construyen su casa con las herramientas de la época. Si no se alimentan, no pueden seguir: cuidar el cuerpo también es parte del camino.'],
 ['🌱','Virtudes que crecen (Hero)','Al subir de nivel reparten puntos en Fuerza, Agilidad, Paciencia, Dominio propio, Sabiduría y Generosidad. Hay dos virtudes únicas: la Humildad, que crece solo dando a otros, y el Servicio, que crece solo haciendo obras por los demás.'],
 ['🪙','Denarios y obras de amor (Hero)','Venden lo que cosechan en los mercados y compran en la carpintería o la panadería. En el camino hay mendigos: compartir con ellos les enseña lo que Jesús dijo en Mateo 25.'],
 ['⚔️','Espadeo bíblico y juegos con amigos','En salas privadas juegan al Espadeo bíblico, a ¿Quién soy?, al Versículo en cadena y a carreras por la tierra de Jesús. Después de cada pregunta, todos leen la explicación y el pasaje. Si oran juntos, reciben una bendición.'],
 ['🏅','Progreso que se nota','Niveles, medallas, recuerdos y una insignia en el cinturón de la verdad por cada curso terminado, que todos ven junto a tu nombre. Los puntos se suman de un curso a otro.'],
 ['🛡️','Un lugar cuidado','Las salas son privadas y solo entra quien tiene el código. Cada chico juega con su propio perfil.']];
function hubLearn(){const st=document.querySelector('#hubView .stage');if(!st||document.getElementById('learn'))return;st.insertAdjacentHTML('afterend',`<section class="learn" id="learn"><div class="wrap"><span class="why-k">Cómo se aprende jugando</span><h2>Cada juego es una puerta a <em>la Palabra</em></h2><p class="learn-l">Todo está pensado para que salgan sabiendo más de la Biblia: historias, versículos, preguntas y desafíos que se repasan una y otra vez mientras juegan.</p><div class="learn-g">${LEARN.map(([i,t,d])=>`<article><span class="learn-i" aria-hidden="true">${i}</span><b>${t}</b><p>${d}</p></article>`).join('')}</div></div></section>`);}
/* Hero: desde la etapa 4, los exámenes piden algo de humildad (sale de la zona de confort: invitar a un amigo y dar) */
function humNeed(r){return branch==='ados'&&r>=3?Math.floor((r-1)/2):0;}
/* insignia del curso en el cinturón de la verdad: para quien termina todas las etapas */
function courseDone(){const p=P(),ex=p.exams||{};if(!REGIONS.some(R=>R.id==='resurreccion')||!REGIONS.every(R=>ex[R.id]&&ex[R.id].passed))return;setTimeout(()=>{try{window.W3&&(W3.insGive?W3.insGive('tsp'):W3.gearGive&&W3.gearGive('tsp'));}catch(e){}},2500);}
// mientras se trabaja (pescar, talar), una frase de la etapa actual: textos que ya están en el curso (citas NTV verificadas de los exámenes o la narración de las paradas)
/* versículos NTV de cada etapa, copiados del material del alumno Hero (materiales/hero-tras-sus-pasos) */
const MATV={"bautismo":[["¡Miren! ¡El Cordero de Dios, que quita el pecado del mundo!","Juan 1:29"]],"cruz":[["Él, cargando su propia cruz, fue al sitio llamado Lugar de la Calavera (en hebreo, Gólgota).","Juan 19:17"],["Después de probar el vino, Jesús dijo: «¡Todo está cumplido!». Entonces inclinó la cabeza y entregó su espíritu.","Juan 19:30"],["Pero él fue traspasado por nuestras rebeliones y aplastado por nuestros pecados.","Isaías 53:5"],["¡Este hombre era verdaderamente el Hijo de Dios!","Marcos 15:39"]],"galilea":[["El Espíritu del Señor está sobre mí, porque me ha ungido para llevar la Buena Noticia a los pobres.","Lucas 4:18"],["Ustedes son la luz del mundo, como una ciudad en lo alto de una colina que no puede esconderse.","Mateo 5:14"]],"infancia":[["Jesús crecía en sabiduría y en estatura, y en el favor de Dios y de toda la gente.","Lucas 2:52"]],"jerusalen":[["Pues el Hijo del Hombre vino a buscar y a salvar a los que están perdidos.","Lucas 19:10"],["¡Alaben a Dios por el Hijo de David! ¡Bendiciones al que viene en el nombre del Señor!","Mateo 21:9"],["Así que ahora les doy un nuevo mandamiento: ámense unos a otros. Tal como yo los he amado, ustedes deben amarse unos a otros.","Juan 13:34"],["Padre, si quieres, te pido que quites esta copa de sufrimiento de mí. Sin embargo, quiero que se haga tu voluntad, no la mía.","Lucas 22:42"]],"milagros":[],"nacimiento":[["¡El Salvador —sí, el Mesías, el Señor— ha nacido hoy en Belén, la ciudad de David!","Lucas 2:11"]],"parabolas":[["Pero otras semillas cayeron en tierra fértil, ¡y produjeron una cosecha que fue treinta, sesenta y hasta cien veces más numerosa de lo que se había sembrado!","Mateo 13:8"],["De la misma manera, ¡hay más alegría en el cielo por un pecador perdido que se arrepiente y regresa a Dios que por noventa y nueve justos que no se extraviaron!","Lucas 15:7"],["Lleno de amor y de compasión, corrió hacia su hijo, lo abrazó y lo besó.","Lucas 15:20"]],"resurreccion":[["¡No está aquí! Ha resucitado tal como dijo que sucedería. Vengan, vean el lugar donde estaba su cuerpo.","Mateo 28:6"],["Entonces se dijeron el uno al otro: «¿No ardía nuestro corazón cuando nos hablaba en el camino y nos explicaba las Escrituras?».","Lucas 24:32"],["Por lo tanto, vayan y hagan discípulos de todas las naciones, bautizándolos en el nombre del Padre y del Hijo y del Espíritu Santo.","Mateo 28:19"]]};
function stageLine(){try{const r=curRegion(),R=REGIONS[r],ex=(branch==='ados'&&MATV[R.id]&&MATV[R.id].length?MATV[R.id].map(([t,ref])=>`${t} (${ref})`):(EXAMS[R.id]||[]).map(q=>q.exp).filter(t=>t&&/«/.test(t))),st=Object.values(NODES).filter(n=>n.r===r&&n.text).map(n=>n.text.replace('{name}',P().name));const pool=ex.concat(st);if(!pool.length)return null;let t=pool[Math.floor(Math.random()*pool.length)];if(t===stageLine.last&&pool.length>1)t=pool[(pool.indexOf(t)+1)%pool.length];stageLine.last=t;return t;}catch(e){return null;}}
function lobbyLines(){try{if(branch==='ados')return Object.values(MATV).flat().map(([t,ref])=>`${t} (${ref})`);const nm=(P()&&P().name)||'';const fx=t=>nm?t.replace(/\{name\}/g,nm):t.replace(/\{name\}[,!]?\s*/g,'').replace(/^[¡¿]?\s*[a-záéíóúñ]/,c=>c.toUpperCase());const hasta=curRegion();return Object.values(NODES).filter(n=>n.text&&n.r<=hasta).map(n=>fx(n.text)).filter(t=>t.length<220);}catch(e){return [];}}
/* celular Android: con el primer toque (Jugar, Entrar…) pasa a pantalla completa y apaisado; iPhone no lo permite en páginas */
(function(){try{const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),coarse=matchMedia('(pointer: coarse)').matches,sa=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone;if(!coarse||ios||sa)return;
const go=()=>{try{const d=document,el=d.documentElement;if(d.fullscreenElement||d.webkitFullscreenElement)return;const rq=el.requestFullscreen||el.webkitRequestFullscreen;if(!rq)return;const r=rq.call(el,{navigationUI:'hide'});const lock=()=>{try{const o=screen.orientation;if(o&&o.lock){const p=o.lock('landscape');if(p&&p.catch)p.catch(()=>{});}}catch(e){}};if(r&&r.then)r.then(lock).catch(()=>{});else lock();}catch(e){}};
const once=e=>{const t=e.target&&e.target.closest&&e.target.closest('button,a,[role=button],.pick,.card');if(!t)return;removeEventListener('pointerup',once,true);go();};addEventListener('pointerup',once,true);}catch(e){}})();
function tspTitle(){try{if(document.title!=='Kids & Hero')document.title='Kids & Hero';}catch(e){}}
tspTitle();
/* ===== Pase Kids & Hero: gratis hasta 5 horas de juego o hasta terminar la etapa 5 (Milagros), lo que llegue primero.
   Después el juego se cierra hasta activar el pase: no hay "modo recorrido" (la mayoría seguiría sin pagar). El avance y los puntos
   quedan guardados y se acreditan enteros al activar el pase. Los aparatos de prueba (?tester=…) no tienen límite.
   En Hero el botón Pagar va directo; en Kids queda detrás de una pregunta para grandes. 
   Pases por mes: individual (1 jugador) y familia (hasta 3); cada personaje ocupa un lugar al entrar con el pase activo (lo lleva kh-pase).
   Iglesias: consulta por WhatsApp a Habitat. Un rato antes del cierre se avisa una sola vez, para que no los agarre de golpe. ===== */
/* para probar: ?khprueba=1 en el link de tester hace que el límite sea de 1 minuto en esa sesión */
const KH_TEST=(()=>{try{const q=new URLSearchParams(location.search).get('khprueba');if(q==='1')sessionStorage.setItem('khprueba','1');if(q==='0')sessionStorage.removeItem('khprueba');return sessionStorage.getItem('khprueba')==='1';}catch(e){return false;}})();
/* app de Google Play: sus reglas no dejan cobrar lo digital por afuera ni mostrar dónde se paga. Adentro de la app no hay precio ni botón de
   Pagar: quien ya tiene el pase entra con su cuenta y juega todo. En la web sigue todo igual. */
const KH_PLAY=(()=>{try{const a=new URLSearchParams(location.search).get('app');if(a==='android'||/^android-app:\/\/org\.habitatcfm/.test(document.referrer))sessionStorage.setItem('kh-play','1');return sessionStorage.getItem('kh-play')==='1';}catch(e){return false;}})();
const KH_API='https://www.habitat-cfm.org/api/kh-pase',KH_FREE=KH_TEST?6e4:5*36e5,KH_STAGE='milagros',
  KH_PASES=[{k:'individual',n:'Individual',p:'$7.000',d:'1 jugador'},{k:'familia',n:'Familia',p:'$12.000',d:'hasta 3 jugadores'}],
  KH_WA='https://wa.me/5491171637995?text='+encodeURIComponent('¡Hola! Quiero consultar por el pase de Kids & Hero para mi iglesia. Somos de la iglesia: ');
/* el equipo de prueba juega sin límites (con ?khprueba=1 se vuelve a probar el cierre) */
const KH_TESTER=(()=>{try{return !KH_TEST&&localStorage.getItem('tsp:tester')==='1';}catch(e){return false;}})();
var KH={activo:KH_TESTER?true:null,t:0,busy:false,shown:false,want:null,lleno:0};
const khMember=()=>{try{const s=getMemberState();return s&&s.loggedIn?(s.member||{}):null;}catch(e){return null;}};
const khUid=()=>{const m=khMember();return m?String(m._id||m.id||m.memberId||''):'';};
const khPf=()=>{const p=current;return p&&!p.demo&&/^[\w-]{8,60}$/.test(String(p.id||''))&&!/^demo-/.test(String(p.id))?String(p.id):'';};
const khKey=u=>'kh-act:'+u+(khPf()?':'+khPf():'');
const khMail=()=>{const m=khMember();return m?String(m.loginEmail||m.email||((m.contact||{}).emails||[])[0]||''):'';};
function khCap(p){return p&&p.kh&&p.kh.cap!=null&&!(KH&&KH.activo===true)?p.kh.cap:null;}
function khLocked(p){p=p||current;return !!(p&&khCap(p)!=null);}
function khWaiting(p){p=p||current;const c=khCap(p);return c==null?0:PX*Math.max(0,totalRaw(p)-c);}
function khOlvida(u){try{Object.keys(localStorage).filter(k=>k==='kh-act:'+u||k.indexOf('kh-act:'+u+':')===0).forEach(k=>localStorage.removeItem(k));}catch(e){}}
async function khCheck(force){if(KH_TESTER){KH.activo=true;if(current&&current.kh)khCredit();return true;}const u=khUid();if(!u){KH.activo=false;return false;}
  /* tocó Pagar hace menos de 3 días y todavía no se activó: siempre se pregunta (por si pagó y cerró la pestaña sin volver) */
  try{const pg=+localStorage.getItem('kh-pago:'+u)||0;if(pg&&Date.now()-pg<3*864e5)force=true;}catch(e){}
  if(!force){try{const c=JSON.parse(localStorage.getItem(khKey(u))||'null');if(c&&Date.now()-c.t<12*36e5){KH.activo=c.a;KH.lleno=c.l||0;if(c.a)khCredit();return c.a;}}catch(e){}}
  const pf=khPf(),key=khKey(u);
  try{const r=await fetch(KH_API+'?u='+encodeURIComponent(u)+(pf?'&p='+encodeURIComponent(pf):''),{cache:'no-store'});const j=await r.json();if(khPf()!==pf)return khCheck(force);KH.activo=!!j.activo;KH.lleno=j.lleno?(+j.cupo||1):0;if(KH.activo){try{localStorage.removeItem('kh-pago:'+u);}catch(e){}}try{localStorage.setItem(key,JSON.stringify({a:KH.activo,l:KH.lleno,t:Date.now()}));}catch(e){}}catch(e){if(KH.activo==null)KH.activo=false;}
  if(KH.activo)khCredit();return KH.activo;}
function khCredit(){const p=current;if(p&&p.khc&&!p.khc.pago&&!KH_TESTER){p.khc.pago=Date.now();save();setTimeout(()=>{try{ksSend(true);}catch(e){}},500);}if(!p||!p.kh)return;const w=Math.max(0,totalRaw(p)-(p.kh.cap||0));p.kh=null;save();try{refreshHud();refreshMap();}catch(e){}khPill();if(w>0)toast('¡Pase activado! Se acreditaron '+fmt(w*PX)+' puntos que tenías en espera.');else toast('¡Pase activado! Ya podés seguir tu camino.');}
const khMaxR=p=>{let m=curRegion();(p.visited||[]).forEach(id=>{const n=NODES[id];if(n&&n.r!=null&&n.r>m)m=n.r;});return m;};
const khBusy=()=>!!(document.querySelector('.v3lobby')||!(window.W3&&W3.S&&W3.S())||ar||!$('#stop').hidden||document.querySelector('.exam')||document.querySelector('.khp'));
function khEval(){const p=current;if(!p||KH.activo===true)return;const ex=p.exams||{},due=(p.playMs||0)>=KH_FREE||!!(ex[KH_STAGE]&&ex[KH_STAGE].passed);if(p.kh&&p.kh.cap!=null&&!due){p.kh=null;save();khPill();try{refreshHud();}catch(e){}return;}if(p.kh&&p.kh.cap!=null){khPill();if(KH.want&&!khBusy()){const k=KH.want;KH.want=null;khShow(k);}return;}
  if(!due){khAviso(p);return;}
  if(KH.activo==null&&!p.demo){khCheck().then(a=>{if(!a)khEval();});return;}
  p.kh={cap:totalRaw(p),maxR:khMaxR(p),at:Date.now()};if(!p.khc)p.khc={at:Date.now(),n:0};save();try{refreshHud();}catch(e){}khPill();KH.want='lock';if(!khBusy()){KH.want=null;khShow('lock');}}
/* aviso único, una hora antes del límite o al llegar a la etapa 5: sin precio, con calma */
function khAviso(p){if(p.khAv||p.demo&&KH_TESTER||khBusy())return;const falta=KH_FREE-(p.playMs||0),ult=REGIONS.findIndex(r=>r.id===KH_STAGE),et=curRegion()>=ult;if(falta>(KH_TEST?3e4:36e5)&&!et)return;p.khAv=Date.now();save();
  toast(branch!=='ados'?'¡Ya casi terminás la parte gratis! Contale a tu familia: con el pase la aventura sigue, y todo lo que hiciste queda guardado.':'Te queda el último tramo gratis. Después seguís con el pase, y todo lo que avanzaste queda guardado.');}
function khBlocks(n){const p=current;return !!(n&&n.r!=null&&khLocked(p)&&n.r>p.kh.maxR);}
function khPill(){let el=document.getElementById('khPill');const on=!!current&&khLocked()&&!onLanding()&&!document.querySelector('.v3lobby');if(!on){if(el)el.remove();return;}
  if(!el){el=document.createElement('button');el.id='khPill';el.className='kh-pill';el.onclick=()=>khShow('pill');document.body.appendChild(el);}
  const w=khWaiting();el.innerHTML=`<b>Modo recorrido</b><span>${w>0?fmt(w)+' puntos esperando':(KH_PLAY?'Tu avance queda guardado':'Activá el pase para seguir creciendo')}</span>`;}
/* ir a la portada para ingresar con la cuenta (desde el pase o desde «Cambiar de jugador» jugando de invitado) */
function fuera3d(){try{const v=document.getElementById('view3d');if(v)v.hidden=true;document.body.classList.remove('v3on','v3boot');const f=document.getElementById('v3fail');if(f)f.remove();}catch(e){}}
function khLoginGo(msg){const b=branch;try{history.replaceState(null,'',location.pathname+location.search+'#'+(HASH[b]||'hero'));}catch(e){}/* se va directo a la portada (el cambio de # solo no alcanza: si la rama es la misma, el juego no navega) */try{sessionStorage.setItem('kh-login','1');}catch(e){}fuera3d();landing(b);khPill();if(getMemberState().loggedIn)setTimeout(()=>toast(msg),400);else openAuth(true);}
/* ===== La cuenta, después de la primera parada (Gui, 27/12/2026). Jugando sin cuenta, al terminarla y volver al mundo se pide para seguir:
   Google, Facebook o mail ahí mismo. Lo jugado pasa a su personaje, y en Hero el celular se pide al crearlo. ===== */
function muroCuenta(){
  if(document.querySelector('.khp'))return;const p=current,b=branch,kid=b!=='ados',d=document.createElement('div'),w=total(p);if(!p||!p.demo)return;
  d.className='khp hard kc-muro'+(kid?' kid':' hx');const ico=k=>{const x=document.querySelector('#social [data-idp="'+k+'"]');return x?x.innerHTML:k;};
  d.innerHTML=`<div class="kh-in" role="dialog" aria-modal="true" aria-label="Guardá tu avance"><small>Primera parada completada</small><h3>${kid?'¡Qué lindo comienzo!':'Tu camino recién empieza'}</h3>${w>0?`<p class="kc-pts"><b>+${fmt(w)}</b> <span>puntos ganados</span></p>`:''}<p>${kid?'Con una cuenta guardás tu avance y seguís la aventura desde acá. Es gratis.':'Con tu cuenta guardás tu avance y seguís desde acá. Es gratis.'}</p><div class="kh-act"><button type="button" class="sbtn" data-m="google">${ico('google')}</button><button type="button" class="sbtn" data-m="facebook">${ico('facebook')}</button><button type="button" class="kh-go" data-m="mail">Con mi mail</button></div><p class="kh-err" role="status"></p><button type="button" class="kh-later" data-m="casa">Volver al inicio</button></div>`;
  document.body.appendChild(d);huella('guarda');
  try{pushCloud();saveP=p;saveLocal();sessionStorage.setItem('kh:sigue',b);}catch(e){}quiere=b;try{ksSend(true);}catch(e){}
  d.querySelectorAll('[data-m]').forEach(x=>x.onclick=async()=>{const m=x.dataset.m;huella('guarda-'+m);
    if(m==='google'||m==='facebook'){const L=d.querySelectorAll('button');L.forEach(q=>q.disabled=true);await socialStart(m,d.querySelector('.kh-err'));if(d.querySelector('.kh-err').textContent)L.forEach(q=>q.disabled=false);return;}
    d.remove();if(m==='casa'){try{sessionStorage.removeItem('kh:sigue');}catch(e){}khHome(null);return;}
    khLoginGo('');quiere=b;try{sessionStorage.setItem('kh:sigue',b);}catch(e){}motivo('Creá tu cuenta y seguís desde donde quedaste.');});
  setTimeout(()=>{try{d.querySelector('.sbtn').focus({preventScroll:true});}catch(e){}},50);
}
/* espera a que termine lo lindo de la primera parada: puntos, medalla, «¡Primera victoria!», una prenda o una escena */
let mcT=0,mcD=0;
setInterval(()=>{try{const si=current&&current.demo&&!TESTER()&&!khUid()&&primeraHecha(current)&&!onLanding()&&document.body.classList.contains('v3on')&&!khBusy();if(!si){mcT=0;if(!current||!current.demo)mcD=0;return;}mcD=mcD||Date.now();mcT=Date.now()-mcD>7000&&hstFree()&&!HST.busy&&!document.getElementById('v3reveal')?mcT+1:0;if(mcT>=3)muroCuenta();}catch(e){}},600);
/* jugando de invitado no hay otros personajes: se explica y se ofrece ingresar, sin sacar al jugador del mundo */
function guestWho(){if(document.querySelector('.khp'))return;const kid=branch!=='ados',d=document.createElement('div');d.className='khp'+(kid?' kid':' hx');
  d.innerHTML=`<div class="kh-in"><button class="kh-x" aria-label="Cerrar">✕</button><small>Cambiar de jugador</small><h3>Estás jugando como invitado</h3><p>${kid?'Con una cuenta, cada chico de la familia tiene su propio personaje y su camino queda guardado.':'Con una cuenta, cada uno tiene su propio personaje y tu avance queda guardado en la nube.'}</p><div class="kh-act"><button class="kh-go kh-login">Ingresar</button></div><button class="kh-later">Seguir jugando</button></div>`;
  document.body.appendChild(d);const close=()=>d.remove();d.querySelector('.kh-x').onclick=close;d.querySelector('.kh-later').onclick=close;
  d.querySelector('.kh-login').onclick=()=>{close();pushCloud();khLoginGo(kid?'Elegí quién juega o creá un personaje nuevo.':'Elegí tu personaje o creá uno nuevo.');};}
function khShow(kind){if(document.querySelector('.khp'))return;const p=current;if(!p)return;KH.shown=true;const kid=branch!=='ados',w=khWaiting(p),ri=p.kh?p.kh.maxR:curRegion(),R=REGIONS[Math.min(ri,REGIONS.length-1)],nx=REGIONS[ri+1];
  const lv=lvOf(total(p)),hrs=Math.floor((p.playMs||0)/36e5),hTxt=hrs>=1?` · ${hrs} ${hrs===1?'hora':'horas'} de camino`:'';
  const hard=khLocked(p),d=document.createElement('div');if(hard&&p.khc){p.khc.n=(p.khc.n||0)+1;p.khc.ult=Date.now();save();setTimeout(()=>{try{ksSend(true);}catch(e){}},300);}d.className='khp'+(kid?' kid':' hx')+(hard?' hard':'');
  const head=kind==='etapa'&&!hard?(kid?`¡${esc(nx?nx.name:'La próxima etapa')} te espera!`:`${esc(nx?nx.name:'La próxima etapa')} está cerrada`):(kid?`¡Qué lindo camino hiciste, ${esc(p.name)}!`:`Llegaste hasta ${esc(R?R.name:'acá')}`);
  const body=kid?`Llegaste al nivel ${lv}. Con el Pase Kids & Hero seguís la aventura: todas las etapas, nuevos niveles y los próximos cursos.`:`Nivel ${lv}${hTxt}. Con el Pase Kids & Hero seguís: todas las etapas, subir de nivel, tus atributos y los próximos cursos.`;
  const wait=w>0?`<p class="kh-wait">⭐ Tenés <b>${w}</b> puntos esperando. Se acreditan enteros al activar el pase.</p>`:'';
  const lleno=KH.lleno&&khUid()&&!p.demo?`<p class="kh-wait">${KH.lleno===1?'El pase de esta cuenta es para 1 jugador y ya está en uso.':`El pase de esta cuenta ya tiene sus ${KH.lleno} jugadores.`} Para sumar a ${esc(p.name)}, elegí un pase más.</p>`:'';
  const cuenta=!!khUid()&&!p.demo,igl=`<a class="kh-op kh-igl" href="${KH_WA}" target="_blank" rel="noopener"><span><b>Iglesia</b><i>para tu grupo de chicos</i></span><em>Consultar por WhatsApp</em></a>`;
  const pay=KH_PLAY?`<p class="kh-note">Esta cuenta no tiene el pase activo. Si tu familia ya lo tiene, entrá con esa cuenta.</p><button class="kh-go kh-login">Cambiar de cuenta</button>`:`<div class="kh-ops">${KH_PASES.map(o=>`<button class="kh-op" data-pase="${o.k}"><span><b>${o.n}</b><i>${o.d}</i></span><em><strong>${o.p}</strong> por mes</em></button>`).join('')}${igl}</div>${cuenta?'':'<p class="kh-note">Para activar el pase hace falta entrar con una cuenta.</p><button class="kh-go kh-login">Ingresar</button>'}`;
  const login=KH_PLAY&&!cuenta?`<p class="kh-note">Si tu familia tiene el pase, entrá con esa cuenta.</p><button class="kh-go kh-login">Ingresar</button>`:'';
  d.innerHTML=`<div class="kh-in">${hard?'':'<button class="kh-x" aria-label="Cerrar">✕</button>'}<small>Pase Kids &amp; Hero</small><h3>${head}</h3><p>${body}</p>${wait}${lleno}<div class="kh-act">${login||(kid&&!KH_PLAY?`<button class="kh-go kh-adult">🔒 Para grandes</button>`:pay)}</div>${hard?`<button class="kh-later kh-home">Volver al inicio</button><p class="kh-note">${kid?'Tu camino y tus puntos quedan guardados. Cuando activen el pase, seguís justo donde quedaste.':'Tu avance, tu nivel y tus puntos quedan guardados. Cuando actives el pase, seguís justo donde quedaste.'}</p>`:'<button class="kh-later">Seguir</button>'}</div>`;
  document.body.appendChild(d);const close=()=>{d.remove();khPill();};
  const xb=d.querySelector('.kh-x');if(xb)xb.onclick=close;d.querySelector('.kh-later').onclick=hard?()=>khHome(d):close;
  const entra=()=>{close();khLoginGo(KH_PLAY?'Entrá con la cuenta de tu familia.':'Elegí tu perfil o creá uno nuevo para activar el pase.');};
  const wire=()=>{d.querySelectorAll('.kh-op[data-pase]').forEach(b=>b.onclick=()=>cuenta?khPay(b):entra());const lg=d.querySelector('.kh-login');if(lg)lg.onclick=entra;};wire();
  const ad=d.querySelector('.kh-adult');if(ad)ad.onclick=()=>{const a=3+Math.floor(Math.random()*7),b=4+Math.floor(Math.random()*6),box=d.querySelector('.kh-act');
    box.innerHTML=`<div class="kh-gate"><p>Pregunta para grandes: ¿cuánto es <b>${a} × ${b}</b>?</p><input type="number" inputmode="numeric" class="kh-ans" aria-label="Respuesta"><button class="kh-ok">Continuar</button><p class="kh-err" hidden>Esa no es. Pedile a una persona grande que te ayude.</p></div>`;
    const ok=()=>{if(+box.querySelector('.kh-ans').value===a*b){/* de acá en adelante lee la persona grande */d.querySelector('h3').textContent=`Para que ${p.name} siga su camino`;d.querySelector('h3+p').textContent='Un pase por mes, sin permanencia. Su avance ya está guardado.';box.innerHTML=pay;wire();}else box.querySelector('.kh-err').hidden=false;};box.querySelector('.kh-ok').onclick=ok;box.querySelector('.kh-ans').onkeydown=e=>{if(e.key==='Enter')ok();};box.querySelector('.kh-ans').focus();};}
/* el cierre no se puede saltear: «Volver al inicio» sale del juego a la portada de la rama */
function khHome(d){try{if(d)KS.cierre=true;ksSend(true);}catch(e){}try{d.remove();}catch(e){}const b=branch;try{history.replaceState(null,'',location.pathname+location.search+'#'+(HASH[b]||'hero'));}catch(e){}fuera3d();landing(b);khPill();}
setInterval(()=>{try{if(current&&khLocked()&&!document.querySelector('.khp')&&!onLanding()&&!khBusy())khShow('lock');}catch(e){}},2000);
addEventListener('keydown',e=>{const k=document.querySelector('.khp.hard');if(k&&!k.contains(e.target))e.stopImmediatePropagation();},true);
async function khPay(btn){if(KH.busy||KH_PLAY)return;KH.busy=true;const em=btn.querySelector('em'),antes=em.innerHTML;btn.disabled=true;em.textContent='Abriendo Mercado Pago…';
  try{const r=await fetch(KH_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accion:'iniciar',u:khUid(),tipo:btn.dataset.pase,prueba:!!KH_TEST})});const j=await r.json();if(!j.url)throw new Error(j.error||'sin url');
    try{localStorage.setItem('kh-volver',HASH[branch]||'hero');}catch(e){}try{localStorage.setItem('kh-pago:'+khUid(),String(Date.now()));khOlvida(khUid());}catch(e){}try{sessionStorage.setItem('kh-pend',JSON.stringify({u:khUid(),e:khMail(),rama:branch,t:Date.now()}));}catch(e){}location.href=j.url;}
  catch(e){console.warn(e);btn.disabled=false;em.innerHTML=antes;toast('No pudimos abrir Mercado Pago. Probá de nuevo en un rato.');}finally{KH.busy=false;}}
/* vuelta del checkout de Mercado Pago (?kh=vuelta&preapproval_id=…) */
(async function khReturn(){let sp;try{sp=new URLSearchParams(location.search);}catch(e){return;}if(sp.get('kh')!=='vuelta')return;const pid=sp.get('preapproval_id')||'';
  /* Mercado Pago vuelve a la raíz del juego: se lo devuelve a la portada de su rama (Kids o Hero) para que elija el perfil y siga */
  try{const u=new URL(location.href);['kh','preapproval_id','status','external_reference'].forEach(k=>u.searchParams.delete(k));let h=u.hash;if(!h){const r=localStorage.getItem('kh-volver');if(r)h='#'+r;}history.replaceState(null,'',u.pathname+u.search+h);}catch(e){}
  for(let i=0;i<60&&getMemberState().loading;i++)await new Promise(r=>setTimeout(r,250));
  const uid=khUid();if(!pid||!uid)return;
  try{const r=await fetch(KH_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accion:'vincular',u:uid,e:khMail(),pid,rama:branch||''})});const j=await r.json();
    khOlvida(uid);
    /* el lugar es de cada personaje: si ya hay uno abierto se pregunta por él; si no, se pregunta cuando elija */
    if(j.activo){if(current)await khCheck(true);else setTimeout(()=>toast('¡Pase Kids & Hero activado! Gracias por sumarte.'),1500);}
    else setTimeout(()=>toast('Recibimos tu suscripción. En cuanto Mercado Pago la confirme se activa el pase.'),1500);}catch(e){console.warn(e);}})();
setInterval(()=>{try{khEval();}catch(e){}},15000);
/* volvió a la pestaña del juego después de pagar en otra: se pregunta de nuevo */
document.addEventListener('visibilitychange',()=>{if(document.hidden||KH.activo)return;const u=khUid();if(!u)return;let pg=0;try{pg=+localStorage.getItem('kh-pago:'+u)||0;}catch(e){}if(pg&&Date.now()-pg<3*864e5)khCheck(true).then(a=>{if(a){const had=current&&current.kh;khCredit();if(!had)toast('¡Pase Kids & Hero activado! Gracias por sumarte.');try{khEval();}catch(e){}}});});
/* ===== Estadísticas del juego para la dirección (panel «Juego» en la web de Habitat).
   Una fila por sesión de juego, que se actualiza cada minuto y medio y al salir: cuánto juega, a qué hora, desde qué aparato,
   por dónde arranca, qué lugares recorre, qué misiones y minijuegos hace, si juega con amigos en una sala, cómo progresa y si llegó al cierre del pase.
   No se manda ningún nombre ni mail: el jugador va como el id de la cuenta (o un id anónimo del aparato). ===== */
const KS_API='https://www.habitat-cfm.org/api/kh-stats';
const KS={sid:null};
function ksAnon(){let a='';try{a=localStorage.getItem('tsp:anon')||'';if(!a){a='a'+Math.random().toString(36).slice(2,12);localStorage.setItem('tsp:anon',a);}}catch(e){}return a;}
function ksSellos(){try{return Object.keys(JSON.parse(localStorage.getItem('tsp:sellos')||'{}')).length;}catch(e){return 0;}}
const ksDone=o=>Object.keys(o||{}).filter(k=>o[k]&&(o[k]===true||o[k].passed||typeof o[k]!=='object'));
const ksIn3d0=()=>{const v=document.getElementById('view3d');return !!(current&&v&&!v.hidden&&window.W3&&W3.S&&W3.S());};
const ksIn3d=()=>ksIn3d0()||!!(current&&KS.sid&&document.querySelector('.khp.hard'));
/* el aparato, sin preguntarle nada a nadie: modelo (en Android lo da el navegador; en iPhone se deduce por la pantalla), versión del sistema,
   navegador, placa de video, memoria, núcleos y pantalla. Además: si la placa se reinició (contexto perdido) y si la sesión anterior se cortó sin cerrarse. */
const IPH={'375x667@2':'iPhone 6s/7/8/SE','414x736@3':'iPhone 6s/7/8 Plus','375x812@3':'iPhone X/XS/11 Pro/12 mini/13 mini','414x896@2':'iPhone XR/11','414x896@3':'iPhone XS Max/11 Pro Max','390x844@3':'iPhone 12/13/14','428x926@3':'iPhone 12/13 Pro Max/14 Plus','393x852@3':'iPhone 14 Pro/15/16','430x932@3':'iPhone 14 Pro Max/15 Plus/16 Plus','402x874@3':'iPhone 16 Pro','440x956@3':'iPhone 16 Pro Max','320x568@2':'iPhone SE (1.ª)'};
function ksDev(){if(KS.dev)return KS.dev;const ua=navigator.userAgent||'',sc=screen||{},dpr=Math.round((devicePixelRatio||1)*100)/100,w=Math.min(sc.width||0,sc.height||0),h=Math.max(sc.width||0,sc.height||0);
  let gpu='';try{const c=document.createElement('canvas'),gl=c.getContext('webgl');if(gl){const e=gl.getExtension('WEBGL_debug_renderer_info');gpu=String(e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)||'');const l=gl.getExtension('WEBGL_lose_context');l&&l.loseContext();}}catch(e){}
  gpu=gpu.replace(/^ANGLE \((.*)\)$/,'$1').replace(/, (D3D11|OpenGL|Vulkan).*$/,'').replace(/\s*\(0x[0-9A-F]+\)/gi,'').replace(/ Direct3D.*$/,'').replace(/^[^,]+, (?=.)/,'').slice(0,60);
  const ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),and=/Android/.test(ua);
  let modelo='',soVer='';
  if(ios){const m=ua.match(/OS (\d+)[_.](\d+)/);soVer=m?'iOS '+m[1]+'.'+m[2]:'iOS';modelo=/iPad/.test(ua)||(/Macintosh/.test(ua))?'iPad':(IPH[w+'x'+h+'@'+Math.round(dpr)]||'iPhone '+w+'×'+h);}
  else if(and){const m=ua.match(/Android (\d+(\.\d+)?)/);soVer=m?'Android '+m[1]:'Android';const mm=ua.match(/Android [^;)]*; (.+?)(?: Build\/[^)]*)?\) AppleWebKit/);modelo=mm&&mm[1]!=='K'?mm[1].trim():'';}
  else{const m=ua.match(/Windows NT (\d+\.\d+)/);soVer=m?({'10.0':'Windows 10/11','6.3':'Windows 8.1','6.1':'Windows 7'}[m[1]]||'Windows'):/Mac OS X (\d+)[_.](\d+)/.test(ua)?'macOS '+RegExp.$1+'.'+RegExp.$2:/CrOS/.test(ua)?'ChromeOS':/Linux/.test(ua)?'Linux':'';modelo=/Mac/.test(ua)?'Mac':/CrOS/.test(ua)?'Chromebook':'PC';}
  const nav=(()=>{let m;if((m=ua.match(/(?:EdgA?|Edg)\/(\d+)/)))return 'Edge '+m[1];if((m=ua.match(/SamsungBrowser\/(\d+)/)))return 'Samsung '+m[1];if((m=ua.match(/(?:OPR|Opera)\/(\d+)/)))return 'Opera '+m[1];if((m=ua.match(/(?:CriOS|Chrome)\/(\d+)/)))return 'Chrome '+m[1];if((m=ua.match(/(?:FxiOS|Firefox)\/(\d+)/)))return 'Firefox '+m[1];if((m=ua.match(/Version\/(\d+(\.\d+)?).*Safari/)))return 'Safari '+m[1];return '';})();
  KS.dev={modelo,soVer,nav,placa:gpu,mem:navigator.deviceMemory||0,nucleos:navigator.hardwareConcurrency||0,pantalla:w+'×'+h+' @'+dpr};
  /* Android con Chrome: el modelo exacto viene aparte (el texto del navegador ya no lo trae) */
  try{if(navigator.userAgentData&&navigator.userAgentData.getHighEntropyValues)navigator.userAgentData.getHighEntropyValues(['model','platformVersion']).then(v=>{if(v.model)KS.dev.modelo=v.model;if(and&&v.platformVersion)KS.dev.soVer='Android '+String(v.platformVersion).split('.')[0];else if(v.platform==='Windows'&&v.platformVersion)KS.dev.soVer=parseInt(v.platformVersion)>=13?'Windows 11':'Windows 10';}).catch(()=>{});}catch(e){}
  return KS.dev;}
function ksVivo(on){try{if(on)localStorage.setItem('tsp:vivo',KS.sid||'1');else localStorage.removeItem('tsp:vivo');}catch(e){}}
/* lo último que tocó el jugador (para saber qué estaba haciendo si el juego se cerró de golpe) */
window.tspMark=function(a){try{const L=JSON.parse(localStorage.getItem('tsp:ult')||'[]');L.push(a+'@'+Math.round((Date.now()-(KS.t0||Date.now()))/1000)+'s');localStorage.setItem('tsp:ult',JSON.stringify(L.slice(-6)));}catch(e){}};
function ksStart(){const p=current;try{KS.corteAntes=!!localStorage.getItem('tsp:vivo');KS.corteUlt=KS.corteAntes?(JSON.parse(localStorage.getItem('tsp:ult')||'[]').join(' > ')):'';localStorage.removeItem('tsp:ult');}catch(e){KS.corteAntes=false;}ksDev();KS.lost=0;KS.sid='s'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);KS.t0=Date.now();KS.act=0;KS.tick=Date.now();KS.lug=[];KS.perfil=p.id||'';KS.rama=branch;
  KS.mis0=ksDone(p.missions);KS.ex0=Object.keys(p.exams||{}).filter(k=>p.exams[k]&&p.exams[k].passed);KS.lore0=Object.keys(p.dlore||{}).length;KS.sel0=ksSellos();KS.lv0=lvOf(total(p));
  KS.games={};KS.sala=false;KS.amigos=0;KS.fps=[];KS.zf={};KS.etIni=(REGIONS[curRegion()]||{}).name||'';KS.lugIni='';KS.nuevo=(p.playMs||0)<120000;KS.cierre=false;KS.sent=0;ksVivo(true);}
function ksPayload(){const p=current;if(!p||!KS.sid)return null;const f=KS.fps.slice().sort((a,b)=>a-b),ua=navigator.userAgent||'';
  return {sid:KS.sid,u:khUid()||ksAnon(),cuenta:!!khUid(),perfil:KS.perfil,rama:KS.rama==='ados'?'hero':'kids',inicio:new Date(KS.t0).toISOString(),fin:new Date().toISOString(),seg:Math.round(KS.act/1000),
    disp:matchMedia('(pointer:coarse)').matches?'celular':'pc',so:/iPhone|iPad|iPod/.test(ua)?'iOS':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Mac/.test(ua)?'Mac':/Linux|CrOS/.test(ua)?'Linux':'otro',
    calidad:(()=>{try{return W3.qLabel();}catch(e){return '';}})(),fps:f.length?Math.round(f[Math.floor(f.length/2)]):0,
    etapaIni:KS.etIni,lugarIni:KS.lugIni,etapa:(REGIONS[curRegion()]||{}).name||'',etapaMax:(REGIONS[Math.min(REGIONS.length-1,khMaxR(p))]||{}).name||'',
    lugares:KS.lug.slice(0,40),misiones:(()=>{let N={};try{N=W3.misNames();}catch(e){}return ksDone(p.missions).filter(k=>!KS.mis0.includes(k)).map(k=>N[k]||k);})(),examenes:Object.keys(p.exams||{}).filter(k=>p.exams[k]&&p.exams[k].passed&&!KS.ex0.includes(k)).map(k=>(REGIONS.find(R=>R.id===k)||{}).name||k),
    lore:Math.max(0,Object.keys(p.dlore||{}).length-KS.lore0),sellos:Math.max(0,ksSellos()-KS.sel0),juegos:KS.games,sala:KS.sala,amigos:KS.amigos,
    nivelIni:KS.lv0,nivelFin:lvOf(total(p)),horas:Math.round((p.playMs||0)/36e3)/100,pase:KH.activo===true?'activo':khLocked(p)?'cerrado':'libre',cierre:KS.cierre,cierreAt:p.khc&&p.khc.at?new Date(p.khc.at).toISOString():'',pagoAt:p.khc&&p.khc.pago?new Date(p.khc.pago).toISOString():'',cierreVeces:(p.khc&&p.khc.n)||0,
    ...(()=>{const d=ksDev();return {modelo:d.modelo,soVer:d.soVer,nav:d.nav,placa:d.placa,mem:d.mem,nucleos:d.nucleos,pantalla:d.pantalla};})(),...(()=>{try{return window.W3&&W3.ksExtra?W3.ksExtra():{};}catch(e){return {};}})(),cortes:KS.lost||0,corteAntes:!!KS.corteAntes,corteUlt:KS.corteUlt||'',vozFalta:(()=>{try{return [...VO.falta].slice(0,20).map(x=>x.slice(0,220));}catch(e){return [];}})(),zonas:Object.entries(KS.zf||{}).filter(([,e])=>e[1]>=3).map(([z,e])=>({z,fps:Math.round(e[0]/e[1]),n:e[1],lento:Math.round(e[2]/e[1]*100)})).sort((x,y)=>x.fps-y.fps).slice(0,12),
    tester:(()=>{try{return localStorage.getItem('tsp:tester')==='1';}catch(e){return false;}})()};}
function ksSend(force){const x=ksPayload();if(!x||(x.seg<20&&!force))return;KS.sent=KS.act;const b=JSON.stringify(x);/* fetch con keepalive y sin cookies: el sendBeacon manda las cookies del aparato y la web de Habitat lo rechaza (403) */try{fetch(KS_API,{method:'POST',body:b,headers:{'Content-Type':'text/plain'},keepalive:true,credentials:'omit',mode:'cors'}).catch(()=>{});}catch(e){}}
setInterval(()=>{try{
  if(!ksIn3d()){ksVivo(false);if(KS.sid&&!current){ksSend(KS.cierre);KS.sid=null;}return;}
  if(!KS.sid||KS.perfil!==(current.id||'')||KS.rama!==branch){if(KS.sid){ksSend();ksVivo(false);}ksStart();}
  const n=Date.now(),d=n-KS.tick;KS.tick=n;if(!document.hidden&&d<15000)KS.act+=d;
  const S=W3.S(),a=S.av&&S.av.position;if(a&&S.pois)for(const q of S.pois){if(!q.name||KS.lug.includes(q.name))continue;if(Math.hypot(a.x-q.x,a.z-q.z)<22){KS.lug.push(q.name);if(!KS.lugIni)KS.lugIni=q.name;}}
  try{if(W3.MP&&W3.MP.code){KS.sala=true;KS.amigos=Math.max(KS.amigos,Object.keys(W3.MP.players||{}).length);}}catch(e){}
  try{const ri=W3.renderInfo();if(ri&&ri.ms>0&&!document.hidden){const fv=1000/ri.ms;KS.fps.push(fv);if(KS.fps.length>200)KS.fps.shift();/* cuadros por zona del mapa: para saber dónde se pone lento */if(a){let z='',bd=60*60;for(const q of (S.pois||[]).concat(S.olSites||[])){if(!q.name)continue;const d=(a.x-q.x)**2+(a.z-q.z)**2;if(d<bd){bd=d;z=q.name;}}if(!z)z='Camino · '+((REGIONS[curRegion()]||{}).name||'');const e=KS.zf[z]||(KS.zf[z]=[0,0,0]);e[0]+=fv;e[1]++;if(fv<20)e[2]++;}}}catch(e){}
  try{const cv=S.renderer&&S.renderer.domElement;if(cv&&!cv._ksLost){cv._ksLost=1;cv.addEventListener('webglcontextlost',()=>{KS.lost=(KS.lost||0)+1;ksSend(true);});}}catch(e){}
  if(!document.hidden)ksVivo(true);
  if(document.querySelector('.khp.hard'))KS.cierre=true;
  if(KS.act-KS.sent>=90000)ksSend();
}catch(e){}},5000);
addEventListener('pagehide',()=>{try{ksSend();ksVivo(false);}catch(e){}});document.addEventListener('visibilitychange',()=>{if(document.hidden)try{ksSend();ksVivo(false);}catch(e){}});
{const _sa=startArcade;startArcade=function(n){try{const k=String((n&&n.game&&(n.game.title||n.game.type))||(n&&n.id)||'juego').slice(0,60);KS.games[k]=(KS.games[k]||0)+1;}catch(e){}return _sa.apply(this,arguments);};}
window.GAME={otra:()=>otraGuarda(),primeraVez:()=>!yaEntro(branch),PX,falla:(m,b,q)=>mundoFalla(m,b,q),dev:()=>ksDev(),mgPrueba:ty=>{try{if(localStorage.getItem('tsp:tester')!=='1')return false;}catch(e){return false;}const n=Object.values(NODES).find(x=>x.game&&x.game.type===ty);if(!n)return false;startArcade(n,()=>{try{endArcade(true);}catch(e){}});return true;}, /* solo en aparatos de prueba: abrir un minijuego directo para revisarlo */lvNeed:n=>lvNeed(n),mgStarsTotal:()=>mgStarsTotal(P()),MG_PRIZE,humNeed:r=>humNeed(r),gateLock:id=>gateLock(id),amId:()=>{try{const u=khUid(),p=P();return u&&p&&!p.demo&&!/^demo-/.test(String(p.id))&&/^[a-zA-Z0-9-]{8,60}$/.test(String(p.id))?{perfil:String(p.id),socio:u}:null;}catch(e){return null;}},khLocked:()=>khLocked(),khPill,playMat:(def,done)=>{if(ar)return false;startArcade({id:'mat-'+def.type,game:def},done||null);return true;},hstTest:r=>HST.q.push(['close',r]),hstScroll:()=>hstScroll(false),hstHas:()=>branch==='ados'&&hstP().scroll.length>0,stageLine,lobbyLines,lobbyStage:()=>{try{const r=curRegion();return {n:r+1,total:REGIONS.length,name:REGIONS[r].name,names:REGIONS.map(x=>x.name),nuevo:!Object.keys(P().done||{}).length};}catch(e){return null;}},vo:(t,v,o)=>vo(t,v,o),voPre:L=>voPre(L),voCalla:()=>!VO.cur,voState:()=>({log:VO.log.slice(-12),on:VO.on,src:VO.el&&VO.el.src,paused:VO.el?VO.el.paused:null,cur:VO.cur&&VO.cur.t,q:VO.q.length}),voStop:()=>voStop(),voOn:()=>VO.on,NODES,EDGES,ADJ,REGIONS,VIGN,TOP,RH,WIDTH,get branch(){return branch},level:()=>lvOf(total(P())),points:()=>total(P()),EXAMS,P,reachable,visited,isDone,bfs,arrive,save,toast,refreshHud,syncMap(){refreshMap();const n=NODES[P().pos];placeAv(n.x,n.y);requestAnimationFrame(()=>camTo(n.x,n.y,false));}};
function enterMap(){
  if(!modoYa){const o=otraVez(current&&current.rama);if(o){modoYa=true;window.KHMODO=o;}else{pasoModo(enterMap);return;}}
  khCheck().then(()=>{try{khEval();if(khLocked()&&!KH.shown){KH.shown=true;KH.want='lock';khEval();}}catch(e){}});
  const p=P();
  $('#hudAv').innerHTML=headBox(p.avatar);
  // si se juega en 3D, el mapa viejo no se ve ni un instante: lo tapa la pantalla de carga hasta que el mundo nuevo está listo
  document.body.classList.add('v3boot');
  show('mapView');atrasArma();refreshMap();
  const lento=setTimeout(()=>mundoFalla('Revisá la conexión a internet y volvé a intentar.'),60000);/* la red no contesta: se ofrece una salida; si el mundo llega igual, el cartel se va solo */
  import(new URL('./walk3d.js', import.meta.url).href).then(m=>{clearTimeout(lento);const f=document.getElementById('v3fail');if(f)f.remove();if(current===p)m.enter();}).catch(e=>{clearTimeout(lento);console.warn(e);mundoFalla('Revisá la conexión a internet y volvé a intentar.');});
}
/* un solo cartel para todo lo que impide abrir el mundo, siempre con salida. baja: la falla fue al armarlo, así que se ofrece la calidad más liviana */
function mundoFalla(msg,baja,paso){try{if(window.KP)window.KP.quita();}catch(e){}document.body.classList.remove('v3boot');let box=document.getElementById('v3fail');if(!box){box=document.createElement('div');box.id='v3fail';box.setAttribute('role','alert');box.style.cssText='position:fixed;inset:0;z-index:99999;display:grid;place-items:center;overflow:auto;background:#14110C;color:#F3E6D6;font:600 16px Nunito,sans-serif;text-align:center;padding:16px 24px';document.body.appendChild(box);}
  let q='';try{q=localStorage.getItem('tsp:q')||'';}catch(e){}const conBaja=!!baja&&q!=='bajo',b=(a,t,pr)=>`<button type="button" data-f="${a}" style="border:0;border-radius:99px;min-height:48px;padding:0 22px;background:${pr?'#E9B44C':'rgba(243,230,214,.14)'};color:${pr?'#2A1B08':'#F3E6D6'};font:800 15px Nunito,sans-serif;cursor:pointer">${t}</button>`;
  box.innerHTML=`<div style="max-width:460px"><p style="font-size:19px;font-weight:800;margin:0 0 10px">No pudimos abrir el mundo</p><p style="margin:0 0 18px;opacity:.85">${paso?`<span hidden data-notr>Paso: ${esc(paso)}. </span>`:''/* para el contador de pasos de la web: en qué etapa del armado se cortó */}${conBaja?'Con la calidad Baja se ve más simple, pero anda en cualquier celular.':msg}</p><div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">${conBaja?b('baja','Probar en calidad Baja',1):''}${b('otra','Probar de nuevo',!conBaja)}${b('inicio','Volver al inicio')}</div></div>`;
  box.querySelectorAll('[data-f]').forEach(x=>x.onclick=()=>{const a=x.dataset.f;try{if(a==='baja')localStorage.setItem('tsp:q','bajo');}catch(e){}if(a==='inicio'){try{sessionStorage.removeItem('kh:sigue');}catch(e){}alInicio();}else{otraGuarda();location.reload();}});}
$('#menuBtn').onclick=()=>{voMenu();$('#menu').hidden=false;};
$('#hudLv').onclick=$('#hudTitle').onclick=()=>openProg();
/* foto de la cuenta en el HUD (Hero: cada chico entra con su propia cuenta) */
const myPhoto=()=>{const p=current&&P(),m=getMemberState().member;return (p&&p.photo)||(branch==='ados'&&m&&m.photoUrl)||'';};
function hudPhoto(){const im=$('#hudPh'),u=myPhoto();if(!im)return;if(u&&im.dataset.u!==u){im.dataset.u=u;im.onerror=()=>{im.hidden=true;$('#hudAv').style.display='';};im.onload=()=>{im.hidden=false;$('#hudAv').style.display='none';};im.src=u;}if(!u){im.hidden=true;im.removeAttribute('data-u');$('#hudAv').style.display='';}}
subscribeMember(()=>{try{if(current)hudPhoto();}catch(e){}});
/* Mi progreso: todo junto en un solo lugar */
function openProg(){
  const p=P(),r=curRegion(),q=regionReq(r),T=total(p),n=lvOf(T),a=lvNeed(n),b=lvNeed(n+1),rank=LV_T[Math.min(n-1,LV_T.length-1)],ph=myPhoto();
  const ex=p.exams||{},mis=Object.keys(p.missions||{}).length,exOk=REGIONS.filter(x=>ex[x.id]&&ex[x.id].passed).length;
  const st=REGIONS.map((x,i)=>{const done=p.regions[x.id]&&p.regions[x.id].complete,cur=i===r&&!done,e=ex[x.id];return `<li class="${done?'ok':cur?'cur':'lock'}"><i>${done?'✓':cur?'➜':'🔒'}</i><span><b>Etapa ${i+1} · ${esc(x.name)}</b><small>${done?'Completa':cur?`En curso · ${q.done} de ${q.total} hitos`:'Todavía no'}${e&&e.passed?` · Desafío ${e.best??e.ok??''}${e.of?'/'+e.of:''} ✓`:''}</small></span></li>`;}).join('');
  let el=$('#prog');if(!el){el=document.createElement('div');el.id='prog';document.body.appendChild(el);}
  el.innerHTML=`<div class="prog-in" role="dialog" aria-label="Mi progreso"><button class="prog-x" aria-label="Cerrar">✕</button>
    <div class="prog-top"><label class="prog-phw" title="Cambiar mi foto">${ph?`<img class="prog-ph" src="${esc(ph)}" alt="" referrerpolicy="no-referrer">`:`<svg class="prog-ph" viewBox="-22 -84 44 44" aria-hidden="true">${headBox(p.avatar)}</svg>`}<span class="prog-cam">📷</span><input type="file" accept="image/*" class="prog-file" hidden></label><div><small>${esc(p.name||'')}</small><b>Nivel ${n}</b><span>${esc(rank)}</span><button class="prog-chg" type="button">${ph?'Cambiar foto':'Poner mi foto'}</button>${p.photo?'<button class="prog-chg prog-del" type="button">Quitar</button>':''}</div></div>
    <div class="prog-xp"><div class="prog-bar"><i style="width:${Math.round((T-a)/(b-a)*100)}%"></i></div><small>${fmt(T-a)} de ${fmt(b-a)} puntos para el nivel ${n+1}</small></div>
    <div class="prog-stats"><div><b>${fmt(T)}</b><small>Puntos</small></div><div><b>${p.streak||0}</b><small>Racha</small></div><div><b>${mis}</b><small>Misiones</small></div><div><b>${exOk}</b><small>Desafíos</small></div>${branch==='ados'?`<div><b>${Object.keys(p.secrets||{}).length}/${SECRETOS}</b><small>Lugares secretos</small></div>`:''}</div>${branch==='ados'&&(p.relics||[]).length?`<details class="prog-relics"><summary>Objetos únicos encontrados (${p.relics.length})</summary>${p.relics.map(r=>`<p><b>${r.i} ${esc(r.n)}</b> · <small>${esc(r.from)} · ${esc(r.ref)}</small><br><small>${esc(r.d)}</small></p>`).join('')}</details>`:''}
    <h3>Tu camino</h3><p class="prog-now">Estás en la etapa ${r+1} de ${REGIONS.length} · <b>${esc(REGIONS[r].name)}</b></p><div class="prog-bar sm"><i style="width:${Math.round(q.done/q.total*100)}%"></i></div>
    <ol class="prog-st">${st}</ol>
    <button class="prog-med" data-a="med">🏅 Ver mis medallas</button></div>`;
  el.hidden=false;
  const fi=el.querySelector('.prog-file');fi.onchange=()=>{const f=fi.files&&fi.files[0];if(!f)return;const img=new Image(),u=URL.createObjectURL(f);img.onload=()=>{const S=192,c=document.createElement('canvas');c.width=c.height=S;const k=Math.min(img.width,img.height),x=c.getContext('2d');x.drawImage(img,(img.width-k)/2,(img.height-k)/2,k,k,0,0,S,S);URL.revokeObjectURL(u);p.photo=c.toDataURL('image/jpeg',.82);save();hudPhoto();openProg();};img.onerror=()=>toast('No pude abrir esa imagen. Probá con otra.');img.src=u;};
  el.querySelector('.prog-chg:not(.prog-del)').onclick=()=>fi.click();
  {const d=el.querySelector('.prog-del');if(d)d.onclick=()=>{delete p.photo;save();hudPhoto();openProg();};}
  el.onclick=e=>{if(e.target===el||e.target.closest('.prog-x')){el.hidden=true;return;}if(e.target.closest('[data-a="med"]')){el.hidden=true;renderMedals();show('medalsView');}};
}
/* el mundo 3D tapa toda la pantalla: para ver medallas, ranking, editar el personaje o cambiar de jugador se esconde
   (sin cambiar la preferencia de 3D); al volver al mapa, enterMap lo vuelve a mostrar */
const off3d=()=>{try{const v=document.getElementById('view3d');if(v&&!v.hidden){v.hidden=true;document.body.classList.remove('v3on','v3boot');}}catch(e){}};
$('#menu').onclick=e=>{const a=e.target.closest('[data-a]');if(e.target.id==='menu'||a)$('#menu').hidden=true;if(!a)return;if(a.dataset.a==='who'&&current&&current.demo){guestWho();return;}if(/^(medals|rank|edit|who|home)$/.test(a.dataset.a))off3d();
  ({full:()=>{try{const d=document,on=d.fullscreenElement||d.webkitFullscreenElement;if(on){(d.exitFullscreen||d.webkitExitFullscreen).call(d);}else{const el=d.documentElement,rq=el.requestFullscreen||el.webkitRequestFullscreen;if(!rq){toast('Este navegador no permite pantalla completa desde el juego. Probá con F11.');}else{const r=rq.call(el,{navigationUI:'hide'});if(r&&r.catch)r.catch(()=>toast('No se pudo activar la pantalla completa. Probá con F11 (en Mac: Ctrl+Cmd+F).'));}}}catch(e){toast('No se pudo activar la pantalla completa.');}},fps:()=>{try{toast('Mostrar rendimiento: '+(W3.qFpsToggle()?'Sí':'No'));}catch(e){}},calidad:()=>{try{if(W3.qPick)W3.qPick();else toast(W3.qCycle());}catch(e){}},mundo:()=>{try{W3.dlWorld();}catch(e){}},narr:()=>voToggle(),prog:()=>openProg(),medals:()=>{renderMedals();show('medalsView');},rank:()=>{renderRank();show('rankView');},edit:()=>openCreate(true),who:()=>{pushCloud();loadProfiles();},home:()=>{pushCloud();goHome();},logout:()=>{pushCloud().then(doLogout);},close:()=>{}})[a.dataset.a]();};
document.querySelectorAll('.back').forEach(b=>b.onclick=enterMap);
function renderMedals(){const p=P();$('#medals').innerHTML=MEDALS.map(m=>`<div class="medal glass ${p.medals.includes(m.id)?'':'off'}">${coin(m)}<b>${m.name}</b><span>${m.desc}</span></div>`).join('');}
async function renderRank(){
  const el=$('#rank');el.innerHTML='<li class="loading glass">Cargando el ranking…</li>';
  $('#rankNote').textContent=`Ranking ${BR[branch].name}: todos los jugadores de esta rama. Solo se muestra el apodo y el personaje.`;
  await pushCloud();
  let items=[];
  try{const page=await queryItems('Ranking',{filters:[{field:'rama',op:'eq',value:branch}],sort:[{field:'puntos',direction:'desc'}],limit:50});items=page.items||[];}
  catch(e){el.innerHTML='<li class="empty glass">No pudimos cargar el ranking. Revisá la conexión.</li>';return;}
  items=items.filter(i=>(i.puntos||0)>0);
  const me=P()&&P().rankId;
  el.innerHTML=items.length?items.map((it,k)=>{let av={};try{av=JSON.parse(it.avatar||'{}');}catch(e){}av={g:'chica',age:12,skin:'#E6B691',hair:'#2A1B14',outfit:'#5B8DEF',...av};return `<li class="glass ${it._id===me?'me':''}"><span class="pos">${k+1}</span><svg width="42" height="42" viewBox="-22 -84 44 44" aria-hidden="true">${headBox(av)}</svg><span class="nm">${esc(it.apodo||'Jugador')}<small>${+it.etapas||0} de ${REGIONS.length} etapas</small></span><span class="sc">${fmt(it.puntos||0)}</span></li>`;}).join(''):'<li class="empty glass" style="display:block">Todavía está vacío. Jugá tu primera parada y aparecés acá.</li>';
}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pushCloud();});

/* ===== EFECTOS ===== */
const fx=$('#fx'),ctx=fx.getContext('2d');let parts=[],raf=0,dpr=1;
function sizeFx(){dpr=Math.min(devicePixelRatio||1,2);fx.width=innerWidth*dpr;fx.height=innerHeight*dpr;}
sizeFx();addEventListener('resize',sizeFx);
const PETAL=['#EF6F61','#F7A3A8','#FFD0D6','#FFCF5C','#FFE39A','#FFFFFF'],GOLD=['#F2B33D','#FFD873','#FFF6D8','#FFC94D'];
const pick=a=>a[Math.floor(Math.random()*a.length)],scaleN=n=>Math.round(n*(reduce?.2:1));
function petals(x,y,n){for(let i=0;i<scaleN(n);i++){const a=Math.random()*Math.PI*2,s=3+Math.random()*10;parts.push({k:'p',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-3,r:Math.random()*6.28,vr:(Math.random()-.5)*.25,sz:6+Math.random()*9,c:pick(PETAL),life:0,max:120+Math.random()*80,sw:Math.random()*6.28});}loop();}
function sparks(x,y,n,f=1){for(let i=0;i<scaleN(n);i++){const a=Math.random()*Math.PI*2,s=(1+Math.random()*5)*f;parts.push({k:'s',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,r:Math.random()*6.28,vr:(Math.random()-.5)*.3,sz:2.5+Math.random()*4.5,c:pick(GOLD),life:0,max:35+Math.random()*40});}loop();}
function loop(){if(!raf)raf=requestAnimationFrame(tick);}
function starPath(s){ctx.beginPath();for(let i=0;i<8;i++){const r2=i%2?s*.3:s,a=i*Math.PI/4;ctx.lineTo(Math.cos(a)*r2,Math.sin(a)*r2);}ctx.closePath();}
function tick(){
  raf=0;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);parts=parts.filter(p=>p.life<p.max);
  for(const p of parts){p.life++;const t=p.life/p.max;ctx.save();
    if(p.k==='p'){p.vx*=.965;p.vy=p.vy*.965+.13;p.sw+=.09;p.x+=p.vx+Math.sin(p.sw)*.9;p.y+=p.vy;p.r+=p.vr;ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.globalAlpha=Math.max(0,1-t*t);ctx.fillStyle=p.c;ctx.beginPath();ctx.ellipse(0,0,p.sz,p.sz*.42*Math.abs(Math.cos(p.sw))+1.2,0,0,Math.PI*2);ctx.fill();}
    else{p.vx*=.93;p.vy=p.vy*.93+.06;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.globalAlpha=Math.max(0,1-t);ctx.fillStyle=p.c;ctx.shadowColor='#FFC94D';ctx.shadowBlur=10;starPath(p.sz*(1-t*.4));ctx.fill();}
    ctx.restore();}
  if(parts.length)loop();
}
function floatText(txt,x,y){const s=document.createElement('span');s.className='float';s.textContent=txt;s.style.left=x+'px';s.style.top=y+'px';document.body.appendChild(s);setTimeout(()=>s.remove(),1100);}
function countTo(el,from,to,dur,onStep){const t0=performance.now();let last=0;const step=now=>{const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=fmt(from+(to-from)*e);if(onStep&&now-last>70&&k<1){last=now;onStep();}if(k<1)requestAnimationFrame(step);};requestAnimationFrame(step);}
let toastT;
(function(){const K='tsp:play',LIM=5400,AGAIN=1800;let st=null;try{st=JSON.parse(sessionStorage.getItem(K));}catch(e){}if(!st||Date.now()-st.last>6e5)st={s:0,last:Date.now(),next:LIM};
function note(min){if(document.getElementById('breakNote'))return;const d=document.createElement('div');d.id='breakNote';d.setAttribute('role','dialog');d.style.cssText='position:fixed;inset:0;z-index:99;display:grid;place-items:center;padding:20px;background:rgba(8,10,18,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)';
const t=min<105?'una hora y media':(min<135?'dos horas':'más de dos horas');
d.innerHTML=`<div style="max-width:360px;width:100%;background:#FFF8EC;color:#2A2118;border-radius:22px;padding:26px 22px 20px;text-align:center;font-family:Nunito,system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.4)"><div style="font-size:44px;line-height:1">⏰</div><h3 style="margin:10px 0 8px;font:900 21px Nunito,system-ui,sans-serif;text-wrap:balance">Ya estuviste jugando ${t} seguida${min<105?'':'s'}</h3><p style="margin:0 0 18px;font:600 15px/1.5 Nunito,system-ui,sans-serif;color:#5A4A3A">Es un buen momento para descansar: tomá agua, estirá las piernas y mirá un rato lejos de la pantalla. Tu avance queda guardado.</p><button data-b="1" style="width:100%;border:0;border-radius:14px;padding:13px;background:#E8913A;color:#fff;font:900 16px Nunito,system-ui,sans-serif;margin-bottom:8px">Me tomo un descanso</button><button data-b="0" style="width:100%;border:1px solid #D9C7AE;border-radius:14px;padding:11px;background:transparent;color:#5A4A3A;font:800 14px Nunito,system-ui,sans-serif">Sigo un rato más</button></div>`;
document.body.appendChild(d);d.querySelectorAll('button').forEach(b=>b.onclick=()=>d.remove());}
function save(){try{sessionStorage.setItem(K,JSON.stringify(st));}catch(e){}}
setInterval(()=>{const n=Date.now();if(document.hidden){if(n-st.last>6e5){st.s=0;st.next=LIM;}return;}const gap=(n-st.last)/1000;if(gap>600){st.s=0;st.next=LIM;}else st.s+=gap;st.last=n;save();if(st.s>=st.next){st.next=st.s+AGAIN;save();note(st.s/60);}},20000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){const n=Date.now();if(n-st.last>6e5){st.s=0;st.next=LIM;}st.last=n;save();}});})();
/* ---------- Narración grabada: narrador, varón y mujer (voces aprobadas, Kokoro es-419) ----------
   Cada texto tiene su MP3 en app/voice/<hash>.mp3 (hash FNV-1a de "voz|texto"); se baja recién cuando hace falta.
   Si un texto no tiene archivo (por ejemplo, porque lleva el nombre del jugador), lo lee la voz del aparato. */
const VO={falta:new Set(),log:[],on:(()=>{try{return localStorage.getItem('tsp:narr')!=='0';}catch(e){return true;}})(),base:(window.ASSET_BASE!==undefined?(window.ASSET_BASE?window.ASSET_BASE+'app/voice/':new URL('./voice/',import.meta.url).href):'https://tsp-assets.galessandrodale-93.workers.dev/app/voice/'),idx:null,el:null,q:[],cur:null,ok:false};
const voH=s=>{let x=0x811c9dc5;for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,0x01000193)>>>0;}return x.toString(16).padStart(8,'0');};
function voIdx(){if(!VO.idx)VO.idx=fetch(new URL('./voice/'+(I18N.LANG!=='es'?I18N.LANG+'/':'')+'index.json',import.meta.url).href).then(r=>r.ok?r.json():[]).then(a=>new Set(a)).catch(()=>new Set());return VO.idx;}
// los celulares solo dejan sonar audio después de un toque: se "abre" un reproductor en el primer toque y se reusa
function voUnlock(e){if(VO.ok||VO.trying)return;VO.trying=true;try{if(!VO.el){VO.el=new Audio();VO.el.preload='auto';}VO.el.src='data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAACAAAA/oAR0dHR0dHR0dHR0dHYmJiYmJiYmJiYmJifHx8fHx8fHx8fHx8fJaWlpaWlpaWlpaWlrGxsbGxsbGxsbGxsbHLy8vLy8vLy8vLy8vl5eXl5eXl5eXl5eXl////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQC1AAAAAAAAAP6yysejgAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsRbAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsSjAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==';const pr=VO.el.play();if(pr)pr.then(()=>{VO.ok=true;VO.trying=false;VO.el.pause();}).catch(()=>{VO.trying=false;});else{VO.ok=true;VO.trying=false;}}catch(er){VO.trying=false;}if(e&&e.type!=='pointerdown'&&!VO.tts){VO.tts=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u);}catch(er){}}voIdx();}
// iOS solo deja arrancar audio en touchend o click: se intenta en cada gesto hasta que la reproducción de prueba funciona
['pointerdown','pointerup','touchend','click','keydown'].forEach(k=>addEventListener(k,voUnlock,{capture:true,passive:true}));
const voDuck=on=>{try{if(window.W3&&W3.AU)W3.AU.narr=on;}catch(e){}};
function voClean(t){t=String(t||'').replace(/\s+/g,' ').trim();const nm=current&&current.name;if(nm&&t.startsWith(nm)){t=t.slice(nm.length).replace(/^[,!¡\s]+/,'');t=t.charAt(0).toUpperCase()+t.slice(1);}return t;}
// vo(texto, voz, {queue, tts:false, onend})
function vo(text,voice,o){o=o||{};if(!text)return;if(I18N.LANG!=='es'){const es=I18N.es(String(text).replace(/\s+/g,' ').trim());if(es)text=es;}const t=voClean(text);if(!t)return;const it={t,v:voice||'narrador',o};if(!VO.on){o.onend&&setTimeout(o.onend,0);return;}
  if(o.queue)VO.q.push(it);else{voStop(true);VO.q=[it];}if(!VO.cur)voNext();}
/* el iPhone no reproduce audio de un servidor que no responde por partes (Range): se baja el MP3 entero y se reproduce desde la memoria */
const VOL=I18N.LANG!=='es'?I18N.LANG+'/':'';const VOB=new Map();async function voSrc(k){if(VOB.has(k))return VOB.get(k);const r=await fetch(VO.base+VOL+k+'.mp3');if(!r.ok)throw new Error('voz '+r.status);const u=URL.createObjectURL(await r.blob());VOB.set(k,u);if(VOB.size>60){const [k0,u0]=VOB.entries().next().value;VOB.delete(k0);try{URL.revokeObjectURL(u0);}catch(e){}}return u;}
/* baja antes las frases que están por sonar, así la voz sale junto con el cartel */
async function voPre(L){if(!VO.on)return;const idx=await voIdx();for(const t of L){const k=voH('narrador|'+voClean(t));if(idx.has(k))try{await voSrc(k);}catch(e){}}}
async function voNext(){const it=VO.q.shift();if(!it){VO.cur=null;voDuck(false);return;}VO.cur=it;const idx=await voIdx();if(VO.cur!==it)return;let k=voH(it.v+'|'+it.t);if(!idx.has(k)){const alt=['narrador','varon','mujer'].map(v=>voH(v+'|'+it.t)).find(x=>idx.has(x));if(alt)k=alt;} /* si falta con esa voz, la misma frase con otra voz grabada antes que quedar muda */voDuck(true);
  const done=()=>{if(VO.cur!==it)return;it.o.onend&&it.o.onend();voNext();};
  if(!idx.has(k)&&idx.size&&VO.falta.size<60)VO.falta.add(it.v+'|'+it.t);
  if(idx.has(k)&&VO.el){let src=VO.base+VOL+k+'.mp3';try{src=await voSrc(k);}catch(e){}if(VO.cur!==it)return;try{VO.el.onended=()=>{VO.log.push('end '+k);done();};VO.el.onerror=()=>{VO.log.push('err '+k);done();};VO.el.src=src;try{VO.el.volume=window.TSP_MIX?TSP_MIX.v('sfx'):1;}catch(e){}VO.log.push('play '+k);const pr=VO.el.play();if(pr)pr.catch(e=>{VO.log.push('rej '+k+' '+(e&&e.name));if(e&&e.name==='AbortError')return;done();});return;}catch(e){}}
  VO.log.push('tts '+it.t.slice(0,30));
  return done();} /* la voz del aparato sonaba rara: ni en Kids ni en Hero se usa, solo las voces grabadas (lo demás queda en el cartel) */
function voSpeak(it,done){try{if(!('speechSynthesis' in window))return done();speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(it.t);u.lang='es-419';try{u.volume=window.TSP_MIX?TSP_MIX.v('sfx'):1;}catch(e){}const vs=speechSynthesis.getVoices().filter(v=>/^es/i.test(v.lang));const want=it.v==='mujer'?/female|mujer|paulina|monica|sabina|helena|laura|elena/i:/male|hombre|jorge|diego|juan|pablo|carlos/i;u.voice=vs.find(v=>want.test(v.name))||vs.find(v=>/419|MX|US|AR/.test(v.lang))||vs[0]||null;u.rate=(it.o&&it.o.rate)||1;u.pitch=(it.o&&it.o.pitch)||1;u.onend=u.onerror=done;speechSynthesis.speak(u);}catch(e){done();}}
function voStop(keep){VO.q=[];const c=VO.cur;VO.cur=null;try{if(VO.el){VO.el.onended=VO.el.onerror=null;VO.el.pause();}}catch(e){}try{if(c)speechSynthesis.cancel();}catch(e){}if(!keep)voDuck(false);}
const voKids=()=>branch==='kids';
function voToggle(){VO.on=!VO.on;try{localStorage.setItem('tsp:narr',VO.on?'1':'0');}catch(e){}if(!VO.on)voStop();voMenu();toast(VO.on?'Narración activada':'Narración apagada');}
function voMenu(){const m=document.querySelector('#menu .menu-in');if(!m)return;
  const add=(a,t)=>{let b=m.querySelector(`[data-a="${a}"]`);if(!b){b=document.createElement('button');b.className='item';b.dataset.a=a;const c=m.querySelector('[data-a="close"]');m.insertBefore(b,c);}b.textContent=t;};
  try{if(window.W3&&W3.qLabel&&W3.state){add('calidad','Calidad gráfica: '+W3.qLabel());add('mundo','Descargar mundo completo');add('fps','Mostrar rendimiento: '+(W3.fpsOn()?'Sí':'No'));if(document.fullscreenEnabled||document.webkitFullscreenEnabled)add('full',(document.fullscreenElement||document.webkitFullscreenElement)?'Salir de pantalla completa':'Pantalla completa');}}catch(e){}let b=m.querySelector('[data-a="narr"]');if(!b){b=document.createElement('button');b.className='item';b.dataset.a='narr';const c=m.querySelector('[data-a="close"]');m.insertBefore(b,c);}b.textContent='Narración: '+(VO.on?'Sí 🔊':'No 🔇');}
const FEMV=/^(María|Elisabet|Ana|Marta|la viuda|una viuda|una vecina|la vecina|Una vecina|María Magdalena|la mujer|una mujer|Una vendedora|Juana|Susana)/i;
function toast(txt,m,nv){if(window.KHA&&KHA.on)return;/* en la apertura no hay avisos */if(!nv)try{vo(txt,'narrador',{queue:1,tts:voKids()});}catch(e){}const t=$('#toast'),lg=String(txt||'').length>70;t.innerHTML=(m?coin(m,28):'')+`<span>${esc(txt)}</span>`+(lg?'<button type="button" class="toast-x" aria-label="Cerrar">✕</button>':'');t.classList.toggle('lg',lg);t.style.paddingLeft=m?'8px':'16px';t.classList.add('on');clearTimeout(toastT);const x=t.querySelector('.toast-x');if(x)x.onclick=e=>{e.stopPropagation();clearTimeout(toastT);t.classList.remove('on');try{voStop();}catch(er){}};toastT=setTimeout(()=>t.classList.remove('on'),Math.min(9000,Math.max(2800,1200+String(txt||'').length*55)));} /* los avisos largos (explicaciones) se pueden cerrar con la ✕ */ /* los avisos largos quedan más tiempo, para que se alcancen a leer */

subscribeMember(st=>{if(onLanding()){renderSession(st);if(!st.loading&&$('#hubView').hidden===false&&!$('#hubView').dataset.nuevo)renderFamily();}});
socialFinish().then(()=>route());
