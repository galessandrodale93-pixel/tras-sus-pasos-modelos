#!/usr/bin/env python3
"""«Seguí la luz»: ¿la luz del destino es la que más se ve? Jugador nuevo de verdad, cámara inicial, celular acostado.
Uso: python3 docs/agentes-web/luz.py SALIDA hero kids   (REPO_JUEGO=/otra/copia prueba otra versión)
Dibuja el mismo cuadro con y sin cada haz: cuenta los píxeles que cambian 10 o más de 255 y la suma del cambio, sin lo que tapan los carteles ni los píxeles que cambian solos de un cuadro a otro.
Después, a 5 m del destino, el ancho del haz. En Hero, además, pisa el pedernal antes y después de la primera parada. PC=1 en computadora."""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
HAZ = """(()=>{const S=__dbg.S(),R=S.renderer,gl=R.getContext(),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,kx=W/innerWidth,ky=H/innerHeight;
 const foto=()=>{window.__R.call(R,S.scene,S.camera);const b=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,b);return b;};
 const tapa=new Uint8Array(W*H);document.querySelectorAll('.v3surv .sv-btn,.v3kalb,.v3kbld,#v3acts>button,.v3fan .fan-tg,.v3cam,#v3joy,.v3joy,#v3obj,.v3comp,.v3mapbtn,.v3baghud,#v3crest,.v3crest,.v3mis,#toast.on,.v3pista.on,.v3say.on,.v3hint.on,.v3seas,.v3cal,#v3wp').forEach(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();if(e.hidden||s.display==='none'||+s.opacity<.05||r.width<2)return;for(let y=Math.max(0,Math.floor(r.top));y<Math.min(innerHeight,r.bottom);y++)for(let x=Math.max(0,Math.floor(r.left));x<Math.min(innerWidth,r.right);x++){const X0=Math.floor(x*kx),X1=Math.ceil((x+1)*kx),Y0=Math.floor(y*ky),Y1=Math.ceil((y+1)*ky);for(let Y=Y0;Y<Y1&&Y<H;Y++)for(let X=X0;X<X1&&X<W;X++)tapa[(H-1-Y)*W+X]=1;}});
 S.scene.updateMatrixWorld(true);const L=[];S.scene.traverseVisible(o=>{if(o.isMesh&&o.geometry.type==='CylinderGeometry'&&o.material.transparent&&!o.material.depthWrite&&o.geometry.parameters.height>=3)L.push(o);});
 const A=foto(),out=[];let ruido=0;for(let k=0;k<3;k++){const C=foto();for(let i=0;i<W*H;i++)if(!tapa[i]&&(Math.abs(A[i*4]-C[i*4])>1||Math.abs(A[i*4+1]-C[i*4+1])>1||Math.abs(A[i*4+2]-C[i*4+2])>1)){tapa[i]=2;ruido++;}}for(const o of L){o.visible=false;const B=foto();o.visible=true;let n=0,s=0,x0=1e9,x1=-1,todo=0;for(let i=0;i<W*H;i++){if(tapa[i]===2)continue;const d=Math.max(Math.abs(A[i*4]-B[i*4]),Math.abs(A[i*4+1]-B[i*4+1]),Math.abs(A[i*4+2]-B[i*4+2]));if(d>=10){todo++;const x=i%W;if(x<x0)x0=x;if(x>x1)x1=x;}if(tapa[i])continue;if(d>=10)n++;s+=d;}
  if(!todo&&s<50)continue;const p=o.getWorldPosition(new o.position.constructor()),a=S.av.position;out.push({destino:!!S.wpObj&&o.parent===S.wpObj,color:o.material.color.getHexString(),alto:o.geometry.parameters.height,a:Math.round(Math.hypot(p.x-a.x,p.z-a.z)),px:Math.round(n/kx/ky),suma:Math.round(s/kx/ky),anchoPx:todo?Math.round((x1-x0+1)/kx):0});}
 return out.sort((p,q)=>q.suma-p.suma);})()"""
