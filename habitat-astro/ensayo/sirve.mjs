// El ensayo: la web de Habitat completa en esta computadora, con las rutas de verdad y datos inventados.
// No usa claves ni internet: Wix, Mercado Pago y los mails son de mentira. Los mails «enviados» se ven en /ensayo/mails.
// Uso: node ensayo/sirve.mjs [puerto]   →   http://localhost:4400/ensayo  (elegís con qué rol entrar)
import { build } from "esbuild";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const aca = dirname(fileURLToPath(import.meta.url)), raiz = join(aca, "../.."), web = join(raiz, "habitat-web"), juego = join(raiz, "habitat-juego/public"), puerto = +process.argv[2] || 4400, casa = `http://localhost:${puerto}`;
const { datos, CUENTAS, CAMPUS } = await import("./datos.js");
const api = join(aca, "../src/pages/api"), sale = mkdtempSync(join(tmpdir(), "ensayo-")), falso = join(aca, "../pruebas/wix.js");
const R = readdirSync(api).filter((f) => f.endsWith(".ts"));
await build({ entryPoints: [...R.map((f) => join(api, f)), join(api, "../d/[id].ts"), join(api, "../i/[...ruta].ts"), falso], bundle: true, splitting: true, platform: "node", format: "esm", outdir: sale, outbase: join(aca, ".."), outExtension: { ".js": ".mjs" }, logLevel: "error", loader: { ".json": "json" }, plugins: [{ name: "wix", setup(b) { b.onResolve({ filter: /^@wix\// }, () => ({ path: falso })); } }], banner: { js: 'import{createRequire as cR9}from"node:module";const require=cR9(import.meta.url);' } });
const { vacia, DB } = await import(pathToFileURL(join(sale, "pruebas/wix.mjs"))); vacia(datos());
const ALTAS = [], MAILS = [], AFUERA = [], FALLAS = [], J = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
const quien = (t) => { const r = /^ensayo-(\w+)$/.exec(String(t || "").replace(/^Bearer /, ""))?.[1], c = CUENTAS[r]; return c && { id: "socio-" + r, loginEmail: c.email, loginEmailVerified: true, createdDate: "2026-03-01T00:00:00Z", contact: { firstName: c.n.split(" ")[0], lastName: c.n.split(" ").slice(1).join(" ") }, profile: { nickname: c.n } }; };
// Lo que contestaría Wix. Lo usan las rutas (red) y el navegador (/_wix).
async function wix(m, ruta, cab, cuerpo) {
  const p = ruta.split("?")[0], b = cuerpo ? JSON.parse(cuerpo) : {}, yo = quien(cab);
  if (p.endsWith("/members/v1/members/my")) return yo ? J({ member: yo }) : J({ message: "sin sesión" }, 401);
  if (p === "/oauth2/token") return J({ access_token: b.grantType === "refresh_token" ? b.refreshToken : "visita", refresh_token: b.refreshToken || "visita", expires_in: 14400 });
  if (p.includes("/email-transmissions/")) { const e = b.emailTransmission; MAILS.push({ t: Date.now(), para: e.toRecipients.map((x) => x.emailAddress), asunto: e.emailSubject, html: e.emailHtmlContent }); return J({ ok: true }); }
  if (p.includes("/resolved-steps/upsert")) return J({ resolvedStep: { id: "r9" } });
  const k = /online-programs\/v3\/(programs|participants|sections|steps|resolved-steps)(?:\/([\w-]+))?/.exec(p);
  // altas de cursos pagos hechas durante el ensayo
  if (k && k[1] === "participants" && !k[2] && m === "POST") { const x = { id: "alta-" + (ALTAS.length + 1), enrollmentStatus: "JOINED", createdDate: new Date().toISOString(), completionStatus: { percentage: 0 }, ...b.participant }; if (ALTAS.some((y) => y.memberId === x.memberId && y.programId === x.programId)) return J({ message: "ya participa" }, 409); ALTAS.push(x); return J({ participant: x }); }
  if (k) { const fi = b.query?.filter || {}, n = k[1] === "resolved-steps" ? "resolvedSteps" : k[1], L = n === "participants" ? [...CAMPUS[n], ...ALTAS].filter((y) => (fi.memberId ? y.memberId === fi.memberId : y.memberId === yo?.id) && (!fi.programId || y.programId === fi.programId)) : CAMPUS[n]; if (k[2] === "query") return J({ [n]: L, pagingMetadata: { cursors: {} } }); const x = L.find((y) => y.id === k[2]); return x ? J({ [n.slice(0, -1)]: x }) : J({ message: "no está" }, 404); }
  if (p.includes("generate-upload-url")) return J({ uploadUrl: casa + "/_sube" });
  const fo = /form-schema-service\/v4\/forms\/([\w-]+)/.exec(p); if (fo) return J({ form: { id: fo[1], namespace: "wix.form_app.form", name: "Formulario de ensayo", properties: { name: "Formulario de ensayo" }, formFields: [], fields: [], steps: [], enabled: true } });
  if (p.includes("/form-submission-service/") || p.includes("/forms/")) return J({ submissions: [], forms: [], metadata: { cursors: {} } });
  if (p.includes("/wix-data/v2/items")) return J({ dataItems: [], pagingMetadata: { cursors: {} } });
  AFUERA.push(m + " " + p); return J({ message: "el ensayo no conoce esta ruta de Wix" }, 501);
}
const PREF = [], PAGOS = {};
// Mercado Pago de ensayo: guarda lo que se pidió cobrar y deja elegir cómo termina el pago en /ensayo/pago
const mp = (m, p, b) => { if (p === "/users/me") return J({ id: 1, email: "cobros@ensayo.test", first_name: "Habitat" }); if (p.includes("/payments/search")) return J({ results: [], paging: { total: 0 } }); if (p.includes("/preferences")) { PREF.push(JSON.parse(b)); return J({ id: "pref", init_point: casa + "/ensayo/pago?n=" + (PREF.length - 1) }); } const x = PAGOS[p.split("/").pop()]; return x ? J(x) : J({ message: "no está" }, 404); };
const paga = (n, st, monto) => { const f = PREF[n], id = String(9000000 + Object.keys(PAGOS).length); PAGOS[id] = { id, status: st, collector_id: 1, currency_id: "ARS", transaction_amount: monto ?? f.items[0].unit_price, date_approved: new Date().toISOString(), external_reference: f.external_reference, metadata: f.metadata, description: f.items[0].title, payment_type_id: "credit_card", payer: { email: "paga@ensayo.test" } }; return id; };
const VIG = (p) => { const t = Date.now(), x = (id, n, m = {}) => ({ id, n, est: "bien", t, desde: 0, que: "", ...m }); return p === "/estado" ? { t, vuelta: t - 12e4, bien: true, servicios: [x("web", "Web de Habitat"), x("pago", "Botón de pago de cuotas")], tareas: [x("avisos", "Avisos del día", { bien: t - 36e5, prox: t + 36e6 })], cortes: [], fallas: [], avisos: [] } : {}; };
const real = globalThis.fetch;
globalThis.fetch = async (u, o = {}) => { const x = new URL(typeof u === "string" ? u : u.url || String(u)), h = new Headers(o.headers || {}); if (x.host === "www.wixapis.com") return wix(o.method || "GET", x.pathname + x.search, h.get("authorization"), o.body); if (x.host === "localhost:" + puerto) return real(u, o); if (x.host === "api.mercadopago.com") return mp(o.method || "GET", x.pathname, o.body); if (x.host.startsWith("vigia.")) return J(VIG(x.pathname)); AFUERA.push((o.method || "GET") + " " + x.host + x.pathname); throw new Error("el ensayo no sale a internet: " + x.host); };
globalThis.RED9 = (u, o = {}) => wix(o.method || "GET", new URL(u).pathname, "admin", o.body);
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webmanifest": "application/manifest+json", ".txt": "text/plain", ".pdf": "application/pdf" };
const wixjs = join(tmpdir(), "habitat-wixjs"); if (!existsSync(join(wixjs, "dist"))) { const { spawnSync } = await import("node:child_process"); spawnSync("unzip", ["-q", "-o", join(raiz, "habitat-build.zip"), "dist/client/js/*", "-d", wixjs]); }
const inicio = () => `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Ensayo de Habitat</title><body style="font:17px/1.5 sans-serif;max-width:560px;margin:40px auto;padding:0 20px;background:#fbf8f2;color:#10251d"><h1>Ensayo de Habitat</h1><p>Todo lo que ves acá es inventado. ¿Con quién entrás?</p>${Object.entries(CUENTAS).map(([k, c]) => `<p><a href="/ensayo/entra?rol=${k}">${c.n}</a> · ${k}</p>`).join("")}<p><a href="/ensayo/sale">Entrar sin cuenta</a> · <a href="/ensayo/mails">Mails enviados</a> · <a href="/ensayo/cero">Volver a empezar</a></p>`;
createServer(async (q, s) => {
  const u = new URL(q.url, casa), p = decodeURIComponent(u.pathname), manda = (b, st = 200, h = {}) => { s.writeHead(st, h); s.end(b); }, html = (b) => manda(b, 200, { "content-type": T[".html"] });
  let cuerpo = Buffer.alloc(0); for await (const c of q) cuerpo = Buffer.concat([cuerpo, c]);
  try {
    if (p === "/ensayo") return html(inicio());
    if (p === "/ensayo/entra") { const r = u.searchParams.get("rol"); if (!CUENTAS[r]) return manda("no", 404); return html(`<script>localStorage.clear();localStorage.setItem("habitat:mtok",JSON.stringify({a:"ensayo-${r}",r:"ensayo-${r}",e:Math.floor(Date.now()/1000)+99999}));location.replace(${JSON.stringify(u.searchParams.get("a")?.startsWith("/") ? u.searchParams.get("a") : "/campus.html")})</script>`); }
    if (p === "/ensayo/sale") return html(`<script>localStorage.clear();location.replace("/index.html")</script>`);
    if (p === "/ensayo/cero") { vacia(datos()); ALTAS.length = MAILS.length = AFUERA.length = FALLAS.length = 0; return html(`<script>location.replace("/ensayo")</script>`); }
    if (p === "/ensayo/mails") return html(`<meta charset=utf-8><title>Mails</title>` + (MAILS.map((m) => `<h3>${m.asunto.replace(/</g, "&lt;")} → ${m.para}</h3><iframe sandbox srcdoc="${m.html.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" style="width:100%;height:420px;border:1px solid #ccc"></iframe>`).join("") || "Todavía no salió ninguno."));
    if (p === "/ensayo/pago") { const n = +u.searchParams.get("n"), f = PREF[n]; return html(`<h1>Mercado Pago de ensayo</h1>${f ? `<p>${f.items[0].title} · $${f.items[0].unit_price}</p>` + [["approved", "ok", "Aprobar"], ["pending", "pendiente", "Dejar pendiente"], ["rejected", "no", "Rechazar"]].map(([st, v, t]) => `<p><a href="/ensayo/paga?n=${n}&st=${st}&v=${v}">${t}</a></p>`).join("") : ""}`); }
    if (p === "/ensayo/paga") { const n = +u.searchParams.get("n"), id = paga(n, u.searchParams.get("st"), u.searchParams.get("monto") ? +u.searchParams.get("monto") : undefined); if (u.searchParams.get("json")) return manda(JSON.stringify({ id }), 200, { "content-type": T[".json"] }); const b = PREF[n].back_urls, d = { ok: b?.success, pendiente: b?.pending, no: b?.failure }[u.searchParams.get("v")] || "/campus.html"; return html(`<script>location.replace(${JSON.stringify(d.replace("https://www.habitat-cfm.org", "") + "&payment_id=" + id)})</script>`); }
    if (p === "/ensayo/pedidos") return manda(JSON.stringify(PREF), 200, { "content-type": T[".json"] });
    if (p === "/ensayo/parte") return manda(JSON.stringify({ mails: MAILS.map((m) => ({ para: m.para, asunto: m.asunto })), afuera: [...new Set(AFUERA)], fallas: FALLAS }), 200, { "content-type": T[".json"] });
    if (p.startsWith("/_wix/") || p.startsWith("/form-")) { const r = await wix(q.method, p.replace(/^\/_wix/, "") + u.search, q.headers.authorization, cuerpo.toString()); return manda(await r.text(), r.status, { "content-type": T[".json"] }); }
    if (p.startsWith("/api/")) {
      const f = join(sale, "src/pages", normalize(p) + ".mjs"); if (!f.startsWith(sale) || !existsSync(f)) { FALLAS.push("no existe " + p); return manda("{}", 404); }
      const M = await import(pathToFileURL(f)), h = M[q.method] || M.ALL; if (!h) return manda("", 405);
      const req = new Request(casa + q.url, { method: q.method, headers: Object.fromEntries(Object.entries(q.headers).filter(([k]) => !["connection", "content-length", "host", "transfer-encoding"].includes(k))), body: ["GET", "HEAD"].includes(q.method) ? undefined : cuerpo });
      const r = await h({ request: req, url: u, params: {}, cookies: { get: () => undefined, set() {} }, redirect: (x, st = 302) => new Response(null, { status: st, headers: { location: x } }), locals: {}, clientAddress: "127.0.0.1", site: new URL(casa) });
      if (r.status >= 500) FALLAS.push(`${q.method} ${p} → ${r.status} ${(await r.clone().text()).slice(0, 160)}`); return manda(Buffer.from(await r.arrayBuffer()), r.status, Object.fromEntries(r.headers));
    }
    // la página que abre el QR de un devocional de iglesia
    if (/^\/d\/[^/]+$/.test(p)) { const r = await (await import(pathToFileURL(join(sale, "src/pages/d/[id].mjs")))).GET({ params: { id: p.slice(3) } }); return manda(await r.text(), r.status, Object.fromEntries(r.headers)); }
    // la página de una iglesia y su plan
    if (/^\/i\//.test(p)) { const r = await (await import(pathToFileURL(join(sale, "src/pages/i/[...ruta].mjs")))).GET({ params: { ruta: p.slice(3) } }); return manda(await r.text(), r.status, Object.fromEntries(r.headers)); }
    // El escudo tapa la pantalla cuando lo mira un programa: en el ensayo va apagado.
    if (p === "/assets/escudo.js") return manda("", 200, { "content-type": T[".js"] });
    const n = p.endsWith("/") ? p + "index.html" : extname(p) ? p : p + ".html", f = [join(web, n), join(juego, n), join(wixjs, "dist/client", n)].find((x) => [web, juego, wixjs].some((d) => x.startsWith(d)) && existsSync(x) && statSync(x).isFile());
    if (!f) return manda("no está", 404); let b = readFileSync(f); const e = extname(f);
    if (e === ".js" || e === ".html") b = b.toString().replaceAll("https://www.wixapis.com", casa + "/_wix").replaceAll("https://www.habitat-cfm.org/api/", casa + "/api/");
    return manda(b, 200, { "content-type": T[e] || "application/octet-stream", "cache-control": "no-store" });
  } catch (e) { FALLAS.push(`${q.method} ${p}: ${e.message}`); console.error(p, e.stack?.split("\n").slice(0, 3).join(" | ")); manda('{"error":"ensayo"}', 500); }
}).listen(puerto, () => console.log("Ensayo listo en " + casa + "/ensayo"));
