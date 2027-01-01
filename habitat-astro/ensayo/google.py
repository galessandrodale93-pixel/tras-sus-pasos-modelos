#!/usr/bin/env python3
"""El ingreso con Google en un navegador de verdad: la web sale del ensayo (http://localhost:4400) como si fuera www.habitat-cfm.org; Google y Wix son de mentira.
Uso: node ensayo/sirve.mjs 4400 &  ;  python3 ensayo/google.py carpeta-de-capturas"""
import json, re, sys, urllib.request, urllib.parse
from playwright.sync_api import sync_playwright
L, W, OUT = "http://localhost:4400", "https://www.habitat-cfm.org", sys.argv[1]
CEL = dict(viewport=dict(width=390, height=844), device_scale_factor=2, is_mobile=True, has_touch=True)
ESP = {"deeperoom": "/intimidad.html", "everoom": "/biblioteca.html", "preacheroom": "/preacheroom.html"}
fallas = []
def ok(c, t):
    print(("ok  " if c else "MAL ") + t); c or fallas.append(t)
def arma(b, api=None, cancela=False, ua=None, lento=0):
    c = b.new_context(**CEL, locale="es-AR", **({"user_agent": ua} if ua else {})); pasos = []; api = dict({"on": True, "post": {"s": "PASE", "nueva": False}}, **(api or {}))
    H = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
    def web(r):
        u = urllib.parse.urlparse(r.request.url); sub = u.hostname.split(".")[0]; p = u.path
        if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=H)
        if p == "/api/google-ingreso":
            if r.request.method == "GET": return r.fulfill(json={"on": api["on"], "id": "1-a.apps.googleusercontent.com"}, headers=H)
            pasos.append("canje"); 
            if lento: pg = c.pages[0]; pg.wait_for_timeout(50)
            return r.fulfill(json=api["post"])
        if p == "/api/cuenta-origen": pasos.append("novedades " + str(json.loads(r.request.post_data)["novedades"])); return r.fulfill(json={"ok": True})
        if sub in ESP and p == "/": p = ESP[sub]
        try:
            q = urllib.request.Request(L + p + ("?" + u.query if u.query else ""), method=r.request.method, data=r.request.post_data_buffer, headers={"content-type": r.request.headers.get("content-type", "text/plain")})
            x = urllib.request.urlopen(q); cuerpo, t, st = x.read(), x.headers.get("content-type"), x.status
        except urllib.error.HTTPError as e: cuerpo, t, st = e.read(), "text/plain", e.code
        if t and ("html" in t or "javascript" in t): cuerpo = cuerpo.decode().replace(L + "/_wix", "https://www.wixapis.com").replace(L + "/api/", W + "/api/").encode()
        r.fulfill(status=st, body=cuerpo, headers=dict(H, **{"content-type": t or "text/plain"}))
    def google(r):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(r.request.url).query); pasos.append("google"); v = {"state": q["state"][0], **({"error": "access_denied"} if cancela else {"code": "4/abc-codigo"})}
        r.fulfill(status=200, content_type="text/html", body="<script>location.replace(" + json.dumps(q["redirect_uri"][0] + "?" + urllib.parse.urlencode(v)) + ")</script>")
    def wix(r):
        if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=H)
        b = json.loads(r.request.post_data or "{}")
        if r.request.url.endswith("/redirect-session"):
            a = b["auth"]["authRequest"]; pasos.append("wix con pase" if a.get("sessionToken") else "wix " + str(a.get("idp"))[:4]); return r.fulfill(json={"redirectSession": {"fullUrl": "https://autoriza.test/?" + urllib.parse.urlencode({"v": a["redirectUri"] + "#code=x&state=" + a["state"]})}}, headers=H)
        if r.request.url.endswith("/oauth2/token"): return r.fulfill(json={"access_token": "ensayo-alumno" if b.get("grantType") == "authorization_code" else "visita", "refresh_token": "ensayo-alumno", "expires_in": 14400}, headers=H)
        r.fulfill(json={}, headers=H)
    c.route(re.compile(r"^https://([a-z]+\.)?habitat-cfm\.org/"), web); c.route("https://accounts.google.com/**", google); c.route("https://www.wixapis.com/**", wix)
    c.route("https://autoriza.test/**", lambda r: r.fulfill(content_type="text/html", body="<script>location.replace(" + json.dumps(urllib.parse.parse_qs(urllib.parse.urlparse(r.request.url).query)["v"][0]) + ")</script>"))
    p = c.new_page(); p.on("pageerror", lambda e: fallas.append("error en la página: " + str(e)[:200])); return c, p, pasos
