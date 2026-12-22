import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { crearMotor } from "../engine/partida.js";
import { Sala, limpiar, portavoz, ganadora, MAX_JUGADORES } from "../net/sala.js";
import { qrSVG, textoAccion, votosHTML } from "../ui/sala.js";
import { normalizarCodigo, nuevoCodigo } from "../net/red.js";

const leer = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url)));
const soho = leer("soho.json"), M = crearMotor({ soho, preguntas: leer("preguntas.json") });
/** Una tele de mentira: el motor de verdad y los mensajes en listas. */
function montar(nombres = ["Ana", "Luis", "Marta"], opciones = {}) {
  const t = { G: M.crear({ semilla: 5, ...opciones }), escena: false, buzon: {}, jugadas: [] };
  const juego = {
    situacion: () => { const v = M.vista(t.G); return { fase: t.escena ? "escena" : v.fase, dia: v.dia, vista: v, queda: null }; },
    probar: (a) => { M.aplicar(t.G, a); }, jugar: (a) => { t.jugadas.push(a); t.G = M.aplicar(t.G, a); t.sala.nuevaDecision(); },
    seguir: () => juego.jugar({ tipo: "continuar" }), nueva: (d) => { t.nueva = d; }, retomar() {}, corcho() { t.corcho = true; },
    marcar: (fuente, marca) => { t.G = M.aplicar(t.G, { tipo: "marcar", fuente, marca }); t.sala.emitir(); },
  };
  t.sala = new Sala({ juego, enviar: (a, m) => (t.buzon[a] ??= []).push(structuredClone(m)), alCambiar() {}, gracia: 0.01 });
  for (const n of nombres) assert.equal(t.sala.entrar(n, n), null);
  t.manda = (quien, msg, decision = t.sala.decision) => t.sala.recibir(quien, { decision, ...msg });
  t.vota = (quien, accion) => t.manda(quien, { t: "voto", accion });
  t.ultimo = (quien) => t.buzon[quien].at(-1);
  return t;
}
const cat = (categoria) => ({ tipo: "elegirCategoria", categoria }), pausa = () => new Promise((r) => setTimeout(r, 30));

test("portavoz: cambia cada día y se salta a quien no está conectado", () => {
  const m = ["a", "b", "c"].map((token) => ({ token, conectado: true }));
  assert.deepEqual([1, 2, 3, 4].map((d) => portavoz(m, d)), ["a", "b", "c", "a"]);
  m[1].conectado = false; assert.equal(portavoz(m, 2), "c");
  assert.equal(portavoz([], 1), null);
});

test("votos: gana la mayoría; el empate lo decide el portavoz", () => {
  const v = (...l) => new Map(l.map(([t, c]) => [t, cat(c)]));
  assert.deepEqual(ganadora(v(["a", "historia"], ["b", "quimica"], ["c", "quimica"]), "a"), cat("quimica"));
  assert.deepEqual(ganadora(v(["a", "historia"], ["b", "quimica"]), "b"), cat("quimica"));
  assert.deepEqual(ganadora(v(["a", "historia"], ["b", "quimica"]), "z"), cat("historia"));
  assert.equal(ganadora(new Map(), "a"), null);
});

test("la votación se cierra cuando votan todos los conectados, con un momento para cambiar", async () => {
  const t = montar();
  t.vota("Ana", cat("historia")); t.vota("Luis", cat("quimica")); await pausa();
  assert.equal(t.jugadas.length, 0);
  t.vota("Marta", cat("historia")); assert.ok(t.ultimo("Ana").votacion.cerrando);
  t.vota("Ana", cat("quimica")); await pausa();
  assert.deepEqual(t.jugadas, [cat("quimica")]); assert.equal(t.sala.votos.size, 0);
});

test("si alguien se desconecta, no se le espera", async () => {
  const t = montar(); t.vota("Ana", cat("historia")); t.vota("Luis", cat("historia")); t.sala.salir("Marta"); await pausa();
  assert.equal(t.jugadas.length, 1);
});

test("un solo móvil hace de mando: su voto se aplica al momento", () => {
  const t = montar(["Ana"]); t.vota("Ana", cat("ciencias")); assert.equal(t.G.fase, "pregunta");
});

