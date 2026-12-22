import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { crearMotor, Prohibido } from "../engine/partida.js";
import { REGLAS as P, CATEGORIAS, DIFICULTADES } from "../engine/reglas.js";
import { fichaHTML } from "../ui/fichas.js";
import * as Pantallas from "../ui/pantallas.js";
import { corchoHTML, pistas } from "../ui/corcho.js";
import { jugar, tanda } from "../herramientas/simular.js";

const leer = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url)));
const soho = leer("soho.json"), preguntas = leer("preguntas.json"), M = crearMotor({ soho, preguntas });
const hacer = (G, ...as) => as.reduce((g, a) => M.aplicar(g, typeof a === "string" ? { tipo: a } : a), G);
const contestar = (G, categoria, bien = true) => {
  G = hacer(G, { tipo: "elegirCategoria", categoria });
  const c = G.pregunta.orden.indexOf(preguntas.find((p) => p.id === G.pregunta.id).correcta);
  return hacer(G, { tipo: "responder", opcion: bien ? c : (c + 1) % 4 });
};
const aAcciones = (G, bien = false) => hacer(contestar(hacer(contestar(G, "historia", bien), "continuar"), "historia", bien), "continuar");
const no = (G, a, m) => assert.throws(() => M.aplicar(G, a), (e) => e instanceof Prohibido && m.test(e.message));
/** Deja la partida en acciones con dinero y bombas, para probar sin jugar diez días. */
const preparada = (o = {}, bombas = 3) => { const G = aAcciones(M.crear({ semilla: 4, ...o })); G.dinero = 200; G.acciones = 50; CATEGORIAS.slice(0, bombas).forEach((c) => (G.progreso[c].bomba = true)); return G; };

test("empieza con lo que dicen las reglas", () => {
  const v = M.vista(M.crear({ semilla: 1, equipo: "  Los Watson " }));
  assert.deepEqual([v.equipo, v.dinero, v.dia, v.muertes, v.casos.length, v.porDescubrir, v.fase, v.limiteMuertes], ["Los Watson", 8, 1, 8, 3, 5, "categoria", 70]);
});

test("acertar da 3 £ y avanza; fallar o agotar el tiempo no da nada", () => {
  let G = contestar(M.crear({ semilla: 2 }), "quimica");
  assert.equal(G.dinero, 11); assert.equal(G.progreso.quimica.aciertos, 1);
  G = hacer(G, "continuar", { tipo: "elegirCategoria", categoria: "quimica" }, { tipo: "responder", opcion: null });
  assert.equal(G.dinero, 11); assert.equal(M.vista(G).pregunta.acierto, false); assert.equal(G.progreso.quimica.aciertos, 1);
});

test("modo familiar: el nivel se elige antes de cada pregunta, también en las pruebas", () => {
  let G = M.crear({ semilla: 6, nivel: "familiar" });
  no(G, { tipo: "elegirNivel", nivel: "nino" }, /no toca/);
  G.progreso.historia.aciertos = 2;
  for (const nivel of ["nino", "adulto"]) {
    G = hacer(G, { tipo: "elegirCategoria", categoria: "historia" });
    assert.deepEqual([G.fase, G.pregunta, M.vista(G).pendiente], ["nivel", null, "historia"]);
    assert.match(Pantallas.nivelHTML(M.vista(G)), /Prueba por la bomba/);
    no(G, { tipo: "elegirNivel", nivel: "familiar" }, /no existe/); no(G, { tipo: "responder", opcion: 0 }, /ninguna pregunta/);
    G = hacer(G, { tipo: "elegirNivel", nivel });
    const p = preguntas.find((x) => x.id === G.pregunta.id);
    assert.deepEqual([G.fase, G.pendiente, p.nivel, p.dificultad, G.pregunta.prueba], ["pregunta", null, nivel, 2, true]);
    assert.match(Pantallas.preguntaHTML(M.vista(G)), nivel === "nino" ? /Historia, Niño/ : /Historia, Adulto/);
    G = hacer(G, { tipo: "responder", opcion: null }, "continuar");
  }
  no(M.crear({ semilla: 6 }), { tipo: "elegirNivel", nivel: "nino" }, /no toca/);
});

test("dos aciertos abren la prueba, que da bomba y carta en vez de dinero, y se puede repetir", () => {
  let G = aAcciones(M.crear({ semilla: 3 }), true);
  assert.equal(G.dinero, 14);
  G = contestar(hacer(G, "terminarDia", "continuar"), "historia", false);
  assert.ok(G.pregunta.prueba && !G.progreso.historia.bomba);
  G = contestar(hacer(G, "continuar"), "historia");
  assert.ok(G.pregunta.prueba && G.progreso.historia.bomba && G.cartas.length === 1); assert.equal(G.dinero, 14);
});

