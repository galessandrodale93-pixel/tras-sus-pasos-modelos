// «Por Habitat»: cobertura en oración, solo para el equipo. Cada día tiene un motivo (rotan los 9), un versículo NTV
// verificado en bible.com y una oración guiada en cuatro pasos, con un responsable rotativo. Cualquiera del equipo suma «Ya oré».
import { q, todos, guardar, hoyAR, mandar, marco, p } from "./sem";
import { esc } from "./vol";

export type Foco = { id: string; titulo: string; versos: { ref: string; texto: string }[]; oracion: { adoracion: string; gratitud: string; intercesion: string; entrega: string } };

// Texto bíblico: Nueva Traducción Viviente (NTV), © Tyndale House Foundation, 2010. Verificado en bible.com (versión 127).
export const FOCOS: Foco[] = [
  {
    id: "reino", titulo: "El Reino en Habitat",
    versos: [
      { ref: "Mateo 6:33", texto: "Busquen el reino de Dios por encima de todo lo demás y lleven una vida justa, y él les dará todo lo que necesiten." },
      { ref: "Salmos 127:1", texto: "Si el SEÑOR no construye la casa, el trabajo de los constructores es una pérdida de tiempo. Si el SEÑOR no protege la ciudad, protegerla con guardias no sirve para nada." },
      { ref: "Habacuc 2:14", texto: "Así como las aguas llenan el mar, la tierra se llenará del conocimiento de la gloria del SEÑOR." },
    ],
    oracion: { adoracion: "Jesús, Rey eterno, te adoramos porque Tu Reino es inconmovible y Tu presencia llena Habitat.", gratitud: "Gracias por cada persona que se forma, por cada clase y por todo lo que ya hiciste en estos años.", intercesion: "Que Tu Reino venga sobre cada programa, cada clase y cada encuentro. Guardanos de construir en nuestras fuerzas.", entrega: "Te entregamos Habitat: es Tu casa. Hacé lo que quieras con ella." },
  },
  {
    id: "estudiantes", titulo: "Los estudiantes",
    versos: [
      { ref: "2 Timoteo 2:15", texto: "Esfuérzate para poder presentarte delante de Dios y recibir su aprobación. Sé un buen obrero, alguien que no tiene de qué avergonzarse y que explica correctamente la palabra de verdad." },
      { ref: "Salmos 119:105", texto: "Tu palabra es una lámpara que guía mis pies y una luz para mi camino." },
      { ref: "Santiago 1:5", texto: "Si necesitan sabiduría, pídansela a nuestro generoso Dios, y él se la dará; no los reprenderá por pedirla." },
    ],
    oracion: { adoracion: "Padre, te adoramos porque sos el Maestro que forma corazones con paciencia y amor.", gratitud: "Gracias por cada estudiante que pusiste en Habitat y por la sed que despertaste en ellos.", intercesion: "Dales sabiduría, constancia y un corazón enseñable. Sostené a los que están cansados, a los que dudan y a los que atraviesan pruebas.", entrega: "Te los confiamos: terminá en ellos la obra que empezaste." },
  },
  {
    id: "provision", titulo: "La provisión y la protección",
    versos: [
      { ref: "Filipenses 4:19", texto: "Y este mismo Dios quien me cuida suplirá todo lo que necesiten, de las gloriosas riquezas que nos ha dado por medio de Cristo Jesús." },
      { ref: "Salmos 121:7", texto: "El SEÑOR te libra de todo mal y cuida tu vida." },
      { ref: "Salmos 23:1", texto: "El SEÑOR es mi pastor; tengo todo lo que necesito." },
    ],
    oracion: { adoracion: "Señor, te adoramos como el Pastor que cuida y provee a Su pueblo.", gratitud: "Gracias por cada provisión de estos años y por cada sembrador que usaste para sostener la obra.", intercesion: "Proveé lo que Habitat necesita este mes. Abrí puertas, multiplicá lo que tenemos y guardanos de todo mal.", entrega: "Descansamos en Vos: Tus recursos nunca se acaban." },
  },
  {
    id: "fuerza", titulo: "La fuerza",
    versos: [
      { ref: "Isaías 40:31", texto: "En cambio, los que confían en el SEÑOR encontrarán nuevas fuerzas; volarán alto, como con alas de águila. Correrán y no se cansarán; caminarán y no desmayarán." },
      { ref: "Efesios 6:10", texto: "Una palabra final: sean fuertes en el Señor y en su gran poder." },
      { ref: "Filipenses 4:13", texto: "Pues todo lo puedo hacer por medio de Cristo, quien me da las fuerzas." },
    ],
    oracion: { adoracion: "Dios Todopoderoso, te adoramos porque Tu poder se perfecciona en nuestra debilidad.", gratitud: "Gracias por sostenernos cada semana y por las veces que nos levantaste.", intercesion: "Renová las fuerzas de quienes sirven. Dales descanso, gozo y salud. Que nadie sirva desde el agotamiento.", entrega: "Te damos nuestro cansancio y recibimos Tu fuerza." },
  },
  {
    id: "equipo", titulo: "El equipo y sus familias",
    versos: [
      { ref: "Salmos 133:1", texto: "¡Qué maravilloso y agradable es cuando los hermanos conviven en armonía!" },
      { ref: "Gálatas 6:9", texto: "Así que no nos cansemos de hacer el bien. A su debido tiempo, cosecharemos numerosas bendiciones si no nos damos por vencidos." },
      { ref: "1 Corintios 15:58", texto: "Por lo tanto, mis amados hermanos, permanezcan fuertes y constantes. Trabajen siempre para el Señor con entusiasmo, porque ustedes saben que nada de lo que hacen para el Señor es inútil." },
    ],
    oracion: { adoracion: "Padre, te adoramos porque nos hiciste familia en Cristo.", gratitud: "Gracias por cada voluntario, por su entrega silenciosa y por sus familias.", intercesion: "Fortalecé la unidad del equipo. Bendecí cada casa: matrimonios, hijos, trabajos y salud.", entrega: "Ponemos nuestras familias en Tus manos." },
  },
  {
    id: "profes", titulo: "Profesores y tutores",
    versos: [
      { ref: "1 Pedro 5:2", texto: "Cuiden del rebaño que Dios les ha encomendado. Háganlo con gusto, no de mala gana ni por el beneficio personal que puedan obtener de ello, sino porque están deseosos de servir a Dios." },
      { ref: "Colosenses 3:23", texto: "Trabajen de buena gana en todo lo que hagan, como si fuera para el Señor y no para la gente." },
      { ref: "Hebreos 6:10", texto: "Pues Dios no es injusto. No olvidará con cuánto esfuerzo han trabajado para él y cómo han demostrado su amor por él sirviendo a otros creyentes como todavía lo hacen." },
    ],
    oracion: { adoracion: "Jesús, te adoramos como el Buen Pastor que cuida a cada oveja.", gratitud: "Gracias por cada profe y cada tutor que entrega su tiempo con amor.", intercesion: "Dales revelación al enseñar y ternura al acompañar. Cuidá sus vidas, sus familias y su intimidad con Vos.", entrega: "Que todo lo que enseñen y hagan sea para Vos." },
  },
  {
    id: "sembradores", titulo: "Los sembradores",
    versos: [
      { ref: "2 Corintios 9:6", texto: "Recuerden lo siguiente: un agricultor que siembra solo unas cuantas semillas obtendrá una cosecha pequeña. Pero el que siembra abundantemente obtendrá una cosecha abundante." },
      { ref: "2 Corintios 9:7", texto: "Cada uno debe decidir en su corazón cuánto dar; y no den de mala gana ni bajo presión, «porque Dios ama a la persona que da con alegría»." },
      { ref: "Proverbios 11:25", texto: "El generoso prosperará, y el que reanima a otros será reanimado." },
    ],
    oracion: { adoracion: "Señor, te adoramos como el Dador de toda buena dádiva.", gratitud: "Gracias por cada sembrador y por la generosidad que pusiste en sus corazones.", intercesion: "Bendecí sus trabajos, sus familias y sus economías. Que vean el fruto de lo que siembran.", entrega: "Que todo lo que recibimos sea administrado para Tu gloria." },
  },
  {
    id: "direccion", titulo: "La dirección 2027 y Eckballo",
    versos: [
      { ref: "Proverbios 16:3", texto: "Pon todo lo que hagas en manos del SEÑOR, y tus planes tendrán éxito." },
      { ref: "Mateo 9:38", texto: "Así que oren al Señor que está a cargo de la cosecha; pídanle que envíe más obreros a sus campos»." },
      { ref: "Isaías 43:19", texto: "Pues estoy a punto de hacer algo nuevo. ¡Mira, ya he comenzado! ¿No lo ves? Haré un camino a través del desierto; crearé ríos en la tierra árida y baldía." },
    ],
    oracion: { adoracion: "Señor de la cosecha, te adoramos porque Tus planes son perfectos.", gratitud: "Gracias por la visión que nos diste y por cada paso que ya abriste.", intercesion: "Dale sabiduría y unidad a la dirección. Guiá cada decisión de 2027 y levantá obreros para Eckballo.", entrega: "Ponemos los planes en Tus manos: que se haga Tu voluntad." },
  },
  {
    id: "generaciones", titulo: "Las nuevas generaciones (Kids & Hero)",
    versos: [
      { ref: "Salmos 145:4", texto: "Que cada generación cuente a sus hijos de tus poderosos actos y que proclame tu poder." },
      { ref: "Deuteronomio 6:7", texto: "Repíteselos a tus hijos una y otra vez. Habla de ellos en tus conversaciones cuando estés en tu casa y cuando vayas por el camino, cuando te acuestes y cuando te levantes." },
      { ref: "Marcos 10:14", texto: "Cuando Jesús vio lo que sucedía, se enojó con sus discípulos y les dijo: «Dejen que los niños vengan a mí. ¡No los detengan! Pues el reino de Dios pertenece a los que son como estos niños." },
    ],
    oracion: { adoracion: "Jesús, te adoramos porque recibís a los niños con los brazos abiertos.", gratitud: "Gracias por cada chico que te busca y por quienes los acompañan.", intercesion: "Usá Kids & Hero para mostrarles Tu amor. Protegé sus corazones y despertá en ellos una fe viva.", entrega: "Te entregamos esta generación: es Tuya." },
  },
];
export const NTV = "Nueva Traducción Viviente (NTV), © Tyndale House Foundation, 2010.";

