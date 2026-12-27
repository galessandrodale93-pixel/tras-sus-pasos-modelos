#!/usr/bin/env python3
"""Con y sin un cambio en la MISMA sesión, con el juego congelado: cuenta los píxeles distintos girando la cámara de a 30 grados.

Uso:  CALENTAR=20 SITIOS=Inicio,Camino30,Belén,Jordán python3 docs/agentes-web/giro.py SALIDA c1|c2 hero-flojo [...]
      c1 = tierra lejana en bloques contra la misma tierra en una sola pieza · c2 = franjas recortadas por su caja contra solo la esfera
      Para otro cambio, agregar en FOTO cómo se prende y se apaga. HASTA=60 acorta el giro.
La columna «control» son dos fotos iguales: si no da 0, la prueba no vale (falta calentar: la gente de lejos se simplifica de a poco)."""
import sys,os,asyncio,json,io
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'medir.py')
src=open(R,encoding='utf-8').read(); src=src[:src.rfind("if __name__ == '__main__'")]
__file__=R; exec(compile(src,R,'exec'))
import numpy as np
from PIL import Image
PREP="""(()=>{const S=__dbg.S(),I=W3._i(),T=I.THREE,F=I.OL.far;if(!Array.isArray(F))return 'sin malla '+F;
 const g=new T.BufferGeometry(),a=F[0].geometry.attributes;for(const n in a)g.setAttribute(n,a[n]);const ix=[];F.forEach(m=>{for(const k of m.geometry.index.array)ix.push(k)});g.setIndex(ix);g.computeBoundingSphere();
 const m=new T.Mesh(g,I.OL.mat);m.userData.terrain=1;m.userData.keep=1;m.userData.monte=1;m.renderOrder=-1;m.visible=false;S.scene.add(m);window.__ent=m;return [F.length,ix.length/3];})()"""
# dibuja la MISMA escena (sin avanzar el juego) y devuelve la imagen cruda del lienzo
FOTO="""(async([que,on,yaw])=>{const S=__dbg.S(),I=W3._i(),R=S.renderer,cam=S.camera;R.render=window.__R;
 if(que==='c1'){__ent.visible=!on;I.OL.far.forEach(m=>m.visible=on);}
 if(que==='c2'){S.scene.traverse(o=>{if(o.userData&&o.userData.terrain&&o.geometry){const g=o.geometry,u=g.userData;if(!on){if(g.boundingBox){u.bbx=g.boundingBox;g.boundingBox=null;}}else if(u.bbx&&!g.boundingBox)g.boundingBox=u.bbx;}});}
 if(que==='nada'){}
 const c=__cam;const a=S.av.position,L=new I.THREE.Vector3(a.x,a.y+1.4,a.z),d=S.hx?5:4.4,r=yaw*Math.PI/180;
 cam.position.set(a.x+Math.sin(r)*d,Math.max(a.y+2.9,S.W.hAt(a.x+Math.sin(r)*d,a.z+Math.cos(r)*d)+1),a.z+Math.cos(r)*d);cam.lookAt(L);cam.updateMatrixWorld();
 R.info.autoReset=false;R.info.reset();__dbg.podaRender(1);const gl=R.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);const n=[R.info.render.calls,R.info.render.triangles];R.info.autoReset=true;R.render=function(){};
 let s='';for(let i=0;i<px.length;i+=32768)s+=String.fromCharCode.apply(null,px.subarray(i,i+32768));return [w,h,btoa(s),n];})"""
