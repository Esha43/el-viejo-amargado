// Lo que les falta a los navegadores antiguos. Solo va en la copia de antiguo/.
const poner = (donde, nombre, f) => { if (!(nombre in donde)) Object.defineProperty(donde, nombre, { value: f, writable: true, configurable: true }); };
poner(window, "globalThis", window);
const at = function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; };
poner(Array.prototype, "at", at); poner(String.prototype, "at", at);
poner(Array.prototype, "flatMap", function (f, esto) { return [].concat(...this.map((x, i) => f.call(esto, x, i, this))); });
poner(Array.prototype, "flat", function (n = 1) { return this.reduce((l, x) => l.concat(Array.isArray(x) && n > 1 ? x.flat(n - 1) : x), []); });
poner(Object, "hasOwn", (o, k) => Object.prototype.hasOwnProperty.call(o, k));
poner(Object, "fromEntries", (pares) => { const o = {}; for (const [k, v] of pares) o[k] = v; return o; });
poner(String.prototype, "replaceAll", function (a, b) { return a instanceof RegExp ? this.replace(a, b) : this.split(a).join(b); });
poner(String.prototype, "matchAll", function (r) { const lista = [], copia = new RegExp(r.source, r.flags); let m; while ((m = copia.exec(this))) { lista.push(m); if (!m[0]) copia.lastIndex++; } return lista; });
poner(Blob.prototype, "arrayBuffer", function () { return new Response(this).arrayBuffer(); });
// Las partidas son datos sencillos: listas, objetos, textos y números.
const copiar = (x) => (Array.isArray(x) ? x.map(copiar) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, copiar(v)])) : x);
poner(window, "structuredClone", copiar);
