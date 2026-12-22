// Tablero: dibuja el plano de Soho y los marcadores de lo que el equipo ha descubierto.
// Recibe solo la parte pública de la partida, así que no puede enseñar nada secreto.
import { encuadrar, acercar, mover, centrar, escala } from "./camara.js";
import { esc, corto, agruparCasos } from "./fichas.js";

const BOMBA = '<circle class="disco" r="17"/><path class="bomba" d="M-3.5 10V-9H3.5V10M-7 10.5H7M3.5-3H8.5V1M-3.5-5C-9-6-10-1-10 5M-3.5-9L0-12.5L3.5-9"/>';

export class Tablero {
  /** @param {{caja:HTMLElement, soho:object, base:string, alElegir:(sel)=>void}} o */
  constructor({ caja, soho, base, alElegir }) {
    this.caja = caja; this.soho = soho; this.alElegir = alElegir;
    this.fuente = new Map(soho.fuentes.map((f) => [f.id, f]));
    this.calle = new Map(soho.calles.map((c) => [c.id, c]));
    this.domicilio = new Map(soho.domicilios.map((d) => [d.id, d]));
    this.sel = null;
    caja.innerHTML = `${base}<div class="escala" aria-hidden="true"><span></span><i></i></div>
      <div class="zoom"><button type="button" data-z="1.5" aria-label="Acercar">+</button><button type="button" data-z="0.6667" aria-label="Alejar">−</button><button type="button" data-z="0" aria-label="Ver el plano entero">⤢</button></div>`;
    this.svg = caja.querySelector("svg");
    this.svg.setAttribute("role", "group");
    this.svg.setAttribute("aria-label", "Plano del Soho en 1854");
    this.svg.insertAdjacentHTML("beforeend", '<g class="capa-calles"></g><g class="capa-marcas"></g>');
    this.capaCalles = this.svg.querySelector(".capa-calles");
    this.capaMarcas = this.svg.querySelector(".capa-marcas");
    this.#medir(); this.ver(encuadrar(this.plano, this.ancho, this.alto));
    new ResizeObserver(() => this.#redimensionar()).observe(caja);
    this.#gestos();
  }

  get plano() { return { ancho: this.soho.ancho, alto: this.soho.alto }; }
  #medir() { this.ancho = this.caja.clientWidth || 1; this.alto = this.caja.clientHeight || 1; }

  #redimensionar() {
    const zoom = encuadrar(this.plano, this.ancho, this.alto).w / this.cam.w;
    const cx = this.cam.x + this.cam.w / 2, cy = this.cam.y + this.cam.h / 2;
    this.#medir();
    const c = acercar(encuadrar(this.plano, this.ancho, this.alto), zoom, 0.5, 0.5, this.plano, this.ancho, this.alto);
    this.ver(centrar(c, cx, cy, this.plano));
  }

  /** Aplica una cámara. Los marcadores conservan un tamaño legible aunque cambie el zoom. */
  ver(cam) {
    this.cam = cam;
    if (this.pendiente) return;
    this.pendiente = requestAnimationFrame(() => {
      this.pendiente = 0;
      const c = this.cam, px = this.ancho / c.w;
      this.svg.setAttribute("viewBox", `${c.x} ${c.y} ${c.w} ${c.h}`);
      const inicial = this.ancho / encuadrar(this.plano, this.ancho, this.alto).w;
      const tam = Math.min(Math.max(px, 0.62), Math.max(1.3, inicial)) / px;
      this.svg.style.setProperty("--marca", tam.toFixed(3));
      const e = escala(c, this.soho.metrosPorUnidad, this.ancho, Math.min(150, this.ancho * 0.22));
      const barra = this.caja.querySelector(".escala");
      barra.firstElementChild.textContent = `${e.metros} metros`;
      barra.lastElementChild.style.width = `${e.px}px`;
    });
  }

