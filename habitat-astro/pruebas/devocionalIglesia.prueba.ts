import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { vacia, DB as D0 } from "./wix.js";
import { DELETE, GET, POST } from "../src/pages/api/devocional-iglesia";
import { GET as VER } from "../src/pages/d/[id]";

const DB = D0 as Record<string, any>;
beforeEach(() => { vacia({}); globalThis.fetch = (async (_u: unknown, o: any) => { const t = o?.headers?.authorization; return ["s1", "s2"].includes(t) ? Response.json({ member: { id: t } }) : new Response("", { status: 401 }); }) as typeof fetch; });
const va = async (f: any, m: string, t: string, b?: unknown) => { const r = (await f({ request: new Request("https://h/", { method: m, headers: t ? { "x-habitat-auth": t } : {}, body: b ? JSON.stringify(b) : undefined }) })) as Response; return { s: r.status, j: (await r.json()) as any }; };
const ver = async (id: string) => { const r = (await (VER as any)({ params: { id } })) as Response; return { s: r.status, h: await r.text(), c: r.headers }; };
const dia = (d: string) => ({ d, t: "Quedarse cerca", r: "Juan 15:4", v: "Permanezcan en mí, y yo en ustedes.", x: "Primera línea.\n\nOtra <script>alert(1)</script>", q: "¿Qué te cuesta?", s: "" });
const D = { iglesia: "Iglesia del Encuentro", lugar: "Av. San Martín 123, Rosario", reunion: "Domingos, 10 h", contacto: "@encuentro", color: "azul", logo: "javascript:alert(1)", titulo: "Permanecer \"cerca\"", pasaje: "Juan 15:1-8", dias: ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"].map(dia) };

test("publica con código corto, y la página es solo de esa iglesia", async () => {
  const r = await va(POST, "POST", "s1", D); assert.equal(r.s, 200); assert.match(r.j.id, /^[a-z0-9]{9}$/);
  const p = await ver(r.j.id); assert.equal(p.s, 200); assert.match(p.c.get("x-robots-tag")!, /noindex/);
  assert.ok(p.h.includes("Iglesia del Encuentro") && p.h.includes("Devocional de 5 días") && p.h.includes("Domingos, 10 h"));
  assert.ok(!/habitat|preacheroom|heaven rooms|everoom/i.test(p.h)); assert.ok(!p.h.includes("javascript:") && !p.h.includes("<script>alert")); assert.ok(p.h.includes("&quot;cerca&quot;"));
  if (process.env.MUESTRA) writeFileSync(process.env.MUESTRA, p.h);
});
test("al cambiarlo queda el mismo link, y nadie toca lo de otro", async () => {
  const { id } = (await va(POST, "POST", "s1", D)).j; assert.equal((await va(POST, "POST", "s1", { ...D, id, titulo: "Otro" })).j.id, id); assert.equal(DB.DevocionalesIglesia.length, 1);
  const o = (await va(POST, "POST", "s2", { ...D, id, iglesia: "Ajena" })).j.id; assert.notEqual(o, id); assert.ok((await ver(id)).h.includes("Iglesia del Encuentro"));
  await va(DELETE, "DELETE", "s2", { id }); assert.equal((await ver(id)).s, 200); await va(DELETE, "DELETE", "s1", { id }); assert.equal((await ver(id)).s, 404);
});
test("sin sesión o sin datos no publica", async () => {
  assert.equal((await va(POST, "POST", "", D)).s, 401); assert.equal((await va(POST, "POST", "s1", { ...D, iglesia: " " })).s, 400); assert.equal((await va(POST, "POST", "s1", { ...D, dias: [] })).s, 400); assert.equal((await va(GET, "GET", "")).s, 401);
  assert.equal((await va(GET, "GET", "s1")).j.iglesia, null); await va(POST, "POST", "s1", D); assert.equal((await va(GET, "GET", "s1")).j.iglesia.iglesia, "Iglesia del Encuentro"); assert.equal((await ver("../../x")).s, 404);
});
test("armado de cero: 21 días con fotos y oración, y la página sigue siendo solo de esa iglesia", async () => {
  const F = { ...D, pasaje: "", dias: Array.from({ length: 21 }, (_, i) => ({ ...dia("Día " + (i + 1)), o: "Señor, gracias <b>por hoy</b>. Amén.", im: i })) }, { j } = await va(POST, "POST", "s1", F), p = await ver(j.id);
  assert.equal(p.s, 200); assert.equal(p.h.match(/<section /g)!.length, 21); assert.ok(p.h.includes('src="/armar/f/20.webp"') && p.h.includes("Para orar") && p.h.includes("Día 21 de 21") && p.h.includes("Domingos, 10 h") && p.h.includes("Av. San Martín 123"));
  assert.ok(!/habitat|preacheroom|heaven rooms|everoom/i.test(p.h)); assert.ok(!p.h.includes("javascript:") && !p.h.includes("<script>alert") && !p.h.includes("<b>por hoy")); assert.ok(p.h.includes("&quot;cerca&quot;"));
  // una imagen que no existe cae en la página de siempre
  const o = (await va(POST, "POST", "s1", { ...D, dias: [{ ...dia("Día 1"), im: 99 }] })).j.id; assert.ok((await ver(o)).h.includes("Ya lo medité"));
});
test("el devocional que sale de la prédica conserva su página", async () => {
  const { id } = (await va(POST, "POST", "s1", D)).j, h = (await ver(id)).h; assert.ok(h.includes("Ya lo medité") && h.includes("<nav aria-label=\"Días\">") && !h.includes("/armar/"));
});
