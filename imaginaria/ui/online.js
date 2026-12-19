// IMAGINARIA · modo "cada uno con su móvil" y pantalla "Mesa" para la tele.
// Cada dispositivo pinta solo la vista que le envía el anfitrión.
import { Anfitrion, Invitado, anfitrionGuardado, invitadoGuardado, olvidarSala, normalizarCodigo } from "../net/sala.js";
import { cardsPerPlayer } from "../engine/players.js";
import { Phase } from "../engine/states.js";
import { ui, NOMBRES, esc, imgCarta, avatar, pantalla, aviso, dialogo, visor, visorAbierto, cabecera, MENSAJES, campoJugador, cartasElegidas, selectorColecciones } from "./comun.js";

let sala = null;     // Anfitrion o Invitado
let ultimo = null;   // último estado recibido
let clave = "";      // qué pantalla está pintada (para no perder la selección al refrescar)
let sel = { clave: "", cartas: [], pista: "", voto: null };
let volverInicio = () => {};
let perfil = (() => { try { return JSON.parse(localStorage.getItem("imaginaria.perfil")) ?? null; } catch { return null; } })()
  ?? { nombre: "", avatar: Math.floor(Math.random() * 9) };
const guardarPerfil = () => { try { localStorage.setItem("imaginaria.perfil", JSON.stringify(perfil)); } catch { /* sin almacenamiento */ } };

// ---------- entrada desde el inicio ----------
export function arrancar({ inicio }) {
  volverInicio = inicio;
  const codigo = normalizarCodigo(new URLSearchParams(location.search).get("sala") ?? "");
  if (codigo.length !== 4) return false;
  const i = invitadoGuardado();
  if (i?.codigo === codigo) abrirInvitado(i); else unirse(codigo);
  return true;
  return false;
}

export function botonVolver() {
  const a = anfitrionGuardado(), i = invitadoGuardado();
  if (a) return `<button class="btn ancho" data-a="volver">Volver a tu sala ${esc(a.codigo)}</button>`;
  if (i) return `<button class="btn ancho" data-a="volver">Volver a la sala ${esc(i.codigo)}</button>`;
  return "";
}

export function volver({ inicio }) {
  volverInicio = inicio;
  const a = anfitrionGuardado(), i = invitadoGuardado();
  if (a) return abrirAnfitrion(true);
  if (i) return abrirInvitado(i);
}

export function menu({ inicio }) {
  volverInicio = inicio;
  const s = pantalla(`${cabecera("Cada uno con su móvil")}
    <div class="pantalla centro">
      <p class="nota" style="max-width:420px">Uno crea la sala y los demás se unen con su código. Cada móvil ve solo sus cartas. Hace falta internet para conectarse.</p>
      <div class="botonera">
        <button class="btn ancho" data-a="crear">Crear sala</button>
        <button class="btn sec ancho" data-a="unirse">Unirme a una sala</button>
        <button class="btn sec ancho" data-a="mesa">Pantalla para la tele</button>
      </div></div>`);
  s.querySelector("[data-a=atras]").onclick = inicio;
  s.querySelector("[data-a=crear]").onclick = crear;
  s.querySelector("[data-a=unirse]").onclick = () => unirse("");
  s.querySelector("[data-a=mesa]").onclick = mesa;
}

function formularioPerfil(titulo, extra, boton, alEnviar, conColecciones = false) {
  const pintar = () => {
    const cols = conColecciones ? selectorColecciones(pintar) : null;
    const campo = campoJugador(perfil.nombre, perfil.avatar, (c) => {
      if (c.nombre !== undefined) perfil.nombre = c.nombre;
      if (c.avatar !== undefined) perfil.avatar = c.avatar;
      if (c.repintar) pintar();
    });
    const s = pantalla(`${cabecera(titulo)}<div class="scroll" style="max-width:520px;margin:0 auto;width:100%">
      ${extra}${cols ? `<p class="nota">Colecciones de cartas</p>${cols.html}` : ""}<p class="nota">Tu nombre y tu avatar</p>${campo.html}</div>
      <div class="pie"><button class="btn ancho" data-a="ok">${boton}</button></div>`);
    campo.enlazar(s);
    cols?.enlazar(s);
    s.querySelector("[data-a=atras]").onclick = () => menu({ inicio: volverInicio });
    s.querySelector("[data-a=ok]").onclick = () => {
      perfil.nombre = perfil.nombre.trim();
      if (!perfil.nombre) return aviso("Escribe tu nombre");
      guardarPerfil();
      alEnviar(s);
    };
  };
  pintar();
}

