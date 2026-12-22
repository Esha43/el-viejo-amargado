// Que un cambio en los números no descompense el juego sin que nadie se entere. Son pocas partidas: el informe bueno lo da herramientas/simular.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { tanda } from "../herramientas/simular.js";

globalThis.structuredClone = (x) => x; // el simulador no reutiliza partidas, y así tarda la mitad
const N = 120, entre = (x, a, b, que) => assert.ok(x >= a && x <= b, `${que}: ${x} %`);
test("equilibrio: un equipo que acierta el 65 % gana más o menos dos de cada tres", () => entre(tanda(N).gana, 50, 80, "normal"));
test("equilibrio: saber más y jugar en Fácil ayudan de verdad", () => {
  const poco = tanda(N, { acierto: 0.5 }).gana, mucho = tanda(N, { acierto: 0.85 }).gana, facil = tanda(N, { dificultad: "facil" }).gana, dificil = tanda(N, { dificultad: "dificil" }).gana;
  assert.ok(mucho > poco + 30, `${poco} y ${mucho}`); assert.ok(facil > dificil + 12, `${facil} y ${dificil}`);
});
test("equilibrio: la fuente de Carnaby Street y la de Broad Street se descubren parecido", () => {
  const [a, b] = ["broad", "carnaby"].map((fuente) => tanda(N, { fuente }).gana);
  assert.ok(Math.abs(a - b) < 25, `${a} y ${b}`);
});
