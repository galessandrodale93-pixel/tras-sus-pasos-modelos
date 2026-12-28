import { test } from "node:test";
import assert from "node:assert/strict";
import { vacia } from "./wix.js";
import { claseMail, enviarTransmision } from "../src/lib/correo";
const G = globalThis as Record<string, any>, llave = "a".repeat(32);
const manda = (asunto: string) => enviarTransmision({ emailTransmission: { emailSubject: asunto, emailHtmlContent: "hola", toRecipients: [{ emailAddress: "ana@mail.com" }] } });

test("cada mail se reconoce por su asunto", () => {
  for (const [a, b] of [["¡Feliz cumple, Ana! 🎉", "Cumpleaños"], ["Tu cuota de marzo en Habitat", "Cuotas y comprobantes"], ["Comprobante de cuota: Ana", "Cuotas y comprobantes"], ["Material de la clase del sábado", "Material de las clases"], ["Tu servicio en Habitat esta semana: sábado", "Intercesión y servicio"], ["Hoy estás a cargo de la intercesión: familias", "Intercesión y servicio"], ["Te faltan alumnos por marcar en la lista del sábado", "Asistencia"], ["Tu videollamada con Habitat 🙌🏽", "Bienvenida al inscribirse"], ["Recibimos tu inscripción 🙌🏽", "Bienvenida al inscribirse"], ["Clase editada para aprobar: Rut", "Edición de clases"], ["Cualquier otra cosa", "Otros avisos"]]) assert.equal(claseMail(a), b, a);
});
test("el aviso al tablero lleva la clase y la dirección, nunca el asunto, y si el tablero falla el mail sale igual", async () => {
  const V: any[] = []; let cae = false; vacia({ TutConfig: [{ _id: "glowAviso", valor: llave }] }); G.RED9 = async () => new Response("{}", { status: 200 });
  globalThis.fetch = (async (u: any, o: any) => { if (cae) throw new Error("caído"); V.push([String(u), String(o.body)]); return new Response("{}"); }) as typeof fetch;
  assert.equal((await manda("¡Feliz cumple, Ana! 🎉")).status, 200); assert.deepEqual(JSON.parse(V[0][1]), { op: "mail", t: llave, que: "Cumpleaños", ok: true, a: ["ana@mail.com"] }); assert.ok(!/feliz|hola/i.test(V[0][1]));
  G.RED9 = async () => new Response("sin cupo", { status: 429 }); const r = await manda("Tu cuota de marzo"); assert.equal(r.status, 429); assert.equal(await r.text(), "sin cupo"); assert.equal(JSON.parse(V[1][1]).ok, false);
  cae = true; G.RED9 = async () => new Response("{}", { status: 200 }); assert.equal((await manda("Zarza es el jueves")).status, 200); delete G.RED9;
});
