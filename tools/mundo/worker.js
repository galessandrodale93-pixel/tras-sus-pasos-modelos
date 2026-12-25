// Tras sus pasos · Worker «tsp-mundo» (Cloudflare): el servidor del multijugador de Hero.
// Cada «mundo» es un Durable Object con hasta 100 jugadores; cuando uno se llena, se abre el siguiente.
// Seguridad (son chicos y adolescentes):
//  · Solo entra quien trae un pase firmado por habitat-cfm.org/api/kh-mundo (cuenta real, personaje propio de Hero,
//    nivel mínimo y sin suspensión). El pase dura 15 minutos; el nombre sale del pase, no de lo que mande el juego.
//  · No hay texto libre ni voz: solo posiciones, frases armadas (por número), festejos y el aspecto del personaje.
//  · Todo se revisa acá (tamaño, tipos, rangos) y hay límite de mensajes por segundo.
//  · Reportar: con 3 personas distintas que reporten a alguien en 30 minutos, sale del mundo por 30 minutos.
//  · Suspensiones del equipo: llegan como orden firmada (POST /orden) y sacan a la persona al instante.

import { WorkerEntrypoint } from 'cloudflare:workers';
import { conCopia, pide } from './copia.js';
import { FOG_Q } from './fogata.js';
import { TEA } from './teatro.js';

