#!/usr/bin/env python3
"""Medición de la ronda web. No publica nada: abre el juego con los archivos de este repositorio.

Uso:  python3 docs/agentes-web/medir.py SALIDA [config ...]
      config = <hero|kids>-<flojo|bueno|pc|pcbajo>     (sin config: las ocho)
      LUGARES='Belén,Getsemaní' limita los lugares · REPO_JUEGO=/otra/copia mide otra copia del juego
      AHORRO=2 fuerza el ahorro · CON_AYUDA=1 deja el cartel de ayuda en la foto · correr como mucho dos a la vez (memoria)

Siempre igual: calidad fija (no se ajusta sola), hora del día fija, mismos lugares, misma cámara y azar con semilla.
  flojo   celular acostado, placa Mali-G57 y 4 GB, calidad Auto  -> Bajo liviano (lo que usan los jugadores más lentos)
  bueno   celular acostado, placa Adreno 740 y 8 GB, Auto        -> Medio
  pc      computadora con placa GTX, Auto                        -> Medio en esta prueba (Ultra no se mide)
  pcbajo  computadora con calidad Bajo
Deja en SALIDA una foto por lugar y <config>.json con dibujos, triángulos, texturas, geometrías, memoria y tiempo de código.
El tiempo de código es de esta máquina y varía: vale solo para comparar antes y después corridos uno detrás del otro.
"""
import asyncio, os, sys, json, time
REPO0 = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SRC = os.path.join(REPO0, 'tools', 'e2e', 'prueba.py')
__file__ = SRC
src = open(SRC, encoding='utf-8').read(); src = src[:src.rfind('asyncio.run(main())')]
exec(compile(src, SRC, 'exec'))
if os.environ.get('REPO_JUEGO'):
    REPO = os.path.abspath(os.environ['REPO_JUEGO']); PUB = os.path.join(REPO, 'habitat-juego', 'public')

LUG = [('@inicio', 'Inicio'), ('Belén', 'Belén'), ('Mar de Galilea', 'Galilea'), ('Río Jordán', 'Jordán'), ('Templo de Jerusalén', 'Jerusalén'),
       ('Getsemaní', 'Getsemaní'), ('El Gólgota', 'Gólgota')]
CORR = {'Getsemaní': (-8, -6), 'Mar de Galilea': (0, -13)}  # dónde se para el jugador respecto del centro (por defecto 0, -13): en Getsemaní a -13 queda contra la pirca
if os.environ.get('LUGARES'): LUG = [l for l in LUG + [('Campos de los pastores', 'Pastores')] if l[1] in os.environ['LUGARES'].split(',')]
APAR = {
    'flojo': dict(movil=1, gpu='Mali-G57', mem=4, q='auto', lv=0),
    'bueno': dict(movil=1, gpu='Adreno (TM) 740', mem=8, q='auto', lv=1),
    'pc': dict(movil=0, gpu='ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 Direct3D11)', mem=8, q='auto', lv=3),
    'pcbajo': dict(movil=0, gpu='ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 Direct3D11)', mem=8, q='bajo', lv=0),
}
INI = """(()=>{const C=%s;window.__fxKeep=1;window.__noLobby=1;
 try{localStorage.setItem('tsp:q',C.q);localStorage.setItem('tsp:qfix1','1');localStorage.setItem('tsp:qfix2','1');localStorage.setItem('tsp:qfix3','1');}catch(e){}
 for(const [k,v] of [['deviceMemory',C.mem],['hardwareConcurrency',8]]) Object.defineProperty(Navigator.prototype,k,{get:()=>v,configurable:true});
 for(const K of ['WebGLRenderingContext','WebGL2RenderingContext']){const P=window[K]&&window[K].prototype;if(!P)continue;const o=P.getParameter;P.getParameter=function(p){return p===37446?C.gpu:o.call(this,p);};const x=P.getExtension;P.getExtension=function(n){return /anisotropic/.test(n)?null:x.call(this,n);};} /* sin filtro anisotrópico: sin placa cada cuadro tardaba 5 s; las fotos salen con el piso apenas más borroso */
 let s=12345;Math.random=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
})()"""
LIMPIAR = """(()=>{const d=__dbg,S=d.S();try{const p=window.GAME.P();p.inicio={fin:1};p.cam=p.cam||{};window.GAME.REGIONS.forEach(R=>{p.cam[R.id]=Object.assign({},p.cam[R.id],{ann:1})});const g=d.guiaP();['go','obj','do','ham','mis','t_bag','t_map','t_eat','t_craft','t_fan','t_glow'].forEach(k=>g[k]=1);d.GUIA.cur=null;}catch(e){}
 try{(d.CINE.spawned||[]).forEach(o=>S.scene.remove(o));if(d.CINE.fov0){S.camera.fov=d.CINE.fov0;S.camera.updateProjectionMatrix();}d.CINE.on=false;d.CINE.cam=null;d.CINE.spawned=[];}catch(e){}
 document.querySelectorAll('.cine-ui').forEach(e=>e.remove());document.body.classList.remove('v3cine','v3talk');document.querySelectorAll('.v3cal .cal-ok').forEach(b=>b.click());document.querySelectorAll('#v3sheet').forEach(e=>e.hidden=true);})()"""
