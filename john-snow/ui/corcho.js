// El corcho: todo lo que el equipo ha averiguado, pinchado como en el panel de una investigación.
// Solo usa la vista pública. No saca conclusiones que el equipo no pueda sacar por su cuenta.
import { esc, corto, plural, cartaHTML, repartoHTML } from "./fichas.js";

const PLUMA = '<svg viewBox="-20 -18 40 34" aria-hidden="true"><path d="M-3.500 10V-9H3.500V10M-8 10.500H8M3.500-3H9V2M-3.500-5C-9-6-10-1-10 5M-3.500-9L0-13L3.500-9"/></svg>';
const giro = (i) => [-1.6, 1.1, -0.7, 1.8, -1.2, 0.6][i % 6];
const nota = (i, dentro, clase = "", datos = "") => `<article class="nota ${clase}" style="transform:rotate(${giro(i)}deg)" ${datos}><i class="chincheta"></i>${dentro}</article>`;

/** Cuántas pistas hay pinchadas, para el botón que lo abre. */
export const pistas = (v) => v.cartas.length + Object.keys(v.abasto).length;

export function corchoHTML(v, soho) {
  const calleDe = new Map(soho.domicilios.map((d) => [d.id, d.calle])), sanas = new Set(v.cartas.filter((c) => c.tipo === "sanos").flatMap((c) => c.fuentes));
  const porCalle = new Map();
  for (const c of v.casos) porCalle.set(calleDe.get(c.domicilio), (porCalle.get(calleDe.get(c.domicilio)) ?? 0) + 1);
  const nombre = (id) => soho.calles.find((c) => c.id === id).nombre, orden = [...porCalle].sort((a, b) => b[1] - a[1]);
  const fuentes = soho.fuentes.map((f, i) => {
    const dia = v.clausuradas[f.id], estado = dia ? `Clausurada, día ${dia}` : sanas.has(f.id) ? "Descartada" : "", marca = !estado && v.cuaderno[f.id];
    return `<button type="button" class="nota sospechosa${estado ? " tachada" : ""}" style="transform:rotate(${giro(i)}deg)" data-hacer="verFuente" data-fuente="${f.id}"><i class="chincheta"></i>${PLUMA}<b>${esc(corto(f.nombre))}</b><span>${marca ? `¿${marca[0].toUpperCase()}${marca.slice(1)}?` : estado}</span></button>`;
  }).join("");
  const notas = [
    // La muerte lejana va la primera, cerca de las fuentes, para que su hilo tape menos.
    ...[...v.cartas].sort((a, b) => (a.tipo === "lejos" ? 0 : 1) - (b.tipo === "lejos" ? 0 : 1)).map((c) => ["excepcional", `<h3>${c.tipo === "sanos" ? "Un grupo sano" : "Una muerte lejana"}</h3><p>${cartaHTML(c, soho)}</p>`, `data-hilos="${c.fuentes.join(" ")}"`]),
    ["", `<h3>Dónde ha muerto gente</h3><ul>${orden.slice(0, 6).map(([c, n]) => `<li><span>${esc(nombre(c))}</span><b>${n}</b></li>`).join("")}</ul>${orden.length > 6 ? `<p>Y en ${plural(orden.length - 6, "calle", "calles")} más.</p>` : ""}`],
    ...Object.keys(v.abasto).reverse().map((c) => ["", `<h3>${esc(nombre(c))}</h3>${repartoHTML(v.abasto[c], soho)}<p>${porCalle.has(c) ? plural(porCalle.get(c), "fallecimiento descubierto", "fallecimientos descubiertos") : "Sin fallecimientos descubiertos"}</p>`]),
  ];
  return `<div class="cabeza"><h2 id="titulo-carta">El corcho</h2><button type="button" data-hacer="cerrarCorcho" class="fuerte">Cerrar</button></div>
    <div class="fuentes">${fuentes}</div>${v.cartas.length ? "" : '<p class="papelito">Cada bomba de colección añade aquí una carta de excepción.</p>'}<div class="notas">${notas.map(([clase, h, datos], i) => nota(i, h, clase, datos)).join("")}</div><svg class="hilos" aria-hidden="true"></svg>`;
}

/** Tiende un hilo desde cada carta hasta las fuentes que nombra. Se llama cuando el corcho ya está en pantalla. */
export function tenderHilos(caja) {
  const svg = caja.querySelector(".hilos"), marco = caja.getBoundingClientRect();
  const punto = (el) => { const r = el.querySelector(".chincheta").getBoundingClientRect(); return [r.x + r.width / 2 - marco.x - caja.clientLeft, r.y + r.height / 2 - marco.y - caja.clientTop + caja.scrollTop]; };
  svg.style.height = "0"; svg.style.height = `${caja.scrollHeight}px`;
  svg.innerHTML = [...caja.querySelectorAll("[data-hilos]")].flatMap((n) => n.dataset.hilos.split(" ").map((id) => {
    const [x, y] = punto(n), [a, b] = punto(caja.querySelector(`[data-fuente="${id}"]`));
    return `<path class="${n.dataset.hilos.includes(" ") ? "rojo" : ""}" d="M${x} ${y}Q${(x + a) / 2} ${(y + b) / 2 + 26} ${a} ${b}"/>`;
  })).join("");
}
