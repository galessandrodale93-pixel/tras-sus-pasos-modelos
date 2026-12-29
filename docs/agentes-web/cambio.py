#!/usr/bin/env python3
"""De Kids a Hero en la misma pestaña con un juego de entrada en marcha: ¿queda algo del juego puesto y se abre una parada?
Uso: python3 docs/agentes-web/cambio.py SALIDA [juego ...]   (REPO_JUEGO=/otra/copia prueba otra versión)"""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
JUEGO = "async k=>{const A=__dbg.ARR,S=__dbg.S();A.need=0;const p=GAME.P();p.inicio={fin:1,g:1,l:1,s:1};if(A.on)__dbg.arrFin(true);__dbg.arrEmpieza(k);for(let i=0;i<60;i++){const t=performance.now();S.last=t-33;W3.loop(t);if(i%6===0)await new Promise(r=>setTimeout(r,10));}return A.on?A.on.k:null;}"
MIRA = """(async()=>{const S=__dbg.S(),A=__dbg.ARR,g=GAME;for(let i=0;i<130;i++){const t=performance.now();S.last=t-33;W3.loop(t);if(i%6===0)await new Promise(r=>setTimeout(r,10));}
 const q={hero:S.hx,on:A.on?A.on.k:null,piso:A.piso==null?null:+A.piso.toFixed(2),clase:document.body.classList.contains('v3arrOn'),cartel:!!(document.getElementById('v3arr')&&!document.getElementById('v3arr').hidden)};
 const id=__dbg.nodeActive(),m=S.markers[id],a=S.av.position;let abre=0;const viejo=g.arrive;g.arrive=x=>{abre=x;};S.onStop=null;a.x=m.position.x;a.z=m.position.z;try{__dbg.autoEnter();}finally{g.arrive=viejo;}q.parada=id;q.abre=!!abre;return q;})()"""
ESPERA = "k=>!!(window.__dbg&&__dbg.S()&&__dbg.S().av&&__dbg.S().pois&&!!__dbg.S().hx===k&&!document.body.classList.contains('v3lb')&&!document.body.classList.contains('v3boot'))"
async def solo():
    sal = os.path.abspath(sys.argv[1]); os.makedirs(sal, exist_ok=True); bien = 0; L = sys.argv[2:] or ['corderos', 'ritmo', 'saltar', 'estrellas', 'panes']
    async with async_playwright() as p:
        A = APAR['flojo']
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for k in L:
            ctx = await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, is_mobile=True, has_touch=True)
            await ctx.route('**/*', servir); await ctx.add_init_script(INI % json.dumps(A)); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await entrar1(pg, 'kids'); await pg.evaluate(APAGAR); await pg.evaluate(LIMPIAR); dentro = await pg.evaluate('(' + JUEGO + ')("' + k + '")')
            await pg.evaluate("location.hash='#jugar-hero'")
            for _ in range(60):
                await pg.wait_for_timeout(2000)
                if await pg.evaluate('(' + ESPERA + ')(true)'): break
            await pg.wait_for_timeout(4000); await pg.evaluate("(()=>{const R=__dbg.S().renderer;window.__R=R.render;R.render=function(){};})()"); await pg.evaluate(LIMPIAR); q = await pg.evaluate(MIRA); ok = q['hero'] and not q['on'] and q['piso'] is None and not q['clase'] and not q['cartel'] and q['abre']; bien += ok
            for _ in range(6): await pg.evaluate(LIMPIAR); await pg.wait_for_timeout(700)
            await pg.evaluate("(async()=>{const S=__dbg.S();for(let i=0;i<60;i++){const t=performance.now();S.last=t-33;W3.loop(t);if(i%6===0)await new Promise(r=>setTimeout(r,10));}})()"); await pg.evaluate(LIMPIAR)
            await pg.evaluate("(()=>{const S=__dbg.S();S.renderer.render=window.__R;const t=performance.now();S.last=t-33;W3.loop(t);})()"); await pg.screenshot(path=os.path.join(sal, 'hero-' + k + '.jpg'), type='jpeg', quality=82, timeout=120000)
            print('✓' if ok else '✗', 'en Kids:', dentro, '→', q, 'errores', errs, flush=True)
            # y de vuelta a Kids: el juego de entrada tiene que arrancar otra vez (la sala no está en esta prueba: se pone su marca un momento, como hace ella)
            await pg.evaluate("location.hash='#jugar-kids'")
            for _ in range(60):
                await pg.wait_for_timeout(2000)
                if await pg.evaluate('(' + ESPERA + ')(false)'): break
            await pg.wait_for_timeout(4000); await pg.evaluate("(()=>{const R=__dbg.S().renderer;R.render=function(){};})()"); await pg.evaluate(LIMPIAR)
            v = await pg.evaluate("(async()=>{const S=__dbg.S(),A=__dbg.ARR,p=GAME.P();p.inicio={fin:1,g:1,l:1,s:1};const n=async(k,f)=>{for(let i=0;i<k;i++){const t=performance.now();S.last=t-33;W3.loop(t);if(i%4===0)await new Promise(r=>setTimeout(r,12));if(f&&f())break;}};A.on=null;document.body.classList.add('v3lb');await n(3);document.body.classList.remove('v3lb');await n(600,()=>A.on);const q=A.on&&A.on.k;await n(1700,()=>!A.on);return {arranca:q,termina:!A.on,premio:A.seg.length};})()"); print('   de vuelta en Kids:', v, 'errores', errs, flush=True); await ctx.close()
        await b.close(); print('bien', bien, 'de', len(L), flush=True)
asyncio.run(solo())
