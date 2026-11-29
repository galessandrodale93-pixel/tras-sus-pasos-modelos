// Cumpleaños de alumnos y equipo (voluntarios, tutores, profes y músicos de Zarza).
// Cada persona carga su día en «Mi perfil» (o la dirección lo carga en Organización → Cumpleaños).
// Todos los días, el disparador de /api/avisos manda el saludo a quien cumple y avisa a la dirección.
// Colección «Cumples»: _id = c-<email>, title, email, apodo, dia (MM-DD), anio (opcional), enviado (último año saludado), por.
import { q, todos, guardar, mandar, marco, p, slug } from "./sem";
import { esc } from "./vol";

export type Cumple = { _id: string; title?: string; email?: string; apodo?: string; dia?: string; anio?: number; enviado?: string; por?: string };
type Persona = { _id: string; title?: string; email?: string; activo?: boolean | string; rol?: string };

const WEB = "https://www.habitat-cfm.org";
export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MAXD = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const idCumple = (email: string) => "c-" + slug(String(email).toLowerCase());
export const diaTexto = (d: string) => (/^\d\d-\d\d$/.test(d) ? +d.slice(3) + " de " + MESES[+d.slice(0, 2) - 1] : "");
export function diaValido(mes: unknown, dia: unknown) {
  const m = Number(mes), d = Number(dia);
  if (!Number.isInteger(m) || !Number.isInteger(d) || m < 1 || m > 12 || d < 1 || d > MAXD[m - 1]) return "";
  return String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
}
const mails = (e: unknown) => String(e || "").toLowerCase().split(/[,;\s]+/).filter((x) => x.includes("@"));
const primer = (t: unknown) => String(t || "").trim().split(/\s+/)[0] || "";

// Quiénes forman el equipo (sirven en Habitat) y quiénes son alumnos, por email.
export async function quienes() {
  const [vol, tut, pro, mus, alu] = await Promise.all([
    todos<Persona>("VolVoluntarios"), todos<Persona>("TutTutores"), todos<Persona>("Profes").catch(() => [] as Persona[]),
    todos<Persona>("ZarMusicos").catch(() => [] as Persona[]), todos<Persona & { carreras?: string }>("TutAlumnos"),
  ]);
  const P: Record<string, { email: string; title: string; roles: string[]; equipo: boolean; alumno: boolean }> = {};
  const add = (L: Persona[], rol: (x: Persona) => string, equipo: boolean, ok: (x: Persona) => boolean) => L.filter(ok).forEach((x) => mails(x.email).slice(0, 1).forEach((e) => {
    const it = (P[e] = P[e] || { email: e, title: String(x.title || ""), roles: [], equipo: false, alumno: false });
    if (!it.title && x.title) it.title = String(x.title);
    const r = rol(x); if (r && !it.roles.includes(r)) it.roles.push(r);
    if (equipo) it.equipo = true; else it.alumno = true;
  }));
  add(tut, (x) => (x.rol === "director" ? "Dirección" : "Tutor"), true, () => true);
  add(vol, () => "Voluntario", true, (x) => x.activo !== false);
  add(pro, () => "Profe", true, (x) => x.activo !== "no");
  add(mus, () => "Músico de Zarza", true, (x) => x.activo !== "no");
  add(alu, (x) => "Alumno" + ((x as { carreras?: string }).carreras ? " · " + (x as { carreras?: string }).carreras : ""), false, (x) => x.activo !== false);
  const directores = tut.filter((x) => x.rol === "director").map((x) => ({ email: mails(x.email)[0] || "", title: String(x.title || "") })).filter((x) => x.email);
  return { personas: P, directores };
}

/* ---------------- mails ---------------- */
const verso = (t: string, ref: string) => `<p style="font:italic 17px/1.6 Georgia;border-left:3px solid #b8904f;padding-left:14px;margin:18px 0">${t}<br><span style="font:600 13px Arial;font-style:normal;color:#b8904f">${ref}</span></p>`;
const firma = p("Con mucho cariño,<br><b>Gui, Agus, Dai y todo el equipo de Habitat</b>");
const pie = `<a href="${WEB}/campus.html" style="color:#b8904f">habitat-cfm.org/campus</a>`;
// Textos bíblicos: Nueva Traducción Viviente (NTV).
const NUM6 = "Que el SEÑOR te bendiga y te proteja. Que el SEÑOR sonría sobre ti y sea compasivo contigo. Que el SEÑOR te muestre su favor y te dé su paz.";

