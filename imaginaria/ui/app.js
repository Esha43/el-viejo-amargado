// IMAGINARIA · interfaz del modo dispositivo compartido.
// Toda la lógica de reglas está en engine/; aquí solo se pinta lo que permite
// ver la vista filtrada (playerView / publicView) del jugador que tiene el móvil.
import { createGame, applyAction, pendingPlayers, GameError } from "../engine/game.js";
import { playerView, publicView } from "../engine/view.js";
import { cardsPerPlayer, MAX_PLAYERS } from "../engine/players.js";
import { HAND_SIZE } from "../engine/deck.js";
import { Phase } from "../engine/states.js";
import * as storage from "../storage/local.js";
import { ui, AVATARES, NOMBRES, h, esc, imgCarta, avatar, pantalla, aviso, dialogo, visor, cabecera, MENSAJES, cartasElegidas, selectorColecciones } from "./comun.js";
import * as online from "./online.js";

const $visor = document.getElementById("visor");
let CARTAS = [];
let G = null; // estado de la partida (del motor)

const jugador = (id) => G.players.find((p) => p.id === id);
const maxJugadores = () => Math.min(MAX_PLAYERS, Math.floor(cartasElegidas().length / HAND_SIZE));
const semilla = () => crypto.getRandomValues(new Uint32Array(1))[0];

/** Aplica una acción del motor, guarda y pasa a la siguiente pantalla. */
function jugar(accion) {
  try {
    G = applyAction(G, accion);
  } catch (e) {
    if (e instanceof GameError) return aviso(MENSAJES[e.code] ?? "Esa jugada no está permitida");
    throw e;
  }
  storage.save(G);
  continuar();
}
function nueva(players) {
  G = createGame({ players, cardIds: cartasElegidas().map((c) => c.id), seed: semilla() });
  storage.save(G);
  sorteo();
}

// ---------- flujo de la partida ----------
/** Elige la pantalla según la fase. Todo lo privado empieza con una cortina. */
function continuar() {
  if (!G) return inicio();
  const [siguiente] = pendingPlayers(G);
  switch (G.phase) {
    case Phase.CLUE:
      return cortina(siguiente, "Vas a narrar. Elige una carta sin que nadie la vea.", () => manoNarrador(siguiente));
    case Phase.CARDS: {
      const k = cardsPerPlayer(G.players.length);
      return cortina(siguiente, `${esc(jugador(G.current.narratorId).name)} ha dado su pista. Elige ${k === 2 ? "dos cartas" : "una carta"} de tu mano.`,
        () => manoJugador(siguiente));
    }
    case Phase.VOTING:
      return cortina(siguiente, "Toca votar. Busca la carta del narrador.", () => votar(siguiente));
    case Phase.REVEAL: return revelacion();
    case Phase.COMPLETED: return fin();
  }
}

function inicio() {
  ui.enJuego = () => !!G && G.phase !== Phase.COMPLETED;
  ui.salir = salirLocal;
  let guardada = storage.load();
  if (guardada?.phase === Phase.COMPLETED) { storage.clear(); guardada = null; }
  G = null;
  const fondo = CARTAS[Math.floor(Math.random() * CARTAS.length)].id;
  const s = pantalla(`<div class="pantalla centro">
    <h1 class="logo">IMAGINARIA</h1>
    <p class="lema">Un mundo. Mil interpretaciones.</p>
    <div class="botonera">
      ${guardada ? `<button class="btn ancho" data-a="seguir">Continuar partida</button>` : ""}
      ${online.botonVolver()}
      <button class="btn ${guardada ? "sec " : ""}ancho" data-a="nueva">Partida en un móvil</button>
      <button class="btn sec ancho" data-a="varios">Cada uno con su móvil</button>
      <button class="btn sec ancho" data-a="reglas">Cómo se juega</button>
      <button class="btn sec ancho" data-a="coleccion">Colección de cartas</button>
      <button class="btn sec ancho" data-a="ajustes">Ajustes</button>
    </div></div>`, fondo);
  const acciones = {
    seguir: () => { G = guardada; continuar(); },
    nueva: () => guardada
      ? dialogo(`<div class="dialogo"><h2 class="titulo">¿Empezar otra partida?</h2>
          <p class="nota">Se borrará la partida guardada.</p>
          <div class="acciones"><button class="btn sec" data-a="cerrar">Cancelar</button>
          <button class="btn" data-a="ok">Empezar</button></div></div>`, { ok: () => { storage.clear(); elegirJugadores(); } })
      : elegirJugadores(),
    reglas, coleccion, ajustes,
    varios: () => online.menu({ inicio }),
    volver: () => online.volver({ inicio }),
  };
  s.onclick = (e) => acciones[e.target.dataset.a]?.();
}