test("las acciones cuestan, se acaban y se comprueban", () => {
  const G = aAcciones(M.crear({ semilla: 5 }));
  no(G, { tipo: "clausurar", fuente: "broad" }, /3 bombas/);
  let H = hacer(G, "caso", { tipo: "abasto", calle: soho.calles[0].id });
  assert.equal(H.dinero, 4); assert.equal(H.acciones, 1); assert.ok(H.casos.length > 3);
  no(H, { tipo: "abasto", calle: soho.calles[0].id }, /ya está investigada/); no(H, { tipo: "abasto", calle: "x" }, /Elige una calle/);
  no(H, { tipo: "medida", cual: "agua" }, /Falta 1 £/); no(H, { tipo: "medida", cual: "toString" }, /no existe/);
  H = hacer(H, "caso"); no(H, { tipo: "caso" }, /acciones/);
  no(M.crear({ semilla: 5 }), { tipo: "caso" }, /no toca/); no(G, { tipo: "constructor" }, /no existe/);
});

test("las medidas tienen tres niveles y sin muertes ocultas no se paga", () => {
  let G = preparada();
  G = hacer(G, ...Array(3).fill({ tipo: "medida", cual: "higiene" }));
  no(G, { tipo: "medida", cual: "higiene" }, /máximo/);
  while (G.secreto.ocultos.length) G = hacer(G, "caso");
  no(G, { tipo: "caso" }, /No queda/);
});

test("clausurar: irreversible, sube 6 £ cada vez y el precio no delata si se acertó", () => {
  for (const primera of ["broad", "king"]) {
    let G = preparada({ fuente: "broad" });
    assert.equal(M.vista(G).costes.clausura, 12);
    G = hacer(G, { tipo: "clausurar", fuente: primera });
    assert.equal(G.dinero, 188); assert.equal(M.vista(G).costes.clausura, 18);
    no(G, { tipo: "clausurar", fuente: primera }, /ya está clausurada/);
  }
});

test("los porcentajes de cada calle suman 100, con cuatro fuentes como mucho", () => {
  for (let s = 1; s <= 5; s++) {
    const G = hacer(preparada({ semilla: s }), ...soho.calles.map((c) => ({ tipo: "abasto", calle: c.id })));
    for (const de of Object.values(M.vista(G).abasto)) { assert.equal(de.reduce((a, x) => a + x.pct, 0), 100); assert.ok(de.every((x, i) => !i || x.pct <= de[i - 1].pct)); assert.ok(de.length <= 4 && de.every((x) => x.pct >= 5)); }
  }
});

test("las cartas nunca descartan a la culpable ni la señalan", () => {
  for (let s = 1; s <= 150; s++) {
    let G = M.crear({ semilla: s });
    for (const c of CATEGORIAS) for (let i = 0; i < 3; i++) { G = hacer(contestar(G, c), "continuar"); if (G.fase === "acciones") G = hacer(G, "terminarDia", "continuar"); if (G.fase === "fin") break; }
    const mala = G.secreto.fuente;
    for (const c of G.cartas) c.tipo === "sanos" ? assert.ok(!c.fuentes.includes(mala)) : assert.ok(c.fuentes.includes(mala) && c.fuentes.length === 2);
    if (G.cartas.length >= 4) assert.equal(G.cartas[3].tipo, "lejos");
    const sanas = G.cartas.filter((c) => c.tipo === "sanos").flatMap((c) => c.fuentes);
    assert.equal(new Set(sanas).size, sanas.length);
  }
});

