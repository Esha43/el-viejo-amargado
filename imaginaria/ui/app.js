// IMAGINARIA · prototipo visual (Fase 2)
// Recorre las pantallas de una partida en un solo móvil con reglas simplificadas.
// La lógica de juego definitiva irá en engine/ (Fase 3) con pruebas automáticas;
// este archivo solo es la interfaz y un motor provisional.

const AVATARES = [
  { e: "🦊", c: "#7a3b2e" }, { e: "🦉", c: "#4a3a6e" }, { e: "🐢", c: "#2e5a4a" },
  { e: "🐉", c: "#2e4f6e" }, { e: "🐱", c: "#5a4a2e" }, { e: "🦋", c: "#3a5a7a" },
  { e: "🐻", c: "#6e4a2e" }, { e: "🐙", c: "#6e2e4f" }, { e: "🦄", c: "#5a3a7a" },
];
const NOMBRES = ["Ana", "Bea", "Carlos", "Dani", "Elena", "Fran"];
const MANO = 6;

const $app = document.getElementById("app");
const $visor = document.getElementById("visor");
const $fondo = document.getElementById("fondo-img");
let CARTAS = [];
let P = null; // partida en curso

// ---------- utilidades ----------
const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const barajar = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const carta = (id) => CARTAS.find((c) => c.id === id);
const imgCarta = (id, cls = "") => `<div class="carta ${cls}" data-id="${id}"><img src="${carta(id).file}" alt="" draggable="false"></div>`;
const avatar = (j, cls = "") => `<div class="avatar ${cls}" style="--c:${AVATARES[j.avatar].c}">${AVATARES[j.avatar].e}</div>`;

function pantalla(html, fondoId) {
  document.body.classList.toggle("en-juego", !!P?.activa);
  $app.replaceChildren(h(`<section class="pantalla">${html}</section>`));
  if (fondoId) { $fondo.style.backgroundImage = `url(${carta(fondoId).file})`; $fondo.classList.add("on"); }
  else $fondo.classList.remove("on");
  return $app.firstElementChild;
}
function aviso(txt) {
  const a = document.getElementById("aviso");
  a.textContent = txt; a.classList.add("on");
  clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove("on"), 1800);
}
function visor(id, accion, alElegir) {
  $visor.replaceChildren(h(`${imgCarta(id)}<div class="acciones">
    <button class="btn sec" data-a="cerrar">Cerrar</button>
    ${accion ? `<button class="btn" data-a="ok">${accion}</button>` : ""}</div>`));
  $visor.classList.add("on");
  $visor.onclick = (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "cerrar" || e.target === $visor) $visor.classList.remove("on");
    if (a === "ok") { $visor.classList.remove("on"); alElegir(); }
  };
}

// ---------- motor provisional ----------
function nuevaPartida(jugadores) {
  const n = jugadores.length;
  P = {
    jugadores: jugadores.map((j, i) => ({ ...j, id: i, mano: [], puntos: 0 })),
    mazo: barajar(CARTAS.map((c) => c.id)),
    ronda: 0, totalRondas: 2 * n,
    primero: Math.floor(Math.random() * n),
    activa: true,
  };
  P.jugadores.forEach(robarHasta6);
}
function robarHasta6(j) {
  while (j.mano.length < MANO) {
    if (!P.mazo.length) P.mazo = barajar(CARTAS.map((c) => c.id));
    const id = P.mazo.pop();
    // Con menos de 48 cartas se recicla la baraja: nunca dos iguales en la misma mano.
    if (!j.mano.includes(id)) j.mano.push(id);
  }
}
const narrador = () => P.jugadores[(P.primero + P.ronda) % P.jugadores.length];
const otros = () => {
  const n = P.jugadores.length, nar = narrador().id;
  return Array.from({ length: n - 1 }, (_, k) => P.jugadores[(nar + 1 + k) % n]);
};
const cartasPorJugador = () => (P.jugadores.length === 3 ? 2 : 1);