function elegirJugadores() {
  let lista = NOMBRES.slice(0, Math.max(3, Math.min(4, maxJugadores()))).map((nombre, i) => ({ nombre, avatar: i }));
  let editando = null;
  const pintar = () => {
    const max = maxJugadores();
    if (lista.length > max && max >= 3) lista = lista.slice(0, max);
    const cols = selectorColecciones(pintar);
    const s = pantalla(`${cabecera("¿Quién juega?")}
      ${cols.html}
      <div class="contador">${[3, 4, 5, 6].map((n) => `<button data-n="${n}" class="${n === lista.length ? "on" : ""}" ${n > max ? "disabled" : ""}>${n}</button>`).join("")}</div>
      ${max < 3 ? `<p class="nota">Con ${cartasElegidas().length} cartas no hay bastantes: añade otra colección.</p>`
        : max < MAX_PLAYERS ? `<p class="nota">Con ${cartasElegidas().length} cartas se juega hasta ${max}. Para 6 hacen falta 36.</p>` : ""}
      <div class="scroll">${lista.map((j, i) => `
        <div class="jugador">${avatar(j)}
          <input value="${esc(j.nombre)}" maxlength="14" data-i="${i}" aria-label="Nombre del jugador ${i + 1}">
        </div>${editando === i ? `<div class="selector-avatar">${AVATARES.map((a, k) =>
          `<div class="avatar" style="--c:${a.c}" data-av="${k}">${a.e}</div>`).join("")}</div>` : ""}`).join("")}
        <p class="nota">Toca un avatar para cambiarlo.</p></div>
      <div class="pie"><button class="btn ancho" data-a="ok" ${max < lista.length ? "disabled" : ""}>Repartir cartas</button></div>`);
    cols.enlazar(s);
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
      const players = lista.map((j, i) => ({ name: j.nombre.trim() || NOMBRES[i], avatar: j.avatar }));
      const nombres = players.map((j) => j.name.toLowerCase());
      if (new Set(nombres).size !== nombres.length) return aviso("Cada jugador necesita un nombre distinto");
      nueva(players);
    };
  };
  pintar();
}

function sorteo() {
  const s = pantalla(`<div class="pantalla centro">
    <h2 class="titulo">¿Quién empieza narrando?</h2>
    <div class="ruleta">${G.players.map((j) => avatar(j, "grande")).join("")}</div>
    <h3 id="elegido" style="font-size:1.6rem;min-height:2em"></h3>
    <div class="pie"><button class="btn" data-a="ok" disabled>Empezar</button></div></div>`);
  const av = s.querySelectorAll(".ruleta .avatar");
  const n = G.players.length, pasos = n * 3 + G.firstNarrator;
  let k = 0;
  const girar = () => {
    av.forEach((a) => a.classList.remove("luz"));
    av[k % n].classList.add("luz");
    if (k < pasos) { k++; setTimeout(girar, 60 + k * 9); }
    else {
      s.querySelector("#elegido").textContent = `${G.players[G.firstNarrator].name} narra primero`;
      const b = s.querySelector("[data-a=ok]"); b.disabled = false; b.onclick = continuar;
    }
  };
  girar();
}

