import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as Q from "../engine/equipos.js";
import { exportarEquipos, importarEquipos, exportarCSV, leerPreguntas, falloDe, juntar } from "../engine/archivos.js";
import { crearMotor } from "../engine/partida.js";
import { CATEGORIAS } from "../engine/reglas.js";

const de = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const soho = de("soho"), banco = de("preguntas"), M = crearMotor({ soho, preguntas: banco });
const grupoDe = (id) => { const p = banco.find((x) => x.id === id); return `${p.categoria} ${p.nivel}`; };
const abre = (G) => { try { return Boolean(M.vista(G)); } catch { return false; } };
const con = (...nombres) => nombres.reduce((D, n, i) => Q.crearEquipo(D, { id: `e${i + 1}`, nombre: n, ahora: i }), Q.vacio());
/** Juega hasta el final acertándolo todo, o nada. */
function jugar(G, acierta = true) {
  while (G.fase !== "fin") {
    if (G.fase === "categoria") G = M.aplicar(G, { tipo: "elegirCategoria", categoria: CATEGORIAS[G.respondidas % 5] });
    else if (G.fase === "pregunta") { const p = banco.find((x) => x.id === G.pregunta.id), bien = G.pregunta.orden.indexOf(p.correcta); G = M.aplicar(G, { tipo: "responder", opcion: acierta ? bien : (bien + 1) % 4 }); }
    else G = M.aplicar(G, { tipo: G.fase === "acciones" ? "terminarDia" : "continuar" });
  }
  return G;
}

test("equipos: los nombres no se repiten y se limpian", () => {
  const D = con("Los  Watson ");
  assert.equal(D.equipos[0].nombre, "Los Watson"); assert.equal(Q.porNombre(D, "los watson").id, "e1");
  assert.throws(() => Q.crearEquipo(D, { id: "x", nombre: "LOS WATSON", ahora: 0 }), Q.NoSePuede);
  assert.equal(Q.renombrar(D, "e1", "Snow", 5).equipos[0].nombre, "Snow"); assert.equal(D.equipos[0].nombre, "Los Watson");
  assert.throws(() => Q.renombrar(con("A", "B"), "e2", "a", 5), Q.NoSePuede);
});

test("equipos: varias partidas a medias, con un tope, y la terminada pasa a resultados una sola vez", () => {
  let D = con("A", "B"); const G = M.crear({ semilla: 1 });
  for (let i = 0; i < Q.MAX_PARTIDAS; i++) D = Q.guardarPartida(D, "e1", { id: `p${i}`, G, ahora: 10 + i, grupoDe });
  assert.throws(() => Q.guardarPartida(D, "e1", { id: "otra", G, ahora: 20, grupoDe }), Q.NoSePuede);
  D = Q.guardarPartida(D, "e2", { id: "suya", G, ahora: 30, grupoDe });
  assert.equal(Q.aMedias(D)[0].id, "suya"); assert.equal(Q.recientes(D)[0].id, "e2");
  const F = jugar(G), guardar = (x, t) => Q.guardarPartida(x, "e1", { id: "p0", G: F, ahora: t, grupoDe });
  D = guardar(guardar(D, 40), 41);
  const e = Q.equipoDe(D, "e1"), s = Q.estadisticas(e, banco);
  assert.equal(e.partidas.length, Q.MAX_PARTIDAS - 1); assert.equal(e.resultados.length, 1);
  assert.equal(s.jugadas, 1); assert.equal(s.acertadas, F.respondidas); assert.equal(Object.values(s.categorias).reduce((a, c) => a + c.aciertos, 0), F.respondidas);
  assert.deepEqual(Q.equipoDe(D, "e2").preguntas, {}, "el historial de un equipo no toca el de otro");
});

test("historial: cuenta lo visto a medias, y al borrar una partida no se pierde", () => {
  let D = con("A"), G = M.crear({ semilla: 2 }); G = M.aplicar(G, { tipo: "elegirCategoria", categoria: "historia" });
  const id = G.pregunta.id;
  D = Q.guardarPartida(D, "e1", { id: "p", G, ahora: 1, grupoDe });
  assert.deepEqual(Q.exposicionDe(D.equipos[0]), { [id]: 1 });
  D = Q.borrarPartida(D, "e1", "p", 7, grupoDe);
  assert.deepEqual(Q.exposicionDe(D.equipos[0]), { [id]: 1 }); assert.deepEqual(D.equipos[0].preguntas[id], { e: 1, veces: 1, aciertos: 0, ultima: 7 });
  assert.equal(D.equipos[0].resultados.length, 0);
});

test("historial: en partidas seguidas casi no se repiten preguntas", () => {
  const repetidas = (conMemoria) => {
    let D = con("A"), n = 0; const vistas = new Set();
    for (let i = 0; i < 4; i++) {
      const F = jugar(M.crear({ semilla: 100 + i, exposicion: conMemoria ? Q.exposicionDe(D.equipos[0]) : {} }), i % 2 === 0);
      for (const id of F.usadas) { if (vistas.has(id)) n++; vistas.add(id); }
      D = Q.guardarPartida(D, "e1", { id: `p${i}`, G: F, ahora: i, grupoDe });
    }
    return n;
  };
  const sin = repetidas(false), con4 = repetidas(true);
  assert.ok(con4 < sin * 0.75, `con memoria ${con4}, sin memoria ${sin}`);
});

