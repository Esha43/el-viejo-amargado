// Los estilos de la pantalla de la tele para Chromium 38, que no tiene rejilla ni variables. Parte de lo que ya ha traducido antiguo.js.
import postcss from "postcss";

// --u pasa a ser `rem`: la letra de la raíz mide lo que mediría --u. En el juego nada más usa `rem`.
// Las pilas (rejillas de una columna) se separan con márgenes; el resto de las rejillas se rehace a mano.
const A_MANO = `
html { font-size: 1vw; }
@media (min-aspect-ratio: 16/9) { html { font-size: 1.7778vh; } }
#plano, #vitrina, #hoja { position: absolute; }
#plano { left: 0; right: 29vw; top: 0; bottom: 0; }
.con-vitrina #plano { top: 6.4rem; }
#vitrina { display: -webkit-flex; display: flex; left: 0; right: 29vw; top: 0; }
#vitrina .hueco { flex: 1 1 0%; }
#hoja { right: 0; top: 0; bottom: 0; width: 29vw; }
#hoja > *, #ficha > * { flex-shrink: 0; }
/* Un dibujo sin alto mide 150 px. */
.dados svg { height: 2.4rem; }
.sospechosa svg { height: 2.2em; }
.con-vitrina #carta { top: calc(50% + 3.2rem); max-height: calc(97% - 6.4rem); }
.con-vitrina #carta.corcho { height: calc(97% - 6.4rem); max-height: none; }
#votos { position: absolute; bottom: 22px; left: 35.5vw; transform: translateX(-50%); width: auto; margin: 0; }
.zoom button { display: block; }
#carta > button, #carta form:not(.fila) > button { display: block; width: 100%; }
#carta > .papelito { display: table; }
.lista button { width: 100%; }
.campo input { display: block; width: 100%; margin-top: 4px; }
.barras { display: flex; flex-wrap: wrap; align-items: center; margin-bottom: -5px; }
.barras > * { margin-bottom: 5px; }
.barras > span { width: 40%; padding-right: 10px; }
.barras > i { width: 42%; }
.barras > strong { width: 18%; }
.niveles, .dos, .entrada { display: flex; }
.niveles > *, .dos > * { flex: 1 1 0%; }
.niveles > * + * { margin-left: 12px; }
.dos > * + *, .entrada > * + * { margin-left: 2rem; }
.entrada { align-items: center; }
.entrada .qr { flex: none; }
.entrada > div { flex: 1 1 0%; }
.niveles b { margin-bottom: 4px; }
.fuentes { display: flex; flex-wrap: wrap; margin-bottom: -1.3rem; }
.fuentes > * { width: calc((100% - 4.6rem) / 6); margin: 0 .9rem 1.3rem 0; }
.fuentes > :nth-child(6n) { margin-right: 0; }
#reloj { text-align: center; }
#reloj svg { margin: 0 auto; height: 9.34rem; }
#reloj b { display: block; }
#sonido, #voz, #completa { display: inline-block; padding: 0 !important; text-align: center; }
#sonido svg, #voz svg, #completa svg { display: inline-block; height: 26px; vertical-align: middle; }
#acciones { display: flex; flex-wrap: wrap; justify-content: space-between; margin-bottom: -5px; }
#acciones > * { width: 100%; margin-bottom: 5px; }
#acciones > button:not(.fuerte) { width: calc(50% - 3px); }
#renombrar > * + *, .hilos { margin-top: 0 !important; }
#voz[hidden], #completa[hidden], #votos[hidden], #vitrina[hidden], #acciones[hidden] { display: none; }
`;
const PILAS = ["#estado", ".casos", ".cartas", "#carta", "#carta form", ".notas .nota", ".campo", ".llana", ".lista", ".votos", "#votos"];

export function estilosTele(css) {
  const raiz = postcss.parse(css), vars = {};
  // La tele siempre es ancha: lo de las pantallas estrechas sobra.
  raiz.walkAtRules("media", (m) => { if (/max-width: 900px/.test(m.params)) m.remove(); });
  raiz.walkDecls(/^--/, (d) => { if (d.parent.selector === ":root") vars[d.prop] = d.value; d.remove(); });
  Object.assign(vars, { "--vitrina": "0px" });
  raiz.walkRules((r) => {
    if (/keyframes/.test(r.parent.name ?? "")) return;
    // Una pila dentro de otra regla más concreta, como `.gastando #estado`, también cuenta.
    const pilas = r.selectors.filter((s) => PILAS.some((p) => s.replace(/:not\(\.corcho\)|\.corcho$|\.con-estampa$/g, "").endsWith(p) && !/::?(after|before)/.test(s)));
    r.walkDecls((d) => {
      while (/var\(/.test(d.value)) {
        const antes = d.value; d.value = d.value.replace(/calc\(var\(--u\) \* ([\d.]+)\)/g, "$1rem").replace(/var\(--u\) \* ([\d.]+)/g, "$1rem").replace(/var\((--[\w-]+)(?:, ([^()]+))?\)/g, (t, n, otro) => vars[n] ?? otro ?? t);
        if (d.value === antes) throw new Error(`Sin traducir: ${d}`);
      }
      d.value = d.value.replace(/#([\da-f]{6})([\da-f]{2})\b/gi, (_, c, a) => `rgba(${[0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)).join(", ")}, ${(parseInt(a, 16) / 255).toFixed(2)})`)
        .replace(/(#[\da-f]+) (\d+%?) (\d+%)/gi, "$1 $2, $1 $3").replace("steps(2, jump-none)", "steps(2)");
      if (d.prop === "gap" || d.prop === "grid-gap") {
        if (d.prop === "gap" && pilas.length) r.after(postcss.rule({ selector: pilas.map((s) => `${s} > * + *`).join(", ") }).append(postcss.decl({ prop: "margin-top", value: postcss.list.space(d.value)[0], important: true })));
        d.remove();
      } else if (/^grid/.test(d.prop) || /^(justify-items|justify-self|align-content|place-items|text-wrap)$/.test(d.prop)) d.remove();
      else if (d.prop === "display" && d.value === "grid") d.value = "block";
      else if (/^align-|^justify-/.test(d.prop) && d.value === "start") d.value = "flex-start";
      else if (/^padding-(inline|block)$/.test(d.prop)) { const [a, b] = d.prop === "padding-inline" ? ["left", "right"] : ["top", "bottom"]; d.replaceWith(...[a, b].map((l) => postcss.decl({ prop: `padding-${l}`, value: d.value }))); }
      else if (d.prop === "overflow-wrap") d.replaceWith(postcss.decl({ prop: "word-wrap", value: "break-word" }));
      else if (d.prop === "animation" || d.prop === "filter") d.cloneBefore({ prop: `-webkit-${d.prop}` });
    });
  });
  raiz.walkAtRules("keyframes", (k) => { k.cloneBefore({ name: "-webkit-keyframes" }); });
  raiz.walkAtRules("media", (m) => { if (/prefers-reduced-motion/.test(m.params)) m.remove(); });
  raiz.walkRules((r) => { if (!r.nodes.length) r.remove(); });
  return raiz.toString() + A_MANO;
}