function cortina(id, texto, despues) {
  const j = jugador(id);
  const s = pantalla(`<div class="pantalla centro cortina">
    <div class="ronda" style="width:100%"><span>Ronda ${G.round + 1} de ${G.totalRounds}</span>
      <span>Narra ${esc(jugador(G.current.narratorId).name)}</span></div>
    <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px">
      <div class="ojo">🙈</div>
      <h2 class="titulo">Pasa el móvil a ${esc(j.name)}</h2>
      ${avatar(j, "grande")}
      <p class="nota">${texto}</p>
      <button class="btn" data-a="ok">Soy ${esc(j.name)}, ver mis cartas</button>
    </div></div>`);
  s.querySelector("[data-a=ok]").onclick = despues;
}

const cabeceraMano = (j, extra = "") =>
  `<div class="ronda"><span>${avatar(j, "mini")}</span><span>${esc(j.name)}</span><span>${extra}</span></div>`;
const bannerPista = () =>
  `<div class="pista">${avatar(jugador(G.current.narratorId))}<div class="bocadillo">${esc(G.current.clue)}</div></div>`;

function manoNarrador(id) {
  const j = jugador(id);
  const mano = playerView(G, id).hand;
  let elegida = null, pista = "";
  const pintar = () => {
    const s = pantalla(`${cabeceraMano(j)}
      <h2 class="titulo">${elegida ? "Escribe tu pista" : "Elige la carta que vas a describir"}</h2>
      <div class="scroll">
        ${elegida ? `<div style="max-width:200px;margin:0 auto 18px">${imgCarta(elegida, "elegida")}</div>
          <input id="pista" class="campo-pista" maxlength="120" placeholder="Una palabra, una frase, una emoción…" value="${esc(pista)}">
          <p class="nota">Ni muy obvia ni imposible: si todos aciertan o nadie acierta, no sumas.</p>`
        : `<div class="rejilla tres">${mano.map((c) => imgCarta(c)).join("")}</div>
          <p class="nota">Toca una carta para verla en grande.</p>`}
      </div>
      <div class="pie">${elegida ? `<button class="btn sec" data-a="cambiar">Otra carta</button><button class="btn" data-a="ok">Confirmar pista</button>` : ""}</div>`);
    s.querySelectorAll(".rejilla .carta").forEach((el) => (el.onclick = () =>
      visor(el.dataset.id, "Elegir esta carta", () => { elegida = el.dataset.id; pintar(); })));
    const input = s.querySelector("#pista");
    if (input) { input.focus(); input.oninput = () => (pista = input.value); }
    s.querySelector("[data-a=cambiar]")?.addEventListener("click", () => { elegida = null; pintar(); });
    s.querySelector("[data-a=ok]")?.addEventListener("click", () =>
      jugar({ type: "NARRATOR_SUBMIT", playerId: id, cardId: elegida, clue: pista }));
  };
  pintar();
}

function manoJugador(id) {
  const j = jugador(id);
  const mano = playerView(G, id).hand;
  const cuantas = cardsPerPlayer(G.players.length);
  const elegidas = [];
  const pintar = () => {
    const s = pantalla(`${cabeceraMano(j, `${elegidas.length}/${cuantas}`)}
      ${bannerPista()}
      <div class="scroll"><div class="rejilla tres">${mano.map((c) => imgCarta(c, elegidas.includes(c) ? "elegida" : "")).join("")}</div>
        <p class="nota">Elige ${cuantas === 2 ? "dos cartas" : "la carta"} que mejor pueda despistar a los demás.</p></div>
      <div class="pie"><button class="btn ancho" data-a="ok" ${elegidas.length === cuantas ? "" : "disabled"}>Confirmar</button></div>`);
    s.querySelectorAll(".carta").forEach((el) => (el.onclick = () => {
      const c = el.dataset.id;
      if (elegidas.includes(c)) { elegidas.splice(elegidas.indexOf(c), 1); return pintar(); }
      visor(c, "Elegir esta carta", () => {
        if (elegidas.length === cuantas) elegidas.shift();
        elegidas.push(c); pintar();
      });
    }));
    s.querySelector("[data-a=ok]").onclick = () => jugar({ type: "SUBMIT_CARDS", playerId: id, cardIds: [...elegidas] });
  };
  pintar();
}

