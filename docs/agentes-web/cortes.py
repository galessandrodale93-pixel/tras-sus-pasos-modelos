#!/usr/bin/env python3
"""Cortes de red simulados en el suelo pintado. Uso: python3 docs/agentes-web/cortes.py kids-flojo:corte2 hero-flojo:sin kids-flojo:siempre kids-flojo:offline ...
  sin     sin cortes · corte2   fallan los 2 primeros pedidos de la lista y el primero de cada parcela de afuera
  siempre la lista falla siempre: cuenta pedidos en 125 s · offline  la primera falla y el aparato queda sin conexión 40 s
Da franjas y parcelas pintadas a los 30 s de la primera falla, y cuántas veces se pidió la lista. REPO_JUEGO=/otra/copia mide otra versión · FOTOS=carpeta · SOLO_INICIO=1 no va a las parcelas"""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
DBG = DBG + ', PINT'
CUENTA = "(()=>{const T=[...__dbg.OL.tiles.values()];return {franjas:__dbg.PINT.L.filter(e=>e.st===2).length,lista:!!(__dbg.PINT.man&&__dbg.PINT.man.f),parcelas:T.filter(t=>t.pm).length,trabadas:T.filter(t=>t.ps===1&&!t.pm).length}})()"
async def caso(p, que):
    conf, modo = que.split(':'); rama, ap = conf.split('-'); A = APAR[ap]; ped = []; parc = {}; t0 = [None]
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ctx = await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (Linux; Android 14; moto g04s) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36')
    async def ruta(route):
        u = route.request.url
        if u.endswith('/franjas.json'):
            ped.append(round(time.time() - T0, 1))
            if modo == 'siempre' or (modo == 'corte2' and len(ped) <= 2) or (modo == 'offline' and len(ped) <= 1):
                t0[0] = t0[0] or time.time(); return await route.abort('connectionreset')
        if modo == 'corte2' and '/pintado/' in u and '/f/' in u:
            parc[u] = parc.get(u, 0) + 1
            if parc[u] == 1: return await route.abort('connectionreset')
        return await servir(route)
    T0 = time.time(); await ctx.route('**/*', ruta); await ctx.add_init_script(INI % json.dumps(A)); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    if modo == 'offline': await ctx.add_init_script("(()=>{let on=true;Object.defineProperty(Navigator.prototype,'onLine',{get:()=>on,configurable:true});window.__red=v=>{on=v;dispatchEvent(new Event(v?'online':'offline'))};})()")
    en = await entrar1(pg, rama); await pg.evaluate(APAGAR)
    if modo == 'offline': await pg.evaluate('__red(false)')
    for _ in range(3): await pg.evaluate(LIMPIAR); await pg.wait_for_timeout(500)
    r = {}
    if modo == 'offline':
        n0 = len(ped); await pg.wait_for_timeout(40000); r['pedidosSinConexion'] = len(ped) - n0; await pg.evaluate('__red(true)'); await pg.wait_for_timeout(2000)
    if modo == 'siempre': await pg.wait_for_timeout(max(0, int(1000 * (125 - (time.time() - t0[0])))))
    else:
        espera = 30 - (time.time() - t0[0]) if t0[0] else 0
        if espera > 0: await pg.wait_for_timeout(int(espera * 1000))
    await pg.evaluate(ADELANTAR); r.update(await pg.evaluate(CUENTA)); r['pedidosLista'] = len(ped); r['cuando'] = ped; r['errores'] = errs
    if modo in ('sin', 'corte2') and not os.environ.get('SOLO_INICIO'):  # una parcela pintada de las tierras de afuera
        r['parcelaElegida'] = await pg.evaluate("(()=>{const f=__dbg.PINT.man&&__dbg.PINT.man.f;if(!f)return '';const L=Object.keys(f),k=L.sort()[L.length>>1],[s,i,j]=k.split('_').map(Number),O=__dbg.OL,x0=s>0?O.X1+i*O.T:-O.X1-(i+1)*O.T,z1=O.Z1-j*O.TZ,S=__dbg.S(),a=S.av.position;a.x=x0+O.T/2;a.z=z1-O.TZ/2;a.y=S.W.hAt(a.x,a.z);S.gy=null;return k;})()")
        for _ in range(2): await pg.evaluate(ADELANTAR); await pg.wait_for_timeout(8000)
        await pg.evaluate(ADELANTAR); q = await pg.evaluate(CUENTA); r['parcelas'], r['trabadas'], r['fallaron'] = q['parcelas'], q['trabadas'], len(parc)
    if os.environ.get('FOTOS'):
        os.makedirs(os.environ['FOTOS'], exist_ok=True); await pg.evaluate(LIMPIAR); await pg.evaluate("(()=>{const S=__dbg.S();S.renderer.render=window.__R;const t=performance.now();S.last=t-33;W3.loop(t);})()"); await pg.screenshot(path=os.path.join(os.environ['FOTOS'], f'{conf}-{modo}.jpg'), type='jpeg', quality=82, timeout=120000)
    print(que, en, json.dumps(r, ensure_ascii=False), flush=True); await b.close()
async def solo():
    async with async_playwright() as p:
        for q in sys.argv[1:]: await caso(p, q)
asyncio.run(solo())