function crear() {
  if (!perfil.nombre) perfil.nombre = NOMBRES[0];
  formularioPerfil("Crear sala", "", "Crear sala", () => {
    if (cartasElegidas().length < 18) return aviso("Con esas colecciones no hay cartas suficientes");
    abrirAnfitrion(false);
  }, true);
}

function unirse(codigo) {
  formularioPerfil("Unirme a una sala",
    `<p class="nota">Código de la sala</p>
     <input id="codigo" class="campo-pista" maxlength="4" autocapitalize="characters" autocomplete="off" value="${esc(codigo)}" style="letter-spacing:.4em;text-transform:uppercase;margin-bottom:16px">`,
    "Unirme", (s) => {
      const c = normalizarCodigo(s.querySelector("#codigo").value);
      if (c.length !== 4) return aviso("El código tiene 4 letras");
      abrirInvitado({ codigo: c, nombre: perfil.nombre, avatar: perfil.avatar, rol: "jugador" });
    });
  // Conserva el código escrito si se repinta el formulario al cambiar de avatar.
  document.querySelector("#codigo")?.addEventListener("input", (e) => (codigo = e.target.value));
}

function mesa() {
  const s = pantalla(`${cabecera("Pantalla para la tele")}
    <div class="pantalla centro">
      <p class="nota" style="max-width:420px">Abre IMAGINARIA en el navegador de la tele o del ordenador conectado a ella y escribe el código de la sala. Aquí solo se verá lo que todos pueden ver.</p>
      <input id="codigo" class="campo-pista" maxlength="4" autocomplete="off" placeholder="ABCD" style="letter-spacing:.4em;text-transform:uppercase;max-width:260px;margin:18px auto">
      <button class="btn" data-a="ok">Conectar</button></div>`);
  s.querySelector("[data-a=atras]").onclick = () => menu({ inicio: volverInicio });
  s.querySelector("[data-a=ok]").onclick = () => {
    const c = normalizarCodigo(s.querySelector("#codigo").value);
    if (c.length !== 4) return aviso("El código tiene 4 letras");
    abrirInvitado({ codigo: c, nombre: "Mesa", avatar: 0, rol: "mesa" });
  };
}

// ---------- conexión ----------
function preparar() {
  sala?.cerrar?.();
  ultimo = null; clave = "";
  ui.enJuego = () => true;
  ui.salir = salir;
}

function abrirAnfitrion(restaurar) {
  preparar();
  sala = new Anfitrion({
    restaurar, nombre: perfil.nombre || NOMBRES[0], avatar: perfil.avatar,
    cartas: cartasElegidas().map((c) => c.id),
    alCambiar: pintar,
    alError: (code) => aviso(MENSAJES[code] ?? code),
  });
  espera("Abriendo la sala…");
  sala.abrir();
}

function abrirInvitado(datos) {
  preparar();
  sala = new Invitado({
    ...datos,
    alCambiar: (msg) => {
      if (msg.t === "estado") return pintar(msg);
      if (msg.t === "error") return aviso(MENSAJES[msg.code] ?? "Esa jugada no está permitida");
      if (msg.t === "rechazo") { sala = null; aviso(msg.motivo); setTimeout(() => menu({ inicio: volverInicio }), 1500); }
    },
    alEstado: (e) => {
      if (e === "conectado") return;
      const txt = { "sin-sala": `No encuentro la sala ${datos.codigo}. Reintentando…`, "sin-conexion": "Sin conexión. Reintentando…", reconectando: "Reconectando…" }[e];
      if (ultimo) aviso(txt); else espera(txt);
    },
  });
  espera(`Buscando la sala ${datos.codigo}…`);
  sala.abrir();
}

function espera(texto) {
  const s = pantalla(`<div class="pantalla centro"><div class="ojo" style="font-size:2.4rem">✦</div>
    <h2 class="titulo">${esc(texto)}</h2><button class="btn sec" data-a="cancelar">Cancelar</button></div>`);
  s.querySelector("[data-a=cancelar]").onclick = () => { sala?.cerrar(); sala = null; olvidarSala(); volverInicio(); };
}

