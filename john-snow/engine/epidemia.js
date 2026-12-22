// Motor de la epidemia. Lleva la cuenta por calles de quién puede contagiarse, incuba, está enfermo o va a morir.
//
// Cada día hay dos clases de contagio:
//  - por agua: depende de cuánta gente bebe hoy de la fuente contaminada. Lo frena repartir agua limpia, y se acaba al cerrar la fuente.
//  - en casa: cada calle se contagia sobre todo de sus propios enfermos. Lo frena la higiene.
// Quien se contagia hoy enferma mañana. Quien va a morir lo hace cuatro días después de enfermar.
// Todo lo que hay en `G.secreto` lo sabe solo el motor. Nunca sale en la vista pública hasta el final.
import { azar, uno, gauss, pesado, dosDados } from "./azar.js";
import { EPIDEMIA as E, SUCESOS, DIFICULTADES } from "./reglas.js";

const NOMBRES = { ella: ["Mary", "Ann", "Sarah", "Ellen", "Jane", "Emma", "Harriet", "Eliza", "Alice", "Martha"], el: ["Thomas", "William", "James", "George", "Henry", "Peter", "John", "Joseph", "Samuel", "Edward"] };
const APELLIDOS = ["Baker", "Turner", "Hale", "Morris", "Webb", "Pratt", "Giles", "Cole", "Finch", "Marsh", "Lamb", "Doyle", "Reed", "Stone", "Ellis", "Hobbs", "Clarke", "Dunn", "Frost", "Page"];
const OFICIOS = ["una sastrería", "el mercado", "una imprenta", "una lavandería", "una zapatería", "unas cocheras", "una ebanistería", "una taberna", "una platería", "una panadería"];
const suma = (l) => l.reduce((a, b) => a + b, 0);

