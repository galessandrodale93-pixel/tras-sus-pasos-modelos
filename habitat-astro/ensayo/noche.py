"""Ronda nocturna: entra a cada sección de Everoom, Deeperoom y Preacheroom y a las páginas públicas, en celular y computadora, y anota lo que un visitante vería mal:
errores, imágenes rotas, enlaces a páginas que no existen, cosas que se salen de la pantalla, botones sin nombre, texto muy chico y secciones vacías.
Uso: python3 ensayo/noche.py CARPETA [ANCHOxALTO] (deja capturas e informe.json). Necesita ensayo/sirve.mjs levantado. No publica ni cambia nada."""
import json, os, re, sys, urllib.request
from playwright.sync_api import sync_playwright
C = os.environ.get('ENSAYO', 'http://localhost:4400'); SAL = sys.argv[1]; os.makedirs(SAL, exist_ok=True)
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'habitat-web')
lee = lambda f: open(os.path.join(WEB, f), encoding='utf8').read()
EV = re.findall(r"\['(\w+)','", re.search(r'const NV=(\[\[.*?\]\]);', lee('biblioteca.html')).group(1))
SEC = lambda f: list(dict.fromkeys(re.findall(r'href="#([\w-]+)"', lee(f))))
RUTAS = ['biblioteca.html#' + v for v in EV if v != 'intimidad'] + ['intimidad.html'] + ['intimidad.html#' + v for v in SEC('intimidad.html')] + ['preacheroom.html'] + ['preacheroom.html#' + v for v in 'preparar aprender cuaderno predicas libros'.split()] + [f + '.html' for f in 'index institucional formacion libro sembradores ubicacion voluntarios inscribirme ingresar kids-hero'.split()]
MIRA = r"""()=>{const o=[],W=document.documentElement.clientWidth,ve=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>1&&r.height>1&&c.visibility!=='hidden'&&+c.opacity>.05&&e.checkVisibility()},ds=e=>(e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+'.'+String(e.className.baseVal??e.className).trim().split(/\s+/)[0]+' «'+(e.textContent||e.alt||'').trim().slice(0,40)+'»');
if(document.documentElement.scrollWidth>W+1)o.push(['grave','se corre de costado: '+document.documentElement.scrollWidth+' de '+W]);
for(const i of document.images)if(i.complete&&!i.naturalWidth&&i.src.startsWith(location.origin)&&ve(i))o.push(['grave','imagen rota: '+i.src.replace(location.origin,'')]);
for(const b of document.querySelectorAll('button,a[href]'))if(ve(b)&&!(b.textContent.trim()||b.getAttribute('aria-label')||b.title||b.querySelector('img[alt]:not([alt=""]),svg[aria-label]')))o.push(['medio','sin nombre: '+b.outerHTML.slice(0,90)]);
const ch=new Map;for(const e of document.querySelectorAll('body *')){if(e.closest('svg,canvas'))continue;if(![...e.childNodes].some(n=>n.nodeType==3&&n.data.trim().length>2)||!ve(e))continue;const f=parseFloat(getComputedStyle(e).fontSize);if(f<11.5)ch.set(ds(e).split(' «')[0],ds(e)+' '+f+'px');const c=getComputedStyle(e);if(/hidden|clip/.test(c.overflowX)&&e.scrollWidth>e.clientWidth+3&&c.textOverflow!='ellipsis'&&e.clientWidth>20)ch.set('c'+ds(e).split(' «')[0],'texto cortado: '+ds(e))}
for(const v of[...ch.values()].slice(0,6))o.push(['leve',v]);
const m=document.querySelector('main')||document.body;if(m.innerText.trim().length<40)o.push(['grave','sección vacía']);if([...m.querySelectorAll('*')].some(e=>!e.children.length&&/^\s*(Cargando|undefined|NaN|\[object)/.test(e.textContent)&&ve(e)))o.push(['grave','quedó «Cargando» o un dato sin completar']);return o}"""
AJENO = re.compile(r"/js/wix/|'localStorage' property from 'Window'")  # propio del ensayo: módulos que arma la publicación y mapas de Google bloqueados
inf = []
urllib.request.build_opener(urllib.request.ProxyHandler({})).open(C + '/ensayo', timeout=10)  # si el ensayo no está levantado, corta acá
with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}))
    enl = {}
    for w, h in [(360, 740), (390, 844), (1366, 768)] if len(sys.argv) < 3 else [tuple(map(int, sys.argv[2].split('x')))]:
        c = b.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 800, has_touch=w < 800, locale='es-AR', reduced_motion='reduce', service_workers='block')
        c.route('**/*', lambda r: r.continue_() if r.request.url.startswith((C, 'data:', 'blob:')) else r.abort())
        c.add_init_script("for(const k of['hb-rec15','habitat:recorrido3'])localStorage.setItem(k,'1')")
        for u in RUTAS:
            g = c.new_page(); er = []
            g.on('pageerror', lambda e: er.append(['grave', 'error: ' + str(e).split('\n')[0][:160]]))
            g.on('response', lambda r: er.append(['grave' if r.status >= 500 or '/api/' not in r.url else 'leve', f'{r.status} en {r.url[len(C):][:90]}']) if r.status >= 400 else None)
            try:
                g.goto(f'{C}/{u}', wait_until='load', timeout=25000); g.wait_for_timeout(2200)
                for y in range(0, 6): g.mouse.wheel(0, 900); g.wait_for_timeout(120)
                g.wait_for_timeout(500); x = g.evaluate(MIRA) + er
                for a in g.evaluate("[...document.querySelectorAll('a[href]')].filter(a=>a.origin==location.origin).map(a=>a.pathname)"): enl.setdefault(a, u)
                g.evaluate('scrollTo(0,0)'); g.wait_for_timeout(150); g.screenshot(path=f"{SAL}/{w}-{re.sub(r'\W+', '-', u)}.png", full_page=w != 360)
            except Exception as e: x = [['grave', 'no abrió: ' + str(e).split('\n')[0][:120]]]
            for t in {json.dumps(y, ensure_ascii=False) for y in x if not AJENO.search(y[1])}: inf.append([w, u, *json.loads(t)])
            g.close()
        c.close()
    for a, u in enl.items():
        f = 'index.html' if a == '/' else a.strip('/')
        if not (os.path.exists(os.path.join(WEB, f)) or os.path.exists(os.path.join(WEB, f + '.html'))): inf.append([0, u, 'medio', 'enlace que no encuentra archivo: ' + a])
    b.close()
J = {}
for w, u, n, t in inf: J.setdefault((n, t), []).append(f'{w} {u}')
R = sorted(({'nivel': n, 'que': t, 'donde': d} for (n, t), d in J.items()), key=lambda x: ('grave', 'medio', 'leve').index(x['nivel']))
json.dump(R, open(f'{SAL}/informe.json', 'w'), ensure_ascii=False, indent=1)
print(len(RUTAS), 'secciones', 'vistas ·', {n: sum(x['nivel'] == n for x in R) for n in ('grave', 'medio', 'leve')})
for x in R: print(x['nivel'].upper(), x['que'], '·', len(x['donde']), 'vistas, por ejemplo', x['donde'][0])
