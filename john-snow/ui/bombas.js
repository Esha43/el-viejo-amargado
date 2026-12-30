// Las cinco bombas de agua de colección: una por categoría, con su símbolo. Se ganan en las pruebas especiales.
import { CATEGORIAS, NOMBRE_CATEGORIA, REGLAS } from "../engine/reglas.js";

export const COLOR = { historia: "#7a4a24", geografia: "#27506f", ciencias: "#5f6240", quimica: "#a3701a", cultura: "#6d3a5c" };
// Símbolos sobre una rejilla de 24, centrada en (12, 12).
const SIMBOLO = {
  historia: { nombre: "un libro", d: "M12 6.500C9.500 4.500 6 4.300 3 5v13.500c3-.7 6.500-.5 9 1.500c2.500-2 6-2.200 9-1.500V5c-3-.7-6.500-.5-9 1.500ZM12 6.500V20M5.500 8.500c1.500-.2 3 0 4.200.6M5.500 12c1.500-.2 3 0 4.200.6M18.500 8.500c-1.500-.2-3 0-4.200.6M18.500 12c-1.500-.2-3 0-4.200.6" },
  geografia: { nombre: "un mapa", d: "M3 6.500L9 4l6 2.500L21 4v13.500L15 20l-6-2.500L3 20ZM9 4v13.500M15 6.500V20M17 10l2 2M19 10l-2 2" },
  ciencias: { nombre: "un microscopio", d: "M9.500 3.500l4-1.500l3.200 8.600l-4 1.500ZM11 7.500M13.500 12.500l.8 2.200M8 14.500h8M5 21h14M15.500 7.500a6.800 6.800 0 0 1 1 13.500M10 14.500v2.500" },
  quimica: { nombre: "un matraz", d: "M9 3h6M10 3v6L4.500 18.500A1.700 1.700 0 0 0 6 21h12a1.700 1.700 0 0 0 1.500-2.500L14 9V3M7 15h10M10.500 18h.01M13.500 17h.01" },
  cultura: { nombre: "una estrella", d: "M12 2.800l2.800 6l6.500.8l-4.800 4.500l1.300 6.500L12 17.300l-5.800 3.300l1.300-6.500L2.700 9.600l6.500-.8Z" },
};

/** Dibujo de una bomba. `ganada` la pinta de latón; si no, queda como un hueco por llenar. */
export const bombaSVG = (c, ganada) => `<svg class="pieza${ganada ? " ganada" : ""}" viewBox="-46 -66 92 118" role="img" aria-label="Bomba de ${NOMBRE_CATEGORIA[c]}, con ${SIMBOLO[c].nombre}${ganada ? ", conseguida" : ", sin conseguir"}">
  <path class="laton" d="M12-38C34-42 44-26 40 8" /><g class="cuerpo"><path d="M-14-26H-40V-10H-33V-18H-14Z"/><path d="M-13 38L-11-40H11L13 38Z"/><path d="M-17-40V-47H17V-40ZM-11-47C-10-60 10-60 11-47Z"/><circle cy="-60" r="4"/><path d="M-26 48V38H26V48Z"/></g>
  <circle class="medalla" cy="2" r="24"${ganada ? ` style="fill:${COLOR[c]}"` : ""}/><path class="simbolo" transform="translate(-16.200 -14.200) scale(1.350)" d="${SIMBOLO[c].d}"/></svg>`;

/** Marcador de la parte superior: las cinco piezas, con lo que falta para cada una. `nueva` es la que se acaba de ganar. */
export const vitrinaHTML = (v, nueva) => CATEGORIAS.map((c) => {
  const p = v.progreso[c];
  return `<div class="hueco${p.bomba ? " conseguida" : p.prueba ? " abierta" : ""}${nueva === c ? " nueva" : ""}">${bombaSVG(c, p.bomba)}<p><b>${NOMBRE_CATEGORIA[c]}</b><span>${p.bomba ? "Conseguida" : p.prueba ? "Prueba abierta" : `${p.aciertos} de ${REGLAS.aciertosHito} aciertos`}</span></p></div>`;
}).join("");