test("solo el portavoz cierra la votación y pasa de pantalla", () => {
  const t = montar(); t.vota("Luis", cat("historia"));
  t.manda("Luis", { t: "cerrar" }); assert.equal(t.jugadas.length, 0);
  t.manda("Ana", { t: "cerrar" }); assert.equal(t.G.fase, "pregunta");
  t.vota("Ana", { tipo: "responder", opcion: 0 }); t.manda("Ana", { t: "cerrar" });
  t.manda("Marta", { t: "seguir" }); assert.equal(t.G.fase, "respuesta");
  const d = t.sala.decision; t.manda("Ana", { t: "seguir" }, d); t.manda("Ana", { t: "seguir" }, d); // dos toques seguidos
  assert.deepEqual([t.G.fase, t.G.turno], ["categoria", 2]);
});

test("lo que llega tarde o no toca no cuenta", () => {
  const t = montar(["Ana"]);
  t.manda("Ana", { t: "voto", accion: cat("historia") }, 0); t.vota("Ana", { tipo: "terminarDia" }); t.vota("Ana", cat("magia")); t.vota("Nadie", cat("historia"));
  t.vota("Ana", { tipo: "marcar", fuente: "broad", marca: null }); t.vota("Ana", null); t.sala.recibir("Ana", null);
  assert.equal(t.jugadas.length, 0); assert.ok(t.buzon.Ana.some((m) => m.t === "aviso" && /no existe/.test(m.texto)));
  t.vota("Ana", cat("historia")); t.vota("Ana", { tipo: "responder", opcion: null }); assert.equal(t.G.fase, "pregunta");
  assert.deepEqual(limpiar({ tipo: "caso", trampa: 1 }, "acciones"), { tipo: "caso" });
});

test("en la pregunta no se sabe qué ha votado cada persona, y a los móviles no llega ningún secreto", () => {
  const t = montar(); t.vota("Ana", cat("historia")); t.manda("Ana", { t: "cerrar" }); t.vota("Luis", { tipo: "responder", opcion: 2 });
  const m = t.ultimo("Ana"); assert.deepEqual([m.votacion.propuestas, m.votacion.han, m.voto], [[], ["Luis"], null]);
  assert.equal(JSON.stringify(m).match(/"(secreto|azar|correcta|culpable|token|fuente)":/), null);
  assert.deepEqual(t.ultimo("Luis").voto, { tipo: "responder", opcion: 2 });
});

test("volver a entrar conserva el sitio, también con otro móvil", () => {
  const t = montar(); t.sala.salir("Luis"); assert.equal(t.sala.entrar("Luis", "Luis"), null);
  assert.match(t.sala.entrar("otro", "luis"), /ya está/); t.sala.salir("Luis"); assert.equal(t.sala.entrar("otro", "luis"), null);
  assert.deepEqual(t.sala.miembros.map((m) => m.nombre), ["Ana", "Luis", "Marta"]);
  assert.match(t.sala.entrar("x", "  "), /nombre/);
  for (let i = 3; i < MAX_JUGADORES; i++) t.sala.entrar(`p${i}`, `P${i}`);
  assert.match(t.sala.entrar("x", "Uno más"), /completa/);
  t.sala.quitar("Ana"); assert.equal(t.ultimo("Ana").t, "rechazo"); assert.equal(t.sala.portavoz(), "otro");
});

test("cuaderno: cualquiera marca una fuente sin gastar nada ni perder los votos", () => {
  const t = montar(); t.vota("Luis", cat("historia")); const antes = t.G;
  t.manda("Marta", { t: "marcar", fuente: "broad", marca: "sospechosa" });
  assert.deepEqual(t.ultimo("Ana").vista.cuaderno, { broad: "sospechosa" }); assert.equal(t.sala.votos.size, 1);
  assert.deepEqual([t.G.azar, t.G.dinero, t.G.fase], [antes.azar, antes.dinero, antes.fase]);
  t.manda("Marta", { t: "marcar", fuente: "broad", marca: "culpable" }); assert.match(t.ultimo("Marta").texto, /marca/);
  t.manda("Marta", { t: "marcar", fuente: "broad", marca: null }); assert.deepEqual(t.ultimo("Ana").vista.cuaderno, {});
});

test("código, QR y textos de las propuestas", () => {
  assert.match(nuevoCodigo(), /^[A-Z]{4}$/); assert.equal(normalizarCodigo(" ab-1cde"), "ABCD"); assert.equal(normalizarCodigo(null), "");
  assert.match(qrSVG("https://example.org/movil.html?sala=ABCD"), /<path fill="#000" d="M0 0h1/);
  assert.equal(textoAccion({ tipo: "clausurar", fuente: "broad" }, soho), "Clausurar Broad");
  assert.ok(votosHTML({ faltan: [], han: ["<b>"], propuestas: [] }, [{ nombre: "<b>", portavoz: true }], soho).includes("&#60;b&#62;"));
});