PICK = "(()=>{const S=__dbg.S(),L=(S.sv&&S.sv.picks||[]).filter(g=>g.userData.t==='flint');return {quedan:L.length,visibles:L.filter(g=>g.visible).length,x:L[0]&&L[0].position.x,z:L[0]&&L[0].position.z};})()"
IR = "([x,z,yaw])=>{const S=__dbg.S(),a=S.av.position;a.x=x;a.z=z;a.y=S.W.hAt(x,z);S.gy=null;S.yaw=yaw;S.camYaw=0;S.camOk=0;S.av.rotation.y=yaw;}"
async def cuadros(pg, n): await pg.evaluate("async n=>{const S=__dbg.S();for(let i=0;i<n;i++){const t=performance.now();S.last=t-33;W3.loop(t);if(i%4===0)await new Promise(r=>setTimeout(r,10));}}", n)
async def solo():
    sal = os.path.abspath(sys.argv[1]); os.makedirs(sal, exist_ok=True)
    async with async_playwright() as p:
        for rama in sys.argv[2:]:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            pc = os.environ.get('PC'); ctx = await b.new_context(viewport={'width': 1280, 'height': 720}) if pc else await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True); await ctx.route('**/*', servir); await ctx.add_init_script(INI % json.dumps(APAR['pc' if pc else 'flojo']))
            pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); await entrar1(pg, rama); await pg.evaluate(APAGAR); listo = 0
            for i in range(1200):
                await pg.wait_for_timeout(150); q = await pg.evaluate("({luz:!!__dbg.INI.luz,libre:__dbg.guiaReady(),wp:!!__dbg.S().wp})")
                if q['luz'] and q['libre'] and q['wp']: listo += 1
                elif q['luz']:
                    listo = 0
                    if i % 5 == 0: await pg.evaluate("(()=>{const o=document.querySelector('.cine-ui .cine-opts button'),b=document.querySelector('.cine-ui .cine-skip');if(o)o.click();else if(b)b.click();document.querySelectorAll('.cam-go').forEach(b=>b.click());})()")
                if listo > 60: break  # unos 9 s con el control en la mano: ya pasó la historia de entrada de Hero
            await pg.evaluate("document.querySelectorAll('.v3cal .cal-ok').forEach(b=>b.click())"); await cuadros(pg, 20); await pg.evaluate("__dbg.S().renderer.render=window.__R;0"); r = await pg.evaluate(HAZ); await pg.screenshot(path=os.path.join(sal, f'luz-{rama}.jpg'), type='jpeg', quality=88, timeout=120000)
            print(rama, 'primer camino', await pg.evaluate("JSON.stringify(GAME.P().inicio)"), 'destino', await pg.evaluate("(()=>{const S=__dbg.S(),a=S.av.position;return S.wp&&[S.wp.name,Math.round(Math.hypot(S.wp.x-a.x,S.wp.z-a.z))]})()"))
            for h in r[:7]: print('   ', h)
            d = [h for h in r if h['destino']]; o = [h for h in r if not h['destino']]; print('   DESTINO px', d and d[0]['px'], '· razón con el rival más fuerte', round(d[0]['suma'] / max(1, o[0]['suma'] if o else 1), 2) if d else 0, flush=True)
            await pg.evaluate("__dbg.S().renderer.render=function(){};0"); v = await pg.evaluate("(()=>{const S=__dbg.S(),a=S.av.position,w=S.wp,dx=w.x-a.x,dz=w.z-a.z,l=Math.hypot(dx,dz);return [w.x-dx/l*5,w.z-dz/l*5,Math.atan2(dx,dz)]})()")
            await pg.evaluate(IR, v); await pg.evaluate("__dbg.S().camYaw=0"); await cuadros(pg, 12); await pg.evaluate("__dbg.S().renderer.render=window.__R;0"); c = [h for h in await pg.evaluate(HAZ) if h['destino']]; await pg.screenshot(path=os.path.join(sal, f'luz-{rama}-5m.jpg'), type='jpeg', quality=88, timeout=120000); print('   a 5 m', c, flush=True); await pg.evaluate("__dbg.S().renderer.render=function(){};0")
            if rama == 'hero':
                k = await pg.evaluate(PICK); await pg.evaluate(IR, [k['x'], k['z'], 0]); await cuadros(pg, 8); k2 = await pg.evaluate(PICK); await pg.evaluate(IR, [k['x'] + 12, k['z'], 0]); await cuadros(pg, 4)
                await pg.evaluate("GAME.P().inicio.s=1"); await cuadros(pg, 6); k3 = await pg.evaluate(PICK); await pg.evaluate(IR, [k['x'], k['z'], 0]); await cuadros(pg, 8); k4 = await pg.evaluate(PICK); print('   pedernal: antes', k['visibles'], 'visibles · al pisarlo quedan', k2['quedan'], '· al terminar la primera parada', k3['visibles'], 'visibles de', k3['quedan'], '· al pisarlo quedan', k4['quedan'])
            print('   errores', errs, flush=True); await b.close()
asyncio.run(solo())
