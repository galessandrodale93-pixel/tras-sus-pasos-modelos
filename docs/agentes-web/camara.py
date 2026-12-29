#!/usr/bin/env python3
"""¿Se ve al personaje cuando la cámara queda contra un muro? Belén e Inicio, 12 rumbos: cabeza y cintura dentro del 90 % central de la pantalla,
y caminando, cuánto gira la mira entre dos cuadros. Uso: python3 docs/agentes-web/camara.py SALIDA hero-flojo kids-flojo hero-pc kids-pc"""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
DBG = DBG + ', cine, cineEnd'
LUG = [l for l in LUG if l[1] in ('Inicio', 'Belén')]
MEDIR = """(async()=>{const S=__dbg.S(),T=W3._i().THREE,a=S.av.position,x0=a.x,z0=a.z,C=S.camera,B=S.av.userData.h3.bones,out=[],camina=[],fotos=[];const real=performance.now.bind(performance);let rj=real();performance.now=()=>rj;const raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0; /* sin esto el juego sumaba cuadros propios en el medio y cada tanto el paso era doble */
 const cuadros=async(n,f)=>{for(let i=0;i<n;i++){rj+=33;S.last=rj-33;W3.loop(rj);f&&f();if(i%10===0)await new Promise(r=>setTimeout(r,3));}},pon=y=>{a.x=x0;a.z=z0;S.gy=null;S.walking=null;S.yaw=y;S.camYaw=0;S.av.rotation.y=y;S.camPitch=.32;S.camDist=S.hx?5:4.4;S.camOk=0;S.joy.x=S.joy.y=0;},
 ndc=b=>{const p=new T.Vector3();S.av.updateMatrixWorld(true);b.getWorldPosition(p);C.updateMatrixWorld(true);p.project(C);return [+p.x.toFixed(3),+p.y.toFixed(3),p.z<1];},dentro=p=>p[2]&&Math.abs(p[0])<.9&&Math.abs(p[1])<.9;
 for(let r=0;r<12;r++){pon(r*Math.PI/6);await cuadros(60);const h=ndc(B.Head),c=ndc(B.pelvis);out.push({rumbo:r*30,dist:+Math.hypot(C.position.x-a.x,C.position.z-a.z).toFixed(2),cabeza:h,cintura:c,ok:dentro(h)&&dentro(c),mira:C.quaternion.toArray().map(v=>+v.toFixed(5)),q:S.camQ});
  if(r%3===0){S.renderer.render=window.__R;rj+=33;S.last=rj-33;W3.loop(rj);const k=document.createElement('canvas'),g=S.renderer.domElement;k.width=844;k.height=Math.round(844*g.height/g.width);k.getContext('2d').drawImage(g,0,0,k.width,k.height);fotos.push(['r'+r*30,k.toDataURL('image/jpeg',.85)]);S.renderer.render=function(){};}}
 for(let r=0;r<12;r+=2){pon(r*Math.PI/6);await cuadros(40);let ant=null,mx=0,sale=0;await cuadros(120,()=>{S.joy.x=.25;S.joy.y=-1;const q=C.quaternion.clone();if(ant)mx=Math.max(mx,ant.angleTo(q)*57.3);ant=q;if(!dentro(ndc(B.Head)))sale++;});camina.push({rumbo:r*30,giro:+mx.toFixed(2),fuera:sale});}
 /* escenas (Hero): el mayor salto de la cámara entre dos cuadros al entrar y al salir, contra el muro */
 let escena=null;if(S.hx){pon(Math.PI/6);await cuadros(60);let ap=null,aq=null;const M={entra:[0,0],sale:[0,0]};const mide=k=>()=>{const p=C.position.clone(),q=C.quaternion.clone();if(ap){M[k][0]=Math.max(M[k][0],p.distanceTo(ap));M[k][1]=Math.max(M[k][1],aq.angleTo(q)*57.3);}ap=p;aq=q;};mide('entra')();const hay=__dbg.cine({cast:{},steps:[{who:'nar',t:'Prueba'}]});await cuadros(80,mide('entra'));__dbg.cineEnd();await cuadros(90,mide('sale'));escena={hay,entra:M.entra.map(v=>+v.toFixed(2)),sale:M.sale.map(v=>+v.toFixed(2)),cabeza:dentro(ndc(B.Head))};}
 pon(0);performance.now=real;window.requestAnimationFrame=raf;raf(W3.loop);return {escena,camara:out,camina,fotos,cuadros:0,dibujos:0,triangulos:0,texturas:0,msCodigo:0,msPeor:0,memMB:0,nivel:0,liviano:0,ahorro:0};})()"""
async def solo():
    import base64
    os.makedirs(sys.argv[1], exist_ok=True)
    async with async_playwright() as p:
        for c in sys.argv[2:]:
            await una(p, c, sys.argv[1]); f = os.path.join(sys.argv[1], c + '.json'); d = json.load(open(f, encoding='utf-8'))
            for l, r in d['lugares'].items():
                for n, u in r.pop('fotos'): open(os.path.join(sys.argv[1], f'{c}-{l}-{n}.jpg'), 'wb').write(base64.b64decode(u.split(',')[1]))
                print('=>', c, l, 'se ve', sum(o['ok'] for o in r['camara']), 'de 12 · fuera:', [(o['rumbo'], o['dist'], o['cabeza'][1], o['cintura'][1]) for o in r['camara'] if not o['ok']], '· caminando', [(o['giro'], o['fuera']) for o in r['camina']], '· escena (metros, grados)', r['escena'], flush=True)
            json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
asyncio.run(solo())
