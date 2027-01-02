// Saca de la escena 3D original (escena3d.js y los .glb) los dibujos que usa la pesca en 2D.  node sprites.mjs <salida>
import fs from 'fs'; import {monta} from './monta.mjs'; import sharp from 'sharp';
const OUT=process.argv[2]||'./out/'; fs.mkdirSync(OUT,{recursive:true});
const W=900,H=700,SS=2, S=+(process.env.S||150); // S: puntos por unidad del mundo en el plano de la barca
const m=await monta({W,H,ss:SS}); const {X,THREE,gl,w,h}=m, {ren,esc,P}=X, info={S};
const DIST=13.2, CY=.55; ren.setClearColor(0x000000,0); esc.background=null;
// cámara igual a la de la portada, con el encuadre agrandado para que una unidad mida S puntos en z=0
const cam=new THREE.PerspectiveCamera(2*Math.atan(H/S/2/DIST)*180/Math.PI,W/H,.1,200); cam.position.set(0,CY+1.15,DIST); cam.lookAt(0,CY+.05,0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
for(let i=0;i<3;i++)X.paso(1/60); X.barca.position.y=-.28; X.barca.rotation.set(0,0,0); X.hemi.intensity=2.1;X.sol.intensity=3.1;X.contra.intensity=1.6;X.frente.intensity=2.2;X.farol.intensity=0;X.llama.visible=false;
const todos=[X.cielo,X.agua,X.fondo,X.barca,X.red,X.soga,...X.ti,X.estrella,X.puntos,X.sandalia.g,...X.saltan.map(s=>s.m),...X.TIPO.map(T=>T.I)];
const solo=(...a)=>todos.forEach(o=>o.visible=a.includes(o));
const lee=()=>{const px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);const n=Buffer.alloc(px.length);for(let y=0;y<h;y++)Buffer.from(px.buffer,y*w*4,w*4).copy(n,(h-1-y)*w*4);return n;};
const pinta=(c=cam)=>{ren.setRenderTarget(null);ren.clear();ren.render(esc,c);return lee();};
const chica=async b=>sharp(b,{raw:{width:w,height:h,channels:4}}).resize(W,H,{kernel:'lanczos3'}).raw().toBuffer();
const caja=(b,c=[1e9,1e9,-1,-1])=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(b[(y*W+x)*4+3]>6){if(x<c[0])c[0]=x;if(y<c[1])c[1]=y;if(x>c[2])c[2]=x;if(y>c[3])c[3]=y;}return c;};
const pr=(x,y,z)=>{const v=new THREE.Vector3(x,y,z).project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H];};
async function hoja(nombre,marcos,ancla,cols,q=82){ // marcos: lista de imágenes W×H; las recorta a la misma caja y las pega en una hoja
  let c; for(const b of marcos)c=caja(b,c); c[0]-=2;c[1]-=2;c[2]+=3;c[3]+=3; const fw=c[2]-c[0],fh=c[3]-c[1],n=marcos.length; cols=cols||n; const filas=Math.ceil(n/cols);
  const comp=[]; for(let i=0;i<n;i++)comp.push({input:await sharp(marcos[i],{raw:{width:W,height:H,channels:4}}).extract({left:Math.max(0,c[0]),top:Math.max(0,c[1]),width:fw,height:fh}).png().toBuffer(),left:(i%cols)*fw,top:Math.floor(i/cols)*fh});
  await sharp({create:{width:fw*cols,height:fh*filas,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(comp).webp({quality:q,alphaQuality:90,effort:6}).toFile(OUT+nombre+'.webp');
  info[nombre]={w:fw,h:fh,n,c:cols,x:+(c[0]-ancla[0]).toFixed(1),y:+(c[1]-ancla[1]).toFixed(1)}; console.log(nombre,fw,fh,n,fs.statSync(OUT+nombre+'.webp').size); }
X.red.traverse(m=>{if(m.material&&m.material.color&&m.material.color.getHexString()==='e8553a')m.material.color.set('#8a5a34');});
const A0=pr(0,-.28,0);
/* barca entera y su lado de adelante (tapa los pies) */
P.hero.o.visible=P.kids.o.visible=false; solo(X.barca); await hoja('barca',[await chica(pinta())],A0);
{ const no=new THREE.Vector3(-.2955,0,.955); ren.clippingPlanes=[new THREE.Plane(no,-.34)]; X.lam.visible=false; await hoja('borda',[await chica(pinta())],A0); ren.clippingPlanes=[]; X.lam.visible=true; }
/* personajes: parados en el lugar 0; en la barca se corren a donde haga falta */
const AN={quieto:['Idle_Loop',0,2.5,20,1],tira:['M_Throw',0,1.44,18,0],sube:['M_Pulling_A_Rope',.3,2.5,18,1],fuerza:['M_Pull_Heavy_Object',0,1.1,12,1],festeja:['M_Cheering',0,2.9,18,1],rie:['M_Laughing',0,1.8,18,0],saluda:['M_Waving',0,.55,9,1],mira:['M_Looking_Around',0,4,18,0]};
info.anim={}; for(const k in AN)info.anim[k]={d:+(AN[k][2]-AN[k][1]).toFixed(2),n:AN[k][3],loop:AN[k][4]};
if(!process.env.SIN_GENTE)for(const r of (process.env.RAMA?[process.env.RAMA]:['kids','hero'])){ const p=P[r]; X.casco.visible=X.lam.visible=false; P.kids.o.visible=r==='kids';P.hero.o.visible=r==='hero'; p.o.position.set(0,r==='kids'?.42:.2,0); p.o.rotation.y=.12; solo(X.barca);
  for(const k in AN){ const [cl,a,b,n]=AN[k]; const M=[]; for(const q in p.A)p.A[q].stop(); const ac=p.A[cl]; ac.reset().setEffectiveWeight(1).play(); 
    for(let i=0;i<n;i++){ ac.time=a+(b-a)*i/n; p.B.pelvis&&0; p.mixTick? p.mixTick():0; X.actualiza(p); M.push(await chica(pinta())); }
    await hoja(r+'-'+k,M,A0,Math.ceil(Math.sqrt(n*1.6)),80); } }
X.casco.visible=X.lam.visible=true;
/* red */
{ X.red.position.set(0,0,0);X.red.rotation.set(0,0,0);X.red.scale.set(1,1,1);X.bolsa.scale.y=.95; solo(X.red); const a=pr(0,0,0); await hoja('red',[await chica(pinta())],a); ren.clippingPlanes=[new THREE.Plane(new THREE.Vector3(0,0,1),0)]; await hoja('red-frente',[await chica(pinta())],a); ren.clippingPlanes=[]; }
/* peces: ocho momentos del coletazo, mirando a la derecha */
const Z0=new THREE.Matrix4().makeScale(0,0,0);
for(const r of []){ X.U.he.value=0; const filas=[]; X.TIPO.forEach((T,i)=>T.m.color.set(r==='hero'?['#a9aeb0','#a88a6c','#a07a78','#e8c27a'][i]:'#fff'));
  for(let k=0;k<4;k++){ const T=X.TIPO[k]; solo(T.I); for(let i=0;i<T.I.count;i++)T.I.setMatrixAt(i,Z0); const d=new THREE.Object3D(); d.position.set(0,1.1,0); d.rotation.set(0,.25,0); d.scale.setScalar(T.s); d.updateMatrix(); T.I.setMatrixAt(0,d.matrix); T.I.instanceMatrix.needsUpdate=true; const M=[]; for(let i=0;i<8;i++){X.U.t.value=i/8*2*Math.PI/11;M.push(await chica(pinta()));} await hoja('pez-'+r+k,M,pr(0,1.1,0),8,84);
    solo(X.sandalia.g); }
}
{ X.sandalia.g.visible=true; X.sandalia.g.position.set(0,1,0); X.sandalia.g.rotation.set(.9,.3,0); solo(X.sandalia.g); await hoja('sandalia',[await chica(pinta())],pr(0,1,0)); }
fs.writeFileSync(OUT+'info.json',JSON.stringify(info)); process.exit(0);
