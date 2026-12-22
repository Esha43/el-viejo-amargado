// La voz del narrador y de los testigos. Es la que trae el aparato: si no tiene ninguna en español, no se ofrece.
const CLAVE = "john-snow:voz", habla = globalThis.speechSynthesis;
// Los aparatos no dicen si una voz es de hombre o de mujer, así que cada testigo se distingue por el tono.
const TONO = { narrador: [1, 1], "una vecina": [1.3, 1.05], "un vecino": [0.8, 1], "la mujer que abre la puerta": [1.15, 0.95], "un anciano": [0.6, 0.88] };
let quitada = false, espera = 0;
try { quitada = localStorage.getItem(CLAVE) === "no"; } catch { /* sin almacenamiento: empieza con voz */ }

function voz() {
  const nota = (v) => (/^es[-_]ES/i.test(v.lang) ? 2 : 0) + (v.localService ? 1 : 0);
  return (habla?.getVoices() ?? []).filter((v) => /^es\b|^es_/i.test(v.lang) && (v.localService || navigator.onLine)).sort((a, b) => nota(b) - nota(a))[0];
}
export const hayVoz = () => Boolean(voz());
export const vozPuesta = () => !quitada;
/** Avisa cuando el aparato termina de cargar sus voces, que puede ser después de abrir la página. */
export const alCargarVoces = (f) => habla?.addEventListener?.("voiceschanged", f);
export function alternarVoz() {
  quitada = !quitada; if (quitada) callar();
  try { localStorage.setItem(CLAVE, quitada ? "no" : "si"); } catch { /* no se recuerda */ }
}
export function callar() { clearTimeout(espera); habla?.cancel(); }
/** Dice las frases seguidas. Empieza un poco después, para no pisar los efectos. */
export function decir(frases, retraso = 900) {
  callar(); if (quitada || !frases.length || !hayVoz()) return;
  espera = setTimeout(() => {
    const v = voz(); if (!v) return;
    // Frase a frase, porque algunos navegadores cortan los textos largos.
    for (const { quien, texto } of frases) for (const frase of texto.match(/[^.!?]+[.!?]*/g) ?? []) {
      const u = new SpeechSynthesisUtterance(frase.trim()); u.voice = v; u.lang = v.lang; [u.pitch, u.rate] = TONO[quien] ?? TONO.narrador; habla.speak(u);
    }
  }, retraso);
}
