#!/usr/bin/env python3
"""Dónde se va el tiempo entre «Jugar» y el primer paso: marcas del armado y perfil de código (funciones más caras) de la entrada, en celular flojo.
Uso: python3 docs/agentes-web/carga.py SALIDA hero kids   (REPO_JUEGO=/otra/copia prueba otra versión · SIN_PLACA=1 no dibuja: deja solo el código del juego · VECES=2 repite)
La nube no tiene placa: con SIN_PLACA=1 los números son solo del procesador, y sirven para comparar antes y después corridos de a pares."""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
SINP = """(()=>{const P=WebGL2RenderingContext.prototype;for(const f of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])P[f]=function(){};})()"""
MIRA = """(()=>{window.__tl=[];const t0=performance.now();setInterval(()=>{const b=document.body;if(!b)return;const s=['v3boot','v3on','v3lb'].filter(c=>b.classList.contains(c)).join('+');const L=window.__tl;if(!L.length||L[L.length-1][0]!==s)L.push([s,Math.round(performance.now())]);},50);
 window.__lt=[];try{new PerformanceObserver(l=>l.getEntries().forEach(e=>__lt.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true});}catch(e){}})()"""
def suma(pr, nombres, propio=False):
    """ms de las funciones nombradas hasta el primer cuadro: con todo lo que llaman, o solo lo propio"""
    N = {n['id']: n for n in pr['nodes']}; par = {c: n['id'] for n in pr['nodes'] for c in n.get('children', [])}; r = {n: 0 for n in nombres}
    for s, d in zip(pr['samples'], pr['timeDeltas']):
        k, vis = s, set()
        while k:
            n = N[k]['callFrame']['functionName']
            if n in r and n not in vis: r[n] += d / 1000; vis.add(n)
            k = None if propio else par.get(k)
    return {k: round(v) for k, v in r.items()}
async def solo():
    sal = os.path.abspath(sys.argv[1]); os.makedirs(sal, exist_ok=True); A = APAR['flojo']
    async with async_playwright() as p:
        for rama in sys.argv[2:] * int(os.environ.get('VECES', '1')):
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            ctx = await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (Linux; Android 14; moto g04s) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36')
            await ctx.route('**/*', servir); await ctx.add_init_script(INI % json.dumps(A)); await ctx.add_init_script(MIRA)
            if os.environ.get('SIN_PLACA'): await ctx.add_init_script(SINP)
            pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); cdp = await ctx.new_cdp_session(pg)
            await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', {'interval': 1000}); await cdp.send('Profiler.start')
            ok = await entrar1(pg, rama); pr = (await cdp.send('Profiler.stop'))['profile']
            arm = await pg.evaluate('__armado'); tl = await pg.evaluate('__tl'); lt = await pg.evaluate('__lt')
            json.dump(pr, open(os.path.join(sal, 'perfil-' + rama + '.cpuprofile'), 'w'))
            print('==', rama, 'entró', ok, 'errores', errs)
            for i, (n, t) in enumerate(arm): print(f'{t:7d}  +{(arm[i+1][1] - t) if i + 1 < len(arm) else 0:6d}  {n}')
            t = dict(arm); jug = [x[1] for x in tl if 'v3on' in x[0] and 'boot' not in x[0]]; ab = [x[1] for x in tl if 'v3boot' in x[0]]; print('RESUMEN', rama, 'de «Jugar» al control', max(jug[-1:] + [t['cuadro dibujado']]) - ab[0], '· mundo y flora → primer cuadro', t['cuadro dibujado'] - t['mundo y flora'], '· → fin del armado', t['primer cuadro'] - t['mundo y flora'], '· con lo que llaman', suma(pr, ['townLayout', 'vHouse', 'heroWorld', 'crowdBake']), '· propio', suma(pr, ['hsh', 'vnoise', 'fbm', 'sstep', 'h0r', 'canyonH', 'quarryH', 'hillH'], True))
            print('pantallas', tl); print('trabas de más de 300 ms', [x for x in lt if x[1] > 300], flush=True)
            await b.close()
asyncio.run(solo())
