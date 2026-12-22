import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { encuadrar, acercar, mover, centrar, escala, ZOOM_MAX } from "../ui/camara.js";
import { fichaHTML, agruparCasos } from "../ui/fichas.js";
import { vistaVacia, descubrirCaso, investigarCalle, clausurar } from "../ui/prueba.js";

const leer = (f) => fs.readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8");
const soho = JSON.parse(leer("soho.json")), base = leer("soho-base.svg");
const plano = { ancho: soho.ancho, alto: soho.alto };
const dentro = (p, m = 20) => p.x >= m && p.y >= m && p.x <= plano.ancho - m && p.y <= plano.alto - m;
const casi = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m ?? ""} ${a} ≠ ${b}`);

test("mapa: doce fuentes, ocho documentadas y cuatro inventadas", () => {
  assert.equal(soho.fuentes.length, 12);
  assert.equal(new Set(soho.fuentes.map((f) => f.id)).size, 12);
  assert.deepEqual(soho.fuentes.filter((f) => f.origen === "inventada").map((f) => f.id).sort(), ["berwick", "carnaby", "king", "marshall"]);
  assert.ok(soho.fuentes.every((f) => dentro(f)));
});

test("mapa: las calles tienen trazado, población, distancias y al menos tres domicilios", () => {
  assert.equal(soho.calles.length, 36);
  for (const c of soho.calles) {
    assert.ok(c.d.startsWith("M") && c.poblacion > 0, c.nombre);
    assert.equal(c.dist.length, 12);
    assert.ok(c.dist.every((d) => d > 0 && d < 30), c.nombre);
    assert.ok(soho.domicilios.filter((d) => d.calle === c.id).length >= 3, c.nombre);
  }
});

test("mapa: domicilios únicos, dentro del plano, sin pisarse ni tapar fuentes", () => {
  const ds = soho.domicilios, calles = new Set(soho.calles.map((c) => c.id));
  assert.equal(new Set(ds.map((d) => d.id)).size, ds.length);
  assert.equal(new Set(ds.map((d) => `${d.calle} ${d.num}`)).size, ds.length);
  ds.forEach((d, i) => {
    assert.ok(calles.has(d.calle) && dentro(d), d.id);
    assert.ok(soho.fuentes.every((f) => Math.hypot(f.x - d.x, f.y - d.y) > 28), d.id);
    for (const o of ds.slice(i + 1)) assert.ok(Math.hypot(o.x - d.x, o.y - d.y) > 15, `${d.id} y ${o.id}`);
  });
});

test("el dibujo de fondo no contiene fuentes ni pistas", () => {
  assert.ok(!/fuente|bomba|contaminada|histor|inventada/i.test(base));
  assert.ok(base.includes(`viewBox="0 0 ${plano.ancho} ${plano.alto}"`));
});

test("cámara: encuadrar enseña el plano entero en cualquier pantalla", () => {
  for (const [a, h] of [[1136, 900], [390, 312], [2700, 900], [400, 900]]) {
    const c = encuadrar(plano, a, h);
    assert.ok(c.x <= 0 && c.y <= 0 && c.x + c.w >= plano.ancho - 1e-6 && c.y + c.h >= plano.alto - 1e-6);
    casi(c.w / c.h, a / h);
  }
});

test("cámara: el zoom deja quieto el punto señalado y respeta los topes", () => {
  const A = 1136, H = 900, c0 = acercar(encuadrar(plano, A, H), 2, 0.5, 0.5, plano, A, H);
  const c1 = acercar(c0, 1.4, 0.3, 0.6, plano, A, H);
  casi(c0.x + c0.w * 0.3, c1.x + c1.w * 0.3); casi(c0.y + c0.h * 0.6, c1.y + c1.h * 0.6);
  const todo = encuadrar(plano, A, H);
  casi(acercar(c0, 1000, 0.5, 0.5, plano, A, H).w, todo.w / ZOOM_MAX);
  assert.deepEqual(acercar(c0, 0.001, 0.2, 0.9, plano, A, H), todo);
});

test("cámara: no se puede salir del plano", () => {
  const c = acercar(encuadrar(plano, 1000, 800), 3, 0.5, 0.5, plano, 1000, 800);
  for (const m of [mover(c, -50, -50, plano), mover(c, 50, 50, plano), centrar(c, -900, 9000, plano)])
    assert.ok(m.x >= 0 && m.y >= 0 && m.x + m.w <= plano.ancho + 1e-6 && m.y + m.h <= plano.alto + 1e-6);
});

test("la barra de escala mide lo que dice", () => {
  const c = encuadrar(plano, 1136, 900), e = escala(c, soho.metrosPorUnidad, 1136);
  assert.ok(e.px <= 150 && e.px > 40);
  casi(e.px * (c.w / 1136) * soho.metrosPorUnidad, e.metros);
});

test("casos del mismo domicilio se juntan en un marcador", () => {
  const g = agruparCasos([{ domicilio: "a" }, { domicilio: "b" }, { domicilio: "a" }]);
  assert.deepEqual([...g].map(([d, c]) => [d, c.length]), [["a", 2], ["b", 1]]);
});

test("fichas: muestran lo descubierto y nunca el origen de la fuente", () => {
  const v = vistaVacia();
  for (let i = 0; i < 40; i++) descubrirCaso(v, soho);
  for (const c of soho.calles) investigarCalle(v, soho, c.id);
  clausurar(v, "carnaby");
  for (const f of soho.fuentes) assert.ok(!/hist[oó]rica|inventada|contaminada/i.test(fichaHTML({ tipo: "fuente", id: f.id }, v, soho)), f.id);
  assert.match(fichaHTML({ tipo: "fuente", id: "carnaby" }, v, soho), /Clausurada el día 1/);
  for (const c of v.casos) assert.ok(fichaHTML({ tipo: "casa", id: c.domicilio }, v, soho).includes(c.nombre));
  for (const de of Object.values(v.abasto)) assert.equal(de.reduce((a, x) => a + x.pct, 0), 100);
});

test("fichas: el texto se escapa y sin datos se dice", () => {
  const v = vistaVacia(), domicilio = soho.domicilios[0].id;
  v.casos.push({ domicilio, nombre: "<img onerror=1>", edad: 1, oficio: null, dia: 2 });
  const h = fichaHTML({ tipo: "casa", id: domicilio }, v, soho);
  assert.ok(!h.includes("<img") && h.includes("1 año<") && h.includes("Todavía no se sabe"));
});
