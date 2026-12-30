#!/usr/bin/env python3
"""Cuánto hilo del juego se gasta en abrir, achicar y subir las imágenes del suelo pintado, en el Inicio y con el procesador 4 veces más lento.
Uso: python3 docs/agentes-web/pintado.py SALIDA hero kids   (REPO_JUEGO=/otra/copia prueba otra versión)"""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
DBG = DBG + ', PINT'
GANCHO = """(()=>{const M=window.__pm={ms:0,peor:0,n:0,dib:0,sub:0},P=new WeakSet(),cib=window.createImageBitmap,es=o=>o&&(P.has(o)||(o instanceof HTMLImageElement&&/\\/pintado\\//.test(o.src)));
 const bl=Response.prototype.blob;Response.prototype.blob=async function(){const b=await bl.call(this);if(/\\/pintado\\//.test(this.url))P.add(b);return b;};
 window.createImageBitmap=async function(b){const r=await cib.apply(window,arguments);if(P.has(b))P.add(r);return r;};
 const an=(t,k)=>{const d=performance.now()-t;M.ms+=d;M.n++;M[k]+=d;M.peor=Math.max(M.peor,d);};
 const dI=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(o){if(!es(o))return dI.apply(this,arguments);const t=performance.now();const r=dI.apply(this,arguments);an(t,'dib');P.add(this.canvas);return r;};
 for(const f of ['texImage2D','texSubImage2D']){const v=WebGL2RenderingContext.prototype[f];WebGL2RenderingContext.prototype[f]=function(){const o=arguments[arguments.length-1];if(!es(o))return v.apply(this,arguments);const t=performance.now();const r=v.apply(this,arguments);an(t,'sub');return r;};}
})()"""
async def solo():
    sal = os.path.abspath(sys.argv[1]); os.makedirs(sal, exist_ok=True); A = APAR['flojo']
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for rama in sys.argv[2:]:
            ctx = await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (Linux; Android 14; moto g04s) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36')
            listo = asyncio.Event()  # las imágenes esperan hasta que el jugador ya entró: así se mide solo lo suyo
            async def ruta(route):
                if '/pintado/' in route.request.url and route.request.url.endswith('.webp'): await listo.wait()
                return await servir(route)
            await ctx.route('**/*', ruta); await ctx.add_init_script(INI % json.dumps(A)); await ctx.add_init_script(GANCHO); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            cdp = await ctx.new_cdp_session(pg); await entrar1(pg, rama); r = {}; await pg.evaluate(APAGAR)
            # sin placa cada cuadro tarda segundos: en vez de dibujar, solo se suben a la placa las imágenes del suelo, como en el primer cuadro en que se ven
            await pg.evaluate("(()=>{const R=__dbg.S().renderer;R.render=function(){__dbg.PINT.L.forEach(e=>{if(e.st===2&&e.mat)R.initTexture(e.mat.userData.tex)})}})()")
            await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4}); listo.set()
            for _ in range(14):
                await pg.wait_for_timeout(1500); r = await pg.evaluate("({...__pm,franjas:__dbg.PINT.L.filter(e=>e.st===2).length,anchos:__dbg.PINT.L.filter(e=>e.st===2).map(e=>e.mat.userData.tex.image.width)})")
                if r['franjas'] >= 4 and all(a <= 512 for a in r['anchos']): break
            await pg.wait_for_timeout(4000); r = await pg.evaluate("({...__pm,franjas:__dbg.PINT.L.filter(e=>e.st===2).length,anchos:__dbg.PINT.L.filter(e=>e.st===2).map(e=>e.mat.userData.tex.image.width)})")
            await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1}); 
            for _ in range(8): await pg.evaluate(LIMPIAR); await pg.wait_for_timeout(700)
            await pg.evaluate("(()=>{const S=__dbg.S();S.camYaw=0;S.camPitch=.32;const R=S.renderer;R.render=window.__R;for(let i=0;i<2;i++){const n=performance.now();S.last=n-33;W3.loop(n);}})()"); await pg.screenshot(path=os.path.join(sal, 'suelo-' + rama + '.png'), timeout=120000)
            print(rama, {k: (round(v, 1) if isinstance(v, float) else v) for k, v in r.items()}, 'errores', errs, flush=True); await ctx.close()
        await b.close()
asyncio.run(solo())
