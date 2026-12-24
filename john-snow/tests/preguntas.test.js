import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CATEGORIAS, NIVELES } from "../engine/reglas.js";
import { elegirPregunta, peso, recordar } from "../engine/preguntas.js";
import { azar } from "../engine/azar.js";

const banco = JSON.parse(fs.readFileSync(new URL("../data/preguntas.json", import.meta.url)));

test("banco: cada pregunta está completa y no se repite", () => {
  assert.equal(new Set(banco.map((p) => p.id)).size, banco.length);
  assert.equal(new Set(banco.map((p) => p.enunciado)).size, banco.length);
  for (const p of banco) {
    assert.ok(CATEGORIAS.includes(p.categoria) && NIVELES.includes(p.nivel) && [1, 2].includes(p.dificultad), p.id);
    assert.equal(p.respuestas.length, 4); assert.equal(new Set(p.respuestas).size, 4, p.id); assert.ok(p.respuestas[p.correcta], p.id);
    assert.ok(p.enunciado.includes("¿") && p.explicacion.length > 10 && p.etiquetas.length && p.fuente.startsWith("https://"), p.id);
    assert.ok(["borrador", "revisada", "retirada"].includes(p.estado), p.id);
  }
});

test("banco: hay bastantes por categoría y nivel, también para las pruebas", () => {
  for (const c of CATEGORIAS) for (const n of NIVELES) {
    const l = banco.filter((p) => p.categoria === c && p.nivel === n && p.estado === "revisada");
    const [total, dificiles] = n === "adulto" ? [100, 25] : [60, 18];
    assert.ok(l.length >= total && l.filter((p) => p.dificultad === 2).length >= dificiles, `${c} ${n}`);
  }
});

test("elección: no repite hasta agotar la categoría, y entonces vuelve a la más antigua", () => {
  const R = azar({ azar: 5 }), usadas = [], pedir = () => elegirPregunta(banco, { categoria: "ciencias", nivel: "nino", prueba: false, usadas }, R);
  const total = banco.filter((p) => p.categoria === "ciencias" && p.nivel === "nino" && p.estado === "revisada").length;
  for (let i = 0; i < total; i++) usadas.push(pedir().id);
  assert.equal(new Set(usadas).size, total);
  assert.equal(pedir().id, usadas[0]); usadas.push(usadas[0]);
  assert.equal(pedir().id, usadas[1]);
});

test("elección: las pruebas son difíciles y las retiradas no salen", () => {
  const R = azar({ azar: 9 }), dos = [{ id: "a", categoria: "x", nivel: "n", dificultad: 1, estado: "retirada" }, { id: "b", categoria: "x", nivel: "n", dificultad: 1, estado: "revisada" }];
  for (let i = 0; i < 50; i++) {
    assert.equal(elegirPregunta(banco, { categoria: "historia", nivel: "adulto", prueba: true, usadas: [] }, R).dificultad, 2);
    assert.equal(elegirPregunta(dos, { categoria: "x", nivel: "n", prueba: false, usadas: [] }, R).id, "b");
  }
});

test("elección: lo ya visto sale menos y se olvida con el tiempo", () => {
  assert.equal(peso(0), 1); assert.ok(peso(1) < 0.1);
  assert.deepEqual(recordar({ a: 1, b: 0.001 }, ["c"]), { a: 0.8, c: 1 });
  assert.deepEqual(recordar({ a1: 1, b1: 1 }, ["a2"], (id) => id[0]), { a1: 0.8, b1: 1, a2: 1 }, "lo que no ha salido no se olvida");
  const R = azar({ azar: 3 }), l = ["a", "b"].map((id) => ({ id, categoria: "x", nivel: "n", dificultad: 1, estado: "revisada" }));
  let a = 0; for (let i = 0; i < 2000; i++) a += elegirPregunta(l, { categoria: "x", nivel: "n", prueba: false, usadas: [], exposicion: { a: 1 } }, R).id === "a";
  assert.ok(a > 70 && a < 170, `${a} de 2000, se esperaban unas 118`);
});
