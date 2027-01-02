/* Mi año: el versículo del año y las metas por áreas de la vida, con su vitral, lo de esta semana y los años para comparar.
   Se dibuja en <div data-mi-anio="todo"> (mi-anio.html) y en chico en <div data-mi-anio="tarjeta"> (Deeperoom).
   Todo se guarda con HabitatAnio (assets/anio.js), en la cuenta de cada uno: sin cuenta no se guarda nada. Nada de esto va al servidor de los avisos ni a ningún panel. */
(function () {
  'use strict';
  if (window.HabitatMiAnio) return;
  const H = () => window.HabitatAnio, DIR = '/mi-anio.html';
  const $ = (s, r = document) => r.querySelector(s), E = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
  const ls = k => { try { return localStorage.getItem(k) } catch { return null } }, js = (t, d) => { try { return JSON.parse(t) ?? d } catch { return d } };
  const dentro = () => !!js(ls('habitat:mtok'), {}).r;
  const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, X = ic('<path d="M6 6l12 12M18 6L6 18"/>'), LAP = ic('<path d="M5 19l1-4L16.500 4.500l3 3L9 18z"/>'), TIC = ic('<path d="M5.500 12.500l4.300 4.300L18.500 8"/>');
  // en inglés y portugués, los textos los cambia i18n-web.js. T: lo que se guarda o se junta con algo que escribió la persona. mismo: ¿es esa sugerencia, en cualquiera de los dos idiomas?
  const LG = /^(en|pt)$/.test(window.HAB_LANG) ? window.HAB_LANG : 'es', T = t => window.HAB_T ? window.HAB_T(t, 1) : t, mismo = (x, t) => x === t || x === T(t);
  const num = n => n.toLocaleString({ en: 'en-US', pt: 'pt-BR' }[LG] || 'es-AR'), pl = (n, u, p) => num(n) + ' ' + (n === 1 ? u : p || u + 's'), quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  // lo que escribió la persona no se traduce
  const P = t => `<span data-notr>${E(t)}</span>`;
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const iso = d => d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  const deIso = f => { const [a, m, d] = f.split('-').map(Number); return new Date(a, m - 1, d, 12) };
  const hoy = () => iso(new Date()), ANO = () => new Date().getFullYear(), fin = () => new Date().getMonth() === 11, mesN = () => new Date().getMonth();
  const S = { anio: 0, comp: null, nueva: null, todo: 0, ab: '', rn: 0, enRep: 0, rec: null };
  const LB='Génesis,Éxodo,Levítico,Números,Deuteronomio,Josué,Jueces,Rut,1 Samuel,2 Samuel,1 Reyes,2 Reyes,1 Crónicas,2 Crónicas,Esdras,Nehemías,Ester,Job,Salmos,Proverbios,Eclesiastés,Cantares,Isaías,Jeremías,Lamentaciones,Ezequiel,Daniel,Oseas,Joel,Amós,Abdías,Jonás,Miqueas,Nahúm,Habacuc,Sofonías,Hageo,Zacarías,Malaquías,Mateo,Marcos,Lucas,Juan,Hechos,Romanos,1 Corintios,2 Corintios,Gálatas,Efesios,Filipenses,Colosenses,1 Tesalonicenses,2 Tesalonicenses,1 Timoteo,2 Timoteo,Tito,Filemón,Hebreos,Santiago,1 Pedro,2 Pedro,1 Juan,2 Juan,3 Juan,Judas,Apocalipsis'.split(',');

  /* Áreas de la vida. k: lo que se cuenta solo · ej: [idea, primer paso] */
  const AREAS={
    esp:{n:'En lo espiritual',c:['#dda63f','#8a5f1c'],i:'M24 6c2 10 12 13 12 24a12 12 0 0 1-24 0c0-5 3-7 5-11 2 3 4 4 5 4 3-5 0-11 2-17z',
      k:['nd','ev','or','dv'],ej:[['Orar con alguien cada semana','Elegir con quién'],['Apartar un rato de silencio','Elegir el lugar y la hora'],['Hacer un retiro este año','Mirar fechas posibles']]},
    fam:{n:'En lo familiar',c:['#bd505a','#6b2530'],i:'M6 23 24 8l18 15M11 20v20h26V20M24 36s-8-5-8-10c0-5 6-5 8-1 2-4 8-4 8 1 0 5-8 10-8 10z',
      ej:[['Comer juntos, sin pantallas','Elegir el día'],['Llamar más a mi familia','Poner un día para llamar'],['Retomar el contacto con alguien','Mandarle un mensaje'],['Hacer una salida por mes','Elegir la primera']]},
    sal:{n:'En lo físico',c:['#7fa04e','#40602a'],i:'M24 42V20M24 24c-9 0-14-5-14-13 9 0 14 5 14 13zM24 31c8 0 13-4 13-12-8 0-13 4-13 12z',
      ej:[['Dormir mejor','Elegir a qué hora apagar el celular'],['Caminar más','Elegir el recorrido'],['Hacerme los chequeos del año','Pedir el primer turno'],['Descansar un día por semana','Elegir qué día']]},
    pro:{n:'En lo profesional',c:['#5b83bd','#2b4872'],i:'M7 17h34v22H7zM18 17v-6h12v6M7 27h34M24 25v5',
      ej:[['Terminar un curso que me sirva','Elegir el curso'],['Poner en marcha mi proyecto','Escribir la idea en 1 hoja'],['Buscar un trabajo nuevo','Actualizar mi currículum'],['Ordenar mis horarios','Anotar cómo es hoy mi semana']]},
    est:{n:'En el estudio',c:['#5b83bd','#2b4872'],i:'M4 19 24 10l20 9-20 9zM12 23v11c7 5 17 5 24 0V23M44 19v12',
      ej:[['Llevar las materias al día','Armar un horario de estudio'],['Mejorar en una materia','Elegir cuál'],['Aprender algo nuevo','Elegir qué'],['Terminar bien el año','Anotar las fechas de examen']]},
    min:{n:'En lo ministerial',c:['#a9578a','#5f2a4e'],i:'M14 42V24l-5-8c-1-3 3-4 4-2l6 8M34 42V24l5-8c1-3-3-4-4-2l-6 8M24 20V6M19 11h10M14 42h20',
      k:['pd','lp'],ej:[['Servir en un equipo de mi iglesia','Hablar con quien lo coordina'],['Acompañar a una persona nueva','Invitarla a tomar algo'],['Empezar un grupo en casa','Elegir a los primeros 3'],['Prepararme mejor para servir','Elegir qué quiero aprender']]},
    eva:{n:'En lo evangelístico',c:['#d5834a','#87431f'],i:'M17 20a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM33 22a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM4 41c0-10 5-16 13-16s13 6 13 16M31 27c8-1 13 5 13 14',
      ej:[['Contar mi historia con Jesús','Escribirla en pocas palabras'],['Orar por mis vecinos','Anotar por quiénes'],['Salir a compartir con mi iglesia','Preguntar cuándo es la próxima']]},
    per:{n:'En lo personal',c:['#9075bd','#4b3573'],i:'M24 5l5 13 14 1-11 9 4 14-12-8-12 8 4-14L5 19l14-1z',
      ej:[['Cuidar más a mis amigos','Escribirle hoy a uno'],['Leer más','Elegir el primer libro'],['Aprender algo que siempre quise','Elegir qué'],['Crear algo con mis manos','Elegir el proyecto']]},
    eco:{n:'En lo económico',c:['#45a096','#1d5a55'],i:'M8 26c0-8 7-12 16-12s16 4 16 12c0 5-3 8-6 10v5h-6v-3h-8v3h-6v-5c-3-2-6-5-6-10zM19 9a5 5 0 0 1 10 0M31 23v1M8 24H4',
      ej:[['Ordenar mis cuentas','Anotar los gastos de esta semana'],['Empezar a ahorrar','Elegir para qué'],['Dar con constancia','Elegir a quién'],['Salir de una deuda','Pedir ayuda para armar un plan']]}
  };
  // lo que se cuenta solo, en el área que le toca
  const AREAK={nd:'esp',dv:'esp',or:'esp',ev:'esp',lp:'min',pd:'min'};
  const PASO=[['1','Una sola vez'],['s1','1 vez por semana'],['s3','3 veces por semana'],['d','Todos los días'],['m','1 vez por mes']];
  const RIT=Object.fromEntries(PASO);
  /* dibujo del vitral: 1 pétalo por área, 12 vidrios por pétalo. L: áreas en orden · Z: { área: Set de meses 0 a 11 } · o: { toca, y: año, tiene: Set, nueva: [área, mes], mini, cae } */
  let nV=0;
  function vitral(L,Z,o={}){
    const id='maV'+(++nV),n=L.length,A=2*Math.PI/n,R=[[34,70,2],[73,106,3],[109,142,3],[145,182,4]],P=(r,a)=>`${(r*Math.cos(a)).toFixed(1)} ${(r*Math.sin(a)).toFixed(1)}`;let out='',def='';
    L.forEach((k,q)=>{
      const c=AREAS[k].c,m=-Math.PI/2+q*A;let mes=0,g='';
      def+=`<radialGradient id="${id}${k}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="186"><stop offset=".15" stop-color="${c[1]}"/><stop offset=".62" stop-color="${c[0]}"/><stop offset="1" stop-color="#f3dca6"/></radialGradient>`;
      R.forEach(([a,b,cu])=>{const an=(A/2-.05)*(b>150?.93:1);for(let j=0;j<cu;j++){
        const s=m-an+2*an*j/cu+2.2/b,e=m-an+2*an*(j+1)/cu-2.2/b,y=Z[k]?.has(mes),nv=o.nueva&&o.nueva[0]===k&&o.nueva[1]===mes,pu=b>150?b+(j===0||j===cu-1?-14:4):b;
        // el borde de afuera cierra en punta, como una ventana
        const fu=b>150?`L${P(j===0?b-20:b+2,s)}Q${P(b+(j===0||j===cu-1?4:12),(s+e)/2)} ${P(j===cu-1?b-20:b+2,e)}`:`L${P(b,s)}A${b} ${b} 0 0 1 ${P(b,e)}`;
        g+=`<path class="ma-vd${y?' y':''}${nv?' nv':''}" d="M${P(a,s)}${fu}L${P(a,e)}A${a} ${a} 0 0 0 ${P(a,s)}Z" fill="${y?`url(#${id}${k})`:'rgba(246,240,228,.07)'}" ${y?`style="--d:${mes}"`:''}/>`;mes++;
      }});
      const x=(216*Math.cos(m)).toFixed(1),yy=(216*Math.sin(m)).toFixed(1),hay=o.tiene?.has(k);
      out+=`<g class="ma-pt" ${o.toca?`data-ma="area" data-k="${k}" data-y="${o.y}"`:''}>${o.toca?`<path d="M0 0L${P(238,m-A/2)}A238 238 0 0 1 ${P(238,m+A/2)}Z" fill="transparent"/>`:''}${g}${o.mini?'':`<g transform="translate(${x} ${yy})"><circle r="25" fill="${hay?c[1]:'#14301f'}" stroke="#d9b878" stroke-width="1.5" ${hay?'':'stroke-dasharray="4 4"'}/><path transform="translate(-16.500 -16.500) scale(.69)" d="${AREAS[k].i}" fill="none" stroke="#f3e2ba" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></g>`}</g>`;
    });
    const t=L.reduce((s,k)=>s+(Z[k]?.size||0),0),B=o.mini?190:244;
    return `<svg class="ma-vit${o.cae?' cae':''}" viewBox="${-B} ${-B} ${2*B} ${2*B}" role="img" aria-label="Tu vitral: ${t} ${t===1?'vidrio encendido':'vidrios encendidos'}"><defs>${def}</defs>${out}<circle r="26" fill="#10251d" stroke="#d9b878" stroke-width="1.500"/><path d="M0-14V14M-9-5H9" stroke="#f0d9a4" stroke-width="2.600" stroke-linecap="round"/></svg>`;
  }
  /* ---------- lo que hay guardado ---------- */
  // lo que se cuenta solo: [nombre, unidad, sugerida, paso, tope]
  const CUENTA = { nd: ['Días con Dios', 'días', 150, 10, 365], dv: ['Devocionales', 'devocionales', 120, 10, 365], or: ['Orar por otros', 'oraciones', 80, 10, 999], ev: ['Los 4 Evangelios', 'capítulos', 89, 0, 89], lp: ['Lecciones para predicar', 'lecciones', 53, 1, 53], pd: ['Prédicas', 'prédicas', 12, 1, 199] };
  const tiempos = a => { const L = H().suyo() ? js(ls('habitat:tiempos'), []) : []; return (Array.isArray(L) ? L : []).filter(x => x && isFinite(x.i) && isFinite(x.s) && new Date(x.i).getFullYear() === a) };
  // las prédicas dadas se anotan en Preacheroom: las de este aparato y las de la cuenta
  const dadas = a => { const M = {}, L = H().suyo('sinc-pr') ? js(ls('taller-recorrido-1'), []) : []; (S.rec || []).concat(Array.isArray(L) ? L : []).forEach(x => { if (x && x.id && String(x.f).slice(0, 4) === String(a)) M[x.id] = x.f.slice(0, 10) }); return Object.values(M) };
  let MEMO = {};
  // los números de un año y los días en que pasó cada cosa
  function tot(a) {
    if (MEMO[a]) return MEMO[a];
    const Y = H().de(a), c = Y.c, n = Y.n, T = tiempos(a), R = dadas(a), D = new Set(Y.dias), esp = new Set, min = new Set, mm = f => +f.slice(0, 2) - 1, largo = o => Object.keys(o || {}).length;
    T.forEach(x => { const f = iso(new Date(x.i)).slice(5).replace('-', ''); D.add(f); esp.add(mm(f)) });
    ['dv', 'di', 'cl', 'es', 'le', 'ay'].forEach(k => Object.values(c[k] || {}).forEach(f => esp.add(mm(f))));
    ['lp', 'pf'].forEach(k => Object.values(c[k] || {}).forEach(f => min.add(mm(f))));
    Object.keys(Y.d || {}).forEach(f => Object.keys(Y.d[f]).forEach(k => (k === 'mp' ? min : esp).add(mm(f))));
    R.forEach(f => { D.add(f.slice(5, 7) + f.slice(8, 10)); min.add(+f.slice(5, 7) - 1) });
    return MEMO[a] = { nd: D.size, hs: Math.floor(T.reduce((s, x) => s + x.s, 0) / 3600), dv: largo(c.dv), or: n.or || 0, cl: largo(c.cl), ev: Object.keys(c.cl || {}).filter(i => +i.split('.')[0] >= 39 && +i.split('.')[0] <= 42).length, le: largo(c.le), lp: largo(c.lp), pd: R.length, esp, min };
  }
  // pt: cuándo eligió el paso que tiene. En uno de una sola vez, l es el día en que lo dio
  const metas = a => H().metas(a).map(m => { if (m.c === '1') { const d = Object.keys(m.hm).filter(d => m.hm[d] > (m.pt || 0)).sort().pop(); m.l = d ? m.y + '-' + d.slice(0, 2) + '-' + d.slice(2) : 0 } return m }), una = id => { const m = H().dato(id); return m && metas(m.y).find(x => x.id === id) };
  const lema = a => H().dato('lema' + a), cual = () => H().dato('edad')?.v || null;
  const anios = () => { const A = new Set([ANO()]), y = a => { if (a >= 2027 && a <= ANO()) A.add(a) }; H().anios().forEach(y); Object.values(H().datos(/^(g|lema)/)).forEach(v => y(v.y)); const m = Math.min(...A); return Array.from({ length: ANO() - m + 1 }, (_, i) => m + i) };
  // si el aparato no tiene lugar o se cerró la sesión, se avisa y no se pierde en silencio
  const bien = r => { MEMO = {}; if (!r) aviso(dentro() ? 'No hay más lugar para guardar en este aparato' : 'Ingresá a tu cuenta para guardarlo'); return r };
  const pon = (id, v) => bien(H().meta(id, v));
  const seFue = () => { cierra(); pinta(); aviso('Esa meta ya no está: la quitaste en otro lado'); return false };
  // cambia algo de una meta; sus pasos y sus amigos quedan como están
  const cambia = (id, o) => { if (!una(id)) return seFue(); const v = { ...H().dato(id), ...o }; delete v.h; delete v.am; return pon(id, v) };

  /* ---------- áreas, metas y vidrios ---------- */
  const uni = (t, n) => n === 1 ? t.replace(/ciones$/, 'ción').replace(/(al|ul)es$/, '$1').replace(/(a|o)s$/, '$1') : t;
  const AMF = [['ora', 'Estoy orando'], ['com', 'Le compartí de Jesús'], ['inv', 'Invitación a la iglesia'], ['vino', 'Vino']];
  const sembro = m => m.am.filter(p => p.com || p.inv || p.vino).length, deArea = m => m.k ? AREAK[m.k] : m.a;
  const tieneA = a => new Set(metas(a).map(deArea));
  // con 18 o más se ve lo profesional y lo económico; antes, el estudio. Lo que ya tiene metas se ve siempre
  const areas = a => { const T = tieneA(a), e = cual(); return ['esp', 'eva', 'fam', 'min', 'per', 'est', 'pro', 'eco', 'sal'].filter(k => T.has(k) || (k === 'est' ? e === 'est' : k === 'pro' ? e !== 'est' : k === 'eco' ? e === 'pro' : 1)) };
  const nomA = k => k === 'pro' && !cual() ? 'En el trabajo o el estudio' : AREAS[k].n;
  const va = (m, T) => m.am ? Math.min(1, sembro(m) / m.o) : m.k ? Math.min(1, T[m.k] / m.o) : m.e === 'si' ? 1 : 0;
  const nomM = m => m.k ? CUENTA[m.k][0] : m.am ? E(m.x) : P(m.x);
  function luces(a) {
    const Z = {}, on = (k, n) => (Z[k] ??= new Set).add(n), T = tot(a);
    T.esp.forEach(n => on('esp', n)); T.min.forEach(n => on('min', n));
    Object.values(H().datos(/^l\./)).forEach(v => v.y === a && v.m.forEach(n => on(v.a, n)));
    metas(a).forEach(m => mesesDe(m).forEach(n => on(deArea(m), n)));
    return Z;
  }
  const mesesDe = m => [...new Set([...m.h, ...(m.am || []).flatMap(p => AMF.map(([k]) => p[k]).filter(f => String(f).slice(0, 4) === String(m.y)))].map(f => +f.slice(5, 7) - 1))];
  const lun = f => { const d = deIso(f); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d) };
  const hechaHoy = m => m.c === '1' ? m.l === hoy() : m.h.includes(hoy()), estaS = m => m.h.filter(f => lun(f) === lun(hoy())).length;
  // lo que toca esta semana
  const toca = m => { if (m.k || m.e || !m.p0 || m.am) return false; const w = estaS(m), y = hechaHoy(m); return m.c === '1' ? true : m.c === 'm' ? y || !m.h.some(f => f.slice(0, 7) === hoy().slice(0, 7)) : m.c === 's1' ? y || !w : m.c === 's3' ? y || w < 3 : true };
  // un paso de una sola vez que ya se dio: falta elegir el que sigue
  const dado = m => m.c === '1' && m.l && m.l !== hoy();
  const semanaN = m => { const w = estaS(m); return m.c === 's3' ? `${Math.min(w, 3)} de 3 esta semana` : m.c === 'd' ? `${pl(w, 'día')} esta semana` : m.c === '1' ? '1 sola vez' : RIT[m.c] };
  // el repaso se ofrece en la segunda mitad del mes, cuando la meta ya tuvo unos días
  const nacida = m => deIso(iso(new Date(parseInt(m.id.slice(1, -3), 36) || 0)));
  const paraRepaso = () => metas(ANO()).filter(m => !m.k && !m.e && !m.am && Date.now() - nacida(m) > 12 * 864e5);
  const repasa = a => a === ANO() && !fin() && new Date().getDate() >= 15 && H().dato('rep')?.v !== hoy().slice(0, 7) && paraRepaso().length > 0;
  // del año que termina, lo que no se cumplió ni cambió y todavía no está en el próximo
  const quedan = a => { const T = tot(ANO()), Y = metas(a); return metas(ANO()).filter(m => va(m, T) < 1 && m.e !== 'cambio' && !Y.some(y => m.am ? y.am : m.k ? y.k === m.k : y.x === m.x)) };

  /* ---------- el versículo del año ---------- */
  // en inglés y portugués se busca primero en la Biblia de ese idioma, la misma del Campus (assets/biblia)
  const BV = { en: 'web', pt: 'blivre' }[LG], VERB = Object.assign(BV ? { [BV]: { web: 'World English Bible', blivre: 'Bíblia Livre' }[BV] } : {}, { bll: 'Biblia Libre en español actual', rv1909: 'Reina-Valera 1909' }), ARCH = { bll: 'v-bll', rv1909: 'rv1909' };
  function bloqueLema(a) {
    const l = lema(a);
    if (l?.t) return `<figure class="ma-le"><span class="ma-k">Mi versículo de ${a}</span><blockquote data-notr>“${E(l.t)}”</blockquote><cite data-notr>${E(l.r)}</cite>${l.n ? `<p data-notr>${E(l.n)}</p>` : ''}${a >= ANO() ? `<button type="button" class="ma-lk" data-ma="lema" data-y="${a}">Cambiarlo</button>` : ''}</figure>`;
    if (a < ANO() || a === ANO() && fin()) return '';
    return `<div class="ma-le"><span class="ma-k">Mi versículo de ${a}</span><h3>${l?.ora ? '¿Ya tenés tu versículo?' : '¿Qué versículo sentís que Dios puso en tu corazón?'}</h3><p>${l?.ora ? 'Tomate el tiempo que necesites. Cuando lo tengas, guardalo acá.' : 'Para que te acompañe todo el año.'}</p><button type="button" class="ma-b" data-ma="lema" data-y="${a}">Buscarlo en la Biblia</button><button type="button" class="ma-b cl" data-ma="lemaora" data-y="${a}">${l?.ora ? 'Seguir orándolo' : 'Todavía no lo tengo'}</button></div>`;
  }
  let LBX = null, NORX = null; const jsn = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json() });
  const traeX = v => Promise.all([jsn(`/assets/biblia/${v}/index.json`), ...Array.from({ length: 66 }, (_, b) => jsn(`/assets/biblia/${v}/${('0' + (b + 1)).slice(-2)}.json`))]).then(([I, ...B]) => { LBX = I.books; NORX = LBX.map(plano); return B });
  const BIBL = {}, trae = v => BIBL[v] ??= (v === BV ? traeX(v) : fetch(`/biblioteca/datos/${ARCH[v]}.json`).then(r => { if (!r.ok) throw 0; return r.json() }).then(L => { const B = []; for (const [b, c, t] of L) (B[b] ??= [])[c - 1] = t; return B })).catch(e => { delete BIBL[v]; throw e });
  const plano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ: ]+/g, ' ').replace(/\s+/g, ' ').trim();
  let VL = BV || 'bll', HA = [];
  // «Isaías 41:10», «salmo 23» o palabras sueltas
  const ALIAS = { jn: 'juan', jua: 'juan', mt: 'mateo', mat: 'mateo', mr: 'marcos', mc: 'marcos', lc: 'lucas', luc: 'lucas', hch: 'hechos', hc: 'hechos', he: 'hechos', co: 'corintios', cor: 'corintios', ga: 'galatas', gal: 'galatas', ts: 'tesalonicenses', tes: 'tesalonicenses', ti: 'timoteo', tim: 'timoteo', tit: 'tito', flm: 'filemon', pe: 'pedro', pd: 'pedro', ped: 'pedro', jud: 'judas', s: 'salmos', sl: 'salmos', sal: 'salmos', salmo: 'salmos', is: 'isaias', isa: 'isaias', gn: 'genesis', ge: 'genesis', gen: 'genesis', ex: 'exodo', lv: 'levitico', nm: 'numeros', dt: 'deuteronomio', deut: 'deuteronomio', jos: 'josue', jue: 'jueces', jc: 'jueces', rt: 'rut', sm: 'samuel', sam: 'samuel', re: 'reyes', cr: 'cronicas', neh: 'nehemias', est: 'ester', jb: 'job', pr: 'proverbios', prov: 'proverbios', ec: 'eclesiastes', ecl: 'eclesiastes', cnt: 'cantares', lm: 'lamentaciones', lam: 'lamentaciones', ez: 'ezequiel', dn: 'daniel', os: 'oseas', jl: 'joel', am: 'amos', mi: 'miqueas', miq: 'miqueas', hab: 'habacuc', sof: 'sofonias', zac: 'zacarias', mal: 'malaquias', ro: 'romanos', rm: 'romanos', rom: 'romanos', ef: 'efesios', fil: 'filipenses', flp: 'filipenses', col: 'colosenses', hb: 'hebreos', heb: 'hebreos', st: 'santiago', stg: 'santiago', sant: 'santiago', ap: 'apocalipsis', apoc: 'apocalipsis', jr: 'jeremias', jer: 'jeremias', 'cantar de los cantares': 'cantares', cantar: 'cantares' };
  const ALIX = { en: { jn: 'john', jhn: 'john', mt: 'matthew', mk: 'mark', lk: 'luke', ps: 'psalms', gn: 'genesis', ex: 'exodus', dt: 'deuteronomy', rm: 'romans', php: 'philippians', phm: 'philemon', jas: 'james', pt: 'peter', rv: 'revelation', revelations: 'revelation', 'song of solomon': 'song of songs' }, pt: { jn: 'joao', mt: 'mateus', mc: 'marcos', lc: 'lucas', sl: 'salmos', gn: 'genesis', ex: 'exodo', dt: 'deuteronomio', rm: 'romanos', hb: 'hebreus', tg: 'tiago', pe: 'pedro', ap: 'apocalipse', fp: 'filipenses', canticos: 'canticos', 'cantico dos canticos': 'canticos', 'cantares de salomao': 'canticos', cantares: 'canticos' } }[LG] || {};
  const NORM = LB.map(plano), ORDI = { 1: '1|1ra|1era|1a|1ro|i|primera|primer|primero', 2: '2|2da|2a|2do|ii|segunda|segundo', 3: '3|3ra|3a|3ro|iii|tercera|tercer' };
  // el libro que nombró, o -1. «primera de juan», «1ra de Corintios», «Hch»
  function libro(t) {
    t = t.replace(/^(el )?(libro|evangelio|carta)( de| a los| segun)? /, '').replace(/^san /, '').replace(/^([123])(?!(?:ra|era|a|ro|da|do)\b)([a-z])/, '$1 $2'); let pre = '';
    for (const n in ORDI) { const m = new RegExp(`^(?:${ORDI[n]}) (?:(?:carta|epistola|libro) )?(?:de |a )?(?:los |san )?(.+)$`).exec(t); if (m) { pre = n + ' '; t = m[1]; break } }
    if (NORX) { const u = pre + (ALIX[t] || t); let x = NORX.indexOf(u); if (x < 0 && t.length > 2) x = NORX.findIndex(z => z.startsWith(u)); if (x >= 0) return x }
    t = pre + (ALIAS[t] || t); let b = NORM.indexOf(t); if (b < 0 && t.replace(/^\d /, '').length > 2) b = NORM.findIndex(x => x.startsWith(t)); return b;
  }
  async function busca(q) {
    const B = await trae(VL), p = plano(q.replace(/[-–—]/g, ' a ').replace(/(\d)\s*(?:[:.,]|\bv(?:ers(?:iculo)?)?\.?\b)\s*(?=\d)/gi, '$1:').replace(/\b(?:capitulo|capítulo|cap)\b\.?/gi, ' ')), m = /^(.*?[a-zñ]) ?(\d+)(?:[: ](\d+)(?: (?:a|al|y) (\d+))?)?( .+)?$/.exec(p);
    if (m) {
      const b = libro(m[1].trim()), c = +m[2] - 1, C = b >= 0 && B[b][c];
      if (b >= 0 && !C) return [];
      if (C) {
        if (m[3]) { const v = +m[3], z = Math.min(C.length, Math.max(v, +m[4] || v)), L = C[v - 1] ? [[b, c, v - 1, Math.min(z, v + 5) - 1]] : []; L.corto = z > v + 5; return L }
        const W = (m[5] || '').trim().split(' ').filter(Boolean); return C.map((t, i) => [b, c, i, i]).filter(x => W.every(w => plano(C[x[2]]).includes(w)));
      }
    }
    const W = p.split(' ').filter(w => w.length > 2); if (!W.length) return []; const J = [], R = [], Q = [], fr = ' ' + p.replace(/:/g, ' ') + ' ';
    for (let b = 0; b < 66; b++) for (let c = 0; c < B[b].length; c++) for (let v = 0; v < B[b][c].length; v++) { const t = ' ' + plano(B[b][c][v] || '').replace(/:/g, ' ') + ' ', x = [b, c, v, v]; if (W.length > 1 && t.includes(fr)) J.push(x); else if (W.every(w => t.includes(' ' + w + ' '))) R.push(x); else if (W.every(w => t.includes(' ' + w))) Q.push(x) }
    return J.concat(R, Q);
  }
  const refV=([b,c,v,z])=>`${(VL === BV && LBX || LB)[b]} ${c+1}:${v+1}${z>v?'-'+(z+1):''}`,texV=(B,[b,c,v,z])=>sinC(B[b][c].slice(v,z+1).map(t => VL === 'blivre' && b === 18 && c === 118 ? t.replace(/^[A-ZÁÉÍÓÚ][a-záéíóú]+ ?: ?/, '') : t).join(' ').trim()); // en portugués, el Salmo 119 trae pegado el nombre de la letra hebrea
  // una comilla que abre o cierra en otro versículo queda afuera
  const sinC=t=>{const a=(t.match(/“/g)||[]).length,z=(t.match(/”/g)||[]).length;return a===z&&!(t[0]==='“'&&t.slice(-1)==='”'&&a===1)?t:a>=z&&t[0]==='“'?t.slice(1).replace(a===z?/”$/:/$^/,''):t.replace(/”(?=[^”]*$)/,'')}
  function buscaLema(a) {
    hoja(`<h3>Mi versículo de ${a}</h3><label class="ma-ca"><span class="ma-oc">Cita o palabras</span><input id="maQ" type="search" autocomplete="off" enterkeyhint="search" placeholder="Isaías 41:10, o unas palabras"></label><div class="ma-ch" role="group" aria-label="Versión">${Object.entries(VERB).map(([k, t]) => `<button type="button" data-ma="version" data-v="${k}" data-y="${a}" aria-pressed="${VL === k}">${t}</button>`).join('')}</div><div id="maR" role="status" class="ma-br"></div><button class="ma-b">Buscar</button>`, () => muestra(a));
    const q = $('#maQ'); q.focus(); let t; q.oninput = () => { clearTimeout(t); t = setTimeout(() => muestra(a), 450) }; trae(VL).catch(() => 0);
  }
  async function muestra(a) {
    const q = $('#maQ')?.value.trim(), R = $('#maR'); if (!R) return; const n = R.n = (R.n || 0) + 1; if (!q || q.length < 3) { R.innerHTML = ''; return } if (!R.children.length) R.innerHTML = '<p class="ma-mu">Buscando…</p>';
    try {
      const L = await busca(q), B = await trae(VL), cap = L.length && L.every(x => x[0] === L[0][0] && x[1] === L[0][1]); if (R.n !== n) return; HA = L;
      R.innerHTML = L.length ? L.slice(0, cap ? 200 : 30).map((x, i) => `<button type="button" data-ma="eligelema" data-i="${i}" data-y="${a}" data-notr><b>${refV(x)}</b><span>${E(texV(B, x))}</span></button>`).join('') + (!cap && L.length > 30 ? '<p class="ma-mu">Hay más. Sumá otra palabra para encontrarlo.</p>' : '') + (L.corto ? '<p class="ma-mu">Entran hasta 6 versículos seguidos.</p>' : '') : '<p class="ma-mu">No lo encontramos así. Probá con la cita o con otras palabras.</p>';
    } catch { if (R.n === n) R.innerHTML = '<p class="ma-mu">No se pudo abrir la Biblia. Probá de nuevo.</p>' }
  }

  /* ---------- piezas ---------- */
  const ico = (k, t = 44) => `<svg class="ma-ia" viewBox="0 0 48 48" width="${t}" height="${t}" style="--c1:${AREAS[k].c[0]};--c2:${AREAS[k].c[1]}" aria-hidden="true"><path d="${AREAS[k].i}"/></svg>`;
  const aro = (p, d) => { const C = 2 * Math.PI * 23; return `<span class="ma-ci"><svg viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="23" fill="none" stroke="${d ? 'rgba(246,240,228,.25)' : '#e8dcc4'}" stroke-width="4"/>${p ? `<circle cx="27" cy="27" r="23" fill="none" stroke="${d ? '#d9b878' : '#b8904f'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}" transform="rotate(-90 27 27)"/>` : ''}<path transform="translate(15 15)" d="${p >= 1 ? 'M5.500 12.500l4.300 4.300L18.500 8' : 'M12 3c1 5 6 6.500 6 12a6 6 0 0 1-12 0c0-2.500 1.500-3.500 2.500-5.500 1 1.500 2 2 2.500 2C12.500 9 11 6 12 3z'}" fill="none" stroke="${d ? '#f0d9a4' : '#8a6528'}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/></svg></span>` };
  const cabA = (k, t) => `<div class="ma-ca0">${ico(k, 54)}<h3>${t || AREAS[k].n}</h3></div>`;
  function semana(a, tope = 5) {
    const L = metas(a).filter(toca); if (!L.length) return '';
    const V = [...L.filter(m => !hechaHoy(m)), ...L.filter(hechaHoy)], mu = S.todo || V.length <= tope ? V : V.slice(0, tope - 1);
    return `<ul class="ma-sm">${mu.map(m => { const y = hechaHoy(m), c = AREAS[deArea(m)].c[0]; return `<li>${dado(m) ? '' : `<button type="button" data-ma="hice" data-i="${m.id}" aria-pressed="${y}" style="--c:${c}"><i>${TIC}</i><span><b data-notr>${E(m.p0)}</b><small>${P(m.x)} · ${semanaN(m)}</small></span></button>`}${m.c === '1' && m.l ? `<button type="button" class="px" data-ma="proximo" data-i="${m.id}" style="--c:${c}"><i>${ic('<path d="M12 6v12M6 12h12"/>')}</i><span><b>¿Cuál es tu próximo paso?</b><small data-notr>${E(m.x)}</small></span></button>` : ''}</li>` }).join('')}</ul>${mu.length < V.length ? `<button type="button" class="ma-lk" data-ma="vertodo">Ver ${pl(V.length - mu.length, 'más', 'más')}</button>` : ''}`;
  }
  function filaArea(k, a) {
    const L = metas(a).filter(m => deArea(m) === k), T = tot(a), c = L.filter(m => va(m, T) >= 1).length, cierra = a < ANO() || fin() && a === ANO();
    const s = cierra ? (c ? `${pl(c, 'meta cumplida', 'metas cumplidas')} de ${L.length}` : pl(L.length, 'meta')) : `${pl(L.length, 'meta')}${c ? `, ${c} ${c === 1 ? 'cumplida' : 'cumplidas'}` : ''}`;
    return `<li><button type="button" data-ma="area" data-k="${k}" data-y="${a}">${ico(k)}<span><b>${nomA(k)}</b><small>${s}</small></span><em aria-hidden="true">›</em></button></li>`;
  }
  function bloqueMetas(a) {
    const M = metas(a), Z = luces(a), t = Object.values(Z).reduce((s, x) => s + x.size, 0), nu = S.nueva, A = areas(a), T = tieneA(a), q = a > ANO() ? quedan(a) : []; S.nueva = null;
    return `<div class="ma-vp">${vitral(A, Z, { toca: 1, y: a, tiene: T, nueva: nu })}<p>${!M.length ? (a < ANO() ? 'Ese año quedó sin metas.' : 'Empezá por un área, la que quieras. Tocala y elegí tu primera meta.') : t ? `${t === 1 ? 'Encendiste 1 vidrio' : `Encendiste ${t} vidrios`}. Cada mes que das un paso en un área, se enciende uno.` : 'Cada mes que das un paso en un área, se enciende un vidrio.'}</p></div>
    ${q.length ? `<p style="margin-top:16px"><button type="button" class="ma-b" data-ma="traer" data-y="${a}">Traer ${q.length === 1 ? 'la que sigue' : 'las ' + q.length + ' que siguen'} en camino</button></p>` : ''}
    ${repasa(a) ? `<button type="button" class="ma-rp" data-ma="repaso"><span><b>Tu repaso de ${MES[mesN()]}</b><small>1 minuto para mirar cómo van tus metas</small></span><em aria-hidden="true">›</em></button>` : ''}
    ${a === ANO() && semana(a) ? `<h3 class="ma-h3">Esta semana</h3>${semana(a)}` : ''}
    ${T.size ? `<ul class="ma-ar">${A.filter(k => T.has(k)).map(k => filaArea(k, a)).join('')}</ul>` : ''}
    ${a < ANO() || T.size >= A.length ? '' : `<div class="ma-ot"><h3>${M.length ? 'Otras áreas' : '¿Por dónde empezás?'}</h3><div>${A.filter(k => !T.has(k)).map(k => `<button type="button" data-ma="area" data-k="${k}" data-y="${a}">${ico(k, 40)}<b>${nomA(k)}</b></button>`).join('')}</div>${M.length ? '<p class="ma-mu">Solo si te sirve. Con 1 o 2 áreas ya alcanza.</p>' : ''}</div>`}`;
  }
  const lapiz = m => m.y >= ANO() ? `<button type="button" class="ma-la" data-ma="editar" data-i="${m.id}" aria-label="Cambiar esta meta">${LAP}</button>` : '';
  function meta(m, T) {
    if (m.am) return metaAm(m);
    const a = m.y, p = va(m, T), ok = p >= 1, cierra = fin() && a === ANO() || a < ANO(), ed = lapiz(m), yh = hechaHoy(m), bh = `<button type="button" data-ma="hice" data-i="${m.id}" aria-pressed="${yh}">${yh ? 'Hecho hoy' : 'Lo hice hoy'}</button>`;
    if (m.k) { const c = CUENTA[m.k]; return `<li class="ma-me${ok ? ' ok' : ''}">${aro(p, ok)}<div class="ma-tp"><div><b>${c[0]}${m.k === 'ev' ? '' : ': ' + num(m.o)}</b><small>${ok ? `Llegaste: ${num(T[m.k])} ${uni(c[1], T[m.k])}` : `${num(T[m.k])} de ${num(m.o)} ${uni(c[1], m.o)}. Se cuenta sola.`}</small></div>${ed}</div></li>` }
    return `<li class="ma-me tx${ok ? ' ok' : ''}"><div class="ma-tp"><div><b data-notr>${E(m.x)}</b>${m.w ? `<small class="ma-pq" data-notr>“${E(m.w)}”</small>` : ''}</div>${ed}</div>
    ${m.p0 && !ok ? `<p class="ma-ps"><span>${m.c === '1' ? (m.l ? 'Paso dado' : 'Mi paso') : RIT[m.c]}</span>${P(m.p0)}</p>` : ''}
    ${!ok && m.c === '1' && m.l && a === ANO() ? `<button type="button" class="ma-b" data-ma="proximo" data-i="${m.id}">Elegir el próximo paso</button>` : ''}
    ${m.h.length && m.c !== '1' ? `<small>Lo hiciste ${pl(m.h.length, 'vez', 'veces')}${a === ANO() ? ' este año' : ''}.</small>` : ''}
    <div class="ma-pie ma-ch">${a === ANO() && !ok && !dado(m) ? bh : ''}${cierra ? [['si', 'Se cumplió'], ['sigue', 'Sigue en camino'], ['cambio', 'Cambió']].map(([k, t]) => `<button type="button" data-ma="como" data-i="${m.id}" data-e="${k}" aria-pressed="${m.e === k}">${t}</button>`).join('') : a > ANO() ? '' : `<button type="button" data-ma="como" data-i="${m.id}" data-e="si" aria-pressed="${ok}">${ok ? 'Cumplida' : 'Se cumplió'}</button>`}</div></li>`;
  }
  /* compartir de Jesús: un lugar por amigo, con solo un nombre de pila o una inicial. Se festeja lo que la persona sembró */
  function metaAm(m) {
    const n = sembro(m), ok = n >= m.o, a = m.y, ed = a >= ANO(), hoyS = a === ANO(), vac = Math.max(0, m.o - m.am.length);
    return `<li class="ma-me tx ma-am${ok ? ' li' : ''}"><div class="ma-tp"><div><b>${E(m.x)}</b><small>${n ? `Sembraste en ${pl(n, 'amigo')} de ${m.o}` : m.am.some(p => p.ora) ? 'Ya estás orando. El próximo paso lo elegís vos' : 'Empezá por orar por uno'}</small></div>${lapiz(m)}</div>
    <ul>${m.am.map(p => `<li><div class="ma-am1"><b data-notr>${E(p.n)}</b>${ed ? `<button type="button" class="ma-qa" data-ma="saca" data-i="${m.id}" data-j="${p.f}" aria-label="${E(T('Quitar a') + ' ' + p.n)}">${X}</button>` : ''}</div><div class="ma-ch">${AMF.map(([k, t]) => `<button type="button" data-ma="siembra" data-i="${m.id}" data-j="${p.f}" data-k="${k}" aria-pressed="${!!p[k]}"${hoyS ? '' : ' disabled'}>${t}</button>`).join('')}</div></li>`).join('')}</ul>
    ${ed && vac ? `<div class="ma-am0"><input id="maN" maxlength="14" autocomplete="off" aria-label="Nombre de pila o inicial" placeholder="Nombre de pila o inicial"><button type="button" class="ma-b l" data-ma="amigo" data-i="${m.id}">Sumar</button></div><small>${vac === 1 ? 'Queda 1 lugar' : `Quedan ${vac} lugares`}. Lo ves solo vos, y lo borrás cuando quieras.</small>` : ''}
    ${hoyS && m.am.length ? `<button type="button" class="ma-b" data-ma="orapor" data-i="${m.id}">${m.am.length > 1 ? 'Orar por ellos' : 'Orar por ' + P(m.am[0].n)}</button>` : ''}</li>`;
  }

  /* ---------- un área abierta ---------- */
  function abreArea(k, a) {
    if (['pro', 'est', 'eco'].includes(k) && !cual() && a >= ANO()) return preguntaEdad(a, k);
    const T = tot(a), L = metas(a).filter(m => deArea(m) === k), y0 = S.ab === k + a && $('.ma-ho>*')?.scrollTop || 0, v0 = S.ab === k + a && $('#maN')?.value || ''; S.ab = k + a;
    if (!L.length) return a < ANO() ? hoja(`${cabA(k)}<p class="ma-mu">Ese año quedó sin metas en esta área.</p>`) : nuevaMeta(k, a);
    const ml = [...(luces(a)[k] || [])].sort((x, y) => x - y).map(x => MES[x]);
    hoja(`${cabA(k)}${ml.length ? `<p class="ma-mu">Vidrios encendidos: ${ml.length > 1 ? ml.slice(0, -1).join(', ') + ' y ' + ml.slice(-1)[0] : ml[0]}.</p>` : ''}<ul class="ma-ms">${L.map(m => meta(m, T)).join('')}</ul>${a >= ANO() ? `<button type="button" class="ma-b l" data-ma="sumar" data-k="${k}" data-y="${a}">Sumar otra meta</button>` : ''}`); $('.ma-ho>*').scrollTop = y0;
    const an = $('#maN'); if (an) an.value = v0; if (an) an.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('.ma-ho [data-ma=amigo]').click(); $('#maN')?.focus() } };
  }
  const preguntaEdad = (a, k) => hoja(`<h3>¿Tenés 18 años o más?</h3><p class="ma-mu">Así te mostramos el área que va con tu momento. Lo preguntamos 1 vez, y guardamos solo qué área mostrarte.</p><button type="button" class="ma-b" data-ma="edad" data-v="pro" data-k="${k}" data-y="${a}">Sí</button><button type="button" class="ma-b l" data-ma="edad" data-v="est" data-y="${a}">Todavía no</button>`);

  /* ---------- armar una meta, de a 1 pregunta: qué, por qué, primer paso, cada cuánto ---------- */
  let N0 = null; const BOR = {};
  const orden = a => Math.max(0, ...metas(a).map(m => m.n || 0)) + 1;
  const atras = n => `<button type="button" class="ma-lk" data-ma="atras" data-n="${n}">Volver a la pregunta anterior</button>`;
  const pasosN = n => `<div class="ma-pn" role="img" aria-label="Paso ${n} de 4">${[1, 2, 3, 4].map(i => `<i class="${i <= n ? 'y' : ''}"></i>`).join('')}</div>`;
  const ritmos = () => `<div class="ma-ch" role="group" aria-label="Cada cuánto">${PASO.map(([v, t]) => `<button type="button" data-ma="ritmo" data-v="${v}" aria-pressed="${N0.c === v}">${t}</button>`).join('')}</div>${puedeAvisar() && N0.a === ANO() ? `<label class="ma-sw">Recordármelo<input type="checkbox" id="maRec" ${N0.r ? 'checked' : ''}></label>` : ''}`;
  const rec = () => $('#maRec') ? ($('#maRec').checked ? 1 : 0) : N0.r || 0;
  // próximo paso de una meta que ya está en marcha: las 2 últimas preguntas
  const proximo = m => { N0 = { k: m.a, a: m.y, i: m.id, x: m.x, w: m.w || '', p0: '', c: '1', r: m.r || 0, otro: 1 }; paso3() };
  function nuevaMeta(k, a) {
    const A = AREAS[k], ya = metas(a); N0 = BOR[k + a] ||= { k, a, i: null, x: '', w: '', p0: '', c: 's1', r: 0 };
    hoja(`${pasosN(1)}${cabA(k)}<p class="ma-mu">¿Qué te gustaría este año? Tocá una idea o escribí la tuya.</p>${k === 'eco' ? '<p class="ma-mu">Escribila sin montos ni datos del banco.</p>' : ''}<label class="ma-ca"><span class="ma-oc">Con tus palabras</span><textarea id="maT" maxlength="120" rows="2" placeholder="Escribila acá">${E(N0.x)}</textarea></label><button class="ma-b" id="maS" ${N0.x ? '' : 'disabled'}>Seguir</button><div class="ma-sg">${k === 'eva' && !ya.some(m => m.am) ? `<button type="button" data-ma="amigos" data-y="${a}"><span><b>Compartir de Jesús con mis amigos</b><br>Elegís cuántos y los vas acompañando</span><i>›</i></button>` : ''}${A.ej.map((e, j) => ya.some(m => mismo(m.x, e[0])) ? '' : `<button type="button" data-ma="idea" data-j="${j}"><span><b>${e[0]}</b></span><i>›</i></button>`).join('')}${(A.k || []).filter(q => !ya.some(m => m.k === q)).map(q => `<button type="button" data-ma="elige" data-k="${q}" data-y="${a}"><span><b>${CUENTA[q][0]}</b><br>Se cuenta sola con lo que hacés acá</span><i>›</i></button>`).join('')}</div>`, () => { const v = $('#maT').value.trim(); if (!v) return; N0.x = v; paso2() });
    $('#maT').oninput = e => { N0.x = e.target.value; $('#maS').disabled = !e.target.value.trim() };
  }
  function paso2() { hoja(`${pasosN(2)}<span class="ma-k" data-notr>${E(N0.x)}</span><h3>¿Por qué es importante para vos?</h3><label class="ma-ca"><span class="ma-oc">Tu motivo</span><textarea id="maT" maxlength="160" rows="3" placeholder="Te lo vamos a recordar cuando cueste">${E(N0.w)}</textarea></label><button class="ma-b">Seguir</button><button type="button" class="ma-lk" data-ma="salta">Seguir sin escribirlo</button>${atras(1)}`, () => { N0.w = $('#maT').value.trim(); paso3() }); $('#maT').oninput = e => { N0.w = e.target.value }; $('#maT').focus() }
  function paso3() { const ej = AREAS[N0.k].ej.find(e => mismo(N0.x, e[0])); hoja(`${pasosN(3)}<span class="ma-k" data-notr>${E(N0.x)}</span><h3>${N0.otro ? '¿Cuál es tu próximo paso?' : '¿Qué vas a hacer, en concreto?'}</h3><p class="ma-mu">Algo chico, que puedas empezar esta semana.</p><label class="ma-ca"><span class="ma-oc">Mi paso</span><textarea id="maT" maxlength="100" rows="2" required placeholder="Escribilo en pocas palabras">${E(N0.p0 || (ej && !N0.otro ? T(ej[1]) : ''))}</textarea></label><button class="ma-b">Seguir</button>${N0.otro ? '' : atras(2)}`, () => { const v = $('#maT').value.trim(); if (!v) return; if (ej && mismo(v, ej[1]) && N0.i == null && N0.p0 !== v) N0.c = '1'; N0.p0 = v; paso4() }); $('#maT').oninput = e => { if (ej && mismo(e.target.value, ej[1])) N0.p0 = ''; else N0.p0 = e.target.value } }
  function paso4() {
    hoja(`${pasosN(4)}<span class="ma-k" data-notr>${E(N0.p0)}</span><h3>¿Cada cuánto?</h3>${ritmos()}<button class="ma-b">${N0.i == null ? 'Empezar esta meta' : 'Guardar'}</button>${atras(3)}`, () => {
      const n = N0, v = { a: n.k, x: n.x.trim(), w: n.w.trim(), pt: Date.now(), p0: n.p0, c: n.c, r: rec() }; if (!(n.i == null ? pon(null, { ...v, y: n.a, n: orden(n.a) }) : cambia(n.i, v))) return;
      delete BOR[n.k + n.a]; cierra(); pinta(); aviso(n.i == null ? 'Tu meta ya está en marcha' : 'Guardado'); if (v.r) recuerda(1);
    });
  }
  function ajusta(m, f) {
    N0 = { k: m.a, a: m.y, i: m.id, x: m.x, w: m.w || '', p0: m.p0 || '', c: m.c || 's1', r: m.r || 0 };
    hoja(`${cabA(m.a, 'Cambiar mi meta')}<label class="ma-ca">Mi meta<textarea id="maT" maxlength="120" rows="2" required>${E(m.x)}</textarea></label><label class="ma-ca">Por qué<textarea id="maW" maxlength="160" rows="2">${E(m.w)}</textarea></label><label class="ma-ca">Mi paso<textarea id="maP" maxlength="100" rows="2" required>${E(m.p0)}</textarea></label>${ritmos()}<button class="ma-b">Guardar</button><button type="button" class="ma-lk" data-ma="quitar" data-i="${m.id}">Quitar esta meta</button>`, () => {
      const x = $('#maT').value.trim(), p0 = $('#maP').value.trim(), r = rec(); if (!x || !p0 || !cambia(m.id, { x, w: $('#maW').value.trim(), p0, pt: p0 === m.p0 ? m.pt : Date.now(), c: N0.c, r })) return; cierra(); pinta(); aviso('Guardado'); if (r || m.r) recuerda(r && !m.r, 1); f?.();
    });
  }
  const perilla = (o, paso, min, max, u) => `<div class="ma-pa"><button type="button" data-ma="paso" data-d="-${paso}" aria-label="Menos">−</button><label><input id="maO" inputmode="numeric" maxlength="3" autocomplete="off" data-min="${min}" data-max="${max}" value="${o}" aria-label="${u} en el año"><small>${u} en el año</small></label><button type="button" data-ma="paso" data-d="${paso}" aria-label="Más">+</button></div>`;
  const leeO = () => { const n = $('#maO'), v = parseInt(n.value ?? n.dataset.v, 10); return n.dataset.min ? Math.max(+n.dataset.min, Math.min(+n.dataset.max, v || +n.dataset.min)) : +n.dataset.v };
  const quitarB = m => m ? `<button type="button" class="ma-lk" data-ma="quitar" data-i="${m.id}">Quitar esta meta</button>` : '';
  function ponNumero(k, a, m) {
    const c = CUENTA[k], o = m ? m.o : c[2];
    hoja(`${cabA(AREAK[k], c[0])}${c[3] ? perilla(o, c[3], 1, c[4], c[1]) : `<div class="ma-pa"><span></span><div><output id="maO" data-v="${o}">${o}</output><small>Mateo, Marcos, Lucas y Juan</small></div><span></span></div>`}<p class="ma-mu ma-cen">Se cuenta sola con lo que hacés acá.</p><button class="ma-b">${m ? 'Guardar' : 'Empezar esta meta'}</button>${quitarB(m)}`, () => { const o = leeO(); if (!(m ? cambia(m.id, { o }) : pon(null, { y: a, n: orden(a), k, o }))) return; cierra(); pinta(); aviso(m ? 'Guardado' : 'Tu meta ya está en marcha') });
  }
  function ponAmigos(a, m) {
    hoja(`${cabA('eva', 'Compartir de Jesús')}${perilla(m ? m.o : 5, 1, Math.max(1, m ? m.am.length : 1), 30, 'amigos')}<p class="ma-mu ma-cen">Con cada uno: orar, compartirle, invitarlo. Lo que pase en su corazón es de Dios.</p><button class="ma-b">${m ? 'Guardar' : 'Empezar esta meta'}</button>${quitarB(m)}`, () => { const o = leeO(), x = `Compartir de Jesús con ${pl(o, 'amigo')}`; if (!(m ? cambia(m.id, { o, x }) : pon(null, { y: a, n: orden(a), a: 'eva', x, o, am: {} }))) return; cierra(); pinta(); abreArea('eva', a) });
  }

  /* ---------- el repaso del mes ---------- */
  let R0 = [];
  function repaso(n) {
    if (n === 0) R0 = paraRepaso().map(m => m.id); S.rn = n;
    while (n < R0.length && !una(R0[n])) n++;
    if (n >= R0.length) { pon('rep', { v: hoy().slice(0, 7) }); pinta(); return hoja(`<div class="ma-de"><div class="ma-vp">${vitral(areas(ANO()), luces(ANO()), { mini: 1, cae: 1 })}</div><h3>Listo, ya miraste todo</h3><p class="ma-mu">Seguí con lo de esta semana.</p><button type="button" class="ma-b" data-ma="cierra">Seguir</button></div>`) }
    const m = una(R0[n]), v = m.h.filter(f => f.slice(0, 7) === hoy().slice(0, 7)).length; S.rn = n;
    hoja(`<span class="ma-k">Repaso de ${MES[mesN()]}, ${n + 1} de ${R0.length}</span>${cabA(deArea(m), P(m.x))}${m.w ? `<p class="ma-pq" data-notr>“${E(m.w)}”</p>` : ''}<p>${v ? `Este mes diste ${pl(v, 'paso')}. ¡Bien!` : 'Este mes tuvo otro ritmo. Podés retomarla o hacerla más simple.'}</p><p class="ma-ps"><span>${RIT[m.c] || 'Mi paso'}</span>${P(m.p0)}</p><button type="button" class="ma-b" data-ma="rsigue">Sigue así</button><button type="button" class="ma-b l" data-ma="rajusta" data-i="${m.id}">La ajusto</button><button type="button" class="ma-b l" data-ma="rlisto" data-i="${m.id}">Se cumplió</button>`);
  }

  /* ---------- los años ---------- */
  const LOM = [['#1f4a40', '#12302a'], ['#6b2530', '#35101a'], ['#2b3f5c', '#141f33'], ['#5b4a1e', '#2b220b']];
  function estante() {
    const A = anios(), n = S.anio || ANO(), sig = ANO() + 1;
    return `<div class="ma-es" role="group" aria-label="Tus años">${A.map(a => `<button type="button" class="ma-lo" data-ma="anio" data-y="${a}" aria-pressed="${a === n}" style="--c1:${LOM[(a - 2027) % 4][0]};--c2:${LOM[(a - 2027) % 4][1]}"><span>${a}</span></button>`).join('')}${fin() || metas(sig).length || lema(sig) ? `<button type="button" class="ma-lo nu" data-ma="anio" data-y="${sig}" aria-pressed="${n === sig}" aria-label="Empezar ${sig}"><span>${sig} +</span></button>` : ''}</div><div class="ma-ta"></div>`;
  }
  const COMP = [['nd', 'Días que viniste'], ['hs', 'Horas en Deeperoom'], ['dv', 'Devocionales'], ['or', 'Oraciones por otros'], ['cl', 'Capítulos'], ['le', 'Lecciones en Everoom'], ['pd', 'Prédicas']];
  function comparar() {
    const A = anios(); if (A.length < 2) return '<p class="ma-mu" style="margin-top:22px">Cada año queda guardado como un libro. Cuando tengas 2, vas a poder compararlos.</p>';
    const c = S.comp || A.slice(-2), T = c.map(tot);
    return `<h3 class="ma-h3">Compará 2 años</h3><div class="ma-ch" role="group" aria-label="Elegí 2 años">${A.map(a => `<button type="button" data-ma="comp" data-y="${a}" aria-pressed="${c.includes(a)}">${a}</button>`).join('')}</div>
    <div class="ma-v2">${c.map(a => { const Z = luces(a), t = Object.values(Z).reduce((s, x) => s + x.size, 0); return `<figure>${vitral(areas(a), Z, { mini: 1 })}<figcaption><b>${a}</b>${pl(t, 'vidrio')}</figcaption></figure>` }).join('')}</div>
    <div class="ma-do">${c.map((a, i) => `<div><h3>Tus metas de ${a}</h3>${lema(a)?.t ? `<p class="ma-pq" data-notr>“${E(lema(a).t)}” ${E(lema(a).r)}</p>` : ''}<ul>${metas(a).map(m => `<li>${ico(deArea(m), 30)}<span>${nomM(m)}<small>${m.am ? `Sembraste en ${sembro(m)}` : m.k ? `${num(T[i][m.k])} de ${num(m.o)}` : m.e === 'si' ? 'Se cumplió' : m.e === 'cambio' ? 'Cambió' : 'Sigue en camino'}</small></span></li>`).join('') || `<li><span>${a < ANO() ? 'Sin metas ese año' : 'Todavía sin metas'}</span></li>`}</ul></div>`).join('')}</div>
    ${COMP.some(([k]) => T.some(t => t[k])) ? `<div class="ma-co">${COMP.filter(([k]) => T.some(t => t[k])).map(([k, t]) => { const M = Math.max(...T.map(x => x[k]), 1); return `<div class="ma-fi"><h4>${t}</h4>${c.map((a, i) => `<div class="ma-ba"><span>${a}</span><u style="width:${T[i][k] / M * 100}%"></u><b>${num(T[i][k])}</b></div>`).join('')}</div>` }).join('')}</div>` : ''}`;
  }

  /* ---------- pantallas ---------- */
  const seccion = (h, id = '') => h ? `<section class="ma-s"${id ? ` id="${id}"` : ''}>${h}</section>` : '';
  const ingreso = () => '/ingresar.html?ret=' + encodeURIComponent(DIR);
  const ESTADO = () => ({ ok: 'Guardado en tu cuenta', mal: navigator.onLine === false ? 'Sin conexión. Se guarda en tu cuenta apenas vuelva internet.' : 'Guardado en este aparato. Lo pasamos a tu cuenta en un rato.' }[H().estado()] || 'Guardando en tu cuenta…');
  function todo() {
    if (!dentro()) return seccion(`<div class="ma-os"><h2>Tu año empieza con tu cuenta</h2><p>Elegí el versículo que te va a acompañar y tus metas del año, y miralas crecer mes a mes. Quedan guardadas en tu cuenta de Habitat, y las ves solo vos. Es gratis.</p><a class="ma-b" href="${ingreso()}">Ingresar o crear mi cuenta</a></div><div class="ma-vp">${vitral(['esp', 'eva', 'fam', 'min', 'per', 'pro', 'eco', 'sal'], { esp: new Set([0, 1, 2, 3]), fam: new Set([0, 2]), eva: new Set([1, 2]), min: new Set([0, 1]), sal: new Set([2, 3]), per: new Set([1]) }, { tiene: new Set(['esp', 'eva', 'fam', 'min', 'per', 'sal']) })}<p>Así se va armando un vitral. Cada mes que das un paso en un área de tu vida, se enciende un vidrio.</p></div>`);
    const a = S.anio || ANO(), M = metas(a);
    // en un aparato nuevo, primero se trae lo de la cuenta
    if (H().estado() === 'sin' && !anios().some(y => metas(y).length) && !lema(ANO())) return seccion('<p class="ma-mu ma-cen" style="padding:40px 0">Buscando tus metas…</p>');
    if (!H().listo()) return seccion(`<p class="ma-mu ma-cen" style="padding:40px 0">${H().estado() === 'mal' ? 'Necesitamos internet para traer tus metas la primera vez. Apenas vuelva, aparecen acá.' : 'Buscando tus metas…'}</p>`);
    return seccion(bloqueLema(a), 'maLema') +
      seccion(`<div class="ma-hd"><span class="ma-k">${a > ANO() ? 'Lo que viene' : a < ANO() ? 'Lo que pasó' : 'Este año'}</span><h2 tabindex="-1">Mis metas de ${a}</h2><p class="ma-mu">${a < ANO() ? `Ese año viniste ${pl(tot(a).nd, 'día')}.` : fin() && a === ANO() && M.length ? 'Llegó diciembre. Abrí cada área y contá cómo terminó.' : 'Solo las ves vos. Las vamos mirando juntos durante el año.'}</p></div>${bloqueMetas(a)}`, 'metas') +
      (window.HabitatInsignias && a <= ANO() ? seccion('<div class="ma-hd"><span class="ma-k">Para siempre</span><h2>Mis insignias</h2><p class="ma-mu">Se ganan con lo que hacés en los 3 espacios. Tocá una para ver cómo.</p></div><hr-insignias de="todas"></hr-insignias>', 'maIns') : '') +
      seccion(`<div class="ma-hd"><span class="ma-k">Todos tus años</span><h2>Mi biblioteca de años</h2></div>${estante()}${comparar()}`, 'maAnios') +
      seccion(`<div class="ma-pv"><h3>Mi año, guardado</h3><p>Guardamos qué días entraste y cuánto hiciste. Lo que escribís en tu diario, tus oraciones y tus notas queda afuera de este registro.</p><p>Tu versículo, tus metas y los nombres que anotes quedan en tu cuenta. En la web los ves solo vos, y los borrás cuando quieras. <a href="/privacidad.html#datos">Cómo cuidamos tus datos</a></p><p>Tu celular y tu computadora se suman solos.</p><label class="ma-sw">Guardar los días que entro y cuánto hago<input type="checkbox" id="maG"${H().guardar() ? ' checked' : ''}></label><div class="ma-et"><b>En mis metas quiero ver</b><div class="ma-ch">${[['pro', 'Lo profesional'], ['est', 'El estudio']].map(([k, t]) => `<button type="button" data-ma="etapa" data-v="${k}" aria-pressed="${cual() === k}">${t}</button>`).join('')}</div></div><p class="ma-mu" role="status">${ESTADO()}</p></div>`);
  }
  // en Deeperoom: el versículo y el paso de esta semana, que llevan a Mi año
  function tarjeta() {
    const a = ANO(), ir = (t, c = '') => `<a class="ma-b cl ${c}" href="${DIR}">${t}</a>`;
    if (!dentro()) return `<div class="ma-le ma-tj"><span class="ma-k">Mi año</span><h3>Tu versículo y tus metas de ${a}</h3><p>Elegí qué querés vivir con Dios este año, paso a paso.</p>${ir('Conocer Mi año')}</div>`;
    if (!H().listo()) return '';
    const l = lema(a), M = metas(a), s = semana(a, 3);
    if (!l?.t && !M.length) return H().estado() === 'sin' ? '' : `<div class="ma-le ma-tj"><span class="ma-k">Mi año</span><h3>¿Qué querés vivir con Dios en ${a}?</h3><p>Elegí el versículo que te va a acompañar y tus metas del año.</p>${ir('Empezar Mi año')}</div>`;
    return `<div class="ma-le ma-tj"><span class="ma-k">${l?.t ? 'Mi versículo de ' + a : 'Mi año'}</span>${l?.t ? `<blockquote data-notr>“${E(l.t)}”</blockquote><cite data-notr>${E(l.r)}</cite>` : `<h3>Mis metas de ${a}</h3>`}${s ? `<div class="ma-ts"><h4>Esta semana</h4>${s}</div>` : ''}${ir(M.length ? 'Abrir Mi año' : 'Elegir mis metas')}</div>`;
  }
  const VISTA = { todo, tarjeta };
  const sel = q => '[data-ma="' + q.dataset.ma + '"]' + ['k', 'i', 'j', 'y', 'v'].filter(x => q.dataset[x] != null).map(x => `[data-${x}="${CSS.escape(q.dataset[x])}"]`).join('');
  function pinta() {
    if (!H()) return; MEMO = {};
    // salió o ingresó otra persona: se cierra lo que tenía abierto
    const q = dentro() ? 'si' + (ls('habitat:ses') || '') : ''; if (S.quien && S.quien !== q) { S.rec = null; if (window.HabitatInsignias) window.HabitatInsignias.rec = null; Object.keys(BOR).forEach(k => delete BOR[k]); document.querySelectorAll('.ma-ho,.ma-ff,.ma-to').forEach(x => x.remove()); quietoB(false) } S.quien = q;
    document.querySelectorAll('[data-mi-anio]').forEach(e => {
      const f = VISTA[e.dataset.miAnio]; if (!f) return; const fa = document.activeElement?.closest?.('[data-ma]'), q = fa && e.contains(fa) && sel(fa), x = $('.ma-es', e)?.scrollLeft, h = f();
      if (e.maH === h) return; e.maH = h; e.classList.add('ma'); e.innerHTML = h; if (x) $('.ma-es', e).scrollLeft = x; if (q) $('button' + q, e)?.focus({ preventScroll: true });
    });
    // si llegó buscando una parte («Ver mis insignias»), se baja hasta ahí apenas aparece
    if (!S.bajo && location.hash.length > 1) { const p = document.getElementById(location.hash.slice(1)); if (p?.closest('[data-mi-anio]')) { S.bajo = 1; p.scrollIntoView() } }
    if (!$('.ma-ho') && !$('.ma-ff') && !$('.ia-ff') && $('[data-mi-anio=todo]') && dentro()) llego();
  }
  // una meta que se cuenta sola llegó a su número: se festeja 1 vez, ya con lo último de la cuenta. Se anota aparte, sin tocar la meta
  function llego() { if (H().estado() !== 'ok') return; const a = ANO(), T = tot(a), m = metas(a).find(m => m.k && va(m, T) >= 1 && H().dato('f.' + m.id)?.o !== m.o); if (m && H().meta('f.' + m.id, { y: a, o: m.o })) fiesta(`${CUENTA[m.k][0]}${m.k === 'ev' ? '' : ': ' + num(m.o)}`, 'Llegaste a la meta que te habías puesto.') }

  let tT; const aviso = (t, des, rot = 'Deshacer') => {
    let e = $('.ma-to'); if (!e) { e = document.createElement('div'); e.className = 'ma ma-to'; e.setAttribute('role', 'status'); document.body.append(e) }
    e.textContent = t; e.classList.toggle('ds', !!des); if (des) { const b = document.createElement('button'); b.type = 'button'; b.textContent = rot; b.onclick = () => { e.classList.remove('on'); des() }; e.append(b) }
    void e.offsetWidth; e.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => e.classList.remove('on', 'ds'), des ? 7000 : 3000);
  };

  /* ---------- hojas que se abren encima ---------- */
  // se recuerda qué se tocó, no el elemento: la pantalla se vuelve a dibujar
  let vuelve = null;
  const quietoB = b => document.documentElement.classList.toggle('ma-q', b);
  const foco = () => { const e = vuelve && $('[data-mi-anio] button' + vuelve) || $('#metas h2'); if (e) e.focus({ preventScroll: true }) };
  function hoja(h, f) {
    { const q = document.activeElement?.closest?.('[data-mi-anio] [data-ma]'); if (q) vuelve = sel(q) }
    $('.ma-ho')?.remove(); $('.ma-to')?.classList.remove('on');
    const d = document.createElement('div'), t = f ? 'form' : 'div'; d.className = 'ma ma-ho'; d.innerHTML = `<${t} role="dialog" aria-modal="true" aria-label="Mi año" tabindex="-1">${h}<button type="button" class="ma-x" data-ma="cierra" aria-label="Cerrar">${X}</button></${t}>`;
    document.body.append(d); quietoB(true); historia(); d.addEventListener('click', e => { if (e.target === d && ![...d.querySelectorAll('textarea')].some(t => t.value.trim())) deja() }); d.firstChild.focus({ preventScroll: true }); if (f) d.firstChild.onsubmit = e => { e.preventDefault(); f() };
  }
  function cierra() { const d = $('.ma-ho'); if (!d) return; d.remove(); S.enRep = 0; quietoB(!!$('.ma-ff')); foco() }
  // la cierra la persona (la X, Escape, tocar afuera o Atrás): si había escrito algo, puede volver adonde estaba
  function deja() {
    const d = $('.ma-ho'); if (!d) return; const su = [...d.querySelectorAll('textarea')].some(t => t.value.trim() && t.value !== t.defaultValue), rp = S.enRep; cierra();
    if (su) aviso('Quedó sin guardar', () => { $('.ma-ho')?.remove(); S.enRep = rp; document.body.append(d); quietoB(true); historia(); $('textarea', d).focus({ preventScroll: true }) }, 'Seguir escribiendo');
  }
  // en el celular, Atrás cierra lo que está abierto en vez de salir de la página
  addEventListener('popstate', e => { if (e.state?.ma) return; if ($('.ma-ff')) finFiesta(); else if ($('.ma-ho')) deja(); else if (S.hist && location.href === S.url) { S.hist = 0; history.back(); return } S.hist = 0 });
  const historia = () => { S.hist = 1; S.url = location.href; if (!history.state?.ma) history.pushState({ ma: 1 }, '') };

  /* ---------- festejo ---------- */
  const SELLO = `<svg class="ma-se" viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="maSe" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#2f6f6a"/><stop offset="1" stop-color="#12302d"/></radialGradient></defs><path d="M114.0 60.0A8.200 8.200 0 0 1 111.8 75.2A8.200 8.200 0 0 1 105.4 89.2A8.200 8.200 0 0 1 95.4 100.8A8.200 8.200 0 0 1 82.4 109.1A8.200 8.200 0 0 1 67.7 113.5A8.200 8.200 0 0 1 52.3 113.5A8.200 8.200 0 0 1 37.6 109.1A8.200 8.200 0 0 1 24.6 100.8A8.200 8.200 0 0 1 14.6 89.2A8.200 8.200 0 0 1 8.2 75.2A8.200 8.200 0 0 1 6.0 60.0A8.200 8.200 0 0 1 8.2 44.8A8.200 8.200 0 0 1 14.6 30.8A8.200 8.200 0 0 1 24.6 19.2A8.200 8.200 0 0 1 37.6 10.9A8.200 8.200 0 0 1 52.3 6.5A8.200 8.200 0 0 1 67.7 6.5A8.200 8.200 0 0 1 82.4 10.9A8.200 8.200 0 0 1 95.4 19.2A8.200 8.200 0 0 1 105.4 30.8A8.200 8.200 0 0 1 111.8 44.8A8.200 8.200 0 0 1 114.0 60.0Z" fill="url(#maSe)" stroke="#d9b878" stroke-width="1.500"/><circle cx="60" cy="60" r="43" fill="none" stroke="#d9b878" stroke-width="1.500"/><circle cx="60" cy="60" r="39" fill="none" stroke="#d9b878" stroke-opacity=".4"/><path class="ma-tr" pathLength="1" transform="translate(31 31) scale(1.208)" d="M24 6c2 10 12 13 12 24a12 12 0 0 1-24 0c0-5 3-7 5-11 2 3 4 4 5 4 3-5 0-11 2-17z" fill="none" stroke="#f0d9a4" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function chispas(c) { if (quieto()) return; const g = c.getContext('2d'), W = c.width = innerWidth, A = c.height = innerHeight, L = Array.from({ length: 110 }, (_, i) => { const a = Math.random() * 6.283, v = 2 + Math.random() * 7; return { x: W / 2, y: A * .34, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.5, r: .8 + Math.random() * 2.6, t: i % 3 ? 0 : 20 + Math.random() * 50, l: 80 + Math.random() * 90 } }); let n = 0; const f = () => { if (!c.isConnected) return; g.clearRect(0, 0, W, A); n++; let v = 0; for (const p of L) { if (n < p.t) { v = 1; continue } const e = (n - p.t) / p.l; if (e >= 1) continue; v = 1; p.x += p.vx; p.y += p.vy; p.vx *= .97; p.vy = p.vy * .97 + .07; g.globalAlpha = (1 - e) * (.6 + .4 * Math.sin(n * .3 + p.l)); g.fillStyle = p.r > 2 ? '#fff1cd' : '#e6bd6c'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill() } if (v) requestAnimationFrame(f) }; setTimeout(() => requestAnimationFrame(f), 350) }
  function fiesta(t, p, notr) {
    const d = document.createElement('div'); d.className = 'ma ma-ff'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Meta cumplida');
    d.innerHTML = `<canvas></canvas><div>${SELLO}<span class="ma-k" style="--i:0">Meta cumplida</span><h2 style="--i:1">${E(t)}</h2><p style="--i:2"${notr ? ' data-notr' : ''}>${E(p)}</p><blockquote style="--i:3">Tu palabra es una lámpara a mis pies; es una luz en mi camino.<cite>Salmos 119:105</cite></blockquote><button type="button" class="ma-b" style="--i:4" data-ma="sigue">Seguir</button></div>`;
    $('.ma-to')?.classList.remove('on'); document.body.append(d); quietoB(true); chispas($('canvas', d)); $('[data-ma=sigue]', d).focus({ preventScroll: true }); try { navigator.vibrate?.([30, 60, 30]) } catch { }
  }
  const finFiesta = () => { $('.ma-ff')?.remove(); quietoB(!!$('.ma-ho')); foco() };

  /* ---------- recordatorios: al servidor de avisos van solo los días y la hora, nunca qué dice la meta ---------- */
  const AV = () => window.HabitatAvisos, puedeAvisar = () => !!AV()?.pasos && AV().puede();
  function dias() { const D = new Set; let m = 0; metas(ANO()).forEach(x => { if (!x.r || x.e || x.k || x.am || dado(x)) return; ({ d: [0, 1, 2, 3, 4, 5, 6], s3: [1, 3, 5], s1: [1], 1: [1] }[x.c] || []).forEach(n => D.add(n)); if (x.c === 'm') m = 1 }); return { d: [...D].sort(), m } }
  async function recuerda(nuevo, cambio) {
    if (!AV()?.pasos || !dentro() || !H().listo()) return; const q = dias();
    try {
      if (!await AV().activo()) { if (cambio && !nuevo) return await AV().pasos(q); if (nuevo && puedeAvisar()) hoja(`<div class="ma-de"><h3>Activá los avisos</h3><p class="ma-mu">Así te lo recordamos en este aparato. El aviso dice solo que tu paso te espera, sin mostrar tu meta.</p><button type="button" class="ma-b" data-ma="avisos">Activar avisos</button><button type="button" class="ma-lk" data-ma="cierra">Ahora no</button></div>`); return }
      await AV().pasos(q, nuevo); if (nuevo) aviso('Listo, te lo recordamos a las ' + AV().horaPasos());
    } catch (e) { if (nuevo) aviso('No pudimos programar el aviso. Probá de nuevo en un rato.') }
  }

  /* ---------- toques ---------- */
  const A = {
    cierra: deja, sigue: () => { finFiesta(); pinta() }, area: d => abreArea(d.k, +d.y), sumar: d => nuevaMeta(d.k, +d.y), elige: d => ponNumero(d.k, +d.y), amigos: d => ponAmigos(+d.y), repaso: () => repaso(0), rsigue: () => repaso(S.rn + 1), vertodo: () => { S.todo = 1; pinta() },
    anio: d => { S.anio = +d.y; S.todo = 0; pinta(); $('#metas').scrollIntoView({ block: 'start', behavior: quieto() ? 'auto' : 'smooth' }) },
    comp: d => { const a = +d.y, c = S.comp || anios().slice(-2); if (c.includes(a)) return aviso('Tocá otro año para cambiarlo'); S.comp = [c[1], a].sort(); pinta() },
    lema: d => buscaLema(+d.y), version: (d, b) => { VL = d.v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); muestra(+d.y) },
    lemaora: d => hoja(`<div class="ma-de"><h3>Pedíselo a Dios</h3><p class="ma-or">“Padre, aquí estoy. Abre mis oídos y mi corazón a tu Palabra. ¿Qué quieres decirme para este año? Quiero caminar contigo.”</p><p class="ma-mu">Un rato de silencio con la Biblia abierta puede ser un buen comienzo.</p><button type="button" class="ma-b" data-ma="oralema" data-y="${d.y}">Empezar un tiempo de oración</button><button type="button" class="ma-b l" data-ma="luego" data-y="${d.y}">Preguntame más adelante</button></div>`),
    eligelema: async d => {
      const a = +d.y, x = HA[+d.i], B = await trae(VL), v = { y: a, r: refV(x), t: texV(B, x), v: VL };
      hoja(`<span class="ma-k">Mi versículo de ${a}</span><p class="ma-or" data-notr>“${E(v.t)}”</p><p class="ma-mu">${P(v.r)}, <span>${VERB[VL]}</span></p><label class="ma-ca">¿Por qué este versículo?<textarea id="maT" maxlength="200" rows="2" placeholder="Si querés, escribilo para acordarte">${E(lema(a)?.n || '')}</textarea></label><button class="ma-b">Que me acompañe en ${a}</button><button type="button" class="ma-lk" data-ma="lema" data-y="${a}">Buscar otro</button>`, () => { v.n = $('#maT').value.trim(); if (!pon('lema' + a, v)) return; cierra(); pinta(); $('#maLema')?.scrollIntoView({ block: 'center' }); aviso('Ya te acompaña en ' + a) });
    },
    luego: d => { if (!pon('lema' + d.y, { y: +d.y, ora: 1 })) return; cierra(); pinta(); aviso('Te espera acá cuando lo tengas') }, oralema: d => { if (!lema(d.y)?.t) pon('lema' + d.y, { y: +d.y, ora: 1 }); rezar() }, rezar: () => rezar(),
    etapa: d => { if (d.v === 'pro' && cual() !== 'pro') return hoja(`<h3>¿Tenés 18 años o más?</h3><p class="ma-mu">Lo profesional y lo económico se abren a partir de los 18.</p><button type="button" class="ma-b" data-ma="etapa2" data-v="pro">Sí</button><button type="button" class="ma-b l" data-ma="cierra">Todavía no</button>`); A.etapa2(d) },
    etapa2: d => { if (!pon('edad', { v: d.v })) return; cierra(); pinta(); aviso('Listo') },
    edad: d => { if (!pon('edad', { v: d.v })) return; pinta(); abreArea(d.v === 'pro' && d.k === 'eco' ? 'eco' : d.v, +d.y) },
    idea: d => { N0.x = T(AREAS[N0.k].ej[+d.j][0]); N0.p0 = ''; paso2() }, atras: d => [, () => nuevaMeta(N0.k, N0.a), paso2, paso3][+d.n](), proximo: d => proximo(una(d.i)), salta: () => { N0.w = ''; paso3() },
    ritmo: (d, b) => { N0.c = d.v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)) },
    traer: d => { const a = +d.y; let n = orden(a); for (const m of quedan(a)) { const v = { y: a, n: n++ }; if (m.k) Object.assign(v, { k: m.k, o: m.o }); else { Object.assign(v, { a: m.a, x: m.x, w: m.w, p0: m.p0, c: m.c, r: m.r, pt: Date.now(), o: m.o }); if (m.am) { v.am = {}; m.am.filter(p => !p.vino).forEach((p, i) => { v.am[Date.now().toString(36) + i.toString(36)] = [Date.now(), { n: p.n }] }) } } if (!pon(null, v)) return } pinta(); aviso('Ya están en ' + a) },
    hice: (d, b) => {
      const m = una(d.i); if (!m) return seFue(); if (m.y !== ANO()) return pinta(); const a = m.y, k = deArea(m), antes = luces(a)[k]?.size || 0, en = $('.ma-ho'), ya = hechaHoy(m), h = hoy(); if (!bien(H().paso(m.id, h.slice(5).replace('-', ''), !ya))) return;
      const luz = !ya && (luces(a)[k]?.size || 0) > antes && $('[data-mi-anio=todo]'); if (luz) S.nueva = [k, mesN()]; pinta(); if (en && !luz) abreArea(k, a);
      if (luz) { cierra(); $('.ma-vp')?.scrollIntoView({ block: 'center', behavior: quieto() ? 'auto' : 'smooth' }); aviso('Se encendió un vidrio ' + AREAS[k].n.toLowerCase()) } else aviso(ya ? 'Lo desmarcaste' : '¡Bien! Un paso más'); if (m.r) recuerda(0, 1);
    },
    amigo: d => { const e = $('#maN'), n = e.value.trim().split(/\s+/)[0]; if (!n) return e.focus(); if (!bien(H().amigo(d.i, null, { n }))) return; e.value = ''; pinta(); abreArea('eva', una(d.i).y); $('#maN')?.focus() },
    saca: (d, b) => { if (!b.dataset.ok) { b.dataset.ok = 1; b.classList.add('se0'); b.innerHTML = '¿Quitar?'; return } if (!bien(H().amigo(d.i, d.j, null))) return; pinta(); abreArea('eva', una(d.i).y); aviso('Se borró') },
    siembra: d => {
      const m = una(d.i), a = m.y, antes = luces(a).eva?.size || 0, era = sembro(m), p = { ...m.am.find(x => x.f === d.j) }; if (p[d.k]) delete p[d.k]; else p[d.k] = hoy(); if (!bien(H().amigo(d.i, d.j, p))) return; const luz = (luces(a).eva?.size || 0) > antes, n = sembro(una(d.i)); if (luz) S.nueva = ['eva', mesN()]; pinta();
      if (p[d.k] && n >= m.o && era < m.o) { cierra(); return fiesta(`Sembraste en ${pl(m.o, 'amigo')}`, 'Hiciste tu parte con amor. Dios sigue obrando.') }
      abreArea('eva', a); $('.ma-ho ' + sel({ dataset: { ma: 'siembra', i: d.i, j: d.j, k: d.k } }))?.focus({ preventScroll: true });
      if (p[d.k]) aviso(luz ? 'Se encendió un vidrio en lo evangelístico' : { ora: 'Gracias por ponerte en la brecha', com: '¡Qué valentía! Una semilla más', inv: '¡Bien! Le abriste la puerta', vino: '¡Qué alegría! Gracias por acompañar' }[d.k]);
    },
    orapor: d => { const m = una(d.i), v = m.am.length > 1; hoja(`<div class="ma-de"><h3>${v ? 'Orar por ellos' : 'Orar por ' + P(m.am[0].n)}</h3>${v ? `<p class="ma-or" data-notr>${m.am.map(p => E(p.n)).join(', ')}</p>` : ''}<p class="ma-or">${v ? '“Padre, tú los conoces y los amas. Abre sus ojos para que vean a Jesús, y dame palabras y amor para acompañarlos.”' : `“Padre, tú conoces a ${P(m.am[0].n)} y amas su vida. Abre su corazón para que vea a Jesús, y dame palabras y amor para acompañar su camino.”`}</p><button type="button" class="ma-b" data-ma="rezar">Empezar un tiempo de oración</button></div>`) },
    rajusta: d => { const n = S.rn; ajusta(una(d.i), () => repaso(n + 1)); S.enRep = 1 }, rlisto: d => { if (cambia(d.i, { e: 'si' })) { if (una(d.i)?.r) recuerda(0, 1); pinta(); repaso(S.rn + 1) } },
    editar: d => { const m = una(d.i); m.am ? ponAmigos(m.y, m) : m.k ? ponNumero(m.k, m.y, m) : ajusta(m) },
    quitar: (d, b) => {
      if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Tocá de nuevo para quitarla'; return }
      const m = una(d.i), ant = H().dato(d.i), ms = mesesDe(m), rp = S.enRep, n = S.rn; if (!pon(d.i, null)) return; if (ms.length) pon('l.' + d.i, { y: m.y, a: deArea(m), m: ms }); cierra(); pinta(); if (m.r) recuerda(0, 1);
      if (rp) repaso(n + 1); aviso('La quitaste', () => { pon(d.i, ant); if (ms.length) pon('l.' + d.i, null); if (m.r) recuerda(0, 1); if ($('.ma-ho') && !rp) cierra(); pinta(); aviso('Volvió a tus metas') });
    },
    paso: d => { const n = $('#maO'), p = +d.d, v = leeO(), q = Math.abs(p); n.value = Math.max(+n.dataset.min, Math.min(+n.dataset.max, p > 0 ? Math.floor(v / q) * q + q : Math.ceil(v / q) * q - q)) },
    como: d => { const m = una(d.i), e = m.e === d.e ? undefined : d.e; if (!cambia(d.i, { e })) return; const si = e === 'si' && m.y === ANO(); if (m.r) recuerda(0, 1); if (si) cierra(); pinta(); if (si) fiesta('¡Se cumplió!', m.x, 1); else if ($('.ma-ho')) abreArea(deArea(m), m.y) },
    avisos: async (d, b) => { b.disabled = true; b.textContent = 'Activando…'; const r = await AV().activar(); cierra(); if (r === 'ok') recuerda(1); else aviso(r === 'denied' ? 'Los avisos están bloqueados. Se activan en los ajustes del aparato.' : 'No pudimos activarlos. Probá de nuevo en un rato.') }
  };
  // el tiempo de oración es el reloj de Deeperoom (assets/app/tiempo.js): se deja andando y se va para allá
  function rezar() { try { if (!js(ls('habitat:corre'), null)) { localStorage.setItem('habitat:ultimo', JSON.stringify({ a: 'orar', c: 'solo' })); localStorage.setItem('habitat:corre', JSON.stringify({ a: 'orar', c: 'solo', i: Date.now(), desde: Date.now(), ac: 0, pausa: false })) } } catch { } H().sync(); setTimeout(() => { location.href = '/intimidad.html#tiempo' }, 350) }
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-ma]'); if (!b || !b.closest('.ma') || !A[b.dataset.ma]) return; if (b.type !== 'submit') e.preventDefault(); if (/^g/.test(b.dataset.i || '') && !una(b.dataset.i)) return seFue(); A[b.dataset.ma](b.dataset, b) });
  document.addEventListener('keydown', e => {
    const c = $('.ma-ff') || $('.ma-ho'); if (!c) return; if (e.key === 'Escape') { c.matches('.ma-ff') ? A.sigue() : deja(); return }
    if (e.key === 'Tab') { const L = [...c.querySelectorAll('a[href],button,input,textarea')].filter(x => x.offsetHeight && !x.disabled); if (!L.length) return; const i = L.indexOf(document.activeElement); if (i < 0 || e.shiftKey && i === 0 || !e.shiftKey && i === L.length - 1) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus() } }
  });
  document.addEventListener('change', e => { if (e.target.id === 'maG') { H().guardar(e.target.checked); aviso(e.target.checked ? 'Tus días se vuelven a guardar' : 'Desde ahora, tus días quedan sin guardar. Tus metas siguen acá') } });
  document.addEventListener('habitat:metas', pinta); document.addEventListener('habitat:datos', pinta);
  // la página quedó abierta de un día para otro
  let dia = hoy(); const alDia = () => { if (!document.hidden && dia !== hoy()) { dia = hoy(); pinta() } }; document.addEventListener('visibilitychange', alDia); addEventListener('pageshow', e => e.persisted ? pinta() : alDia());
  // las prédicas dadas de otro aparato, para la meta de prédicas y para comparar años
  async function trae1() {
    if (!dentro() || !$('[data-mi-anio=todo]')) return; const C = window.HabitatAuth; try { const r = await C.api('GET', '/members/v1/members/my'), o = r.member && r.member.id; if (!o) return; const f = (await C.api('POST', '/wix-data/v2/items/query', { dataCollectionId: 'AppIntimidad', query: { filter: { title: { $startsWith: o + '~recorrido' } }, paging: { limit: 20, offset: 0 } } })).dataItems || [], M = {};
      f.forEach(x => { const D = js(x.data?.datos, {}); Object.keys(D).forEach(i => { if (!M[i] || D[i][0] > M[i][0]) M[i] = D[i] }) }); S.rec = Object.keys(M).filter(i => M[i][1]).map(i => ({ id: +i, f: String(M[i][1].f) })); if (window.HabitatInsignias) window.HabitatInsignias.rec = S.rec; pinta(); window.HabitatInsignias?.revisa() } catch { }
  }
  window.HabitatMiAnio = { pinta };
  function ini() { if (!H()) return; pinta(); trae1(); const r = n => H().listo() ? recuerda() : n && setTimeout(r, 5000, n - 1); setTimeout(r, 4000, 12) }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ini); else ini();
})();
