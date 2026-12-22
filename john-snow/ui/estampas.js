// Escenas de las acciones, dibujadas como siluetas de papel recortado, un arte muy popular en la época.
// Cada función devuelve un SVG de 800 × 340. Todo es de dibujo propio.
import { esc } from "./fichas.js";

const TINTA = "#2b1f15", LEJOS = "#d8c397", MEDIO = "#b99c6c", CERCA = "#8f7148", LUZ = "#fbe9b0", AZUL = "#27506f", ROJO = "#8a1c1c", PAPEL = "#f0e2c2";
const g = (x, y, dentro, { s = 1, izq = false } = {}) => `<g transform="translate(${x} ${y}) scale(${izq ? -s : s} ${s})">${dentro}</g>`;
const p = (d, mas = "") => `<path d="${d}" ${mas}/>`;
const brazo = (d, w = 11) => p(d, `class="brazo" style="stroke-width:${w + 2.4}" stroke="${PAPEL}"`) + p(d, `class="brazo" style="stroke-width:${w}" stroke="${TINTA}"`);

// Figuras: miran a la derecha, con los pies en (0, 0) y unos 200 de alto.
const CARA = "M-12-166C-19-180-17-198-1-200C9-200 14-194 14-187L20-177L14-175L15-169C14-164 8-162 4-163L4-152H-10Z";
const PIERNAS = "M-19-56L-20-7L-22 0H0L-7-7L-3-56ZM1-56L5-7L4 0H26L18-7L18-56Z";
const LEVITA = "M7-159C18-155 21-140 19-116L17-98L25-46H-35L-25-98L-27-132C-27-150-20-157-10-159Z";
const FALDA = "M7-157C16-153 18-140 14-118L11-104C24-80 36-36 40 0H-44C-40-40-30-82-17-104L-20-126C-22-146-18-155-10-157Z";
const chistera = p("M-15-197L-18-238C-8-242 8-242 17-238L14-197ZM-25-199C-10-191 12-191 25-199L24-194C10-187-10-187-24-194Z");
const cofia = p("M-20-160C-27-184-18-208 0-208C10-208 15-203 17-196C8-196 2-190 0-180C-2-170-8-162-20-160Z");
const gorra = p("M-17-188C-19-204-4-210 6-206C14-203 16-196 16-192L27-188H-16Z");
const chal = p("M-14-156C-34-140-38-116-34-96L-6-84L16-100C22-122 18-146 9-156Z");
const persona = (cuerpo, tocado, extra = "") => `<g class="figura">${p(cuerpo === FALDA ? "" : PIERNAS)}${p(cuerpo)}${p(CARA)}${tocado}</g>${extra}`;

const investigador = persona(LEVITA, chistera, brazo("M-8-144L-12-112L22-104", 12) + g(30, -108, `<path d="M-6-14L16-20L20 8L-2 14Z" fill="${PAPEL}" stroke="${TINTA}" stroke-width="2"/><path d="M0-8L12-11M1-2L13-5M2 4L14 1" stroke="${TINTA}" stroke-width="1.4"/>`) + brazo("M6-142L26-124L44-120", 10) + p("M42-122L52-132", `stroke="${TINTA}" stroke-width="3" stroke-linecap="round"`));
const VECINOS = [
  persona(FALDA, cofia + chal, brazo("M4-140L22-118L40-136", 10)),
  persona(LEVITA, gorra, brazo("M0-142L20-120L42-126", 11)),
  persona(FALDA, p("M-20-180C-28-190-20-206-6-206C6-210 14-200 13-192C4-196-4-190-8-176Z") + `<circle cx="-20" cy="-196" r="9"/>`, brazo("M0-140L20-128L12-166", 10)),
  persona("M7-157C20-148 24-134 18-112L14-98L20-50H-30L-24-98L-32-134C-32-150-20-157-10-157Z", p("M12-172C22-168 22-150 12-140C6-150 4-160 6-166Z"), brazo("M2-140L24-112L40-104", 10) + p("M42-108L48 0", `stroke="${TINTA}" stroke-width="5" stroke-linecap="round"`)),
];

