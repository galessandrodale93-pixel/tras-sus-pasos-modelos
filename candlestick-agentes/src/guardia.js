// La guardia: quién golpea la puerta. Frena robots, IA que navegan solas y copias masivas, y anota los aparatos nuevos.
import { panelDatos } from "./datos.js";
import { caja, huella } from "./whatsapp.js";
// Programas que navegan solos y rastreadores de IA que se identifican. Los que se disfrazan caen por lo que hacen, más abajo.
const ROBOT = /headless|phantom|puppeteer|playwright|selenium|webdriver|python|curl\/|wget|scrapy|httpx|aiohttp|node-fetch|axios|go-http|java\/|okhttp|libwww|gptbot|chatgpt|oai-searchbot|openai|claudebot|claude-|anthropic|perplexity|google-extended|gemini|bytespider|ccbot|cohere|meta-external|amazonbot|applebot-extended|diffbot|crawler|spider|(?<!cu)bot\b/i;
export const esRobot = (req) => { const u = req.headers.get("User-Agent") || ""; return u.length < 20 || ROBOT.test(u); };
const aparato = (req) => { const u = req.headers.get("User-Agent") || "", n = /Edg\//.test(u) ? "Edge" : /OPR\//.test(u) ? "Opera" : /Firefox\//.test(u) ? "Firefox" : /CriOS|Chrome\//.test(u) ? "Chrome" : /Safari\//.test(u) ? "Safari" : "otro navegador", s = /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) ? "iPad" : /Android/.test(u) ? "Android" : /Windows/.test(u) ? "Windows" : /Mac OS/.test(u) ? "Mac" : "otro sistema", p = req.headers.get("CF-IPCountry") || ""; return { h: n + "|" + s + "|" + p, donde: `${n} en ${s}${p && p !== "XX" ? ", desde " + p : ""}` }; };
const vistos = new Map();
export async function anotaIngreso(env, req, mid, nombre) {
  const a = aparato(req), k = mid + a.h; if (!mid || vistos.has(k)) return; if (vistos.size > 500) vistos.clear(); vistos.set(k, 1);
  try { await panelDatos(env)({ op: "entro", mid, h: a.h, donde: a.donde, nombre }); } catch (e) { vistos.delete(k); console.error("ingreso", e.message); }
}
// Lo que trae datos de una conversación. Una persona atendiendo no llega nunca a estos números.
const ABRE = /^\/wa\/(chat|analizar|shopify-pedidos)$/, MIRA = /^\/wa\/(bandeja|chats)$/;
export async function vigila(env, ruta, req, b, P) {
  const ya = ruta === "/wa/descargo" && b?.que === "robot" && !P.dir;
  if (!ya && !ABRE.test(ruta) && (P.dir || !MIRA.test(ruta))) return true;
  const que = !ABRE.test(ruta) ? "" : req.method === "GET" ? new URL(req.url).searchParams.get("tel") : b?.tel, nombre = P.dir ? "un director" : P.n + (P.espN ? " (" + P.espN + ")" : "");
  const r = await panelDatos(env)({ op: "mira", ya, k: P.dir ? "dir:" + (P.mid || "") : (P.esp || "") + ":" + P.id, que: que ? (await huella(String(que))).slice(0, 24) : "", corto: P.dir ? 150 : 60, largo: P.dir ? 500 : 250, nombre }).catch((e) => { console.error("vigila", e.message); return { ok: 1 }; });
  if (r.nuevo) await caja(env)({ op: "alerta", texto: "Frené la cuenta de " + nombre + (ya ? ": una IA o un programa estaba manejando su pantalla." : ": abría chats como un robot.") }).catch((e) => console.error("alerta", e.message));
  return !r.freno;
}
