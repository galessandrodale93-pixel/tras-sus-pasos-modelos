// Reloj de Habitat (Worker "habitat-reloj"): llama a la hora justa a los avisos y a la revisión de pagos de la web.
// Hace lo mismo que las tareas programadas de GitHub (habitat-avisos y habitat-pagos), que en un repo privado gastan minutos.
// Los avisos salen una sola vez por turno, así que una llamada repetida no duplica mails.
const API = 'https://www.habitat-cfm.org/api/';
// hora UTC (Argentina + 3) → qué llamar. dia: 0 domingo … 6 sábado, también en UTC.
export const TURNOS = [
  { h: 12, m: 12, ep: 'avisos' },                              // todos los días 9:12
  { h: 12, m: 17, ep: 'lista-aviso' },                         // todos los días 9:17
  { h: 0, m: 2, dia: 1, ep: 'avisos?semana=1' },               // domingos 21:02
  { h: 0, m: 7, ep: 'oracion-aviso?cuando=noche' },            // todas las noches 21:07
  { h: 14, m: 53, dia: 5, ep: 'edicion-auto?recordatorio=1' }  // viernes 11:53
];
export function toca(ms) {
  const d = new Date(ms), h = d.getUTCHours(), m = d.getUTCMinutes(), dia = d.getUTCDay();
  const l = TURNOS.filter(t => t.h === h && t.m === m && (t.dia === undefined || t.dia === dia)).map(t => t.ep);
  if (m === 11 || m === 41) l.push('mp?revisar=1');
  return l;
}
async function llama(ep) {
  let err = '';
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise(r => setTimeout(r, 20000));
    try {
      const r = await fetch(API + ep, { signal: AbortSignal.timeout(150000) }), t = await r.text();
      if (r.ok) { let j = {}; try { j = JSON.parse(t); } catch (e) {} if (!j.error) return console.log(ep, 'ok'); err = 'error de la web'; }
      else { err = 'HTTP ' + r.status; if (r.status < 500) break; }
    } catch (e) { err = String(e && e.message || e); }
  }
  throw new Error(ep + ': ' + err);
}
export default {
  async scheduled(ev) {
    const r = await Promise.allSettled(toca(ev.scheduledTime).map(llama)), mal = r.filter(x => x.status === 'rejected');
    if (mal.length) throw new Error(mal.map(x => x.reason.message).join(' · '));
  },
  fetch() { return new Response('ok'); }
};
