// Link de pago personal para cada alumno que debe cuotas, y a cada pareja de tutores los mensajes de WhatsApp
// de su grupo, listos para copiar o mandar con un toque, cada uno con el link de ese alumno.
//  · El día 15, cobranzaDiario manda el mail de los tutores con estos mensajes (una sola vez por mes y pareja).
//  · A mano, cuando lo pide la dirección: /api/avisos?links=prueba o ?links=enviar. Solo funciona el día en que
//    TutConfig «cobranzaLinks» dice «prueba-AAAA-MM-DD» o «enviar-AAAA-MM-DD» (con la fecha de hoy).
//      prueba: los mails de todos los tutores y uno de alumno van solo al remitente (info@), para revisarlos.
//      enviar: a cada alumno su link por mail y a cada pareja de tutores sus mensajes. Una sola vez por mes.
//    El monto es el que ya se les avisó: cada cuota más el recargo de los meses anteriores al actual.
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { mandar, marco, p } from "./sem";
import { esc } from "./vol";
import { estadoMes, type Plan, type Cobro } from "./fin";
import { linkPago, montoDe, totalDe, conRecargo, vencida, RECARGO } from "./pagoCuota";

const q = auth.elevate(items.query);
const save = auth.elevate(items.save);
const MS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
type Alumno = { _id: string; title?: string; email?: string; activo?: boolean; cuota?: number; cuotaCon?: string; cuotaDetalle?: string; tutores?: string };
type Tutor = { _id: string; title?: string; email?: string; pareja?: string };
export type Deudor = { a: Alumno; socioId: string; meses: string[]; escuelas: string[]; total: number; recargos: number; link: string; emails: string[]; saludo: string; plural: boolean; nombre: string; pareja: string };

async function todos<T>(col: string): Promise<T[]> {
  const out: T[] = [];
  let r = await q(col).limit(1000).find();
  out.push(...(r.items as T[]));
  while (r.hasNext()) { r = await r.next(); out.push(...(r.items as T[])); }
  return out;
}
const nr = (t: unknown) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const pila = (t: unknown) => String(t || "").trim().split(/\s+/)[0] || "";
const plata = (n: number) => "$" + n.toLocaleString("es-AR");
const yLista = (L: string[]) => (L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " y " + L[L.length - 1]);
const programa = (e: string) => (/maranata/i.test(e) ? "la Escuela Maranata" : "la Carrera de " + e);
const hoyAR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);

// todos los alumnos activos con meses impagos, con su link personal (una cuota compartida aparece una sola vez)
export async function deudores(hoy: string, fijo: boolean): Promise<Deudor[]> {
  const hoyMes = hoy.slice(0, 7);
  const [al, planes, cobros] = await Promise.all([todos<Alumno>("TutAlumnos"), todos<Plan>("FinPlanes"), todos<Cobro>("FinCobros")]);
  const cubiertos = new Set<string>();
  const out: Deudor[] = [];
  for (const a of al.filter((x) => x.activo !== false)) {
    if (cubiertos.has(nr(a.title))) continue;
    const ms = new Set<string>(), es = new Set<string>();
    for (const pl of planes.filter((x) => x.alumnoId === a._id)) {
      for (let m = 1; m <= +hoyMes.slice(5, 7); m++) {
        const mm = hoyMes.slice(0, 4) + "-" + String(m).padStart(2, "0");
        const e = estadoMes(pl, cobros, mm, hoyMes);
        if (e === "debe" || e === "pendiente") { ms.add(mm); es.add(pl.escuela); }
      }
    }
    if (!ms.size || !montoDe(a)) continue;
    const meses = [...ms].sort();
    const recargos = fijo ? meses.filter((m) => m < hoyMes).length : conRecargo(meses, hoy) ? meses.filter((m) => vencida(m, hoy)).length : 0;
    const total = fijo ? meses.length * montoDe(a) + recargos * RECARGO : totalDe(a, meses, hoy);
    const link = await linkPago(a, meses, fijo ? total : 0);
    // la pareja de una cuota compartida: por su nombre en cuotaCon, o quien tenga a este alumno en su cuotaCon
    const socio = al.find((x) => x._id !== a._id && ((a.cuotaCon && nr(x.title) === nr(a.cuotaCon)) || (x.cuotaCon && nr(x.cuotaCon) === nr(a.title))));
    const con = a.cuotaCon || (socio && socio.title) || "";
    if (con) cubiertos.add(nr(con));
    const emails = [...new Set([a.email, socio && socio.email].filter((x): x is string => !!x && /@/.test(x)))];
    const plural = !!con;
    out.push({ a, socioId: socio ? socio._id : "", meses, escuelas: [...es], total, recargos, link, emails, plural, saludo: plural ? pila(a.title) + " y " + pila(con) : pila(a.title), nombre: String(a.title || "") + (plural ? " y " + con : ""), pareja: String(a.tutores || "").trim() });
  }
  return out;
}

