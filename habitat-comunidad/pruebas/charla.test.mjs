// Una charla de a dos con identificadores del largo real (36 letras cada uno). Corre en memoria:  node --test pruebas/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { nueva, datos, yo, otro } from "./banco.mjs";

const A = { ...yo, i: "11111111-1111-4111-8111-111111111111" }, B = { ...otro, i: "22222222-2222-4222-8222-222222222222" };
test("dos amigos pueden abrir la charla, escribirse y leerse", async () => {
  const S = nueva(); await S.op_perfil(A, datos("1990-05-05")); await S.op_perfil(B, datos("1991-05-05"));
  await S.op_pedir(A, { cod: S.yoPer(B).cod }); await S.op_aceptar(B, { id: A.i });
  const { id } = S.op_directo(A, { id: B.i }); assert.ok(id.length > 60);
  let r = await S.op_abrir(A, { chat: id }); assert.equal(r.id, id); assert.equal(r.escribir, true); assert.equal(r.msjs.length, 0);
  await S.op_mandar(A, { chat: id, tipo: "txt", txt: "Hola", cid: "c1" });
  r = await S.op_abrir(B, { chat: id }); assert.equal(r.escribir, true); assert.equal(r.msjs.length, 1); assert.equal(r.msjs[0].txt, "Hola");
  assert.equal((await S.op_chats(B)).chats[0].sin, 1); S.op_leido(B, { chat: id, id: r.msjs[0].id }); assert.equal((await S.op_chats(B)).chats[0].sin, 0);
});
