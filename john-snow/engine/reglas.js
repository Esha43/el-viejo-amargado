// Todos los números ajustables del juego. Salen de las simulaciones de la Fase 1.
export const CATEGORIAS = ["historia", "geografia", "ciencias", "quimica", "cultura"];
export const NOMBRE_CATEGORIA = { historia: "Historia", geografia: "Geografía", ciencias: "Ciencias", quimica: "Química", cultura: "Cultura general" };
export const NIVELES = ["nino", "adulto"];
export const LIMITE_MUERTES = { facil: 80, normal: 70, dificil: 60 };

export const REGLAS = {
  rondasMax: 16, preguntasPorRonda: 2, accionesPorRonda: 3, dineroInicial: 8, premio: 3,
  coste: { caso: 2, abasto: 3, higiene: 4, asistencia: 4, agua: 5, clausura: 12, recargoClausura: 3 },
  aciertosHito: 2, quesitosJunta: 3, quesitosVictoria: 5, nivelesMax: 3, umbralActivos: 170, boletinesControl: 2, umbralControl: 12,
};

export const EPIDEMIA = {
  K0: 260, activos0: 7, r0: 0.8, rResidual: 0.06, gamma: 0.3, letalidad: 0.4, muertesEnCurso: [1, 1.5, 2, 2.5], casosConocidos: 3, casosOcultos: 5,
  higiene: 0.88, agua: 0.84, asistencia: 0.82, expExposicion: 1.4,
  delta: 1.35, gustoRuido: 0.55, alfaMin: 0.45, alfaMax: 0.9, alfaPaso: 0.012,
};

/** Resultado de los dos dados al acabar el día: cuánto multiplica los contagios y qué ha pasado. */
export const SUCESOS = {
  2: [1.35, "Ola de calor"], 3: [1.2, "Pozo negro desbordado"], 4: [1.12, "Mercado abarrotado"], 5: [1.06, "Noche sofocante"],
  6: [1, "Día sin novedad"], 7: [1, "Día sin novedad"], 8: [1, "Día sin novedad"],
  9: [0.94, "Vecinos precavidos"], 10: [0.88, "Familias que se marchan"], 11: [0.8, "Lluvia que limpia las calles"], 12: [0.65, "Visita del médico de la parroquia"],
};
