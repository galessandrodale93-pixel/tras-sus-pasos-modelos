// La plataforma dentro de la web del cliente. Su servidor, con la clave secreta, pide un pase para una persona; el pase sirve una vez, dura un minuto y se cambia por una sesión de 8 horas.
import { js } from "./comun.js";
import { caja, huella } from "./whatsapp.js";
import { base, ESP } from "./espacios.js";
import { ROLES, areasDe } from "./gente.js";
const azar = () => (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, ""), falla = (m, c = 400) => Object.assign(new Error(m), { wa: c });
export const SES = /^inc\.(e[0-9a-f]{12})\.([0-9a-f]{64})$/;
export function tablasInc(sql) { sql.exec("CREATE TABLE IF NOT EXISTS pase (h TEXT PRIMARY KEY, pid TEXT, k TEXT, vence INTEGER)"); }
export function opInc(q, X, b) {
  if (b.op === "inc-pase") {
    q("DELETE FROM pase WHERE vence<?", Date.now());
    let p = X.personas(b.linea).find((x) => String(x.mail).toLowerCase() === b.mail);
    if (!p) { if (!b.nombre) return { error: "no_existe" }; const r = X.opGente({ op: "persona", linea: b.linea, a: "crea", h: "", v: { n: b.nombre, mail: b.mail, roles: b.roles, equipos: [], solo: false } }); if (r.error) return r; p = X.personas(b.linea).find((x) => String(x.mail).toLowerCase() === b.mail); }
    if (!p.activa) return { error: "acceso_pausado" };
    q("INSERT INTO pase VALUES (?,?,'p',?)", b.h, p.id, Date.now() + 6e4); return { ok: 1 };
  }
  if (b.op === "inc-cambia") { const p = q("SELECT pid FROM pase WHERE h=? AND k='p' AND vence>?", b.h, Date.now())[0]; q("DELETE FROM pase WHERE h=?", b.h); if (!p) return { error: "sin_acceso" }; q("UPDATE persona SET visto=? WHERE id=?", Date.now(), p.pid); q("INSERT INTO pase VALUES (?,?,'s',?)", b.n, p.pid, Date.now() + 288e5); return { ok: 1 }; }
  if (b.op === "inc-ve") { const s = q("SELECT pid FROM pase WHERE h=? AND k='s' AND vence>?", b.h, Date.now())[0], p = s && q("SELECT v FROM persona WHERE id=?", s.pid)[0]; if (!p) return {}; const v = js(p.v, {}); if (v.activa === false) return {}; return { P: { id: s.pid, n: v.n, mail: v.mail, areas: areasDe(v.roles), equipos: v.equipos || [], solo: !!v.solo, inc: 1 } }; }
  if (b.op === "inc-limpia") { q("DELETE FROM pase"); return { ok: 1 }; }
  return null;
}
// La llama el servidor del cliente, con su clave.
export async function pideSesion(env, M, linea, b) {
  if (!env.ESP) throw falla("solo_cliente", 409);
  const mail = String(b.correo || "").trim().toLowerCase().slice(0, 120), nombre = String(b.nombre || "").trim().replace(/[<>|]/g, "").slice(0, 40), roles = (Array.isArray(b.roles) ? b.roles : ["Atención"]).filter((r) => Object.hasOwn(ROLES, r));
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(mail) || (nombre && nombre.length < 2) || !roles.length) throw falla("faltan_datos");
  const c = azar(), r = await M({ op: "inc-pase", linea, mail, nombre, roles, h: await huella(c) }); if (r.error) throw falla(r.error, r.error === "no_existe" ? 404 : 409);
  return { url: `${env.CASA}/app/${env.ESP}#${c}`, vence_en: 60 };
}
export async function sesionInc(env, tok) {
  const [, esp, t] = SES.exec(tok) || []; if (!esp) return null; const { e } = await caja(env)({ op: "esp-ve", id: esp }); if (!e?.activo) return null;
  const { P } = await caja(base(env, esp))({ op: "inc-ve", h: await huella(t) }); return P ? { ...P, esp, espN: e.n } : null;
}
export async function app(req, env) {
  const u = new URL(req.url), esp = u.pathname.split("/")[2] || "", N = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
  if (!ESP.test(esp) || !(await caja(env)({ op: "esp-ve", id: esp })).e?.activo) return new Response("No existe", { status: 404 });
  const M = caja(base(env, esp));
  if (req.method === "POST") { const { codigo } = js((await req.text()).slice(0, 300), {}); if (!/^[0-9a-f]{64}$/.test(codigo || "")) return Response.json({ error: "sin_acceso" }, { status: 403, headers: N }); const n = azar(), r = await M({ op: "inc-cambia", h: await huella(codigo), n: await huella(n) }); return r.error ? Response.json(r, { status: 403, headers: N }) : Response.json({ t: `inc.${esp}.${n}` }, { headers: N }); }
  const dom = js((await M({ op: "lee", k: "inc" })).v, {}).dom || [], marco = dom.length ? dom.flatMap((d) => ["https://" + d, ...(d.startsWith("www.") ? [] : ["https://www." + d])]).join(" ") : "'none'";
  return new Response(HTML, { headers: { ...N, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": `frame-ancestors ${marco}; object-src 'none'; base-uri 'none'`, "Permissions-Policy": "microphone=(self), camera=(self)" } });
}
// La plataforma pide su llave a este módulo, igual que en somoscandlestick.com.
export const LLAVE = `const k="cs-inc";export const accessToken=async()=>window.CSTK||sessionStorage.getItem(k)||"";`;
const HTML = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><title>Mensajes</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter+Tight:wght@400;500;600&display=swap"><style id="gst">body{margin:0;background:#0f241d;color:#f1ebdd;font:16px/1.55 'Inter Tight',system-ui,sans-serif}#puerta{min-height:100vh;display:grid;place-content:center;text-align:center;padding:24px}</style></head><body><main id="puerta"><p id="txt" role="status">Abriendo…</p></main><script>
(async()=>{const K="cs-inc",dice=t=>{document.getElementById("txt").textContent=t},lee=()=>{try{return sessionStorage.getItem(K)||""}catch{return ""}};
const c=/^#([0-9a-f]{64})$/.exec(location.hash)?.[1];history.replaceState(null,"",location.pathname);
try{let t=lee();if(c){const r=await fetch(location.pathname,{method:"POST",body:JSON.stringify({codigo:c})}),j=await r.json();if(!r.ok)throw j;t=j.t;try{sessionStorage.setItem(K,t)}catch{}}
if(!t)throw {error:"sin_acceso"};window.CSTK=t;const p=async r=>{const x=await fetch(r,{headers:{Authorization:t}}),j=await x.json();if(!x.ok)throw j;return j},yo=await p("/wa/yo"),d=await p("/wa/plataforma");
window.CSINC=1;window.CSYO=yo.n;window.CSE=yo.esp;window.CSP=yo.areas||[];document.getElementById("gst").textContent=d.estilo;document.body.innerHTML=d.vista;const s=document.createElement("script");s.textContent=d.codigo;document.body.appendChild(s)}
catch(e){dice(e.error==="acceso_pausado"?"Tu acceso está en pausa.":"La sesión venció. Volvé a abrir esta página desde tu sistema.")}})()
</script></body></html>`;
