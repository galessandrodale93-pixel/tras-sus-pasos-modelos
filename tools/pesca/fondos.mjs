// Hornea cielo, lago y agua de abajo con los mismos shaders de la escena original, y las manos de cada cuadro.  node fondos.mjs <salida>
import fs from 'fs'; import {monta} from './monta.mjs'; import sharp from 'sharp';
const OUT=process.argv[2]||'./fon/'; fs.mkdirSync(OUT,{recursive:true});
const W=2048,H=2048; const m=await monta({W,H,ss:1}); const {X,THREE,gl,w,h}=m,{ren,esc,P,U}=X, info={};
for(let i=0;i<3;i++)X.paso(1/60); X.barca.position.y=-.28; X.barca.rotation.set(0,0,0);
const todos=[X.cielo,X.agua,X.fondo,X.barca,X.red,X.soga,...X.ti,X.estrella,X.puntos,X.sandalia.g,...X.saltan.map(s=>s.m),...X.TIPO.map(T=>T.I)];
const solo=(...a)=>todos.forEach(o=>o.visible=a.includes(o));
const lee=(cw,ch)=>{const px=new Uint8Array(cw*ch*4);gl.readPixels(0,0,cw,ch,gl.RGBA,gl.UNSIGNED_BYTE,px);const n=Buffer.alloc(px.length);for(let y=0;y<ch;y++)Buffer.from(px.buffer,y*cw*4,cw*4).copy(n,(ch-1-y)*cw*4);return n;};
async function foto(n,cam,cw,ch,q=80){ren.setViewport(0,0,cw,ch);ren.setScissor(0,0,cw,ch);ren.setScissorTest(true);ren.clear();ren.render(esc,cam);await sharp(lee(cw,ch),{raw:{width:cw,height:ch,channels:4}}).removeAlpha().jpeg({quality:q,mozjpeg:true}).toFile(OUT+n+'.jpg');console.log(n,fs.statSync(OUT+n+'.jpg').size);}
ren.setPixelRatio(1); U.ray.value=0; U.t.value=3;
// cielo: el plano entero (x ±38.75, y -.4 a 53.6 en z -42)
{const c=new THREE.OrthographicCamera(-38.75,38.75,53.6,-.4,.1,200);c.position.set(0,0,0);c.updateMatrixWorld();solo(X.cielo);U.n.value=0;await foto('cielo',c,1024,714,78);U.n.value=1;await foto('cielo-noche',c,1024,714,80);}
// lago de arriba: lo que se ve entre el horizonte y el corte, con la cámara de la portada
{const DIST=13.2,CY=.55,pit=Math.atan(1.1/DIST);const c=new THREE.PerspectiveCamera(38,1,.1,200);c.position.set(0,CY+1.15,DIST);c.lookAt(0,CY+.05,0);c.updateMatrixWorld();
 const pr=(x,y,z)=>{const v=new THREE.Vector3(x,y,z).applyMatrix4(c.matrixWorldInverse);return [v.x/-v.z,v.y/-v.z];}; const a=pr(0,0,-44)[1],b=pr(0,0,1.75)[1]-.006; info.agua={arr:+a.toFixed(4),aba:+b.toFixed(4),lado:.8};
 c.projectionMatrix.makePerspective(-.08,.08,a*.1,b*.1,.1,200);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();solo(X.agua);U.n.value=0;U.he.value=0;await foto('lago-kids',c,1800,150,82);U.he.value=1;await foto('lago-hero',c,1800,150,82);U.n.value=1;await foto('lago-noche',c,1800,150,82);}
// abajo del agua
{const c=new THREE.OrthographicCamera(-9,9,0,-32,.1,50);c.position.set(0,0,10);c.updateMatrixWorld();solo(X.fondo);U.n.value=0;U.he.value=0;await foto('abajo-kids',c,576,1024,80);U.he.value=1;await foto('abajo-hero',c,576,1024,80);}
// manos
{const S=150,VH=700,cam=new THREE.PerspectiveCamera(2*Math.atan(VH/S/2/13.2)*180/Math.PI,900/VH,.1,200);cam.position.set(0,1.7,13.2);cam.lookAt(0,.6,0);cam.updateMatrixWorld();cam.updateProjectionMatrix();const pr=v=>{v=v.clone().project(cam);return [(v.x+1)*450,(1-v.y)*VH/2];};const A0=pr(new THREE.Vector3(0,-.28,0));
 const AN={quieto:['Idle_Loop',0,2.5,20],tira:['M_Throw',0,1.44,18],sube:['M_Pulling_A_Rope',.3,2.5,18],fuerza:['M_Pull_Heavy_Object',0,1.1,12],festeja:['M_Cheering',0,2.9,18],rie:['M_Laughing',0,1.8,18],saluda:['M_Waving',0,.55,9],mira:['M_Looking_Around',0,4,18]};info.mano={};solo(X.barca);
 for(const r of ['kids','hero']){const p=P[r];p.o.visible=true;p.o.position.set(0,r==='kids'?.42:.2,0);p.o.rotation.y=.12;for(const k in AN){const [cl,a,b,n]=AN[k];for(const q in p.A)p.A[q].stop();const ac=p.A[cl];ac.reset().setEffectiveWeight(1).play();const L=[];for(let i=0;i<n;i++){ac.time=a+(b-a)*i/n;X.actualiza(p);esc.updateMatrixWorld(true);const v=new THREE.Vector3();p.B.hand_r.getWorldPosition(v);const q=pr(v);L.push(Math.round(q[0]-A0[0]),Math.round(q[1]-A0[1]));}info.mano[r+'-'+k]=L;}}}
fs.writeFileSync(OUT+'info.json',JSON.stringify(info));console.log(JSON.stringify(info).slice(0,400));process.exit(0);
