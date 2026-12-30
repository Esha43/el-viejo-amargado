// Traduce el juego para navegadores antiguos en la carpeta antiguo/. Lo llama version.js. Hay dos copias:
// - app.js, movil.js y sus estilos, para Chrome 61 y posteriores;
// - los que empiezan por tele-, solo la pantalla de la tele, para Chromium 38: las LG de 2016 y 2017, que no tienen ni rejilla ni variables de estilo.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build, transform } from "esbuild";
import ts from "typescript";
import postcss from "postcss";
import { estilosTele } from "./antiguo-tele.js";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));

export async function traducir(huella) {
  mkdirSync(`${RAIZ}antiguo`, { recursive: true });
  const comun = { bundle: true, minify: true, format: "iife", target: "chrome61", charset: "utf8", legalComments: "inline", logLevel: "warning", absWorkingDir: RAIZ };
  for (const juego of ["app", "movil"]) await build({
    ...comun, stdin: { contents: `import "./herramientas/apoyo.js"; import "./ui/${juego}.js";`, resolveDir: RAIZ }, outfile: `antiguo/${juego}.js`,
    define: { "import.meta.url": "BASE_ANTIGUO" }, banner: { js: `/* ${huella} Generado con npm run version: no lo edites. */\nvar BASE_ANTIGUO=document.currentScript.src;` },
  });
  // esbuild no llega a un JavaScript tan viejo: junta los archivos, TypeScript los traduce y esbuild los encoge.
  const junto = await build({
    ...comun, minify: false, write: false, stdin: { contents: 'import "./herramientas/apoyo-tele.js"; import "./ui/app.js";', resolveDir: RAIZ }, define: { "import.meta.url": "BASE_ANTIGUO" },
  });
  const viejo = ts.transpileModule(junto.outputFiles[0].text, { compilerOptions: { target: ts.ScriptTarget.ES5, module: ts.ModuleKind.None, downlevelIteration: true } }).outputText;
  const { code } = await transform(viejo, { minify: true, target: "es5", charset: "utf8", legalComments: "inline" });
  writeFileSync(`${RAIZ}antiguo/tele-app.js`, `/* ${huella} Generado con npm run version: no lo edites. */\nvar BASE_ANTIGUO=document.currentScript.src;${code}`);
  for (const [hoja, pasar] of [["tema", (css) => estilosTele(estilos(css))], ["fuentes", (css) => css.replace(/woff2/g, "woff")]]) writeFileSync(`${RAIZ}antiguo/tele-${hoja}.css`, `/* ${huella} Generado con npm run version: no lo edites. */\n${pasar(readFileSync(`${RAIZ}css/${hoja}.css`, "utf8"))}`);
  await build({ ...comun, bundle: false, format: undefined, entryPoints: ["net/peerjs.min.js"], outfile: "antiguo/peerjs.min.js" });
  for (const hoja of ["fuentes", "tema", "movil"]) writeFileSync(`${RAIZ}antiguo/${hoja}.css`, `/* ${huella} Generado con npm run version: no lo edites. */\n${estilos(readFileSync(`${RAIZ}css/${hoja}.css`, "utf8"))}`);
}

const ANCHA = "(min-width: 901px) and (min-aspect-ratio: 11/10)";
// Hasta Chrome 86, un fieldset no puede colocar en fila lo que lleva dentro, ni un botón en rejilla.
const REMIENDOS = `
#carta fieldset { display: block; }
#carta fieldset > label, #carta fieldset > .otro { display: inline-block; vertical-align: top; margin: 0 8px 8px 0; }
.niveles button b, .niveles button span, .sospechosa b, .sospechosa span { display: block; }
.sospechosa svg { display: block; margin: 0 auto; }
@media ${ANCHA} {
  #acciones button:not(.fuerte) { display: block; position: relative; padding-left: 3.1em; }
  #acciones button:not(.fuerte) > span { display: block; }
  #acciones .icono { position: absolute; left: 10px; top: 50%; margin-top: -.95em; }
}
`;
export function estilos(css) {
  const raiz = postcss.parse(css), reglas = []; raiz.walkRules((r) => { if (!/keyframes/.test(r.parent.name ?? "")) reglas.push(r); });
  const enFila = new Set(reglas.filter((r) => r.some((d) => d.prop === "display" && /flex/.test(d.value))).flatMap((r) => r.selectors));
  const valor = (r, p) => { let v; r.walkDecls(p, (d) => { v = d.value; }); return v; };
  const deTodas = (s, p) => reglas.filter((r) => r.parent === raiz && r.selectors.includes(s) && valor(r, p)).map((r) => valor(r, p)).pop();
  for (const r of reglas) {
    if (/:has\(/.test(r.selector)) { r.remove(); continue; }
    r.selector = r.selector.replace(/:is\(/g, ":-webkit-any(").replace(/:focus-visible/g, ":focus");
    const ancha = [], despues = [];
    r.walkDecls((d) => {
      if (d.prop === "inset") { const [a, b = a, c = a, e = b] = d.value.split(" "); d.replaceWith(...Object.entries({ top: a, right: b, bottom: c, left: e }).map(([prop, value]) => postcss.decl({ prop, value }))); return; }
      if (d.prop === "gap") {
        // Donde no hay huecos en las filas se separa con márgenes. ui/arranque.js pone la clase si hacen falta.
        const [fila, columna = fila] = postcss.list.space(d.value);
        for (const s of r.selectors) if (enFila.has(s)) {
          const lado = deTodas(s, "flex-direction") === "column", salta = deTodas(s, "flex-wrap") === "wrap";
          despues.push(postcss.rule({ selector: `.sin-hueco ${s} > ${salta ? "*" : "* + *"}` }).append(...(salta ? [postcss.decl({ prop: "margin-right", value: columna }), postcss.decl({ prop: "margin-bottom", value: fila })] : [postcss.decl({ prop: lado ? "margin-top" : "margin-left", value: lado ? fila : columna })])));
        }
        d.cloneBefore({ prop: "grid-gap" });
      }
      if (d.prop === "--u") { d.value = "1vw"; despues.push(postcss.parse(`@media (min-aspect-ratio: 16/9) { ${r.selector} { --u: 1.7778vh; } }`)); return; }
      // max(mínimo, medida): la medida en pantallas anchas y el mínimo en las demás. min(tope, medida): la medida.
      const m = /(?<!min)\bmax\(([^,()]+), (calc\((?:[^()]|\([^()]*\))*\))\)/.exec(d.value);
      if (m) { ancha.push(postcss.decl({ prop: d.prop, value: d.value.replace(m[0], m[2]) })); d.value = d.value.replace(m[0], m[1]); }
      d.value = d.value.replace(/\bmin\([^,()]+, (calc\((?:[^()]|\([^()]*\))*\)|[^,()]+)\)/, "$1");
      if (/\b(max|min)\(/.test(d.value)) throw new Error(`Sin traducir: ${d}`);
    });
    if (ancha.length) despues.unshift(postcss.atRule({ name: "media", params: ANCHA }).append(postcss.rule({ selector: r.selector }).append(...ancha)));
    r.after(despues);
  }
  return raiz.toString() + REMIENDOS;
}
