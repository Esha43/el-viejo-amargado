// Pone en sw.js la lista de archivos del juego y su versión, que sale del contenido.
// Hay que pasarlo después de cada cambio (`npm run version`): si no, los aparatos no se enteran. Las pruebas lo vigilan.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const RAIZ = new URL("../", import.meta.url);
const CARPETAS = { css: /\.css$/, data: /\.(json|svg)$/, engine: /\.js$/, fonts: /\.woff2$/, img: /\.png$/, net: /\.js$/, ui: /\.js$/ };

export function calcular() {
  const archivos = ["index.html", "movil.html", "manifest.json", ...Object.entries(CARPETAS).flatMap(([c, vale]) => readdirSync(new URL(`${c}/`, RAIZ)).filter((f) => vale.test(f)).sort().map((f) => `${c}/${f}`))];
  const h = createHash("sha256"); for (const f of archivos) h.update(f).update(readFileSync(new URL(f, RAIZ)));
  return { version: h.digest("hex").slice(0, 10), archivos };
}
export const cabecera = ({ version, archivos }) => `const VERSION = "${version}";\nconst ARCHIVOS = ${JSON.stringify(archivos)};\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sw = new URL("sw.js", RAIZ), x = calcular();
  writeFileSync(sw, readFileSync(sw, "utf8").replace(/const VERSION = [^]*?\];\n/, () => cabecera(x)));
  console.log(`Versión ${x.version}, ${x.archivos.length} archivos`);
}
