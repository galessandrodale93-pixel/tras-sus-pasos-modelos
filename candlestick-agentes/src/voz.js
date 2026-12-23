// Mensajes de voz del agente: con una voz de las incluidas o con la voz que el cliente ya tenga en ElevenLabs.
import { js } from "./comun.js";
import { conector, pide9 } from "./conectores.js";
const falla = (m, c = 400) => Object.assign(new Error(m), { wa: c });
export const VOCES = { celeste: "Celeste", estrella: "Estrella", selena: "Selena", diana: "Diana", carina: "Carina", aquila: "Aquila", javier: "Javier", nestor: "Néstor", sirio: "Sirio", alvaro: "Álvaro" };
// Lo escrito y lo hablado no son iguales: sin asteriscos ni emojis, y los precios dichos como se dicen.
export const dicho = (t) => String(t || "").replace(/https?:\/\/\S+/g, "").replace(/[*_~`]/g, "").replace(/(?:US\$|USD)\s?([\d.,]+)/g, "$1 dólares").replace(/\$\s?([\d.,]*\d)/g, "$1 pesos").replace(/(\d)\s?%/g, "$1 por ciento").replace(/(\d{1,2})(?::00)?\s?h\b/g, "$1 horas").replace(/\p{Extended_Pictographic}|\uFE0F/gu, "").replace(/\s+/g, " ").trim();
export const sirveVoz = (t) => { const s = String(t || ""); return s.length > 1 && s.length <= 700 && !/https?:|www\.|@\w/.test(s) && s.split("\n").filter((l) => /^\s*(-|•|\d+[.)])/.test(l)).length < 3; };
const ogg = (u) => u.length > 100 && u[0] === 79 && u[1] === 103 && u[2] === 103 && u[3] === 83;
export async function habla(env, M, v, texto) {
  const text = dicho(texto); if (!text) throw falla("vacio"); let u;
  if (v.de === "eleven") {
    const { s } = await conector(env, M, "eleven"); const r = await fetch((env.PRUEBA && env.AFUERA ? env.AFUERA + "/" : "https://") + `api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(v.id)}?output_format=opus_48000_64`, { method: "POST", signal: AbortSignal.timeout(30000), headers: { "xi-api-key": s.t, "Content-Type": "application/json" }, body: JSON.stringify({ text, model_id: "eleven_multilingual_v2" }) });
    if (!r.ok) throw falla(r.status === 401 ? "cnx_permiso" : "voz", 502); u = new Uint8Array(await r.arrayBuffer());
  } else {
    if (!VOCES[v.id]) throw falla("voz"); if (!env.AI) throw falla("voz", 503);
    const r = await Promise.race([env.AI.run("@cf/deepgram/aura-2-es", { text, speaker: v.id, encoding: "opus", container: "ogg" }, { returnRawResponse: true }), new Promise((_, n) => setTimeout(() => n(falla("voz", 504)), 25000))]); u = new Uint8Array(await new Response(r instanceof Response ? r.body : r).arrayBuffer());
  }
  if (!ogg(u) || u.length > 5e6) throw falla("voz", 502); return { bytes: u, mime: "audio/ogg", nombre: "audio.ogg" };
}
export async function voces(env, M) { const l = Object.entries(VOCES).map(([id, n]) => ({ de: "cf", id, n })); if (!js((await M({ op: "lee", k: "conx:eleven" })).v, null)) return { l }; try { const { s } = await conector(env, M, "eleven"), j = await pide9(env, "https://api.elevenlabs.io/v1/voices", { h: { "xi-api-key": s.t } }); return { l: [...(j.voices || []).slice(0, 80).map((v) => ({ de: "eleven", id: v.voice_id, n: String(v.name || "").slice(0, 60), propia: /cloned|professional/.test(v.category || "") })).sort((a, b) => b.propia - a.propia), ...l], eleven: 1 }; } catch (e) { return { l, eleven: 1, mal: e.message }; } }
