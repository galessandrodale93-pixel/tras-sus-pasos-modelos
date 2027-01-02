"""Recorre la web de ensayo como lo haría cada persona, en celular y en computadora. Falla si una página da error, si una ruta se rompe,
si algo se sale de la pantalla o si queda «Cargando». Uso: python3 ensayo/mira.py [carpeta para las capturas] [filtro]. Necesita ensayo/sirve.mjs levantado."""
import json, os, re, sys, urllib.request
from playwright.sync_api import sync_playwright
C = os.environ.get('ENSAYO', 'http://localhost:4400'); SAL = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] != '-' else ''; FIL = sys.argv[2] if len(sys.argv) > 2 else ''
AB = urllib.request.build_opener(urllib.request.ProxyHandler({})); parte = lambda: json.loads(AB.open(C + '/ensayo/parte').read())
PUB = 'index institucional formacion intimidad biblia libro sembradores ubicacion voluntarios inscribirme ingresar privacidad normas reportar kids-hero borrar-cuenta biblioteca armar-devocional iglesias'.split()
ROL = {'': PUB + ['pagar?p=aaaaaaaa-0000-4000-8000-000000000002'], 'alumno': 'pagar?p=aaaaaaaa-0000-4000-8000-000000000002 campus curso?p=aaaaaaaa-0000-4000-8000-000000000001 clase?p=aaaaaaaa-0000-4000-8000-000000000001 perfil diario intimidad biblia biblioteca materiales'.split(), 'tutor': 'campus tutor inscripciones devocionales-panel materiales'.split(), 'raquel': 'tutor finanzas'.split(), 'voluntario': 'campus voluntario intercesion'.split(), 'profe': ['profesor'], 'musico': ['musicos'],
       'direccion': 'campus tutor organizacion finanzas inscripciones edicion sembradores-panel libro-panel musicos-panel juego visitas agentes devocionales-panel estado intercesion clases-2027 capacitacion'.split()}
FUERA = r"""()=>{const W=document.documentElement.clientWidth,o=[];if(document.documentElement.scrollWidth>W+1){const L=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);if(!(r.width>1&&r.right>W+2)||c.position==='fixed'||c.visibility==='hidden')return false;for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement)if(/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX))return false;return true});o.push('se corre de costado '+document.documentElement.scrollWidth+' de '+W+': '+L.slice(0,2).map(e=>e.tagName+'.'+String(e.className).slice(0,30)).join(', '))}
const v=[...document.querySelectorAll('main *')].filter(e=>e.children.length===0&&/^\s*Cargando/.test(e.textContent)&&e.offsetParent!==null&&getComputedStyle(e).visibility!=='hidden');if(v.length)o.push('quedó «'+v[0].textContent.trim().slice(0,40)+'»');return o}"""
mal, n = [], 0
with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}))
    for w, h in ((390, 844), (1366, 768)):
        for rol, L in ROL.items():
            c = b.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 800, has_touch=w < 800, locale='es-AR', timezone_id='America/Argentina/Buenos_Aires', reduced_motion='reduce', service_workers='block')
            c.route('**/*', lambda r: r.continue_() if r.request.url.startswith((C, 'data:', 'blob:')) else r.abort())
            g = c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e).split('\n')[0][:160])); g.on('response', lambda r: er.append(f'{r.status} en {r.url[len(C):][:70]}') if r.status >= 500 or (r.status == 404 and r.url.startswith(C) and not re.search(r'\.(png|jpg|mp3|svg)', r.url) and '/api/musicos' not in r.url) else None)
            if rol: g.goto(f'{C}/ensayo/entra?rol={rol}&a=/privacidad.html'); g.wait_for_url('**/privacidad.html')
            for u in L:
                k = f'{w} {rol or "visita"} {u}'
                if FIL and FIL not in k: continue
                er.clear(); n += 1
                try: g.goto(C + '/' + u.replace('?', '.html?') + ('' if '?' in u else '.html'), wait_until='load', timeout=20000); g.wait_for_timeout(1800); x = g.evaluate(FUERA) + [y for y in dict.fromkeys(er)]
                except Exception as e: x = ['no abrió: ' + str(e).split('\n')[0][:120]]
                q = re.sub(r'^.*/|\.html.*$', '', g.url)
                if q != u.split('?')[0] and not x: x = [f'mandó a {q}']
                print('ok ' if not x else 'MAL', k, ' · '.join(x), flush=True); mal += [(k, y) for y in x]
                if SAL: os.makedirs(SAL, exist_ok=True); g.screenshot(path=f'{SAL}/{re.sub(r'\W+', '-', k)[:60]}.png')
            c.close()
    b.close()
P = parte(); print(f'{n} páginas, {len(mal)} problemas · rutas con falla: {P["fallas"] or "ninguna"} · afuera: {P["afuera"] or "nada"}'); sys.exit(1 if mal or P['fallas'] else 0)