  zoom(factor, fx = 0.5, fy = 0.5) {
    this.ver(factor ? acercar(this.cam, factor, fx, fy, this.plano, this.ancho, this.alto) : encuadrar(this.plano, this.ancho, this.alto));
  }

  /** Dibuja los descubrimientos. @param {{casos:object[], abasto:Record<string,{fuente:string,pct:number}[]>, clausuradas:Record<string,number>, culpable?:string}} vista `culpable` solo llega al terminar. */
  pintar(vista) {
    const foco = document.activeElement?.dataset?.id && this.svg.contains(document.activeElement) ? document.activeElement.dataset : null;
    const conInfo = new Set(Object.values(vista.abasto).flat().map((a) => a.fuente));
    this.capaCalles.innerHTML = this.soho.calles.map((c) => {
      const investigada = c.id in vista.abasto;
      return `<g class="calle${investigada ? "" : " sin"}" tabindex="0" role="button" data-tipo="calle" data-id="${c.id}" aria-label="${esc(c.nombre)}, calle ${investigada ? "investigada" : "sin investigar"}"><path class="banda" d="${c.d}"/>${investigada ? `<path class="puntos" d="${c.d}"/>` : ""}<path class="toque" d="${c.d}"/></g>`;
    }).join("");
    const casos = [...agruparCasos(vista.casos)].map(([dom, cs]) => {
      const d = this.domicilio.get(dom), n = cs.length;
      return `<g transform="translate(${d.x} ${d.y})"><g class="caso" tabindex="0" role="button" data-tipo="casa" data-id="${dom}" aria-label="${esc(this.calle.get(d.calle).nombre)}, ${d.num}: ${n === 1 ? "un fallecido" : `${n} fallecidos`}"><circle class="toque" r="16"/><circle class="punto" r="${n > 1 ? 11 : 7.5}"/>${n > 1 ? `<text y="4.5">${n}</text>` : ""}</g></g>`;
    });
    const fuentes = this.soho.fuentes.map((f) => {
      const cerrada = f.id in vista.clausuradas;
      return `<g transform="translate(${f.x} ${f.y})"><g class="fuente${cerrada ? " cerrada" : ""}${vista.culpable === f.id ? " culpable" : ""}" tabindex="0" role="button" data-tipo="fuente" data-id="${f.id}" aria-label="Fuente de ${esc(f.nombre)}${cerrada ? ", clausurada" : ""}">${vista.culpable === f.id ? '<circle class="aro" r="27"/>' : ""}${conInfo.has(f.id) ? '<circle class="anillo" r="21.5"/>' : ""}${BOMBA}${cerrada ? '<path class="raya" d="M-15 15L15-15"/>' : ""}<text y="35">${esc(corto(f.nombre))}</text></g></g>`;
    });
    this.capaMarcas.innerHTML = casos.join("") + fuentes.join("");
    this.#resaltar();
    if (foco) this.#marca(foco.tipo, foco.id)?.focus({ preventScroll: true });
  }

