// La entrada: un púlpito, un rayo de luz y una sola línea dorada que es la voz, y al bajar se vuelve pluma, lápiz, tecla y fuego
const escena=n=>`<div class="esc" aria-hidden="true"><div class="pz cp" data-p="8"><img src="/predicar/img/f-pulpito.webp" alt=""></div><div class="ray" style="opacity:${.45+n*.14}"></div><div class="vel"></div><canvas data-n="${n}"></canvas></div>`;
let VF=0,VX=.5,VY=.5;const late=e=>{VF=Math.min(1,VF+(e.type==='pointerdown'?.7:.05));VX=e.clientX/innerWidth;VY=e.clientY/innerHeight};
// cada dibujo entra por la izquierda y sale por la derecha, sin levantar la mano (200 x 200)
const TRZ=['M34 176C46 176 48 160 56 162S62 180 74 172L94 134C76 106 88 50 160 14 166 66 146 116 106 130L94 134 148 44 94 134 78 172C92 182 112 176 130 176H166',
'M34 176H56L64 142 140 34C147 25 173 43 167 53L156 69 129 50 156 69 88 160 56 176 64 142 88 160 56 176H166',
'M34 176H46C34 176 28 170 28 158V54C28 40 36 32 50 32H150C164 32 172 40 172 54V158C172 170 166 176 154 176H46L62 142C56 142 54 138 54 132V62C54 54 58 50 66 50H134C142 50 146 54 146 62V132C146 138 144 142 138 142H62 138L154 176H166',
'M34 176H76C40 156 40 112 68 88 86 72 92 50 84 16 122 38 138 70 128 98 138 94 142 84 142 74 170 108 166 156 124 176 142 152 132 128 108 108 110 134 80 142 88 176H166'];
const NP=220,LL=30;let PTS=null;
const puntos=()=>PTS??=TRZ.map(d=>{const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);const L=p.getTotalLength();return Array.from({length:NP+1},(_,i)=>{const q=p.getPointAtLength(L*i/NP);return[q.x-100,q.y-100]})});
const sua=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
const POL=n=>Array.from({length:n},()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.3+.4,v:Math.random()*.012+.004,f:Math.random()*6}));
const quietud=matchMedia('(prefers-reduced-motion:reduce)').matches;
// dibuja la línea en un lienzo. b: 0 la voz, 1 pluma, 2 lápiz, 3 tecla, 4 y 5 fuego
function linea(c,t,b,n,PL,F){const g=c.getContext('2d'),vh=c.clientHeight,w=c.clientWidth,T=NP+2*LL,r=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(w*r)||c.height!==Math.round(vh*r)){c.width=Math.round(w*r);c.height=Math.round(vh*r)}g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,vh);
for(const p of PL){const y=(p.y+t*p.v)%1,x=p.x+Math.sin(t*.25+p.f)*.02;g.globalAlpha=(.25+.35*Math.sin(t*.8+p.f)**2)*Math.max(0,1-Math.abs(x-y*.7-.12)*2.2);g.fillStyle='#ffe2a8';g.beginPath();g.arc(x*Math.min(w,vh),y*vh*.66,p.r+VF*.5,0,7);g.fill()}g.globalAlpha=1;
const i=Math.min(4,Math.floor(b)),f=b>=4?0:sua((b-i-.1)/.8),A=Math.min(w,vh*.95),x0=(w-A)/2,m=vh*(F?.5:.566),re=.75+.25*Math.sin(t*.9),s=Math.min(w*.66,vh*.36)/200,cy=vh*.385;
const ola=(k,j)=>{const u=j/T,en=Math.sin(Math.PI*u)**1.6,X=x0+u*A,to=VF*Math.exp(-((X/w-VX)**2)/.02)*22,a=(9+n*4)*en*re+to*en;return[X,m+a*(1-k*.32)*(Math.sin(u*19-t*1.7+k*.22)*.6+Math.sin(u*43-t*2.6+k*.1)*.4)]};
const fig=(z,j)=>{const P=F[z];if(j<LL){const a=P[0];return[(w/2+a[0]*s)*j/LL,cy+a[1]*s]}if(j>=LL+NP){const a=P[NP],e=(j-LL-NP)/LL,X=w/2+a[0]*s;return[X+(w-X)*e,cy+a[1]*s]}const a=P[j-LL],fl=z===3?Math.sin(t*3+a[1]*.06)*(76-a[1])*.022:0;return[w/2+(a[0]+fl)*s,cy+a[1]*s]};
const vive=i===0?1-f:0;for(let k=vive>.02?4:0;k>=0;k--){g.beginPath();for(let j=0;j<=T;j++){let p=i===0?ola(k,j):fig(i-1,j);if(f>0&&i<4){const z=fig(i,j);p=[p[0]+(z[0]-p[0])*f,p[1]+(z[1]-p[1])*f]}
if(i>0||f>0){const d=Math.hypot(p[0]-VX*w,p[1]-VY*vh);p[1]+=VF*9*Math.exp(-d*d/5200)*Math.sin(d*.12-t*9)}j?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}
const L=g.createLinearGradient(vive*x0,0,w-vive*x0,0),al=k?(.42-k*.06)*vive:.95;[[0,0],[.22,al],[.78,al],[1,0]].forEach(o=>L.addColorStop(o[0],`rgba(246,216,155,${o[1]})`));g.lineWidth=k?1:2.3;g.lineJoin=g.lineCap='round';g.strokeStyle=L;g.shadowColor='rgba(255,205,120,.8)';g.shadowBlur=k?0:11;g.stroke()}g.shadowBlur=0;
const le=F?sua(1-Math.abs(b-3)/.42):0;if(le>.02){g.globalAlpha=le;g.fillStyle='#f0d59b';g.font=`500 ${s*66}px "Cormorant Garamond",Georgia,serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('A',w/2,cy-2*s);g.globalAlpha=1}VF*=.965}
const seve=c=>{const k=c.getBoundingClientRect();return k.bottom>0&&k.top<innerHeight};
function onda(){const c=document.querySelector('.po canvas');if(!c||c.on)return;c.on=1;const n=+c.dataset.n,P=POL(46),d=ms=>{if(!c.isConnected)return;if(!quietud)requestAnimationFrame(d);if(seve(c))linea(c,ms/1000,0,n,P,null)};d(1200)}
// el video: arranca solo cuando llega a la pantalla y se queda en el fuego
let VT=0;const TPO=[[.3,.7,.95],[0,.65,.85],[0,.65,1.25],[0,.8,0]],FINV=TPO.reduce((a,x)=>a+x[0]+x[1]+x[2],0);
const momento=(t,T=TPO)=>{let b=0;for(const[e,p,q]of T){if(t<e)return b;t-=e;if(t<p)return b+t/p;t-=p;b++;if(t<q)return b;t-=q}return 4};
function video(){const s=document.querySelector('.vdo'),c=s?.querySelector('canvas');if(!c||c.on)return;c.on=1;const F=puntos(),P=POL(46),bt=[...s.querySelectorAll('.bt')];if(quietud){linea(c,1,4,0,P,F);return}let u=0;
const d=ms=>{if(!c.isConnected)return;requestAnimationFrame(d);const dt=Math.min(.05,(ms-u)/1000);u=ms;const k=s.getBoundingClientRect();if(k.bottom<0||k.top>innerHeight)return;if(k.top<innerHeight*.6&&k.bottom>innerHeight*.45)VT+=dt;const b=momento(VT);
bt.forEach((e,i)=>{const x=b-(i+1),o=i===3&&x>=0?1:sua(1-(Math.abs(x)-.16)/.34);e.style.opacity=o;e.style.transform=`translateY(${-x*90}px) scale(${1-Math.min(.2,Math.abs(x)*.4)})`});const lle=Math.min(4,Math.floor(b));
const pa=b-Math.floor(b),gol=b<4&&pa>0?Math.sin(pa*Math.PI):0;c.style.transform=`scale(${1+gol*.13}) rotate(${gol*(lle%2?-3:3)}deg)`;s.style.setProperty('--ca',sua((b-3)/1));
linea(c,ms/1000,b,0,P,F);};requestAnimationFrame(d)}
// lo que se mueve al bajar: el avance, los caminos y la solapa
function baje(){const h=document.getElementById('hlo'),de=document.documentElement,y=scrollY,on=document.querySelector('.po,.flu,.apv');h.style.transform=`scaleX(${!on||y<9?0:y/Math.max(1,de.scrollHeight-innerHeight)})`;document.getElementById('nav')?.classList.toggle('sol0',y>40);document.querySelector('.sol.ch')?.classList.toggle('of',y>innerHeight*.3);document.querySelectorAll('.hil').forEach(x=>{const k=x.getBoundingClientRect();x.querySelector('.h1').style.strokeDashoffset=quietud?0:1-Math.max(0,Math.min(1,(innerHeight*.72-k.top)/k.height))})}
addEventListener('scroll',baje,{passive:true});
// lo que aparece al bajar
function aparece(){if(matchMedia('(prefers-reduced-motion:reduce)').matches||!window.IntersectionObserver)return;const o=new IntersectionObserver(L=>L.forEach(x=>{if(x.isIntersecting||x.boundingClientRect.top<0){x.target.classList.remove('no');o.unobserve(x.target)}}),{rootMargin:'0px 0px -12% 0px'});document.querySelectorAll('#app .rv').forEach(e=>{if(e.getBoundingClientRect().top>innerHeight*.9){e.classList.add('no');o.observe(e)}})}