export const INICIO = "2026-11-16"; // arranque: día 0 de la rotación de focos y primer turno de intercesión
const diaN = (f: string) => Math.round((Date.parse(f + "T12:00:00Z") - Date.parse(INICIO + "T12:00:00Z")) / 864e5);
export function delDia(f: string) {
  const n = diaN(f), i = ((n % 9) + 9) % 9, foco = FOCOS[i], v = foco.versos[((Math.floor(n / 9) % 3) + 3) % 3];
  return { fecha: f, foco: foco.titulo, focoId: foco.id, verso: v, oracion: foco.oracion };
}

/* ---------------- rotaciones ---------------- */
type Vol = { _id: string; title?: string; email?: string; activo?: boolean };
export type Turno = { _id: string; title?: string; fecha: string; responsableId: string; sumados?: string; avisoNoche?: string; avisoManana?: string; nota?: string };
const DIA = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export const activos = async () => (await todos<Vol>("VolVoluntarios")).filter((v) => v.activo !== false).sort((a, b) => String(a.title).localeCompare(String(b.title)));

// Completa los turnos de intercesión de los próximos `dias` días, siguiendo la rueda de voluntarios.
export async function asegurarTurnos(dias = 45) {
  const hoy = hoyAR(), V = await activos();
  if (!V.length) return 0;
  const T = await todos<Turno>("IntTurnos"), ya = new Set(T.map((t) => t.fecha));
  const cfg = (await q("TutConfig").eq("_id", "intIdx").limit(1).find()).items[0] as { valor?: string } | undefined;
  let idx = Number((cfg && cfg.valor) || 0), n = 0;
  for (let i = 0; i < dias; i++) {
    const f = DIA(hoy, i);
    if (f < INICIO || ya.has(f)) continue;
    const v = V[idx % V.length]; idx++;
    await guardar("IntTurnos", { _id: f, title: f, fecha: f, responsableId: v._id, sumados: "[]", avisoNoche: "", avisoManana: "", nota: "" });
    n++;
  }
  if (n) await guardar("TutConfig", { _id: "intIdx", valor: String(idx) });
  return n;
}

