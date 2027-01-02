globalThis.ProgressEvent=class{constructor(t,o){Object.assign(this,o);}};
import fs from 'fs'; import {createRequire} from 'module'; import { createCanvas, loadImage, ImageData as ID } from '@napi-rs/canvas';
const req=createRequire(import.meta.url), crearGL=req('gl');
export const BASE=process.env.PESCA||'/home/claude/juego/tools/pesca/';
export async function monta({W=390,H=844,K=1,ss=1}={}){
  const THREE0=await import('three'); THREE0.ShaderChunk.skinning_pars_vertex=`#ifdef USE_SKINNING
uniform mat4 bindMatrix;uniform mat4 bindMatrixInverse;uniform highp sampler2D boneTexture;
mat4 getBoneMatrix(const in float i){float S=BSZ.;float j=i*4.;float x=mod(j,S);float y=floor(j/S);float d=1./S;y=d*(y+.5);return mat4(texture2D(boneTexture,vec2(d*(x+.5),y)),texture2D(boneTexture,vec2(d*(x+1.5),y)),texture2D(boneTexture,vec2(d*(x+2.5),y)),texture2D(boneTexture,vec2(d*(x+3.5),y)));}
#endif`.replace('BSZ',String(process.env.BSZ||20)); const THREE={...THREE0};
  globalThis.self=globalThis; globalThis.window=globalThis; globalThis.ImageData=globalThis.ImageData||ID; globalThis.__THREE=THREE;
  globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h);}};
  globalThis.HTMLCanvasElement=globalThis.HTMLCanvasElement||class{}; 
  const aDatos=async (buf,flip)=>{const im=await loadImage(Buffer.from(buf)),pot=v=>2**Math.round(Math.log2(v)),c=createCanvas(pot(im.width),pot(im.height)),x=c.getContext('2d');if(flip){x.translate(0,c.height);x.scale(1,-1);}x.drawImage(im,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height);return {width:c.width,height:c.height,data:new Uint8Array(d.data.buffer.slice(0))};};
  const fetch0=globalThis.fetch; globalThis.fetch=async u=>{u=String(u.url||u); if(u.startsWith('blob:'))return fetch0(u); const b=fs.readFileSync(u.replace('file://',''));return new Response(b,{status:200});};
  globalThis.createImageBitmap=async (b,o={})=>aDatos(await b.arrayBuffer(),o.imageOrientation==='flipY');
  globalThis.Request=globalThis.Request; 
  // el cargador de three usa URL absolutas
  const w=Math.round(W*ss),h=Math.round(H*ss); let gl=crearGL(w,h,{preserveDrawingBuffer:true,antialias:false});
  THREE.WebGLRenderer=class extends THREE0.WebGLRenderer{constructor(p){const cv={width:w,height:h,style:{},addEventListener(){},removeEventListener(){},getContext:()=>gl};super({...p,canvas:cv,context:gl,antialias:false});}};
  // las texturas de lienzo se pasan a datos
  const CT=THREE0.CanvasTexture; THREE.CanvasTexture=class extends CT{constructor(c){super(c);if(!c)return;const x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height);const n=new Uint8Array(d.data.length),w4=c.width*4;for(let y=0;y<c.height;y++)n.set(d.data.subarray(y*w4,y*w4+w4),(c.height-1-y)*w4);this.image={width:c.width,height:c.height,data:n};this.flipY=false;}};
  const IL=THREE0.ImageBitmapLoader; THREE.ImageBitmapLoader=class{constructor(m){this.manager=m;this.isImageBitmapLoader=true;}setOptions(){return this;}setCrossOrigin(){return this;}setPath(){return this;}setRequestHeader(){return this;}load(u,ok,_,mal){fetch(u).then(r=>r.arrayBuffer()).then(b=>aDatos(b,false)).then(ok,e=>{console.log('tex',String(e&&e.stack).slice(0,300));mal&&mal(e);});}};
  const gltf=await import('/home/claude/w/gl/gltf.mjs');
  let s=fs.readFileSync(BASE+'escena.js','utf8'); s=s.replace("const Q = { o, B, A, kid,","const Q = { o, B, A, kid, actualiza() { mix.update(0); if (kid) { ['thigh_l', 'thigh_r', 'upperarm_l', 'upperarm_r'].forEach(n => B[n] && B[n].scale.setScalar(.9)); B.Head && B.Head.scale.setScalar(1.22); if (B.pelvis) B.pelvis.position.y -= .083; } },"); s=s.replace("mide(); portada(); ren.compile(esc, cam); pide(cuadro); pm({ q: 'vivo' });","o.expone({actualiza:p=>{p.actualiza();},THREE,ren,esc,cam,barca,casco,lam,llama,farol,hemi,sol,contra,frente,cielo,agua,fondo,P,peces,TIPO,red,bolsa,aro,soga,ti,estrella,U,puntos,sandalia,saltan,paso,mide,portada,empieza,mueve:(a,b)=>{},st:()=>({M,camY,carga,noche}),pon:(k,v)=>eval(k+'=v')});mide();portada();").replace('sol.castShadow = true; sol.shadow','sol.castShadow = true; sol.shadow');
  fs.writeFileSync('/home/claude/w/gl/_esc'+process.pid+'.mjs',s); const E=await import('/home/claude/w/gl/_esc'+process.pid+'.mjs'); let X=null; const msgs=[];
  const habla=await E.escena({THREE,GLTFLoader:gltf.GLTFLoader,base:'file://'+BASE,lienzo:{},w:W,h:H,dpr:ss*1.0,flojo:false,expone:x=>{X=x;}},m=>msgs.push(m));
  X.ren.setPixelRatio(1); X.ren.setSize(w,h,false); 
  const foto=async(f,{alfa=false,rec=null,out=1}={})=>{const px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);const n=Buffer.alloc(px.length);for(let y=0;y<h;y++)Buffer.from(px.buffer,y*w*4,w*4).copy(n,(h-1-y)*w*4);const sharp=(await import('sharp')).default;let q=sharp(n,{raw:{width:w,height:h,channels:4}});if(!alfa)q=q.removeAlpha();if(ss!==out)q=q.resize(Math.round(W*out),Math.round(H*out),{kernel:'lanczos3'});await q.png().toFile(f);};
  return {X,habla,foto,msgs,gl,w,h,THREE};
}
