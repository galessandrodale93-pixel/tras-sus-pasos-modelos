// Edición automática de las clases grabadas.
// El programa de la PC de Habitat (tools/edicion-auto) edita cada clase, sube el video a Wix y avisa acá.
// A Cris le llega un mail con el video y un botón "Aprobar y publicar". Al confirmar, el video queda
// en el Campus como material de la clase (igual que cuando se sube a mano desde el panel de Edición).
// La PC se identifica con la clave TutConfig "edAutoKey" (header x-edicion-key).
import type { APIRoute } from "astro";
import { auth, httpClient } from "@wix/essentials";
import { items } from "@wix/data";
import { q, todos, guardar, hoyAR, mandar, marco, p } from "../../lib/sem";
import { esc } from "../../lib/vol";
import { esClase, type Clase } from "../../lib/profe";
import { resumen } from "../../lib/vigia";
import { editores, avisarSubida, type EdVideo } from "../../lib/edicion";

const fetchAuth = auth.elevate(httpClient.fetchWithAuth);
const save = auth.elevate(items.save);
const WEB = "https://www.habitat-cfm.org";
const MAIL_CRIS = "criscastriota95@gmail.com"; // TutConfig "edAutoMail" lo puede cambiar (varios separados por coma)
const CARPETA = "E:\\Audios y Videos Clases\\Para editar";
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const html = (titulo: string, cuerpo: string, status = 200) => new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(titulo)} · Habitat</title></head><body style="margin:0;background:#efe9dd;padding:24px">${marco("Habitat · Edición de videos", esc(titulo), cuerpo, `<a href="${WEB}/edicion.html" style="color:#b8904f">habitat-cfm.org/edicion</a>`)}</body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
const s = (v: unknown, max = 300) => (typeof v === "string" ? v : v == null ? "" : String(v)).trim().slice(0, max);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const fl = (f: string) => { const d = new Date(f + "T12:00:00Z"); return d.getUTCDate() + "/" + (d.getUTCMonth() + 1); };
const sinAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const btn = (href: string, t: string, claro = false) => `<a href="${href}" style="display:inline-block;margin:4px 6px 4px 0;background:${claro ? "#fbf8f2" : "#10251d"};color:${claro ? "#10251d" : "#fbf8f2"};border:1px solid #10251d;font:700 15px Arial;padding:12px 20px;border-radius:999px;text-decoration:none">${t}</a>`;

type Parte = { url: string; titulo?: string; duracion?: number; archivo?: string };
type Auto = { partes: Parte[]; informe?: string; listo?: string; aprobado?: string; aprobadoPor?: string; otras?: string[]; publicadoEn?: string[] };

async function cfg(id: string) { const r = (await q("TutConfig").eq("_id", id).limit(1).find()).items[0] as { valor?: string } | undefined; return (r && r.valor) || ""; }
async function esLaPc(request: Request) { const k = await cfg("edAutoKey"); return !!k && request.headers.get("x-edicion-key") === k; }
// A quién le llegan los mails de la edición automática (Cris).
async function destinatarios() {
  const lista = ((await cfg("edAutoMail")) || MAIL_CRIS).split(/[,;\s]+/).filter((m) => /@/.test(m));
  const { eds } = await editores();
  return lista.map((m) => ({ email: m, nombre: String((eds.find((e) => String(e.email).toLowerCase() === m.toLowerCase()) || {}).title || "Cris").split(/\s+/)[0] }));
}

// Viernes al mediodía: recordatorio para dejar las clases de la semana en la carpeta (una vez por día).
async function recordatorio(dry: boolean) {
  const hoy = hoyAR();
  if ((await cfg("edRecordatorio")) === hoy) return { ok: true, yaEnviado: hoy, enviados: [] };
  const rem = (await cfg("remitente")) || "info@habitat-cfm.org", out = [];
  const cuerpo = (n: string) => `${p(`Hola ${esc(n)}! No te olvides de dejar los videos y el audio de las clases de esta semana para editar:`)}<ul style="font:15px/1.7 Arial"><li><b>Miércoles:</b> Liderazgo</li><li><b>Jueves:</b> Adoración</li></ul>${p(`Carpeta en la compu de Habitat: <b>${esc(CARPETA)}</b>`)}${p("Los videos y el audio, con la carrera en el nombre. Por ejemplo: <i>Video - Vulnerabilidad - Liderazgo - Parte 1</i>. Las diapositivas las tomo de la carpeta <b>Presentaciones</b>.")}${p("Yo la edito y te aviso por mail para que la apruebes. ¡Gracias! 🙌🏽")}`;
  for (const d of await destinatarios()) {
    if (dry) { out.push({ para: d.email, status: 200, dry: true }); continue; }
    const r = await mandar(d.email, "Recordatorio: dejá las clases de esta semana para editar", marco("Habitat · Edición de videos", "Clases de la semana 🎬", cuerpo(d.nombre), `<a href="${WEB}/edicion.html" style="color:#b8904f">habitat-cfm.org/edicion</a>`), rem, "Habitat CFM · Edición de videos", true);
    out.push({ para: d.email, status: r.status });
  }
  if (!dry) await guardar("TutConfig", { _id: "edRecordatorio", title: "Último recordatorio de edición", valor: hoy });
  return { ok: true, enviados: out };
}