function salir() {
  const anfitrion = sala instanceof Anfitrion;
  dialogo(`<div class="dialogo"><h2 class="titulo">¿Salir de la sala?</h2>
    <p class="nota">${anfitrion ? "Eres el anfitrión: puedes volver luego con «Volver a tu sala», o cerrarla para todos." : "Podrás volver con «Volver a la sala»."}</p>
    <div class="acciones" style="flex-wrap:wrap"><button class="btn sec" data-a="cerrar">Seguir</button>
    <button class="btn sec" data-a="pausa">Salir</button>
    ${anfitrion ? `<button class="btn" data-a="fin">Cerrar sala</button>` : `<button class="btn" data-a="fin">Abandonar</button>`}</div></div>`, {
    pausa: () => { sala.cerrado = true; sala.peer?.destroy(); sala = null; volverInicio(); },
    fin: () => { sala.cerrar(); sala = null; olvidarSala(); volverInicio(); },
  });
}

const jugar = (accion) => sala?.jugar(accion);

// ---------- pintar según el estado recibido ----------
function pintar(e) {
  ultimo = e;
  const v = e.vista;
  const yo = e.yo;
  const pendiente = !!v && v.waitingFor.includes(yo);
  const nueva = !v ? `sala|${e.rol}` : `${v.phase}|${v.round}|${pendiente}|${e.rol}`;
  const selClave = v ? `${v.phase}|${v.round}` : "";
  if (sel.clave !== selClave) sel = { clave: selClave, cartas: [], pista: "", voto: null };
  document.documentElement.classList.toggle("modo-mesa", e.rol === "mesa");
  // Si la pantalla no cambia, solo se refresca la parte viva (quién falta, conectados…).
  if (nueva === clave) {
    const vivo = document.getElementById("vivo");
    if (vivo) vivo.innerHTML = parteViva(e);
    return;
  }
  if (visorAbierto() && nueva.split("|")[0] === clave.split("|")[0] && nueva.split("|")[1] === clave.split("|")[1]) return;
  clave = nueva;
  if (!v) return e.rol === "mesa" ? mesaSala(e) : salaEspera(e);
  if (e.rol === "mesa") return mesaJuego(e);
  switch (v.phase) {
    case Phase.CLUE: return v.narratorId === yo ? narrar(e) : esperarJugada(e, "está pensando su pista…");
    case Phase.CARDS: return pendiente ? elegirCartas(e) : esperarJugada(e, "Esperando a que elijan sus cartas:");
    case Phase.VOTING: return pendiente ? votar(e) : esperarVotos(e);
    case Phase.REVEAL: return revelacion(e);
    case Phase.COMPLETED: return fin(e);
  }
}

const jugadorDe = (e, id) => e.vista.players.find((p) => p.id === id);
const nombre = (e, id) => esc(jugadorDe(e, id)?.name ?? "");
const faltan = (e) => `<div class="votos" style="justify-content:center">${e.vista.waitingFor.map((id) => avatar(jugadorDe(e, id))).join("")}</div>`;

function parteViva(e) {
  if (!e.vista) return listaSala(e);
  return faltan(e) + desconectados(e);
}
function desconectados(e) {
  const off = e.lista.filter((m) => !m.conectado && m.role === "jugador");
  return off.length ? `<p class="nota">Sin conexión: ${off.map((m) => esc(m.name)).join(", ")}</p>` : "";
}

function listaSala(e) {
  const anfitrion = e.anfitrion;
  return `<div class="marcador">${e.lista.map((m, i) => `
    <div class="fila">${m.role === "mesa" ? `<div class="avatar">📺</div>` : avatar(m)}
      <div class="nombre">${esc(m.name)}${i === 0 ? " · anfitrión" : ""}${m.role === "mesa" ? " · tele" : ""}</div>
      <span class="punto ${m.conectado ? "on" : ""}"></span>
      ${anfitrion && i > 0 ? `<button class="btn sec peq" data-quitar="${i}">Quitar</button>` : ""}</div>`).join("")}</div>
    <p class="nota">${e.lista.filter((m) => m.role === "jugador").length} de 3 a ${e.maxJugadores} jugadores</p>`;
}

