#!/usr/bin/env python3
"""Jugador realmente nuevo que no camina: ¿cuándo se le dice cómo moverse, y ese cartel pisa algo?
Uso: python3 docs/agentes-web/mueve.py SALIDA [hero kids]   (REPO_JUEGO=/otra/copia prueba otra versión · PC=1 en computadora)
Arrastra la pantalla cada 2 s sin caminar, 20 s con el control en la mano; después camina, y mira 60 s más que no vuelva. No usa LIMPIAR: acá importa el primer camino de verdad."""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
MIRA = """(()=>{const S=__dbg.S(),I=__dbg.INI,R=e=>e.getBoundingClientRect(),vis=e=>{if(!e||e.hidden)return false;const s=getComputedStyle(e),r=R(e);return s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>.05&&r.width>1&&r.height>1};
 const h=S.hint,q={jt:window.__jt||0,c:window.__c||0,latc:window.__lat||0,libre:__dbg.guiaReady(),luz:!!I.luz,x:+S.av.position.x.toFixed(2),z:+S.av.position.z.toFixed(2),fin:!!(GAME.P().inicio||{}).fin,on:!!h&&h.classList.contains('on')&&vis(h),tx:h?h.textContent:'',lat:document.body.classList.contains('v3mueve'),pisa:[],otro:[]};q.mio=q.on&&/para caminar$/.test(q.tx);
 for(const s of ['.v3pista','.v3say','.v3place','#toast.on'])if(vis(document.querySelector(s))&&(s==='#toast.on'||document.querySelector(s).classList.contains('on')))q.otro.push(s);
 if(q.on){const a=R(h);q.caja=[a.left,a.top,a.right,a.bottom].map(Math.round);document.querySelectorAll('.v3surv .sv-btn,.v3kalb,.v3kbld,.v3surv .sv-do,#v3go button,#v3acts>button,.v3fan .fan-tg,.v3cam,#v3joy,#v3obj,.v3comp,.v3mapbtn,.v3baghud,#v3crest,.v3mis,#toast.on,.v3pista.on,.v3say.on,.v3place.on,.v3think.on span,#v3wp').forEach(e=>{if(!vis(e))return;const b=R(e),p=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));if(p>0)q.pisa.push([e.id||e.className,Math.round(p)]);});q.fuera=a.left<0||a.right>innerWidth||a.top<0||a.bottom>innerHeight;}
 return q;})()"""
async def solo():
    sal = os.path.abspath(sys.argv[1]); os.makedirs(sal, exist_ok=True); pc = bool(os.environ.get('PC')); A = APAR['pcbajo' if pc else 'flojo']
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for rama in sys.argv[2:] or ['hero', 'kids']:
            ctx = await b.new_context(viewport={'width': 1280, 'height': 720}) if pc else await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True)
            await ctx.route('**/*', servir); await ctx.add_init_script(INI % json.dumps(A)); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await entrar1(pg, rama); await pg.evaluate(APAGAR)
            # reloj de juego: suma los pasos que de verdad dio el juego (cada cuadro adelanta como mucho 0,05 s)
            await pg.evaluate("(()=>{const l=W3.loop;let u=performance.now();window.__jt=0;const f=()=>{const n=performance.now();const d=Math.min(.05,(n-u)/1000);window.__jt+=d;u=n;if(__dbg.INI.luz&&__dbg.guiaReady())window.__c=(window.__c||0)+d;if(!window.__lat&&document.body.classList.contains('v3mueve'))window.__lat=window.__c;requestAnimationFrame(f);};f();})()")
            # c = segundos con el control en la mano desde «Seguí la luz» (en la historia de entrada de Hero no corre)
            c = 0; ult = None; luz = False; sale = lat = pf = None; pisa = {}; caja = None; foto = 0; junto = 0; enhist = 0; hist = 0; tx = ''
            for i in range(1500):
                await pg.wait_for_timeout(100); q = await pg.evaluate(MIRA); t = q['jt']; d = 0 if ult is None else t - ult; ult = t
                if q['luz'] and not luz: luz = True; d = 0; print(rama, 'Seguí la luz a los', round(t, 1), flush=True)
                if i % 16 == 0:  # arrastra la pantalla cada 2 s, sin caminar
                    await pg.evaluate("(()=>{const c=__dbg.S().cv,f=(n,x,y)=>c['on'+n]&&c['on'+n]({pointerId:7,clientX:x,clientY:y,preventDefault(){},stopPropagation(){}});f('pointerdown',300,200);f('pointermove',330,200);f('pointermove',300,200);f('pointercancel',300,200);})()")
                if not luz: continue
                if not q['libre']:
                    hist = 1; enhist += q['lat'] or q['mio']
                    if i % 5 == 0: await pg.evaluate("(()=>{const o=document.querySelector('.cine-ui .cine-opts button'),b=document.querySelector('.cine-ui .cine-skip');if(o)o.click();else if(b)b.click();document.querySelectorAll('.cam-go').forEach(b=>b.click());})()")
                    continue
                c = q['c']; pista = '.v3pista' in q['otro']
                if pista: pf = c
                if q['lat'] and lat is None: lat = round(q['latc'], 2)  # contado cuadro por cuadro adentro de la página
                if q['mio']:
                    tx = q['tx']; junto += pista
                    if sale is None: sale = round(c, 1)
                    caja = q['caja']
                    for n, v in q['pisa']: pisa[n] = max(pisa.get(n, 0), v)
                    if q['fuera']: pisa['FUERA'] = 1
                    if not foto and c > sale + 1.5:
                        foto = 1; await pg.evaluate("(()=>{document.querySelectorAll('.v3cal .cal-ok').forEach(b=>b.click());const R=__dbg.S().renderer;R.render=window.__R;const n=performance.now();__dbg.S().last=n-33;W3.loop(n);R.render=function(){};})()"); await pg.wait_for_timeout(600); await pg.screenshot(path=os.path.join(sal, ('pc-' if pc else '') + 'mueve-' + rama + '.jpg'), type='jpeg', quality=85, timeout=120000)
                if c > 20: break
            print(rama, 'historia', hist, '(cartel o latido adentro:', enhist, ') · latido a los', lat, '· la pista se fue a los', pf and round(pf, 1), '· cartel a los', sale, '· junto con la pista', junto, '· texto', tx, '· caja', caja, '· pisa', pisa, flush=True)
            await pg.evaluate("__dbg.S().joy.y=-1"); await pg.wait_for_timeout(1000); a = await pg.evaluate(MIRA); await pg.wait_for_timeout(500); await pg.evaluate("__dbg.S().joy.y=0"); vuelve = 0; c = 0; ult = None
            for i in range(700):
                await pg.wait_for_timeout(150); q = await pg.evaluate(MIRA); d = 0 if ult is None else q['jt'] - ult; ult = q['jt']; vuelve += q['lat'] or q['mio']
                if q['libre']: c += d
                elif i % 5 == 0: await pg.evaluate("(()=>{const o=document.querySelector('.cine-ui .cine-opts button'),b=document.querySelector('.cine-ui .cine-skip');if(o)o.click();else if(b)b.click();document.querySelectorAll('.cam-go').forEach(b=>b.click());})()")
                if c > 60: break
            print(rama, 'al caminar 1 s: cartel', a['mio'], 'latido', a['lat'], '· vuelve en', round(c), 's:', int(vuelve), '· errores', errs, flush=True); await ctx.close()
        await b.close()
asyncio.run(solo())