function puntuar(R) {
  const votantes = otros();
  const aciertos = R.votos.filter((v) => v.carta === R.original).length;
  const extremos = aciertos === 0 || aciertos === votantes.length;
  const pts = Object.fromEntries(P.jugadores.map((j) => [j.id, 0]));
  pts[narrador().id] = extremos ? 0 : 3;
  for (const j of votantes) {
    const acierta = R.votos.find((v) => v.jugador === j.id).carta === R.original;
    pts[j.id] += extremos ? 2 : acierta ? 3 : 0;
  }
  for (const v of R.votos) {
    const autor = R.mesa.find((m) => m.carta === v.carta).jugador;
    if (autor !== narrador().id) pts[autor] += 1;
  }
  P.jugadores.forEach((j) => (j.puntos += pts[j.id]));
  return pts;
}

// ---------- pantallas ----------
function inicio() {
  const fondo = CARTAS[Math.floor(Math.random() * CARTAS.length)].id;
  const s = pantalla(`<div class="pantalla centro">
    <h1 class="logo">IMAGINARIA</h1>
    <p class="lema">Un mundo. Mil interpretaciones.</p>
    <div class="botonera">
      <button class="btn ancho" data-a="nueva">Nueva partida</button>
      <button class="btn sec ancho" data-a="reglas">Cómo se juega</button>
      <button class="btn sec ancho" data-a="coleccion">Colección de cartas</button>
      <button class="btn sec ancho" data-a="ajustes">Ajustes</button>
    </div></div>`, fondo);
  s.onclick = (e) => ({ nueva: jugadores, reglas, coleccion, ajustes })[e.target.dataset.a]?.();
}

function cabecera(titulo, atras) {
  return `<div class="cabecera"><button class="volver" data-a="atras" aria-label="Volver">←</button>
    <h2 class="titulo">${titulo}</h2></div>`;
}

function jugadores() {
  let lista = NOMBRES.slice(0, 4).map((nombre, i) => ({ nombre, avatar: i }));
  let editando = null;
  const pintar = () => {
    const s = pantalla(`${cabecera("¿Quién juega?")}
      <div class="contador">${[3, 4, 5, 6].map((n) => `<button data-n="${n}" class="${n === lista.length ? "on" : ""}">${n}</button>`).join("")}</div>
      <div class="scroll">${lista.map((j, i) => `
        <div class="jugador">${avatar(j)}
          <input value="${esc(j.nombre)}" maxlength="14" data-i="${i}" aria-label="Nombre del jugador ${i + 1}">
        </div>${editando === i ? `<div class="selector-avatar">${AVATARES.map((a, k) =>
          `<div class="avatar" style="--c:${a.c}" data-av="${k}">${a.e}</div>`).join("")}</div>` : ""}`).join("")}
        <p class="nota">Toca un avatar para cambiarlo.</p></div>
      <div class="pie"><button class="btn ancho" data-a="ok">Repartir cartas</button></div>`);
    s.querySelectorAll(".jugador .avatar").forEach((el, i) => (el.onclick = () => { editando = editando === i ? null : i; pintar(); }));
    s.querySelectorAll("[data-av]").forEach((el) => (el.onclick = () => { lista[editando].avatar = +el.dataset.av; editando = null; pintar(); }));
    s.querySelectorAll("input").forEach((el) => (el.oninput = () => (lista[+el.dataset.i].nombre = el.value)));
    s.querySelectorAll("[data-n]").forEach((el) => (el.onclick = () => {
      const n = +el.dataset.n;
      while (lista.length < n) lista.push({ nombre: NOMBRES[lista.length], avatar: lista.length % AVATARES.length });
      lista = lista.slice(0, n); editando = null; pintar();
    }));
    s.querySelector("[data-a=atras]").onclick = inicio;
    s.querySelector("[data-a=ok]").onclick = () => {
      const limpios = lista.map((j, i) => ({ ...j, nombre: j.nombre.trim() || NOMBRES[i] }));
      const nombres = limpios.map((j) => j.nombre.toLowerCase());
      if (new Set(nombres).size !== nombres.length) return aviso("Cada jugador necesita un nombre distinto");
      nuevaPartida(limpios); sorteo();
    };
  };
  pintar();
}