const ORIGINS = [/^https:\/\/([\w-]+\.)?habitat-cfm\.org$/, /^https:\/\/headless-tjfrhnexbhw-galessandrodale93-1411\.wix-site-host\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const okOrigin = o => !!o && ORIGINS.some(r => r.test(o));
/* el juego de la compu (versión Unreal) no es una página: no manda Origin y se presenta con x-kh-cliente. Igual necesita
   el pase firmado por Habitat, que pide la llave de esa compu (cuenta real y personaje propio); un navegador siempre manda Origin */
const okCliente = req => { const o = req.headers.get('Origin'); return okOrigin(o) || (!o && req.headers.get('x-kh-cliente') === 'compu'); };
const cors = o => ({ 'Access-Control-Allow-Origin': okOrigin(o) ? o : 'null', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' });
let PUB_URL = 'https://www.habitat-cfm.org/api/kh-mundo?pub=1';
const CUPO = 100, MUNDOS = 12;
/* las 12 tribus: logros y Resplandor de cada tribu (lo mismo está en el juego) */
const TRIBUS = ['ruben', 'simeon', 'levi', 'juda', 'zabulon', 'isacar', 'dan', 'gad', 'aser', 'neftali', 'jose', 'benjamin'];
const NIVELES = [0, 100, 300, 700, 1500, 3000, 6000, 12000, 25000, 50000];
const nivelDe = pts => { let n = 0; NIVELES.forEach((u, i) => { if (pts >= u) n = i; }); return n; };
/* logros: [id, contador, meta, puntos] */
const LOGROS = [['fam1', 'miembros', 10, 50], ['fam2', 'miembros', 50, 150], ['fam3', 'miembros', 200, 500],
  ['ora1', 'ora', 10, 50], ['ora2', 'ora', 100, 150], ['ora3', 'ora', 1000, 500],
  ['fes1', 'festejo', 10, 50], ['fes2', 'festejo', 100, 150], ['fes3', 'festejo', 1000, 500],
  ['pes1', 'comp', 10, 150], ['sal1', 'inv', 20, 150], ['luz1', 'serv', 30, 150], ['int1', 'orv', 50, 150],
  ['cos1', 'cosecha', 10, 100], ['cos2', 'cosecha', 100, 300], ['car1', 'caravana', 10, 100], ['car2', 'caravana', 100, 300],
  ['fie1', 'fiesta', 1, 150], ['fie2', 'fiesta', 10, 500], ['cas3', 'casaNv', 3, 200], ['cas5', 'casaNv', 5, 600],
  ['ove1', 'oveja', 1, 100], ['ove2', 'oveja', 25, 300], ['ove3', 'oveja', 100, 600],
  ['met1', 'metas', 1, 100], ['met2', 'metas', 4, 300], ['met3', 'metas', 12, 600],
  ['exp1', 'expedicion', 1, 100], ['exp2', 'expedicion', 25, 300], ['exp3', 'expedicion', 100, 600],
  ['bar1', 'barcas', 10, 100], ['bar2', 'barcas', 100, 300],
  ['rol1', 'rollos', 10, 100], ['rol2', 'rollos', 100, 300], ['fog1', 'fogata', 10, 100], ['fog2', 'fogata', 100, 300],
  ['tea1', 'teatro', 5, 100], ['tea2', 'teatro', 50, 300], ['enr1', 'enramadas', 5, 100], ['enr2', 'enramadas', 50, 300]];
const PTS = { ora: 3, festejo: 2, comp: 15, inv: 6, serv: 5, orv: 2, oveja: 20, cosecha: 8, caravana: 10, luces: 1, fiesta: 50, casa: 0, casaAp: 1, expedicion: 12, barcas: 10, rollos: 4, fogata: 3, teatro: 6, enramadas: 8 };
/* la meta de la semana: lo que cada uno hace fuera del juego (compartir de Jesús, invitar, servir, orar).
   Topes por persona y por semana (orar: una vez por día), para que cuente lo hecho de verdad y no el apuro. */
const META_K = { comp: 3, inv: 3, serv: 5, orv: 7 };
const META_S = { comp: ['', ''], inv: ['iglesia', 'grupo', 'casa'], serv: ['casa', 'vecino', 'iglesia', 'dar', 'escuela'], orv: ['amigo', 'familia', 'tribu', 'escuela'] };
/* la casa de la tribu: crece con los materiales que aportan (cada material vale distinto) */
const CASA_V = { wood: 1, plank: 2, block: 2, adobe: 2, losa: 3, viga: 3, carpa: 4 };
const CASA_NV = [0, 150, 500, 1500, 4000];
const casaNv = pts => { let n = 1; for (let i = 1; i < CASA_NV.length; i++) if (pts >= CASA_NV[i]) n = i + 1; return n; };
/* el mercado: solo materiales, sin texto libre; hasta 3 tipos por lado, 1 a 50 de cada uno */
const MERC_K = ['wood', 'stone', 'plank', 'block', 'viga', 'losa', 'adobe', 'barro', 'lona', 'carpa', 'soga', 'estaca', 'lana', 'lino', 'hilo', 'tela', 'trigo', 'harina', 'aceitunas', 'aceite', 'uvas', 'fruit', 'fish'];
const mercItems = o => { const r = {}; let n = 0; if (!o || typeof o !== 'object') return null; for (const k of Object.keys(o).slice(0, 3)) { if (!MERC_K.includes(k)) return null; const q = Math.floor(+o[k]); if (!(q >= 1 && q <= 50)) return null; r[k] = q; n++; } return n ? r : null; };
/* los títulos de la semana: quién más hizo cada cosa */
const TIT_K = ['oveja', 'cosecha', 'caravana', 'luces', 'mensaje', 'casa', 'expedicion', 'barcas', 'rollos', 'fogata', 'teatro', 'enramadas'];
/* las expediciones: un grupo (2 a 5) sale a una ruta de 4 tramos que arma el juego del que guía. Cada tramo pide un rol;
   si nadie del grupo tiene ese rol, lo puede hacer cualquiera. Premio fijo (sin azar), una vez por día por expedición. */
const EXP = {
  pozos: { pasos: ['rastro', 'orar', 'pregunta', 'cargar'], premio: { stone: 8, soga: 4, barro: 6 },
    q: [['¿Quién había cavado primero los pozos que Isaac volvió a abrir?', ['Abraham, su padre', 'Jacob, su hijo', 'Moisés'], 0, 'Génesis 26:18'],
      ['¿Qué nombre le puso Isaac al pozo por el que ya nadie peleó?', ['Rehobot', 'Betel', 'Siquem'], 0, 'Génesis 26:22'],
      ['Cuando los pastores de Gerar se pelearon por un pozo, ¿qué hizo Isaac?', ['Se fue y cavó otro pozo', 'Les declaró la guerra', 'Volvió a Egipto'], 0, 'Génesis 26:20-22']] },
  espias: { pasos: ['rastro', 'pregunta', 'orar', 'cargar'], premio: { uvas: 10, fruit: 6, lana: 3 },
    q: [['¿Cuántos hombres mandó Moisés a explorar Canaán?', ['Doce, uno por tribu', 'Siete', 'Cuarenta'], 0, 'Números 13:1-2'],
      ['¿Qué trajeron los espías del valle de Escol?', ['Un racimo de uvas que cargaban dos en un palo', 'Una bolsa de oro', 'Un cordero'], 0, 'Números 13:23'],
      ['¿Quiénes animaron al pueblo a confiar en Dios y entrar a la tierra?', ['Josué y Caleb', 'Aarón y Miriam', 'Datán y Abiram'], 0, 'Números 14:6-9']] },
  piedras: { pasos: ['rastro', 'orar', 'pregunta', 'cargar'], premio: { stone: 12, block: 4, losa: 2 },
    q: [['¿Cuántas piedras sacaron del medio del Jordán?', ['Doce, una por cada tribu', 'Tres', 'Cuarenta'], 0, 'Josué 4:3-5'],
      ['¿Qué pasó con el río cuando los sacerdotes metieron los pies en el agua?', ['El agua se detuvo y cruzaron en seco', 'Empezó a llover', 'El río se hizo más hondo'], 0, 'Josué 3:15-17'],
      ['¿Para qué eran las piedras del Jordán?', ['Para que los hijos preguntaran y recordaran lo que Dios hizo', 'Para construir una casa', 'Para marcar un límite'], 0, 'Josué 4:6-7']] }
};
/* la carrera de barcas en el Mar de Galilea: largada en la orilla, 8 boyas alrededor del lago y llegada a la orilla.
   Se anotan subiendo a una barca en la largada (antes de la salida); el servidor cuenta cada boya, en orden, y el puesto de llegada.
   Gana el que llega primero (sin azar). Premio fijo una vez por día para todos los que terminan. */
const BAR_BOYAS = 8, BAR_MAX = 16, BAR_PREMIO = { fish: 8, soga: 3, lona: 2 };
/* los rollos partidos: cada uno recibe la mitad de un versículo (el juego tiene la lista; acá solo el número) y tiene que
   encontrar a quien tenga la otra mitad. Unidos (a menos de 6 m), los dos reciben el versículo completo. */
const ROL_N = 20, ROL_PREMIO = { hilo: 3, tela: 1 };
/* las preguntas en la fogata del campamento: una ronda de 6 preguntas, 15 segundos cada una, para los que se suman */
const FOG_N = 6, FOG_SEG = 15, FOG_PREMIO = { fruit: 4, harina: 2 };
/* el teatro de parábolas: en el escenario del campamento, de 2 a 4 actores representan una parábola paso a paso */
const TEA_SEG = 30, TEA_PREMIO = { tela: 2, lino: 3 };
/* la fiesta de las Enramadas (Levítico 23:40-43): entre todos arman una enramada con ramas de 4 árboles (3 de cada uno) */
const ENR_K = ['palmera', 'olivo', 'sauce', 'mirto'], ENR_C = 3, ENR_PREMIO = { wood: 6, fruit: 4, aceitunas: 4 };
const EXP_ROL = { rastro: 'rastreador', orar: 'intercesor', cargar: 'pastor', pregunta: '' };
const diaN = () => Math.floor((Date.now() - 3 * 3600e3) / 864e5);
const metaDe = miembros => Math.min(3000, 40 + 8 * Math.max(1, miembros));
const hoyAR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const semana = () => { const d = new Date(Date.now() - 3 * 3600e3), dia = (d.getUTCDay() + 6) % 7; return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dia)).toISOString().slice(0, 10); };
const RATE = new Map();
function limited(ip, what, max, perMs) {
  const k = what + ip, now = Date.now(); let r = RATE.get(k); if (!r || now - r.t > perMs) { r = { t: now, n: 0 }; RATE.set(k, r); }
  if (RATE.size > 5000) for (const [kk, v] of RATE) { if (now - v.t > perMs) RATE.delete(kk); }
  return ++r.n > max;
}

/* la clave pública de Habitat (para verificar pases y órdenes); se guarda 10 minutos */
let PUB = null, PUB_T = 0;
async function pub(force) {
  if (PUB && !force && Date.now() - PUB_T < 10 * 60e3) return PUB;
  const r = await fetch(PUB_URL, { cf: { cacheTtl: 0 } }); if (!r.ok) throw new Error('clave');
  const j = await r.json(); PUB = await crypto.subtle.importKey('jwk', j.pub, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); PUB_T = Date.now(); return PUB;
}
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function abrir(tok) {
  if (typeof tok !== 'string' || tok.length > 8000 || !/^[\w-]+\.[\w-]+$/.test(tok)) return null;
  const [body, sig] = tok.split('.'), data = new TextEncoder().encode(body);
  for (const force of [false, true]) {
    try { if (await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await pub(force), unb64(sig), data)) { const o = JSON.parse(new TextDecoder().decode(unb64(body))); return o && o.exp > Date.now() ? o : null; } } catch (e) { }
  }
  return null;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname, o = req.headers.get('Origin'), CORS = cors(o), ip = req.headers.get('CF-Connecting-IP') || '?';
    if (env.PUB_URL_PRUEBA) PUB_URL = env.PUB_URL_PRUEBA; /* solo en pruebas locales */
    if (req.method === 'OPTIONS') return new Response(null, { status: okOrigin(o) ? 204 : 403, headers: CORS });
    if (p === '/' || p === '/salud') return new Response('ok', { headers: CORS });
    /* orden del equipo (firmada en Habitat): suspender o levantar una suspensión en todos los mundos */
    if (p === '/orden' && req.method === 'POST') {
      if (limited(ip, 'orden', 30, 60000)) return new Response('Demasiados pedidos', { status: 429 });
      const ord = await abrir((await req.text()).slice(0, 2000));
      if (!ord || !/^(suspender|levantar)$/.test(ord.cmd) || typeof ord.m !== 'string') return new Response('Orden inválida', { status: 403 });
      await Promise.allSettled(Array.from({ length: MUNDOS }, (_, i) => env.MUNDO.get(env.MUNDO.idFromName('hero-' + (i + 1))).fetch('https://m/orden', { method: 'POST', body: JSON.stringify(ord) })));
      return new Response('ok');
    }
    const TR = () => env.TRIBUS.get(env.TRIBUS.idFromName('tribus'));
    /* el contador general (para la web y el juego): a cuántos amigos les hablaron de Jesús y cuántos invitaron, con foto revisada en el aparato */
    /* testimonio de una misión: aviso firmado por Habitat (cuenta una vez por personaje y misión) */
    if (p === '/testimonio' && req.method === 'POST') {
      if (!okOrigin(o)) return new Response('Prohibido', { status: 403, headers: CORS });
      if (limited(ip, 'testim', 10, 60000)) return new Response('Demasiados pedidos', { status: 429, headers: CORS });
      const av = await abrir((await req.text()).slice(0, 2000));
      if (!av || av.cmd !== 'testimonio' || typeof av.p !== 'string' || !/^(fotopastores|fotofelipe)$/.test(av.mis)) return new Response(JSON.stringify({ error: 'aviso' }), { status: 403, headers: CORS });
      const r = await TR().fetch('https://t/testimonio', { method: 'POST', body: JSON.stringify({ p: av.p, mis: av.mis }) });
      return new Response(r.body, { headers: { ...CORS, 'Content-Type': 'application/json' } });
    }
    if (p === '/contador' && req.method === 'GET') { const j = await (await TR().fetch('https://t/resumen')).json(); return new Response(JSON.stringify({ ...j.total, semana: j.semana }), { headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=120' } }); }
    if (p === '/tribus' && req.method === 'GET') { if (!okCliente(req)) return new Response('Prohibido', { status: 403, headers: CORS }); const r = await TR().fetch('https://t/resumen'); return new Response(r.body, { headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }); }
    /* mi tribu (con el pase): { pase } la consulta; { pase, t } la elige o la cambia (una vez cada 30 días) */
    if (p === '/tribu' && req.method === 'POST') {
      if (!okCliente(req)) return new Response('Prohibido', { status: 403, headers: CORS });
      if (limited(ip, 'tribu', 30, 60000)) return new Response('Demasiados pedidos', { status: 429, headers: CORS });
      let x = {}; try { x = JSON.parse((await req.text()).slice(0, 3000)); } catch (e) { }
      const pase = await abrir(x.pase || ''); if (!pase) return new Response(JSON.stringify({ error: 'pase' }), { status: 401, headers: CORS });
      if (x.casa) { if (limited(ip, 'casa', 8, 60000)) return new Response('Demasiados pedidos', { status: 429, headers: CORS }); const r = await TR().fetch('https://t/casa', { method: 'POST', body: JSON.stringify({ m: pase.p, n: pase.n, mat: x.casa }) }); return new Response(r.body, { status: r.status, headers: { ...CORS, 'Content-Type': 'application/json' } }); }
      if (x.meta) { if (limited(ip, 'meta', 12, 60000)) return new Response('Demasiados pedidos', { status: 429, headers: CORS }); const r = await TR().fetch('https://t/meta', { method: 'POST', body: JSON.stringify({ m: pase.p, n: pase.n, k: String(x.meta.k || ''), s: String(x.meta.s || '') }) }); return new Response(r.body, { status: r.status, headers: { ...CORS, 'Content-Type': 'application/json' } }); }
      const r = x.t ? await TR().fetch('https://t/unirse', { method: 'POST', body: JSON.stringify({ m: pase.p, t: String(x.t) }) }) : await TR().fetch('https://t/de?m=' + encodeURIComponent(pase.p)); /* la tribu es del personaje: lo acompaña en todos los cursos */
      return new Response(r.body, { status: r.status, headers: { ...CORS, 'Content-Type': 'application/json' } });
    }
    /* las salas con amigos: ?c=CÓDIGO&b=rama[&crear=1] (sin cuenta; el servidor solo pasa los mensajes) */
    if (p === '/sala') {
      if (!okCliente(req)) return new Response('Prohibido', { status: 403, headers: CORS });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Se espera WebSocket', { status: 426, headers: CORS });
      if (limited(ip, 'sala', 20, 60000)) return new Response('Demasiados pedidos', { status: 429, headers: CORS });
      const c = String(url.searchParams.get('c') || '').toUpperCase(), b = String(url.searchParams.get('b') || '');
      if (!/^[A-Z0-9]{6}$/.test(c) || !/^[a-z]{2,10}$/.test(b)) return new Response('Sala inválida', { status: 400, headers: CORS });
      const h = new Headers(req.headers); h.set('x-sala', JSON.stringify({ c, b, crear: url.searchParams.get('crear') === '1' }));
      return env.SALA.get(env.SALA.idFromName('sala-' + c)).fetch(new Request('https://s/sala', { headers: h }));
    }
    if (p === '/mundo') {
      if (!okCliente(req)) return new Response('Prohibido', { status: 403, headers: CORS });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Se espera WebSocket', { status: 426, headers: CORS });
      if (limited(ip, 'ws', 20, 60000)) return new Response('Demasiados pedidos', { status: 429, headers: CORS });
      const pase = await abrir(url.searchParams.get('pase') || '');
      if (pase && !Array.isArray(pase.a)) pase.a = [];
      if (!pase || typeof pase.m !== 'string' || typeof pase.p !== 'string') return new Response('Pase inválido', { status: 401, headers: CORS });
      /* el primer mundo con lugar (o el que pidió, si vuelve a entrar) */
      const want = Math.floor(+url.searchParams.get('n') || 0);
      const orden = want >= 1 && want <= MUNDOS ? [want].concat(Array.from({ length: MUNDOS }, (_, i) => i + 1).filter(i => i !== want)) : Array.from({ length: MUNDOS }, (_, i) => i + 1);
      for (const n of orden) {
        const stub = env.MUNDO.get(env.MUNDO.idFromName('hero-' + n));
        const c = await (await stub.fetch('https://m/cupo?m=' + encodeURIComponent(pase.m))).json();
        if (c.bloq) return new Response(JSON.stringify({ error: 'bloqueado', hasta: c.bloq }), { status: 403, headers: CORS });
        if (c.n < CUPO || c.yo) {
          const h = new Headers(req.headers); h.set('x-pase', JSON.stringify({ m: pase.m, p: pase.p, n: pase.n, lv: pase.lv, t: pase.t, a: pase.a.filter(x => typeof x === 'string' && /^[a-zA-Z0-9-]{8,60}$/.test(x)).slice(0, 40) })); h.set('x-mundo', String(n));
          return stub.fetch(new Request('https://m/entrar', { headers: h }));
        }
      }
      return new Response('Todos los mundos están llenos', { status: 503, headers: CORS });
    }
    return new Response('No encontrado', { status: 404, headers: CORS });
  }
};

/* ---------- revisión de lo que manda cada jugador ---------- */
const num = (v, a, b) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0; };
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').slice(0, n);
const avatarOk = a => { if (!a || typeof a !== 'object' || Array.isArray(a)) return {}; try { return JSON.stringify(a).length <= 2500 ? a : {}; } catch (e) { return {}; } };
const nuevoId = () => 'w' + crypto.randomUUID().replace(/-/g, '').slice(0, 10);

class Mundo0 {
  constructor(state, env) { this.state = state; this.env_ = env; this.rl = new WeakMap(); }
  socks() { return this.state.getWebSockets(); }
  att(ws) { try { return ws.deserializeAttachment() || {}; } catch (e) { return {}; } }
  async bloqueo(m) { const h = await this.state.storage.get('b:' + m); if (!h) return null; if (h !== 'siempre' && h < Date.now()) { await this.state.storage.delete('b:' + m); return null; } return h; }
  env(ws, o) { try { ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) { } }
  a_todos(o, menos, cerca, sin) {
    const s = JSON.stringify(o);
    for (const w of this.socks()) { if (w === menos || (sin && sin.has(w))) continue; const a = this.att(w); if (!a.in) continue;
      if (cerca && a.x != null && Math.hypot(a.x - cerca[0], a.z - cerca[1]) > 160) continue; this.env(w, s); }
  }
  sacar(m, por) { for (const w of this.socks()) { const a = this.att(w); if (a.m === m) { this.env(w, { t: 'fuera', por }); try { w.close(4003, por); } catch (e) { } } } }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/cupo') { const m = url.searchParams.get('m') || ''; const S = this.socks().map(w => this.att(w)); return Response.json({ n: S.filter(a => a.m).length, yo: S.some(a => a.m === m), bloq: await this.bloqueo(m) }); }
    if (url.pathname === '/orden') { const o = await req.json(); if (o.cmd === 'suspender') { await this.state.storage.put('b:' + o.m, o.hasta === 'siempre' ? 'siempre' : Date.parse(o.hasta) || Date.now() + 864e5); this.sacar(o.m, 'suspendido'); } else await this.state.storage.delete('b:' + o.m); return new Response('ok'); }
    if (url.pathname === '/enviar') { const o = await req.json(); for (const w of this.socks()) { const a = this.att(w); if (a.p === o.p) this.env(w, o.msg); } return new Response('ok'); }
    if (url.pathname !== '/entrar') return new Response('No', { status: 404 });
    let pase; try { pase = JSON.parse(req.headers.get('x-pase') || ''); } catch (e) { return new Response('Pase', { status: 400 }); }
    if (await this.bloqueo(pase.m)) return new Response('Bloqueado', { status: 403 });
    /* una sola conexión por cuenta: si vuelve a entrar, se cierra la anterior */
    for (const w of this.socks()) if (this.att(w).m === pase.m) { this.env(w, { t: 'fuera', por: 'otra' }); try { w.close(4001, 'otra'); } catch (e) { } }
    const pair = new WebSocketPair(), [client, server] = Object.values(pair), id = nuevoId();
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ id, m: pase.m, p: str(pase.p, 60), n: str(pase.n, 16) || 'Jugador', t: pase.t ? 1 : 0, mundo: +req.headers.get('x-mundo') || 1, in: false, info: null, am: Array.isArray(pase.a) ? pase.a : [] });
    this.env(server, { t: 'pase', id, mundo: +req.headers.get('x-mundo') || 1 });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    const len = typeof raw === 'string' ? raw.length : raw.byteLength; if (len > 6000) return;
    { const now = Date.now(); let q = this.rl.get(ws); if (!q || now - q.t > 1000) { q = { t: now, n: 0, x: q ? q.x : 0 }; this.rl.set(ws, q); } if (++q.n > 25) { if (++q.x > 200) { try { ws.close(1008, 'demasiados mensajes'); } catch (e) { } } return; } }
    let m; try { m = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)); } catch (e) { return; }
    /* si Cloudflare sacó el mundo de la memoria (con los jugadores todavía conectados), el evento en curso y el campamento se recargan */
    if (this.ev === undefined) this.ev = (await this.state.storage.get('ev')) || null; if (this.camp === undefined) this.camp = (await this.state.storage.get('camp')) || null;
    if (this.xs === undefined) this.xs = (await this.state.storage.get('xs')) || {};
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    const a = this.att(ws), id = a.id; if (!id) return;
    if (m.t === 'hi') {
      if (a.in) return; const i = m.info && typeof m.info === 'object' ? m.info : {};
      const tr = await this.tribuDe(a.p);
      a.info = { name: a.n, avatar: avatarOk(i.avatar), branch: 'ados', hum: Math.floor(num(i.hum, 0, 999)), pid: a.p, tribu: tr.t || '', tlv: tr.lv || 0 }; a.tribu = tr.t || ''; a.in = true; ws.serializeAttachment(a);
      const players = this.socks().filter(w => w !== ws).map(w => this.att(w)).filter(b => b.in).map(b => ({ id: b.id, info: b.info }));
      this.env(ws, { t: 'list', host: 'srv', players, mundo: a.mundo });
      this.a_todos({ t: 'hi', id, info: a.info }, ws);
      await this.amg('/on', { p: a.p, n: a.n, mundo: a.mundo });
      try { const pe = await (await this.env_.TRIBUS.get(this.env_.TRIBUS.idFromName('tribus')).fetch('https://t/entregas', { method: 'POST', body: JSON.stringify({ p: a.p }) })).json(); for (const e of (pe.l || [])) this.env(ws, { t: 'mercRecibe', items: e.items, k: e.k, quien: e.quien || '' }); } catch (e) { }
      this.env(ws, { t: 'merc', l: this.mercPara(await this.mercLista(), a) });
      if (this.camp === undefined) this.camp = (await this.state.storage.get('camp')) || null; this.env(ws, this.camp ? { t: 'camp', x: this.camp.x, z: this.camp.z } : { t: 'campPide' });
      if (this.fog === undefined) this.fog = (await this.state.storage.get('fog')) || null; if (this.fog && this.fog.fase === 'junta') this.env(ws, this.fogMsgJunta());
      if (this.tea === undefined) this.tea = (await this.state.storage.get('tea')) || null; if (this.tea && this.tea.fase === 'junta') this.env(ws, this.teaJunta());
      await this.evArmar(); if (this.ev && this.ev.fase && this.ev.fase !== 'nada' && this.ev.fase !== 'semilla') this.env(ws, this.evMsg()); return; /* lo que está pasando en el mundo */
    }
    if (m.t === 'voz') { const peer = str(m.peer, 64); if (/^[\w-]{6,64}$/.test(peer)) await this.amg('/peer', { p: a.p, peer }); return; }
    if (!a.in) return;
    if (m.t === 'st') {
      if (!Array.isArray(m.s)) return; const s = m.s;
      const v = [num(s[0], -5e3, 5e3), num(s[1], -500, 2e3), num(s[2], -5e3, 5e3), num(s[3], -50, 50), s[4] ? 1 : 0, typeof s[5] === 'string' ? str(s[5], 16) : null, s[6] ? 1 : 0, num(s[7], -10, 50)];
      v[8] = typeof s[8] === 'string' ? str(s[8], 16) : null; /* festejo que está bailando */
      const act = v[5] === 'pray' ? 'ora' : v[8] && /^D_/.test(v[8]) ? 'fes:' + v[8] : '';
      const nx = Math.round(v[0]), nz = Math.round(v[2]); if (a.x !== nx || a.z !== nz || a.act !== act) { a.x = nx; a.z = nz; a.act = act; ws.serializeAttachment(a); }
      if (act && a.tribu) await this.juntos(ws, a);
      if (this.ev && this.ev.tipo === 'caravana') this.cvAndar(a);
      if (this.ev && this.ev.tipo === 'barcas') await this.barAndar(ws, a);
      if (this.ev && this.ev.fase === 'cargada' && this.ev.carga === a.id && Math.hypot(nx - this.ev.rx, nz - this.ev.rz) <= 8) await this.evLogrado(ws, a);
      if (a.g && this.xs[a.g]) await this.expAndar(a);
      this.a_todos({ t: 'st', id, s: v }, ws, [v[0], v[2]]); return;
    }
    if (m.t === 'say') { this.a_todos({ t: 'say', id, k: Math.floor(num(m.k, 0, 99)) }, ws, a.x != null ? [a.x, a.z] : null); return; }
    if (m.t === 'leg') { const g = str(m.g, 24); if (g) this.a_todos({ t: 'leg', id, g }, ws); return; }
    if (m.t === 'look') { const av = avatarOk(m.avatar); a.info.avatar = av; ws.serializeAttachment(a); this.a_todos({ t: 'look', id, avatar: av }, ws); return; }
    if (m.t === 'tribuSet') { /* eligió o cambió de tribu: se vuelve a leer y se avisa a todos */
      this.trCache = null; const tr = await this.tribuDe(a.p, true); a.tribu = tr.t || ''; a.info.tribu = a.tribu; a.info.tlv = tr.lv || 0; ws.serializeAttachment(a);
      const o = { t: 'tribu', id, tribu: a.tribu, tlv: a.info.tlv }; this.env(ws, o); this.a_todos(o, ws); return;
    }
    /* ---- amigos con voz: solo entre amigos del camino (los que se aceptaron en una sala) ---- */
    if (m.t === 'ping') { await this.amg('/on', { p: a.p, n: a.n, mundo: a.mundo }); return; }
    if (m.t === 'voz') { const peer = str(m.peer, 64); if (/^[\w-]{6,64}$/.test(peer)) await this.amg('/peer', { p: a.p, peer }); return; }
    if (m.t === 'amigos') { const r = await this.amg('/quien', { ps: a.am }); this.env(ws, { t: 'amigos', l: (r && r.l) || [] }); return; }
    if (m.t === 'llamar' || m.t === 'colgar' || m.t === 'no') { /* sonar, cortar o rechazar: solo a un amigo */
      const to = str(m.to, 60); if (!a.am.includes(to)) return; await this.amg('/enviar', { to, msg: { t: m.t, de: a.p, n: a.n, peer: str(m.peer, 64) } }); return;
    }
    if (m.t === 'conv') { /* invitar a una charla de voz a varios amigos */
      const to = (Array.isArray(m.to) ? m.to : []).map(x => str(x, 60)).filter(x => a.am.includes(x)).slice(0, 7); if (!to.length) return;
      await this.amg('/conv', { host: a.p, n: a.n, peer: str(m.peer, 64), to }); return;
    }
    if (m.t === 'convSi' || m.t === 'convFin') { await this.amg('/' + m.t, { c: str(m.c, 40), p: a.p, n: a.n, peer: str(m.peer, 64) }); return; }
    /* ---- grupos de hasta 5 (en este mundo) y sus roles ---- */
    if (m.t === 'gInv') { /* invitar a alguien que está en este mundo */
      const now = Date.now(); if (now - (a.gInvT || 0) < 4000) return; a.gInvT = now; ws.serializeAttachment(a);
      const to = this.socks().find(w => this.att(w).id === m.to); if (!to) return; const b = this.att(to); if (!b.in || b.m === a.m) return;
      if (b.g) { this.env(ws, { t: 'gAviso', k: 'ocupado', n: b.n }); return; }
      const g = a.g || 'g' + a.id; if (this.grupo(g).length >= 5) { this.env(ws, { t: 'gAviso', k: 'lleno' }); return; }
      (this.inv || (this.inv = new Map())).set(b.id, { g, de: a.id, t: now }); if (this.inv.size > 2000) for (const [k, v] of this.inv) if (now - v.t > 60e3) this.inv.delete(k);
      this.env(to, { t: 'gInv', de: a.id, n: a.n, tribu: a.tribu || '' }); return;
    }
    if (m.t === 'gSi' || m.t === 'gNo') {
      const iv = this.inv && this.inv.get(a.id); if (!iv || Date.now() - iv.t > 60e3) return; this.inv.delete(a.id);
      const de = this.socks().find(w => this.att(w).id === iv.de); if (!de) return; const d = this.att(de);
      if (m.t === 'gNo') { this.env(de, { t: 'gAviso', k: 'no', n: a.n }); return; }
      if (a.g) this.salirGrupo(ws, a);
      const g = d.g || iv.g; if (this.grupo(g).length >= 5) { this.env(ws, { t: 'gAviso', k: 'lleno' }); return; }
      if (!d.g) { d.g = g; d.gj = Date.now() - 1; de.serializeAttachment(d); }
      a.g = g; a.gj = Date.now(); a.rol = ''; ws.serializeAttachment(a); this.avisarGrupo(g); if (this.xs[g]) this.expAvisar(this.xs[g]); return;
    }
    if (m.t === 'gSal') { if (a.g) this.salirGrupo(ws, a); return; }
    if (m.t === 'gRol') {
      const r = String(m.r || ''); if (!a.g || !['pastor', 'rastreador', 'intercesor', 'heraldo', ''].includes(r)) return;
      if (r && this.grupo(a.g).some(([w, b]) => b.id !== a.id && b.rol === r)) { this.env(ws, { t: 'gAviso', k: 'rol' }); return; }
      if (this.ev && this.ev.carga === a.id && r !== 'pastor') return; /* el que lleva la oveja sigue siendo el pastor */
      a.rol = r; ws.serializeAttachment(a); this.avisarGrupo(a.g); if (this.xs[a.g]) this.expAvisar(this.xs[a.g]); return;
    }
    if (m.t === 'gSen') { /* el heraldo toca el shofar: una señal para su grupo */
      const now = Date.now(); if (!a.g || a.rol !== 'heraldo' || now - (a.senT || 0) < 20e3 || a.x == null) return; a.senT = now; ws.serializeAttachment(a);
      for (const [w] of this.grupo(a.g)) this.env(w, { t: 'gSen', id: a.id, n: a.n, x: a.x, z: a.z }); return;
    }
    if (m.t === 'gPista') { /* el intercesor oró: su grupo recibe la pista (el juego la calcula) */
      const now = Date.now(); if (!a.g || a.rol !== 'intercesor' || now - (a.pisT || 0) < 45e3 || !this.ev || this.ev.fase !== 'perdida') return; a.pisT = now; ws.serializeAttachment(a);
      for (const [w] of this.grupo(a.g)) this.env(w, { t: 'gPista', n: a.n }); return;
    }
    /* ---- la oveja perdida ---- */
    /* ---- las expediciones ---- */
    if (m.t === 'expSal') {
      const k = String(m.k || ''), D = EXP[k], now = Date.now(); if (!D || a.x == null) return; if (!a.g) { this.env(ws, { t: 'expAviso', k: 'grupo' }); return; } const mem = this.grupo(a.g);
      if (mem.length < 2) { this.env(ws, { t: 'expAviso', k: 'grupo' }); return; }
      if (this.lider(a.g) !== a.id) { this.env(ws, { t: 'expAviso', k: 'lider' }); return; }
      if (this.xs[a.g]) { this.env(ws, { t: 'expAviso', k: 'ya' }); return; }
      const R0 = Array.isArray(m.ruta) ? m.ruta.slice(0, 5).map(q => [Math.round(num(q && q[0], -5e3, 5e3)), Math.round(num(q && q[1], -5e3, 5e3))]) : [];
      if (R0.length !== 5 || Math.hypot(R0[0][0] - a.x, R0[0][1] - a.z) > 150) { this.env(ws, { t: 'expAviso', k: 'ruta' }); return; }
      for (let i = 1; i < 5; i++) { const d = Math.hypot(R0[i][0] - R0[i - 1][0], R0[i][1] - R0[i - 1][1]); if (d < 40 || d > 160) { this.env(ws, { t: 'expAviso', k: 'ruta' }); return; } }
      const lug = Array.isArray(m.lugares) ? m.lugares.slice(0, 5).map(x => str(x, 40)) : [];
      this.xs[a.g] = { g: a.g, k, ruta: R0, lug, i: 0, fase: 'ir', carga: '', cn: '', q: diaN() % D.q.length, bloq: 0, t0: now, fin: now + (this.env_.EV_PRUEBA ? 60 : 25) * 60e3 };
      await this.state.storage.put('xs', this.xs); this.expAvisar(this.xs[a.g], { nuevo: 1, quien: a.n }); return;
    }
    if (m.t === 'expHacer' || m.t === 'expDejar') {
      const X = a.g && this.xs[a.g], now = Date.now(); if (!X) return; if (now > X.fin) { await this.expFin(X, false, 'tiempo'); return; }
      if (m.t === 'expDejar') { if (this.lider(a.g) === a.id) await this.expFin(X, false, 'dejar'); return; }
      const tipo = EXP[X.k].pasos[X.i], P = X.ruta[X.i]; if (X.fase !== 'hacer' || a.x == null || Math.hypot(a.x - P[0], a.z - P[1]) > 18) return;
      if (!this.expPuede(X, a, tipo)) { this.env(ws, { t: 'expAviso', k: 'rol', r: EXP_ROL[tipo] }); return; }
      if (now - (a.expT || 0) < 1500) return; a.expT = now; ws.serializeAttachment(a);
      if (tipo === 'orar') { await this.expPaso(X, a.n); return; }
      if (tipo === 'pregunta') { if (now < X.bloq) return; const Q = EXP[X.k].q[X.q];
        if (Math.floor(num(m.r, 0, 9)) === (Q[2] + X.q + 1) % 3) { await this.expPaso(X, a.n); return; }
        X.bloq = now + 20e3; await this.state.storage.put('xs', this.xs); this.expAvisar(X, { mal: a.n }); return; }
      if (tipo === 'cargar') { X.fase = 'llevar'; X.carga = a.id; X.cn = a.n; await this.state.storage.put('xs', this.xs); this.expAvisar(X, { cargo: a.n }); return; }
      return;
    }
    /* ---- el mercado del pueblo ---- */
    if (m.t === 'mercPub' || m.t === 'mercTomar' || m.t === 'mercQuitar' || m.t === 'mercVer') {
      const now = Date.now(); let L = await this.mercLista();
      if (m.t === 'mercVer') { this.env(ws, { t: 'merc', l: this.mercPara(L, a) }); return; }
      if (now - (a.mercT || 0) < 800) { this.env(ws, { t: 'mercAviso', k: 'rapido' }); return; } a.mercT = now; ws.serializeAttachment(a);
      if (m.t === 'mercPub') { const da = mercItems(m.da), pide = mercItems(m.pide); if (!da || !pide || L.filter(o => o.p === a.p).length >= 3 || L.length >= 40) { this.env(ws, { t: 'mercAviso', k: L.length >= 40 ? 'lleno' : 'mal' }); return; }
        L.push({ id: 'o' + now.toString(36) + Math.random().toString(36).slice(2, 5), de: a.id, p: a.p, n: a.n, tribu: a.tribu || '', da, pide, at: now }); }
      if (m.t === 'mercQuitar') { const o = L.find(x => x.id === m.id && x.p === a.p); if (!o) return; L = L.filter(x => x !== o); this.env(ws, { t: 'mercRecibe', items: o.da, k: 'vuelve' }); }
      if (m.t === 'mercTomar') { const o = L.find(x => x.id === m.id); if (!o || o.p === a.p) { this.env(ws, { t: 'mercAviso', k: 'ya' }); return; } L = L.filter(x => x !== o);
        this.env(ws, { t: 'mercOk', id: o.id, da: o.pide, recibe: o.da, n: o.n });
        await this.mercEntregar(o.p, o.pide, 'cambio', a.n); }
      await this.state.storage.put('merc', L); this.mercAvisar(L); return;
    }
    /* ---- el campamento de las tribus: el lugar lo elige el primer juego que lo pide, y queda para siempre en este mundo ---- */
    if (m.t === 'campPos') {
      if (this.camp === undefined) this.camp = (await this.state.storage.get('camp')) || null; if (this.camp || a.x == null) return;
      const x = num(m.x, -5e3, 5e3), z = num(m.z, -5e3, 5e3); if (Math.hypot(x - a.x, z - a.z) > 400) return;
      this.camp = { x, z }; await this.state.storage.put('camp', this.camp); this.a_todos({ t: 'camp', x, z }, null); return;
    }
    if (m.t === 'tomar') { /* las luces de la fiesta: la toma el primero que llega (a 4 m) */
      const E = this.ev, now = Date.now(), i = Math.floor(+m.i); if (!E || E.tipo !== 'luces' || E.fase !== 'activa' || !a.tribu || a.x == null || now - (a.tomT || 0) < 250) return;
      const L = E.luces[i]; if (!L || L[2] || Math.hypot(a.x - L[0], a.z - L[1]) > 4) return; a.tomT = now; ws.serializeAttachment(a);
      L[2] = 1; E.tally[a.tribu] = (E.tally[a.tribu] || 0) + 1; const P = E.part[a.id] || (E.part[a.id] = { p: a.p, n: a.n, tribu: a.tribu, g: 0 }); P.g++;
      await this.state.storage.put('ev', E); /* cada luz queda guardada */
      this.a_todos({ t: 'evento', tipo: 'luces', fase: 'toma', ev: E.id, i, tribu: a.tribu, tally: E.tally }, null);
      if (E.luces.every(q => q[2])) await this.evFin(true); return;
    }
    /* ---- la cosecha y la caravana: el lugar lo elige el primer juego que responde (como con la oveja) ---- */
    if (m.t === 'evPos') {
      const E = this.ev; if (!E || E.fase !== 'semilla' || !E.tipo || E.tipo === 'oveja' || m.ev !== E.id || a.x == null) return; const now = Date.now();
      if (E.tipo === 'barcas') { /* largada, 8 boyas y llegada (cerca de la largada) */
        const R = Array.isArray(m.ruta) ? m.ruta.slice(0, BAR_BOYAS + 2).map(q => [Math.round(num(q && q[0], -5e3, 5e3)), Math.round(num(q && q[1], -5e3, 5e3))]) : []; if (R.length !== BAR_BOYAS + 2) return;
        let L = 0; for (let i = 1; i < R.length; i++) { const d = Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); if (d < 15 || d > 130) return; L += d; }
        if (L < 200 || L > 900 || Math.hypot(R[0][0] - R[R.length - 1][0], R[0][1] - R[R.length - 1][1]) > 30 || Math.hypot(R[0][0] - a.x, R[0][1] - a.z) > 600) return;
        const t0 = now + (this.env_.EV_PRUEBA ? 20 : 120) * 1e3; Object.assign(E, { fase: 'activa', ruta: R, largo: Math.round(L), t0, lugar: 'Mar de Galilea', part: {}, lleg: 0, fin: t0 + (this.env_.EV_PRUEBA ? 3 : 5) * 60e3 });
        await this.state.storage.put('ev', E); this.a_todos(this.evMsg(), null); await this.alEv(t0 + 1000); return; }
      if (E.tipo === 'enramadas') { const x = num(m.x, -5e3, 5e3), z = num(m.z, -5e3, 5e3); if (Math.hypot(x - E.sx, z - E.sz) > 260 || Math.hypot(x - a.x, z - a.z) < 30) return;
        const arb = Array.isArray(m.arb) ? m.arb.slice(0, 4).map(q => [Math.round(num(q && q[0], -5e3, 5e3)), Math.round(num(q && q[1], -5e3, 5e3))]) : []; if (arb.length !== 4 || arb.some(q => { const d = Math.hypot(q[0] - x, q[1] - z); return d < 20 || d > 100; })) return;
        Object.assign(E, { fase: 'activa', x: Math.round(x), z: Math.round(z), arb, lugar: str(m.lugar, 40), ap: [0, 0, 0, 0], carga: {}, part: {}, fin: now + (this.env_.EV_PRUEBA ? 3 : 10) * 60e3 });
        await this.state.storage.put('ev', E); this.a_todos(this.evMsg(), null); await this.alEv(E.fin); return; }
      if (E.tipo === 'cosecha') { const x = num(m.x, -5e3, 5e3), z = num(m.z, -5e3, 5e3); if (Math.hypot(x - E.sx, z - E.sz) > 260 || Math.hypot(x - a.x, z - a.z) < 30) return;
        const n = this.socks().filter(w => this.att(w).in).length; Object.assign(E, { fase: 'activa', x, z, lugar: str(m.lugar, 40), meta: Math.max(20, Math.min(150, n * 10)), hecho: 0, part: {}, fin: now + (this.env_.EV_PRUEBA ? 45 : 8) * 60e3 }); }
      else { const R = Array.isArray(m.ruta) ? m.ruta.slice(0, 10).map(q => [num(q && q[0], -5e3, 5e3), num(q && q[1], -5e3, 5e3)]) : [];
        if (R.length < 3 || Math.hypot(R[0][0] - E.sx, R[0][1] - E.sz) > 260) return; let L = 0; for (let i = 1; i < R.length; i++) { const d = Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); if (d > 130) return; L += d; } if (L < 160 || L > 460) return;
        const t0 = now + (this.env_.EV_PRUEBA ? 240e3 : 25e3); Object.assign(E, { fase: 'activa', ruta: R, largo: L, vel: 1.6, t0, lugar: str(m.lugar, 40), part: {}, fin: t0 + Math.round(L / 1.6 * 1000) }); }
      await this.state.storage.put('ev', E); this.a_todos(this.evMsg(), null); await this.alEv(E.fin); return;
    }
    if (m.t === 'rolUnir') { /* unir los rollos con quien tiene la otra mitad (a menos de 6 m) */
      const E = this.ev, now = Date.now(); if (!E || E.tipo !== 'rollos' || E.fase !== 'activa' || a.x == null || now - (a.rolT || 0) < 1500) return; a.rolT = now; ws.serializeAttachment(a);
      const yo = E.asig[a.id]; if (!yo || E.hechos[a.id]) return; const w2 = this.socks().find(w => this.att(w).id === m.to); if (!w2) return; const b = this.att(w2), su = E.asig[b.id];
      if (!su || E.hechos[b.id] || su[0] !== yo[0] || su[1] === yo[1]) { this.env(ws, { t: 'rolAviso', k: 'otro' }); return; }
      if (b.x == null || Math.hypot(a.x - b.x, a.z - b.z) > 6) { this.env(ws, { t: 'rolAviso', k: 'lejos' }); return; }
      E.hechos[a.id] = b.id; E.hechos[b.id] = a.id; E.part[a.id] = { p: a.p, n: a.n, tribu: a.tribu || '' }; E.part[b.id] = { p: b.p, n: b.n, tribu: b.tribu || '' }; await this.state.storage.put('ev', E);
      const TRo = this.env_.TRIBUS.get(this.env_.TRIBUS.idFromName('tribus')), tribus = {}; [a, b].forEach(x => { if (x.tribu) tribus[x.tribu] = (tribus[x.tribu] || 0) + 1; }); const res = {};
      for (const t in tribus) { try { res[t] = await (await TRo.fetch('https://t/evento', { method: 'POST', body: JSON.stringify({ t, k: 'rollos', n: tribus[t] }) })).json(); } catch (e) { } }
      for (const [w, x, y] of [[ws, a, b], [w2, b, a]]) { await this.semana(x, 'rollos', 1); let pr = false; try { pr = (await (await TRo.fetch('https://t/expHecha', { method: 'POST', body: JSON.stringify({ p: x.p, k: 'rollos' }) })).json()).primera; } catch (e) { }
        this.env(w, { t: 'rolOk', k: yo[0], con: y.n, premio: pr ? ROL_PREMIO : {}, ya: !pr, pts: PTS.rollos, logros: (res[x.tribu] || {}).nuevos || [], tlv: (res[x.tribu] || {}).lv || 0 }); }
      this.a_todos({ t: 'evento', tipo: 'rollos', fase: 'avance', ev: E.id, hechos: Object.keys(E.hechos) }, null);
      if (Object.keys(E.asig).every(id => E.hechos[id] || !this.socks().some(w => this.att(w).id === id))) await this.evFin(true); return;
    }
    if (m.t === 'fogIni' || m.t === 'fogSi' || m.t === 'fogR') { await this.fogMsg(ws, a, m); return; }
    if (m.t === 'teaIni' || m.t === 'teaSi' || m.t === 'teaR') { await this.teaMsg(ws, a, m); return; }
    if (m.t === 'ramCortar' || m.t === 'ramPoner') { /* la enramada: cortar una rama (de a una) y llevarla */
      const E = this.ev, now = Date.now(); if (!E || E.tipo !== 'enramadas' || E.fase !== 'activa' || a.x == null || now - (a.ramT || 0) < 1800) return; a.ramT = now; ws.serializeAttachment(a);
      if (m.t === 'ramCortar') { const k = Math.floor(num(m.k, 0, 3)), q = E.arb[k]; if (E.carga[a.id] != null) { this.env(ws, { t: 'ramAviso', k: 'lleno' }); return; }
        if (Math.hypot(a.x - q[0], a.z - q[1]) > 9) { this.env(ws, { t: 'ramAviso', k: 'lejos' }); return; } E.carga[a.id] = k; await this.state.storage.put('ev', E); this.env(ws, { t: 'ramCarga', k }); return; }
      const k = E.carga[a.id]; if (k == null) { this.env(ws, { t: 'ramAviso', k: 'vacio' }); return; } if (Math.hypot(a.x - E.x, a.z - E.z) > 10) { this.env(ws, { t: 'ramAviso', k: 'lejosE' }); return; }
      if (E.ap[k] >= ENR_C) { this.env(ws, { t: 'ramAviso', k: 'sobra', r: k }); return; }
      delete E.carga[a.id]; E.ap[k]++; const P = E.part[a.id] || (E.part[a.id] = { p: a.p, n: a.n, tribu: a.tribu || '', g: 0 }); P.g++;
      this.env(ws, { t: 'ramCarga', k: -1 }); if (E.ap.every(n => n >= ENR_C)) { await this.evFin(true); return; }
      await this.state.storage.put('ev', E); this.a_todos({ t: 'evento', tipo: 'enramadas', fase: 'avance', ev: E.id, ap: E.ap, quien: a.n, k }, null); return;
    }
    if (m.t === 'barSubir') { /* subir a una barca en la largada, antes de la salida */
      const E = this.ev, now = Date.now(); if (!E || E.tipo !== 'barcas' || E.fase !== 'activa' || a.x == null) return;
      if (now >= E.t0) { this.env(ws, { t: 'barAviso', k: 'salio' }); return; } if (E.part[a.id]) return;
      if (Math.hypot(a.x - E.ruta[0][0], a.z - E.ruta[0][1]) > 18) { this.env(ws, { t: 'barAviso', k: 'lejos' }); return; }
      if (Object.keys(E.part).length >= BAR_MAX) { this.env(ws, { t: 'barAviso', k: 'lleno' }); return; }
      E.part[a.id] = { p: a.p, n: a.n, tribu: a.tribu || '', b: 0, sal: 0, pos: 0, ms: 0 }; await this.state.storage.put('ev', E);
      this.a_todos(this.barRem(E, 'avance'), null); return;
    }
    if (m.t === 'cosechar') {
      const E = this.ev, now = Date.now(); if (!E || E.tipo !== 'cosecha' || E.fase !== 'activa' || a.x == null || Math.hypot(a.x - E.x, a.z - E.z) > 15 || now - (a.cosT || 0) < 1100) return; a.cosT = now; ws.serializeAttachment(a);
      const P = E.part[a.id] || (E.part[a.id] = { p: a.p, n: a.n, tribu: a.tribu || '', g: 0 }); P.g++; E.hecho++;
      if (E.hecho >= E.meta) { await this.evFin(true); return; }
      await this.state.storage.put('ev', E);
      this.a_todos({ t: 'evento', tipo: 'cosecha', fase: 'avance', ev: E.id, hecho: E.hecho, meta: E.meta }, null); return;
    }
    if (m.t === 'ovejaPos') { /* el primer juego que responde elige dónde (lejos de quien la elige) */
      const E = this.ev; if (!E || E.fase !== 'semilla' || (E.tipo && E.tipo !== 'oveja') || m.ev !== E.id || a.x == null) return;
      const x = num(m.x, -5e3, 5e3), z = num(m.z, -5e3, 5e3), rx = num(m.rx, -5e3, 5e3), rz = num(m.rz, -5e3, 5e3);
      if (Math.hypot(x - a.x, z - a.z) < 60 || Math.hypot(x - E.sx, z - E.sz) > 260 || Math.hypot(rx - x, rz - z) < 40) return;
      Object.assign(E, { fase: 'perdida', x, z, rx, rz, lugar: str(m.lugar, 40), fin: Date.now() + 12 * 60e3 }); await this.state.storage.put('ev', E);
      this.a_todos(this.evMsg(), null); await this.alEv(E.fin); return;
    }
    if (m.t === 'ovejaVi') { const E = this.ev; if (!E || E.fase !== 'perdida' || a.x == null || Math.hypot(a.x - E.x, a.z - E.z) > 10 || E.vista) return;
      E.vista = a.id; this.state.storage.put('ev', E); const msg = { t: 'oveja', fase: 'vista', ev: E.id, n: a.n, id: a.id }; if (a.g) for (const [w] of this.grupo(a.g)) this.env(w, msg); else this.env(ws, msg); return; }
    if (m.t === 'ovejaCargar') {
      const E = this.ev; if (!E || E.fase !== 'perdida' || a.x == null || Math.hypot(a.x - E.x, a.z - E.z) > 10) return;
      if (!a.g || a.rol !== 'pastor' || this.grupo(a.g).length < 2) { this.env(ws, { t: 'gAviso', k: 'pastor' }); return; }
      E.fase = 'cargada'; E.carga = a.id; E.g = a.g; E.cn = a.n; await this.state.storage.put('ev', E); this.a_todos(this.evMsg(), null); return;
    }
    if (m.t === 'rep') {
      const to = this.socks().find(w => this.att(w).id === m.to); if (!to) return; const b = this.att(to); if (b.m === a.m) return;
      /* se guarda (no solo en memoria) para que no se pierda si el servidor se duerme */
      const now = Date.now(); let r = await this.state.storage.get('r:' + b.m); if (!r || now - r.t > 30 * 60e3) r = { t: now, de: [] };
      if (!r.de.includes(a.m)) r.de.push(a.m);
      if (r.de.length >= 3) { await this.state.storage.delete('r:' + b.m); await this.state.storage.put('b:' + b.m, now + 30 * 60e3); this.sacar(b.m, 'reportes'); }
      else await this.state.storage.put('r:' + b.m, r);
      return;
    }
  }
  /* el mercado: las ofertas viven 30 minutos; al vencer, lo ofrecido vuelve a su dueño (aunque no esté conectado) */
  async mercLista() { const now = Date.now(); let L = (await this.state.storage.get('merc')) || []; const venc = L.filter(o => now - o.at > 30 * 60e3);
    if (venc.length) { L = L.filter(o => now - o.at <= 30 * 60e3); for (const o of venc) await this.mercEntregar(o.p, o.da, 'vence', ''); await this.state.storage.put('merc', L); this.mercAvisar(L); } return L; }
  /* a cada uno la lista sin el código de los demás; solo se marca cuáles son suyas */
  mercPara(L, b) { return L.map(o => ({ id: o.id, n: o.n, tribu: o.tribu, da: o.da, pide: o.pide, at: o.at, mia: !!(b && o.p === b.p) })); }
  mercAvisar(L) { for (const w of this.socks()) { const b = this.att(w); if (b.in) this.env(w, { t: 'merc', l: this.mercPara(L, b) }); } }
  async mercEntregar(p, items, k, quien) {
    const w = this.socks().find(x => { const b = this.att(x); return b.in && b.p === p; });
    if (w) { this.env(w, { t: 'mercRecibe', items, k, quien }); return; }
    try { await this.env_.TRIBUS.get(this.env_.TRIBUS.idFromName('tribus')).fetch('https://t/entrega', { method: 'POST', body: JSON.stringify({ p, items, k, quien }) }); } catch (e) { }
  }
  /* lo de cada uno para los títulos de la semana */
  async semana(b, k, q) { if (!b || !b.p) return; try { await this.env_.TRIBUS.get(this.env_.TRIBUS.idFromName('tribus')).fetch('https://t/semana', { method: 'POST', body: JSON.stringify({ m: b.p, n: b.n, t: b.tribu || '', k, q }) }); } catch (e) { } }
  /* ---- expediciones ---- */
  lider(g) { const L = this.grupo(g).sort((x, y) => (x[1].gj || 0) - (y[1].gj || 0)); return L.length ? L[0][1].id : ''; }
  /* el rol que pide el tramo; si nadie del grupo lo tiene, cualquiera */
  expPuede(X, a, tipo) { const r = EXP_ROL[tipo]; if (!r) return true; return a.rol === r || !this.grupo(X.g).some(([w, b]) => b.rol === r); }
  expMsg(X, b) { const D = EXP[X.k], tipo = D.pasos[X.i], P = X.fase === 'llevar' ? X.ruta[4] : X.ruta[X.i], hayR = this.grupo(X.g).some(([w, c]) => c.rol === 'rastreador');
    const o = { t: 'exp', k: X.k, i: X.i, tipo, fase: X.fase, fin: X.fin, ahora: Date.now(), lugar: X.lug[X.fase === 'llevar' ? 4 : X.i] || '', carga: X.carga, cn: X.cn, bloq: X.bloq };
    if (tipo === 'rastro' && X.fase === 'ir') { if (b.rol === 'rastreador' || !hayR) { if (b.rol === 'rastreador') o.pos = P; else { const an = (X.t0 % 628) / 100; o.zona = [Math.round(P[0] + Math.cos(an) * 14), Math.round(P[1] + Math.sin(an) * 14)]; } } else o.sigue = 1; }
    else o.pos = P;
    if (tipo === 'pregunta' && X.fase === 'hacer') { const Q = D.q[X.q], s = (X.q + 1) % 3, op = Q[1].map((x, j) => Q[1][(j - s + 3) % 3]); o.q = [Q[0], op, Q[3]]; } /* las opciones van corridas (siempre igual para esa pregunta), así la correcta no es siempre la primera */
    return o; }
  expAvisar(X, extra) { for (const [w, b] of this.grupo(X.g)) this.env(w, Object.assign(this.expMsg(X, b), extra || {})); }
  async expPaso(X, quien) { X.i++; X.fase = 'ir'; X.bloq = 0; await this.state.storage.put('xs', this.xs); this.expAvisar(X, { paso: quien }); }
  /* cada vez que alguien del grupo se mueve: ¿llegaron? */
  async expAndar(a) {
    const X = this.xs[a.g], now = Date.now(); if (!X) return; if (now > X.fin) { await this.expFin(X, false, 'tiempo'); return; }
    const tipo = EXP[X.k].pasos[X.i], mem = this.grupo(X.g), cerca = (P, r) => mem.every(([w, b]) => b.x != null && Math.hypot(b.x - P[0], b.z - P[1]) <= r);
    if (X.fase === 'ir') { const P = X.ruta[X.i];
      if (tipo === 'rastro') { if (Math.hypot(a.x - P[0], a.z - P[1]) <= 9) await this.expPaso(X, a.n); return; }
      if (cerca(P, 16)) { X.fase = 'hacer'; await this.state.storage.put('xs', this.xs); this.expAvisar(X, { llegaron: 1 }); } return; }
    if (X.fase === 'llevar') { const c = mem.find(([w, b]) => b.id === X.carga); if (!c) return; const b = c[1], F = X.ruta[4];
      if (Math.hypot(b.x - F[0], b.z - F[1]) <= 9 && cerca(F, 22)) await this.expFin(X, true); }
  }
  /* alguien se fue del grupo: si quedan menos de 2 se termina; si se fue el que cargaba, lo cargado queda ahí */
  async expGrupo(g, a) { const X = this.xs && this.xs[g]; if (!X) return; if (this.grupo(g).length < 2) { await this.expFin(X, false, 'grupo'); return; }
    if (X.fase === 'llevar' && X.carga === a.id) { X.fase = 'hacer'; X.ruta[X.i] = a.x != null ? [a.x, a.z] : X.ruta[X.i]; X.carga = ''; X.cn = ''; await this.state.storage.put('xs', this.xs); this.expAvisar(X, { solto: a.n }); } }
  async expFin(X, ok, por) {
    delete this.xs[X.g]; await this.state.storage.put('xs', this.xs); const mem = this.grupo(X.g);
    if (!ok) { for (const [w] of mem) this.env(w, { t: 'expFin', ok: 0, k: X.k, por: por || '' }); return; }
    const TRo = this.env_.TRIBUS.get(this.env_.TRIBUS.idFromName('tribus')), tribus = {}, res = {}, nombres = mem.map(([w, b]) => b.n);
    mem.forEach(([w, b]) => { if (b.tribu) tribus[b.tribu] = (tribus[b.tribu] || 0) + 1; });
    for (const t in tribus) { try { res[t] = await (await TRo.fetch('https://t/evento', { method: 'POST', body: JSON.stringify({ t, k: 'expedicion', n: tribus[t] }) })).json(); } catch (e) { } }
    for (const [w, b] of mem) { await this.semana(b, 'expedicion', 1); let h = {}; try { h = await (await TRo.fetch('https://t/expHecha', { method: 'POST', body: JSON.stringify({ p: b.p, k: X.k }) })).json(); } catch (e) { }
      this.env(w, { t: 'expFin', ok: 1, k: X.k, premio: h.primera ? EXP[X.k].premio : {}, ya: !h.primera, nombres, min: Math.round((Date.now() - X.t0) / 60e3), pts: PTS.expedicion, logros: (res[b.tribu] || {}).nuevos || [], tlv: (res[b.tribu] || {}).lv || 0 }); }
  }
  /* ---- grupos ---- */
  grupo(g) { return g ? this.socks().map(w => [w, this.att(w)]).filter(([w, b]) => b.in && b.g === g) : []; }
  avisarGrupo(g) {
    const L = this.grupo(g).sort((x, y) => (x[1].gj || 0) - (y[1].gj || 0)), l = L.map(([w, b], i) => ({ id: b.id, n: b.n, rol: b.rol || '', tribu: b.tribu || '', lider: i === 0 ? 1 : 0 }));
    if (L.length === 1) { const [w, b] = L[0]; b.g = ''; b.rol = ''; w.serializeAttachment(b); this.env(w, { t: 'grupo', g: '', l: [] }); return; } /* uno solo ya no es grupo */
    for (const [w] of L) this.env(w, { t: 'grupo', g, l });
  }
  salirGrupo(ws, a) { const g = a.g; a.g = ''; a.rol = ''; ws.serializeAttachment(a); this.env(ws, { t: 'grupo', g: '', l: [] }); this.soltar(a); const X = this.xs && this.xs[g]; if (X) { this.env(ws, { t: 'expFin', ok: 0, k: X.k, por: 'saliste' }); this.expGrupo(g, a); } this.avisarGrupo(g); }
  /* si el que lleva la oveja se va o sale del grupo, la oveja queda donde estaba */
  soltar(a) { const E = this.ev; if (!E || E.fase !== 'cargada' || E.carga !== a.id) return; Object.assign(E, { fase: 'perdida', carga: '', g: '', x: a.x != null ? a.x : E.x, z: a.z != null ? a.z : E.z, vista: '' }); this.state.storage.put('ev', E); this.a_todos(this.evMsg(), null); }
  /* ---- eventos del mundo: la oveja perdida (Lucas 15). Cada 15 minutos, si hay 2 o más jugadores ---- */
  /* dónde va la caravana en cada momento (el juego hace la misma cuenta para dibujarla) */
  cvPos(E, t) { const R = E.ruta; let d = Math.max(0, (t - E.t0) / 1000 * E.vel); for (let i = 1; i < R.length; i++) { const s = Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); if (d <= s) { const k = d / s; return [R[i - 1][0] + (R[i][0] - R[i - 1][0]) * k, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * k]; } d -= s; } return R[R.length - 1]; }
  /* el que camina cerca de la caravana (22 m) va sumando tiempo */
  cvAndar(a) { const E = this.ev, now = Date.now(); if (!E || E.tipo !== 'caravana' || E.fase !== 'activa' || now < E.t0 || a.x == null) return; const [x, z] = this.cvPos(E, now);
    if (Math.hypot(a.x - x, a.z - z) > 22) { if (E.part[a.id]) E.part[a.id].l = 0; return; } const P = E.part[a.id] || (E.part[a.id] = { p: a.p, n: a.n, tribu: a.tribu || '', ms: 0, l: 0 }); if (P.l) P.ms += Math.min(6000, now - P.l); P.l = now; if (now - (E.gT || 0) > 10000) { E.gT = now; this.state.storage.put('ev', E); } } /* hasta 6 s entre avisos: un celular lento igual suma */
  /* ---- la carrera de barcas ---- */
  barRem(E, fase) { return { t: 'evento', tipo: 'barcas', fase, ev: E.id, rem: Object.entries(E.part || {}).map(([id, P]) => [id, P.n, P.tribu, P.b, P.pos, P.ms]) }; }
  async barAndar(ws, a) {
    const E = this.ev, now = Date.now(); if (!E || E.fase !== 'activa' || now < E.t0 || a.x == null) return; const P = E.part[a.id]; if (!P || P.pos) return;
    /* un salto imposible (más de 15 m/s) no cuenta: la boya hay que pasarla navegando */
    const dt = P.lt ? (now - P.lt) / 1000 : 0, rapido = P.lt && dt > 0 && Math.hypot(a.x - P.lx, a.z - P.lz) / Math.max(dt, .15) > 15; P.lt = now; P.lx = a.x; P.lz = a.z; if (rapido) return;
    const R = E.ruta; if (!P.sal) { if (Math.hypot(a.x - R[0][0], a.z - R[0][1]) <= 30) P.sal = 1; else { if (!P.avF) { P.avF = 1; this.env(ws, { t: 'barAviso', k: 'largada' }); } return; } }
    const Q = R[P.b + 1]; if (!Q || Math.hypot(a.x - Q[0], a.z - Q[1]) > (P.b + 1 === R.length - 1 ? 12 : 10)) return;
    P.b++; if (P.b === R.length - 1) { P.pos = ++E.lleg; P.ms = now - E.t0; }
    await this.state.storage.put('ev', E); this.a_todos(this.barRem(E, 'avance'), null);
    if (Object.values(E.part).every(x => x.pos)) await this.evFin(true);
  }
  async lucesFin() {
    const E = this.ev, now = Date.now(); this.ev = { fase: 'nada', id: E.id }; await this.state.storage.put('ev', this.ev); await this.alEv(now + 15 * 60e3);
    const rank = Object.entries(E.tally).sort((a, b) => b[1] - a[1]), gana = rank[0] && rank[0][1] >= 3 && (!rank[1] || rank[0][1] > rank[1][1]) ? rank[0][0] : '';
    const TRo = this.env_.TRIBUS.get(this.env_.TRIBUS.idFromName('tribus')), res = {};
    for (const [t, q] of rank) { try { res[t] = await (await TRo.fetch('https://t/evento', { method: 'POST', body: JSON.stringify({ t, k: 'luces', n: Math.min(100, q) }) })).json(); } catch (e) { } }
    for (const id in E.part) await this.semana(E.part[id], 'luces', E.part[id].g);
    let est = null; if (gana) { try { est = await (await TRo.fetch('https://t/estandarte', { method: 'POST', body: JSON.stringify({ t: gana }) })).json(); } catch (e) { } }
    for (const w of this.socks()) { const b = this.att(w); if (!b.in) continue; const P = E.part[b.id], mios = b.tribu && gana === b.tribu ? ((est || {}).nuevos || []).concat((res[b.tribu] || {}).nuevos || []) : ((res[b.tribu] || {}).nuevos || []);
      this.env(w, { t: 'evento', tipo: 'luces', fase: P ? 'lograda' : 'terminada', ev: E.id, yo: P ? 1 : 0, rank: rank.slice(0, 12), gana, g: P ? P.g : 0, logros: P ? mios : [], tlv: (res[b.tribu] || {}).lv || 0 }); }
  }
  /* termina la cosecha o la caravana: premio para los que participaron (3 gavillas, o la mitad del camino) */
  async evFin(ok) {
    const E = this.ev; if (!E || !E.tipo || E.tipo === 'oveja') return; if (E.tipo === 'luces') return this.lucesFin(); const now = Date.now(), dur = E.tipo === 'caravana' ? E.fin - E.t0 : 0;
    if (E.tipo === 'barcas') return this.barFin();
    if (E.tipo === 'rollos') return this.rolFin();
    const gan = Object.entries(E.part || {}).filter(([id, P]) => E.tipo === 'cosecha' ? ok && P.g >= 3 : E.tipo === 'enramadas' ? ok && P.g >= 1 : P.ms >= dur * .5), tribus = {}; gan.forEach(([id, P]) => { if (P.tribu) tribus[P.tribu] = (tribus[P.tribu] || 0) + 1; });
    this.ev = { fase: 'nada', id: E.id }; await this.state.storage.put('ev', this.ev); await this.alEv(now + 15 * 60e3);
    const TRo = this.env_.TRIBUS.get(this.env_.TRIBUS.idFromName('tribus')), res = {};
    for (const t in tribus) { try { res[t] = await (await TRo.fetch('https://t/evento', { method: 'POST', body: JSON.stringify({ t, k: E.tipo, n: tribus[t] }) })).json(); } catch (e) { } }
    const prem = {}; for (const [id, P] of gan) { await this.semana(P, E.tipo, E.tipo === 'cosecha' || E.tipo === 'enramadas' ? P.g : 1);
      if (E.tipo === 'enramadas') { try { prem[id] = (await (await TRo.fetch('https://t/expHecha', { method: 'POST', body: JSON.stringify({ p: P.p, k: 'enramadas' }) })).json()).primera; } catch (e) { } } }
    const ids = new Set(gan.map(([id]) => id)), socks = this.socks(), nombres = gan.map(([id, P]) => P.n).slice(0, 30);
    for (const w of socks) { const b = this.att(w); if (!b.in) continue; const P = (E.part || {})[b.id];
      this.env(w, { t: 'evento', tipo: E.tipo, fase: ids.has(b.id) ? 'lograda' : ok || E.tipo === 'caravana' ? 'terminada' : 'fin', ev: E.id, yo: ids.has(b.id) ? 1 : 0, n: gan.length, nombres, pts: PTS[E.tipo], g: P ? P.g || 0 : 0, premio: E.tipo === 'enramadas' && prem[b.id] ? ENR_PREMIO : {}, ya: E.tipo === 'enramadas' && ids.has(b.id) && !prem[b.id], logros: ids.has(b.id) ? ((res[b.tribu] || {}).nuevos || []) : [], tlv: (res[b.tribu] || {}).lv || 0 }); }
  }
  async rolFin() {
    const E = this.ev, now = Date.now(), n = Object.keys(E.hechos || {}).length / 2; this.ev = { fase: 'nada', id: E.id }; await this.state.storage.put('ev', this.ev); await this.alEv(now + 15 * 60e3);
    this.a_todos({ t: 'evento', tipo: 'rollos', fase: 'fin', ev: E.id, n }, null);
  }
  /* ---- las preguntas en la fogata ---- */
  async fogMsg(ws, a, m) {
    if (this.fog === undefined) this.fog = (await this.state.storage.get('fog')) || null; if (this.camp === undefined) this.camp = (await this.state.storage.get('camp')) || null;
    const F = this.fog, C = this.camp, now = Date.now(), cerca = r => C && a.x != null && Math.hypot(a.x - C.x, a.z - C.z) <= r;
    if (m.t === 'fogIni') {
      if (F) { this.env(ws, { t: 'fogAviso', k: 'ya' }); return; } if (!cerca(12)) { this.env(ws, { t: 'fogAviso', k: 'lejos' }); return; }
      const fogT = (await this.state.storage.get('fogT')) || 0; if (now - fogT < (this.env_.EV_PRUEBA ? 5e3 : 4 * 60e3)) { this.env(ws, { t: 'fogAviso', k: 'pronto', s: Math.ceil((fogT + 4 * 60e3 - now) / 1000) }); return; }
      const qs = []; while (qs.length < FOG_N) { const i = Math.floor(Math.random() * FOG_Q.length); if (!qs.includes(i)) qs.push(i); }
      this.fog = { id: 'f' + now.toString(36), fase: 'junta', next: now + (this.env_.EV_PRUEBA ? 3 : 25) * 1e3, part: { [a.id]: { p: a.p, n: a.n, tribu: a.tribu || '', ok: 0, pts: 0 } }, qs, i: -1, resp: {}, quien: a.n };
      await this.state.storage.put('fog', this.fog); this.a_todos(this.fogMsgJunta(), null); await this.alPoner(); return;
    }
    if (!F) return;
    if (m.t === 'fogSi') { if (F.fase !== 'junta' || F.part[a.id]) return; if (!cerca(14)) { this.env(ws, { t: 'fogAviso', k: 'lejos' }); return; } if (Object.keys(F.part).length >= 30) { this.env(ws, { t: 'fogAviso', k: 'lleno' }); return; }
      F.part[a.id] = { p: a.p, n: a.n, tribu: a.tribu || '', ok: 0, pts: 0 }; await this.state.storage.put('fog', F); this.a_todos(this.fogMsgJunta(), null); return; }
    if (m.t === 'fogR') { const P = F.part[a.id]; if (F.fase !== 'preg' || !P || Math.floor(+m.i) !== F.i || F.resp[a.id] != null || now > F.next) return;
      const Q = FOG_Q[F.qs[F.i]], n = Q[1].length, s = F.qs[F.i] % n, r = Math.floor(num(m.r, 0, 9)), bien = r === (Q[2] - s + n) % n; F.resp[a.id] = r;
      if (bien) { P.ok++; P.pts += 100 + Math.round(50 * Math.max(0, F.next - now) / (FOG_SEG * 1000)); } await this.state.storage.put('fog', F); this.env(ws, { t: 'fog', fase: 'ok', id: F.id, i: F.i }); return; }
  }
  fogMsgJunta() { const F = this.fog; return { t: 'fog', fase: 'junta', id: F.id, next: F.next, ahora: Date.now(), quien: F.quien, part: Object.entries(F.part).map(([id, P]) => [id, P.n, P.tribu]) }; }
  fogTabla(F) { return Object.entries(F.part).map(([id, P]) => [id, P.n, P.tribu, P.ok, P.pts]).sort((x, y) => y[4] - x[4]); }
  fogEnviar(F, o) { for (const w of this.socks()) { const b = this.att(w); if (b.in && F.part[b.id]) this.env(w, o); } }
  async fogPaso() {
    const F = this.fog, now = Date.now(); if (!F) return;
    if (F.fase === 'junta' && Object.keys(F.part).length < 2) { this.fog = null; await this.state.storage.delete('fog'); this.a_todos({ t: 'fog', fase: 'nada', id: F.id, por: 'pocos' }, null); return; }
    if (F.fase === 'junta' || F.fase === 'resp') { F.i++;
      if (F.i >= FOG_N) return this.fogFin();
      const Q = FOG_Q[F.qs[F.i]], n = Q[1].length, s = F.qs[F.i] % n; F.fase = 'preg'; F.resp = {}; F.next = now + FOG_SEG * 1000; await this.state.storage.put('fog', F);
      this.fogEnviar(F, { t: 'fog', fase: 'preg', id: F.id, i: F.i, de: FOG_N, q: Q[0], o: Q[1].map((x, j) => Q[1][(j + s) % n]), ref: Q[3], next: F.next, ahora: now }); return; }
    if (F.fase === 'preg') { const Q = FOG_Q[F.qs[F.i]], n = Q[1].length, s = F.qs[F.i] % n, ok = (Q[2] - s + n) % n; F.fase = 'resp'; F.next = now + 6000; await this.state.storage.put('fog', F);
      for (const w of this.socks()) { const b = this.att(w); if (!b.in || !F.part[b.id]) continue; this.env(w, { t: 'fog', fase: 'resp', id: F.id, i: F.i, a: ok, exp: Q[4], ref: Q[3], tuya: F.resp[b.id] != null ? F.resp[b.id] : -1, tabla: this.fogTabla(F).slice(0, 5).map(x => x.slice(1)) }); } }
  }
  async fogFin() {
    const F = this.fog, now = Date.now(); this.fog = null; await this.state.storage.delete('fog'); await this.state.storage.put('fogT', now);
    const T = this.fogTabla(F), TRo = this.env_.TRIBUS.get(this.env_.TRIBUS.idFromName('tribus')), tribus = {}, res = {};
    T.forEach(([id, n, t, ok]) => { if (t && ok) tribus[t] = (tribus[t] || 0) + ok; });
    for (const t in tribus) { try { res[t] = await (await TRo.fetch('https://t/evento', { method: 'POST', body: JSON.stringify({ t, k: 'fogata', n: tribus[t] }) })).json(); } catch (e) { } }
    for (const w of this.socks()) { const b = this.att(w); if (!b.in) continue; const P = F.part[b.id];
      if (!P) { this.env(w, { t: 'fog', fase: 'nada', id: F.id, por: 'fin', gana: T[0] ? T[0][1] : '' }); continue; }
      if (P.ok) await this.semana(P, 'fogata', P.ok); let pr = false; if (P.ok >= 3) { try { pr = (await (await TRo.fetch('https://t/expHecha', { method: 'POST', body: JSON.stringify({ p: P.p, k: 'fogata' }) })).json()).primera; } catch (e) { } }
      this.env(w, { t: 'fog', fase: 'fin', id: F.id, ok: P.ok, de: FOG_N, pts: P.pts, puesto: T.findIndex(x => x[0] === b.id) + 1, tabla: T.slice(0, 5).map(x => x.slice(1)), premio: pr ? FOG_PREMIO : {}, ya: P.ok >= 3 && !pr, tpts: PTS.fogata * P.ok, logros: P.ok ? ((res[P.tribu] || {}).nuevos || []) : [], tlv: (res[P.tribu] || {}).lv || 0 }); }
  }
  /* ---- el teatro de parábolas (escenario en el campamento, 13 m al sur del fuego) ---- */
  teaEsc() { const C = this.camp; return C ? { x: C.x, z: C.z + 13 } : null; }
  async teaMsg(ws, a, m) {
    if (this.tea === undefined) this.tea = (await this.state.storage.get('tea')) || null; if (this.camp === undefined) this.camp = (await this.state.storage.get('camp')) || null;
    const T = this.tea, X = this.teaEsc(), now = Date.now(), cerca = r => X && a.x != null && Math.hypot(a.x - X.x, a.z - X.z) <= r;
    if (m.t === 'teaIni') {
      if (T) { this.env(ws, { t: 'teaAviso', k: 'ya' }); return; } if (!cerca(8)) { this.env(ws, { t: 'teaAviso', k: 'lejos' }); return; }
      const teaT = (await this.state.storage.get('teaT')) || 0; if (now - teaT < (this.env_.EV_PRUEBA ? 5e3 : 3 * 60e3)) { this.env(ws, { t: 'teaAviso', k: 'pronto', s: Math.ceil((teaT + 3 * 60e3 - now) / 1000) }); return; }
      const nn = ((await this.state.storage.get('teaN')) || 0); await this.state.storage.put('teaN', nn + 1);
      this.tea = { id: 't' + now.toString(36), fase: 'junta', pa: nn % TEA.length, next: now + (this.env_.EV_PRUEBA ? 3 : 25) * 1e3, act: [[a.id, a.p, a.n, a.tribu || '']], i: -1, ok: 0, quien: a.n };
      await this.state.storage.put('tea', this.tea); this.a_todos(this.teaJunta(), null); await this.alPoner(); return;
    }
    if (!T) return;
    if (m.t === 'teaSi') { if (T.fase !== 'junta' || T.act.some(x => x[0] === a.id)) return; if (!cerca(12)) { this.env(ws, { t: 'teaAviso', k: 'lejos' }); return; } if (T.act.length >= 4) { this.env(ws, { t: 'teaAviso', k: 'lleno' }); return; }
      T.act.push([a.id, a.p, a.n, a.tribu || '']); await this.state.storage.put('tea', T); this.a_todos(this.teaJunta(), null); return; }
    if (m.t === 'teaR') { if (T.fase !== 'paso' || Math.floor(+m.i) !== T.i || now > T.next) return; const Pa = TEA[T.pa].pasos[T.i], quien = T.act[Pa[0] % T.act.length]; if (quien[0] !== a.id) return;
      const M = this.teaMarca(Pa[1]); if (a.x == null || Math.hypot(a.x - M.x, a.z - M.z) > 3) { this.env(ws, { t: 'teaAviso', k: 'marca' }); return; }
      const s = (T.pa + T.i) % 3, r = Math.floor(num(m.r, 0, 2)); if ((r + s) % 3 !== 0) { T.err = (T.err || 0) + 1; await this.state.storage.put('tea', T); this.env(ws, { t: 'teaAviso', k: 'mal' }); return; }
      if (!T.err) T.ok++; T.fase = 'linea'; T.next = now + 5000; await this.state.storage.put('tea', T);
      this.a_todos({ t: 'tea', fase: 'linea', id: T.id, i: T.i, n: quien[2], rol: TEA[T.pa].roles[Pa[0]], tx: Pa[2], quien: quien[0] }, null); await this.alPoner(); return; }
  }
  teaMarca(k) { const X = this.teaEsc(); return { x: X.x + [0, -3.2, 3.2][k], z: X.z }; }
  teaJunta() { const T = this.tea, P = TEA[T.pa]; return { t: 'tea', fase: 'junta', id: T.id, pa: T.pa, n: P.n, ref: P.ref, roles: P.roles, next: T.next, ahora: Date.now(), quien: T.quien, act: T.act.map(x => [x[0], x[2], x[3]]) }; }
  async teaPaso() {
    const T = this.tea, now = Date.now(); if (!T) return; const P = TEA[T.pa];
    if (T.fase === 'junta' && T.act.length < 2) { this.tea = null; await this.state.storage.delete('tea'); this.a_todos({ t: 'tea', fase: 'nada', id: T.id, por: 'pocos' }, null); return; }
    if (T.fase === 'paso') { /* se terminó el tiempo: el narrador dice la línea y sigue */ const Pa = P.pasos[T.i]; T.fase = 'linea'; T.next = now + 5000; await this.state.storage.put('tea', T);
      this.a_todos({ t: 'tea', fase: 'linea', id: T.id, i: T.i, n: '', rol: P.roles[Pa[0]], tx: Pa[2], narr: 1 }, null); return; }
    T.i++; T.err = 0;
    if (T.i >= P.pasos.length) return this.teaFin();
    const Pa = P.pasos[T.i], s = (T.pa + T.i) % 3, quien = T.act[Pa[0] % T.act.length], ops = [0, 1, 2].map(j => Pa[2 + (j + s) % 3]);
    T.fase = 'paso'; T.next = now + TEA_SEG * 1000; await this.state.storage.put('tea', T);
    for (const w of this.socks()) { const b = this.att(w); if (!b.in) continue; this.env(w, { t: 'tea', fase: 'paso', id: T.id, i: T.i, de: P.pasos.length, rol: P.roles[Pa[0]], marca: Pa[1], quien: quien[0], qn: quien[2], ops: b.id === quien[0] ? ops : null, next: T.next, ahora: now }); }
  }
  async teaFin() {
    const T = this.tea, P = TEA[T.pa], now = Date.now(); this.tea = null; await this.state.storage.delete('tea'); await this.state.storage.put('teaT', now);
    const bien = T.ok / P.pasos.length >= .5, TRo = this.env_.TRIBUS.get(this.env_.TRIBUS.idFromName('tribus')), tribus = {}, res = {}, prem = {};
    if (bien) { T.act.forEach(x => { if (x[3]) tribus[x[3]] = (tribus[x[3]] || 0) + 1; });
      for (const t in tribus) { try { res[t] = await (await TRo.fetch('https://t/evento', { method: 'POST', body: JSON.stringify({ t, k: 'teatro', n: tribus[t] }) })).json(); } catch (e) { } }
      for (const x of T.act) { await this.semana({ p: x[1], n: x[2], tribu: x[3] }, 'teatro', 1); try { prem[x[0]] = (await (await TRo.fetch('https://t/expHecha', { method: 'POST', body: JSON.stringify({ p: x[1], k: 'teatro' }) })).json()).primera; } catch (e) { } } }
    for (const w of this.socks()) { const b = this.att(w); if (!b.in) continue; const yo = T.act.find(x => x[0] === b.id);
      this.env(w, { t: 'tea', fase: 'fin', id: T.id, n: P.n, ref: P.ref, ok: T.ok, de: P.pasos.length, bien, actores: T.act.map(x => x[2]), yo: !!yo, premio: yo && bien && prem[b.id] ? TEA_PREMIO : {}, ya: !!(yo && bien && !prem[b.id]), pts: PTS.teatro, logros: yo && bien ? ((res[yo[3]] || {}).nuevos || []) : [], tlv: yo ? (res[yo[3]] || {}).lv || 0 : 0 }); }
  }
  async barFin() {
    const E = this.ev, now = Date.now(), gan = Object.entries(E.part || {}).filter(([id, P]) => P.pos).sort((x, y) => x[1].pos - y[1].pos), tribus = {};
    gan.forEach(([id, P]) => { if (P.tribu) tribus[P.tribu] = (tribus[P.tribu] || 0) + 1; });
    this.ev = { fase: 'nada', id: E.id }; await this.state.storage.put('ev', this.ev); await this.alEv(now + 15 * 60e3);
    const TRo = this.env_.TRIBUS.get(this.env_.TRIBUS.idFromName('tribus')), res = {};
    for (const t in tribus) { try { res[t] = await (await TRo.fetch('https://t/evento', { method: 'POST', body: JSON.stringify({ t, k: 'barcas', n: tribus[t] }) })).json(); } catch (e) { } }
    const prem = {}; for (const [id, P] of gan) { await this.semana(P, 'barcas', P.pos === 1 ? 3 : 1); try { prem[id] = (await (await TRo.fetch('https://t/expHecha', { method: 'POST', body: JSON.stringify({ p: P.p, k: 'barcas' }) })).json()).primera; } catch (e) { } }
    const podio = gan.slice(0, 5).map(([id, P]) => [P.n, P.tribu, Math.round(P.ms / 100) / 10]), anot = Object.keys(E.part || {}).length;
    for (const w of this.socks()) { const b = this.att(w); if (!b.in) continue; const P = (E.part || {})[b.id];
      this.env(w, { t: 'evento', tipo: 'barcas', fase: P && P.pos ? 'lograda' : P ? 'terminada' : anot ? 'vista' : 'fin', ev: E.id, podio, n: gan.length, anot, yo: P ? P.pos : 0, seg: P && P.pos ? Math.round(P.ms / 100) / 10 : 0, boyas: P ? P.b : 0,
        premio: P && P.pos && prem[b.id] ? BAR_PREMIO : {}, ya: !!(P && P.pos && !prem[b.id]), pts: PTS.barcas, logros: P && P.pos ? ((res[b.tribu] || {}).nuevos || []) : [], tlv: (res[b.tribu] || {}).lv || 0 }); }
  }
  evMsg() { const E = this.ev || {};
    if (E.tipo === 'enramadas') return { t: 'evento', tipo: 'enramadas', fase: E.fase, ev: E.id, x: E.x, z: E.z, arb: E.arb, ap: E.ap, c: ENR_C, lugar: E.lugar || '', fin: E.fin, ahora: Date.now() };
    if (E.tipo === 'rollos') return { t: 'evento', tipo: 'rollos', fase: E.fase, ev: E.id, asig: E.asig, hechos: Object.keys(E.hechos || {}), fin: E.fin, ahora: Date.now() };
    if (E.tipo === 'barcas') return Object.assign(this.barRem(E, E.fase), { ruta: E.ruta, t0: E.t0, fin: E.fin, lugar: E.lugar || '', ahora: Date.now() });
    if (E.tipo === 'cosecha') return { t: 'evento', tipo: 'cosecha', fase: E.fase, ev: E.id, x: E.x, z: E.z, lugar: E.lugar || '', meta: E.meta, hecho: E.hecho, fin: E.fin, ahora: Date.now() };
    if (E.tipo === 'luces') return { t: 'evento', tipo: 'luces', fase: E.fase, ev: E.id, luces: E.luces.map(q => q[2] ? null : [q[0], q[1]]), tally: E.tally, fin: E.fin, ahora: Date.now() };
    if (E.tipo === 'caravana') return { t: 'evento', tipo: 'caravana', fase: E.fase, ev: E.id, ruta: E.ruta, t0: E.t0, vel: E.vel, fin: E.fin, lugar: E.lugar || '', ahora: Date.now() };
    return { t: 'oveja', fase: E.fase || 'nada', ev: E.id, x: E.x, z: E.z, rx: E.rx, rz: E.rz, sx: E.sx, sz: E.sz, lugar: E.lugar || '', fin: E.fin || 0, carga: E.carga || '', cn: E.cn || '' }; }
  async evArmar() {
    if (this.ev === undefined) this.ev = (await this.state.storage.get('ev')) || null;
    const al = await this.evAlGet(); if (!al) await this.alEv(Date.now() + (this.ev && this.ev.fin > Date.now() ? this.ev.fin - Date.now() : this.env_.EV_PRUEBA ? 3000 : 4 * 60e3)); /* EV_PRUEBA: solo en pruebas locales */
  }
  /* una sola alarma para todo: la de los eventos del mundo y la de la ronda de la fogata (la que llegue primero) */
  async evAlGet() { if (this.evAl === undefined) { this.evAl = (await this.state.storage.get('evAl')) || 0; if (!this.evAl) this.evAl = (await this.state.storage.getAlarm()) || 0; } return this.evAl; }
  async alEv(t) { this.evAl = t; await this.state.storage.put('evAl', t); await this.alPoner(); }
  async alPoner() { const L = [(this.fog && this.fog.next) || 0, (this.tea && this.tea.next) || 0, this.evAl || 0].filter(Boolean); if (L.length) await this.state.storage.setAlarm(Math.min(...L)); }
  async alarm() {
    if (this.fog === undefined) this.fog = (await this.state.storage.get('fog')) || null; const now = Date.now();
    if (this.fog && now >= this.fog.next - 50) await this.fogPaso();
    if (this.tea === undefined) this.tea = (await this.state.storage.get('tea')) || null; if (this.tea && now >= this.tea.next - 50) await this.teaPaso();
    const ea = await this.evAlGet(); if (!ea || now >= ea - 50) { this.evAl = 0; await this.state.storage.put('evAl', 0); await this.alarmEv(); }
    await this.alPoner();
  }
  async alarmEv() {
    if (this.ev === undefined) this.ev = (await this.state.storage.get('ev')) || null;
    if (this.xs === undefined) this.xs = (await this.state.storage.get('xs')) || {}; for (const g in this.xs) if (Date.now() > this.xs[g].fin) await this.expFin(this.xs[g], false, 'tiempo');
    const now = Date.now(), E = this.ev, ps = this.socks().map(w => this.att(w)).filter(b => b.in && b.x != null);
    if (E && E.tipo === 'barcas' && E.fase === 'activa' && now >= E.t0 && now < E.fin && !Object.keys(E.part || {}).length) { await this.barFin(); return; } /* nadie subió a una barca */
    if (E && E.fase !== 'nada' && E.fin && now < E.fin) { await this.alEv(E.fin); return; }
    if (E && E.tipo && E.tipo !== 'oveja' && E.fase === 'activa') { await this.evFin(E.tipo === 'caravana'); return; } /* la caravana llegó; la cosecha no se completó a tiempo */
    if (E && (E.fase === 'perdida' || E.fase === 'cargada' || E.fase === 'semilla')) { this.ev = { fase: 'nada', id: E.id }; await this.state.storage.put('ev', this.ev); this.a_todos({ t: E.tipo && E.tipo !== 'oveja' ? 'evento' : 'oveja', tipo: E.tipo, fase: 'fin', ev: E.id }, null); }
    if (ps.length >= 2) { /* un evento nuevo, por turno: la oveja perdida, la cosecha, la caravana. El lugar lo elige el primer juego que responde */
      if (this.camp === undefined) this.camp = (await this.state.storage.get('camp')) || null;
      const n = (await this.state.storage.get('evN')) || 0, rot = this.camp ? ['oveja', 'luces', 'cosecha', 'rollos', 'barcas', 'enramadas', 'caravana'] : ['oveja', 'cosecha', 'rollos', 'barcas', 'enramadas', 'caravana'], tipo = this.env_.EV_TIPO || rot[n % rot.length]; await this.state.storage.put('evN', n + 1);
      if (tipo === 'rollos') { /* a cada uno, la mitad de un versículo; las parejas se arman de a dos (si son impares, uno se queda sin rollo) */
        const L = ps.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
        const asig = {}, k0 = Math.floor(Math.random() * ROL_N); for (let i = 0; i + 1 < L.length; i += 2) { const k = (k0 + i / 2) % ROL_N; asig[L[i].id] = [k, 0]; asig[L[i + 1].id] = [k, 1]; }
        this.ev = { id: 'r' + now.toString(36), tipo, fase: 'activa', asig, hechos: {}, part: {}, fin: now + (this.env_.EV_PRUEBA ? 2 : 8) * 60e3 }; await this.state.storage.put('ev', this.ev);
        this.a_todos(this.evMsg(), null); await this.alEv(this.ev.fin); return; }
      if (tipo === 'luces' && this.camp) { /* los Juegos de la fiesta: luces alrededor del campamento; 3 minutos; gana la tribu que más junta */
        const N = Math.max(30, Math.min(150, 25 + ps.length * 10)), C = this.camp, luces = []; for (let i = 0; i < N; i++) { const an = Math.random() * 6.283, r = 8 + Math.sqrt(Math.random()) * 52; luces.push([Math.round(C.x + Math.cos(an) * r), Math.round(C.z + Math.sin(an) * r), 0]); }
        this.ev = { id: 'l' + now.toString(36), tipo, fase: 'activa', luces, tally: {}, part: {}, fin: now + (this.env_.EV_PRUEBA ? 30 : 3) * 60e3 }; await this.state.storage.put('ev', this.ev);
        this.a_todos(this.evMsg(), null); await this.alEv(this.ev.fin); return; }
      const b = ps[Math.floor(Math.random() * ps.length)], an = Math.random() * 6.283, r = tipo === 'oveja' ? 110 + Math.random() * 90 : 50 + Math.random() * 70;
      this.ev = { id: tipo[0] + now.toString(36), tipo, fase: 'semilla', sx: Math.round(b.x + Math.cos(an) * r), sz: Math.round(b.z + Math.sin(an) * r), fin: now + 60e3 }; await this.state.storage.put('ev', this.ev);
      this.a_todos(tipo === 'oveja' ? { t: 'oveja', fase: 'semilla', ev: this.ev.id, sx: this.ev.sx, sz: this.ev.sz } : { t: 'evento', tipo, fase: 'semilla', ev: this.ev.id, sx: this.ev.sx, sz: this.ev.sz }, null);
      await this.alEv(now + 60e3); return;
    }
    if (this.socks().length) await this.alEv(now + (ps.length ? 5 : 15) * 60e3); /* sin nadie, no se programa nada: se arma de nuevo cuando alguien entra */
  }
  /* el pastor llegó al redil con la oveja: fiesta para todo el grupo y su tribu */
  async evLogrado(ws, a) {
    const E = this.ev, mem = this.grupo(E.g), nombres = mem.map(([w, b]) => b.n), tribus = {}; mem.forEach(([w, b]) => { if (b.tribu) tribus[b.tribu] = (tribus[b.tribu] || 0) + 1; });
    this.ev = { fase: 'nada', id: E.id }; await this.state.storage.put('ev', this.ev); await this.alEv(Date.now() + 15 * 60e3);
    const TRo = this.env_.TRIBUS.get(this.env_.TRIBUS.idFromName('tribus')); const res = {};
    for (const t in tribus) { try { res[t] = await (await TRo.fetch('https://t/evento', { method: 'POST', body: JSON.stringify({ t, k: 'oveja', n: tribus[t] }) })).json(); } catch (e) { } }
    for (const [w, b] of mem) await this.semana(b, 'oveja', 1);
    for (const [w, b] of mem) { let ti = {}; try { ti = await (await TRo.fetch('https://t/titulo', { method: 'POST', body: JSON.stringify({ m: b.p, k: 'oveja' }) })).json(); } catch (e) { }
      this.env(w, { t: 'oveja', fase: 'lograda', ev: E.id, yo: 1, nombres, pts: PTS.oveja, titulo: !!ti.nuevo, logros: (res[b.tribu] || {}).nuevos || [], tlv: (res[b.tribu] || {}).lv || 0 }); }
    this.a_todos({ t: 'oveja', fase: 'lograda', ev: E.id, nombres, cn: E.cn }, null, null, new Set(mem.map(([w]) => w)));
  }
  /* la tribu de cada cuenta la guarda el objeto «tribus» (uno solo para todos los mundos) */
  async tribuDe(m, fresh) {
    try { const r = await (await this.env_.TRIBUS.get(this.env_.TRIBUS.idFromName('tribus')).fetch('https://t/de?m=' + encodeURIComponent(m))).json(); return r || {}; } catch (e) { return {}; }
  }
  /* orar o festejar juntos: 3 o más de la misma tribu, cerca (8 m), haciendo lo mismo. Cada persona suma una vez cada 10 minutos. */
  async juntos(ws, a) {
    const now = Date.now(), cd = this.cd || (this.cd = new Map());
    const grupo = this.socks().map(w => [w, this.att(w)]).filter(([w, b]) => b.in && b.tribu === a.tribu && b.act === a.act && b.x != null && Math.hypot(b.x - a.x, b.z - a.z) <= 8);
    if (grupo.length < 3) return;
    const kind = a.act === 'ora' ? 'ora' : 'festejo', nuevos = grupo.filter(([w, b]) => !(cd.get(b.m + kind) > now));
    if (!nuevos.length) return;
    nuevos.forEach(([w, b]) => cd.set(b.m + kind, now + 10 * 60e3)); if (cd.size > 5000) for (const [k, t] of cd) if (t < now) cd.delete(k);
    let r = {}; try { r = await (await this.env_.TRIBUS.get(this.env_.TRIBUS.idFromName('tribus')).fetch('https://t/evento', { method: 'POST', body: JSON.stringify({ t: a.tribu, k: kind, n: nuevos.length }) })).json(); } catch (e) { }
    const msg = { t: 'juntos', k: kind, n: grupo.length, pts: (PTS[kind] || 1) * nuevos.length, logros: r.nuevos || [], tlv: r.lv || 0 };
    nuevos.forEach(([w]) => this.env(w, msg));
    if ((r.nuevos || []).length) this.a_todos({ t: 'logro', tribu: a.tribu, logros: r.nuevos }, null);
  }
  async amg(path, body) { try { return await (await this.env_.AMIGOS.get(this.env_.AMIGOS.idFromName('amigos')).fetch('https://a' + path, { method: 'POST', body: JSON.stringify(body) })).json(); } catch (e) { return null; } }
  async webSocketClose(ws) { const a = this.att(ws); try { ws.close(1000, 'chau'); } catch (e) { } if (a.g) { const g = a.g; this.soltar(a); a.g = ''; try { ws.serializeAttachment(a); } catch (e) { } if (this.xs === undefined) this.xs = (await this.state.storage.get('xs')) || {}; await this.expGrupo(g, a); this.avisarGrupo(g); } if (a.in) { this.a_todos({ t: 'bye', id: a.id }, ws); if (!this.socks().some(w => w !== ws && this.att(w).p === a.p)) await this.amg('/off', { p: a.p }); } }
  async webSocketError(ws) { const a = this.att(ws); try { ws.close(1011, 'error'); } catch (e) { } if (a.g) { const g = a.g; this.soltar(a); a.g = ''; try { ws.serializeAttachment(a); } catch (e) { } if (this.xs === undefined) this.xs = (await this.state.storage.get('xs')) || {}; await this.expGrupo(g, a); this.avisarGrupo(g); } if (a.in) { this.a_todos({ t: 'bye', id: a.id }, ws); await this.amg('/off', { p: a.p }); } }
}

