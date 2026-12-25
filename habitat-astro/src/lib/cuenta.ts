// Quién es la persona conectada, para dar permisos del equipo.
// Dos reglas de seguridad que valen para todos los paneles:
// 1. El correo de la cuenta tiene que estar verificado en Wix: sin eso, alguien podría registrarse con el correo de otra persona.
// 2. El correo se compara entero. «contains» de Wix acepta pedazos (ana@x.com aparece dentro de mariana@x.com): sirve para buscar, nunca para decidir.
import { auth } from "@wix/essentials";
import { items } from "@wix/data";

const q = auth.elevate(items.query);
type Socio = { loginEmail?: string; loginEmailVerified?: boolean } | null | undefined;

export const correos = (v: unknown) => String(v || "").toLowerCase().split(/[,;\s]+/).filter(Boolean);
export const esSuyo = (guardado: unknown, email: string) => !!email && correos(guardado).includes(email.toLowerCase());
export const sinVerificar = (m: Socio) => !!m && m.loginEmailVerified === false;
/** El correo con el que se dan permisos del equipo: vacío si la cuenta todavía no lo verificó. */
export const correoEquipo = (m: Socio) => (!m || sinVerificar(m) ? "" : String(m.loginEmail || "").toLowerCase());

/** El registro cuyo campo «email» (puede tener varios, separados por coma o espacio) contiene ese correo entero. */
export async function deCorreo<T>(col: string, email: string): Promise<T | undefined> {
  if (!email) return undefined;
  const r = await q(col).contains("email", email).limit(100).find();
  return (r.items as { email?: string }[]).find((x) => esSuyo(x.email, email)) as T | undefined;
}

/** ¿Ese correo figura en alguna lista del equipo? Se usa solo con cuentas sin verificar, para no dejarlas pasar por alguien del equipo. */
export async function figuraEnEquipo(email: string) {
  const L = await Promise.all(["TutTutores", "VolVoluntarios", "Profes", "ZarMusicos", "EqFin"].map((c) => deCorreo(c, email)));
  return L.some(Boolean);
}
