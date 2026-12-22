import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { crearMotor } from "../engine/partida.js";
import { cuotas, focos, usuarios, avanzar } from "../engine/epidemia.js";

const leer = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url)));
const soho = leer("soho.json"), M = crearMotor({ soho, preguntas: leer("preguntas.json") }), F = soho.fuentes.map((f) => f.id);
const suma = (l) => l.reduce((a, b) => a + b, 0), casi = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);
/** Media de varias epidemias sin equipo: enfermos y muertes al cabo de `dias`. `antes` prepara la partida. */
function media(dias, antes = () => {}, n = 60) {
  const r = { enfermos: 0, muertes: 0 };
  for (let s = 1; s <= n; s++) { const G = M.crear({ semilla: s * 31 }); for (let d = 0; d < dias; d++) { if (d === 3) antes(G); avanzar(G, soho); } r.enfermos += G.enfermos / n; r.muertes += G.muertes / n; }
  return r;
}
const cerrarBuena = (G) => { G.clausuradas[G.secreto.fuente] = 3; };
/** Cierra las dos fuentes inocentes con más gente. */
const cerrarMalas = (G) => { const q = cuotas(G, soho); F.map((f, j) => [f, suma(soho.calles.map((c, i) => c.poblacion * q[i][j]))]).filter((x) => x[0] !== G.secreto.fuente).sort((a, b) => b[1] - a[1]).slice(0, 2).forEach(([f]) => (G.clausuradas[f] = 3)); };

test("epidemia: las cuentas cuadran cada día y nada es negativo", () => {
  for (let s = 1; s <= 10; s++) {
    const G = M.crear({ semilla: s });
    for (let d = 0; d < 16; d++) {
      avanzar(G, soho);
      const S = G.secreto;
      casi(suma(S.enfermos), G.enfermos); casi(suma(focos(G, soho)), 1);
      for (const l of [S.contagiados, S.incubando, S.enfermos, ...S.cola]) assert.ok(l.length === soho.calles.length && l.every((x) => x >= 0 && Number.isFinite(x)));
      assert.equal(G.casos.length + S.ocultos.length, G.muertes);
    }
  }
});

test("epidemia: cerrar una fuente inocente la empeora y cerrar la buena la frena poco a poco", () => {
  const nada = media(12), mal = media(12, cerrarMalas), bien = media(12, cerrarBuena);
  assert.ok(mal.enfermos > nada.enfermos * 1.3 && mal.muertes > nada.muertes, "empeora");
  assert.ok(bien.enfermos < nada.enfermos / 3, "frena");
  const alCerrar = media(3), pronto = media(5, cerrarBuena);
  assert.ok(pronto.enfermos > alCerrar.enfermos * 0.7, "no baja de golpe");
  assert.ok(bien.muertes > pronto.muertes, "las muertes en camino siguen llegando");
});

test("epidemia: al clausurar, los vecinos se reparten entre varias fuentes y no todos van a la contaminada", () => {
  const G = M.crear({ semilla: 6, fuente: "broad" }), antes = usuarios(G, soho);
  G.clausuradas = { poland: 1, marshall: 1 };
  for (const q of cuotas(G, soho)) { casi(suma(q), 1); assert.equal(q[F.indexOf("poland")], 0); }
  const total = suma(soho.calles.map((c) => c.poblacion));
  assert.ok(usuarios(G, soho) > antes && usuarios(G, soho) < total * 0.6);
  G.clausuradas = Object.fromEntries(F.map((f) => [f, 1])); avanzar(G, soho);
  assert.ok(Number.isFinite(G.enfermos), "con todas cerradas tampoco falla");
});

test("epidemia: las tres mejoras sirven siempre y cada una hace lo suyo", () => {
  const con = (cual, cerrar) => media(12, (G) => { if (cerrar) cerrarBuena(G); if (cual) G.niveles[cual] = 2; });
  for (const cerrar of [false, true]) {
    const sin = con(null, cerrar);
    for (const m of ["higiene", "agua"]) assert.ok(con(m, cerrar).enfermos < sin.enfermos * 0.96, `${m} ${cerrar}`);
    assert.ok(con("asistencia", cerrar).muertes < sin.muertes);
  }
  assert.ok(con("agua", false).enfermos < con("higiene", false).enfermos, "con la fuente abierta manda el agua");
  assert.ok(con("higiene", true).enfermos < con("agua", true).enfermos, "con la fuente cerrada manda la higiene");
});

test("pistas: al principio están dispersas y se concentran con los días", () => {
  const parte = (muertes) => { let t = 0; for (let s = 1; s <= 80; s++) { const G = M.crear({ semilla: s }), f = F.indexOf(G.secreto.fuente); G.muertes = muertes; const w = focos(G, soho); t += suma(w.map((x, i) => x * G.secreto.inicial[i][f])) / 80; } return t; };
  assert.ok(parte(8) < parte(15) && parte(15) < parte(25));
  // Mirar solo qué fuente tiene más muertes cerca no basta: el primer día acierta como mucho una de cada tres veces.
  const D = new Map(soho.domicilios.map((d) => [d.id, d])); let aciertos = 0;
  for (let s = 1; s <= 300; s++) {
    const G = M.crear({ semilla: s * 7919 }), n = F.map(() => 0);
    for (const c of [...G.casos, ...G.secreto.ocultos]) { const d = D.get(c.domicilio), l = soho.fuentes.map((f) => Math.hypot(f.x - d.x, f.y - d.y)); n[l.indexOf(Math.min(...l))]++; }
    if (n[F.indexOf(G.secreto.fuente)] === Math.max(...n)) aciertos += 1 / n.filter((x) => x === Math.max(...n)).length;
  }
  assert.ok(aciertos / 300 < 0.34, `${aciertos / 3} %`);
});

test("azar: todas las fuentes salen elegidas con frecuencia parecida", () => {
  const n = Object.fromEntries(F.map((f) => [f, 0]));
  for (let s = 0; s < 2400; s++) n[M.crear({ semilla: s * 7919 + 3 }).secreto.fuente]++;
  for (const f of F) assert.ok(n[f] > 140 && n[f] < 260, `${f}: ${n[f]}`);
});

test("vista: tras clausurar se ve de dónde bebe ahora la calle, sin decir si se acertó", () => {
  let G = M.crear({ semilla: 5 }); G.fase = "acciones"; G.dinero = 99; for (const c of ["historia", "quimica", "ciencias"]) G.progreso[c].quesito = true;
  const calle = soho.calles[0].id; G = M.aplicar(G, { tipo: "abasto", calle });
  assert.deepEqual(M.vista(G).abastoHoy, {});
  const suya = G.abasto[calle][0].fuente; G = M.aplicar(G, { tipo: "clausurar", fuente: suya });
  const hoy = M.vista(G).abastoHoy[calle];
  assert.equal(suma(hoy.map((x) => x.pct)), 100); assert.ok(!hoy.some((x) => x.fuente === suya));
});
