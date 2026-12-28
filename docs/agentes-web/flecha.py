#!/usr/bin/env python3
"""¿La flecha del piso queda entera sobre el suelo? 5 lugares, 8 rumbos, 9 puntos de la flecha contra la altura del suelo, y si tiembla al caminar.
Uso: python3 docs/agentes-web/flecha.py SALIDA kids-flojo [...]   (REPO_JUEGO=/otra/copia mide otra versión)"""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
DBG = DBG + ', groundAt, wpTick, wpSync'
LUG = [l for l in LUG if l[1] in ('Inicio', 'Belén', 'Getsemaní', 'Gólgota', 'Jordán')]
MEDIR = """(async()=>{const S=__dbg.S(),I=W3._i(),T=I.THREE,a=S.av.position,x0=a.x,z0=a.z,out=[];S.renderer.render=function(){};const Z=[[0,1.35],[.8,.17],[-.8,.17],[.3,.15],[-.3,.15],[.3,-.88],[-.3,-.88],[0,.6],[0,-.3]];
 const suelo=()=>{S.gy=a.y=__dbg.groundAt(a.x,a.z,S.gy);},cuadros=n=>{for(let i=0;i<n;i++){suelo();__dbg.wpTick(performance.now()/1000);}};const pon=(x,z)=>{a.x=x;a.z=z;S.gy=null;suelo();}; /* solo la flecha: el juego entero tardaba 3 minutos por lugar */
 for(let r=0;r<8;r++){const an=r*Math.PI/4;pon(x0,z0);S.wp={x:x0+Math.sin(an)*60,z:z0+Math.cos(an)*60,name:'Prueba'};__dbg.wpSync();cuadros(24);await new Promise(q=>setTimeout(q,5));const o=S.wpArrow;o.visible=true;o.updateMatrixWorld(true);const m=o.children[0].matrixWorld,h=[];
  for(const [l,f] of Z){const p=new T.Vector3(l/1.5,0,f/1.5).applyMatrix4(m);h.push(+(p.y-Math.max(I.WATER.RL,__dbg.groundAt(p.x,p.z,S.gy))).toFixed(3));}
  const nor=()=>new T.Vector3(0,1,0).applyQuaternion(o.quaternion),incl=+(nor().angleTo(new T.Vector3(0,1,0))*57.3).toFixed(1);let salto=0,prev=nor();const agua=S.gy<I.WATER.RL-.1;for(let i=0;i<24;i++){a.x+=Math.sin(an)*.13;a.z+=Math.cos(an)*.13;cuadros(1);const q=nor();salto=Math.max(salto,q.angleTo(prev)*57.3);prev=q;}
  out.push({rumbo:r*45,min:Math.min(...h),max:Math.max(...h),incl,agua,salto:+salto.toFixed(1)});}
 pon(x0,z0);const an=S.yaw+S.camYaw;S.wp={x:x0+Math.sin(an)*60,z:z0+Math.cos(an)*60,name:'Prueba'};__dbg.wpSync();cuadros(24);S.renderer.render=window.__R;const t=performance.now();S.last=t-33;W3.loop(t);
 S.renderer.render=function(){};const mal=out.filter(o=>o.min<.02);return {flecha:out,enterradas:mal.length,cuadros:0,dibujos:0,triangulos:0,texturas:0,msCodigo:0,msPeor:0,memMB:0,nivel:0,liviano:0,ahorro:0};})()"""
async def solo():
    os.makedirs(sys.argv[1], exist_ok=True)
    async with async_playwright() as p:
        for c in sys.argv[2:]:
            await una(p, c, sys.argv[1]); d = json.load(open(os.path.join(sys.argv[1], c + '.json'), encoding='utf-8'))
            for l, r in d['lugares'].items(): print(c, l, 'enterradas', r['enterradas'], 'de 8 · flota hasta', max(o['max'] for o in r['flecha']), '· inclinación', min(o['incl'] for o in r['flecha']), max(o['incl'] for o in r['flecha']), '· salto', max(o['salto'] for o in r['flecha']), '· en agua', sum(o['agua'] for o in r['flecha']))
asyncio.run(solo())