import base64
async def go():
  global DBG
  if 'podaRender' not in DBG: DBG=DBG+', podaRender, TRL'
  sal,que=sys.argv[1:3]; os.makedirs(sal,exist_ok=True)
  async with async_playwright() as p:
    for conf in sys.argv[3:]:
      rama,ap=conf.split('-');A=APAR[ap]
      b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
      if A['movil']: ctx=await b.new_context(viewport={'width':844,'height':390},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (Linux; Android 14; moto g04s) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36')
      else: ctx=await b.new_context(viewport={'width':1280,'height':720})
      await ctx.route('**/*',servir);await ctx.add_init_script(INI%json.dumps(A));pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
      print(conf,await entrar1(pg,rama),flush=True);await pg.evaluate(APAGAR);await pg.evaluate("window.__cam=1")
      for _ in range(4): await pg.evaluate(LIMPIAR);await pg.wait_for_timeout(1000)
      sp=await pg.evaluate("[__dbg.S().av.position.x,__dbg.S().av.position.z]")
      if que=='c1':
        for _ in range(20):
          r=await pg.evaluate(PREP)
          if isinstance(r,list): break
          await pg.evaluate(ADELANTAR);await pg.wait_for_timeout(1500)
        print('bloques, triángulos',r)
      for lug in (os.environ.get('SITIOS') or 'Inicio,Camino30,Jordán').split(','):
        N={'Jordán':'Río Jordán','Belén':'Belén'}.get(lug)
        if lug=='Cumbre': await pg.evaluate("(()=>{const S=__dbg.S(),e=__dbg.TRL.ends.find(q=>q.k==='cima'),a=S.av.position;a.x=e.x;a.z=e.z;a.y=S.W.hAt(e.x,e.z);S.gy=null;S.camYaw=0;S.camOk=0;})()")
        elif N: await pg.evaluate("""([n])=>{const S=__dbg.S(),p=S.pois.find(q=>q.name===n),a=S.av.position,r=p.k==='river',x=r?p.pts[Math.floor(p.pts.length/2)][0]-7:p.x;a.x=x;a.z=p.z-13;a.y=S.W.hAt(a.x,a.z);S.gy=null;S.yaw=0;S.camYaw=0;S.camOk=0;}""",[N])
        else: await pg.evaluate("""([x,z])=>{const S=__dbg.S(),a=S.av.position;a.x=x;a.z=z;a.y=S.W.hAt(a.x,a.z);S.gy=null;S.camYaw=0;S.camOk=0;}""",[sp[0],sp[1]-(30 if lug=='Camino30' else 0)])
        await pg.evaluate(ADELANTAR);await pg.evaluate("window.__raf=window.requestAnimationFrame;window.__hold=[];window.requestAnimationFrame=cb=>{__hold.push(cb);return 0;}");await pg.wait_for_timeout(1500)
        for _ in range(int(os.environ.get('CALENTAR','0'))): await pg.evaluate(FOTO,['nada',True,0])
        if os.environ.get('SALTO'):  # llega a cada rumbo de un salto y compara el PRIMER cuadro con el cambio contra el mismo rumbo sin el cambio
          def im(q): return np.frombuffer(base64.b64decode(q[2]),np.uint8).reshape(q[1],q[0],4)[:,:,:3].astype(int)
          for vuelta in (0,1,2):
            for yaw in range(0,360,30):
              a=await pg.evaluate(FOTO,[que,True,yaw])
              if vuelta<2: continue
              b1=await pg.evaluate(FOTO,[que,False,yaw]);b2=await pg.evaluate(FOTO,[que,False,yaw])
              print(conf,lug,yaw,'salto control',int((abs(im(b1)-im(b2)).max(2)>3).sum()),'distintos',int((abs(im(a)-im(b1)).max(2)>3).sum()),'con',a[3],'sin',b1[3],flush=True)
          await pg.evaluate("window.requestAnimationFrame=window.__raf;__hold.forEach(cb=>{if(typeof cb==='function')requestAnimationFrame(cb)});1")
          continue
        for yaw in range(0,int(os.environ.get('HASTA','360')),30):
          f=[]
          # calentar una vez (texturas y programas), y después: sin, sin (control), con
          for on in (True,False,True,False,False,True):
            w,h,s,n=await pg.evaluate(FOTO,[que,on,yaw]);f.append((np.frombuffer(base64.b64decode(s),np.uint8).reshape(h,w,4)[::-1,:,:3].astype(int),n))
          dc=int((abs(f[3][0]-f[4][0]).max(2)>3).sum());dd=int((abs(f[4][0]-f[5][0]).max(2)>3).sum())
          print(conf,lug,yaw,'control',dc,'distintos',dd,'antes',f[4][1],"después",f[5][1],flush=True)
          if yaw==0 or dd or dc:
            Image.fromarray(f[4][0].astype('uint8')).save(f'{sal}/{conf}-{lug}-{yaw}-sin.png');Image.fromarray(f[5][0].astype("uint8")).save(f'{sal}/{conf}-{lug}-{yaw}-con.png')
        await pg.evaluate("window.requestAnimationFrame=window.__raf;__hold.forEach(cb=>{if(typeof cb==='function')requestAnimationFrame(cb)});1")
      print('errores',errs);await b.close()
asyncio.run(go())
