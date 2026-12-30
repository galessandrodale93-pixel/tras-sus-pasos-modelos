#!/usr/bin/env python3
"""¿La imagen del suelo abierta fuera del hilo queda igual que por el camino de siempre? Compara píxel a píxel todas las franjas (a 512) y 60 parcelas."""
import asyncio, os, glob, http.server, threading, functools
from playwright.async_api import async_playwright
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'app', 'pintado'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = """async L=>{const out=[];for(const [u,an] of L){const im=new Image();im.src=u;await im.decode();const W=an||im.width,H=an?an/4:im.height;
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,W,H);const A=x.getImageData(0,0,W,H).data;
 const op={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'};if(an){op.resizeWidth=an;op.resizeHeight=an/4;op.resizeQuality='medium';}
 const b=await createImageBitmap(await (await fetch(u)).blob(),op),d=document.createElement('canvas');d.width=W;d.height=H;const y=d.getContext('2d',{willReadFrequently:true});y.translate(0,H);y.scale(1,-1);y.drawImage(b,0,0);const B=y.getImageData(0,0,W,H).data;
 let s=0,m=0,cA=0,cB=0;for(let i=0;i<A.length;i++){if(i%4===3)continue;const q=Math.abs(A[i]-B[i]);s+=q;m=Math.max(m,q);cA+=A[i];cB+=B[i];}const n=A.length*.75;out.push([s/n,m,(cB-cA)/n,b.width,cA/n]);}return out;}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(); base = f'http://127.0.0.1:{srv.server_port}/'; await pg.goto(base)
        for m in ('hero', 'kids'):
            fr = [base + os.path.relpath(f, R) for f in sorted(glob.glob(f'{R}/{m}/*.webp'))]; pa = [base + os.path.relpath(f, R) for f in sorted(glob.glob(f'{R}/{m}/f/*.webp'))][::22][:60]
            for n, L, an in (('franjas', fr, 512), ('parcelas', pa, 0)):
                r = await pg.evaluate(JS, [[u, an] for u in L]); print(m, n, len(r), 'diferencia media peor', round(max(x[0] for x in r), 2), 'media', round(sum(x[0] for x in r) / len(r), 2), 'corrimiento de brillo peor', round(max(abs(x[2]) for x in r), 2), 'de 255 · brillo medio', round(sum(x[4] for x in r) / len(r), 1))
        await b.close()
asyncio.run(main())