test("la vista pública no contiene la fuente, los casos ocultos ni la respuesta", () => {
  let G = hacer(M.crear({ semilla: 8 }), { tipo: "elegirCategoria", categoria: "cultura" });
  const v = M.vista(G), texto = JSON.stringify(v);
  assert.ok(!("secreto" in v) && !("azar" in v) && !("usadas" in v) && v.fin === null);
  assert.equal(JSON.stringify(v).match(/"(fuente|secreto|culpable|correcta)":/), null);
  assert.deepEqual(Object.keys(v.pregunta).sort(), ["categoria", "enunciado", "nivel", "opciones", "prueba"]);
  for (const c of G.secreto.ocultos) assert.ok(!texto.includes(`"nombre":"${c.nombre}","edad":${c.edad},`));
  G = hacer(preparada({ fuente: "dean" }), { tipo: "clausurar", fuente: "dean" });
  assert.ok(!/culpable|acert(ó|aste)|control"/.test(JSON.stringify(M.vista(G))));
});

test("las fichas y pantallas no cuentan el origen de una fuente hasta el final", () => {
  let G = hacer(preparada({ fuente: "broad" }), ...soho.calles.slice(0, 20).map((c) => ({ tipo: "abasto", calle: c.id })), { tipo: "clausurar", fuente: "broad" });
  const v = M.vista(G);
  for (const f of soho.fuentes) assert.ok(!/plano de John Snow|inventada|contaminada/i.test(fichaHTML({ tipo: "fuente", id: f.id }, v, soho)), f.id);
  for (const c of v.casos) assert.ok(fichaHTML({ tipo: "casa", id: c.domicilio }, v, soho).includes(c.nombre));
  assert.match(fichaHTML({ tipo: "fuente", id: "broad" }, { ...v, culpable: "broad" }, soho), /Era la fuente contaminada/);
  assert.ok(!Pantallas.estadoHTML({ ...v, equipo: "<b>" }).includes("undefined"));
});

test("aplicar no cambia la partida recibida, ignora acciones repetidas y sobrevive a guardarse", () => {
  const G = aAcciones(M.crear({ semilla: 11 })), antes = JSON.stringify(G);
  const H = hacer(G, { tipo: "caso", id: "m1" });
  assert.equal(JSON.stringify(G), antes);
  assert.equal(M.aplicar(H, { tipo: "caso", id: "m1" }), H);
  assert.deepEqual(hacer(JSON.parse(antes), { tipo: "caso", id: "m1" }), H);
});

test("final: se gana con la fuente cerrada, cinco bombas y dos partes buenos", () => {
  let G = hacer(preparada({ fuente: "poland" }, 5), { tipo: "clausurar", fuente: "poland" });
  let dias = 0; while (G.fase !== "fin") { G = hacer(G, "terminarDia"); dias++; if (G.fase === "parte") G = aAcciones(hacer(G, "continuar")); }
  const v = M.vista(G);
  assert.ok(v.fin.gana && dias >= 2 && dias <= 5, `${dias} días`);
  assert.equal(v.fin.fuente, "poland"); assert.equal(v.fin.casos.length, v.muertes); assert.match(Pantallas.finHTML(v, soho), /Habéis parado/);
  no(G, { tipo: "continuar" }, /no se puede/);
  // Sin las cinco bombas no se gana aunque la fuente esté cerrada.
  let H = hacer(preparada({ fuente: "poland" }, 4), { tipo: "clausurar", fuente: "poland" });
  while (H.fase !== "fin") { H = hacer(H, "terminarDia"); if (H.fase === "parte") H = aAcciones(hacer(H, "continuar")); }
  assert.ok(!H.fin.gana && H.fin.motivo === "tiempo");
});

test("cada acción tiene su escena, con la casa o la fuente que toca", () => {
  const G = preparada({ fuente: "dean" }), ver = (a, paso) => { const v = M.vista(hacer(G, a)), h = Pantallas.escenaHTML(v, soho, paso); assert.ok(h.includes("<svg") && !/undefined|NaN/.test(h), a.tipo); return [v, h]; };
  const [v, h] = ver({ tipo: "caso" }), casa = soho.domicilios.find((d) => d.id === v.ultimo.casas[0]);
  assert.ok(h.includes(soho.calles.find((c) => c.id === casa.calle).nombre) && h.includes(v.casos.at(-v.ultimo.casas.length).nombre));
  for (const c of soho.calles) assert.ok(ver({ tipo: "abasto", calle: c.id })[1].includes(c.nombre));
  for (const cual of ["higiene", "asistencia", "agua"]) assert.match(ver({ tipo: "medida", cual })[1], /(35|20|18) % menos/);
  assert.match(ver({ tipo: "clausurar", fuente: "dean" })[1], /CLAUSURADA/);
  assert.equal(ver({ tipo: "clausurar", fuente: "dean" })[1].replaceAll("Dean", ""), ver({ tipo: "clausurar", fuente: "king" })[1].replaceAll("King", ""), "la escena no delata si se acertó");
});

test("final: sin hacer nada se pierde", () => {
  for (let s = 1; s <= 20; s++) { let G = M.crear({ semilla: s }); while (G.fase !== "fin") { G = hacer(aAcciones(G), "terminarDia"); if (G.fase === "parte") G = hacer(G, "continuar"); } assert.ok(!G.fin.gana && G.ronda <= DIFICULTADES[G.dificultad].dias); }
});

test("equilibrio: con un 65 % de aciertos se gana unas siete de cada diez", () => {
  const r = tanda(150, { acierto: 0.65 });
  assert.ok(r.gana > 58 && r.gana < 84, JSON.stringify(r));
  assert.deepEqual(jugar(77), jugar(77));
});

test("el corcho pincha cartas, calles y fuentes descartadas sin revelar la culpable", () => {
  const G = hacer(preparada({ fuente: "dean" }), { tipo: "abasto", calle: soho.calles[2].id }, { tipo: "clausurar", fuente: "dean" });
  G.cartas = [{ categoria: "historia", tipo: "sanos", fuentes: ["king"], grupo: "Unas" }, { categoria: "quimica", tipo: "lejos", fuentes: ["dean", "broad"], lugar: "Chelsea" }];
  const v = M.vista(G), h = corchoHTML(v, soho);
  assert.equal(h.match(/data-hacer="verFuente"/g).length, 12); assert.equal(h.match(/Descartada/g).length, 1);
  assert.ok(h.includes('data-hilos="dean broad"') && h.includes(soho.calles[2].nombre) && h.includes("Clausurada, día 1"));
  assert.ok(!/undefined|NaN|contaminada|culpable/.test(h)); assert.equal(pistas(v), 3);
});