/* ---------------- avisos ---------------- */
const WEB = "https://www.habitat-cfm.org";
const DL = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"], MS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const larga = (f: string) => { const d = new Date(f + "T12:00:00Z"); return DL[d.getUTCDay()] + " " + d.getUTCDate() + " de " + MS[d.getUTCMonth()]; };
function htmlDia(nom: string, f: string, manana: boolean) {
  const d = delDia(f), o = d.oracion;
  return marco("Habitat · Intercesión", (manana ? "Mañana" : "Hoy") + " estás a cargo de la intercesión 🙏", `
${p(`Hola ${esc(nom)}! ${manana ? "Mañana, " + esc(larga(f)) + "," : "Hoy"} sos quien sostiene en oración a Habitat. El foco del día es <b>${esc(d.foco)}</b>.`)}
<p style="font:italic 17px/1.6 Georgia;border-left:3px solid #b8904f;padding-left:14px;margin:16px 0">«${esc(d.verso.texto)}» ${esc(d.verso.ref)} (NTV)</p>
<p style="font:700 13px Arial;letter-spacing:.12em;color:#b8904f;text-transform:uppercase;margin:18px 0 6px">Oración guiada</p>
<ol style="font:16px/1.7 Arial;margin:0 0 12px"><li><b>Adoración:</b> ${esc(o.adoracion)}</li><li><b>Gratitud:</b> ${esc(o.gratitud)}</li><li><b>Intercesión:</b> ${esc(o.intercesion)}</li><li><b>Entrega:</b> ${esc(o.entrega)}</li></ol>
${p("En la página también están los pedidos de oración del equipo y de los profes.")}
<p style="margin:18px 0"><a href="${WEB}/intercesion.html" style="background:#10251d;color:#fbf8f2;font:700 15px Arial;padding:12px 20px;border-radius:999px;text-decoration:none">Abrir la intercesión de ${manana ? "mañana" : "hoy"}</a></p>
<p style="font:12px Arial;color:#8a948f">Texto bíblico: ${esc(NTV)}</p>`);
}