async function claseDe(id: string) { return (await q("TutClases").eq("_id", id).limit(1).find()).items[0] as Clase | undefined; }
async function edDe(c: Clase) { const v = (await q("EdVideos").eq("_id", c._id).limit(1).find()).items[0] as EdVideo | undefined; const { _createdDate, _updatedDate, _owner, ...x } = (v || {}) as Record<string, unknown>; return { ...x, _id: c._id, title: c.title, programa: c.programa, fecha: c.fecha, estado: (v && v.estado) || "Para entregar" } as EdVideo; }
const leerAuto = (v: EdVideo): Auto => { try { return JSON.parse(v.auto || "") as Auto; } catch { return { partes: [] }; } };
const hhmm = (seg = 0) => { const m = Math.round(seg / 60); return m >= 60 ? Math.floor(m / 60) + " h " + (m % 60) + " min" : m + " min"; };

// Carreras y escuelas que hay en Wix: las que tienen clases en el calendario (TutClases).
const tit = (c: Clase) => sinAcento(String(c.title || "")).replace(/[^a-z0-9]+/g, " ").trim();
async function programasWix() {
  const L = (await todos<Clase>("TutClases")).filter((c) => esClase(c) && c.programa);
  const progs = [...new Set(L.map((c) => String(c.programa)))].sort((a, b) => a.localeCompare(b, "es"));
  return { L, progs };
}

// Clases con el mismo título en las otras carreras (por ejemplo "Bajo la superficie" se da en Liderazgo y en Adoración).
async function hermanas(c: Clase) {
  const t = tit(c);
  if (!t) return [] as Clase[];
  const { L } = await programasWix(), out: Clase[] = [];
  for (const o of L.filter((o) => o._id !== c._id && o.programa !== c.programa && tit(o) === t))
    if (!out.some((x) => x.programa === o.programa)) out.push(o); // una por carrera
  return out;
}

