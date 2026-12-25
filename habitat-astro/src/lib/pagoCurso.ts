// Pagar un curso online con la página propia (pagar.html): arma el pago en Mercado Pago y, cuando se acredita, habilita el curso y manda los mails.
import { mandar, marco, p, q } from "./sem";
import { esc } from "./vol";
import { alcanza, cursoDe, inscribir, leerRef, refCurso, type Curso } from "./cursoAlta";

const WEB = "https://www.habitat-cfm.org", EQUIPO = "info@habitat-cfm.org";
export type Socio = { id: string; email: string; nombre: string };
export const MEDIOS = ["cuenta", "credito", "debito"];
const pesos = (n: number) => "$" + Math.round(n).toLocaleString("es-AR");

// medio elegido en la página: deja en Mercado Pago solo lo que corresponde (con «cuenta» se ve todo)
const SACA: Record<string, string[]> = { credito: ["debit_card", "prepaid_card", "ticket", "atm"], debito: ["credit_card", "ticket", "atm"], cuenta: ["ticket", "atm"] };

export function cuerpoPreferencia(c: Curso, s: Socio, medio: string) {
  const v = `${WEB}/pagar.html?p=${c.id}&vuelta=`;
  return {
    items: [{ id: "curso-" + c.id, title: `Curso «${c.titulo}» · Habitat`, description: "Curso online de Habitat CFM", category_id: "learnings", quantity: 1, unit_price: c.precio, currency_id: "ARS" }],
    payer: s.email ? { email: s.email } : undefined,
    external_reference: refCurso(c.id, s.id, c.precio),
    metadata: { curso: c.titulo, email: s.email, nombre: s.nombre },
    payment_methods: { excluded_payment_types: (SACA[medio] || SACA.cuenta).map((id) => ({ id })) },
    back_urls: { success: v + "ok", pending: v + "pendiente", failure: v + "no" },
    auto_return: "approved",
    notification_url: `${WEB}/api/mp`,
    statement_descriptor: "HABITAT CFM",
  };
}
export async function preferenciaCurso(tk: string, c: Curso, s: Socio, medio: string) {
  if (!tk) throw new Error("Falta la clave de Mercado Pago.");
  const r = await fetch("https://api.mercadopago.com/checkout/preferences", { method: "POST", headers: { authorization: "Bearer " + tk, "content-type": "application/json" }, body: JSON.stringify(cuerpoPreferencia(c, s, medio)) });
  const j = (await r.json().catch(() => ({}))) as { init_point?: string };
  if (!r.ok || !j.init_point) { console.error("mp curso", r.status, JSON.stringify(j).slice(0, 300)); throw new Error("Mercado Pago no respondió. Probá de nuevo en un ratito."); }
  return String(j.init_point);
}

export function mailAlumno(nombre: string, titulo: string, programa: string, precio: number) {
  const n = esc(String(nombre || "").trim().split(/\s+/)[0] || "");
  return marco("Habitat · Cursos online", "Tu curso ya está abierto 🙌🏽", [
    p(`¡Hola${n ? " " + n : ""}! Recibimos tu pago de <b>${pesos(precio)}</b> y ya tenés <b>${esc(titulo)}</b> en tu Campus.`),
    p("Podés empezar hoy mismo, desde el celular o la compu, y avanzar a tu ritmo."),
    `<p style="margin:20px 0"><a href="${WEB}/clase.html?p=${programa}" style="background:#10251d;color:#fbf8f2;font:700 15px Arial;padding:13px 22px;border-radius:999px;text-decoration:none">Empezar la primera clase</a></p>`,
    p("Si algo no te abre, respondé este mail y lo vemos juntos."),
  ].join(""), `<a href="${WEB}/campus.html" style="color:#b8904f">habitat-cfm.org/campus</a>`);
}
async function remitente() {
  const r = (await q("TutConfig").eq("_id", "remitente").limit(1).find()).items[0] as { valor?: string } | undefined;
  return (r && r.valor) || EQUIPO;
}

// deno-lint-ignore no-explicit-any
type Pago = any;
// Un pago aprobado de un curso → alta del alumno. Devuelve qué pasó, para anotarlo en el ingreso y no repetir.
export async function altaPorPago(pg: Pago): Promise<"" | "inscripto" | "avisado"> {
  const r = leerRef(pg && pg.external_reference);
  if (!r || !alcanza(pg)) return "";
  const m = pg.metadata || {}, curso = String(m.curso || (await cursoDe(r.programa).catch(() => null))?.titulo || "tu curso"), email = String(m.email || ""), nombre = String(m.nombre || "");
  try {
    const que = await inscribir(r.programa, r.socio);
    if (que === "nuevo" && email) await mandar(email, "Tu curso ya está abierto: " + curso, mailAlumno(nombre, curso, r.programa, r.precio), await remitente(), "Habitat CFM · Cursos").catch((e) => console.error("mail curso", e));
    return "inscripto";
  } catch (e) {
    console.error("alta curso", e);
    const cuerpo = p(`<b>${esc(nombre || email || "Un alumno")}</b> pagó <b>${esc(curso)}</b> (${pesos(r.precio)}) y la web no pudo habilitárselo sola.`) + p(`Cuenta: ${esc(email)}<br>Pago de Mercado Pago n.º ${esc(String(pg.id))}`) + p("Agregalo a mano desde Wix, en Programas online.");
    const ok = await mandar(EQUIPO, "Habilitar un curso a mano: " + curso, marco("Habitat · Cursos online", "Hay un curso pago para habilitar", cuerpo), await remitente(), "Habitat CFM · Cursos").then((x) => x.ok, () => false);
    return ok ? "avisado" : "";
  }
}