const deudaTxt = (d: Deudor) => {
  const nombres = d.meses.map((m) => MS[+m.slice(5, 7) - 1]);
  if (nombres.length === 1) return `En Habitat figura pendiente la cuota de ${nombres[0]}, ${plata(d.total)}.`;
  const rec = d.recargos === 0 ? "" : d.recargos === 1 ? " con el recargo" : " con los recargos";
  return `En Habitat figuran pendientes ${yLista(nombres)}, que${rec} suman ${plata(d.total)}.`;
};

// el mensaje que el tutor le manda al alumno por WhatsApp
export function mensajeWhatsApp(d: Deudor, hoy = hoyAR()) {
  const dic = hoy.slice(5, 7) === "12";
  const prog = yLista(d.escuelas.map(programa));
  if (d.plural) return [
    `Hola ${d.saludo}! ¿Cómo están? Les escribo por la cuota compartida de ${prog}. ${deudaTxt(d)}`,
    `Cuando se inscribieron asumieron el compromiso de sostener la cuota mes a mes, y con eso se hacen posibles las clases, los materiales y el lugar donde nos encontramos.${dic ? " Diciembre es la última cuota del año, así que es un buen momento para cerrar el año al día." : ""}`,
    `Con este link pagan todo de una con Mercado Pago (tarjeta, débito o dinero en cuenta) y queda registrado solo 👉 ${d.link}\nSi prefieren, transfieran al alias habitatcfm y mándenme el comprobante por acá.`,
    "Si están pasando un momento complicado, cuéntenme con confianza y lo charlamos para encontrar juntos una forma.",
    "¿Qué día de esta semana pueden hacer el pago?",
  ].join("\n\n");
  return [
    `Hola ${d.saludo}! ¿Cómo estás? Te escribo por tu cuota de ${prog}. ${deudaTxt(d)}`,
    `Cuando te inscribiste asumiste el compromiso de sostener tu cuota mes a mes, y con eso se hacen posibles las clases, los materiales y el lugar donde nos encontramos.${dic ? " Diciembre es la última cuota del año, así que es un buen momento para cerrar el año al día." : ""}`,
    `Con este link pagás todo de una con Mercado Pago (tarjeta, débito o dinero en cuenta) y queda registrado solo 👉 ${d.link}\nSi preferís, transferí al alias habitatcfm y mandame el comprobante por acá.`,
    "Si estás pasando un momento complicado, contame con confianza y lo charlamos para encontrar juntos una forma.",
    "¿Qué día de esta semana podés hacer el pago?",
  ].join("\n\n");
}

function htmlTutores(pareja: string, ds: Deudor[], hoy: string) {
  const varios = / y /.test(pareja);
  const intro = varios
    ? [`Hola ${esc(pareja)}! Estos alumnos de su grupo tienen cuotas pendientes. Les pido que esta semana le escriban a cada uno por WhatsApp con el mensaje de abajo. Lo copian y lo pegan, o tocan «Mandar por WhatsApp» y eligen el chat.`, "Cada mensaje lleva el link de pago personal de ese alumno, con el monto ya puesto. Cuando paga, queda registrado solo.", "Cuando respondan, contéstennos este mail con lo que dijeron: si pagaron, qué día van a pagar o si necesitan hablar."]
    : [`Hola ${esc(pareja)}! Estos alumnos de tu grupo tienen cuotas pendientes. Te pido que esta semana le escribas a cada uno por WhatsApp con el mensaje de abajo. Lo copiás y lo pegás, o tocás «Mandar por WhatsApp» y elegís el chat.`, "Cada mensaje lleva el link de pago personal de ese alumno, con el monto ya puesto. Cuando paga, queda registrado solo.", "Cuando respondan, contestame este mail con lo que dijeron: si pagaron, qué día van a pagar o si necesitan hablar."];
  const bloque = (d: Deudor, i: number) => {
    const txt = mensajeWhatsApp(d, hoy);
    return `<div style="background:#fff;border:1px solid #e6dccb;border-radius:14px;padding:14px 16px;margin:14px 0">
<p style="font:700 16px Arial;margin:0 0 8px">${i + 1}. ${esc(d.nombre)} · ${plata(d.total)}</p>
<div style="font:15px/1.6 Arial;white-space:pre-wrap;background:#fbf8f2;border-radius:10px;padding:12px;margin:0 0 10px">${esc(txt)}</div>
<a href="https://wa.me/?text=${encodeURIComponent(txt)}" style="background:#25d366;color:#fff;font:700 15px Arial;padding:10px 18px;border-radius:999px;text-decoration:none;display:inline-block">📲 Mandar por WhatsApp</a></div>`;
  };
  return marco("Habitat · Tutores", "Mensajes para tus alumnos con cuotas pendientes", intro.map(p).join("") + ds.map(bloque).join("") + p("Gracias por cuidar a cada uno 🙌🏽<br>Un abrazo,<br>Gui"), `<a href="https://www.habitat-cfm.org/tutor.html" style="color:#b8904f">habitat-cfm.org/tutor</a>`);
}

