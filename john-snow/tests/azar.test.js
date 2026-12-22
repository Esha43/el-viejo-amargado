// Partidas jugadas a lo loco: jugadas al azar, muchas de ellas prohibidas, para encontrar estados imposibles.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { crearMotor, Prohibido } from "../engine/partida.js";
import { azar } from "../engine/azar.js";
import { CATEGORIAS, NIVELES, MODOS, MARCAS, DIFICULTADES, REGLAS } from "../engine/reglas.js";
import * as P from "../ui/pantallas.js";
import { corchoHTML } from "../ui/corcho.js";
import { fichaHTML } from "../ui/fichas.js";

const leer = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url)));
const soho = leer("soho.json"), M = crearMotor({ soho, preguntas: leer("preguntas.json") });
const F = soho.fuentes.map((f) => f.id), C = soho.calles.map((c) => c.id), D = Object.keys(DIFICULTADES), RARO = [undefined, null, -1, 99, "", "toString", "__proto__", {}, "<b>"];

/** Lo que tiene que cumplirse siempre, pase lo que pase. */
function revisar(G, donde) {
  const bien = (si, que) => assert.ok(si, `${que} (${donde})`), v = M.vista(G), t = JSON.stringify(v);
  bien(Number.isInteger(G.dinero) && G.dinero >= 0, `dinero ${G.dinero}`); bien(G.acciones >= 0 && G.acciones <= REGLAS.accionesPorRonda, "acciones");
  bien(G.ronda >= 1 && G.ronda <= DIFICULTADES[G.dificultad].dias, `día ${G.ronda}`); bien(Number.isFinite(G.enfermos) && G.enfermos >= 0, "enfermos");
  bien(G.muertes === G.casos.length + G.secreto.ocultos.length, "muertes contadas"); bien(Object.values(G.niveles).every((n) => n >= 0 && n <= REGLAS.nivelesMax), "niveles");
  bien(G.acertadas <= G.respondidas && G.respondidas <= G.usadas.length && G.usadas.length - G.respondidas <= 1, "preguntas"); bien(new Set(G.usadas).size === G.usadas.length, "pregunta repetida");
  assert.deepEqual(JSON.parse(JSON.stringify(G)), G, `se guarda sin perder nada (${donde})`);
  if (G.fase !== "fin") bien(!t.includes("secreto") && !t.includes("ocultos") && v.fin === null && !(v.pregunta && G.fase === "pregunta" && "correcta" in v.pregunta), "la vista cuenta un secreto");
  bien(!G.cartas.some((c) => c.tipo === "sanos" ? c.fuentes.includes(G.secreto.fuente) : !c.fuentes.includes(G.secreto.fuente)), "una carta miente");
  const calle = { id: C[0], nombre: "x" }, fuente = { ...soho.fuentes[0], cerrada: false };
  const html = P.estadoHTML(v) + corchoHTML(v, soho) + F.map((id) => fichaHTML({ tipo: "fuente", id }, v, soho)).join("") + { categoria: () => P.categoriaHTML(v), nivel: () => P.nivelHTML(v), pregunta: () => P.preguntaHTML(v), respuesta: () => P.conCarta(P.preguntaHTML(v), v, soho), acciones: () => P.accionesHTML(v, { calle, fuente }) + (["caso", "abasto", "medida", "clausura"].includes(v.ultimo?.tipo) ? P.escenaHTML(v, soho) : ""), parte: () => P.parteHTML(v), fin: () => P.finHTML(v, soho, { ganadas: 1, jugadas: 1 }) }[v.fase]();
  bien(!/undefined|NaN|null|Infinity|\[object/.test(html), `texto roto: ${html.match(/.{60}(undefined|NaN|null|Infinity|\[object).{20}/)?.[0]}`);
}

/** @param pobre false da dinero y bombas de sobra, para llegar a lo que casi nunca pasa, como clausurarlo todo */
function aLoLoco(semilla, pobre) {
  const R = azar({ azar: semilla }), uno = (l) => l[Math.floor(R() * l.length)], quizas = (l) => (R() < 0.06 ? uno(RARO) : uno(l));
  let G = M.crear({ semilla, nivel: uno(MODOS), dificultad: uno(D), reloj: R() < 0.5 }), prohibidas = 0;
  const soloCierra = !pobre && semilla % 2 === 0; // así llegan a cerrarse las doce antes de perder
  for (let i = 0; G.fase !== "fin"; i++) {
    assert.ok(i < 5000, `la partida ${semilla} no acaba`);
    if (!pobre && G.fase === "acciones" && G.acciones === REGLAS.accionesPorRonda) { G.dinero += 200; for (const c of CATEGORIAS) if (R() < 0.6) G.progreso[c].bomba = true; }
    const natural = { categoria: "elegirCategoria", nivel: "elegirNivel", pregunta: "responder", respuesta: "continuar", parte: "continuar" }[G.fase] ?? (soloCierra && G.acciones ? "clausurar" : uno(["caso", "abasto", "medida", "clausurar", "terminarDia"]));
    const tipo = R() < 0.85 ? natural : uno(["elegirCategoria", "elegirNivel", "responder", "continuar", "caso", "abasto", "medida", "clausurar", "terminarDia", "marcar", ...RARO]);
    const accion = { tipo, categoria: quizas(CATEGORIAS), nivel: quizas(NIVELES), opcion: quizas([0, 1, 2, 3, null]), calle: quizas(C), fuente: quizas(soloCierra ? [...F.filter((f) => !(f in G.clausuradas)), F[0]] : F), cual: quizas(["higiene", "asistencia", "agua"]), marca: quizas([...MARCAS, null]) };
    const antes = JSON.stringify(G);
    try { const N = M.aplicar(G, accion); assert.equal(JSON.stringify(G), antes, "la partida recibida no cambia"); G = N; if (i % 11 === 0 || G.fase === "fin") revisar(G, `partida ${semilla}, jugada ${i}, ${tipo}`); } catch (e) { if (!(e instanceof Prohibido)) throw e; prohibidas++; assert.equal(JSON.stringify(G), antes, "una jugada prohibida no cambia nada"); }
  }
  return { G, prohibidas };
}

test("al azar: cincuenta partidas normales acaban bien y nunca hay un estado imposible", () => {
  let prohibidas = 0; for (let s = 1; s <= 50; s++) prohibidas += aLoLoco(s, true).prohibidas;
  assert.ok(prohibidas > 250, "se han intentado muchas jugadas prohibidas");
});

test("al azar: con dinero de sobra, incluso clausurando todas las fuentes", () => {
  let todas = 0; const finales = new Set();
  for (let s = 1; s <= 50; s++) { const { G } = aLoLoco(s * 13, false); finales.add(G.fin.motivo); if (Object.keys(G.clausuradas).length === F.length) todas++; }
  assert.ok(todas > 0, "alguna partida cierra las doce"); assert.ok(finales.has("victoria"), [...finales].join());
});