function sorteo() {
  const s = pantalla(`<div class="pantalla centro">
    <h2 class="titulo">¿Quién empieza narrando?</h2>
    <div class="ruleta">${P.jugadores.map((j) => avatar(j, "grande")).join("")}</div>
    <h3 id="elegido" style="font-size:1.6rem;min-height:2em"></h3>
    <div class="pie"><button class="btn" data-a="ok" disabled>Empezar</button></div></div>`);
  const av = s.querySelectorAll(".ruleta .avatar");
  const n = P.jugadores.length, pasos = n * 3 + P.primero;
  let k = 0;
  const girar = () => {
    av.forEach((a) => a.classList.remove("luz"));
    av[k % n].classList.add("luz");
    if (k < pasos) { k++; setTimeout(girar, 60 + k * 9); }
    else {
      s.querySelector("#elegido").textContent = `${P.jugadores[P.primero].nombre} narra primero`;
      const b = s.querySelector("[data-a=ok]"); b.disabled = false; b.onclick = rondaNueva;
    }
  };
  girar();
}

function rondaNueva() {
  P.R = { original: null, pista: "", mesa: [], votos: [] };
  cortina(narrador(), "Vas a narrar. Elige una carta sin que nadie la vea.", manoNarrador);
}

function cortina(j, texto, despues) {
  const s = pantalla(`<div class="pantalla centro cortina">
    <div class="ronda" style="width:100%"><span>Ronda ${P.ronda + 1} de ${P.totalRondas}</span><span>Narra ${esc(narrador().nombre)}</span></div>
    <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px">
      <div class="ojo">🙈</div>
      <h2 class="titulo">Pasa el móvil a ${esc(j.nombre)}</h2>
      ${avatar(j, "grande")}
      <p class="nota">${texto}</p>
      <button class="btn" data-a="ok">Soy ${esc(j.nombre)}, ver mis cartas</button>
    </div></div>`);
  s.querySelector("[data-a=ok]").onclick = despues;
}

function manoNarrador() {
  const j = narrador();
  let elegida = null;
  const pintar = () => {
    const s = pantalla(`
      <div class="ronda"><span>${avatar(j, "mini")}</span><span>Tu mano, ${esc(j.nombre)}</span><span></span></div>
      <h2 class="titulo">${elegida ? "Escribe tu pista" : "Elige la carta que vas a describir"}</h2>
      <div class="scroll">
        ${elegida ? `<div style="max-width:200px;margin:0 auto 18px">${imgCarta(elegida, "elegida")}</div>
          <input class="campo-pista" maxlength="120" placeholder="Una palabra, una frase, una emoción…" value="${esc(P.R.pista)}">
          <p class="nota">Ni muy obvia ni imposible: si todos aciertan o nadie acierta, no sumas.</p>`
        : `<div class="rejilla tres">${j.mano.map((id) => imgCarta(id)).join("")}</div>
          <p class="nota">Toca una carta para verla en grande.</p>`}
      </div>
      <div class="pie">${elegida ? `<button class="btn sec" data-a="cambiar">Otra carta</button><button class="btn" data-a="ok">Confirmar pista</button>` : ""}</div>`);
    s.querySelectorAll(".rejilla .carta").forEach((el) => (el.onclick = () =>
      visor(el.dataset.id, "Elegir esta carta", () => { elegida = el.dataset.id; pintar(); })));
    const input = s.querySelector(".campo-pista");
    if (input) { input.focus(); input.oninput = () => (P.R.pista = input.value); }
    s.querySelector("[data-a=cambiar]")?.addEventListener("click", () => { elegida = null; pintar(); });
    s.querySelector("[data-a=ok]")?.addEventListener("click", () => {
      if (!P.R.pista.trim()) return aviso("Escribe una pista");
      P.R.pista = P.R.pista.trim(); P.R.original = elegida;
      P.R.mesa.push({ carta: elegida, jugador: j.id });
      siguienteSeleccion(0);
    });
  };
  pintar();
}

