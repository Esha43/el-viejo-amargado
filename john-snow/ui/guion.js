// Lo que dice la voz en cada pantalla. Sale del mismo texto que se ve, para que nunca digan cosas distintas.
import * as P from "./pantallas.js";
import { quienResponde } from "./estampas.js";

const ENTIDAD = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };
const limpio = (html) => html.replace(/<[^>]+>/g, "").replace(/&[a-z#0-9]+;/g, (x) => ENTIDAD[x] ?? " ").replace(/\s*%/g, " por ciento").replace(/\s*£/g, " libras").replace(/\s+/g, " ").replace(/\b1 (?=(persona|pregunta|bomba|victoria|partida)\b)/g, "una ").replace(/\b1 (?=(fallecimiento|año)\b)/g, "un ").trim();
/** El título y los párrafos, sin botones ni notas al margen. */
const parrafos = (html) => [...html.matchAll(/<(h2|p)(\s[^>]*)?>([^]*?)<\/\1>/g)].filter(([, , a = ""]) => !/tenue|fila/.test(a)).map((m) => limpio(m[3])).filter(Boolean);
const punto = (t) => (/[.!?»:]$/.test(t) ? t : `${t}.`);
const narrar = (textos) => textos.map((t) => ({ quien: "narrador", texto: punto(t) }));

/**
 * @param pantalla "escena", "clausura" o la fase de la partida
 * @returns [{quien, texto}]; vacío si ahí no se lee nada. `quien` es "narrador" o quien abre la puerta.
 */
export function guion(pantalla, v, soho, paso = 0) {
  if (pantalla === "parte") return narrar([`Parte del día ${v.parte.dia}`, ...parrafos(P.parteHTML(v))]);
  if (pantalla === "fin") return narrar(parrafos(P.finHTML(v, soho)));
  if (pantalla === "respuesta" && v.pregunta.carta) return narrar(["Carta de excepción", ...parrafos(P.conCarta('<p></p>', v, soho))]);
  if (pantalla !== "escena") return [];
  const u = v.ultimo, textos = parrafos(P.escenaHTML(v, soho, paso));
  if (u.tipo === "abasto") {
    // En pantalla es un gráfico de barras.
    const nombre = (id) => soho.fuentes.find((f) => f.id === id).nombre;
    return narrar([textos[0], ...v.abasto[u.calle].map((a) => `De la fuente de ${nombre(a.fuente)}, el ${a.pct} por ciento`)]);
  }
  if (u.tipo !== "caso") return narrar(textos);
  const d = soho.domicilios.find((x) => x.id === u.casas[paso]), quien = quienResponde({ calle: soho.calles.find((c) => c.id === d.calle).nombre, num: d.num });
  return textos.flatMap((t) => { const [antes, dicho] = t.split("«"); return [...narrar([antes.trim()]), ...(dicho ? [{ quien, texto: punto(dicho.replace(/».*/, "")) }] : [])]; });
}