function votar(id) {
  const j = jugador(id);
  const v = playerView(G, id);
  const propias = new Set(v.mySubmissions);
  let voto = null;
  const pintar = () => {
    const s = pantalla(`${cabeceraMano(j, "vota")}
      ${bannerPista()}
      <div class="scroll"><div class="rejilla${v.table.length > 4 ? " tres" : ""}">${v.table.map((c) =>
        imgCarta(c, c === voto ? "elegida" : propias.has(c) ? "propia" : "")).join("")}</div>
        <p class="nota">Las cartas apagadas son tuyas: no puedes votarlas.</p></div>
      <div class="pie"><button class="btn ancho" data-a="ok" ${voto ? "" : "disabled"}>Votar</button></div>`);
    s.querySelectorAll(".carta").forEach((el) => (el.onclick = () => {
      const c = el.dataset.id;
      if (propias.has(c)) return aviso("No puedes votar tu propia carta");
      visor(c, "Votar esta carta", () => { voto = c; pintar(); });
    }));
    s.querySelector("[data-a=ok]").onclick = () => jugar({ type: "CAST_VOTE", playerId: id, cardId: voto });
  };
  pintar();
}

function revelacion() {
  const v = publicView(G);
  const { narratorCard, submissions, votes } = v.reveal;
  const aciertos = votes.filter((x) => x.cardId === narratorCard).length;
  const n = votes.length;
  const resumen = aciertos === 0 ? "¡Nadie la encontró!" : aciertos === n ? "¡Todos la encontraron!" : `${aciertos} de ${n} la encontraron`;
  const s = pantalla(`
    <h2 class="titulo">${resumen}</h2>
    ${bannerPista()}
    <div class="scroll revelacion"><div class="rejilla${v.table.length > 4 ? " tres" : ""}">${v.table.map((c) => {
      const autor = jugador(submissions.find((x) => x.cardId === c).playerId);
      const suyos = votes.filter((x) => x.cardId === c);
      return `<div class="item"><div style="position:relative">
          ${c === narratorCard ? `<span class="sello">CARTA DEL NARRADOR</span>` : ""}
          ${imgCarta(c, c === narratorCard ? "original" : "")}</div>
        <div class="autor">${avatar(autor, "mini")} ${esc(autor.name)}</div>
        <div class="votos">${suyos.map((x) => avatar(jugador(x.playerId), "mini")).join("")}</div></div>`;
    }).join("")}</div></div>
    <div class="pie"><button class="btn ancho" data-a="ok">Ver puntuaciones</button></div>`, narratorCard);
  s.querySelector("[data-a=ok]").onclick = marcador;
}

function marcador() {
  const v = publicView(G);
  const pts = v.reveal.scores;
  const orden = [...v.players].sort((a, b) => b.score - a.score);
  const max = Math.max(1, ...orden.map((j) => j.score));
  const ultima = G.round + 1 >= G.totalRounds;
  const s = pantalla(`
    <h2 class="titulo">Puntuaciones</h2>
    <div class="ronda" style="justify-content:center">Ronda ${G.round + 1} de ${G.totalRounds}</div>
    <div class="scroll marcador">${orden.map((j, i) => `
      <div class="fila ${i === 0 ? "primero" : ""}">${avatar(j)}
        <div class="nombre">${esc(j.name)}<div class="barra"><i style="width:${(j.score / max) * 100}%"></i></div></div>
        <span class="suma">+${pts[j.id].total}</span><span class="total">${j.score}</span></div>`).join("")}</div>
    <div class="pie"><button class="btn sec" data-a="ver">Ver cartas</button>
      <button class="btn" data-a="ok">${ultima ? "Resultado final" : "Siguiente ronda"}</button></div>`);
  s.querySelector("[data-a=ver]").onclick = revelacion;
  s.querySelector("[data-a=ok]").onclick = () => jugar({ type: "NEXT_ROUND" });
}