with sync_playwright() as w:
    b = w.chromium.launch(channel="chrome")
    c, p, P = arma(b); p.goto(W + "/ingresar.html"); p.wait_for_timeout(600); p.screenshot(path=OUT + "/1-ingresar.png"); p.click("#gBtn"); p.wait_for_url("**/campus.html*", timeout=15000); ok(P[:3] == ["google", "canje", "wix con pase"], "con cuenta: " + str(P)); c.close()
    c, p, P = arma(b); p.goto(W + "/ingresar.html"); p.click("[data-t=cr]"); p.check("#lgNv"); p.click("#gBtn"); p.wait_for_url("**/campus.html*", timeout=15000); ok("novedades True" in P, "cuenta nueva con novedades: " + str(P)); c.close()
    c, p, P = arma(b, {"on": False}); p.goto(W + "/ingresar.html"); p.click("#gBtn"); p.wait_for_url("**/campus.html*", timeout=15000); ok(P[0] == "wix 0e6a" and "google" not in P, "apagado: " + str(P)); c.close()
    c, p, P = arma(b, {"post": {"wix": 1, "siempre": 1}}); p.goto(W + "/ingresar.html"); p.click("#gBtn"); p.wait_for_url("**/campus.html*", timeout=15000); ok(P[:3] == ["google", "canje", "wix 0e6a"], "respaldo: " + str(P)); c.close()
    c, p, P = arma(b, cancela=True); p.goto(W + "/ingresar.html"); p.click("#gBtn"); p.wait_for_selector("text=quedó sin terminar", timeout=15000); ok(p.is_visible("#gBtn") and p.url == W + "/ingresar.html", "cancelado: se ven los botones y la dirección queda limpia"); p.screenshot(path=OUT + "/2-cancelado.png"); c.close()
    # el cartel de los 2 minutos en los tres espacios y Mi año: Google y de vuelta al mismo lugar
    for k, ruta in {**ESP, "www": "/mi-anio.html"}.items():
        # quien ya vio el recorrido de bienvenida: Everoom espera a que termine antes de pedir el ingreso
        c, p, P = arma(b); c.add_init_script("for(const k of['hb-rec15','habitat:recorrido3'])localStorage.setItem(k,'1')"); base = f"https://{k}.habitat-cfm.org" + ("/" if k in ESP else ruta); p.goto(W + "/privacidad.html"); p.evaluate("localStorage.setItem('hb-muro','1')"); p.goto(base); p.evaluate("localStorage.setItem('hb-muro','1')"); 
        try:
            g = p.locator("[data-k=google],[data-a26=google]").first; g.wait_for(state="visible", timeout=20000); p.screenshot(path=f"{OUT}/3-{k}.png"); g.click(); p.wait_for_function("h => location.href.split('#')[0].split('?')[0] === h && !!localStorage.getItem('habitat:mtok')", arg=base, timeout=25000); ok(P[:3] == ["google", "canje", "wix con pase"], f"aviso de los 2 minutos en {k}: " + str(P))
        except Exception as e: p.screenshot(path=f"{OUT}/3-{k}-mal.png"); ok(False, f"aviso de los 2 minutos en {k}: {p.url} {P} {str(e)[:160]}")
        c.close()
    c, p, P = arma(b, ua="Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22C152 Instagram 360.0.0.30.109"); p.goto(W + "/ingresar.html"); p.wait_for_timeout(500); ok(not p.is_visible("#gBtn") and p.is_visible("#fBtn") and p.is_visible("#lgEmail"), "dentro de Instagram: Facebook y mail, sin Google"); p.screenshot(path=OUT + "/4-instagram.png"); c.close()
    c, p, P = arma(b); p.goto(W + "/privacidad.html"); p.evaluate("localStorage.setItem('habitat:mtok',JSON.stringify({a:'x',r:'x',e:1}))"); p.goto(W + "/ingresar.html?forgotPasswordToken=abc"); p.wait_for_timeout(1500); ok("/ingresar.html" in p.url and p.is_visible("#lgPw2"), "restablecer la contraseña con una sesión guardada sigue en su formulario"); c.close()
    b.close()
print("FALLAS:", fallas) if fallas else print("Google: todo bien"); sys.exit(bool(fallas))