  #marca(tipo, id) { return this.svg.querySelector(`[data-tipo="${tipo}"][data-id="${id}"]`); }
  #resaltar() {
    this.svg.querySelector(".elegida")?.classList.remove("elegida");
    if (this.sel) this.#marca(this.sel.tipo, this.sel.id)?.classList.add("elegida");
  }

  /** Dónde está en el plano. De una calle, un punto de su mitad. */
  #sitio({ tipo, id }) {
    if (tipo !== "calle") return (tipo === "fuente" ? this.fuente : this.domicilio).get(id);
    const banda = this.#marca(tipo, id).querySelector(".banda"); return banda.getPointAtLength(banda.getTotalLength() / 2);
  }
  /** Centra un punto si queda fuera de la vista. */
  #llevar(p) {
    const c = this.cam, m = 0.06;
    if (p.x < c.x + c.w * m || p.x > c.x + c.w * (1 - m) || p.y < c.y + c.h * m || p.y > c.y + c.h * (1 - m)) this.ver(centrar(c, p.x, p.y, this.plano));
  }
  enseñar(marca) { this.#llevar(this.#sitio(marca.dataset)); }
  /** La caja de un marcador en la pantalla, para moverse con las flechas. Es pequeña, porque las calles se cruzan. */
  cajaDe(marca) {
    const p = this.#sitio(marca.dataset), c = this.cam, r = this.caja.getBoundingClientRect();
    const x = r.left + ((p.x - c.x) / c.w) * r.width, y = r.top + ((p.y - c.y) / c.h) * r.height;
    return { left: x - 4, right: x + 4, top: y - 4, bottom: y + 4 };
  }

  /** Elige un elemento y avisa. Con `llevar`, además lo centra si queda fuera de la vista. `conTeclas` dice que se ha elegido sin ratón. */
  elegir(sel, llevar = false, conTeclas = false) {
    this.sel = sel; this.#resaltar();
    if (llevar && sel) this.#llevar(this.#sitio(sel));
    this.alElegir(sel, conTeclas);
  }

  #gestos() {
    const { caja } = this, dedos = new Map();
    let arrastre = false, inicio = null;
    const pos = (e) => { const r = caja.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
    const enBoton = (e) => e.target.closest(".zoom");
    caja.addEventListener("pointerdown", (e) => {
      if (enBoton(e) || (e.pointerType === "mouse" && e.button)) return;
      if (!dedos.size) { arrastre = false; inicio = { x: e.clientX, y: e.clientY }; }
      dedos.set(e.pointerId, pos(e));
    });
    addEventListener("pointermove", (e) => {
      const antes = dedos.get(e.pointerId); if (!antes) return;
      const ahora = pos(e);
      if (!arrastre) {
        if (dedos.size < 2 && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < 7) return;
        arrastre = true; caja.classList.add("arrastrando");
      }
      if (dedos.size === 1) this.ver(mover(this.cam, antes.x - ahora.x, antes.y - ahora.y, this.plano));
      else {
        const otro = [...dedos].find(([id]) => id !== e.pointerId)[1];
        const largo = (a) => Math.hypot((a.x - otro.x) * this.ancho, (a.y - otro.y) * this.alto) || 1;
        this.ver(mover(this.cam, (antes.x - ahora.x) / 2, (antes.y - ahora.y) / 2, this.plano));
        this.zoom(largo(ahora) / largo(antes), (ahora.x + otro.x) / 2, (ahora.y + otro.y) / 2);
      }
      dedos.set(e.pointerId, ahora);
    });
    const soltar = (e) => { if (dedos.delete(e.pointerId) && !dedos.size) caja.classList.remove("arrastrando"); };
    addEventListener("pointerup", soltar); addEventListener("pointercancel", soltar);
    caja.addEventListener("wheel", (e) => { e.preventDefault(); const p = pos(e); this.zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), p.x, p.y); }, { passive: false });
    caja.addEventListener("click", (e) => {
      const z = e.target.closest("[data-z]"); if (z) return this.zoom(+z.dataset.z);
      if (arrastre && e.detail) { arrastre = false; return; } // fue un arrastre, no un toque
      const g = e.target.closest("[data-tipo]");
      this.elegir(g ? { tipo: g.dataset.tipo, id: g.dataset.id } : null);
    });
    caja.addEventListener("keydown", (e) => {
      const g = e.target.closest("[data-tipo]");
      if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); return this.elegir({ tipo: g.dataset.tipo, id: g.dataset.id }, false, true); }
      const paso = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key];
      if (paso && e.target === caja) { e.preventDefault(); this.ver(mover(this.cam, ...paso, this.plano)); }
      else if (e.key === "+") this.zoom(1.5); else if (e.key === "-") this.zoom(1 / 1.5); else if (e.key === "0") this.zoom(0);
    });
  }
}
