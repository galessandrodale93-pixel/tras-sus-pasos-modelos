// foto quieta del lago (dib/foto-alta.jpg y foto-ancha.jpg): lo primero que se ve, igual al cuadro que dibuja escena.js
import {createCanvas,loadImage} from '@napi-rs/canvas'; import fs from 'fs'; import sharp from 'sharp';
const B=process.env.APP||'/home/claude/juego/app/pesca/'; globalThis.self=globalThis;globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h);}};globalThis.fetch=async u=>({ok:true,blob:async()=>fs.readFileSync(u)});globalThis.createImageBitmap=async b=>loadImage(b);globalThis.requestAnimationFrame=f=>{};
const R=Math.random;Math.random=()=>.999;const {escena}=await import(B+'escena.js');
for(const [n,w,h] of [['foto-alta',870,1160],['foto-ancha',1500,680]]){const c=createCanvas(w,h);await escena({lienzo:c,w,h,dpr:1,base:B,worker:true,foto:true},()=>{});await sharp(c.toBuffer('image/png')).jpeg({quality:78,mozjpeg:true}).toFile(B+'dib/'+n+'.jpg');console.log(n,fs.statSync(B+'dib/'+n+'.jpg').size);}
process.exit(0);
