// La puerta de Comunidad: el permiso se mira en cada operación, al mandar y al recibir.
import { test } from "node:test";
import assert from "node:assert/strict";
import { nueva, datos, dir, falla } from "./banco.mjs";
const año = (n) => new Date().getFullYear() - n + "-01-01";
const Y = (i) => ({ i, n: i });
const enchufa = (S, per) => { const w = { per, readyState: 1, m: [], a: { i: per, chat: "" }, send(t) { this.m.push(JSON.parse(t)); }, close(c) { this.c = c; S.S0.ws = S.S0.ws.filter((x) => x !== this); }, serializeAttachment(a) { this.a = a; }, deserializeAttachment() { return this.a; } }; (S.S0.ws ||= []).push(w); return w; };
// un líder aprobado (lid), dos menores (m1, m2) y un grupo
async function armar() {
  const S = nueva(); await S.op_perfil(Y("lid"), datos(año(40), { nom: "Lider", lider: 1 })); await S.op_perfil(Y("m1"), datos(año(15), { nom: "Menor1" })); await S.op_perfil(Y("m2"), datos(año(16), { nom: "Menor2" }));
  await S.op_panelLider(dir, { id: "lid", si: true, v: "Iglesia|Pastor|Versalles" });
  for (const [a, b] of [["lid", "m1"], ["lid", "m2"], ["m1", "m2"]]) S.sql.exec("INSERT INTO lazo VALUES(?,?,?,'ok',1)", ...[a, b].sort(), a);
  const g = (await S.op_grupo(Y("lid"), { nom: "Grupo", ids: ["m1", "m2"] })).id, d = S.op_directo(Y("lid"), { id: "m1" }).id; return { S, g, d };
}
const manda = (S, q, chat, txt, x = {}) => S.op_mandar(Y(q), { chat, tipo: "txt", txt, ...x });
const recibio = (w, txt) => JSON.stringify(w.m).includes(txt);

