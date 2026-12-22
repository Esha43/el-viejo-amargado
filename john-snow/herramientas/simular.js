// Juega muchas partidas con el motor real para comprobar el equilibrio: node herramientas/simular.js [partidas]
// El equipo automático solo mira la vista pública. Acierta cada pregunta con la probabilidad indicada.
import fs from "node:fs";
import os from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { crearMotor } from "../engine/partida.js";
import { REGLAS as P, CATEGORIAS } from "../engine/reglas.js";
import { reparto } from "../engine/epidemia.js";
import { azar } from "../engine/azar.js";

const leer = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url)));
const soho = leer("soho.json"), motor = crearMotor({ soho, preguntas: leer("preguntas.json") });
const suma = (l) => l.reduce((a, b) => a + b, 0), F = soho.fuentes.map((f) => f.id);
const calleDe = new Map(soho.domicilios.map((d) => [d.id, d.calle]));
const cerca = soho.calles.map((c) => reparto(c.dist.map((d) => Math.exp(-d / 1.35)))), sp = suma(soho.calles.map((c) => c.poblacion));

/** Sospecha sobre cada fuente, de 0 a 1, a partir de lo descubierto. */
function sospechas(v) {
  const cuota = (i, j) => { const a = v.abasto[soho.calles[i].id]; return a ? (a.find((x) => x.fuente === F[j])?.pct ?? 0) / 100 : cerca[i][j]; };
  const porCalle = soho.calles.map((c) => v.casos.filter((x) => calleDe.get(x.domicilio) === c.id).length);
  const L = F.map((f, j) => {
    if (f in v.clausuradas) return -99;
    const beben = soho.calles.map((c, i) => c.poblacion * cuota(i, j)), t = suma(beben) || 1;
    return 0.6 * suma(porCalle.map((n, i) => (n ? n * Math.log((0.4 * soho.calles[i].poblacion) / sp + (0.6 * beben[i]) / t + 1e-9) : 0)));
  });
  for (const c of v.cartas) F.forEach((f, j) => { if (c.tipo === "sanos" ? c.fuentes.includes(f) : !c.fuentes.includes(f)) L[j] -= c.tipo === "sanos" ? 6 : 3; });
  const m = Math.max(...L), e = L.map((x) => Math.exp(x - m)), t = suma(e);
  return e.map((x) => x / t);
}

export function jugar(semilla, { acierto = 0.65, certeza = 0.6, fuente, nivel = "adulto", dificultad = "normal", primero = [] } = {}) {
  const R = azar({ azar: semilla * 31 + 7 });
  let G = motor.crear({ semilla, fuente, nivel, dificultad }), v = motor.vista(G), pasos = 0, errores = 0;
  const hacer = (a) => { G = motor.aplicar(G, a); v = motor.vista(G); if (++pasos > 2000) throw new Error("partida sin fin"); };
  while (v.fase !== "fin") {
    if (v.fase === "categoria") {
      const faltan = CATEGORIAS.filter((c) => !v.progreso[c].bomba).sort((a, b) => v.progreso[b].aciertos - v.progreso[a].aciertos);
      hacer({ tipo: "elegirCategoria", categoria: faltan[0] ?? CATEGORIAS[Math.floor(R() * 5)] });
    } else if (v.fase === "pregunta") {
      const bien = G.pregunta.orden.indexOf(0);
      hacer({ tipo: "responder", opcion: R() < acierto - (v.pregunta.prueba ? 0.1 : 0) ? bien : (bien + 1) % 4 });
    } else if (v.fase !== "acciones") hacer({ tipo: "continuar" });
    else hacer(gastar());
  }
  return { gana: v.fin.gana, motivo: v.fin.motivo, dias: v.dia, muertes: v.muertes, errores, historial: v.historial, clausura: v.clausuradas[v.fin.fuente] ?? null, preguntas: v.respondidas, bombas: v.bombas };

  function gastar() {
    const s = sospechas(v), j = s.indexOf(Math.max(...s)), c = v.costes;
    // `primero`: mejoras que compra nada más poder, en ese orden, antes de investigar.
    const plan = primero.find((m, i) => v.niveles[m] < primero.slice(0, i + 1).filter((x) => x === m).length);
    if (plan && v.acciones > 0 && v.dinero >= c[plan]) return { tipo: "medida", cual: plan };
    // Con una fuente cerrada, espera dos partes antes de desconfiar: si los enfermos no bajan, vuelve a buscar.
    const ultima = Math.max(0, ...Object.values(v.clausuradas)), h = v.historial;
    const buscando = !ultima || (v.dia - ultima >= 2 && h.at(-1).enfermos >= h.at(-2).enfermos);
    if (v.acciones > 0 && buscando) {
      if (v.bombas >= P.bombasJunta && s[j] > certeza) {
        if (v.dinero < c.clausura) return { tipo: "terminarDia" };
        if (F[j] !== G.secreto.fuente) errores++;
        return { tipo: "clausurar", fuente: F[j] };
      }
      const ahorra = s[j] > certeza - 0.15 && v.bombas >= 2;
      if (!ahorra || v.dinero >= c.clausura + 2) {
        const n = {}; for (const x of v.casos) { const k = calleDe.get(x.domicilio); if (!(k in v.abasto)) n[k] = (n[k] ?? 0) + 1; }
        const calle = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
        if (calle && v.dinero >= c.abasto && R() < 0.4) return { tipo: "abasto", calle };
        if (v.porDescubrir && v.dinero >= c.caso) return { tipo: "caso" };
      } else return { tipo: "terminarDia" };
    }
    const cual = ["agua", "higiene", "asistencia"].filter((m) => v.niveles[m] < P.nivelesMax && v.dinero >= c[m]);
    if (v.acciones > 0 && cual.length && v.enfermos > 25 && (!buscando || R() < 0.5)) return { tipo: "medida", cual: cual[Math.floor(R() * cual.length)] };
    return { tipo: "terminarDia" };
  }
}

