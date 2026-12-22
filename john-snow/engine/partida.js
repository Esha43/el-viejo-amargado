// Motor de reglas. No sabe nada de pantallas: recibe una partida y una acción, y devuelve la partida siguiente.
// La partida es un objeto que se puede guardar como JSON. La pantalla solo debe usar `vista`, que no lleva secretos.
//
// Un día: categoria → (nivel, en el modo familiar) → pregunta → respuesta (dos veces) → acciones → parte → día siguiente, o fin.
import { azar, uno, dosDados, barajar } from "./azar.js";
import { REGLAS as P, CATEGORIAS, NIVELES, MODOS, MARCAS, DIFICULTADES } from "./reglas.js";
import { sembrar, avanzar, porcentajes, cuotas } from "./epidemia.js";
import { elegirPregunta } from "./preguntas.js";

// Sube cuando cambia la forma de la partida guardada: las de versiones anteriores ya no se pueden continuar.
export const VERSION = 3;
/** Jugada que no permiten las reglas. Su mensaje se puede enseñar al equipo. */
export class Prohibido extends Error {}
const exigir = (bien, mensaje) => { if (!bien) throw new Prohibido(mensaje); };

const GRUPOS = ["Las alumnas de un taller de costura", "Los huéspedes de una posada", "Los mozos de unas cuadras", "Los aprendices de una imprenta", "Los niños de una escuela", "Los músicos de un teatro", "Las internas de un hospicio", "Los obreros de un taller de pianos", "Las cocineras de un comedor"];
const LEJOS = ["Hampstead", "Islington", "Chelsea", "Camden", "Greenwich"];

