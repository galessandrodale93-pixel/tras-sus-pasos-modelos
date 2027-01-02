#!/usr/bin/env python3
"""Tierra lejana: cuánto frena el juego al armarse (jugador recién entrado) y huella de la malla, para probar que queda IDÉNTICA.
Uso: python3 docs/agentes-web/lejana.py hero kids   (REPO_JUEGO=/otra/copia · FRENO=4 procesador 4 veces más lento · nunca dibuja: la nube no tiene placa)
CAMBIO=antes|medio entra a Kids, pasa a Hero antes de que empiece el armado o con el armado a la mitad, y da la huella que queda en Hero.
«tramos» = cada vez que el armado ocupa el hilo; «listo» = segundos desde el primer tramo hasta que aparece."""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
DBG = DBG + ', OL'
SINP = "(()=>{const P=WebGL2RenderingContext.prototype;for(const f of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])P[f]=function(){};})()"
RELOJ = """(()=>{const o=window.setTimeout;window.__tr=[];window.setTimeout=function(f,ms,...a){if(typeof f==='function'&&/olFarH|OL\\.far = \\[\\]|olFarPaso/.test(Function.prototype.toString.call(f))){const g=f;f=function(){const t=performance.now();g.apply(this,arguments);__tr.push([t,performance.now()-t]);};}return o.call(window,f,ms,...a);};})()"""
HUELLA = """(()=>{const F=__dbg.OL.far;if(!Array.isArray(F)||!F.length)return null;let h=2166136261>>>0;const p=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);for(let i=0;i<u.length;i++){h^=u[i];h=Math.imul(h,16777619)>>>0;}};
 const usa=new Set();F.forEach(m=>{const I=m.geometry.index.array;for(const k of I)usa.add(k);p(new Uint32Array(I));});const K=[...usa].sort((a,b)=>a-b),A=F[0].geometry.attributes;
 const r={};for(const n of ['position','normal','color','splat','uv']){h=2166136261>>>0;const a=A[n],o=new Float32Array(K.length*a.itemSize);K.forEach((k,i)=>{for(let c=0;c<a.itemSize;c++)o[i*a.itemSize+c]=a.array[k*a.itemSize+c];});p(o);r[n]=h;}
 h=2166136261>>>0;F.forEach(m=>p(new Uint32Array(m.geometry.index.array)));r.indices=h;r.bloques=F.length;r.puntosUsados=K.length;r.puntos=A.position.count;return r;})()"""
async def solo():
    A = APAR['flojo']
    async with async_playwright() as p:
        for rama in sys.argv[1:]:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            ctx = await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (Linux; Android 14; moto g04s) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36')
            await ctx.route('**/*', servir); await ctx.add_init_script(INI % json.dumps(A)); await ctx.add_init_script(RELOJ); await ctx.add_init_script(SINP); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            if os.environ.get('FRENO') or os.environ.get('CAMBIO'):  # se frena recién cuando el control es del jugador
                os.environ['ASIENTO'] = '0'
            await entrar1(pg, rama)
            if os.environ.get('FRENO'): cdp = await ctx.new_cdp_session(pg); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': float(os.environ['FRENO'])})
            cam = os.environ.get('CAMBIO')
            if cam:  # de Kids a Hero: el armado de Kids no se tiene que meter en Hero
                if cam == 'medio':
                    for _ in range(2000):
                        if await pg.evaluate('__tr.length>=3'): break
                        await pg.wait_for_timeout(15)
                print('al cambiar: tramos de Kids', await pg.evaluate('__tr.length'), 'terminado', await pg.evaluate('Array.isArray(__dbg.OL.far)'), flush=True)
                await pg.evaluate("location.hash='#jugar-hero'")
                for _ in range(90):
                    await pg.wait_for_timeout(1000)
                    if await pg.evaluate("!!(__dbg.S()&&__dbg.S().av&&__dbg.S().hx&&!document.body.classList.contains('v3boot'))"): break
                await pg.evaluate('__tr.length=0')
            h = None
            for _ in range(90):
                await pg.wait_for_timeout(1000); h = await pg.evaluate('Array.isArray(__dbg.OL.far)')
                if h: break
            tr = [x for x in await pg.evaluate('__tr') if x[1] > .05]; h = await pg.evaluate(HUELLA); d = sorted(x[1] for x in tr)
            print(rama, 'tramos', len(d), 'total', round(sum(d)), 'ms · peor', round(d[-1]) if d else 0, 'ms · pasan de 50 ms', sum(1 for x in d if x > 50), '· listo a los', round((tr[-1][0] + tr[-1][1] - tr[0][0]) / 1000, 1) if tr else None, 's · huella', json.dumps(h), 'errores', errs, flush=True); await b.close()
asyncio.run(solo())