function fin() {
  const ganadores = G.winners.map(jugador);
  const orden = [...G.players].sort((a, b) => b.score - a.score);
  storage.clear();
  const s = pantalla(`<div class="pantalla centro">
    <p class="lema">Fin de la partida</p>
    <div class="ruleta">${ganadores.map((j) => avatar(j, "grande luz")).join("")}</div>
    <h2 class="titulo">${ganadores.length > 1 ? "¡Victoria compartida!" : `¡Gana ${esc(ganadores[0].name)}!`}</h2>
    <div class="marcador">${orden.map((j) => `<div class="fila">${avatar(j, "mini")}<div class="nombre">${esc(j.name)}</div><span class="total">${j.score}</span></div>`).join("")}</div>
    <div class="botonera"><button class="btn ancho" data-a="otra">Jugar otra vez</button>
      <button class="btn sec ancho" data-a="inicio">Volver al inicio</button></div></div>`);
  s.querySelector("[data-a=otra]").onclick = () => nueva(G.players.map(({ name, avatar }) => ({ name, avatar })));
  s.querySelector("[data-a=inicio]").onclick = inicio;
}

function coleccion() {
  const s = pantalla(`${cabecera("Colección de cartas")}
    <p class="nota">${CARTAS.length} ilustraciones</p>
    <div class="scroll coleccion">${ui.colecciones.map((col) => `<h3 class="grupo">${esc(col.name)}</h3>
      <div class="rejilla tres">${CARTAS.filter((c) => c.collection === col.id).map((c) =>
        `<div>${imgCarta(c.id)}<div class="etiqueta">${esc(c.category)}</div></div>`).join("")}</div>`).join("")}</div>`);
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
      <p><b>Un solo móvil:</b> pasad el móvil cuando la app lo pida. Cada pantalla privada empieza tapada hasta que su dueño la abre.</p>
    </div>`);
  s.querySelector("[data-a=atras]").onclick = inicio;
}

function ajustes() {
  let reducir = false;
  try { reducir = localStorage.getItem("imaginaria.reducir") === "1"; } catch { /* sin almacenamiento */ }
  const s = pantalla(`${cabecera("Ajustes")}
    <label class="ajuste">Reducir animaciones <input type="checkbox" ${reducir ? "checked" : ""}></label>
    <p class="nota">Versión 0.4 · © 2026 Emilio · Uso familiar</p>`);
  s.querySelector("[data-a=atras]").onclick = inicio;
  s.querySelector("input").onchange = (e) => {
    try { localStorage.setItem("imaginaria.reducir", e.target.checked ? "1" : "0"); } catch { /* sin almacenamiento */ }
    document.body.classList.toggle("reducir", e.target.checked);
  };
}

const salirLocal = () => dialogo(
  `<div class="dialogo"><h2 class="titulo">¿Salir de la partida?</h2>
    <p class="nota">Queda guardada: podrás continuarla desde el inicio.</p>
    <div class="acciones"><button class="btn sec" data-a="cerrar">Seguir jugando</button>
    <button class="btn" data-a="ok">Salir</button></div></div>`, { ok: inicio });
document.getElementById("salir").onclick = () => ui.salir();

// ---------- arranque ----------
try { document.body.classList.toggle("reducir", localStorage.getItem("imaginaria.reducir") === "1"); } catch { /* sin almacenamiento */ }
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
Promise.all(["data/cartas.json", "data/colecciones.json"].map((u) => fetch(u).then((r) => r.json())))
  .then(([c, col]) => { CARTAS = ui.cartas = c; ui.colecciones = col; online.arrancar({ inicio }) || inicio(); });
