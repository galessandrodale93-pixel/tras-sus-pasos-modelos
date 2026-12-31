#!/usr/bin/env python3
"""Suelo pintado: ¿queda alguna imagen abierta de una franja ya soltada? Aparato de más de 4 GB, recorre 20 franjas de ida por el camino.
Uso: python3 docs/agentes-web/pintado_vivas.py hero kids   (REPO_JUEGO=/otra/copia prueba otra versión)"""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
DBG = DBG + ', PINT, OL'
GANCHO = """(()=>{const V=window.__vivas=new Set(),P=new WeakSet(),cib=window.createImageBitmap,bl=Response.prototype.blob;window.__abiertas=0;Response.prototype.blob=async function(){const b=await bl.call(this);if(/\\/pintado\\//.test(this.url))P.add(b);return b;};
 window.createImageBitmap=async function(b){const r=await cib.apply(window,arguments);if(P.has(b)){V.add(r);window.__abiertas++;}return r;};const c=ImageBitmap.prototype.close;ImageBitmap.prototype.close=function(){V.delete(this);return c.call(this);};})()"""
CUENTA = """(()=>{const U=new Set();__dbg.PINT.L.forEach(e=>{if(e.st===2&&e.mat)U.add(e.mat.userData.tex.image)});for(const T of __dbg.OL.tiles.values())if(T.pm)U.add(T.pm.userData.tex.image);let s=0;__vivas.forEach(i=>{if(!U.has(i))s++});return {abiertas:__abiertas,vivas:__vivas.size,enUso:U.size,sueltas:s,bajando:__dbg.PINT.busy};})()"""
async def solo():
    async with async_playwright() as p:
        for rama in sys.argv[1:]:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            ctx = await b.new_context(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36')
            await ctx.route('**/*', servir); await ctx.add_init_script(INI % json.dumps(APAR['bueno'])); await ctx.add_init_script(GANCHO); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await entrar1(pg, rama); await pg.evaluate("(()=>{window.__R=1;const R=__dbg.S().renderer;R.render=function(){};})()"); peor = 0; z0 = await pg.evaluate("__dbg.S().av.position.z"); r = {}
            for k in range(20):
                await pg.evaluate("async z=>{const S=__dbg.S(),a=S.av.position,Q=S.allPts;let m=Q[0];for(const q of Q)if(Math.abs(q[1]-z)<Math.abs(m[1]-z))m=q;a.x=m[0];a.z=m[1];a.y=S.W.hAt(a.x,a.z);S.gy=null;for(let i=0;i<90;i++){const t=performance.now();S.last=t-33;W3.loop(t);await new Promise(r=>setTimeout(r,12));}}", z0 - 64 * (k + 1))
                r = await pg.evaluate(CUENTA); peor = max(peor, r['sueltas'])
            for _ in range(20):  # que terminen las bajadas en curso
                await pg.evaluate("async()=>{const S=__dbg.S();for(let i=0;i<20;i++){const t=performance.now();S.last=t-33;W3.loop(t);await new Promise(r=>setTimeout(r,12));}}"); r = await pg.evaluate(CUENTA)
                if not r['bajando']: break
            print(rama, 'al terminar', r, '· sueltas, peor momento', peor, 'errores', errs, flush=True); await b.close()
asyncio.run(solo())
