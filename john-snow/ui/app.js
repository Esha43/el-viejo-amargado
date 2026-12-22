import { Tablero } from "./tablero.js";
import { fichaHTML } from "./fichas.js";
import { vistaVacia, descubrirCaso, investigarCalle, clausurar } from "./prueba.js";

const $ = (s) => document.querySelector(s);
const traer = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r; };

async function empezar() {
  const [soho, base] = await Promise.all([traer("data/soho.json").then((r) => r.json()), traer("data/soho-base.svg").then((r) => r.text())]);
  let vista = vistaVacia(), sel = null;
  const tablero = new Tablero({ caja: $("#plano"), soho, base, alElegir: (s) => { sel = s; hoja(); } });
  const calleDe = (s) => (s?.tipo === "calle" ? s.id : s?.tipo === "casa" ? soho.domicilios.find((d) => d.id === s.id).calle : null);

  function hoja() {
    $("#ficha").innerHTML = fichaHTML(sel, vista, soho);
    $("#n-casos").textContent = vista.casos.length;
    $("#n-calles").textContent = Object.keys(vista.abasto).length;
    $("#n-cerradas").textContent = Object.keys(vista.clausuradas).length;
    const calle = calleDe(sel);
    $("#investigar").disabled = !calle || calle in vista.abasto;
    $("#clausurar").disabled = sel?.tipo !== "fuente" || sel.id in vista.clausuradas;
  }
  const refrescar = () => { tablero.pintar(vista); hoja(); };

  $("#caso").onclick = () => { const casa = descubrirCaso(vista, soho); refrescar(); tablero.elegir({ tipo: "casa", id: casa }, true); };
  $("#investigar").onclick = () => { investigarCalle(vista, soho, calleDe(sel)); refrescar(); };
  $("#clausurar").onclick = () => { clausurar(vista, sel.id); refrescar(); };
  $("#nuevo").onclick = () => { iniciar(); tablero.zoom(0); };
  function iniciar() { vista = vistaVacia(); for (let i = 0; i < 3; i++) descubrirCaso(vista, soho); refrescar(); tablero.elegir(null); }
  iniciar();
}

empezar().catch((e) => { console.error(e); $("#ficha").innerHTML = "<h2>No se ha podido cargar el plano</h2><p>Comprueba la conexión y vuelve a abrir la página.</p>"; });