function salaEspera(e) {
  const enlace = `${location.origin}${location.pathname}?sala=${e.codigo}`;
  const s = pantalla(`<h2 class="titulo">Sala</h2>
    <div class="codigo">${esc(e.codigo)}</div>
    <p class="nota">${e.anfitrion ? "Los demás pulsan «Cada uno con su móvil», «Unirme» y escriben este código." : "Esperando a que el anfitrión empiece la partida."}</p>
    ${e.anfitrion ? `<div class="pie" style="padding:0 0 10px"><button class="btn sec peq" data-a="copiar">Copiar enlace de invitación</button></div>` : ""}
    <div class="scroll" id="vivo">${listaSala(e)}</div>
    ${e.anfitrion ? `<div class="pie"><button class="btn ancho" data-a="empezar" ${e.puedeEmpezar ? "" : "disabled"}>Empezar partida</button></div>` : ""}`);
  s.addEventListener("click", (ev) => {
    const q = ev.target.closest("[data-quitar]");
    if (q) sala.expulsar(sala.miembros[+q.dataset.quitar].token);
  });
  s.querySelector("[data-a=empezar]")?.addEventListener("click", () => sala.empezar());
  s.querySelector("[data-a=copiar]")?.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(enlace); aviso("Enlace copiado"); } catch { aviso(enlace); }
  });
  // El botón de empezar depende de cuántos haya: en la sala se repinta entera.
  clave = "";
}

const banner = (e) => `<div class="pista">${avatar(jugadorDe(e, e.vista.narratorId))}<div class="bocadillo">${esc(e.vista.clue ?? "…")}</div></div>`;
const info = (e) => `<div class="ronda"><span>${avatar(jugadorDe(e, e.yo), "mini")}</span><span>Ronda ${e.vista.round + 1} de ${e.vista.totalRounds}</span><span>${e.codigo}</span></div>`;

function narrar(e) {
  const mano = e.vista.hand;
  const s = pantalla(`${info(e)}
    <h2 class="titulo">${sel.cartas[0] ? "Escribe tu pista" : "Te toca narrar: elige una carta"}</h2>
    <div class="scroll">
      ${sel.cartas[0] ? `<div style="max-width:200px;margin:0 auto 18px">${imgCarta(sel.cartas[0], "elegida")}</div>
        <input id="pista" class="campo-pista" maxlength="120" placeholder="Una palabra, una frase, una emoción…" value="${esc(sel.pista)}">`
      : `<div class="rejilla tres">${mano.map((c) => imgCarta(c)).join("")}</div>`}
    </div>
    <div class="pie">${sel.cartas[0] ? `<button class="btn sec" data-a="cambiar">Otra carta</button><button class="btn" data-a="ok">Confirmar pista</button>` : ""}</div>`);
  s.querySelectorAll(".rejilla .carta").forEach((el) => (el.onclick = () =>
    visor(el.dataset.id, "Elegir esta carta", () => { sel.cartas = [el.dataset.id]; clave = ""; pintar(ultimo); })));
  const input = s.querySelector("#pista");
  if (input) { input.focus(); input.oninput = () => (sel.pista = input.value); }
  s.querySelector("[data-a=cambiar]")?.addEventListener("click", () => { sel.cartas = []; clave = ""; pintar(ultimo); });
  s.querySelector("[data-a=ok]")?.addEventListener("click", () => {
    if (!sel.pista.trim()) return aviso("Escribe una pista");
    jugar({ type: "NARRATOR_SUBMIT", cardId: sel.cartas[0], clue: sel.pista });
  });
}

function esperarJugada(e, texto) {
  const v = e.vista;
  const s = pantalla(`${info(e)}
    ${v.phase === Phase.CLUE ? `<h2 class="titulo">${nombre(e, v.narratorId)} ${texto}</h2>` : `${banner(e)}<p class="nota">${texto}</p>`}
    <div id="vivo">${parteViva(e)}</div>
    <div class="scroll"><p class="nota">Tu mano</p><div class="rejilla tres">${v.hand.map((c) => imgCarta(c, v.mySubmissions.includes(c) ? "elegida" : "")).join("")}</div></div>`);
  s.querySelectorAll(".carta").forEach((el) => (el.onclick = () => visor(el.dataset.id)));
}

