// Inscripciones: el recorrido de cada persona, de la inscripción al primer mes de cursada.
// Colecciones (solo admin): InsPersonas, InsActividad, InsReuniones (una por tutor y horario) e InsHorarios (disponibilidad de cada tutor).
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { enviarTransmision } from "./correo";

export const q = auth.elevate(items.query);
export const guardar = auth.elevate(items.save);
export const insertar = auth.elevate(items.insert);
export const quitar = auth.elevate(items.remove);

export const ETAPAS = [
  { id: "ins", n: "Inscripción", pasos: [{ id: "nuevo", n: "Llegó el formulario" }, { id: "contactado", n: "Contactado" }] },
  { id: "vid", n: "Videollamada", pasos: [{ id: "agendar", n: "Por agendar" }, { id: "agendada", n: "Agendada" }, { id: "hecha", n: "Realizada" }] },
  { id: "pag", n: "Pago", pasos: [{ id: "espera", n: "Esperando el pago" }, { id: "pagado", n: "Pago recibido" }] },
  { id: "cur", n: "Ingreso al curso", pasos: [{ id: "ingreso", n: "Ingresó" }, { id: "primera", n: "Primera clase" }, { id: "mes", n: "Primer mes" }] },
];
export const PASOS = ETAPAS.flatMap((e) => e.pasos.map((p) => p.id));
export const nombrePaso = (id: string) => ETAPAS.flatMap((e) => e.pasos).find((p) => p.id === id)?.n || id;
export const ix = (p?: string) => Math.max(0, PASOS.indexOf(String(p || "")));
export const PROGRAMAS = ["Carrera de Liderazgo", "Carrera de Adoración", "Eckballo"];
export const MODALIDADES = ["Presencial", "Zoom", "Asincrónico"];
export const MIN = 30;

export type Persona = { _id: string; title: string; email?: string; telefono?: string; pais?: string; provincia?: string; ciudad?: string; edad?: string; iglesia?: string; pastor?: string; autorizacion?: string; sirve?: string; area?: string; motivo?: string; conocio?: string; programa?: string; modalidad?: string; paso?: string; pasoDesde?: string; historia?: string; estado?: string; cierre?: string; responsable?: string; alumnoId?: string; origen?: string; alta?: string; prox?: string; proxTxt?: string; clave?: string; ultima?: string };
export type Reunion = { _id: string; title: string; personaId: string; tutorId: string; inicio: string; link?: string };
export type Horario = { _id: string; title?: string; datos?: string; link?: string };
export type Tutor = { _id: string; title?: string; email?: string; rol?: string; pagos?: boolean; pareja?: string };
export type Bloque = { d: number; de: string; a: string };

export async function todos<T>(col: string): Promise<T[]> {
  let r = await q(col).limit(1000).find(); const out = [...r.items];
  while (r.hasNext()) { r = await r.next(); out.push(...r.items); }
  return out as unknown as T[];
}
export async function uno<T>(col: string, id: string): Promise<T | undefined> { return (await q(col).eq("_id", id).limit(1).find()).items[0] as unknown as T | undefined; }
export const limpio = <T,>(x: T) => { const { _createdDate, _updatedDate, _owner, ...y } = x as Record<string, unknown>; return y as T; };
export const s = (v: unknown, max = 300) => (v == null ? "" : String(v)).replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, max);
export const nuevoId = () => crypto.randomUUID();
export const esMail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
export const ahora = () => new Date().toISOString();

export async function anotar(personaId: string, tipo: string, texto: string, por: string) {
  await insertar("InsActividad", { _id: nuevoId(), title: tipo, personaId, tipo, texto, por, fecha: ahora() });
}
export function mover(p: Persona, paso: string): Persona {
  let h: { p: string; f: string }[] = []; try { h = JSON.parse(p.historia || "[]"); } catch { /* vacío */ }
  const f = ahora(); h.push({ p: paso, f });
  return { ...p, paso, pasoDesde: f, historia: JSON.stringify(h.slice(-60)), ultima: f };
}