// cuando: "noche" (avisa al de mañana) o "manana" (avisa al de hoy).
export async function oracionAviso(cuando: "noche" | "manana", hoy: string, dry: boolean, remitente: string) {
  await asegurarTurnos(45).catch(() => 0);
  const f = cuando === "noche" ? DIA(hoy, 1) : hoy, campo = cuando === "noche" ? "avisoNoche" : "avisoManana";
  const t = (await q("IntTurnos").eq("_id", f).limit(1).find()).items[0] as Turno | undefined;
  const V = Object.fromEntries((await todos<Vol>("VolVoluntarios")).map((v) => [v._id, v]));
  const out: Record<string, unknown> = {};
  if (t && !(t as Record<string, string>)[campo]) {
    const v = V[t.responsableId];
    if (v && v.email && !dry) {
      const r = await mandar(String(v.email).split(/[,;\s]+/)[0], (cuando === "noche" ? "Mañana" : "Hoy") + " estás a cargo de la intercesión: " + delDia(f).foco, htmlDia(String(v.title || "").split(/\s+/)[0], f, cuando === "noche"), remitente);
      if (r.ok) await guardar("IntTurnos", { ...t, [campo]: hoy });
      out.turno = { v: v.title, ok: r.ok };
    } else out.turno = { v: v && v.title, dry, sinEmail: !(v && v.email) };
  }
  return out;
}

// Lo que un profe pide en su reflexión es solo para la dirección: se lee de ahí cada vez, sin copiarlo a la lista del equipo.
// Así, si el profe lo corrige o lo borra, cambia también acá. En IntPedidos queda, como mucho, si ya fue respondido.
export const deProfe = (id: unknown) => String(id || "").startsWith("refl-");
export async function pedidosDeProfes(guardados: Record<string, unknown>[]) {
  const [R, P] = await Promise.all([todos<{ _id: string; profeId?: string; fecha?: string; oracion?: string }>("ProfReflexion"), todos<{ _id: string; title?: string }>("Profes")]);
  const NP = Object.fromEntries(P.map((x) => [x._id, x.title])), ya = new Map(guardados.map((x) => [x._id, x]));
  return R.filter((r) => String(r.oracion || "").trim().length >= 4).map((r) => {
    const _id = "refl-" + r._id.replace(/[^a-zA-Z0-9-]+/g, "-"), g = ya.get(_id);
    return { _id, title: "Profe " + String(NP[r.profeId || ""] || "").split(/\s+/)[0], texto: String(r.oracion).trim().slice(0, 1000), fecha: r.fecha || hoyAR(), estado: String((g && g.estado) || "Activo"), fuente: "Reflexión de un profe · solo dirección", respondida: String((g && g.respondida) || ""), por: "" };
  });
}
