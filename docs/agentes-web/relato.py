#!/usr/bin/env python3
"""Relato interrumpido por otra voz: ¿se va el cartel, vuelve la música y siguen los relatos?
Uso: python3 docs/agentes-web/relato.py [hero kids]   (REPO_JUEGO=/otra/copia prueba otra versión). El audio se simula: cada frase «suena» 12 s."""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'medir.py')
src = open(R, encoding='utf-8').read(); src = src[:src.rfind("if __name__ == '__main__'")]
__file__ = R; exec(compile(src, R, 'exec'))
DBG = DBG + ', AU, say, voiceTick, stopVoice'
AUDIO = """(()=>{const P=HTMLMediaElement.prototype,D=Object.getOwnPropertyDescriptor(P,'src');Object.defineProperty(P,'src',{configurable:true,get(){return D.get.call(this);},set(v){if(!/^blob:/.test(v))D.set.call(this,v);}});window.__dur=12000;P.play=function(){const s=this;clearTimeout(s.__t);s.__t=setTimeout(()=>{s.onended&&s.onended();},window.__dur);return Promise.resolve();};const pa=P.pause;P.pause=function(){clearTimeout(this.__t);return pa.call(this);};})()"""
CASO = """async c=>{const A=__dbg.AU,g=GAME,W=ms=>new Promise(r=>setTimeout(r,ms)),el=()=>document.getElementById('v3say'),on=()=>!!el()&&el().classList.contains('on'),tx=()=>el()?el().textContent:'';
 A.voice=true;__dbg.stopVoice();g.voStop();A.prayVoice=false;await W(300);const T='Después de la visita de los magos, José escuchó en sueños que debía huir a Egipto.',L=2500+T.length*55;
 const espera=async(f,max)=>{const t=performance.now();while(performance.now()-t<max){if(f())return +((performance.now()-t)/1000).toFixed(1);await W(50);}return null;};
 const q={caso:c,lectura:+(L/1000).toFixed(1)};__dbg.say(T,'Prueba');await W(1000);q.antes=[on(),A.speaking];
 if(c==='otra'){g.vo('Tu misión','narrador');q.musica=await espera(()=>!A.speaking,14000);q.cartel=await espera(()=>!on(),14000);if(q.cartel!=null)q.cartel=+(q.cartel+(q.musica||0)+1).toFixed(1);q.otraSigue=null;}
 if(c==='dos'){__dbg.say('Segundo relato de prueba, bastante corto.','Dos');await W(1500);q.queda=/Segundo/.test(tx())&&on();q.habla=A.speaking;}
 if(c==='solo'){window.__dur=4000;__dbg.say(T,'Prueba');q.dura=await espera(()=>!on()&&!A.speaking,9000);window.__dur=12000;}
 if(c==='ventana'){const M=document.getElementById('v3sheet'),h=M.hidden;g.vo('Tu misión','narrador');const k=g.voState().cur;M.hidden=false;await W(700);q.cartelFuera=!on();q.otraSigue=g.voState().cur===k&&!!k;M.hidden=h;}
 if(c==='orar'){A.prayVoice=true;A.nextSay=99;g.vo('Tu misión','narrador');await W(500);q.proximo=+A.nextSay.toFixed(1);A.prayVoice=false;}
 __dbg.stopVoice();g.voStop();return q;}"""
async def solo():
    A = APAR['flojo']
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for rama in sys.argv[1:] or ['hero', 'kids']:
            ctx = await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, is_mobile=True, has_touch=True)
            await ctx.route('**/*', servir); await ctx.add_init_script(INI % json.dumps(A)); await ctx.add_init_script(AUDIO); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await entrar1(pg, rama); await pg.evaluate(APAGAR)
            for _ in range(10): await pg.evaluate(LIMPIAR); await pg.wait_for_timeout(800)
            await pg.evaluate("(()=>{const f=__dbg.guiaTick;const P=__dbg.guiaP();__dbg.GUIA.tk=1e9;__dbg.GUIA.last=1e12;})()")
            await pg.touchscreen.tap(420, 150); await pg.wait_for_timeout(800)  # la voz del juego se habilita con el primer toque
            # las frases inventadas no tienen grabación: para la prueba se les da una
            await pg.evaluate("(()=>{const h=Set.prototype.has;Set.prototype.has=function(k){return h.call(this,k)||(typeof k==='string'&&/^[0-9a-z]{5,}$/.test(k)&&this.size>300);};const f=window.fetch;window.fetch=function(u){return /\\.mp3/.test(String(u))?Promise.resolve(new Response(new Blob([new Uint8Array(9)]))):f.apply(this,arguments);};})()")
            for c in ['otra', 'dos', 'solo', 'ventana', 'orar']: print(rama, await pg.evaluate('(' + CASO + ')(' + json.dumps(c) + ')'), flush=True)
            print(rama, 'errores', errs, flush=True); await ctx.close()
        await b.close()
asyncio.run(solo())
