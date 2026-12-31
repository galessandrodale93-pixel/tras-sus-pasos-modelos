#!/usr/bin/env python3
"""Huella del mundo recién armado: un resumen de cada objeto (geometría, matriz, material, sombras), de los choques y de los adornos pedidos.
Sirve para probar que un cambio de carga deja el mundo IDÉNTICO: primero base contra base, después base contra cambio.
Uso:  python3 docs/agentes-web/huella.py SALIDA.json hero|kids        (REPO_JUEGO=/otra/copia)
      python3 docs/agentes-web/huella.py --comparar A.json B.json
El azar de three.js (los uuid) va aparte del azar del juego: así crear menos objetos no corre el azar del juego.
Los objetos dentro de un choque se anotan como «obj»: su uuid cambia aunque el choque sea el mismo (daba 14 diferencias falsas).
Si una corrida trae otra cantidad de objetos, llegó una descarga antes: repetir, también pasa en la base."""
import sys, os, json
if sys.argv[1] == '--comparar':
    A, B = (json.load(open(f)) for f in sys.argv[2:4]); dif = 0
    for k in A:
        if isinstance(A[k], list):
            n = sum(1 for x, y in zip(A[k], B[k]) if x != y) + abs(len(A[k]) - len(B[k])); dif += n; print(f'{k}: {len(A[k])} y {len(B[k])} · distintos {n}')
            for x, y in [(x, y) for x, y in zip(A[k], B[k]) if x != y][:4]: print('   A', x, '\n   B', y)
        else: print(f'{k}: {A[k]} / {B[k]}'); dif += A[k] != B[k]
    print('DIFERENCIAS', dif); sys.exit(dif > 0)
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
JS = """;window.__huella=function(S){const f=new Float64Array(1),u=new Uint32Array(f.buffer);
 const H=()=>{let a=2166136261,b=5381;return{n(v){if(typeof v!=='number'){this.s(String(v));return;}f[0]=v===0?0:v;a=Math.imul(a^u[0],16777619);a=Math.imul(a^u[1],16777619);b=(Math.imul(b,33)^u[0]^Math.imul(u[1],31))|0;},s(t){for(let i=0;i<t.length;i++){a=Math.imul(a^t.charCodeAt(i),16777619);b=(Math.imul(b,33)+t.charCodeAt(i))|0;}},r(L){for(let i=0;i<L.length;i++)this.n(L[i]);},f(){return (a>>>0).toString(36)+(b>>>0).toString(36);}}};
 const GC=new Map(),MC=new Map();
 const geo=g=>{if(!g)return '-';if(GC.has(g))return GC.get(g);const h=H();for(const k of Object.keys(g.attributes).sort()){const A=g.attributes[k];h.s(k+A.itemSize+A.count);h.r(A.array||A.data.array);}if(g.index){h.s('i');h.r(g.index.array);}(g.groups||[]).forEach(q=>h.r([q.start,q.count,q.materialIndex]));const v=h.f();GC.set(g,v);return v;};
 const mat=m=>{if(!m)return '-';if(Array.isArray(m))return m.map(mat).join(',');if(MC.has(m))return MC.get(m);const h=H();for(const k of ['type','roughness','metalness','opacity','transparent','side','depthWrite','alphaTest','flatShading','emissiveIntensity'])h.s(k+m[k]);for(const k of ['color','emissive'])if(m[k])h.n(m[k].getHex());for(const k of ['map','normalMap','roughnessMap','alphaMap'])if(m[k]){h.s(k);h.r([m[k].repeat.x,m[k].repeat.y]);}const v=h.f();MC.set(m,v);return v;};
 S.scene.updateMatrixWorld(true);const O=[];let tri=0;S.scene.traverse(o=>{const h=H();h.r(o.matrixWorld.elements);if(o.instanceMatrix)h.r(o.instanceMatrix.array);if(o.instanceColor)h.r(o.instanceColor.array);const g=geo(o.geometry);if(o.geometry){const G=o.geometry;tri+=(G.index?G.index.count:G.attributes.position?G.attributes.position.count:0)/3*(o.count||1);}O.push([o.type,o.name||'',+o.visible,+o.castShadow,+o.receiveShadow,o.renderOrder,h.f(),g,mat(o.material)].join(' '));});
 const num=L=>(L||[]).map(c=>{const h=H();h.s(JSON.stringify(c,function(k,v){const q=this[k];return q&&typeof q==='object'&&(q.isObject3D||q.isMaterial)?'obj':v===0?0:v;})||'');return h.f();});
 const F=window.__dbgF||{};let al=[];for(let i=0;i<4000;i++){const x=(i*7919%2600)-1300,z=80-(i*104729%2600);al.push(S.W.hAt(x,z)||0);}
 window.__hu={objetos:O,choques:num(S.cols),adornos:num(F.poiProps),pisos:num(S.floors),rampas:num(S.ramps),alturas:al,triangulos:tri,azar:Math.random()};};
"""
MARCA = "  vivoStart();\n  cv.addEventListener('webglcontextlost'"
_s2 = servir
async def servir(route):
    f = local(route.request.url)
    if f and f.endswith('app/walk3d.js') and os.path.isfile(f):
        body = open(f, encoding='utf-8').read(); assert body.count(MARCA) == 1
        body = body.replace(MARCA, "  window.__dbgF = FLORA; if (!window.__hu) { window.__casas = [__ncasas, __npuestas]; __huella(S); }\n" + MARCA)
        body = body.replace('function vHouse(R, o) {', 'function vHouse(R, o) { __ncasas++;', 1).replace('function placeV(scene, H, x, z, rot, y) {', 'function placeV(scene, H, x, z, rot, y) { __npuestas++;', 1)
        body = body.replace('const armar = () => {', 'const armar = () => { __narmadas++;', 1)
        body = body.replace('function dayNow() {', 'function dayNow() { return { i: 1, prev: 0, k: 1 };', 1) + '\nwindow.__dbg = { ' + DBG + ', guiaShow, guiaReady, THINK, qSet };\nvar __ncasas = 0, __npuestas = 0, __narmadas = 0; window.__arm = () => __narmadas;\n' + JS
        return await route.fulfill(body=body, headers={'content-type': 'text/javascript', 'access-control-allow-origin': '*'})
    if f and f.endswith('three.module.js') and os.path.isfile(f):
        body = open(f, encoding='utf-8').read().replace('Math.random()', '__azar3()') + "\nfunction __azar3(){let s=(__azar3.s=((__azar3.s||9)+0x6D2B79F5)|0);let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}\n"
        return await route.fulfill(body=body, headers={'content-type': 'text/javascript', 'access-control-allow-origin': '*'})
    return await _s2(route)
async def solo():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (Linux; Android 14; moto g04s) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36')
        await ctx.route('**/*', servir); await ctx.add_init_script(INI % json.dumps(APAR['flojo'])); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        os.environ['ASIENTO'] = '0'; await entrar1(pg, sys.argv[2]); r = await pg.evaluate('__hu')
        json.dump(r, open(sys.argv[1], 'w')); print(sys.argv[2], {k: (len(v) if isinstance(v, list) else v) for k, v in r.items()}, 'casas pedidas y puestas', await pg.evaluate('__casas'), 'armadas aparte', await pg.evaluate('__arm()'), 'errores', errs, flush=True); await b.close()
asyncio.run(solo())
