// Epidemia provisional: el modelo de la Fase 1, para poder jugar partidas completas. La Fase 4 lo desarrolla.
// Todo lo que hay en `G.secreto` lo sabe solo el motor. Nunca sale en la vista pública hasta el final.
import { azar, uno, gauss, pesado, dosDados } from "./azar.js";
import { EPIDEMIA as E, SUCESOS } from "./reglas.js";

const NOMBRES = { ella: ["Mary", "Ann", "Sarah", "Ellen", "Jane", "Emma", "Harriet", "Eliza", "Alice", "Martha"], el: ["Thomas", "William", "James", "George", "Henry", "Peter", "John", "Joseph", "Samuel", "Edward"] };
const APELLIDOS = ["Baker", "Turner", "Hale", "Morris", "Webb", "Pratt", "Giles", "Cole", "Finch", "Marsh", "Lamb", "Doyle", "Reed", "Stone", "Ellis", "Hobbs", "Clarke", "Dunn", "Frost", "Page"];
const OFICIOS = ["una sastrería", "el mercado", "una imprenta", "una lavandería", "una zapatería", "unas cocheras", "una ebanistería", "una taberna", "una platería", "una panadería"];
const suma = (l) => l.reduce((a, b) => a + b, 0);

/** Convierte pesos en cuotas: como mucho cuatro fuentes por calle, sin las que no llegan al 4 %. */
export function reparto(pesos) {
  const cuatro = pesos.map((w, i) => [w, i]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = suma(cuatro.map((x) => x[0]));
  const r = pesos.map(() => 0);
  for (const [w, i] of cuatro) if (w / s > 0.04) r[i] = w / s;
  const t = suma(r);
  return r.map((x) => x / t);
}

/** Porcentajes de 5 en 5 que suman 100, con todas las fuentes que usa la calle. */
export function porcentajes(cuotas, fuentes) {
  const l = cuotas.map((c, i) => ({ fuente: fuentes[i].id, c })).filter((x) => x.c > 0).sort((a, b) => b.c - a.c).map((x) => ({ fuente: x.fuente, pct: Math.max(5, Math.round(x.c * 20) * 5) }));
  l[0].pct += 100 - suma(l.map((x) => x.pct));
  return l.sort((a, b) => b.pct - a.pct);
}

export function sembrar(G, soho, fuente) {
  const R = azar(G), n = soho.fuentes.length;
  const pesos = soho.calles.map((c) => c.dist.map((d) => Math.exp(-d / E.delta + E.gustoRuido * gauss(R))));
  const inicial = pesos.map(reparto);
  const f = fuente === undefined ? Math.floor(R() * n) : soho.fuentes.findIndex((x) => x.id === fuente);
  G.secreto = { fuente: soho.fuentes[f].id, pesos, inicial, incubando: E.activos0, acumulados: E.activos0, cola: [...E.muertesEnCurso], fraccion: 0, ocultos: [] };
  G.enfermos = E.activos0; G.muertes = 0;
  G.secreto.usuarios0 = usuarios(G, soho);
  for (let i = 0; i < E.casosConocidos + E.casosOcultos; i++) (i < E.casosConocidos ? G.casos : G.secreto.ocultos).push(fallecer(G, soho, R));
}

/** Población que hoy bebe de la fuente contaminada. Al clausurar una fuente, sus vecinos se van a otras. */
export function usuarios(G, soho) {
  const f = soho.fuentes.findIndex((x) => x.id === G.secreto.fuente);
  if (G.secreto.fuente in G.clausuradas) return 0;
  const abierta = soho.fuentes.map((x) => !(x.id in G.clausuradas));
  return suma(soho.calles.map((c, i) => c.poblacion * reparto(G.secreto.pesos[i].map((w, j) => (abierta[j] ? w : 0)))[f]));
}

/** Fija el domicilio al ocurrir la muerte: parte al azar por población y parte según quién bebe de la fuente contaminada. */
function fallecer(G, soho, R) {
  const f = soho.fuentes.findIndex((x) => x.id === G.secreto.fuente), a = Math.min(E.alfaMax, E.alfaMin + E.alfaPaso * G.muertes);
  const beben = soho.calles.map((c, i) => c.poblacion * G.secreto.inicial[i][f]), sb = suma(beben), sp = suma(soho.calles.map((c) => c.poblacion));
  const calle = soho.calles[pesado(soho.calles.map((c, i) => ((1 - a) * c.poblacion) / sp + (a * beben[i]) / sb), R)];
  const edad = 1 + Math.floor(R() * 72);
  G.muertes++;
  return { domicilio: uno(soho.domicilios.filter((d) => d.calle === calle.id), R).id, nombre: `${uno(NOMBRES[R() < 0.5 ? "ella" : "el"], R)} ${uno(APELLIDOS, R)}`, edad, oficio: edad >= 14 ? uno(OFICIOS, R) : null, dia: G.ronda };
}

/** Pasa un día. Devuelve lo que se anuncia en el parte. */
export function avanzar(G, soho) {
  const R = azar(G), S = G.secreto, dados = dosDados(R), [factor, suceso] = SUCESOS[dados[0] + dados[1]];
  const x = usuarios(G, soho) / S.usuarios0, K = E.K0 * Math.max(x, 0.05), antes = G.enfermos, muertesAntes = G.muertes;
  const medidas = E.higiene ** G.niveles.higiene * E.agua ** G.niveles.agua;
  const r = medidas * (x === 0 ? E.rResidual : E.r0 * x ** E.expExposicion * factor);
  const nuevos = Math.max(0, r * G.enfermos * Math.max(0, 1 - S.acumulados / Math.max(K, S.acumulados + 1)));
  const enferman = S.incubando;
  S.incubando = nuevos; S.acumulados += nuevos;
  G.enfermos = G.enfermos * (1 - E.gamma) + enferman;
  S.cola.push(enferman * E.letalidad * E.asistencia ** G.niveles.asistencia);
  S.fraccion += S.cola.shift();
  const m = Math.floor(S.fraccion); S.fraccion -= m;
  for (let i = 0; i < m; i++) S.ocultos.push(fallecer(G, soho, R));
  return { dados, suceso, muertes: G.muertes - muertesAntes, baja: G.enfermos < antes };
}
