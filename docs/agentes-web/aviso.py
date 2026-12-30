#!/usr/bin/env python3
"""Aviso de calidad baja contra la historia de entrada, en un jugador nuevo con celular flojo. ¿Se pisan? ¿El aviso vuelve a salir después?
Uso: python3 docs/agentes-web/aviso.py SALIDA [hero kids]   (REPO_JUEGO=/otra/copia prueba otra versión)"""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
async def solo():
    sal = os.path.abspath(sys.argv[1]); os.makedirs(sal, exist_ok=True); A = APAR['flojo']
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for rama in sys.argv[2:] or ['hero', 'kids']:
            ctx = await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True)
            await ctx.route('**/*', servir); await ctx.add_init_script(INI % json.dumps(A)); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await entrar1(pg, rama); await pg.evaluate(APAGAR); junto = libre = escena = salidas = 0; previo = False; foto = 0; sale = []
            for i in range(600):
                await pg.wait_for_timeout(100); q = await pg.evaluate("({a:!!document.querySelector('.v3cal.on'),c:__dbg.CINE.on})")
                if q['a'] and not previo: salidas += 1; sale.append('en escena' if q['c'] else 'jugando')
                previo = q['a']; junto += q['a'] and q['c']; escena += q['c']; libre += q['a'] and not q['c']
                if q['c'] and escena == 20 and not foto:
                    foto = 1; await pg.evaluate("(()=>{const R=__dbg.S().renderer;R.render=window.__R;W3.loop(performance.now());R.render=function(){};})()"); await pg.screenshot(path=os.path.join(sal, 'aviso-' + rama + '.jpg'), type='jpeg', quality=85, timeout=120000)
                if escena > 40 and i % 5 == 0: await pg.evaluate("(()=>{const o=document.querySelector('.cine-ui .cine-opts button'),b=document.querySelector('.cine-ui .cine-skip');if(o)o.click();else if(b)b.click();document.querySelectorAll('.cam-go').forEach(b=>b.click());})()")
            print(rama, 'décimas con escena', escena, '· aviso encima de la escena', junto, '· aviso jugando', libre, '· veces que sale', salidas, sale, '· errores', errs, flush=True); await ctx.close()
        await b.close()
asyncio.run(solo())
