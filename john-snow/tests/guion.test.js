import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { crearMotor } from "../engine/partida.js";
import { guion } from "../ui/guion.js";

const leer = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url)));
const soho = leer("soho.json"), motor = crearMotor({ soho, preguntas: leer("preguntas.json") });
const partida = () => { let n = 0; let G = motor.crear({ equipo: "A", nivel: "adulto", dificultad: "normal", reloj: false }); G = { ...G, fase: "acciones", dinero: 90, acciones: 9 }; return (a) => { G = motor.aplicar(G, { ...a, id: `g${n++}` }); return motor.vista(G); }; };
const limpio = (frases) => { for (const { texto } of frases) assert.doesNotMatch(texto, /[<>%£&«»]|undefined/, texto); };

test("la voz lee al testigo con su propio tono", () => {
  const v = partida()({ tipo: "caso" });
  for (let paso = 0; paso < v.ultimo.casas.length; paso++) {
    const g = guion("escena", v, soho, paso), testigo = g.filter((x) => x.quien !== "narrador"); limpio(g);
    assert.equal(g.length, 3); assert.equal(testigo.length, 1); assert.match(g[0].texto, /^[^,]+, \d+\.$/); assert.match(testigo[0].texto, /^Aquí vivía .+ Murió el día \d+\.$/);
  }
});

test("la voz lee el reparto de agua, las mejoras y el parte", () => {
  const jugar = partida(), calle = soho.calles[0];
  let v = jugar({ tipo: "abasto", calle: calle.id }), g = guion("escena", v, soho); limpio(g);
  assert.equal(g.length, 1 + v.abasto[calle.id].length); assert.match(g[1].texto, /por ciento\.$/);
  g = guion("escena", jugar({ tipo: "medida", cual: "higiene" }), soho); limpio(g); assert.match(g.map((x) => x.texto).join(" "), /higiene.*por ciento menos de contagios/);
  v = jugar({ tipo: "terminarDia" }); g = guion(v.fase, v, soho); limpio(g); assert.match(g[0].texto, /^(Parte del día 1\.|Han)/);
});

test("las preguntas no se leen", () => {
  for (const f of ["categoria", "nivel", "pregunta", "acciones"]) assert.deepEqual(guion(f, { pregunta: {} }, soho), []);
  assert.deepEqual(guion("respuesta", { pregunta: { enunciado: "x" } }, soho), []);
});