function siguienteSeleccion(k) {
  const lista = otros();
  if (k >= lista.length) return siguienteVoto(0);
  const j = lista[k];
  const cuantas = cartasPorJugador();
  cortina(j, `${esc(narrador().nombre)} ha dado su pista. Elige ${cuantas === 2 ? "dos cartas" : "una carta"} que encaje${cuantas === 2 ? "n" : ""}.`,
    () => manoJugador(j, cuantas, () => siguienteSeleccion(k + 1)));
}

function bannerPista() {
  return `<div class="pista">${avatar(narrador())}<div class="bocadillo">${esc(P.R.pista)}</div></div>`;
}

function manoJugador(j, cuantas, despues) {
  const elegidas = [];
  const enMesa = new Set(P.R.mesa.map((m) => m.carta));
  const pintar = () => {
    const s = pantalla(`
      <div class="ronda"><span>${avatar(j, "mini")}</span><span>Tu mano, ${esc(j.nombre)}</span><span>${elegidas.length}/${cuantas}</span></div>
      ${bannerPista()}
      <div class="scroll"><div class="rejilla tres">${j.mano.map((id) =>
        imgCarta(id, elegidas.includes(id) ? "elegida" : enMesa.has(id) ? "propia" : "")).join("")}</div>
        <p class="nota">Elige ${cuantas === 2 ? "dos cartas" : "la carta"} que mejor engañe a los demás.</p></div>
      <div class="pie"><button class="btn ancho" data-a="ok" ${elegidas.length === cuantas ? "" : "disabled"}>Confirmar</button></div>`);
    s.querySelectorAll(".carta").forEach((el) => (el.onclick = () => {
      const id = el.dataset.id;
      if (elegidas.includes(id)) { elegidas.splice(elegidas.indexOf(id), 1); return pintar(); }
      if (enMesa.has(id)) return aviso("Esa ilustración ya está en la mesa");
      visor(id, "Elegir esta carta", () => {
        if (elegidas.length === cuantas) elegidas.shift();
        elegidas.push(id); pintar();
      });
    }));
    s.querySelector("[data-a=ok]").onclick = () => {
      elegidas.forEach((c) => P.R.mesa.push({ carta: c, jugador: j.id }));
      despues();
    };
  };
  pintar();
}

function siguienteVoto(k) {
  if (k === 0) P.R.orden = barajar(P.R.mesa.map((m) => m.carta));
  const lista = otros();
  if (k >= lista.length) return revelacion();
  const j = lista[k];
  cortina(j, "Toca votar. Busca la carta del narrador.", () => votar(j, () => siguienteVoto(k + 1)));
}

function votar(j, despues) {
  let voto = null;
  const propias = new Set(P.R.mesa.filter((m) => m.jugador === j.id).map((m) => m.carta));
  const pintar = () => {
    const s = pantalla(`
      <div class="ronda"><span>${avatar(j, "mini")}</span><span>Vota ${esc(j.nombre)}</span><span></span></div>
      ${bannerPista()}
      <div class="scroll"><div class="rejilla${P.R.orden.length > 4 ? " tres" : ""}">${P.R.orden.map((id) =>
        imgCarta(id, id === voto ? "elegida" : propias.has(id) ? "propia" : "")).join("")}</div>
        <p class="nota">Las cartas apagadas son tuyas: no puedes votarlas.</p></div>
      <div class="pie"><button class="btn ancho" data-a="ok" ${voto ? "" : "disabled"}>Votar</button></div>`);
    s.querySelectorAll(".carta").forEach((el) => (el.onclick = () => {
      const id = el.dataset.id;
      if (propias.has(id)) return aviso("No puedes votar tu propia carta");
      visor(id, "Votar esta carta", () => { voto = id; pintar(); });
    }));
    s.querySelector("[data-a=ok]").onclick = () => { P.R.votos.push({ jugador: j.id, carta: voto }); despues(); };
  };
  pintar();
}