/* ---------- las 12 tribus: miembros, puntos, logros y Resplandor (un solo objeto para todos los mundos) ---------- */
class Tribus0 {
  constructor(state) { this.state = state; }
  async datos() {
    if (this.D) return this.D; let D = await this.state.storage.get('T');
    if (!D) { D = {}; TRIBUS.forEach(t => { D[t] = { miembros: 0, pts: 0, sem: '', spts: 0, cnt: {}, logros: {} }; }); }
    this.D = D; return D;
  }
  async guardar() { await this.state.storage.put('T', this.D); }
  titSemana() { const wk = semana(); if (!this.W) this.W = { sem: wk, k: {} }; if (this.W.sem !== wk) { this.Wa = { sem: this.W.sem, top: this.titTop(this.W) }; this.state.storage.put('Wa', this.Wa); this.W = { sem: wk, k: {} }; } TIT_K.forEach(k => { this.W.k[k] = this.W.k[k] || {}; }); }
  titTop(W) { const o = {}; TIT_K.forEach(k => { const L = Object.entries((W.k || {})[k] || {}).sort((a, b) => b[1].q - a[1].q); if (L[0] && L[0][1].q > 0) o[k] = { n: L[0][1].n, t: L[0][1].t, q: L[0][1].q }; }); return o; } /* sin el código de la persona: solo el nombre, la tribu y cuánto */
  /* lo que ve cada uno de su tribu: su tribu, lo suyo de esta semana, la meta y lo último que hizo la tribu */
  mio(r) {
    const T = this.D[r.t], wk = semana(), w = r.w && r.w.wk === wk ? r.w : {}, esta = T.sem === wk, c = r.c || {};
    return { t: r.t, desde: r.d, lv: nivelDe(T.pts), yo: { comp: w.comp || 0, inv: w.inv || 0, serv: w.serv || 0, orv: w.orv || 0, oroHoy: w.dia === hoyAR(), total: c }, topes: META_K,
      titulos: [c.comp ? 'mensajero' : '', c.oveja ? 'pastor' : ''].filter(Boolean), casa: { nv: casaNv((T.casa || {}).pts || 0), pts: (T.casa || {}).pts || 0, sig: CASA_NV[casaNv((T.casa || {}).pts || 0)] || 0, top: Object.entries((T.casa || {}).apo || {}).sort((a, b) => b[1] - a[1]).slice(0, 5), hoy: r.cs && r.cs.dia === hoyAR() ? r.cs.v : 0 }, meta: metaDe(T.miembros), mpts: esta ? T.mpts || 0 : 0, mok: esta ? !!T.mok : false, feed: (T.feed || []).filter(f => Date.now() - f.at < 14 * 864e5) };
  }
  sumar(T, k, n) {
    const D = this.D[T], wk = semana(); if (D.sem !== wk) { D.sem = wk; D.spts = 0; D.mpts = 0; D.mok = 0; }
    if (k !== 'miembros') { D.cnt[k] = (D.cnt[k] || 0) + n; const p = (PTS[k] || 1) * n; D.pts += p; D.spts += p; }
    const nuevos = [];
    if (META_K[k]) { D.mpts = (D.mpts || 0) + (PTS[k] || 1) * n; if (!D.mok && D.mpts >= metaDe(D.miembros)) { D.mok = 1; D.cnt.metas = (D.cnt.metas || 0) + 1; D.pts += 100; D.spts += 100; nuevos.push('meta'); } }
    for (const [id, c, meta, p] of LOGROS) { const v = c === 'miembros' ? D.miembros : (D.cnt[c] || 0); if (!D.logros[id] && v >= meta) { D.logros[id] = new Date().toISOString().slice(0, 10); D.pts += p; D.spts += p; nuevos.push(id); } }
    return nuevos;
  }
  async fetch(req) {
    const url = new URL(req.url), D = await this.datos();
    if (this.W === undefined) { this.W = (await this.state.storage.get('W')) || null; this.Wa = (await this.state.storage.get('Wa')) || null; } this.titSemana();
    if (url.pathname === '/resumen') {
      const wk = semana(), out = {};
      TRIBUS.forEach(t => { const x = D[t], esta = x.sem === wk; out[t] = { miembros: x.miembros, pts: x.pts, lv: nivelDe(x.pts), semana: esta ? x.spts : 0, cnt: x.cnt, logros: x.logros, meta: metaDe(x.miembros), mpts: esta ? x.mpts || 0 : 0, mok: esta ? !!x.mok : false, casa: { nv: casaNv((x.casa || {}).pts || 0), pts: (x.casa || {}).pts || 0, sig: CASA_NV[casaNv((x.casa || {}).pts || 0)] || 0 }, est: !!(D.est && D.est.t === t && D.est.sem === wk) }; });
      const total = { comp: 0, inv: 0, serv: 0, orv: 0 }; TRIBUS.forEach(t => { for (const k in total) total[k] += D[t].cnt[k] || 0; });
      const mis = (await this.state.storage.get('testimonios')) || 0; total.mis = mis; total.comp += mis; /* las fotos de testimonio de las misiones también cuentan */
      return Response.json({ tribus: out, semana: wk, total, titulos: { act: this.titTop(this.W), ant: this.Wa ? this.Wa.top : {} } });
    }
    if (url.pathname === '/titulo') { /* lo personal de cada uno (por personaje): cuántas ovejas encontró → «Buen pastor» */
      const x = await req.json(), k = 'm:' + String(x.m || ''), r = (await this.state.storage.get(k)) || null; if (!r) return Response.json({});
      r.c = r.c || {}; r.c[x.k] = (r.c[x.k] || 0) + 1; await this.state.storage.put(k, r); return Response.json({ nuevo: r.c[x.k] === 1 });
    }
    /* aportar materiales a la casa de la tribu: { m, n, mat } (con tope por día, para que no se infle) */
    if (url.pathname === '/casa') {
      const x = await req.json(), m = String(x.m || ''), r = await this.state.storage.get('m:' + m); if (!r || !TRIBUS.includes(r.t)) return Response.json({ error: 'sin-tribu' }, { status: 409 });
      let v = 0; const mat = {}; for (const k in CASA_V) { const q = Math.max(0, Math.min(50, Math.floor(+((x.mat || {})[k]) || 0))); if (q) { mat[k] = q; v += q * CASA_V[k]; } } if (!v) return Response.json({ error: 'mat' }, { status: 400 });
      const hoy = hoyAR(); if (!r.cs || r.cs.dia !== hoy) r.cs = { dia: hoy, v: 0 }; if (r.cs.v + v > 300) return Response.json({ error: 'tope', resta: Math.max(0, 300 - r.cs.v) }, { status: 409 });
      r.cs.v += v; await this.state.storage.put('m:' + m, r);
      const T = D[r.t]; T.casa = T.casa || { pts: 0, apo: {} }; const antes = casaNv(T.casa.pts); T.casa.pts += v; const nm = String(x.n || '').trim().split(/\s+/)[0].slice(0, 14) || 'Alguien'; T.casa.apo[nm] = (T.casa.apo[nm] || 0) + v;
      const nv = casaNv(T.casa.pts); if (nv > antes) T.cnt.casaNv = nv; const nuevos = this.sumar(r.t, 'casaAp', Math.max(1, Math.floor(v / 5))); /* aportar también hace brillar a la tribu */
      T.feed = [{ n: nm, k: 'casa', s: '', at: Date.now() }].concat(T.feed || []).slice(0, 25); await this.guardar();
      { const W = this.W, q = W.k.casa[m] || (W.k.casa[m] = { n: nm, t: r.t, q: 0 }); q.q += v; q.t = r.t; await this.state.storage.put('W', W); }
      const top = Object.entries(T.casa.apo).sort((a, b) => b[1] - a[1]).slice(0, 5);
      return Response.json({ ok: 1, v, nv, sube: nv > antes, pts: T.casa.pts, sig: CASA_NV[nv] || 0, top, nuevos });
    }
    /* los Juegos de la fiesta: la tribu ganadora lleva el estandarte esta semana */
    if (url.pathname === '/estandarte') { const x = await req.json(); if (!TRIBUS.includes(x.t)) return Response.json({}); D.est = { t: x.t, sem: semana() }; const nuevos = this.sumar(x.t, 'fiesta', 1); await this.guardar(); return Response.json({ nuevos, lv: nivelDe(D[x.t].pts) }); }
    /* entregas del mercado para quien no estaba conectado */
    if (url.pathname === '/entrega') { const x = await req.json(), k = 'ent:' + String(x.p || ''); const L = (await this.state.storage.get(k)) || []; L.push({ items: x.items, k: x.k, quien: x.quien, at: Date.now() }); await this.state.storage.put(k, L.slice(-30)); return Response.json({ ok: 1 }); }
    if (url.pathname === '/entregas') { const x = await req.json(), k = 'ent:' + String(x.p || ''); const L = (await this.state.storage.get(k)) || []; if (L.length) await this.state.storage.delete(k); return Response.json({ l: L }); }
    /* los títulos de la semana */
    if (url.pathname === '/semana') { const x = await req.json(); if (!TIT_K.includes(x.k)) return Response.json({}); this.titSemana(); const m = String(x.m || ''), W = this.W;
      const r = W.k[x.k][m] || (W.k[x.k][m] = { n: String(x.n || '').trim().split(/\s+/)[0].slice(0, 14) || 'Alguien', t: TRIBUS.includes(x.t) ? x.t : '', q: 0 }); r.q += Math.max(0, Math.min(500, Math.floor(+x.q) || 0)); if (TRIBUS.includes(x.t)) r.t = x.t; await this.state.storage.put('W', W); return Response.json({ ok: 1 }); }
    /* una expedición por día por persona da premio (la misma, se puede repetir acompañando) */
    if (url.pathname === '/expHecha') { const x = await req.json(), k = 'xh:' + String(x.p || '').slice(0, 80) + ':' + String(x.k || '').slice(0, 12), hoy = hoyAR();
      if ((await this.state.storage.get(k)) === hoy) return Response.json({ primera: false }); await this.state.storage.put(k, hoy); return Response.json({ primera: true }); }
    if (url.pathname === '/testimonio') {
      const x = await req.json(), k = 'tm:' + String(x.p || '') + ':' + String(x.mis || ''); if (await this.state.storage.get(k)) return Response.json({ ok: 1, ya: 1 });
      const n = ((await this.state.storage.get('testimonios')) || 0) + 1; await this.state.storage.put({ [k]: 1, testimonios: n }); return Response.json({ ok: 1, n });
    }
    if (url.pathname === '/de') { const m = url.searchParams.get('m') || '', r = await this.state.storage.get('m:' + m); return Response.json(r ? this.mio(r) : {}); }
    /* la meta de la semana: { m, n, k, s } (k: comp, inv, serv, orv; s: de qué forma) */
    if (url.pathname === '/meta') {
      const x = await req.json(), m = String(x.m || ''), k = String(x.k || ''), sub = String(x.s || ''), r = await this.state.storage.get('m:' + m);
      if (!r || !TRIBUS.includes(r.t)) return Response.json({ error: 'sin-tribu' }, { status: 409 });
      if (!META_K[k] || (META_S[k][0] && !META_S[k].includes(sub))) return Response.json({ error: 'meta' }, { status: 400 });
      const wk = semana(); if (!r.w || r.w.wk !== wk) r.w = { wk };
      if ((r.w[k] || 0) >= META_K[k]) return Response.json({ error: 'tope', ...this.mio(r) }, { status: 409 });
      if (k === 'orv' && r.w.dia === hoyAR()) return Response.json({ error: 'hoy', ...this.mio(r) }, { status: 409 });
      r.w[k] = (r.w[k] || 0) + 1; if (k === 'orv') r.w.dia = hoyAR(); r.c = r.c || {}; r.c[k] = (r.c[k] || 0) + 1;
      const titulo = k === 'comp' && r.c.comp === 1; /* la primera vez que comparte de Jesús: «Mensajero» */
      const T = D[r.t], nuevos = this.sumar(r.t, k, 1), nm = String(x.n || '').trim().split(/\s+/)[0].slice(0, 14) || 'Alguien';
      T.feed = [{ n: nm, k, s: sub, at: Date.now() }].concat(T.feed || []).slice(0, 25);
      if (k === 'comp' || k === 'inv') { const W = this.W, q = W.k.mensaje[m] || (W.k.mensaje[m] = { n: nm, t: r.t, q: 0 }); q.q++; q.t = r.t; await this.state.storage.put('W', W); }
      await this.state.storage.put('m:' + m, r); await this.guardar();
      return Response.json({ ok: 1, pts: PTS[k], nuevos, titulo, ...this.mio(r) });
    }
    if (url.pathname === '/unirse') {
      const x = await req.json(), t = String(x.t || ''), m = String(x.m || ''); if (!TRIBUS.includes(t) || !m) return Response.json({ error: 'tribu' }, { status: 400 });
      const cur = await this.state.storage.get('m:' + m);
      if (cur && cur.t === t) return Response.json(this.mio(cur));
      if (cur && Date.now() - Date.parse(cur.d) < 30 * 864e5) return Response.json({ error: 'reciente', t: cur.t, desde: cur.d, puede: new Date(Date.parse(cur.d) + 30 * 864e5).toISOString().slice(0, 10) }, { status: 409 });
      if (cur) D[cur.t].miembros = Math.max(0, D[cur.t].miembros - 1);
      D[t].miembros++; const d = new Date().toISOString(), nr = { t, d, c: cur ? cur.c : undefined }; await this.state.storage.put('m:' + m, nr); /* lo personal (y el título) lo acompaña; lo de la semana queda en la tribu anterior */
      const nuevos = this.sumar(t, 'miembros', 0); await this.guardar();
      return Response.json({ ...this.mio(nr), nuevos });
    }
    if (url.pathname === '/evento') {
      const x = await req.json(), t = String(x.t || ''), k = String(x.k || ''), n = Math.max(0, Math.min(100, Math.floor(+x.n || 0)));
      if (!TRIBUS.includes(t) || !PTS[k] || !n) return Response.json({ error: 'evento' }, { status: 400 });
      const nuevos = this.sumar(t, k, n); await this.guardar(); return Response.json({ nuevos, lv: nivelDe(D[t].pts), pts: D[t].pts });
    }
    return new Response('No', { status: 404 });
  }
}

