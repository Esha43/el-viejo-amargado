// Manejo con las flechas del mando de la tele, o del teclado. Mueve el foco a lo más cercano en esa dirección.
const FLECHA = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const PUEDE = 'button:not(:disabled), a[href], input:not(:disabled), select, [tabindex="0"]';

/** La tecla de volver: Escape en un teclado, y la de cada marca de tele. */
export const esVolver = (e) => ["Escape", "GoBack", "BrowserBack"].includes(e.key) || [461, 10009].includes(e.keyCode);

/**
 * Elige a dónde ir. Las cajas son {left, right, top, bottom}.
 * Cuenta lo que hay que avanzar y, el doble, lo que queda de lado. Lo que ya está a la altura gana.
 * @returns el índice de la mejor, o -1
 */
export function masCercana(desde, cajas, [dx, dy]) {
  let mejor = -1, menos = Infinity;
  const centro = (c) => [(c.left + c.right) / 2, (c.top + c.bottom) / 2], [x0, y0] = centro(desde);
  cajas.forEach((c, i) => {
    const [x, y] = centro(c);
    if ((x - x0) * dx + (y - y0) * dy < 2) return; // no está hacia ese lado
    const hueco = dx ? (dx > 0 ? c.left - desde.right : desde.left - c.right) : dy > 0 ? c.top - desde.bottom : desde.top - c.bottom;
    const lado = dx ? Math.max(0, c.top - desde.bottom, desde.top - c.bottom) : Math.max(0, c.left - desde.right, desde.left - c.right);
    // Si se solapan en las dos direcciones, manda el centro.
    if (hueco < -0.6 * Math.min(dx ? c.right - c.left : c.bottom - c.top, dx ? desde.right - desde.left : desde.bottom - desde.top)) return;
    const puntos = Math.max(0, hueco) + 2 * lado + 0.2 * Math.abs(dx ? y - y0 : x - x0);
    if (puntos < menos) { menos = puntos; mejor = i; }
  });
  return mejor;
}

export function ponerMando({ plano, carta, hoja, tablero }) {
  const caja = (el) => {
    if (el.dataset.tipo) return tablero.cajaDe(el);
    return (el.matches("input:not(.otro)") && el.closest("label") || el).getBoundingClientRect();
  };
  const seVe = (r) => r.right > r.left && r.bottom > r.top;
  const cruzan = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

  /** Todo a lo que se puede ir ahora. Con una carta delante, lo que tapa no cuenta. */
  function sitios() {
    const abierta = !carta.hidden, tapa = abierta && carta.getBoundingClientRect(), lista = [];
    for (const [zona, el] of [["carta", carta], ["hoja", hoja], ["plano", plano]]) {
      if (zona === "carta" ? !abierta : zona === "plano" && abierta) continue;
      for (const x of el.querySelectorAll(PUEDE)) {
        const r = caja(x);
        if (seVe(r) && !(zona === "hoja" && abierta && cruzan(r, tapa))) lista.push({ el: x, r, zona });
      }
    }
    return lista;
  }
  function ir(el) {
    // En un grupo de opciones se entra por la que está marcada.
    if (el.type === "radio") el = [...el.form.elements[el.name]].find((x) => x.checked) ?? el;
    el.focus({ preventScroll: true });
    if (el.dataset.tipo) tablero.enseñar(el); else (el.closest("label") ?? el).scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  /** Por dónde se empieza cuando no hay nada elegido. */
  const primero = () => (carta.hidden ? hoja.querySelector("#acciones button:not(:disabled)") : [...carta.querySelectorAll(PUEDE)].find((x) => seVe(caja(x)))) ?? sitios()[0]?.el;

  document.addEventListener("keydown", (e) => {
    const paso = FLECHA[e.key], aqui = document.activeElement ?? document.body;
    if (!paso || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || aqui === plano) return;
    if (aqui.type === "radio" && paso[0]) return; // dentro del grupo, el navegador ya cambia de opción
    const escribe = aqui.matches("input:not([type=radio]):not([type=file])");
    if (escribe && paso[0] && !(paso[0] < 0 ? aqui.selectionEnd === 0 : aqui.selectionStart === aqui.value.length)) return;
    // Hacia arriba y abajo no se cambia de zona: del plano al panel se pasa hacia los lados.
    const zona = [carta, hoja, plano].find((z) => z.contains(aqui));
    const lista = sitios().filter((s) => s.el !== aqui && !(aqui.type === "radio" && s.el.name === aqui.name) && (paso[0] || !zona || zona.contains(s.el)));
    const suelto = aqui === document.body || aqui === carta;
    e.preventDefault();
    if (suelto) {
      const p = primero();
      // Antes de saltar a los botones, se lee lo que no cabe en la pantalla.
      if (p && (paso[1] <= 0 || carta.hidden || p.getBoundingClientRect().top < carta.getBoundingClientRect().bottom)) return ir(p);
      return carta.scrollBy({ top: paso[1] * carta.clientHeight * 0.6 });
    }
    // Del panel al plano se vuelve a lo último elegido.
    const elegida = paso[0] < 0 && hoja.contains(aqui) && carta.hidden && plano.querySelector(".elegida");
    const n = masCercana(caja(aqui), lista.map((s) => s.r), paso);
    if (n < 0) return (carta.hidden ? hoja : carta).scrollBy({ top: paso[1] * 200 });
    ir(elegida && lista[n].zona === "plano" ? elegida : lista[n].el);
  });
}
