import asyncio,re,sys,collections,time
from urllib.parse import urlparse
from playwright.async_api import async_playwright
MODO=sys.argv[1]
SALT="""(()=>{for(const t of [/Saltar/i,/Saltear/i]){[...document.querySelectorAll('button,a,div')].filter(b=>b.children.length<3&&t.test(b.textContent.trim())&&b.textContent.trim().length<12).forEach(x=>{try{x.click()}catch(e){}})}})()"""
async def una(p,rama,movil,sw):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    kw=dict(service_workers='allow' if sw else 'block',locale='es-AR')
    if movil:kw.update(viewport={'width':844,'height':390},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36')
    else:kw.update(viewport={'width':1100,'height':620})
    c=await b.new_context(**kw)
    if MODO=='ensayo':
        html=open('tools/ensayo-mudanza/jugar.html',encoding='utf-8').read()
        async def r(route):await route.fulfill(body=html,headers={'content-type':'text/html; charset=utf-8'})
        await c.route(re.compile(r'habitat-cfm\.org/jugar(\.html)?(\?|$)'),r)
    g=await c.new_page();H=collections.Counter();mal=[];err=[];gj=[]
    def resp(x):
        h=urlparse(x.url).hostname or '';k=h+('/j' if '/j/' in x.url and 'tsp-assets' in h else '');H[k]+=1
        if x.url.split('?')[0].endswith('/app/game.js'):gj.append((h,x.status))
        if x.status>=400:mal.append(f'{x.status} {x.url[:150]}')
    c.on('response',resp);c.on('requestfailed',lambda x:mal.append('CAE '+x.url[:140]+' '+str(x.failure)[:50]));g.on('pageerror',lambda e:err.append(str(e)[:200]))
    t=time.time();await g.goto('https://www.habitat-cfm.org/jugar.html?tester=galilea2611',wait_until='domcontentloaded');await g.wait_for_timeout(9000)
    await g.evaluate(f"location.hash='#jugar-{rama}'");await g.wait_for_timeout(28000)
    await g.evaluate("window.W3&&W3.enter&&W3.enter()");await g.wait_for_timeout(45000)
    await g.evaluate("(()=>{const b=[...document.querySelectorAll('button')].find(b=>/Listo/i.test(b.textContent));b&&b.click()})()");await g.wait_for_timeout(12000)
    for _ in range(3):await g.evaluate(SALT);await g.wait_for_timeout(5000)
    st=await g.evaluate("""(()=>{const c=[...document.querySelectorAll('canvas')].map(c=>c.width+'x'+c.height).slice(0,4);return{W3:!!window.W3,claves:window.W3?Object.keys(window.W3).slice(0,12):[],ver:localStorage['tsp:ver'],canvas:c,cuerpo:document.body.className.slice(0,120),hud:!!document.querySelector('.v3mapbtn,.v3baghud,#v3go,#v3joy'),texto:document.body.innerText.replace(/\\s+/g,' ').slice(0,160)}})()""")
    n=f'{MODO}-{rama}-{"celu" if movil else "pc"}{"" if sw else "-sinsw"}'
    try:await g.screenshot(path=f'salida/{n}.jpg',type='jpeg',quality=70,timeout=60000)
    except Exception as e:print('sin foto',str(e)[:80])
    print('=====',n,round(time.time()-t),'s');print('game.js:',gj);print('de dónde:',dict(H));print('estado:',st);print('fallas:',len(mal),mal[:14]);print('errores:',len(err),err[:6],flush=True)
    await b.close();return bool(st['W3'] and st['hud'])
async def main():
    import os;os.makedirs('salida',exist_ok=True)
    async with async_playwright() as p:
        ok=[]
        for a in(('hero',False,True),('kids',False,False),('hero',True,True)):
            try:ok.append(await una(p,*a))
            except Exception as e:print('ROTA',a,str(e)[:300]);ok.append(False)
    print('RESULTADO',ok);sys.exit(0 if all(ok) else 1)
asyncio.run(main())
