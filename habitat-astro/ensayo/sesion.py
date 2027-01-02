# La cuenta abierta en www.habitat-cfm.org tiene que llegar siempre a deeperoom., everoom. y preacheroom., sin que vuelva el cartel «Seguí con tu cuenta».
# Sirve los archivos de habitat-web en las cuatro direcciones, sin conexión ni datos reales. Uso: python3 ensayo/sesion.py [chromium|webkit]
import asyncio, json, mimetypes, os, sys, time
from playwright.async_api import async_playwright
W = os.environ.get('SESION_WEB') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../habitat-web'); MOTOR = (sys.argv + ['chromium'])[1]
R = {'deeperoom': '/intimidad.html', 'everoom': '/biblioteca.html', 'preacheroom': '/preacheroom.html'}
CARTEL = "!!document.querySelector('#hbIn[open],#lu[open][data-fijo=\"1\"]')"; malas = []
SES = lambda: json.dumps({'a': 'x', 'r': 'y', 'e': int(time.time()) + 9000})

async def caso(p, yo, nombre, demora=0, sinref=False, cae=False, cuenta=True):
    b = await (p.webkit.launch() if MOTOR == 'webkit' else p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox']))
    c = await b.new_context(viewport={'width': 390, 'height': 800}, service_workers='block'); cargas = []
    async def ruta(r):
        u = r.request.url; h = u.split('/')[2]; q = u.split(h, 1)[1].split('?')[0].split('#')[0]
        try:
            if not h.endswith('habitat-cfm.org'): return await r.abort()
            if q.startswith('/api/'): return await r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body='{}')
            if q == '/puente.html':
                if cae: return await r.abort()
                await asyncio.sleep(demora)
            f = W + (R[yo] if q == '/' else q)
            if not os.path.isfile(f): return await r.fulfill(status=404, body='')
            hd = {'content-type': (mimetypes.guess_type(f)[0] or 'text/plain') + '; charset=utf-8'}
            if sinref: hd['referrer-policy'] = 'no-referrer'
            await r.fulfill(status=200, headers=hd, body=open(f, 'rb').read())
        except Exception: pass
    await c.route('**/*', ruta); g = await c.new_page()
    g.on('request', lambda q: cargas.append(q.url) if q.is_navigation_request() and q.frame == g.main_frame else None)
    sub = 'https://%s.habitat-cfm.org/' % yo
    await g.goto(sub); await g.wait_for_timeout(2500 + demora * 1000)
    await g.evaluate("localStorage.setItem('hb-muro','1');localStorage.setItem('hb-uso','119|'+Date.now());sessionStorage.setItem('hb-uso','119')")
    w = await c.new_page(); await w.goto('https://www.habitat-cfm.org/ingresar.html?x=1')
    if cuenta: await w.evaluate("s=>{localStorage.setItem('habitat:mtok',s);localStorage.setItem('habitat:ses','s1')}", SES())
    # vuelve de ingresar, por el mismo camino que arma la web
    del cargas[:]; await g.evaluate("location.href='https://www.habitat-cfm.org%s'" % R[yo])
    vio = False; fin = time.time() + (27 if cae else 17 + demora)
    while time.time() < fin:
        await g.wait_for_timeout(400)
        try: vio = vio or await g.evaluate("(location.hostname!=='www.habitat-cfm.org')&&" + CARTEL)
        except Exception: pass
    d = await g.evaluate("({s:!!localStorage.getItem('habitat:mtok'),v:getComputedStyle(document.documentElement).visibility,h:location.hostname})")
    espera = cuenta and not cae  # sin cuenta tiene que salir el cartel; en Everoom puede esperar a que termine la bienvenida, así que ahí no se exige
    bien = d['s'] == espera and (not vio if espera else vio or cae or yo == 'everoom') and d['v'] == 'visible' and d['h'].startswith(yo) and len(cargas) <= int(os.environ.get('TOPE', 7))
    if bien and espera and nombre == 'normal':  # al salir de la cuenta en la web, este espacio se entera
        await w.evaluate("localStorage.removeItem('habitat:mtok');localStorage.removeItem('habitat:ses')"); await g.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await g.wait_for_timeout(6000)
        bien = not await g.evaluate("!!localStorage.getItem('habitat:mtok')"); d['salir'] = bien
    print(('ok   ' if bien else 'MAL  ') + yo, nombre, json.dumps({**d, 'cartel': vio, 'cargas': len(cargas), **({'u': cargas} if os.environ.get('VER') else {})}), flush=True)
    if not bien: malas.append(yo + ' ' + nombre)
    await b.close()

async def main():
    async with async_playwright() as p:
        for yo in R:
            await asyncio.gather(caso(p, yo, 'normal'), caso(p, yo, 'sin decir de dónde viene', sinref=True), caso(p, yo, 'web lenta', demora=7))
            await asyncio.gather(caso(p, yo, 'sin cuenta', cuenta=False), caso(p, yo, 'la web no contesta', cae=True))
asyncio.run(main()); print('Sesión:', 'hay fallas' if malas else 'todo bien', malas); sys.exit(1 if malas else 0)