function elegirCartas(e) {
  const v = e.vista;
  const k = cardsPerPlayer(v.players.length);
  const s = pantalla(`${info(e)}${banner(e)}
    <div class="scroll"><div class="rejilla tres">${v.hand.map((c) => imgCarta(c, sel.cartas.includes(c) ? "elegida" : "")).join("")}</div>
      <p class="nota">Elige ${k === 2 ? "dos cartas" : "la carta"} que mejor pueda despistar a los demás.</p></div>
    <div class="pie"><button class="btn ancho" data-a="ok" ${sel.cartas.length === k ? "" : "disabled"}>Confirmar</button></div>`);
  s.querySelectorAll(".carta").forEach((el) => (el.onclick = () => {
    const c = el.dataset.id;
    if (sel.cartas.includes(c)) { sel.cartas = sel.cartas.filter((x) => x !== c); clave = ""; return pintar(ultimo); }
    visor(c, "Elegir esta carta", () => {
      if (sel.cartas.length === k) sel.cartas.shift();
      sel.cartas.push(c); clave = ""; pintar(ultimo);
    });
  }));
  s.querySelector("[data-a=ok]").onclick = () => jugar({ type: "SUBMIT_CARDS", cardIds: [...sel.cartas] });
}

function votar(e) {
  const v = e.vista;
  const propias = new Set(v.mySubmissions);
  const s = pantalla(`${info(e)}${banner(e)}
    <div class="scroll"><div class="rejilla${v.table.length > 4 ? " tres" : ""}">${v.table.map((c) =>
      imgCarta(c, c === sel.voto ? "elegida" : propias.has(c) ? "propia" : "")).join("")}</div>
      <p class="nota">Busca la carta del narrador. Las apagadas son tuyas.</p></div>
    <div class="pie"><button class="btn ancho" data-a="ok" ${sel.voto ? "" : "disabled"}>Votar</button></div>`);
  s.querySelectorAll(".carta").forEach((el) => (el.onclick = () => {
    const c = el.dataset.id;
    if (propias.has(c)) return aviso("No puedes votar tu propia carta");
    visor(c, "Votar esta carta", () => { sel.voto = c; clave = ""; pintar(ultimo); });
  }));
  s.querySelector("[data-a=ok]").onclick = () => jugar({ type: "CAST_VOTE", cardId: sel.voto });
}

function esperarVotos(e) {
  const v = e.vista;
  const propias = new Set(v.mySubmissions);
  const s = pantalla(`${info(e)}${banner(e)}
    <p class="nota">${v.narratorId === e.yo ? "Los demás están votando:" : "Voto enviado. Faltan:"}</p>
    <div id="vivo">${parteViva(e)}</div>
    <div class="scroll"><div class="rejilla${v.table.length > 4 ? " tres" : ""}">${v.table.map((c) =>
      imgCarta(c, c === v.myVote ? "elegida" : propias.has(c) ? "propia" : "")).join("")}</div></div>`);
  s.querySelectorAll(".carta").forEach((el) => (el.onclick = () => visor(el.dataset.id)));
}

function rejillaRevelacion(e) {
  const v = e.vista;
  const { narratorCard, submissions, votes } = v.reveal;
  return `<div class="rejilla${v.table.length > 4 ? " tres" : ""}">${v.table.map((c) => {
    const autor = jugadorDe(e, submissions.find((x) => x.cardId === c).playerId);
    return `<div class="item"><div style="position:relative">
        ${c === narratorCard ? `<span class="sello">CARTA DEL NARRADOR</span>` : ""}
        ${imgCarta(c, c === narratorCard ? "original" : "")}</div>
      <div class="autor">${avatar(autor, "mini")} ${esc(autor.name)}</div>
      <div class="votos">${votes.filter((x) => x.cardId === c).map((x) => avatar(jugadorDe(e, x.playerId), "mini")).join("")}</div></div>`;
  }).join("")}</div>`;
}
function resumen(e) {
  const { narratorCard, votes } = e.vista.reveal;
  const a = votes.filter((x) => x.cardId === narratorCard).length;
  return a === 0 ? "¡Nadie la encontró!" : a === votes.length ? "¡Todos la encontraron!" : `${a} de ${votes.length} la encontraron`;
}
function tablaPuntos(e) {
  const pts = e.vista.reveal?.scores;
  const orden = [...e.vista.players].sort((a, b) => b.score - a.score);
  return `<div class="marcador">${orden.map((j, i) => `<div class="fila ${i === 0 ? "primero" : ""}">${avatar(j, "mini")}
    <div class="nombre">${esc(j.name)}</div>${pts ? `<span class="suma">+${pts[j.id].total}</span>` : ""}<span class="total">${j.score}</span></div>`).join("")}</div>`;
}