export function htmlEquipo(n: string) {
  const N = esc(n);
  return marco("Habitat · Equipo", `¡Feliz cumple, ${N}! 🎉`, `
${p(`Hola ${N}! Hoy celebramos tu vida y queremos que sepas cuánto te queremos y te valoramos.`)}
${p("Gracias por tu servicio en Habitat. Cada cosa que hacés, lo que se ve y lo que queda escondido, es una semilla en la vida de muchos. Dios ve tu entrega, y nosotros también.")}
${verso("Pues Dios no es injusto. No olvidará con cuánto esfuerzo han trabajado para él y cómo han demostrado su amor por él sirviendo a otros creyentes como todavía lo hacen.", "Hebreos 6:10 (NTV)")}
<p style="font:600 12px Arial;letter-spacing:.14em;color:#b8904f;text-transform:uppercase;margin:22px 0 8px">Una oración del equipo por vos</p>
${p(`Padre, hoy te damos gracias por la vida de ${N}. Gracias por su corazón, por su entrega y por todo lo que pusiste en su vida para bendecir a otros. Te pedimos que este nuevo año esté lleno de Tu presencia: llenalo de Tu gozo, renová sus fuerzas y cuidá su salud, su familia y sus caminos. Que cada sueño que sembraste en su corazón se cumpla en Tu tiempo, y que te conozca cada día más. Bendecí a ${N} con la misma generosidad con la que bendice a tantos en Habitat. En el nombre de Jesús, amén.`)}
${verso(NUM6, "Números 6:24-26 (NTV)")}
${p("Que pases un día hermoso, con el amor de los tuyos bien cerca. ¡Te abrazamos fuerte!")}
${firma}`, pie);
}

export function htmlAlumno(n: string) {
  const N = esc(n);
  return marco("Habitat · Campus", `¡Feliz cumple, ${N}! 🎉`, `
${p(`Hola ${N}! Hoy en Habitat celebramos tu vida y damos gracias a Dios por vos.`)}
${p("Es una alegría caminar juntos en este tiempo de formación. Oramos para que este nuevo año sea un año de crecer en intimidad con Jesús, de ver Su fidelidad en cada detalle y de descubrir con más claridad el propósito que tiene para tu vida.")}
${verso("Pues yo sé los planes que tengo para ustedes —dice el SEÑOR—. Son planes para lo bueno y no para lo malo, para darles un futuro y una esperanza.", "Jeremías 29:11 (NTV)")}
${verso(NUM6, "Números 6:24-26 (NTV)")}
${p("Que pases un día hermoso. ¡Un abrazo grande!")}
${firma}`, pie);
}

function htmlDireccion(L: { nombre: string; equipo: boolean; roles: string[]; enviado: boolean }[]) {
  return marco("Habitat · Cumpleaños", L.length === 1 ? `Hoy cumple ${esc(L[0].nombre)} 🎂` : "Hoy hay cumpleaños 🎂", `
${p("Hoy cumple:")}
<ul style="font:16px/1.7 Arial;margin:0 0 12px">${L.map((x) => `<li><b>${esc(x.nombre)}</b>${x.roles.length ? " · " + esc(x.roles.join(", ")) : ""}${x.enviado ? "" : " · <i>no le pudimos mandar el mail</i>"}</li>`).join("")}</ul>
${p("Ya le llegó un mail de Habitat con un saludo" + (L.some((x) => x.equipo) ? " y, a quienes sirven en el equipo, una oración por su vida." : ".") + " Si podés, mandale también un mensaje personal. 🙌🏽")}
${p(`<a href="${WEB}/organizacion.html#cumples" style="color:#b8904f">Ver todos los cumpleaños</a>`)}`, pie);
}

// Diario: saludo a quien cumple hoy (una vez por año) y aviso a la dirección.
export async function cumpleDiario(hoy: string, dry: boolean, remitente: string) {
  const dia = hoy.slice(5), anio = hoy.slice(0, 4);
  const L = ((await q("Cumples").eq("dia", dia).limit(200).find()).items as Cumple[]).filter((c) => c.email && c.enviado !== anio);
  if (!L.length) return { hoy: 0 };
  const { personas, directores } = await quienes();
  const out: { nombre: string; equipo: boolean; roles: string[]; enviado: boolean; status?: number }[] = [];
  for (const c of L) {
    const per = personas[String(c.email).toLowerCase()];
    const equipo = !!per && per.equipo;
    const nombre = c.apodo || primer(c.title || (per && per.title)) || "";
    const roles = per ? per.roles : [];
    if (dry) { out.push({ nombre, equipo, roles, enviado: true }); continue; }
    const r = await mandar(String(c.email), "¡Feliz cumple, " + nombre + "! 🎉", equipo ? htmlEquipo(nombre) : htmlAlumno(nombre), remitente, "Habitat CFM");
    if (r.ok) await guardar("Cumples", { ...c, enviado: anio } as unknown as Record<string, unknown>);
    out.push({ nombre: c.title || nombre, equipo, roles, enviado: r.ok, status: r.status });
  }
  if (!dry) for (const d of directores) await mandar(d.email, out.length === 1 ? "Hoy cumple " + out[0].nombre + " 🎂" : "Hoy hay " + out.length + " cumpleaños 🎂", htmlDireccion(out), remitente, "Habitat CFM");
  return { hoy: out.length, saludos: out.map((x) => ({ nombre: x.nombre, equipo: x.equipo, status: x.status })) };
}