// ---------- horarios (Argentina, UTC-3) ----------
const ar = (d: Date) => new Date(d.getTime() - 3 * 3600e3);
export const bloques = (h?: Horario): Bloque[] => { try { return (JSON.parse(h?.datos || "[]") as Bloque[]).filter((b) => b.d >= 0 && b.d <= 6 && /^\d{2}:\d{2}$/.test(b.de) && /^\d{2}:\d{2}$/.test(b.a) && b.de < b.a); } catch { return []; } };
/** Turnos libres de los próximos días: inicio (ISO) → tutores que pueden. */
export function libres(hs: Horario[], rs: Reunion[], desde = new Date(), dias = 14) {
  const ocup = new Set(rs.map((r) => r.tutorId + "|" + new Date(r.inicio).getTime())), min = desde.getTime() + 3 * 3600e3, out: Record<string, string[]> = {};
  for (let i = 0; i < dias; i++) {
    const dia = ar(new Date(desde.getTime() + i * 864e5)), f = dia.toISOString().slice(0, 10), dow = dia.getUTCDay();
    for (const h of hs) for (const b of bloques(h)) {
      if (b.d !== dow) continue;
      for (let t = Date.parse(f + "T" + b.de + ":00-03:00"), fin = Date.parse(f + "T" + b.a + ":00-03:00"); t + MIN * 60e3 <= fin; t += MIN * 60e3) {
        if (t < min || ocup.has(h._id + "|" + t)) continue;
        const k = new Date(t).toISOString(); if (!(out[k] = out[k] || []).includes(h._id)) out[k].push(h._id);
      }
    }
  }
  return out;
}
/** Reserva un turno. El _id lleva tutor y hora: si dos personas eligen lo mismo a la vez, la base acepta una sola. */
export async function reservar(p: Persona, tutorId: string, inicio: string, link: string) {
  const r: Reunion = { _id: tutorId + "-" + new Date(inicio).getTime(), title: p.title, personaId: p._id, tutorId, inicio: new Date(inicio).toISOString(), link };
  await insertar("InsReuniones", r as unknown as Record<string, unknown>);
  const viejas = (await q("InsReuniones").eq("personaId", p._id).limit(50).find()).items as unknown as Reunion[];
  for (const v of viejas) if (v._id !== r._id && v.inicio > ahora()) await quitar("InsReuniones", v._id);
  return r;
}
export const cuando = (iso: string) => new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(iso)).replace(/,?\s(?:a las\s)?(\d{2}:\d{2})$/, " a las $1 h").replace(",", "");

const E = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
export async function mail(a: string, asunto: string, titulo: string, parrafos: string[], boton?: [string, string]) {
  if (!esMail(a)) return false;
  const html = `<div style="background:#f6f0e4;padding:28px 14px;font-family:Helvetica,Arial,sans-serif;color:#22302a"><div style="max-width:560px;margin:0 auto;background:#fff;border-radius:18px;overflow:hidden"><div style="background:#10251d;color:#f6f0e4;padding:26px 28px;font-family:Georgia,serif;font-size:26px;line-height:1.25">${E(titulo)}</div><div style="padding:24px 28px;font-size:16px;line-height:1.6">${parrafos.map((x) => `<p style="margin:0 0 14px">${E(x)}</p>`).join("")}${boton ? `<p style="margin:22px 0 6px"><a href="${E(boton[1])}" style="background:#10251d;color:#f6f0e4;text-decoration:none;padding:14px 22px;border-radius:12px;display:inline-block;font-weight:bold">${E(boton[0])}</a></p>` : ""}</div><div style="padding:0 28px 24px;font-size:13px;color:#5d6b64">Habitat · Centro de Formación Ministerial</div></div></div>`;
  try {
    const r = await enviarTransmision({ emailTransmission: { emailSubject: asunto, emailHtmlContent: html, senderName: "Habitat CFM", senderEmailAddress: "info@habitat-cfm.org", toRecipients: [{ emailAddress: a }], type: "TRANSACTIONAL" }, idempotencyKey: crypto.randomUUID() });
    return r.ok;
  } catch (e) { console.error("mail inscripciones", e); return false; }
}