/* ---------- quién está conectado (para los amigos) y las charlas de voz ----------
   Guarda en memoria qué perfil está en qué mundo y su id de voz. Solo responde sobre los amigos que figuran en el
   pase de quien pregunta. Las charlas: el anfitrión invita a amigos suyos; los que aceptan se escuchan entre todos. */
class Amigos0 {
  constructor(state, env) { this.state = state; this.env = env; this.on = new Map(); this.conv = new Map(); }
  vivo(p) { const x = this.on.get(p); return x && Date.now() - x.t < 3 * 60e3 ? x : null; }
  async mandar(p, msg) { const x = this.vivo(p); if (!x) return false; try { await this.env.MUNDO.get(this.env.MUNDO.idFromName('hero-' + x.mundo)).fetch('https://m/enviar', { method: 'POST', body: JSON.stringify({ p, msg }) }); return true; } catch (e) { return false; } }
  async fetch(req) {
    const path = new URL(req.url).pathname, x = await req.json().catch(() => ({}));
    if (path === '/on') { const cur = this.on.get(x.p) || {}; this.on.set(x.p, { ...cur, n: x.n, mundo: x.mundo, t: Date.now() }); if (this.on.size > 20000) for (const [k, v] of this.on) if (Date.now() - v.t > 3 * 60e3) this.on.delete(k); return Response.json({ ok: 1 }); }
    if (path === '/off') { this.on.delete(x.p); for (const [c, v] of this.conv) if (v.ps.has(x.p)) { v.ps.delete(x.p); for (const q of v.ps.keys()) await this.mandar(q, { t: 'convSale', c, p: x.p }); if (!v.ps.size) this.conv.delete(c); } return Response.json({ ok: 1 }); }
    if (path === '/peer') { const cur = this.on.get(x.p); if (cur) cur.peer = x.peer; return Response.json({ ok: 1 }); }
    if (path === '/quien') { return Response.json({ l: (x.ps || []).map(p => { const v = this.vivo(p); return { p, on: !!v, n: v ? v.n : '', mundo: v ? v.mundo : 0, peer: v ? v.peer || '' : '' }; }) }); }
    if (path === '/enviar') { return Response.json({ ok: await this.mandar(x.to, x.msg) }); }
    if (path === '/conv') {
      const c = 'c' + crypto.randomUUID().replace(/-/g, '').slice(0, 12), ps = new Map([[x.host, { n: x.n, peer: x.peer }]]);
      this.conv.set(c, { host: x.host, inv: new Set(x.to), ps, t: Date.now() }); if (this.conv.size > 2000) { const k = this.conv.keys().next().value; this.conv.delete(k); }
      for (const p of x.to) await this.mandar(p, { t: 'convInv', c, de: x.host, n: x.n });
      await this.mandar(x.host, { t: 'convLista', c, l: [...ps].map(([p, v]) => ({ p, n: v.n, peer: v.peer })) }); return Response.json({ c });
    }
    if (path === '/convSi') {
      const v = this.conv.get(x.c); if (!v || !v.inv.has(x.p) || v.ps.size >= 8) return Response.json({ error: 'conv' });
      v.ps.set(x.p, { n: x.n, peer: x.peer }); const l = [...v.ps].map(([p, w]) => ({ p, n: w.n, peer: w.peer }));
      for (const p of v.ps.keys()) await this.mandar(p, { t: 'convLista', c: x.c, l, nuevo: x.p }); return Response.json({ ok: 1 });
    }
    if (path === '/convFin') { const v = this.conv.get(x.c); if (v && v.ps.has(x.p)) { v.ps.delete(x.p); for (const p of v.ps.keys()) await this.mandar(p, { t: 'convSale', c: x.c, p: x.p }); if (!v.ps.size) this.conv.delete(x.c); } return Response.json({ ok: 1 }); }
    return new Response('No', { status: 404 });
  }
}