function htmlAlumno(d: Deudor) {
  const intro = d.plural
    ? `Hola ${esc(d.saludo)}! Les mandamos su link personal para pagar la cuota compartida con Mercado Pago, con el monto ya puesto. ${esc(deudaTxt(d))}`
    : `Hola ${esc(d.saludo)}! Te mandamos tu link personal para pagar la cuota con Mercado Pago, con el monto ya puesto. ${esc(deudaTxt(d))}`;
  const boton = `<p style="margin:18px 0 6px"><a href="${d.link}" style="background:#009ee3;color:#fff;font:700 16px Arial;padding:14px 22px;border-radius:999px;text-decoration:none;display:inline-block">💳 Pagar ${plata(d.total)} con Mercado Pago</a></p><p style="font:13px Arial;color:#5d6b64;margin:0 0 14px">Tarjeta, débito o dinero en cuenta. Queda registrado solo, no hace falta mandar comprobante.</p>`;
  const resto = d.plural
    ? p("Si prefieren transferir, el alias es <b>habitatcfm</b>. Respondan este mail con el comprobante.") + p("Si están pasando por una dificultad, respondan este mail y lo hablamos.")
    : p("Si preferís transferir, el alias es <b>habitatcfm</b>. Respondé este mail con el comprobante.") + p("Si estás pasando por una dificultad, respondé este mail y lo hablamos.");
  return marco("Habitat · Tu cuota", "Tu link de pago 🙌🏽", p(intro) + boton + resto, `<a href="https://www.habitat-cfm.org/campus.html" style="color:#b8904f">habitat-cfm.org/campus</a>`);
}

// los _id de Wix no admiten espacios ni acentos («pareja:Gui y Agus» → «pareja-gui-y-agus»)
const idOk = (t: string) => nr(t).replace(/[^a-z0-9|_-]+/g, "-");
const marcar = (mes: string, tipo: string, alumnoId: string, fecha: string) => save("FinAvisos", { _id: mes + "|" + tipo + "|" + idOk(alumnoId), mes, tipo, alumnoId, fecha });

// el mail a cada pareja de tutores (día 15, o a mano). solo: manda todo al remitente, sin marcar nada.
export async function mailsTutores(hoy: string, dry: boolean, remitente: string, opts: { fijo?: boolean; solo?: string; ds?: Deudor[] } = {}) {
  const mes = hoy.slice(0, 7);
  const ds = opts.ds || (await deudores(hoy, !!opts.fijo));
  const tut = (await todos<Tutor>("TutTutores")).filter((t) => t.email && t.pareja);
  const hechos = new Set(((await q("FinAvisos").eq("mes", mes).eq("tipo", "tutores").limit(200).find()).items as unknown as { alumnoId: string }[]).map((x) => x.alumnoId));
  const res: { pareja: string; alumnos: number; enviados: number; fallas: number; ya?: boolean; error?: string }[] = [];
  for (const pareja of [...new Set(ds.map((d) => d.pareja).filter(Boolean))]) {
    const mios = ds.filter((d) => d.pareja === pareja);
    const destinos = tut.filter((t) => nr(t.pareja) === nr(pareja)).map((t) => t.email as string);
    const r = { pareja, alumnos: mios.length, enviados: 0, fallas: 0, ya: !opts.solo && hechos.has("pareja:" + pareja) };
    res.push(r);
    if (r.ya || dry || !destinos.length) continue;
    const html = htmlTutores(pareja, mios, hoy);
    for (const to of opts.solo ? [opts.solo] : destinos) {
      const s = await mandar(to, (opts.solo ? "[Prueba para " + pareja + "] " : "") + "Mensajes para tus alumnos con cuotas pendientes", html, remitente, "Habitat CFM");
      if (s.ok) r.enviados++; else { r.fallas++; r.error = s.status + " " + s.resp.slice(0, 200); }
    }
    if (!opts.solo && r.enviados) await marcar(mes, "tutores", "pareja:" + pareja, hoy);
  }
  return res;
}

