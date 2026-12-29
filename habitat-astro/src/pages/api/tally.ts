// Webhook de Tally: cada examen enviado se suma a la progresión del alumno en el panel de tutores.
// Sin cuenta, la nota va sola a un alumno solo si el nombre y apellido son iguales a los de uno, y de uno solo.
// Si apenas se parece, queda en TutTally con una sugerencia y lo asigna una persona.
// Si entró desde /examen.html trae los campos ocultos «alumno» y «email» (se usan antes que el nombre).
// Quien rinde con el acceso en pausa por cuotas vencidas (lib/bloqueo): la nota queda anulada y se avisa a Finanzas.
// Seguridad: con TALLY_SIGNING_SECRET en el gestor de claves de Wix y TutConfig «tallyFirma» = si, solo entran los avisos que Tally firma con esa misma clave
// (Tally → Integraciones → Webhooks → Signing secret, en cada examen). El identificador del formulario está a la vista del alumno: solo no alcanza.
// Configurar en Tally → Integraciones → Webhooks: https://www.habitat-cfm.org/api/tally?k=<clave de TutConfig.cronKey>
import type { APIRoute } from "astro";
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { secrets } from "@wix/secrets";
import { bloqueoDe } from "../../lib/bloqueo";
import { itemTp } from "../../lib/tp";
import { mandar, marco, p as P } from "../../lib/sem";

const q = auth.elevate(items.query);
const save = auth.elevate(items.save);

const norm = (t: unknown) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z ]+/g, " ").split(/\s+/).filter((w) => w.length > 1);
const asc = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();

type F = { key?: string; label?: string; type?: string; value?: unknown; options?: { id: string; text: string }[] };