export function tanda(n, opciones = {}, desde = 1) {
  const r = Array.from({ length: n }, (_, i) => jugar(desde + i * 7919, opciones)), pc = (f) => +((100 * r.filter(f).length) / n).toFixed(1), media = (k) => +(suma(r.map((x) => x[k])) / n).toFixed(1);
  return { gana: pc((x) => x.gana), muertes: pc((x) => x.motivo === "muertes"), descontrol: pc((x) => x.motivo === "descontrol"), tiempo: pc((x) => x.motivo === "tiempo"), dias: media("dias"), preguntas: media("preguntas"), cierre: +(suma(r.map((x) => x.clausura ?? 0)) / Math.max(1, r.filter((x) => x.clausura).length)).toFixed(1), fallecidos: media("muertes"), conError: pc((x) => x.errores > 0) };
}

/** Reparte los casos entre los núcleos del ordenador y los escribe en orden. */
async function informe(n) {
  const casos = [
    ...[0.5, 0.6, 0.65, 0.7, 0.8, 0.9].map((a) => [`aciertan ${100 * a} %`, { acierto: a }]), ...["facil", "dificil"].map((d) => [`65 %, ${d}`, { dificultad: d }]),
    ["65 %, cierra con prisa", { certeza: 0.35 }], ["65 %, muy prudente", { certeza: 0.8 }], ...F.map((f) => [f, { fuente: f }]),
  ];
  const hechos = [], hilos = Math.min(os.availableParallelism(), casos.length); let toca = 0, dicho = 0;
  await Promise.all(Array.from({ length: hilos }, () => new Promise((bien, mal) => {
    const w = new Worker(new URL(import.meta.url)), dar = () => (toca < casos.length ? w.postMessage([toca, n, casos[toca++][1]]) : (w.terminate(), bien()));
    w.on("message", ([i, r]) => { hechos[i] = r; while (hechos[dicho]) console.log(casos[dicho][0].padEnd(24), JSON.stringify(hechos[dicho++])); dar(); }); w.on("error", mal); dar();
  })));
}
if (!isMainThread && !workerData) {
  globalThis.structuredClone = (x) => x; // el simulador no reutiliza la partida anterior, y sin copias va el doble de rápido
  parentPort.on("message", ([i, n, opciones]) => parentPort.postMessage([i, tanda(n, opciones)]));
} else if (process.argv[1] === new URL(import.meta.url).pathname) await informe(+(process.argv[2] ?? 300));