# En la nube el juego dibuja 1 o 2 cuadros por segundo y cada cuadro adelanta como mucho 0,05 s: esperar 15 s reales es menos de 1 s de juego, y
# el suelo pintado, las plantas y la gente cercana no llegan a cargar (salía el piso de Getsemaní negro y sin olivos). Acá se adelanta el reloj
# del juego: 420 vueltas sin dibujar (unos 14 s de juego), dejando lugar a las descargas.
# Mientras tanto no se dibuja nada (el dibujo sin placa es lo que más tarda); solo se dibujan los cuadros que se miden.
APAGAR = "(()=>{const R=__dbg.S().renderer;if(!window.__R){window.__R=R.render;R.render=function(){};}})()"
ADELANTAR = """(async()=>{const S=__dbg.S(),t0=performance.now();let k=0;
 for(;k<420&&performance.now()-t0<40000;k++){const n=performance.now();S.last=n-33;W3.loop(n);if(k%3===0)await new Promise(r=>setTimeout(r,20));if(k%60===59)await new Promise(r=>setTimeout(r,500));}
 return [k,Math.round(performance.now()-t0)];})()"""
# mide 4 cuadros completos llamados a mano (sin esperar a la placa simulada): la cuenta no depende de cuántos cuadros logra dibujar la nube
MEDIR = """(async()=>{const S=__dbg.S(),Q=__dbg.QUAL,R=S.renderer,gl=R.getContext(),px=new Uint8Array(4),c=[],t=[],m=[],I=W3._i();R.render=window.__R;
 const real=[];const cuadro=()=>{const n=performance.now();S.last=n-33;W3.loop(n);const d=performance.now()-n;gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);real.push(Math.round(performance.now()-n));return d;};
 for(let i=0;i<2;i++){cuadro();await new Promise(r=>setTimeout(r,30));}
 for(let i=0;i<4;i++){m.push(cuadro());c.push(Q.lastCalls);t.push(Q.lastTris);await new Promise(r=>setTimeout(r,15));}
 
 R.render=function(){};
 const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1]||0;let obj=0,vis=0;S.scene.traverse(()=>obj++);S.scene.traverseVisible(()=>vis++);
 try{window.gc&&gc();}catch(e){}
 const sinListar=I.PH.bands.filter(B=>B.ims&&B.ims.length&&!B.ok).map(B=>B.id);
 const H=[...document.querySelectorAll('button,.v3obj,.v3comp,.v3mis,#v3crest,.v3mmbox,#toast.on')].filter(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>.1&&r.width>0&&r.height>0&&(r.right>innerWidth+1||r.bottom>innerHeight+1||r.left<-1||r.top<-1)}).map(e=>(e.id||e.className||e.tagName)+'');
 return {real,cuadros:m.length,dibujos:med(c),dibujosMax:Math.max(...c),triangulos:med(t),texturas:R.info.memory.textures,geometrias:R.info.memory.geometries,programas:(R.info.programs||[]).length,
  msCodigo:+med(m).toFixed(1),msPeor:+Math.max(...m).toFixed(1),objetos:obj,visibles:vis,personas:[...S.scene.children].filter(o=>o.visible&&o.userData&&(o.userData.h3||o.userData.lz)&&o!==S.av).length,memMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):0,nivel:Q.lv,dpr:Q.dpr,gpu:Q.gpu,liviano:!!S.lowm,ahorro:W3.ah(),plantasSinAparecer:sinListar,fueraDePantalla:H}; })()"""