/** Convierte pesos en cuotas: como mucho cuatro fuentes por calle, sin las que no llegan al 4 %. */
export function reparto(pesos) {
  const cuatro = pesos.map((w, i) => [w, i]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = suma(cuatro.map((x) => x[0]));
  const r = pesos.map(() => 0);
  if (!s) return r; // no queda ninguna fuente abierta
  for (const [w, i] of cuatro) if (w / s > 0.04) r[i] = w / s;
  const t = suma(r);
  return r.map((x) => x / t);
}

/** Porcentajes de 5 en 5 que suman 100, con todas las fuentes que usa la calle. */
export function porcentajes(cuotas, fuentes) {
  const l = cuotas.map((c, i) => ({ fuente: fuentes[i].id, c })).filter((x) => x.c > 0).sort((a, b) => b.c - a.c).map((x) => ({ fuente: x.fuente, pct: Math.max(5, Math.round(x.c * 20) * 5) }));
  if (!l.length) return l;
  l[0].pct += 100 - suma(l.map((x) => x.pct));
  return l.sort((a, b) => b.pct - a.pct);
}

const indice = (G, soho) => soho.fuentes.findIndex((x) => x.id === G.secreto.fuente);
const normal = (l) => { const t = suma(l) || 1; return l.map((x) => x / t); };
const vecinos = (soho) => normal(soho.calles.map((c) => c.poblacion));

export function sembrar(G, soho, fuente) {
  const R = azar(G), n = soho.fuentes.length, vacio = soho.calles.map(() => 0);
  const capacidad = soho.fuentes.map((x) => (E.capacidad[x.id] ?? 1) * Math.exp(E.capacidadRuido * gauss(R)));
  const pesos = soho.calles.map((c) => {
    const p = c.dist.map((d, j) => capacidad[j] * Math.exp(-d / E.delta + E.gustoRuido * gauss(R)));
    if (R() < E.caprichosas) {
      // Calle que prefiere el agua de una fuente que no es la más cercana, como pasó de verdad con la de Broad Street.
      const cerca = c.dist.map((d, j) => [d, j]).sort((a, b) => a[0] - b[0]);
      p[uno(cerca.slice(1, 4), R)[1]] = 1.6 * Math.max(...p);
    }
    return p;
  });
  const f = fuente === undefined ? Math.floor(R() * n) : soho.fuentes.findIndex((x) => x.id === fuente);
  G.secreto = { fuente: soho.fuentes[f].id, pesos, inicial: pesos.map(reparto), contagiados: vacio, incubando: vacio, enfermos: vacio, cola: [], fraccion: 0, guardada: 0, ocultos: [] };
  G.muertes = 0;
  G.secreto.usuarios0 = usuarios(G, soho);
  const donde = focos(G, soho), repartir = (k) => donde.map((x) => x * k);
  Object.assign(G.secreto, { contagiados: repartir(2 * E.activos0), incubando: repartir(E.activos0), enfermos: repartir(E.activos0), cola: E.muertesEnCurso.map(repartir) });
  G.enfermos = E.activos0;
  for (let i = 0; i < E.casosConocidos + E.casosOcultos; i++) (i < E.casosConocidos ? G.casos : G.secreto.ocultos).push(fallecer(G, soho, R, donde));
}

/** Cuotas de cada calle hoy. Al clausurar una fuente, sus vecinos se reparten entre las que quedan según cercanía, gusto y capacidad. */
export function cuotas(G, soho) {
  const abierta = soho.fuentes.map((x) => !(x.id in G.clausuradas));
  return G.secreto.pesos.map((p) => reparto(p.map((w, j) => (abierta[j] ? w : 0))));
}

/** Población que hoy bebe de la fuente contaminada. */
export function usuarios(G, soho) {
  if (G.secreto.fuente in G.clausuradas) return 0;
  const f = indice(G, soho), q = cuotas(G, soho);
  return suma(soho.calles.map((c, i) => c.poblacion * q[i][f]));
}

/** En qué calles caen los contagios por agua: parte por todo el barrio y parte donde se bebe de la fuente contaminada. Suma 1. */
export function focos(G, soho) {
  const f = indice(G, soho), a = Math.min(E.alfaMax, E.alfaMin + E.alfaPaso * G.muertes), fondo = vecinos(soho);
  const q = G.secreto.fuente in G.clausuradas ? G.secreto.inicial : cuotas(G, soho), beben = normal(soho.calles.map((c, i) => c.poblacion * q[i][f]));
  return fondo.map((b, i) => (1 - a) * b + a * beben[i]);
}

/** Fija para siempre la casa y la persona al ocurrir la muerte. `donde` son los pesos de cada calle. */
function fallecer(G, soho, R, donde) {
  const calle = soho.calles[pesado(donde, R)], edad = 1 + Math.floor(R() * 72);
  G.muertes++;
  return { domicilio: uno(soho.domicilios.filter((d) => d.calle === calle.id), R).id, nombre: `${uno(NOMBRES[R() < 0.5 ? "ella" : "el"], R)} ${uno(APELLIDOS, R)}`, edad, oficio: edad >= 14 ? uno(OFICIOS, R) : null, dia: G.ronda };
}

/** Pasa un día. Devuelve lo que se anuncia en el parte. */
export function avanzar(G, soho) {
  const R = azar(G), S = G.secreto, dados = dosDados(R), [delDado, suceso] = SUCESOS[dados[0] + dados[1]], factor = delDado * DIFICULTADES[G.dificultad].contagio, antes = G.enfermos, muertesAntes = G.muertes;
  const cerrada = S.fuente in G.clausuradas, exposicion = cerrada ? S.guardada * E.aguaGuardada : usuarios(G, soho) / S.usuarios0;
  S.guardada = exposicion;
  const agua = E.porAgua * exposicion ** E.expExposicion * E.agua ** G.niveles.agua * factor, casa = E.porCasa * E.higiene ** G.niveles.higiene * factor;
  const donde = focos(G, soho), fondo = vecinos(soho);
  // El total de contagios por agua depende de cuántos quedan por contagiar en el barrio, y las calles solo se lo reparten.
  // Así, una fuente que abastece a pocas calles da una epidemia igual de grave que las demás.
  const libres = fondo.map((b, i) => Math.max(0, 1 - S.contagiados[i] / (E.poblacion * b))), quedan = suma(fondo.map((b, i) => b * libres[i]));
  const porAgua = normal(donde.map((x, i) => x * libres[i])).map((x) => agua * antes * quedan * x);
  const nuevos = fondo.map((b, i) => porAgua[i] + libres[i] * casa * (0.8 * S.enfermos[i] + 0.2 * antes * b));
  const enferman = S.incubando;
  S.incubando = nuevos;
  S.contagiados = S.contagiados.map((x, i) => x + nuevos[i]);
  S.enfermos = S.enfermos.map((x, i) => x * (1 - E.gamma) + enferman[i]);
  G.enfermos = suma(S.enfermos);
  S.cola.push(enferman.map((x) => x * E.letalidad * E.asistencia ** G.niveles.asistencia));
  const mueren = S.cola.shift();
  S.fraccion += suma(mueren);
  const m = Math.floor(S.fraccion); S.fraccion -= m;
  for (let i = 0; i < m; i++) S.ocultos.push(fallecer(G, soho, R, mueren));
  return { dados, suceso, muertes: G.muertes - muertesAntes, baja: G.enfermos < antes };
}
