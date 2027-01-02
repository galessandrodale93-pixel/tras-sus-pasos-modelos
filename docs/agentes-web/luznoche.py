#!/usr/bin/env python3
"""Luz general (color, color de abajo, intensidad), luz del sol y niebla en los lugares con clima propio, ya asentada. Para probar qué lugares cambia un arreglo de la noche y cuáles no.
Uso: python3 docs/agentes-web/luznoche.py SALIDA hero kids   (REPO_JUEGO=/otra/copia)"""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
async def solo():
    sal = os.path.abspath(sys.argv[1]); os.makedirs(sal, exist_ok=True); A = APAR['flojo']
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for rama in sys.argv[2:]:
            ctx = await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (Linux; Android 14; moto g04s) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36')
            await ctx.route('**/*', servir); await ctx.add_init_script(INI % json.dumps(A)); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await entrar1(pg, rama); await pg.evaluate(APAGAR)
            for _ in range(4): await pg.evaluate(LIMPIAR); await pg.wait_for_timeout(1200)
            for k in ['garden', 'pastores', 'tomb', 'golgota']:
                await pg.evaluate("k=>{const S=__dbg.S(),p=S.pois.find(q=>q.k===k),a=S.av.position;a.x=p.x-4;a.z=p.z-13;a.y=S.W.hAt(a.x,a.z);S.gy=null;S.yaw=0;S.camYaw=0;S.camPitch=.32;S.camDist=S.hx?5:4.4;S.camOk=0;}", k)
                await pg.evaluate(ADELANTAR); await pg.wait_for_timeout(6000); await pg.evaluate(ADELANTAR); await pg.evaluate(LIMPIAR)
                q = await pg.evaluate("(()=>{const S=__dbg.S(),W=S.W,H=W.hemi;return [H.color.getHexString(),H.groundColor.getHexString(),+H.intensity.toFixed(4),W.sunL.color.getHexString(),+W.sunL.intensity.toFixed(4),S.scene.fog.color.getHexString(),+S.nk.toFixed(3)]})()")
                await pg.evaluate("(()=>{const S=__dbg.S();S.renderer.render=window.__R;const n=performance.now();S.last=n-33;W3.loop(n);})()"); await pg.screenshot(path=os.path.join(sal, f'{rama}-{k}.jpg'), type='jpeg', quality=82, timeout=120000); await pg.evaluate("__dbg.S().renderer.render=function(){}")
                print(rama, k, q, flush=True)
            print('errores', errs); await ctx.close()
        await b.close()
asyncio.run(solo())
