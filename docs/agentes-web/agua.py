#!/usr/bin/env python3
"""¿Se ve al jugador en el agua? En el Mar de Galilea y el Jordán, a varias honduras, quieto y nadando: cuánto asoma la cabeza sobre el agua.
Uso: python3 docs/agentes-web/agua.py SALIDA kids-flojo hero-flojo   (REPO_JUEGO=/otra/copia mide otra versión)"""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
LUG = [l for l in LUG if l[1] in os.environ.get('AGUA', 'Galilea,Jordán').split(',')]
MEDIR = """(async()=>{const S=__dbg.S(),I=W3._i(),T=I.THREE,W=I.WATER,a=S.av.position,x0=a.x,z0=a.z,out=[],fotos=[];const av=S.av,cara=()=>{const p=new T.Vector3();av.updateMatrixWorld(true);av.userData.h3.bones.Head.getWorldPosition(p);return p.y-W.RL;};
 const H=(x,z)=>S.W.hAt(x,z),busca=h=>{let m=null,e=9;for(let r=3;r<70;r+=1)for(let k=0;k<24;k++){const x=x0+Math.sin(k*.2618)*r,z=z0+Math.cos(k*.2618)*r,q=Math.abs(W.RL-H(x,z)-h);if(q<e){e=q;m=[x,z];}}return h===99?null:e<.12?m:null;},hondo=()=>{let m=null,e=0;for(let r=2;r<60;r+=1)for(let k=0;k<24;k++){const x=x0+Math.sin(k*.2618)*r,z=z0+Math.cos(k*.2618)*r,q=W.RL-H(x,z);if(q>e+.05){e=q;m=[x,z];}}return [m,+e.toFixed(2)];};
 const HO=hondo(),esc0=av.scale.y,ESC=S.hx?[esc0]:[.66,esc0,.75];
 const real=performance.now.bind(performance);let rj=real();performance.now=()=>rj; /* reloj propio: 33 ms por cuadro, así el vaivén del agua se mide entero y sale igual en cada corrida */
 const andar=async(n,mv,p)=>{for(let i=0;i<n;i++){rj+=33;const t=rj;S.last=t-33;if(mv){S.joy.x=0;S.joy.y=-1;}else{S.joy.x=S.joy.y=0;}W3.loop(t);if(mv){a.x=p[0];a.z=p[1];}if(i%8===0)await new Promise(r=>setTimeout(r,4));}};
 for(const E of ESC)for(const h of (E===esc0?[.4,.8,1,1.2,HO[1]]:[1.2,HO[1]]))for(const mv of [0,1]){av.scale.setScalar(E);const p=h===HO[1]?HO[0]:busca(h);if(!p){out.push({h,mv,falta:1});continue;}a.x=p[0];a.z=p[1];S.gy=null;S.swimK=S.swimUp=0;S.stam=1;S.camYaw=0;S.camPitch=.32;S.camDist=S.hx?5:4.4;await andar(90,mv,p);const v=[];for(let i=0;i<30;i++){await andar(3,mv,p);v.push(cara());}
  out.push({h,mv,nada:!!S.swim,min:+Math.min(...v).toFixed(2),max:+Math.max(...v).toFixed(2),ang:+av.rotation.x.toFixed(2),esc:+av.scale.y.toFixed(3)});
  if(E===esc0&&(h===HO[1]||h===1)){S.renderer.render=window.__R;const t=performance.now();S.last=t-33;W3.loop(t);const c=document.createElement('canvas'),g=S.renderer.domElement;c.width=844;c.height=390;c.getContext('2d').drawImage(g,0,0,844,390);fotos.push([(h===HO[1]?'hondo':h)+(mv?'-nada':'-quieto'),c.toDataURL('image/jpeg',.85)]);S.renderer.render=function(){};}}
 av.scale.setScalar(esc0);S.joy.x=S.joy.y=0;a.x=x0;a.z=z0;S.gy=null;performance.now=real;return {agua:out,fotos,cuadros:0,dibujos:0,triangulos:0,texturas:0,msCodigo:0,msPeor:0,memMB:0,nivel:0,liviano:0,ahorro:0};})()"""
async def solo():
    import base64
    os.makedirs(sys.argv[1], exist_ok=True)
    async with async_playwright() as p:
        for c in sys.argv[2:]:
            await una(p, c, sys.argv[1]); f = os.path.join(sys.argv[1], c + '.json'); d = json.load(open(f, encoding='utf-8'))
            for l, r in d['lugares'].items():
                for n, u in r.pop('fotos'): open(os.path.join(sys.argv[1], f'{c}-{l}-{n}.jpg'), 'wb').write(base64.b64decode(u.split(',')[1]))
                for o in r['agua']: print(c, l, o)
            json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
asyncio.run(solo())