test("archivo de equipos: ida y vuelta sin perder nada, y queda el más reciente", () => {
  let D = con("A", "B"); D = Q.guardarPartida(D, "e1", { id: "p", G: M.crear({ semilla: 3, equipo: "A" }), ahora: 9, grupoDe }); D = Q.guardarPartida(D, "e1", { id: "q", G: jugar(M.crear({ semilla: 4, equipo: "A" })), ahora: 10, grupoDe });
  const texto = exportarEquipos(D.equipos), r = importarEquipos(Q.vacio(), texto, abre);
  assert.deepEqual(r.D, D); assert.equal(r.resumen.nuevos, 2);
  assert.equal(importarEquipos(D, texto, abre).resumen.iguales, 2);
  const viejo = structuredClone(D); viejo.equipos[0].cambio = 1; viejo.equipos[0].resultados = [];
  assert.equal(importarEquipos(viejo, texto, abre).D.equipos.find((e) => e.id === "e1").resultados.length, 1);
  assert.equal(importarEquipos(D, exportarEquipos(viejo.equipos), abre).D.equipos[0].resultados.length, 1);
  const otro = con("a"); otro.equipos[0].id = "distinto";
  assert.equal(importarEquipos(D, exportarEquipos(otro.equipos), abre).D.equipos.at(-1).nombre, "a (2)");
});

test("archivo de equipos: lo dañado o malicioso no entra", () => {
  const D = con("A"), mal = (t) => assert.throws(() => importarEquipos(D, t, abre), Q.NoSePuede);
  mal("hola"); mal("{}"); mal('{"tipo":"john-snow/equipos","version":99,"equipos":[]}'); mal('{"tipo":"john-snow/equipos","version":1,"equipos":[{"id":"x"}]}');
  let E = Q.guardarPartida(con("B"), "e1", { id: "p", G: { ...M.crear({ semilla: 3 }), dinero: "<img src=x onerror=alert(1)>" }, ahora: 9, grupoDe }); E.equipos[0].id = "z"; mal(exportarEquipos(E.equipos));
  E = Q.guardarPartida(con("B"), "e1", { id: "p", G: { ...M.crear({ semilla: 3 }), version: 1 }, ahora: 9, grupoDe }); E.equipos[0].id = "z";
  const r = importarEquipos(D, exportarEquipos(E.equipos), abre); assert.equal(r.resumen.perdidas, 1); assert.equal(r.D.equipos[1].partidas.length, 0);
});

test("preguntas en CSV y JSON: el banco entero va y vuelve igual", () => {
  for (const p of banco) assert.equal(falloDe(p), "", p.id);
  for (const texto of [exportarCSV(banco), exportarCSV(banco).replace(/\r\n/g, "\n"), JSON.stringify(banco), JSON.stringify({ preguntas: banco })]) { const r = leerPreguntas(texto); assert.deepEqual(r.fallos, []); assert.deepEqual(r.buenas, banco); }
  const rara = { ...banco[0], id: "rara", enunciado: '¿Qué dijo "Snow"; o no?\nSegunda línea', respuestas: ["=1+1", "-3", "'=x", "b;c"], etiquetas: [] };
  assert.deepEqual(leerPreguntas(exportarCSV([rara])).buenas, [rara]);
});

test("preguntas de fuera: se rellena lo que puede faltar y se explica lo que falla", () => {
  const cab = "Categoría,Nivel,Dificultad,Enunciado,Respuesta correcta,Respuesta 2,Respuesta 3,Respuesta 4";
  const r = leerPreguntas(`${cab}\nQuímica,Niño,1,"¿Uno, o dos?",a,b,c,d\nmates,nino,1,¿x?,a,b,c,d\nhistoria,adulto,1,¿x?,a,a,c,d\n`);
  assert.equal(r.buenas.length, 1); assert.equal(r.buenas[0].categoria, "quimica"); assert.equal(r.buenas[0].nivel, "nino"); assert.equal(r.buenas[0].estado, "revisada"); assert.match(r.buenas[0].id, /^propia-/);
  assert.equal(r.fallos.length, 2); assert.match(r.fallos[1], /repetidas/);
  assert.throws(() => leerPreguntas("a;b\n1;2"), Q.NoSePuede); assert.throws(() => leerPreguntas(""), Q.NoSePuede);
  assert.notEqual(falloDe({ ...banco[0], fuente: "javascript:alert(1)" }), "");
  const j = juntar(banco, [{ ...banco[0], enunciado: "otra" }, { ...banco[0], id: "nueva" }]); assert.equal(j.length, banco.length + 1); assert.equal(j[0].enunciado, "otra");
});