_servir = servir
async def servir(route):  # igual que en las pruebas, con la hora del día fija (mediodía) para que las fotos se puedan comparar
    f = local(route.request.url)
    if f and f.endswith('app/walk3d.js') and os.path.isfile(f):
        body = open(f, encoding='utf-8').read(); assert 'function dayNow() {' in body
        body = body.replace('function dayNow() {', 'function dayNow() { return { i: 1, prev: 0, k: 1 };', 1) + '\nwindow.__dbg = { ' + DBG + ', guiaShow, guiaReady, THINK, qSet };\n'
        return await route.fulfill(body=body, headers={'content-type': 'text/javascript', 'access-control-allow-origin': '*'})
    return await _servir(route)


async def entrar1(pg, rama):
    """Entra una sola vez, como un jugador. (El «entrar» de tools/e2e vuelve a llamar a W3.enter() a los 28 s y, si el mundo todavía se
    estaba armando, lo arma dos veces: salen errores y faltan texturas que en el juego real no pasan.)"""
    await pg.goto('http://localhost:8123/jugar.html?tester=galilea2611'); await pg.wait_for_timeout(5000)
    await pg.evaluate(f"location.hash='#jugar-{rama}'")
    for _ in range(100):
        await pg.wait_for_timeout(2000)
        if await pg.evaluate("!!(window.__dbg&&__dbg.S()&&__dbg.S().av&&__dbg.S().pois&&!document.body.classList.contains('v3lb')&&!document.body.classList.contains('v3boot'))"): break
        await pg.evaluate("(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&/^(Individual|¡Listo! Entrar|Entrar igual)/i.test(b.textContent.trim()));b&&b.click()})()")
    await pg.wait_for_timeout(int(os.environ.get('ASIENTO', '6000')))
    return await pg.evaluate("!!(window.__dbg && __dbg.S() && __dbg.S().av)")


# carteles: muestra la ayuda y mira 5 veces, con el juego andando, si pisa botones, si sale de pantalla o si oscila; y textos de teclado
CARTELES = """(async()=>{const d=__dbg,S=d.S(),R=e=>e.getBoundingClientRect(),vis=e=>{if(!e)return false;const s=getComputedStyle(e),r=R(e);return !e.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>.05&&r.width>1&&r.height>1};
 const andar=async n=>{for(let i=0;i<n;i++){const t=performance.now();S.last=t-33;W3.loop(t);if(i%5===0)await new Promise(r=>setTimeout(r,10));}};
 if(!d.GUIA.cur)d.guiaShow('dia');d.GUIA.until=performance.now()+60000;await andar(30);await new Promise(r=>setTimeout(r,500));
 const pz=document.querySelector('.v3pista'),pos=[];for(let k=0;k<5;k++){await andar(15);await new Promise(r=>setTimeout(r,300));const q=R(pz);pos.push([q.left,q.top,q.right,q.bottom].map(Math.round));}
 const q=R(pz),cr=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
 const pisa=[...document.querySelectorAll('.v3surv .sv-btn,.v3kalb,.v3kbld,.v3surv .sv-do,#v3go button,#v3acts>button,.v3fan .fan-tg,.v3cam,#v3joy,.v3joy,#v3obj,.v3comp,.v3mapbtn,.v3baghud,#v3crest,.v3mis,#toast.on')].filter(e=>vis(e)&&!pz.contains(e)).map(e=>[(e.id||e.className)+(e.dataset.a?':'+e.dataset.a:''),Math.round(cr(q,R(e)))]).filter(x=>x[1]>0);
 const tecla=[...document.querySelectorAll('button,span,p,small,b')].filter(e=>e.children.length===0&&vis(e)&&/\\(E\\)/.test(e.textContent)).map(e=>e.textContent),b=document.querySelector('.v3surv .sv-do span'),accion=vis(b)?b.textContent:'';
 return {ayudaVisible:vis(pz),pos,fuera:q.left<0||q.top<0||q.right>innerWidth||q.bottom>innerHeight,pisa,tecla,accion}; })()"""


