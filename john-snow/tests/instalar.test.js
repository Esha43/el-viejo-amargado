import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { calcular, cabecera, huella } from "../herramientas/version.js";
import { masCercana } from "../ui/mando.js";

const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("la copia sin internet está al día (si falla: npm run version)", () => {
  assert.ok(leer("sw.js").includes(cabecera(calcular())));
});

test("la copia lleva todo lo que piden las páginas, y nada viene de fuera", () => {
  const { archivos } = calcular(), lista = new Set(archivos);
  for (const f of archivos.filter((x) => /\.(html|css|js|json)$/.test(x) && !x.includes(".min."))) {
    const texto = leer(f), base = new URL(f, "http://x/");
    const piden = f.endsWith(".html") ? [...texto.matchAll(/(?:src|href)="([^"]+)"/g)] : f.endsWith(".css") ? [...texto.matchAll(/url\("?([^")]+)"?\)/g)] : f === "manifest.json" ? [...texto.matchAll(/"src": "([^"]+)"/g)] : f.endsWith(".js") ? [...texto.matchAll(/(?:from|import\() ?"(\.[^"]+)"/g)] : [];
    for (const [, r] of piden) {
      const u = new URL(r, base); assert.equal(u.host, "x", `${f} pide ${r}`);
      assert.ok(lista.has(u.pathname.slice(1)), `${f} pide ${r}, que no está en la copia`);
      assert.ok(existsSync(new URL(`..${u.pathname}`, import.meta.url)));
    }
  }
});

test("los juegos de la misma web no se borran la copia unos a otros", () => {
  for (const [f, prefijo] of [["sw.js", "john-snow-"], ["../imaginaria/sw.js", "imaginaria-"], ["../sport-model/sw.js", "sportmodel-"]]) assert.match(leer(f), new RegExp(`startsWith\\(["']${prefijo}["']\\)`), f);
});

test("las flechas van a lo que está más cerca en esa dirección", () => {
  const c = (left, top, w = 100, h = 40) => ({ left, top, right: left + w, bottom: top + h });
  const lista = [c(0, 0), c(0, 50), c(120, 50), c(0, 100), c(400, 0, 100, 200)];
  assert.equal(masCercana(lista[0], lista, [0, 1]), 1);
  assert.equal(masCercana(lista[1], lista, [1, 0]), 2);
  assert.equal(masCercana(lista[2], lista, [1, 0]), 4);
  assert.equal(masCercana(lista[3], lista, [0, -1]), 1);
  assert.equal(masCercana(lista[0], lista, [-1, 0]), -1);
  assert.equal(masCercana(lista[4], lista, [-1, 0]), 2);
});

test("la copia para teles antiguas está al día y no lleva nada que no entiendan", () => {
  for (const f of ["app.js", "movil.js", "tema.css", "movil.css", "fuentes.css"]) assert.ok(leer(`antiguo/${f}`).startsWith(`/* ${huella()} `), `${f}: npm run version`);
  // La de las LG de 2016 y 2017: ni variables, ni rejilla, ni clases o funciones flecha.
  for (const f of ["tele-app.js", "tele-tema.css", "tele-fuentes.css"]) assert.ok(leer(`antiguo/${f}`).startsWith(`/* ${huella()} `), `${f}: npm run version`);
  assert.doesNotMatch(leer("antiguo/tele-tema.css"), /var\(|[^n]max\(|:has\(|display: grid|(?:^|[ ;{])(?:gap|inset|padding-inline|padding-block):/m);
  assert.ok(!/\)=>|[;}]class |[;{}]const /.test(leer("antiguo/tele-app.js")), "tele-app.js lleva JavaScript nuevo");
  for (const f of ["app.js", "movil.js", "peerjs.min.js"]) assert.doesNotMatch(leer(`antiguo/${f}`), /\?\?=|[\w)\]]\?\.[a-zA-Z_$([]/, f);
  for (const f of ["tema.css", "movil.css"]) assert.doesNotMatch(leer(`antiguo/${f}`), /[^n]max\(|[^-]\bmin\(|:has\(|:is\(|focus-visible|[{; ]inset:/, f);
});