function revelacion() {
  const pts = puntuar(P.R);
  const jug = (id) => P.jugadores[id];
  const aciertos = P.R.votos.filter((v) => v.carta === P.R.original).length;
  const n = otros().length;
  const resumen = aciertos === 0 ? "¡Nadie la encontró!" : aciertos === n ? "¡Todos la encontraron!" : `${aciertos} de ${n} la encontraron`;
  const s = pantalla(`
    <h2 class="titulo">${resumen}</h2>
    ${bannerPista()}
    <div class="scroll revelacion"><div class="rejilla${P.R.orden.length > 4 ? " tres" : ""}">${P.R.orden.map((id) => {
      const m = P.R.mesa.find((x) => x.carta === id);
      const votos = P.R.votos.filter((v) => v.carta === id);
      return `<div class="item"><div style="position:relative">
          ${id === P.R.original ? `<span class="sello">CARTA DEL NARRADOR</span>` : ""}
          ${imgCarta(id, id === P.R.original ? "original" : "")}</div>
        <div class="autor">${avatar(jug(m.jugador), "mini")} ${esc(jug(m.jugador).nombre)}</div>
        <div class="votos">${votos.map((v) => avatar(jug(v.jugador), "mini")).join("")}</div></div>`;
    }).join("")}</div></div>
    <div class="pie"><button class="btn ancho" data-a="ok">Ver puntuaciones</button></div>`, P.R.original);
  s.querySelector("[data-a=ok]").onclick = () => marcador(pts);
}

function marcador(pts) {
  const orden = [...P.jugadores].sort((a, b) => b.puntos - a.puntos);
  const max = Math.max(1, ...orden.map((j) => j.puntos));
  const ultima = P.ronda + 1 >= P.totalRondas;
  const s = pantalla(`
    <h2 class="titulo">Puntuaciones</h2>
    <div class="ronda" style="justify-content:center">Ronda ${P.ronda + 1} de ${P.totalRondas}</div>
    <div class="scroll marcador">${orden.map((j, i) => `
      <div class="fila ${i === 0 ? "primero" : ""}">${avatar(j)}
        <div class="nombre">${esc(j.nombre)}<div class="barra"><i style="width:${(j.puntos / max) * 100}%"></i></div></div>
        <span class="suma">+${pts[j.id]}</span><span class="total">${j.puntos}</span></div>`).join("")}</div>
    <div class="pie"><button class="btn ancho" data-a="ok">${ultima ? "Ver resultado final" : "Siguiente ronda"}</button></div>`);
  s.querySelector("[data-a=ok]").onclick = () => {
    if (ultima) return fin();
    // Las cartas jugadas salen de las manos y cada uno roba hasta tener seis.
    P.R.mesa.forEach((m) => { const j = P.jugadores[m.jugador]; j.mano.splice(j.mano.indexOf(m.carta), 1); });
    P.jugadores.forEach(robarHasta6);
    P.ronda++; rondaNueva();
  };
}