// a mano: links a alumnos y mensajes a tutores (modo «prueba» o «enviar»), con el permiso del día en TutConfig
export async function cobranzaLinks(modo: string, hoy: string, remitente: string) {
  if (modo !== "prueba" && modo !== "enviar" && modo !== "guardar") return { error: "modo" };
  const c = (await q("TutConfig").eq("_id", "cobranzaLinks").limit(1).find()).items[0] as { valor?: string } | undefined;
  const permiso = modo === "guardar" ? ["prueba-" + hoy, "guardar-" + hoy] : [modo + "-" + hoy];
  if (!c || !permiso.includes(String(c.valor))) return { error: "Falta el permiso de hoy en TutConfig «cobranzaLinks»." };
  const mes = hoy.slice(0, 7);
  const ds = await deudores(hoy, true);
  // guardar: si el cupo de mails de Wix se agotó, deja cada mail armado en TutConfig («envio|…», privado) para mandarlo por Gmail.
  // No manda nada ni marca FinAvisos: eso se hace al mandarlos.
  if (modo === "guardar") {
    const tut = (await todos<Tutor>("TutTutores")).filter((t) => t.email && t.pareja);
    let n = 0;
    for (const pareja of [...new Set(ds.map((d) => d.pareja).filter(Boolean))]) {
      const to = tut.filter((t) => nr(t.pareja) === nr(pareja)).map((t) => t.email as string);
      await save("TutConfig", { _id: "envio|tutores|" + idOk(pareja), title: "Mail armado (cobranza)", valor: JSON.stringify({ to, asunto: "Mensajes para tus alumnos con cuotas pendientes", html: htmlTutores(pareja, ds.filter((d) => d.pareja === pareja), hoy), marca: { mes, tipo: "tutores", ids: ["pareja:" + pareja] } }) });
      n++;
    }
    for (const d of ds) {
      await save("TutConfig", { _id: "envio|alumno|" + idOk(d.a._id), title: "Mail armado (cobranza)", valor: JSON.stringify({ to: d.emails, asunto: "Tu link para pagar la cuota de Habitat", html: htmlAlumno(d), marca: { mes, tipo: "links+vencido", ids: [d.a._id, d.socioId].filter(Boolean) } }) });
      n++;
    }
    return { modo, deudores: ds.length, guardados: n };
  }
  if (modo === "prueba") {
    const tutores = await mailsTutores(hoy, false, remitente, { fijo: true, solo: remitente, ds });
    const ej = ds[0];
    const ra = ej ? await mandar(remitente, "[Prueba de alumno] Tu link para pagar la cuota de Habitat", htmlAlumno(ej), remitente, "Habitat CFM") : undefined;
    const alumno = ra ? (ra.ok ? true : ra.status + " " + ra.resp.slice(0, 200)) : false;
    return { modo, deudores: ds.length, sinMail: ds.filter((d) => !d.emails.length).length, sinTutor: ds.filter((d) => !d.pareja).length, tutores, alumno };
  }
  const hechos = new Set(((await q("FinAvisos").eq("mes", mes).eq("tipo", "links").limit(1000).find()).items as unknown as { alumnoId: string }[]).map((x) => x.alumnoId));
  let ok = 0, fallas = 0, ya = 0;
  for (const d of ds) {
    if (hechos.has(d.a._id) || (d.socioId && hechos.has(d.socioId))) { ya++; continue; }
    let algun = false;
    for (const to of d.emails) { const s = await mandar(to, "Tu link para pagar la cuota de Habitat", htmlAlumno(d), remitente, "Habitat CFM"); if (s.ok) { ok++; algun = true; } else fallas++; }
    // también cuenta como el aviso del día 15, así mañana no le llega otro mail con otro monto
    if (algun) for (const id of [d.a._id, d.socioId].filter(Boolean)) { await marcar(mes, "links", id, hoy); await marcar(mes, "vencido", id, hoy); }
  }
  const tutores = await mailsTutores(hoy, false, remitente, { fijo: true, ds });
  await save("TutConfig", { _id: "cobranzaLinks", title: "Permiso del día para mandar links de pago a mano", valor: "usado-" + hoy });
  return { modo, deudores: ds.length, sinTutor: ds.filter((d) => !d.pareja).length, alumnos: { enviados: ok, fallas, ya }, tutores };
}