function revelacion(e) {
  const ultima = e.vista.round + 1 >= e.vista.totalRounds;
  const s = pantalla(`<h2 class="titulo">${resumen(e)}</h2>${banner(e)}
    <div class="scroll revelacion">${rejillaRevelacion(e)}<h3 class="titulo" style="margin-top:20px">Puntuaciones</h3>${tablaPuntos(e)}</div>
    <div class="pie"><button class="btn ancho" data-a="ok">${ultima ? "Resultado final" : "Siguiente ronda"}</button></div>`, e.vista.reveal.narratorCard);
  s.querySelector("[data-a=ok]").onclick = () => jugar({ type: "NEXT_ROUND" });
}

function fin(e) {
  const g = e.vista.winners.map((id) => jugadorDe(e, id));
  const s = pantalla(`<div class="pantalla centro">
    <p class="lema">Fin de la partida</p>
    <div class="ruleta">${g.map((j) => avatar(j, "grande luz")).join("")}</div>
    <h2 class="titulo">${g.length > 1 ? "¡Victoria compartida!" : `¡Gana ${esc(g[0].name)}!`}</h2>
    ${tablaPuntos({ vista: { ...e.vista, reveal: null } })}
    <div class="botonera"><button class="btn ancho" data-a="inicio">Volver al inicio</button></div></div>`);
  s.querySelector("[data-a=inicio]").onclick = () => { sala?.cerrar(); sala = null; olvidarSala(); volverInicio(); };
}

// ---------- tele ----------
function mesaSala(e) {
  pantalla(`<div class="pantalla centro"><h1 class="logo">IMAGINARIA</h1>
    <p class="lema">Sala</p><div class="codigo">${esc(e.codigo)}</div>
    <p class="nota">Únete desde tu móvil: «Cada uno con su móvil» → «Unirme».</p>
    <div id="vivo" style="width:100%">${listaSala(e)}</div></div>`);
}

function mesaJuego(e) {
  const v = e.vista;
  let cuerpo = "";
  if (v.phase === Phase.CLUE) cuerpo = `<div class="pantalla centro"><div class="avatar grande">${avatar(jugadorDe(e, v.narratorId))}</div>
    <h2 class="titulo">${nombre(e, v.narratorId)} está pensando su pista…</h2></div>`;
  else if (v.phase === Phase.CARDS) cuerpo = `${banner(e)}<p class="nota">Cada uno elige en su móvil. Faltan:</p><div id="vivo">${parteViva(e)}</div>`;
  else if (v.phase === Phase.VOTING) cuerpo = `${banner(e)}<p class="nota">¿Cuál es la carta de ${nombre(e, v.narratorId)}? Votad en vuestro móvil. Faltan:</p>
    <div id="vivo">${parteViva(e)}</div><div class="scroll"><div class="rejilla mesa-cartas">${v.table.map((c) => imgCarta(c)).join("")}</div></div>`;
  else if (v.phase === Phase.REVEAL) cuerpo = `<h2 class="titulo">${resumen(e)}</h2>${banner(e)}
    <div class="mesa-revelacion"><div class="scroll revelacion">${rejillaRevelacion(e)}</div>${tablaPuntos(e)}</div>`;
  else {
    const g = v.winners.map((id) => jugadorDe(e, id));
    cuerpo = `<div class="pantalla centro"><p class="lema">Fin de la partida</p>
      <h2 class="titulo">${g.length > 1 ? "¡Victoria compartida!" : `¡Gana ${esc(g[0].name)}!`}</h2>${tablaPuntos({ vista: { ...v, reveal: null } })}</div>`;
  }
  pantalla(`<div class="ronda"><span>IMAGINARIA · sala ${esc(e.codigo)}</span><span>Ronda ${Math.min(v.round + 1, v.totalRounds)} de ${v.totalRounds}</span></div>${cuerpo}`,
    v.phase === Phase.REVEAL ? v.reveal.narratorCard : null);
}