test("con todo en regla, el líder y los menores se escriben", async () => {
  const { S, g, d } = await armar(), w = enchufa(S, "m1"); await manda(S, "lid", g, "hola grupo"); await manda(S, "lid", d, "hola directo"); assert.ok(recibio(w, "hola grupo") && recibio(w, "hola directo"));
  assert.equal((await S.op_abrir(Y("m1"), { chat: g })).msjs.at(-1).txt, "hola grupo"); assert.equal((await S.op_chats(Y("lid"))).chats.length, 2);
});
test("quien deja de ser líder no lee, no escribe, no llama ni ora en un grupo con menores", async () => {
  const { S, g, d } = await armar(), w = enchufa(S, "lid"); await S.op_panelLider(dir, { id: "lid", si: false });
  for (const c of [g, d]) { await falla(() => manda(S, "lid", c, "sigo"), /menores|escribir/); await falla(() => S.llamada("lid", { a: "llamar", chat: c }), /./); await falla(() => S.juntos("lid", { a: "entrar", chat: c }), /./); }
  await falla(() => S.op_abrir(Y("lid"), { chat: g }), /menores/); await manda(S, "m1", g, "secreto"); assert.ok(!recibio(w, "secreto")); assert.ok(!S.avisosHechos.some((a) => a[0] === "lid" && /secreto/.test(a[2])));
  assert.ok(!(await S.op_chats(Y("lid"))).chats.some((c) => c.id === g)); await S.op_salir(Y("lid"), { chat: g });
});
test("cambiar de iglesia corta el acceso en el momento, también en una llamada en curso", async () => {
  const { S, g } = await armar(), w = enchufa(S, "lid"); enchufa(S, "m1"); await S.llamada("lid", { a: "llamar", chat: g }); const [id] = [...S.llam.keys()]; await S.llamada("m1", { a: "entrar", id }); assert.equal(S.llam.get(id).en.size, 2);
  await S.op_perfil(Y("lid"), datos(año(40), { nom: "Lider", igl: "Otra", lider: 1 })); assert.ok(!S.llam.get(id)?.en.has("lid")); assert.ok(w.m.some((m) => m.k === "ll" && m.a === "fin")); await falla(() => S.llamada("lid", { a: "entrar", id }), /./);
});
test("al cumplir 18 se vuelve a mirar: sigue solo con quienes corresponde", async () => {
  const { S, g } = await armar(); const nac = (i, n) => S.sql.exec("UPDATE per SET nac=? WHERE id=?", año(n), i); nac("m2", 18); await falla(() => manda(S, "m2", g, "x"), /menores/); // con alguien de 15
  nac("m1", 16); await manda(S, "m2", g, "recién cumplidos"); // ya eran amigos y se llevan 2 años
  nac("m2", 45); await falla(() => manda(S, "m2", g, "x"), /menores/);
});
test("cuenta en pausa o cerrada: no recibe nada más y se le corta la conexión", async () => {
  const { S, g } = await armar(), w = enchufa(S, "lid"); await S.op_denunciar(Y("m1"), { contra: "lid", motivo: "menor", chat: g }); assert.equal(w.c, 4001); const w2 = enchufa(S, "lid"); S.avisosHechos.length = 0; await manda(S, "m2", g, "privado"); assert.ok(!recibio(w2, "privado")); assert.ok(!S.avisosHechos.some((a) => a[0] === "lid"));
  await S.op_panelResolver(dir, { id: S.u("SELECT id FROM denu").id, res: "cerrar" }); assert.equal(S.q("SELECT 1 FROM miem WHERE per='lid' AND chat=?", g).length, 0); assert.equal(S.amigos("lid").length, 0); assert.ok(S.u("SELECT 1 FROM miem WHERE chat=? AND adm=1", g));
  await falla(() => S.op_denunciar(Y("lid"), { contra: "m1", motivo: "otro" }), /cerrada/);
});
test("después de un bloqueo no llega nada: ni respuestas viejas, ni reacciones, ni cartas", async () => {
  const { S, d } = await armar(); const k = (await S.op_mandar(Y("m1"), { chat: d, tipo: "preg", txt: "¿Cómo estás?" })).msj; await S.op_responder(Y("lid"), { id: k.id, txt: "bien" });
  const c = (await S.op_mandar(Y("lid"), { chat: d, tipo: "carta", txt: "texto de la carta", abre: Date.now() + 6 * 6e4 })).msj; await S.op_bloquear(Y("m1"), { id: "lid" });
  await falla(() => S.op_responder(Y("lid"), { id: k.id, txt: "te escribo igual" }), /./); await falla(() => S.op_reaccion(Y("lid"), { id: k.id, e: "🔥" }), /./);
  S.sql.exec("UPDATE carta SET abre=1"); S.sql.exec("UPDATE msj SET x=json_set(x,'$.abre',1) WHERE id=?", c.id); S.avisosHechos.length = 0; await S.alarm(); assert.ok(!S.avisosHechos.some((a) => a[0] === "m1")); assert.ok(!JSON.stringify(await S.op_abrir(Y("m1"), { chat: d })).includes("texto de la carta"));
});
test("una carta en regla se abre en su día", async () => {
  const { S, d } = await armar(); const c = (await S.op_mandar(Y("lid"), { chat: d, tipo: "carta", txt: "feliz cumple", abre: Date.now() + 6 * 6e4 })).msj; assert.ok(!JSON.stringify(await S.op_abrir(Y("m1"), { chat: d })).includes("feliz cumple"));
  S.sql.exec("UPDATE carta SET abre=1"); S.sql.exec("UPDATE msj SET x=json_set(x,'$.abre',1) WHERE id=?", c.id); await S.alarm(); assert.ok(JSON.stringify(await S.op_abrir(Y("m1"), { chat: d })).includes("feliz cumple")); assert.ok(S.avisosHechos.some((a) => a[0] === "m1" && /carta/.test(a[1])));
});
test("en un grupo, quien bloqueó no ve lo del bloqueado ni al revés, y los demás siguen", async () => {
  const { S, g } = await armar(); await S.op_bloquear(Y("m1"), { id: "m2" }); const a = enchufa(S, "m1"), b = enchufa(S, "lid"); await manda(S, "m2", g, "para el grupo"); assert.ok(!recibio(a, "para el grupo") && recibio(b, "para el grupo"));
  assert.ok(!JSON.stringify(await S.op_abrir(Y("m1"), { chat: g })).includes("para el grupo")); assert.ok(JSON.stringify(await S.op_abrir(Y("lid"), { chat: g })).includes("para el grupo")); assert.equal((await S.op_chats(Y("m1"))).chats.find((c) => c.id === g).sin, 1); // el aviso de que se creó el grupo
});
test("la dirección no resuelve ni ve lo que la involucra, y aprueba lo que vio", async () => {
  const { S } = await armar(), D = { i: "lid", n: "Lider", d: 1 }; await S.op_denunciar(Y("m1"), { contra: "lid", motivo: "menor" }); const id = S.u("SELECT id FROM denu").id, P = await S.op_panel(D); assert.equal(P.denu.length, 0); assert.equal(P.aparte, 1); await falla(() => S.op_panelResolver(D, { id, res: "sinlugar" }), /involucra/);
  await S.op_perfil(Y("nue"), datos(año(30), { nom: "Nuevo", lider: 1 })); await S.op_perfil(Y("nue"), datos(año(30), { nom: "Nuevo", igl: "Distinta", lider: 1 })); await falla(() => S.op_panelLider(dir, { id: "nue", si: true, v: "Iglesia|Pastor|Versalles" }), /cambió/);
});
test("«ninguna» y «-» no emparejan a un adulto con un menor", async () => {
  const S = nueva(); await S.op_perfil(Y("a"), datos(año(40), { igl: "ninguna", pas: "...", lider: 1 })); await S.op_perfil(Y("b"), datos(año(15), { igl: "Ninguna", pas: "-" })); await falla(() => S.op_panelLider(dir, { id: "a", si: true, v: "ninguna|...|Versalles" }), /iglesia/); S.sql.exec("UPDATE per SET lider=2 WHERE id='a'"); assert.equal(S.puede(S.yoPer(Y("a")), S.yoPer(Y("b"))), false);
});