async def una(p, conf, sal):
    rama, ap = conf.split('-'); A = APAR[ap]; t0 = time.time()
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'])
    if A['movil']:
        ctx = await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True,
                                  user_agent='Mozilla/5.0 (Linux; Android 14; moto g04s) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36')
    else: ctx = await b.new_context(viewport={'width': 1280, 'height': 720})
    await ctx.route('**/*', servir); await ctx.add_init_script(INI % json.dumps(A))
    pg = await ctx.new_page(); errs = []; cons = []
    pg.on('pageerror', lambda e: errs.append((str(e) + ' @ ' + ' < '.join(l.strip()[:90] for l in (getattr(e, 'stack', '') or '').split(chr(10))[1:4]))[:420])); pg.on('console', lambda m: cons.append(m.type + ': ' + m.text[:240]) if m.type in ('error', 'warning') and '404' not in m.text else None)
    res = {'config': conf, 'lugares': {}}
    try:
        res['entro'] = await entrar1(pg, rama); res['segundosEntrar'] = round(time.time() - t0); print(conf, 'entró', res['entro'], res['segundosEntrar'], flush=True); await pg.evaluate(APAGAR)
        if os.environ.get('AHORRO'): await pg.evaluate('W3.ahSet(' + os.environ['AHORRO'] + ')')
        for _ in range(4): await pg.evaluate(LIMPIAR); await pg.wait_for_timeout(1200)
        ini = await pg.evaluate("[__dbg.S().av.position.x,__dbg.S().av.position.z]")
        for nom, corto in LUG:
            await pg.evaluate(LIMPIAR)
            if nom == '@inicio':  # donde empieza todo jugador nuevo: ahí pasa casi toda partida real
                await pg.evaluate("([x,z])=>{const S=__dbg.S(),a=S.av.position;a.x=x;a.z=z;a.y=S.W.hAt(x,z);S.gy=null;S.camYaw=0;S.camPitch=.32;S.camOk=0;}", ini)
            else: await pg.evaluate("""([n,C])=>{const S=__dbg.S(),p=S.pois.find(q=>q.name===n);const a=S.av.position,x=p.k==='river'?p.pts[Math.floor(p.pts.length/2)][0]:p.x,z=p.z;a.x=x+(p.k==='river'?-7:C[0]);a.z=z+C[1];a.y=S.W.hAt(a.x,a.z);S.gy=null;S.yaw=0;S.camYaw=0;S.camPitch=.32;S.camDist=S.hx?5:4.4;S.camOk=0;}""", [nom, list(CORR.get(nom, (0, -13)))])
            ad = [await pg.evaluate(ADELANTAR)]; await pg.wait_for_timeout(1500)
            for _ in range(2): await pg.evaluate(LIMPIAR); await pg.wait_for_timeout(700)
            r = await pg.evaluate(MEDIR); r['adelanto'] = ad; r['carteles'] = await pg.evaluate(CARTELES)
            if not os.environ.get('CON_AYUDA'): await pg.evaluate("(()=>{__dbg.GUIA.cur=null;document.querySelectorAll('.v3pista').forEach(e=>e.classList.remove('on'));document.querySelectorAll('.v3ring').forEach(e=>e.hidden=true);})()")
            await pg.screenshot(path=os.path.join(sal, f'{conf}-{corto}.jpg'), type='jpeg', quality=82, timeout=120000)
            res['lugares'][corto] = r; print(round(time.time()-t0), conf, corto, {k: r[k] for k in ('cuadros', 'dibujos', 'triangulos', 'texturas', 'msCodigo', 'msPeor', 'memMB', 'nivel', 'liviano', 'ahorro')}, 'pisa', r['carteles']['pisa'], 'tecla', r['carteles']['tecla'], 'ayuda', r['carteles']['ayudaVisible'], flush=True)
    except Exception as e: res['fallo'] = str(e)[:400]; print(conf, 'FALLO', res['fallo'], flush=True)
    res['errores'] = sorted(set(errs)); res['consola'] = sorted(set(cons))[:30]; res['segundos'] = round(time.time() - t0)
    json.dump(res, open(os.path.join(sal, conf + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(conf, 'listo', res['segundos'], 's · errores', len(res['errores']), flush=True); await b.close()


async def todo():
    sal = os.path.abspath(sys.argv[1]); os.makedirs(sal, exist_ok=True)
    cf = sys.argv[2:] or [f'{r}-{a}' for a in APAR for r in ('hero', 'kids')]
    async with async_playwright() as p:
        for c in cf: await una(p, c, sal)

if __name__ == '__main__': asyncio.run(todo())
