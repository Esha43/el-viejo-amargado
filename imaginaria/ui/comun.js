// Piezas de interfaz compartidas por el modo de un móvil y el de varios móviles.
export const AVATARES = [
  { e: "🦊", c: "#7a3b2e" }, { e: "🦉", c: "#4a3a6e" }, { e: "🐢", c: "#2e5a4a" },
  { e: "🐉", c: "#2e4f6e" }, { e: "🐱", c: "#5a4a2e" }, { e: "🦋", c: "#3a5a7a" },
  { e: "🐻", c: "#6e4a2e" }, { e: "🐙", c: "#6e2e4f" }, { e: "🦄", c: "#5a3a7a" },
];
export const NOMBRES = ["Ana", "Bea", "Carlos", "Dani", "Elena", "Fran"];

/** Estado de la interfaz que cada modo ajusta: cartas cargadas, botón ✕ y si hay partida. */
export const ui = { cartas: [], enJuego: () => false, salir: () => {} };

const $app = document.getElementById("app");
const $visor = document.getElementById("visor");
const $fondo = document.getElementById("fondo-img");

export const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content; };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const carta = (id) => ui.cartas.find((c) => c.id === id);
export const imgCarta = (id, cls = "") => `<div class="carta ${cls}" data-id="${esc(id)}"><img src="${esc(carta(id)?.file ?? "")}" alt="" draggable="false"></div>`;
export const avatar = (j, cls = "") => {
  const a = AVATARES[j?.avatar] ?? AVATARES[0];
  return `<div class="avatar ${cls}" style="--c:${a.c}" title="${esc(j?.name ?? "")}">${a.e}</div>`;
};

export function pantalla(html, fondoId) {
  document.body.classList.toggle("en-juego", ui.enJuego());
  $visor.classList.remove("on");
  $app.replaceChildren(h(`<section class="pantalla">${html}</section>`));
  if (fondoId && carta(fondoId)) { $fondo.style.backgroundImage = `url(${carta(fondoId).file})`; $fondo.classList.add("on"); }
  else $fondo.classList.remove("on");
  return $app.firstElementChild;
}
export function aviso(txt) {
  const a = document.getElementById("aviso");
  a.textContent = txt; a.classList.add("on");
  clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove("on"), 2200);
}
export function dialogo(html, acciones) {
  $visor.replaceChildren(h(html));
  $visor.classList.add("on");
  $visor.onclick = (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "cerrar" || e.target === $visor) $visor.classList.remove("on");
    else if (a && acciones[a]) { $visor.classList.remove("on"); acciones[a](); }
  };
}
export const visor = (id, accion, alElegir) => dialogo(
  `${imgCarta(id)}<div class="acciones"><button class="btn sec" data-a="cerrar">Cerrar</button>
   ${accion ? `<button class="btn" data-a="ok">${accion}</button>` : ""}</div>`, { ok: alElegir });
export const visorAbierto = () => $visor.classList.contains("on");

export function cabecera(titulo) {
  return `<div class="cabecera"><button class="volver" data-a="atras" aria-label="Volver">←</button>
    <h2 class="titulo">${titulo}</h2></div>`;
}

export const MENSAJES = {
  own_card: "No puedes votar tu propia carta",
  empty_clue: "Escribe una pista",
  clue_too_long: "La pista es demasiado larga",
  wrong_card_count: "Elige el número de cartas indicado",
  wrong_phase: "Esa jugada ya no toca",
  already_voted: "Ya has votado",
  already_submitted: "Ya has elegido tus cartas",
};

/** Selector de nombre y avatar para unirse a una sala. */
export function campoJugador(nombre, av, onCambio) {
  return {
    html: `<div class="jugador">${avatar({ avatar: av })}<input id="mi-nombre" value="${esc(nombre)}" maxlength="14" aria-label="Tu nombre"></div>
      <div class="selector-avatar">${AVATARES.map((a, k) => `<div class="avatar ${k === av ? "luz" : ""}" style="--c:${a.c}" data-av="${k}">${a.e}</div>`).join("")}</div>`,
    enlazar(s) {
      s.querySelector("#mi-nombre").oninput = (e) => onCambio({ nombre: e.target.value });
      s.querySelectorAll("[data-av]").forEach((el) => (el.onclick = () => onCambio({ avatar: +el.dataset.av, repintar: true })));
    },
  };
}

// ---------- colecciones de cartas ----------
const CLAVE_COL = "imaginaria.colecciones";
ui.colecciones = [];
let elegidas = (() => { try { return JSON.parse(localStorage.getItem(CLAVE_COL)); } catch { return null; } })();

/** Ids de las colecciones elegidas (todas si no se ha elegido nada). */
export const coleccionesElegidas = () => {
  const ids = ui.colecciones.map((c) => c.id);
  const v = (elegidas ?? ids).filter((id) => ids.includes(id));
  return v.length ? v : ids;
};
/** Cartas de las colecciones elegidas. */
export const cartasElegidas = () => { const e = coleccionesElegidas(); return ui.cartas.filter((c) => e.includes(c.collection)); };

/** Casillas para elegir colecciones. onCambio() se llama tras cada cambio. */
export function selectorColecciones(onCambio) {
  const e = coleccionesElegidas();
  return {
    html: `<div class="colecciones">${ui.colecciones.map((c) => `<label>
      <input type="checkbox" data-col="${esc(c.id)}" ${e.includes(c.id) ? "checked" : ""}> ${esc(c.name)}
      <span class="n">${ui.cartas.filter((x) => x.collection === c.id).length} cartas</span></label>`).join("")}</div>`,
    enlazar(s) {
      s.querySelectorAll("[data-col]").forEach((el) => (el.onchange = () => {
        const marcadas = [...s.querySelectorAll("[data-col]:checked")].map((x) => x.dataset.col);
        if (!marcadas.length) { el.checked = true; return aviso("Elige al menos una colección"); }
        elegidas = marcadas;
        try { localStorage.setItem(CLAVE_COL, JSON.stringify(marcadas)); } catch { /* sin almacenamiento */ }
        onCambio();
      }));
    },
  };
}