function text(f?: F): string {
  if (!f) return "";
  const v = f.value;
  if (Array.isArray(v) && f.options) return v.map((id) => (f.options || []).find((o) => o.id === id)?.text || id).join(" ");
  if (Array.isArray(v)) return v.join(" ");
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

const getSecret = auth.elevate(secrets.getSecretValue);
// Tally firma con HMAC-SHA256 en base64 el JSON que manda.
async function firmaBuena(sec: string, crudo: string, body: unknown, firma: string) {
  if (!firma) return false;
  const te = new TextEncoder(), k = await crypto.subtle.importKey("raw", te.encode(sec), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  let f: Uint8Array<ArrayBuffer>;
  try { f = Uint8Array.from(atob(firma), (c) => c.charCodeAt(0)); } catch { return false; }
  for (const t of [crudo, JSON.stringify(body)]) if (await crypto.subtle.verify("HMAC", k, f, te.encode(t))) return true;
  return false;
}

export const POST: APIRoute = async ({ request, url }) => {
  try {
    const cfg = Object.fromEntries(((await q("TutConfig").limit(50).find()).items as { _id: string; valor?: string }[]).map((c) => [c._id, c.valor || ""]));
    const crudo = await request.text(), body = JSON.parse(crudo);
    const interna = !!cfg.cronKey && url.searchParams.get("k") === cfg.cronKey;
    // Con TutConfig «tallyFirma» = si, la firma es obligatoria. Si no se puede leer la clave, se corta y Tally vuelve a intentar.
    if (cfg.tallyFirma === "si" && !interna) {
      const sec = String((await getSecret("TALLY_SIGNING_SECRET"))?.value || "").trim();
      if (!sec) throw new Error("falta TALLY_SIGNING_SECRET");
      if (!(await firmaBuena(sec, crudo, body, request.headers.get("tally-signature") || ""))) return new Response("firma", { status: 401 });
    }
    const d = body.data || {};
    // Se aceptan solo los formularios de Habitat registrados (o la clave interna).
    const forms = String(cfg.tallyForms || "").split(/[\s,]+/).filter(Boolean);
    if (!interna && !forms.includes(String(d.formId || ""))) return new Response("no", { status: 401 });
    const fields: F[] = d.fields || [];
    const formName = String(d.formName || "");
    const by = (re: RegExp) => fields.find((f) => re.test(String(f.label || "")));
    // nombre
    const nombre = [text(by(/^nombre( y apellido)?$/i) || by(/nombre/i)), text(by(/^apellido/i))].join(" ").trim();
    // nota: campo calculado "nota" o "puntaje"
    let nota: number | null = null;
    for (const f of fields) {
      const l = String(f.label || f.key || "").toLowerCase();
      if (f.type === "CALCULATED_FIELDS" && /nota|puntaje/.test(l) && typeof f.value === "number") nota = f.value;
      if (f.type === "CALCULATED_FIELDS" && f.value && typeof f.value === "object") {
        const o = f.value as Record<string, unknown>; const n = o.nota ?? o.puntaje; if (typeof n === "number") nota = n;
      }
    }
    // carrera e ítem
    const cf = text(by(/carrera/i));
    const pick = (t: string) => (/adoraci/i.test(t) ? "Adoración" : /liderazgo/i.test(t) ? "Liderazgo" : /maranata/i.test(t) ? "Maranata" : "");
    const programa = /maranata/i.test(formName) ? "Maranata" : pick(cf) || pick(formName);
    const m = formName.match(/(m[oó]dulo|bloque)\s*(\d+)/i);
    const up = fields.find((f) => f.type === "FILE_UPLOAD" && Array.isArray(f.value) && (f.value as unknown[]).length);
    const subido = (up ? (up.value as { url?: string; name?: string }[])[0] : null) || {}, archivo = String(subido.url || "");
    const esTp = /\btp\b|trabajo pr|entrega/i.test(formName);
    const item = esTp ? itemTp(programa, formName, text(by(/libro/i)), subido.name) : m ? (/m[oó]dulo/i.test(m[1]) ? "Módulo " : "Bloque ") + m[2] : "";
    if (!programa || !item) return new Response(JSON.stringify({ ok: true, ignorado: formName }), { status: 200 });
    // Un TP de Maranata sin libro claro lleva el número de la entrega, así no pisa a otro.
    const clave = asc(item) + (programa === "Maranata" && item === "TP" ? "-" + asc(String(d.submissionId || d.responseId || "")) : "");
    const fecha = String(d.createdAt || body.createdAt || new Date().toISOString()).slice(0, 10);
    const modalidad = text(by(/modalidad/i));
    // buscar alumno
    const tk = norm(nombre);
    const al = (await q("TutAlumnos").limit(1000).find()).items as { _id: string; title?: string; email?: string }[];
    const oculto = (k: string) => text(fields.find((f) => f.type === "HIDDEN_FIELDS" && String(f.label || "").toLowerCase() === k)).trim();
    const hId = oculto("alumno"), hMail = oculto("email").toLowerCase();
    const porId = al.find((a) => hId && a._id === hId), porMail = al.find((a) => hMail && String(a.email || "").toLowerCase() === hMail);
    // Si el alumno y el correo que trae el formulario son de dos personas distintas, no se elige ninguna.
    const cruzado = !!(porId && porMail && porId._id !== porMail._id), junto = (l: string[]) => [...new Set(l)].sort().join(" ");
    const iguales = cruzado || tk.length < 2 ? [] : al.filter((a) => junto(norm(a.title)) === junto(tk));
    const directo = cruzado ? undefined : porId || porMail || (iguales.length === 1 ? iguales[0] : undefined);
    const best = directo ? { id: directo._id } : null;
    let parecido: { id: string; s: number } | null = null;
    for (const a of directo ? [] : al) {
      const at = norm(a.title);
      const hit = tk.filter((w) => at.includes(w)).length;
      const sc = hit >= 2 || (hit === 1 && at.length === 1) ? hit / Math.max(at.length, 1) : 0;
      if (sc > 0 && (!parecido || sc > parecido.s)) parecido = { id: a._id, s: sc };
    }
    if (best) {
      const a = al.find((x) => x._id === best.id)!;
      const bq = await bloqueoDe(a).catch(() => ({ bloqueado: false, meses: [] as string[] }));
      if (bq.bloqueado) {
        const MS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
        const meses = bq.meses.map((m) => MS[+m.slice(5, 7) - 1]).join(", ");
        await save("TutEvaluaciones", { _id: best.id + "|" + asc(programa) + "|" + clave, alumnoId: best.id, programa, item, ok: false, nota, anulada: "Rindió con cuotas vencidas: " + meses, fecha, fuente: "Tally", por: "Tally", archivo });
        const tut = (await q("TutTutores").limit(100).find()).items as { email?: string; gastos?: boolean }[];
        for (const t of tut.filter((x) => x.gastos && x.email)) {
          await mandar(String(t.email).split(/[,;\s]+/)[0], "Examen anulado: " + String(a.title || nombre), marco("Habitat · Finanzas", "Rindió con el acceso en pausa", `${P(`<b>${String(a.title || nombre).replace(/</g, "&lt;")}</b> rindió <b>${programa} · ${item}</b> (nota ${nota ?? "-"}) con ${bq.meses.length} cuotas vencidas (${meses}).`)}${P("La nota quedó anulada en el panel de tutores. Si regulariza y querés que cuente, se puede corregir desde ahí.")}`), cfg.remitente || "info@habitat-cfm.org", "Habitat CFM").catch(() => null);
        }
        return new Response(JSON.stringify({ ok: true, alumno: best.id, anulada: true }), { status: 200 });
      }
      const _id = best.id + "|" + asc(programa) + "|" + clave;
      // Si vuelve a entregar un TP, queda otra vez para corregir y se conserva la devolución anterior.
      const antes = esTp ? ((await q("TutEvaluaciones").eq("_id", _id).limit(1).find()).items[0] as { devolucion?: string } | undefined) : undefined;
      await save("TutEvaluaciones", { _id, alumnoId: best.id, programa, item, ok: nota == null || nota >= 60, nota, anulada: "", fecha, fuente: "Tally", por: "Tally", archivo, ...(antes?.devolucion ? { devolucion: antes.devolucion } : {}) });
      return new Response(JSON.stringify({ ok: true, alumno: best.id }), { status: 200 });
    }
    await save("TutTally", { _id: String(d.submissionId || d.responseId || crypto.randomUUID()).slice(0, 60), title: nombre || "(sin nombre)", formId: String(d.formId || ""), formName, programa, item, nota, fecha, modalidad, archivo, sugerido: (parecido as { id: string } | null)?.id || "" });
    return new Response(JSON.stringify({ ok: true, pendiente: true }), { status: 200 });
  } catch (e) {
    console.error("tally", e);
    return new Response("error", { status: 500 });
  }
};
