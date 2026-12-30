#!/usr/bin/env python3
"""Globo de pensamiento en los juegos de entrada de Kids (y en Hero, que no cambia) y animaciones del emblema según la calidad.
Uso: python3 docs/agentes-web/quieto.py SALIDA [hero kids]   (REPO_JUEGO=/otra/copia prueba otra versión)
Reloj propio: 40 s de juego quieto por juego. Cuenta cuadros con el globo o la ayuda a la vista y frases de pensamiento pedidas al narrador."""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
PREP = """(()=>{const L=new Set([].concat(__dbg.THINK.kids,__dbg.THINK.hx)),v=GAME.vo;window.__fr=0;GAME.vo=function(t){if(L.has(t))window.__fr++;return v.apply(this,arguments);};
 window.__paso=async(seg,f)=>{const S=__dbg.S();let r=null;for(let i=0;i<seg*30;i++){const t=performance.now();S.last=t-33;W3.loop(t);if(i%6===0)await new Promise(r=>setTimeout(r,4));r=f&&f(i);if(r)return i/30;}return null;};})()"""
JUEGO = """async k=>{const A=__dbg.ARR,S=__dbg.S();A.need=0;A.mk=null;A.sig=null;const p=GAME.P();p.inicio={fin:1,g:1,l:1,s:1};if(A.on)__dbg.arrFin(true);S.idleT=0;S.think&&S.think.classList.remove('on');window.__fr=0;
 let g=0,h=0,n=0;if(k){__dbg.arrEmpieza(k);}await __paso(40,()=>{if(k){if(!A.on)return 1;A.on.t=Math.min(A.on.t,5);}n++;g+=S.think.classList.contains('on');h+=S.hint.classList.contains('on');return 0;});
 const q={juego:k?(A.on&&A.on.k):'sin juego',cuadros:n,globo:g,ayuda:h,frases:window.__fr};if(!k)return q;
 __dbg.arrFin(true);A.sig=null;A.par=null;A.mk=null;A.luego=0;S.think.classList.remove('on');q.vuelve=await __paso(45,()=>{A.mk=null;return S.think.classList.contains('on');});return q;}"""
ANIM = "(()=>{const L=document.getAnimations().map(a=>a.animationName).filter(n=>/^cr(Sheen|Bar|Tip)$/.test(n)),c=document.querySelector('#v3crest,.v3crest').getBoundingClientRect();return {lv:__dbg.QUAL.lv,n:L.length,L:L.sort(),caja:[c.left,c.top,c.width,c.height].map(Math.round)};})()"
async def solo():
    sal = os.path.abspath(sys.argv[1]); os.makedirs(sal, exist_ok=True); EM = bool(os.environ.get('EMBLEMA')); A = APAR['bueno' if EM else 'flojo']  # EMBLEMA=1: solo el emblema, en un celular que llega a Medio
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for rama in sys.argv[2:] or ['hero', 'kids']:
            ctx = await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True)
            await ctx.route('**/*', servir); await ctx.add_init_script(INI % json.dumps(A)); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await entrar1(pg, rama); await pg.evaluate(APAGAR)
            for _ in range(8): await pg.evaluate(LIMPIAR); await pg.wait_for_timeout(900)  # en Hero la historia de entrada se abre sola a los pocos segundos
            for m in ['bajo', 'medio', 'bajo', 'medio'] if EM else ['bajo']:
                await pg.evaluate("m=>{const p=GAME.P();p.bonus=40;GAME.save();GAME.refreshHud&&GAME.refreshHud();__dbg.qSet(m)}", m); await pg.wait_for_timeout(1500); print(rama, 'emblema en', m, await pg.evaluate(ANIM), flush=True)
                await pg.screenshot(path=os.path.join(sal, f'emblema-{rama}-{m}.jpg'), type='jpeg', quality=90, clip={'x': 0, 'y': 0, 'width': 260, 'height': 80}, timeout=120000)
            if EM: print(rama, 'errores', errs, flush=True); await ctx.close(); continue
            await pg.evaluate(PREP)
            for k in ([None] if rama == 'hero' else [None, 'corderos', 'ritmo', 'saltar', 'estrellas', 'panes']):
                await pg.evaluate(LIMPIAR); print(rama, await pg.evaluate('(' + JUEGO + ')(' + json.dumps(k) + ')'), flush=True)
                if k == 'corderos':
                    await pg.evaluate("k=>{__dbg.arrEmpieza(k)}", k); await pg.evaluate("(async()=>{await __paso(34,()=>{const o=__dbg.ARR.on;if(o)o.t=Math.min(o.t,5)});const R=__dbg.S().renderer;R.render=window.__R;const n=performance.now();__dbg.S().last=n-33;W3.loop(n);R.render=function(){};})()"); await pg.wait_for_timeout(600); await pg.screenshot(path=os.path.join(sal, 'globo-' + k + '.jpg'), type='jpeg', quality=85, timeout=120000)
            print(rama, 'errores', errs, flush=True); await ctx.close()
        await b.close()
asyncio.run(solo())
