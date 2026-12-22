// Cámara del plano: qué rectángulo del mapa se ve. Solo cálculo, sin pantalla, para poder probarla.
// Una cámara es { x, y, w, h } en unidades del plano (el viewBox del SVG).
export const ZOOM_MAX = 6;

const entre = (v, a, b) => Math.min(b, Math.max(a, v));

/** Vista que enseña el plano entero, centrado, en una ventana de `ancho` × `alto` píxeles. */
export function encuadrar(plano, ancho, alto) {
  const w = Math.max(plano.ancho, plano.alto * (ancho / alto));
  return limitar({ x: 0, y: 0, w, h: w * (alto / ancho) }, plano);
}

/** Impide salir del plano. Si se ve entero en una dirección, lo centra en ella. */
export function limitar(c, plano) {
  const eje = (pos, visto, total) => (visto >= total ? (total - visto) / 2 : entre(pos, 0, total - visto));
  return { ...c, x: eje(c.x, c.w, plano.ancho), y: eje(c.y, c.h, plano.alto) };
}

/** Acerca (factor > 1) o aleja dejando fijo el punto (fx, fy) de la ventana, dado de 0 a 1. */
export function acercar(c, factor, fx, fy, plano, ancho, alto) {
  const todo = encuadrar(plano, ancho, alto);
  const w = entre(c.w / factor, todo.w / ZOOM_MAX, todo.w);
  const h = w * (alto / ancho);
  return limitar({ x: c.x + (c.w - w) * fx, y: c.y + (c.h - h) * fy, w, h }, plano);
}

/** Desplaza la vista. dx y dy van en fracciones de la ventana. */
export const mover = (c, dx, dy, plano) => limitar({ ...c, x: c.x + dx * c.w, y: c.y + dy * c.h }, plano);

/** Centra un punto del plano sin cambiar el zoom. */
export const centrar = (c, x, y, plano) => limitar({ ...c, x: x - c.w / 2, y: y - c.h / 2 }, plano);

/** Medida redonda (en metros) para la barra de escala, y su largo en píxeles. */
export function escala(c, metrosPorUnidad, ancho, pxMax = 150) {
  const mPorPx = (c.w / ancho) * metrosPorUnidad;
  const metros = [200, 100, 50, 25, 10].find((m) => m / mPorPx <= pxMax) ?? 5;
  return { metros, px: metros / mPorPx };
}