// Si la clase se volvió a editar antes de que Cris la aprobara, los videos de la versión anterior
// (subidos ocultos a Wix y nunca publicados) se borran de Wix del todo, sin pasar por la papelera. En la PC no se toca nada.
const idWix = (u: string) => (u.match(/video\.wixstatic\.com\/video\/([^/]+)\//) || [])[1] || "";
async function borrarVersionAnterior(prev: Auto, nuevas: string[]) {
  if (prev.aprobado) return;
  const ids = (prev.partes || []).filter((pt) => !nuevas.includes(pt.url)).map((pt) => idWix(pt.url)).filter(Boolean);
  if (!ids.length) return;
  const r = await fetchAuth("https://www.wixapis.com/site-media/v1/bulk/files/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileIds: ids, permanent: true }) }).catch((e) => { console.error("No pude borrar la versión anterior", e); return null; });
  if (r && !r.ok) console.error("Wix no borró la versión anterior (" + r.status + "): " + (await r.text()).slice(0, 200));
}

// Publica: en cada clase elegida, cada parte queda como material de video en el Campus.
// Los bloques del Campus son los Programas Online de Wix: "Carrera de Adoración", "Carrera de Liderazgo",
// "Escuela Maranata", con una sección por bloque ("Bloque 3 I Sanidad interior"). Cada parte del video
// queda como un paso de video al final de la sección del bloque de la clase ("Título - Parte N").
const OP = "https://www.wixapis.com/online-programs/v3";
async function opPost(path: string, body: unknown) {
  const r = await fetchAuth(OP + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(path + " " + r.status + " " + JSON.stringify(j).slice(0, 200));
  return j as Record<string, unknown>;
}
async function alBloque(c: Clase, a: Auto): Promise<string> {
  const nb = (String(c.bloque || "").match(/bloque\s*(\d+)/i) || [])[1];
  if (!nb) return "la clase no tiene bloque en el calendario";
  const prog = sinAcento(String(c.programa || ""));
  const progs = ((await opPost("/programs/query", { query: { cursorPaging: { limit: 100 } } })).programs || []) as { id: string; status?: string; description?: { title?: string } }[];
  const pr = progs.filter((x) => x.status === "PUBLISHED").find((x) => { const t = sinAcento(String(x.description?.title || "")); return t === "carrera de " + prog || t === "escuela " + prog; });
  if (!pr) return "no encontré el programa de " + c.programa + " en el Campus";
  const secs = ((await opPost("/sections/query", { query: { filter: { programId: pr.id }, cursorPaging: { limit: 100 } } })).sections || []) as { id: string; description?: { title?: string } }[];
  const sec = secs.find((x) => (String(x.description?.title || "").match(/bloque\s*(\d+)/i) || [])[1] === nb);
  if (!sec) return "no encontré el Bloque " + nb + " en " + (pr.description?.title || c.programa);
  const ya = ((await opPost("/steps/query", { query: { filter: { sectionId: sec.id }, cursorPaging: { limit: 100 } } })).steps || []) as { description?: { title?: string } }[];
  const n = a.partes.length;
  for (let i = 0; i < n; i++) {
    const pt = a.partes[i], id = idWix(pt.url), titulo = n > 1 ? c.title + " - Parte " + (i + 1) : String(c.title || "Clase");
    if (!id || ya.some((x) => x.description?.title === titulo)) continue;
    await opPost("/steps", { step: { sectionId: sec.id, description: { title: titulo }, stepType: "VIDEO", videoOptions: { video: { id, url: "video/" + id + "/720p/mp4/file.mp4" }, requiredCompletionPercentage: 0, durationInMilliseconds: Math.round((pt.duracion || 0) * 1000) } } });
  }
  return "";
}

async function publicarEn(c: Clase, a: Auto, por: string, origen: Clase) {
  const v = await edDe(c), n = a.partes.length;
  for (let i = 0; i < n; i++) {
    const pt = a.partes[i];
    await save("ProfMaterial", { _id: "ed-" + c._id + (i ? "-" + (i + 1) : ""), title: n > 1 ? "Video de la clase · Parte " + (i + 1) : "Video de la clase", claseId: c._id, profeId: "edicion", url: pt.url, mime: "video/mp4", fecha: c.fecha });
  }
  const hoy = hoyAR(), it = { ...v, estado: "Subida", url: a.partes[0].url, subido: hoy, entregado: v.entregado || hoy, auto: JSON.stringify({ ...a, aprobado: hoy, aprobadoPor: por, ...(c._id !== origen._id ? { grabacionDe: origen._id } : {}) }), autoToken: "" };
  await guardar("EdVideos", it as unknown as Record<string, unknown>);
  const falta = await alBloque(c, a).catch((e) => { console.error("bloque del Campus", e); return "no pude cargarlo en el bloque"; });
  if (falta) console.error("Campus " + c._id + ": " + falta);
  await avisarSubida(it, (await cfg("remitente")) || "info@habitat-cfm.org").catch(() => null);
  return falta;
}
async function publicar(c: Clase, v: EdVideo, a: Auto, por: string, en: Clase[]) {
  const faltas: string[] = [];
  for (const k of en) { const f = await publicarEn(k, a, por, c); if (f) faltas.push(k.programa + ": " + f); }
  if (!en.some((k) => k._id === c._id)) // la grabación es de esta clase pero se publicó solo en la otra carrera
    await guardar("EdVideos", { ...v, auto: JSON.stringify({ ...a, aprobado: hoyAR(), aprobadoPor: por, publicadoEn: en.map((k) => k._id) }), autoToken: "" } as unknown as Record<string, unknown>);
  return faltas;
}
const fichaCarrera = (k: Clase) => `<b>${esc(k.programa)}</b> · ${esc(k.title)} (clase del ${esc(fl(k.fecha))}${k.profe ? ", " + esc(k.profe) : ""})`;

export const GET: APIRoute = async ({ url }) => {
  try {
    if (url.searchParams.get("recordatorio") === "1") {
      const dry = url.searchParams.get("dry") === "1";
      if (dry && url.searchParams.get("k") !== (await cfg("cronKey"))) return json({ error: "no" }, 401);
      const r = await recordatorio(dry);
      return json(dry ? r : resumen(r));
    }
    const id = s(url.searchParams.get("clase"), 80), t = s(url.searchParams.get("t"), 80);
    const c = id ? await claseDe(id) : undefined;
    if (!c || !t) return html("Link incompleto", p("Este link no está completo. Abrilo desde el mail de la edición."), 400);
    const v = await edDe(c), a = leerAuto(v);
    if (a.aprobado) return html("Ya está publicada", p(`El video de <b>${esc(c.title)}</b> ya está en el Campus desde el ${esc(fl(a.aprobado))}.`));
    if (!v.autoToken || v.autoToken !== t) return html("Link vencido", p("Este link ya no sirve: puede que la clase se haya vuelto a editar. Fijate en el mail más nuevo."), 403);
    // Página de confirmación: el botón hace un POST, así los antivirus del mail no aprueban solos al abrir el link.
    const partes = a.partes.map((pt, i) => `<li><a href="${esc(pt.url)}" style="color:#10251d">▶ ${esc(pt.titulo || "Parte " + (i + 1))}</a>${pt.duracion ? " · " + hhmm(pt.duracion) : ""}${pt.archivo ? `<br><span style="font-size:13px;color:#6b6457">En la compu: ${esc(pt.archivo)}</span>` : ""}</li>`).join("");
    // Todas las carreras y escuelas de Wix: en cada una se elige la clase donde va el video.
    const { L, progs } = await programasWix();
    const marcadas = (s(url.searchParams.get("en"), 400) || c._id).split(",");
    const sugeridas = [c._id, ...(a.otras || []), ...marcadas];
    const elegir = p("¿Dónde lo publicamos? Marcá una o más:") + progs.map((P) => {
      const clases = L.filter((k) => k.programa === P).sort((x, y) => String(y.fecha).localeCompare(String(x.fecha)));
      const sug = clases.find((k) => sugeridas.includes(k._id)) || clases.find((k) => tit(k) === tit(c));
      const on = !!sug && marcadas.includes(sug._id);
      const opts = `<option value="">Elegí la clase…</option>` + clases.map((k) => `<option value="${esc(k._id)}"${sug && k._id === sug._id ? " selected" : ""}>${esc(fl(k.fecha))} · ${esc(k.title)}${k.profe ? " · " + esc(k.profe) : ""}</option>`).join("");
      return `<div style="font:15px/1.5 Arial;color:#10251d;background:#fbf8f2;border:1px solid #d9cfbd;border-radius:12px;padding:12px 14px;margin:0 0 8px"><label style="cursor:pointer;font-weight:700"><input type="checkbox" name="en" value="${esc(P)}"${on ? " checked" : ""} style="width:18px;height:18px;vertical-align:-3px;margin-right:8px">${esc(P)}</label><select name="clase_${esc(P)}" onchange="if(this.value)this.parentNode.querySelector('input').checked=true" style="display:block;width:100%;margin-top:8px;font:14px Arial;padding:8px;border:1px solid #d9cfbd;border-radius:8px;background:#fff">${opts}</select></div>`;
    }).join("");
    return html("¿Publicamos esta clase?", `${p(`Grabación de ${fichaCarrera(c)}.`)}<ul style="font:15px/1.7 Arial">${partes}</ul><form method="post" style="margin:18px 0"><input type="hidden" name="clase" value="${esc(c._id)}"><input type="hidden" name="t" value="${esc(t)}">${elegir}<button style="background:#10251d;color:#fbf8f2;border:0;font:700 16px Arial;padding:14px 24px;border-radius:999px;cursor:pointer">✔ Aprobar y publicar</button></form>`);
  } catch (e) { console.error("edicion-auto GET", e); return html("Algo falló", p("No pudimos abrir la aprobación. Probá de nuevo en un rato."), 500); }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const ct = request.headers.get("content-type") || "";
    // Aprobación desde la página de confirmación (formulario).
    if (/form/.test(ct)) {
      const f = await request.formData(), id = s(f.get("clase"), 80), t = s(f.get("t"), 80);
      const c = id ? await claseDe(id) : undefined;
      if (!c) return html("Clase no encontrada", p("No encontramos la clase."), 404);
      const v = await edDe(c), a = leerAuto(v);
      if (a.aprobado) return html("Ya está publicada", p("Este video ya estaba en el Campus. ¡Gracias!"));
      if (!t || v.autoToken !== t || !a.partes.length) return html("Link vencido", p("Este link ya no sirve. Fijate en el mail más nuevo."), 403);
      const en: Clase[] = [];
      for (const P of f.getAll("en").map((x) => s(x, 60))) {
        const k = await claseDe(s(f.get("clase_" + P), 80));
        if (!k || k.programa !== P) return html("Falta elegir la clase", p(`Marcaste <b>${esc(P)}</b> pero no elegiste en qué clase va. Volvé atrás y elegila.`), 400);
        if (!en.some((x) => x._id === k._id)) en.push(k);
      }
      if (!en.length) return html("Elegí dónde publicarla", p("Marcá al menos una carrera o escuela para publicar el video. Volvé atrás y probá de nuevo."), 400);
      const faltas = await publicar(c, v, a, "Aprobación por mail", en);
      return html("¡Publicada! 🎬", p(`El video de <b>${esc(c.title)}</b> ya está en el Campus de ${en.map((k) => "<b>" + esc(k.programa) + "</b>").join(" y ")}, dentro de su bloque. Gracias por revisarlo 🙌🏽`) + (faltas.length ? p("Ojo: no lo pude poner en el bloque de " + faltas.map(esc).join("; ") + ". Está en «Material de tus clases»; avisale a Gui.") : ""));
    }

    // Todo lo demás lo pide el programa de la PC.
    if (!(await esLaPc(request))) return json({ error: "clave" }, 403);
    let x: Record<string, unknown> = {};
    try { x = await request.json(); } catch { /* vacío */ }
    switch (x.op) {
      case "clase": { // busca la clase dictada de ese programa en esa fecha
        const fecha = s(x.fecha, 10), prog = sinAcento(s(x.programa, 40));
        if (!DATE.test(fecha)) return json({ error: "fecha" }, 400);
        const W = await programasWix(), P = W.progs.find((pg) => sinAcento(pg) === prog);
        const L = W.L.filter((c) => c.fecha === fecha && (!P || c.programa === P));
        if (!L.length) return json({ error: `No hay una clase de ${P || "ninguna carrera"} cargada el ${fecha} en el calendario.` }, 404);
        if (L.length > 1) return json({ error: "Hay más de una clase ese día: poné la carrera en el nombre de la carpeta.", opciones: L.map((c) => ({ id: c._id, programa: c.programa, title: c.title })) }, 409);
        const c = L[0], v = await edDe(c);
        return json({ ok: true, clase: { id: c._id, programa: c.programa, title: c.title, profe: c.profe || "", fecha: c.fecha, bloque: c.bloque || "" }, estado: v.estado, aprobado: !!leerAuto(v).aprobado });
      }
      case "subir": { // link para que la PC suba una parte directo a Wix
        const c = await claseDe(s(x.clase, 80)); if (!c) return json({ error: "clase" }, 404);
        const nombre = (s(x.nombre, 120) || (c.programa + "-" + c.fecha + "-" + (c.title || "clase"))).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.-]+/g, "-").slice(0, 100);
        const r = await fetchAuth("https://www.wixapis.com/site-media/v1/files/generate-upload-url", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mimeType: "video/mp4", fileName: nombre.endsWith(".mp4") ? nombre : nombre + ".mp4" }) });
        const b = await r.json();
        if (!r.ok || !b.uploadUrl) return json({ error: "No pudimos preparar la subida." }, 500);
        return json({ ok: true, uploadUrl: b.uploadUrl });
      }
      case "listo": { // edición terminada y subida: queda "Editada" y le llega el mail a Cris
        const c = await claseDe(s(x.clase, 80)); if (!c) return json({ error: "clase" }, 404);
        const partes = (Array.isArray(x.partes) ? x.partes : []).map((pt) => { const o = (pt || {}) as Record<string, unknown>; return { url: s(o.url, 600), titulo: s(o.titulo, 80), duracion: Math.round(Number(o.duracion) || 0), archivo: s(o.archivo, 300) }; }).filter((pt) => /^https:\/\/\S+$/.test(pt.url)).slice(0, 6);
        if (!partes.length) return json({ error: "partes" }, 400);
        const informe = (Array.isArray(x.informe) ? x.informe : []).map((l) => s(l, 300)).filter(Boolean).slice(0, 60);
        const v = await edDe(c), token = crypto.randomUUID().replace(/-/g, "");
        await borrarVersionAnterior(leerAuto(v), partes.map((pt) => pt.url));
        const otras = await hermanas(c);
        const a: Auto = { partes, informe: informe.join("\n"), listo: hoyAR(), otras: otras.map((o) => o._id) };
        await guardar("EdVideos", { ...v, estado: "Editada", auto: JSON.stringify(a), autoToken: token, autoInforme: informe.join("\n").slice(0, 3000), entregado: v.entregado || hoyAR() } as unknown as Record<string, unknown>);
        const link = `${WEB}/api/edicion-auto?clase=${encodeURIComponent(c._id)}&t=${token}`;
        const ver = partes.map((pt, i) => btn(esc(pt.url), "▶ Ver " + esc(pt.titulo || "parte " + (i + 1)) + (pt.duracion ? " (" + hhmm(pt.duracion) + ")" : ""), true)).join("");
        const cuerpo = `${p(`Terminé de editar <b>${esc(c.programa)} · ${esc(c.title)}</b>${c.profe ? " con " + esc(c.profe) : ""} (clase del ${esc(fl(c.fecha))}).`)}${p("<b>Dónde mirarlo:</b> tocá cada botón y el video se abre en el navegador (en la compu o en el celular).")}<p style="margin:10px 0 14px">${ver}</p>${partes.some((pt) => pt.archivo) ? p("También está guardado en la compu de Habitat:") + `<ul style="font:14px/1.6 Arial;margin:0 0 12px">${partes.filter((pt) => pt.archivo).map((pt) => `<li><code style="font-size:13px">${esc(pt.archivo)}</code></li>`).join("")}</ul>` : ""}${informe.length ? p("<b>Qué hice:</b>") + `<ul style="font:14px/1.6 Arial;margin:0 0 12px">${informe.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}${p("Miralo y, si está bien, aprobalo. Al aprobarlo aparece en el Campus de los alumnos. Si hay que cambiar algo, respondé este mail contando qué y en qué minuto.")}<div style="margin:18px 0">${otras.length
          ? p(`Este tema también se da en ${otras.map((o) => "<b>" + esc(o.programa) + "</b>").join(" y ")}. Elegí dónde publicarlo:`) + [c, ...otras].map((k) => btn(link + "&en=" + encodeURIComponent(k._id), "✔ Publicar en " + esc(k.programa))).join("") + btn(link + "&en=" + encodeURIComponent([c, ...otras].map((k) => k._id).join(",")), "✔ Publicar en " + ([c, ...otras].length > 2 ? "todas" : "las dos"))
          : btn(link, "✔ Aprobar y publicar en " + esc(c.programa))}${btn(link, "Elegir otra carrera o escuela", true)}</div>`;
        const rem = (await cfg("remitente")) || "info@habitat-cfm.org", para = await destinatarios();
        const envios = [];
        for (const d of para) envios.push(await mandar(d.email, "Clase editada para aprobar: " + (c.title || c.programa), marco("Habitat · Edición de videos", "Edición lista, falta tu aprobación 🎬", `${p(`Hola ${esc(d.nombre)}!`)}${cuerpo}`, `<a href="${WEB}/edicion.html" style="color:#b8904f">habitat-cfm.org/edicion</a>`), rem, "Habitat CFM · Edición de videos", true));
        return json({ ok: true, enviados: envios.filter((r) => r.ok).length, a: para.map((d) => d.email) });
      }
      case "problema": { // la PC no pudo seguir con una clase: avisa a Cris
        const asunto = s(x.asunto, 120) || "Edición automática: hace falta algo", detalle = s(x.detalle, 1500);
        const rem = (await cfg("remitente")) || "info@habitat-cfm.org";
        for (const d of await destinatarios()) await mandar(d.email, asunto, marco("Habitat · Edición de videos", esc(asunto), p(esc(detalle).replace(/\n/g, "<br>"))), rem, "Habitat CFM · Edición de videos", true);
        return json({ ok: true });
      }
    }
    return json({ error: "op" }, 400);
  } catch (e) { console.error("edicion-auto POST", e); return json({ error: "No pudimos procesar el pedido." }, 500); }
};