const suelo = (y = 296) => `<path d="M0 ${y}H800V340H0Z" fill="${CERCA}"/>${[[0, 10], [26, 22], [8, 36]].map(([o, d]) => `<path d="M${o} ${y + d}H800" stroke="${TINTA}" stroke-width="1.2" stroke-dasharray="30 6" opacity=".45"/>`).join("")}<path d="M0 ${y}H800" stroke="${TINTA}" stroke-width="2.4"/>`;
const cielo = `<rect width="800" height="340" fill="${PAPEL}"/>${Array.from({ length: 13 }, (_, i) => `<path d="M0 ${8 + i * 11}H800" stroke="${MEDIO}" stroke-width=".8" opacity="${(0.65 - i * 0.045).toFixed(2)}"/>`).join("")}`;
const tejados = `<path fill="${LEJOS}" stroke="${MEDIO}" stroke-width="1.5" d="M-5 296V118L48 78L100 116V96H118V128L150 104L206 146V120H222V158L262 128L320 170V296ZM470 296V160L520 120L560 150V112H578V164L622 126L676 166V104H696V120L744 84L805 126V296Z"/><path d="M109 96C104 76 122 70 112 48M569 112C562 92 582 84 572 60M686 104C680 84 698 78 690 54" fill="none" stroke="${MEDIO}" stroke-width="5" stroke-linecap="round" opacity=".5"/>`;
const ladrillo = (x, y, w, h) => { let d = ""; for (let i = 1; i * 13 < h; i++) d += `M${x} ${y + i * 13}h${w}`; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${MEDIO}" stroke="${TINTA}" stroke-width="2"/><path d="${d}" stroke="${TINTA}" stroke-width=".8" stroke-dasharray="21 4" opacity=".4"/>`; };
const ventana = (x, y, w, h, luz) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${luz ? LUZ : "#5d4a35"}" stroke="${TINTA}" stroke-width="3.5"/><path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="${TINTA}" stroke-width="2.5"/><path d="M${x - 6} ${y + h + 3}h${w + 12}" stroke="${TINTA}" stroke-width="5"/>`;
const farola = (x) => `<circle cx="${x}" cy="98" r="58" fill="${LUZ}" opacity=".45"/><circle cx="${x}" cy="98" r="30" fill="${LUZ}" opacity=".6"/><g fill="${TINTA}"><path d="M${x - 3} 122h6l2 170h8v6h-26v-6h8Z"/><path d="M${x - 14} 80L${x} 68L${x + 14} 80L${x + 9} 122H${x - 9}Z"/><path d="M${x - 9} 84h18l-4 32h-10Z" fill="${LUZ}"/></g>`;
const placa = (x, y, texto, { color = TINTA, fondo = PAPEL, t = 21 } = {}) => { const w = texto.length * t * (texto === texto.toUpperCase() && t > 17 ? 0.74 : 0.56) + 26; return `<rect x="${x - w / 2}" y="${y - t}" width="${w}" height="${t * 1.62}" fill="${fondo}" stroke="${color}" stroke-width="2.5"/><text x="${x}" y="${y + t * 0.22}" font-size="${t}" fill="${color}">${esc(texto)}</text>`; };
const cubo = (x, y, s = 1) => g(x, y, `<path d="M-13-24H13L10 0H-10Z" fill="${TINTA}" stroke="${PAPEL}" stroke-width="1.2"/><path d="M-13-24C-10-42 10-42 13-24" fill="none" stroke="${TINTA}" stroke-width="2.5"/><path d="M-11-22H11" stroke="#8fb3c9" stroke-width="3"/>`, { s });
const bomba = (x, y, manivela) => g(x, y, `<g fill="${TINTA}" stroke="${PAPEL}" stroke-width="1.2"><path d="M-46 0V-14H46V0Z"/><path d="M-20-14L-16-150H16L20-14Z"/><path d="M-24-150H24V-162H-24ZM-16-162C-14-182 14-182 16-162Z"/><circle cy="-186" r="7"/><path d="M-16-112H-52V-90H-42V-100H-16Z"/></g><path d="M-10-34L-9-132M10-34L9-132" stroke="${MEDIO}" stroke-width="1.6"/>${manivela ? `<path d="M14-138C46-142 60-110 56-62" fill="none" stroke="${PAPEL}" stroke-width="12" stroke-linecap="round"/><path d="M14-138C46-142 60-110 56-62" fill="none" stroke="${TINTA}" stroke-width="9" stroke-linecap="round"/>` : `<circle cx="17" cy="-138" r="6" fill="${ROJO}" stroke="${PAPEL}" stroke-width="1.5"/>`}`, { s: 1.12 });
const chorro = (x, y) => `<path d="M${x} ${y}V${y + 72}" stroke="#6f9ab4" stroke-width="6" stroke-linecap="round"/><path d="M${x - 1} ${y}V${y + 68}" stroke="#dcebf2" stroke-width="1.6" stroke-dasharray="10 7"/>`;
const lamina = (titulo, dentro) => `<svg class="estampa" viewBox="0 0 800 340" role="img" aria-label="${esc(titulo)}">${dentro}</svg>`;
/** Número estable a partir de un texto, para que cada casa tenga siempre el mismo aspecto. */
const cifra = (t) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Quién abre la puerta de cada casa. */
export const quienResponde = ({ calle, num }) => ["una vecina", "un vecino", "la mujer que abre la puerta", "un anciano"][cifra(`${calle} ${num}`) % 4];

/** Un investigador pregunta en la puerta de la casa. La fachada y quien responde cambian con la casa. */
export function interrogatorio({ calle, num }) {
  const n = cifra(`${calle} ${num}`), vecino = VECINOS[n % 4], puerta = [AZUL, ROJO, "#4c5530", "#5b3b22"][(n >>> 3) % 4], luz = (n >>> 5) % 2 === 0;
  const bajo = [
    ventana(690, 150, 78, 92, !luz) + `<path d="M684 250h90v46h-90Z" fill="${CERCA}" stroke="${TINTA}" stroke-width="2"/>`,
    `<rect x="672" y="140" width="122" height="156" fill="${TINTA}"/><rect x="682" y="164" width="102" height="86" fill="${LUZ}"/><path d="M716 164v86M750 164v86M682 206h102" stroke="${TINTA}" stroke-width="3"/><path d="M664 140h138l8 22H656Z" fill="${ROJO}"/><path d="M682 140l-6 22M706 140l-3 22M730 140v22M754 140l3 22M778 140l6 22" stroke="${PAPEL}" stroke-width="5"/>`,
    ventana(690, 136, 78, 84, !luz) + `<path d="M664 296V244M684 296V244M704 296V244M724 296V244M744 296V244M764 296V244M784 296V244M656 250H800M656 284H800" stroke="${TINTA}" stroke-width="4"/>`,
  ][(n >>> 7) % 3];
  return lamina(`Interrogatorio en ${calle}, ${num}`, `${cielo}${tejados}${ladrillo(430, -4, 376, 302)}${bajo}
    <path d="M536 296V128C536 96 636 96 636 128V296Z" fill="${TINTA}"/><path d="M546 296V132C546 108 626 108 626 132V296Z" fill="${LUZ}"/><path d="M546 296V126L508 116V304Z" fill="${puerta}" stroke="${TINTA}" stroke-width="2.5"/><path d="M516 136L538 141V196L516 194ZM516 212L538 212V280L516 286Z" fill="none" stroke="${TINTA}" stroke-width="2"/>
    ${suelo()}<path d="M520 296h132v12H520Z" fill="${LEJOS}" stroke="${TINTA}" stroke-width="2"/>${farola(196)}
    ${placa(586, 62, calle)}${placa(586, 100, String(num), { t: 17 })}${g(588, 298, vecino, { izq: true, s: 0.88 })}${g(382, 304, investigador)}`);
}

/** Vecinos en la cola de una fuente, para la investigación de una calle. */
export const colaDeAgua = ({ calle }) => lamina(`Vecinos sacando agua en ${calle}`, `${cielo}${tejados}${ladrillo(-6, 40, 150, 260)}${ventana(34, 92, 66, 84, true)}${suelo()}${farola(730)}${placa(400, 46, calle)}
  ${bomba(400, 300, true)}${chorro(347, 186)}${cubo(347, 300, 1.2)}
  ${g(500, 302, persona(FALDA, cofia + chal, brazo("M4-140L22-116L40-92", 10)), { izq: true })}${g(596, 304, VECINOS[1], { izq: true, s: 0.96 })}${cubo(556, 304)}${g(660, 304, persona(FALDA, cofia), { izq: true, s: 0.62 })}${cubo(630, 306, 0.8)}
  ${g(236, 304, investigador)}`);

/** Un obrero junto a la fuente. Con `cerrada`, ya tiene la manivela en la mano. */
export const clausura = ({ fuente, cerrada }) => lamina(cerrada ? `Fuente de ${fuente} sin manivela` : `Fuente de ${fuente}`, `${cielo}${tejados}${suelo()}${farola(690)}${bomba(400, 300, !cerrada)}${cerrada ? "" : chorro(347, 186) + cubo(347, 300, 1.2)}
  ${cerrada ? g(400, 178, `<g transform="rotate(-9)">${placa(0, 0, "CLAUSURADA", { color: ROJO, t: 24 })}</g>`) : ""}${placa(400, 46, fuente)}
  ${g(532, 304, persona(LEVITA, gorra, cerrada ? brazo("M2-142L28-150L46-176", 12) + p("M22-196C44-214 74-196 72-150", `fill="none" stroke="${PAPEL}" stroke-width="12" stroke-linecap="round"`) + p("M22-196C44-214 74-196 72-150", `fill="none" stroke="${TINTA}" stroke-width="9" stroke-linecap="round"`) : brazo("M2-142L22-116L46-120", 12)), { izq: true })}
  ${g(214, 304, investigador)}${cerrada ? g(120, 304, VECINOS[0], { s: 0.94 }) + g(620, 304, VECINOS[2], { izq: true, s: 0.94 }) : ""}`);

const ESCOBA = p("M38-152L70-18", `stroke="${TINTA}" stroke-width="5" stroke-linecap="round"`) + p("M62-26L82-30L96 0H58Z", `fill="${CERCA}" stroke="${TINTA}" stroke-width="2"`);
const higiene = () => lamina("Barrenderos limpiando una calle", `${cielo}${tejados}${ladrillo(610, 30, 200, 270)}${ventana(652, 84, 62, 80, true)}${suelo()}${farola(90)}
  <path d="M0 316C200 306 560 326 800 314V324C560 336 200 316 0 326Z" fill="#8fb3c9" stroke="${AZUL}" stroke-width="1"/>
  ${g(228, 304, persona(LEVITA, gorra, ESCOBA + brazo("M4-142L24-120L42-134", 11) + brazo("M-4-140L16-104L50-100", 11)))}
  <path d="M330 304C338 284 356 290 362 278C376 268 392 286 400 304Z" fill="${CERCA}" stroke="${TINTA}" stroke-width="2"/>
  <g fill="${TINTA}" stroke="${PAPEL}" stroke-width="1.2"><path d="M440 210H590L574 264H456Z"/><path d="M584 214L664 192L666 200L584 226Z"/></g><path d="M452 210C462 186 486 196 500 182C522 172 540 194 578 210Z" fill="${CERCA}" stroke="${TINTA}" stroke-width="2"/>
  <circle cx="512" cy="270" r="34" fill="none" stroke="${TINTA}" stroke-width="7"/><path d="M512 236V304M478 270H546M488 246L536 294M536 246L488 294" stroke="${TINTA}" stroke-width="3.5"/><circle cx="512" cy="270" r="7" fill="${TINTA}"/>
  ${g(690, 304, persona(LEVITA, gorra, brazo("M2-142L20-114L40-110", 11)), { izq: true })}`);

const asistencia = () => lamina("Un médico atiende a un enfermo en su cama", `<rect width="800" height="340" fill="${LEJOS}"/>${Array.from({ length: 20 }, (_, i) => `<path d="M${i * 42 + 4} 0V296" stroke="${MEDIO}" stroke-width="9" opacity=".28"/>`).join("")}${ventana(90, 50, 96, 122, false)}<path d="M80 40C120 60 112 150 82 190ZM196 40C156 60 164 150 194 190Z" fill="${ROJO}" stroke="${TINTA}" stroke-width="2"/>${suelo()}
  <circle cx="672" cy="150" r="74" fill="${LUZ}" opacity=".55"/><g fill="${TINTA}"><path d="M632 206H716V216H706V298H698V216H650V298H642V216H632Z"/><path d="M668 176h12v30h-12Z" fill="${PAPEL}" stroke="${TINTA}" stroke-width="1.5"/><path d="M674 176C664 164 672 154 674 146C678 156 684 164 674 176Z" fill="#c9701d"/><path d="M692 206v-24h4v-8h8v8h4v24Z" fill="${AZUL}"/></g>
  <g fill="${TINTA}"><path d="M300 150h12v150h-12ZM612 190h12v110h-12ZM304 252H620V268H304Z"/><circle cx="306" cy="146" r="9"/><circle cx="618" cy="186" r="8"/></g><path d="M312 214C330 196 380 200 392 222V254H312Z" fill="#fff6e2" stroke="${TINTA}" stroke-width="2"/>
  ${g(354, 214, `<g transform="rotate(-72) translate(0 180)">${`<g class="figura">${p(CARA)}</g>`}</g>`)}
  <path d="M380 254C392 214 430 208 470 212C530 206 580 214 612 236V276H380Z" fill="${AZUL}" stroke="${TINTA}" stroke-width="2.5"/><path d="M420 214C414 236 416 256 420 276M476 212V276M532 211C538 232 536 256 534 276" fill="none" stroke="${PAPEL}" stroke-width="1.4" opacity=".6"/>
  ${g(470, 304, persona(LEVITA, chistera, brazo("M2-142L32-120L70-104", 12)), { izq: true })}<path d="M520 304v-30h58v30ZM538 274v-9h22v9" fill="${TINTA}" stroke="${PAPEL}" stroke-width="1.5"/><path d="M520 286h58M545 282h8v8h-8Z" fill="none" stroke="${PAPEL}" stroke-width="2"/>
  ${g(250, 304, persona(FALDA, cofia, brazo("M4-140L26-116L52-112", 10)))}`);

const agua = () => lamina("Reparto de agua limpia desde un carro con un tonel", `${cielo}${tejados}${suelo()}${farola(740)}
  <g stroke="${PAPEL}" stroke-width="1.2" fill="${TINTA}"><path d="M250 232H510V246H250Z"/><path d="M262 238L128 214V206L262 224Z"/></g>
  <path d="M270 232C254 196 254 160 270 124H490C506 160 506 196 490 232Z" fill="${CERCA}" stroke="${TINTA}" stroke-width="3"/><path d="M262 146H498M258 178H502M262 210H498" stroke="${TINTA}" stroke-width="1.4" opacity=".6"/><path d="M312 124C300 160 300 196 312 232M448 124C460 160 460 196 448 232" fill="none" stroke="${TINTA}" stroke-width="8"/>${placa(380, 184, "AGUA LIMPIA", { color: AZUL, t: 20 })}
  <circle cx="330" cy="262" r="40" fill="none" stroke="${TINTA}" stroke-width="8"/><path d="M330 222V302M290 262H370M302 234L358 290M358 234L302 290" stroke="${TINTA}" stroke-width="4"/><circle cx="330" cy="262" r="8" fill="${TINTA}"/>
  <path d="M496 208h26v14h-8v-4h-18Z" fill="${TINTA}"/>${`<path d="M518 224V276" stroke="#6f9ab4" stroke-width="6" stroke-linecap="round"/>`}${cubo(518, 304, 1.15)}
  ${g(172, 304, persona(LEVITA, gorra, brazo("M2-142L18-112L-6-94", 11)))}${g(588, 304, persona(FALDA, cofia + chal, brazo("M4-140L24-112L46-92", 10)), { izq: true })}${g(666, 304, persona(FALDA, cofia), { izq: true, s: 0.62 })}${cubo(640, 306, 0.8)}`);

export const medida = { higiene, asistencia, agua };

// Iconos de los botones, sobre una rejilla de 24.
const I = {
  caso: "M5 20V5h9M9 9h4M9 13h3M14 20a4 4 0 1 1 3-1.300L21 22", abasto: "M8 21V7h6v14M6 21h10M8 4h6M11 4v3M14 9h3v5M8 11H4v3", higiene: "M18 3L11 13M7 12l7 5c-1 3-4 5-8 4l-3-2c3-1 3-4 4-7Z",
  asistencia: "M4 8h16v12H4ZM9 8V5h6v3M12 11v6M9 14h6", agua: "M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12Z", clausura: "M12 3a9 9 0 1 0 .01 0M6 18L18 6",
};
export const icono = (que) => `<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[que]}"/></svg>`;