function fin() {
  P.activa = false;
  const max = Math.max(...P.jugadores.map((j) => j.puntos));
  const ganadores = P.jugadores.filter((j) => j.puntos === max);
  const orden = [...P.jugadores].sort((a, b) => b.puntos - a.puntos);
  const s = pantalla(`<div class="pantalla centro">
    <p class="lema">Fin de la partida</p>
    <div class="ruleta">${ganadores.map((j) => avatar(j, "grande luz")).join("")}</div>
    <h2 class="titulo">${ganadores.length > 1 ? "¡Victoria compartida!" : `¡Gana ${esc(ganadores[0].nombre)}!`}</h2>
    <div class="marcador">${orden.map((j) => `<div class="fila">${avatar(j, "mini")}<div class="nombre">${esc(j.nombre)}</div><span class="total">${j.puntos}</span></div>`).join("")}</div>
    <div class="botonera"><button class="btn ancho" data-a="otra">Jugar otra vez</button>
      <button class="btn sec ancho" data-a="inicio">Volver al inicio</button></div></div>`);
  s.querySelector("[data-a=otra]").onclick = () => { nuevaPartida(P.jugadores.map(({ nombre, avatar }) => ({ nombre, avatar }))); sorteo(); };
  s.querySelector("[data-a=inicio]").onclick = inicio;
}

function coleccion() {
  const s = pantalla(`${cabecera("Colección de cartas")}
    <p class="nota">${CARTAS.length} de 48 ilustraciones</p>
    <div class="scroll coleccion"><div class="rejilla tres">${CARTAS.map((c) =>
      `<div>${imgCarta(c.id)}<div class="etiqueta">${c.category}</div></div>`).join("")}</div></div>`);
  s.querySelector("[data-a=atras]").onclick = inicio;
  s.querySelectorAll(".carta").forEach((el) => (el.onclick = () => visor(el.dataset.id)));
}

function reglas() {
  const s = pantalla(`${cabecera("Cómo se juega")}
    <div class="scroll" style="max-width:560px;margin:0 auto;line-height:1.55">
      <p><b>1. El narrador</b> elige una carta de su mano sin enseñarla y dice una pista: una palabra, una frase, una emoción, una canción…</p>
      <p><b>2. Los demás</b> eligen de su mano la carta que mejor encaje con esa pista. Con 3 jugadores, cada uno elige dos.</p>
      <p><b>3. Se mezclan</b> todas las cartas y cada jugador vota en secreto cuál cree que es la del narrador. Nadie puede votar su propia carta.</p>
      <p><b>4. Puntos:</b> si aciertan algunos pero no todos, el narrador y quienes acertaron ganan 3. Si aciertan todos o nadie, el narrador gana 0 y los demás 2. Además, cada jugador gana 1 punto por cada voto que reciba su carta.</p>
      <p><b>5. Fin:</b> cada jugador narra dos veces. Gana quien más puntos tenga; si hay empate, la victoria se comparte.</p>
    </div>`);
  s.querySelector("[data-a=atras]").onclick = inicio;
}

function ajustes() {
  const reducir = localStorage.getItem("imaginaria.reducir") === "1";
  const s = pantalla(`${cabecera("Ajustes")}
    <label class="ajuste">Reducir animaciones <input type="checkbox" ${reducir ? "checked" : ""}></label>
    <p class="nota">Versión de prueba (Fase 2) · © 2026 Emilio</p>`);
  s.querySelector("[data-a=atras]").onclick = inicio;
  s.querySelector("input").onchange = (e) => {
    localStorage.setItem("imaginaria.reducir", e.target.checked ? "1" : "0");
    document.body.classList.toggle("reducir", e.target.checked);
  };
}

function salir() {
  $visor.replaceChildren(h(`<div class="dialogo"><h2 class="titulo">¿Salir de la partida?</h2>
    <p class="nota">Se perderá la partida en curso.</p>
    <div class="acciones"><button class="btn sec" data-a="cerrar">Seguir jugando</button>
    <button class="btn" data-a="ok">Salir</button></div></div>`));
  $visor.classList.add("on");
  $visor.onclick = (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "cerrar" || e.target === $visor) $visor.classList.remove("on");
    if (a === "ok") { $visor.classList.remove("on"); P.activa = false; inicio(); }
  };
}
document.getElementById("salir").onclick = salir;

// ---------- arranque ----------
document.body.classList.toggle("reducir", localStorage.getItem("imaginaria.reducir") === "1");
fetch("data/cartas.json").then((r) => r.json()).then((c) => { CARTAS = c; inicio(); });
