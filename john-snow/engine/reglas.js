// Todos los números ajustables del juego. Se comprueban con herramientas/simular.js.
export const CATEGORIAS = ["historia", "geografia", "ciencias", "quimica", "cultura"];
export const NOMBRE_CATEGORIA = { historia: "Historia", geografia: "Geografía", ciencias: "Ciencias", quimica: "Química", cultura: "Cultura general" };
export const NIVELES = ["nino", "adulto"];
export const NOMBRE_NIVEL = { nino: "Niño", adulto: "Adulto" };
/** Modos de preguntas de una partida. En el familiar, el equipo elige el nivel antes de cada pregunta. */
export const MODOS = [...NIVELES, "familiar"];
export const MARCAS = ["sospechosa", "dudosa", "descartada"];
/** Fallecimientos con los que se pierde, días que hay para ganar y cuánto se contagia respecto a la normal. */
export const DIFICULTADES = {
  facil: { nombre: "Fácil", muertes: 80, dias: 18, contagio: 0.9 },
  normal: { nombre: "Normal", muertes: 70, dias: 16, contagio: 1 },
  dificil: { nombre: "Difícil", muertes: 60, dias: 16, contagio: 1.05 },
};

export const REGLAS = {
  preguntasPorRonda: 2, accionesPorRonda: 3, dineroInicial: 8, premio: 3,
  coste: { caso: 2, abasto: 2, higiene: 4, asistencia: 4, agua: 5, clausura: 12, recargoClausura: 6 },
  aciertosHito: 2, bombasJunta: 3, bombasVictoria: 5, nivelesMax: 3, umbralActivos: 90, boletinesControl: 2, umbralControl: 12,
};

/** Epidemia. Las cifras son ficticias y están elegidas para que el juego sea equilibrado, no para imitar el cólera real. */
export const EPIDEMIA = {
  // Personas que pueden llegar a contagiarse en todo el barrio, y cómo empieza la partida.
  poblacion: 700, activos0: 7, muertesEnCurso: [1, 1.5, 2, 2.5], casosConocidos: 3, casosOcultos: 5,
  // Contagios diarios por cada persona enferma: por el agua de la fuente contaminada y dentro de las casas.
  porAgua: 0.46, porCasa: 0.15, expExposicion: 1.4,
  // Parte de enfermos que se cura o muere cada día, y parte que acaba muriendo unos cuatro días después.
  gamma: 0.3, letalidad: 0.4,
  // Tras cerrar la fuente contaminada, el agua guardada en las casas sigue contagiando unos días.
  aguaGuardada: 0.45,
  // Cada nivel de una mejora multiplica lo suyo por este número.
  higiene: 0.65, agua: 0.8, asistencia: 0.82,
  // Quién bebe dónde: peso de la cercanía, variedad de gustos y parte de calles que prefieren una fuente más lejana.
  delta: 1.35, gustoRuido: 0.5, capacidadRuido: 0.2, caprichosas: 0.25,
  // La de Carnaby Street queda entre otras cuatro y casi nadie la prefería. Con más clientela se puede descubrir como las demás.
  capacidad: { carnaby: 3 },
  // Parte de los contagios por agua que cae donde se bebe de la fuente contaminada. El resto se reparte por el barrio. Sube con las muertes.
  alfaMin: 0.25, alfaMax: 0.85, alfaPaso: 0.024,
};

/** Resultado de los dos dados al acabar el día: cuánto multiplica los contagios y qué ha pasado. */
export const SUCESOS = {
  2: [1.35, "Ola de calor"], 3: [1.2, "Pozo negro desbordado"], 4: [1.12, "Mercado abarrotado"], 5: [1.06, "Noche sofocante"],
  6: [1, "Día sin novedad"], 7: [1, "Día sin novedad"], 8: [1, "Día sin novedad"],
  9: [0.94, "Vecinos precavidos"], 10: [0.88, "Familias que se marchan"], 11: [0.8, "Lluvia que limpia las calles"], 12: [0.65, "Visita del médico de la parroquia"],
};