/** @param {{soho:object, preguntas:object[]}} datos */
export function crearMotor({ soho, preguntas }) {
  const ids = new Set(soho.fuentes.map((f) => f.id)), calles = new Map(soho.calles.map((c, i) => [c.id, i]));

  function crear({ equipo = "", nivel = "adulto", dificultad = "normal", reloj = true, semilla = Math.floor(Math.random() * 2 ** 31), exposicion = {}, fuente } = {}) {
    exigir(MODOS.includes(nivel), "Elige un nivel de preguntas."); exigir(Object.hasOwn(DIFICULTADES, dificultad), "Elige una dificultad.");
    const G = {
      version: VERSION, azar: semilla | 0, equipo: String(equipo).trim().slice(0, 24) || "Sin nombre", nivel, dificultad, reloj, exposicion, hechas: [],
      fase: "categoria", ronda: 1, turno: 1, dinero: P.dineroInicial, acciones: P.accionesPorRonda,
      progreso: Object.fromEntries(CATEGORIAS.map((c) => [c, { aciertos: 0, bomba: false }])), usadas: [], pendiente: null, pregunta: null, respondidas: 0, acertadas: 0,
      casos: [], abasto: {}, clausuradas: {}, niveles: { higiene: 0, asistencia: 0, agua: 0 }, cartas: [], control: 0, ultimo: null, parte: null, fin: null,
    };
    sembrar(G, soho, fuente);
    G.historial = [{ muertes: G.muertes, enfermos: G.enfermos }];
    return G;
  }

  const bombas = (G) => CATEGORIAS.filter((c) => G.progreso[c].bomba).length;
  const tocaPrueba = (G, c) => !G.progreso[c].bomba && G.progreso[c].aciertos >= P.aciertosHito;
  // El recargo cuenta clausuras, no errores: si subiera solo al fallar, el precio diría si la anterior era la buena.
  const costeClausura = (G) => P.coste.clausura + P.coste.recargoClausura * Object.keys(G.clausuradas).length;
  const pagar = (G, coste) => {
    exigir(G.acciones > 0, "Ya no quedan acciones hoy.");
    exigir(G.dinero >= coste, `${coste - G.dinero === 1 ? "Falta" : "Faltan"} ${coste - G.dinero} £.`);
    G.dinero -= coste; G.acciones--;
  };

  /** Carta de excepción de una bomba. Descarta fuentes, pero nunca señala a la culpable. */
  function carta(G, categoria, R) {
    const mala = G.secreto.fuente, fuera = new Set([mala, ...Object.keys(G.clausuradas), ...G.cartas.flatMap((c) => (c.tipo === "sanos" ? c.fuentes : []))]);
    const libres = soho.fuentes.map((f) => f.id).filter((f) => !fuera.has(f));
    if (!libres.length) return null;
    const otra = uno(libres, R);
    if (bombas(G) === 4) return { categoria, tipo: "lejos", fuentes: barajar([mala, otra], R), lugar: uno(LEJOS, R) };
    const dichos = new Set(G.cartas.map((c) => c.grupo));
    return { categoria, tipo: "sanos", fuentes: [otra], grupo: uno(GRUPOS.filter((g) => !dichos.has(g)), R) };
  }

  function preguntar(G, categoria, nivel, R) {
    const prueba = tocaPrueba(G, categoria), p = elegirPregunta(preguntas, { categoria, nivel, prueba, usadas: G.usadas, exposicion: G.exposicion }, R);
    G.usadas.push(p.id);
    G.pregunta = { id: p.id, categoria, prueba, orden: barajar([0, 1, 2, 3], R), elegida: null };
    G.fase = "pregunta";
  }

  const jugadas = {
    elegirCategoria(G, { categoria }, R) {
      exigir(G.fase === "categoria", "Ahora no toca elegir categoría."); exigir(CATEGORIAS.includes(categoria), "Esa categoría no existe.");
      if (G.nivel === "familiar") { G.pendiente = categoria; G.fase = "nivel"; } else preguntar(G, categoria, G.nivel, R);
    },
    /** Solo en el modo familiar, con la categoría ya elegida. */
    elegirNivel(G, { nivel }, R) {
      exigir(G.fase === "nivel", "Ahora no toca elegir nivel."); exigir(NIVELES.includes(nivel), "Ese nivel no existe.");
      const categoria = G.pendiente;
      G.pendiente = null; preguntar(G, categoria, nivel, R);
    },
    /** `opcion` es la posición en pantalla, de 0 a 3. `null` significa que se acabó el tiempo. */
    responder(G, { opcion }, R) {
      exigir(G.fase === "pregunta", "No hay ninguna pregunta en curso."); exigir(opcion === null || [0, 1, 2, 3].includes(opcion), "Esa respuesta no existe.");
      const q = G.pregunta, p = preguntas.find((x) => x.id === q.id), avance = G.progreso[q.categoria];
      q.elegida = opcion; q.correcta = q.orden.indexOf(p.correcta); q.acierto = opcion === q.correcta;
      q.premio = 0; q.carta = null; G.respondidas++;
      G.respuestas = [...(G.respuestas ?? []), { id: q.id, acierto: q.acierto }]; // para las estadísticas del equipo
      if (q.acierto) {
        G.acertadas++;
        if (q.prueba) { avance.bomba = true; q.carta = carta(G, q.categoria, R); if (q.carta) G.cartas.push(q.carta); }
        else { avance.aciertos++; q.premio = P.premio; G.dinero += P.premio; }
      }
      G.fase = "respuesta";
    },
    continuar(G) {
      if (G.fase === "respuesta") {
        G.pregunta = null;
        if (G.turno < P.preguntasPorRonda) { G.turno++; G.fase = "categoria"; } else { G.fase = "acciones"; G.acciones = P.accionesPorRonda; G.ultimo = null; }
      } else if (G.fase === "parte") { G.ronda++; G.turno = 1; G.fase = "categoria"; G.ultimo = null; }
      else exigir(false, "Ahora no se puede continuar.");
    },
    caso(G, _, R) {
      const quedan = G.secreto.ocultos;
      exigir(quedan.length, "No queda ningún fallecimiento por descubrir.");
      pagar(G, P.coste.caso);
      const dados = dosDados(R), t = dados[0] + dados[1], n = Math.min(quedan.length, t <= 5 ? 1 : t <= 9 ? 2 : 3), nuevos = [];
      for (let i = 0; i < n; i++) nuevos.push(quedan.splice(Math.floor(R() * quedan.length), 1)[0]);
      G.casos.push(...nuevos);
      G.ultimo = { tipo: "caso", dados, casas: nuevos.map((c) => c.domicilio) };
    },
    abasto(G, { calle }) {
      exigir(calles.has(calle), "Elige una calle en el plano."); exigir(!(calle in G.abasto), "Esa calle ya está investigada.");
      pagar(G, P.coste.abasto);
      G.abasto[calle] = porcentajes(G.secreto.inicial[calles.get(calle)], soho.fuentes);
      G.ultimo = { tipo: "abasto", calle };
    },
    medida(G, { cual }) {
      exigir(Object.hasOwn(G.niveles, cual), "Esa medida no existe."); exigir(G.niveles[cual] < P.nivelesMax, "Esa medida ya está al máximo.");
      pagar(G, P.coste[cual]);
      G.niveles[cual]++;
      G.ultimo = { tipo: "medida", cual, nivel: G.niveles[cual] };
    },
    clausurar(G, { fuente }) {
      exigir(ids.has(fuente), "Elige una fuente en el plano."); exigir(!(fuente in G.clausuradas), "Esa fuente ya está clausurada.");
      exigir(bombas(G) >= P.bombasJunta, `La Junta parroquial pide ${P.bombasJunta} bombas de colección.`);
      pagar(G, costeClausura(G));
      G.clausuradas[fuente] = G.ronda;
      G.ultimo = { tipo: "clausura", fuente };
    },
    terminarDia(G) {
      const parte = avanzar(G, soho), S = G.secreto, cerrada = S.fuente in G.clausuradas;
      G.parte = { dia: G.ronda, ...parte }; G.historial.push({ muertes: G.muertes, enfermos: G.enfermos });
      G.control = cerrada && (parte.baja || G.enfermos <= P.umbralControl) ? G.control + 1 : 0;
      G.fase = "parte";
      const fin = G.muertes >= DIFICULTADES[G.dificultad].muertes ? "muertes" : G.enfermos >= P.umbralActivos ? "descontrol"
        : cerrada && bombas(G) >= P.bombasVictoria && G.control >= P.boletinesControl ? "victoria" : G.ronda >= DIFICULTADES[G.dificultad].dias ? "tiempo" : null;
      if (fin) { G.fase = "fin"; G.fin = { gana: fin === "victoria", motivo: fin }; }
    },
  };
  /** Marcas del cuaderno: lo que el equipo sospecha de cada fuente. No cuestan nada ni cambian la partida. */
  jugadas.marcar = (G, { fuente, marca }) => {
    exigir(ids.has(fuente), "Esa fuente no existe."); exigir(marca === null || MARCAS.includes(marca), "Esa marca no existe.");
    G.cuaderno = { ...G.cuaderno }; if (marca) G.cuaderno[fuente] = marca; else delete G.cuaderno[fuente];
  };
  const ACCIONES = new Set(["caso", "abasto", "medida", "clausurar", "terminarDia"]);

  /**
   * Aplica una jugada y devuelve la partida nueva; la recibida no cambia. Lanza `Prohibido` si las reglas no la permiten.
   * Si la acción trae un `id` ya usado (un móvil que la envía dos veces), no hace nada.
   */
  function aplicar(G, accion) {
    if (accion.id && G.hechas.includes(accion.id)) return G;
    exigir(Object.hasOwn(jugadas, accion.tipo), "Esa jugada no existe.");
    exigir(!ACCIONES.has(accion.tipo) || G.fase === "acciones", "Ahora no toca gastar.");
    const N = structuredClone(G);
    jugadas[accion.tipo](N, accion, azar(N));
    if (accion.id) N.hechas = [...N.hechas, accion.id].slice(-60);
    return N;
  }

  /** De dónde bebe hoy cada calle investigada que ha perdido una de sus fuentes. */
  function abastoHoy(G) {
    const hoy = cuotas(G, soho);
    return Object.fromEntries(Object.entries(G.abasto).filter(([, de]) => de.some((a) => a.fuente in G.clausuradas)).map(([c]) => [c, porcentajes(hoy[calles.get(c)], soho.fuentes)]));
  }

  /** Lo que pueden ver la tele y los móviles. */
  function vista(G) {
    const q = G.pregunta, p = q && preguntas.find((x) => x.id === q.id), fin = G.fase === "fin";
    return structuredClone({
      equipo: G.equipo, nivel: G.nivel, dificultad: G.dificultad, reloj: G.reloj, fase: G.fase, dia: G.ronda, dias: DIFICULTADES[G.dificultad].dias, turno: G.turno, turnos: P.preguntasPorRonda,
      dinero: G.dinero, acciones: G.acciones, muertes: G.muertes, limiteMuertes: DIFICULTADES[G.dificultad].muertes, enfermos: Math.round(G.enfermos), limiteEnfermos: P.umbralActivos,
      historial: G.historial.map((h) => ({ muertes: h.muertes, enfermos: Math.round(h.enfermos) })), porDescubrir: G.secreto.ocultos.length,
      casos: G.casos, abasto: G.abasto, abastoHoy: abastoHoy(G), clausuradas: G.clausuradas, niveles: G.niveles, cartas: G.cartas, cuaderno: G.cuaderno ?? {}, ultimo: G.ultimo, parte: G.parte,
      bombas: bombas(G), progreso: Object.fromEntries(CATEGORIAS.map((c) => [c, { ...G.progreso[c], prueba: tocaPrueba(G, c) }])),
      costes: { ...P.coste, clausura: costeClausura(G) }, respondidas: G.respondidas, acertadas: G.acertadas,
      pendiente: G.pendiente ?? null,
      pregunta: q && {
        categoria: q.categoria, nivel: p.nivel, prueba: q.prueba, enunciado: p.enunciado, opciones: q.orden.map((i) => p.respuestas[i]),
        ...(G.fase === "respuesta" && { elegida: q.elegida, correcta: q.correcta, acierto: q.acierto, premio: q.premio, carta: q.carta, explicacion: p.explicacion, fuente: p.fuente }),
      },
      fin: fin ? { ...G.fin, fuente: G.secreto.fuente, casos: [...G.casos, ...G.secreto.ocultos], abasto: Object.fromEntries(soho.calles.map((c, i) => [c.id, porcentajes(G.secreto.inicial[i], soho.fuentes)])) } : null,
    });
  }
  return { crear, aplicar, vista };
}
