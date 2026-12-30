// Lo que le falta a Chromium 38, el navegador de las LG de 2016 y 2017 (webOS 3). Solo va en antiguo/tele-app.js.
// Lo del idioma lo pone core-js; aquí va lo de la página.
import "core-js/es/array"; import "core-js/es/object"; import "core-js/es/string"; import "core-js/es/number"; import "core-js/es/math"; import "core-js/es/map"; import "core-js/es/set";
import "core-js/es/promise"; import "core-js/es/regexp"; import "core-js/es/symbol"; import "core-js/es/typed-array/uint32-array"; import "core-js/es/global-this";
import "core-js/web/structured-clone"; import "core-js/web/url-search-params"; import "core-js/web/dom-collections";

const E = Element.prototype;
const poner = (donde, nombre, f) => { if (!(nombre in donde)) Object.defineProperty(donde, nombre, { value: f, writable: true, configurable: true }); };
const leer = (donde, nombre, get) => { if (!(nombre in donde)) Object.defineProperty(donde, nombre, { get, configurable: true }); };

// ---- Elementos
poner(E, "closest", function (s) { for (let e = this; e && e.nodeType === 1; e = e.parentNode) if (e.matches(s)) return e; return null; });
poner(E, "append", function (...cosas) { for (const c of cosas) this.appendChild(c instanceof Node ? c : document.createTextNode(c)); });
poner(E, "scrollBy", function ({ top = 0, left = 0 }) { this.scrollTop += top; this.scrollLeft += left; });
// En los dibujos no hay `dataset`: se lee de los atributos cada vez.
leer(SVGElement.prototype, "dataset", function () { const o = {}; for (const a of this.attributes) if (a.name.startsWith("data-")) o[a.name.slice(5).replace(/-(.)/g, (_, c) => c.toUpperCase())] = a.value; return o; });
// Con opciones, este navegador lo tomaría por «ponlo arriba del todo».
const llevar = E.scrollIntoView; E.scrollIntoView = function (o) { return o && typeof o === "object" ? this.scrollIntoViewIfNeeded(false) : llevar.call(this, o); };
// Al dar el foco no se puede pedir que no se mueva nada: se deja todo donde estaba.
for (const clase of [HTMLElement, SVGElement]) {
  const enfocar = clase.prototype.focus; if (!enfocar) continue;
  clase.prototype.focus = function (o) {
    const antes = []; if (o && o.preventScroll) for (let e = this.parentNode; e && e.nodeType === 1; e = e.parentNode) antes.push([e, e.scrollTop, e.scrollLeft]);
    enfocar.call(this); for (const [e, y, x] of antes) { if (e.scrollTop !== y) e.scrollTop = y; if (e.scrollLeft !== x) e.scrollLeft = x; }
  };
}
const caja = E.getBoundingClientRect;
E.getBoundingClientRect = function () { const r = caja.call(this); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height, x: r.left, y: r.top }; };
// La única variable de estilo que cambia durante la partida es el tamaño de las marcas del plano.
const ponerEstilo = CSSStyleDeclaration.prototype.setProperty; let marcas = null;
CSSStyleDeclaration.prototype.setProperty = function (nombre, valor, ...mas) {
  if (nombre !== "--marca") return ponerEstilo.call(this, nombre, valor, ...mas);
  if (!marcas) document.head.appendChild(marcas = document.createElement("style"));
  marcas.textContent = `.caso, .fuente { transform: scale(${valor}); }`;
};

// ---- Teclas y ratón
const TECLA = { 13: "Enter", 27: "Escape", 32: " ", 37: "ArrowLeft", 38: "ArrowUp", 39: "ArrowRight", 40: "ArrowDown", 107: "+", 187: "+", 109: "-", 189: "-" };
leer(KeyboardEvent.prototype, "key", function () { const c = this.keyCode; return TECLA[c] || (c >= 48 && c <= 57 ? String(c - 48) : c >= 96 && c <= 105 ? String(c - 96) : "Unidentified"); });
if (!("PointerEvent" in window)) for (const [de, a] of [["mousedown", "pointerdown"], ["mousemove", "pointermove"], ["mouseup", "pointerup"]]) document.addEventListener(de, (e) => {
  const p = document.createEvent("MouseEvent"); p.initMouseEvent(a, true, true, window, e.detail, e.screenX, e.screenY, e.clientX, e.clientY, false, false, false, false, e.button, null);
  p.pointerId = 1; p.pointerType = "mouse"; e.target.dispatchEvent(p);
}, true);

// ---- Descargas, archivos y formularios
if (!("fetch" in window)) window.fetch = (url) => new Promise((bien, mal) => {
  const x = new XMLHttpRequest(); x.open("GET", url); x.onerror = () => mal(new Error(`${url}: sin conexión`));
  x.onload = () => bien({ ok: x.status >= 200 && x.status < 300, status: x.status, text: () => Promise.resolve(x.responseText), json: () => new Promise((si) => si(JSON.parse(x.responseText))) });
  x.send();
});
poner(Blob.prototype, "arrayBuffer", function () { return new Promise((bien, mal) => { const l = new FileReader(); l.onload = () => bien(l.result); l.onerror = () => mal(l.error); l.readAsArrayBuffer(this); }); });
if (!("get" in FormData.prototype)) window.FormData = class {
  constructor(form) { this.pares = [...form.elements].filter((e) => e.name && !e.disabled && e.type !== "file" && (!/^(radio|checkbox)$/.test(e.type) || e.checked)).map((e) => [e.name, e.value]); }
  get(n) { const p = this.pares.find(([k]) => k === n); return p ? p[1] : null; }
  [Symbol.iterator]() { return this.pares[Symbol.iterator](); }
};
if (!("ResizeObserver" in window)) window.ResizeObserver = class {
  constructor(f) { this.f = f; }
  observe(el) {
    let antes = ""; const mirar = () => { const t = `${el.clientWidth} ${el.clientHeight}`; if (t !== antes) { antes = t; this.f(); } };
    addEventListener("resize", mirar); setInterval(mirar, 400); mirar();
  }
};

// ---- Sonido: conectar no devuelve el destino, y el contexto no se puede parar
if ("AudioNode" in window) { const c = AudioNode.prototype.connect; AudioNode.prototype.connect = function (a, ...mas) { c.call(this, a, ...mas); return a; }; }
if ("AudioContext" in window) { poner(AudioContext.prototype, "suspend", () => Promise.resolve()); poner(AudioContext.prototype, "resume", () => Promise.resolve()); }

// Hasta Chrome 41, `ready` es una función.
if (document.fonts && typeof document.fonts.ready === "function") Object.defineProperty(document.fonts, "ready", { value: document.fonts.ready(), configurable: true });