/* ---------- las salas con amigos (hasta 5): el servidor pasa los mensajes entre todos ----------
   Antes se conectaban los aparatos directo entre sí (PeerJS); así juegan juntos la web y el juego de la compu.
   El que crea la sala es el anfitrión: si se va, la sala se cierra. No hace falta cuenta (también es de Kids). */
const conVoz = b => b === 'ados'; /* la voz de las salas es solo de Hero */
const SALA_MAX = 5, SALA_T = ['st', 'say', 'talk', 'look', 'leg', 'x'];
export class Sala {
  constructor(state, env) { this.state = state; this.env_ = env; this.rl = new WeakMap(); }
  socks() { return this.state.getWebSockets(); }
  att(ws) { try { return ws.deserializeAttachment() || {}; } catch (e) { return {}; } }
  env(ws, o) { try { ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) { } }
  a_todos(o, menos) { const s = JSON.stringify(o); for (const w of this.socks()) { if (w !== menos && this.att(w).in) this.env(w, s); } }
  async fetch(req) {
    let x; try { x = JSON.parse(req.headers.get('x-sala') || ''); } catch (e) { return new Response('Sala', { status: 400 }); }
    const pair = new WebSocketPair(), [client, server] = Object.values(pair), otros = this.socks();
    this.state.acceptWebSocket(server);
    /* el error va por el mismo WebSocket, así el juego sabe qué pasó */
    const no = o => { this.env(server, o); try { server.close(4000, o.t); } catch (e) { } return new Response(null, { status: 101, webSocket: client }); };
    const host = otros.map(w => this.att(w)).find(a => a.host);
    if (x.crear) { if (otros.length) return no({ t: 'ocupado' }); }
    else { if (!host) return no({ t: 'nosala' }); if (host.b !== x.b) return no({ t: 'branch', b: host.b }); if (otros.length >= SALA_MAX) return no({ t: 'full' }); }
    /* en Kids no hay voz: su id es largo a propósito, así «tspv-<id>» pasa el tope de 64 letras del presentador (tools/salas) y ningún juego, ni uno viejo, puede abrir un teléfono */
    const az = () => crypto.randomUUID().replace(/-/g, ''), id = conVoz(x.b) ? 's' + az().slice(0, 10) : 'k' + (az() + az()).slice(0, 61);
    server.serializeAttachment({ id, b: x.b, host: !!x.crear, in: false, info: null });
    this.env(server, { t: 'pase', id, host: !!x.crear });
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, raw) {
    const len = typeof raw === 'string' ? raw.length : raw.byteLength; if (len > 14000) return;
    { const now = Date.now(); let q = this.rl.get(ws); if (!q || now - q.t > 1000) { q = { t: now, n: 0, x: q ? q.x : 0 }; this.rl.set(ws, q); } if (++q.n > 40) { if (++q.x > 300) { try { ws.close(1008, 'demasiados mensajes'); } catch (e) { } } return; } }
    let m; try { m = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)); } catch (e) { return; }
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    const a = this.att(ws); if (!a.id) return;
    if (m.t === 'hi') {
      if (a.in) return; const i = m.info && typeof m.info === 'object' ? m.info : {};
      a.info = { name: str(i.name, 16) || 'Invitado', avatar: avatarOk(i.avatar), branch: a.b, hum: Math.floor(num(i.hum, 0, 999)), pid: typeof i.pid === 'string' && /^[a-zA-Z0-9-]{8,60}$/.test(i.pid) ? i.pid : '', tribu: str(i.tribu, 12), tlv: Math.floor(num(i.tlv, 0, 9)) };
      a.in = true; ws.serializeAttachment(a);
      const todos = this.socks().map(w => this.att(w)), host = todos.find(b => b.host);
      this.env(ws, { t: 'list', host: host ? host.id : '', players: todos.filter(b => b.in && b.id !== a.id).map(b => ({ id: b.id, info: b.info })) });
      this.a_todos({ t: 'hi', id: a.id, info: a.info }, ws);
      return;
    }
    if (!a.in || !SALA_T.includes(m.t) || (m.t === 'talk' && !conVoz(a.b))) return;
    m.id = a.id;
    if (m.to != null) {
      if (typeof m.to !== 'string') return;
      for (const w of this.socks()) { if (w !== ws && this.att(w).id === m.to) this.env(w, m); }
      return;
    }
    this.a_todos(m, ws);
  }
  salir(ws) {
    const a = this.att(ws); try { ws.close(1000, 'chau'); } catch (e) { }
    if (a.host) { for (const w of this.socks()) { if (w === ws) continue; this.env(w, { t: 'cerrada' }); try { w.close(4002, 'cerrada'); } catch (e) { } } return; }
    if (a.in) this.a_todos({ t: 'bye', id: a.id }, ws);
  }
  async webSocketClose(ws) { this.salir(ws); }
  async webSocketError(ws) { this.salir(ws); }
}

/* Copia de seguridad: cada base la entrega ya cifrada. «Copia» es una puerta interna, solo la llama otro servidor de la misma cuenta.
   Las salas entre amigos duran lo que dura la partida: no se copian. */
export const Mundo = conCopia(Mundo0, 'Mundo'), Tribus = conCopia(Tribus0, 'Tribus'), Amigos = conCopia(Amigos0, 'Amigos');
export class Copia extends WorkerEntrypoint {
  async lista() { return ['Tribus|tribus', 'Amigos|amigos', ...Array.from({ length: MUNDOS }, (_, i) => 'Mundo|hero-' + (i + 1))]; }
  async pieza(p) { const [c, n] = String(p).split('|'), L = await this.lista(); return L.includes(p) ? pide(this.env[c.toUpperCase()], n) : new Response('no', { status: 404 }); }
}
