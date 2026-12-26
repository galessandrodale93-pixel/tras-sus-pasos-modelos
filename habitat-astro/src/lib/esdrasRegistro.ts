// Las preguntas a Esdras, sin nombre: sirven para ver qué busca la gente y qué falta en la biblioteca. Colección «EsdrasPreguntas» (solo administrador).
// Se guarda la pregunta, el comienzo de la respuesta y el día. Nunca la cuenta, la conexión, el aparato ni la hora. La página avisa y deja elegir que no se guarden.
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { q as busca, hoyAR } from "./sem";

const saca = auth.elevate(items.remove), mete = auth.elevate(items.insert);
const COL = "EsdrasPreguntas";
export const DIAS = 90;

/** Tacha mails, enlaces, usuarios de redes y números largos (teléfonos, documentos, cuentas). */
export const tachar = (t: string) => t
  .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[mail]")
  .replace(/(?:https?:\/\/|www\.)\S+/gi, "[enlace]")
  .replace(/(^|\s)@[\w.]{3,}/g, "$1[usuario]")
  .replace(/\+?\d(?:[\s().-]*\d){6,}/g, "[número]");

const llano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// lo muy íntimo o de urgencia no se guarda
const INTIMO = /suicid|matarme|quitarme la vida|no quiero vivir|quiero morir|cortarme|lastimarme|abus|viol(o|aron|ada|ado|acion|encia)\b|me peg(a|o|aba|an)\b|abort|mi (espos|marido|mujer|novi|mama|papa|jef)|tengo (cancer|depresion|ansiedad|vih|sida)|me diagnostic|diagnostico|soy (gay|lesbiana|bisexual|trans|homosexual)|pornogr|masturb|adicc|adict|me llamo|mi nombre es/;
export const seGuarda = (t: string) => !INTIMO.test(llano(t));

/** Guarda sin hacer esperar: si tarda o falla, la respuesta sale igual. */
export async function anotar(pregunta: string, respuesta: string, seguida: boolean) {
  if (!seGuarda(pregunta)) return;
  const tarea = (async () => {
    await mete(COL, { title: tachar(pregunta).slice(0, 500), respuesta: tachar(respuesta).slice(0, 700), fecha: hoyAR(), seguida });
    if (Math.random() < 0.3) await vencidas();
  })().catch((e) => console.error("esdras registro", String((e as Error)?.message || "").slice(0, 120)));
  await Promise.race([tarea, new Promise((ok) => setTimeout(ok, 1500))]);
}
export async function vencidas(hoy = hoyAR()) {
  const tope = new Date(Date.parse(hoy + "T12:00:00Z") - DIAS * 864e5).toISOString().slice(0, 10);
  const L = (await busca(COL).lt("fecha", tope).limit(50).find()).items as { _id: string }[];
  for (const x of L) await saca(COL, x._id);
  return L.length;
}
