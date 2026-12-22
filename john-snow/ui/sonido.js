// Sonido del juego, generado al momento con Web Audio: no hay grabaciones ni archivos que descargar.
// La música es un vals propio, para caja de música y armonio.

const LA4 = 440, nota = (n) => LA4 * 2 ** (n / 12); // semitonos desde el la central
const N = { E4: -5, F4: -4, Gs4: -1, A4: 0, B4: 2, C5: 3, D5: 5, E5: 7, F5: 8, G5: 10 };
const COMPAS = 2, PULSO = COMPAS / 3; // dos segundos por compás: el tictac cae siempre a tiempo
const VALS = [
  ["Am", "E5 2 C5 1"], ["E", "D5 1 C5 1 B4 1"], ["Am", "C5 2 A4 1"], ["E", "E4 3"], ["Dm", "F4 1 A4 1 D5 1"], ["Am", "C5 2 B4 1"], ["E", "A4 1 B4 1 Gs4 1"], ["Am", "A4 3"],
  ["C", "C5 2 E5 1"], ["C", "G5 2 E5 1"], ["Dm", "F5 1 E5 1 D5 1"], ["Am", "E5 3"], ["Dm", "F5 2 D5 1"], ["Am", "E5 1 C5 1 A4 1"], ["E", "B4 1 C5 1 Gs4 1"], ["Am", "A4 3"],
];
const ACORDE = { Am: [-24, -12, -9, -5], E: [-29, -13, -10, -5], Dm: [-19, -12, -7, -4], C: [-21, -14, -9, -5] };

/** Instrumentos y efectos sobre un contexto de audio, que puede ser en directo o para grabar en las pruebas. */
export function crearSonidos(ctx, salida) {
  const azar = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = azar.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const sala = ctx.createConvolver(), eco = ctx.createBuffer(2, ctx.sampleRate * 1.3, ctx.sampleRate), mezcla = ctx.createGain();
  for (let c = 0; c < 2; c++) { const e = eco.getChannelData(c); for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * (1 - i / e.length) ** 3; }
  sala.buffer = eco; mezcla.gain.value = 0.16; sala.connect(mezcla).connect(salida);

  /** Volumen que sube en `ataque` y se apaga al acabar `dura`. */
  function sobre(t, dura, vol, ataque, a) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    if (a) g.connect(a); else { g.connect(salida); g.connect(sala); }
    return g;
  }
  function tono(t, hz, dura, vol, { tipo = "sine", ataque = 0.005, hasta, a } = {}) {
    const o = ctx.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(hz, t);
    if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
    o.connect(sobre(t, dura, vol, ataque, a)); o.start(t); o.stop(t + dura + 0.05);
  }
  function ruido(t, dura, vol, hz, { tipo = "bandpass", q = 1, ataque = 0.005, hasta } = {}) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = azar; s.loop = true;
    f.type = tipo; f.frequency.setValueAtTime(hz, t); f.Q.value = q; if (hasta) f.frequency.exponentialRampToValueAtTime(hasta, t + dura);
    s.connect(f).connect(sobre(t, dura, vol, ataque)); s.start(t, Math.random()); s.stop(t + dura + 0.05);
  }
  const campana = (t, hz, dura, vol) => [[0.5, 0.5], [1, 1], [1.19, 0.5], [1.5, 0.35], [2, 0.45], [2.74, 0.25], [4.07, 0.12]].forEach(([k, v]) => tono(t, hz * k, dura / k ** 0.6, vol * v * 0.5));
  const lamina = (t, hz, vol, a) => { tono(t, hz, 1.5, vol, { a }); tono(t, hz * 3.01, 0.5, vol * 0.25, { a }); tono(t, hz * 6.2, 0.12, vol * 0.18, { a }); };
  const golpe = (t, vol) => { tono(t, 170, 0.16, vol, { hasta: 70 }); ruido(t, 0.06, vol * 0.7, 900); };
  const chirrido = (t) => tono(t, 620, 0.34, 0.035, { tipo: "sawtooth", ataque: 0.08, hasta: 830 });
  const agua = (t, dura) => { ruido(t, dura, 0.13, 1500, { q: 0.6, ataque: 0.12, hasta: 900 }); for (let i = 0; i < dura * 11; i++) { const h = 500 + Math.random() * 900; tono(t + Math.random() * dura * 0.9, h, 0.07, 0.035, { hasta: h * 1.7 }); } };
  const metal = (t, vol) => [820, 1370, 2210, 3340].forEach((h, i) => tono(t, h, 0.5 - i * 0.09, vol / (i + 1)));

  const efectos = {
    tic: (t) => { ruido(t, 0.03, 0.5, 2600, { q: 3 }); tono(t, 1900, 0.03, 0.08); },
    tac: (t) => { ruido(t, 0.035, 0.45, 1700, { q: 3 }); tono(t, 1250, 0.035, 0.08); },
    timbre: (t) => { for (let i = 0; i < 26; i++) metal(t + i * 0.055, 0.075); campana(t + 1.43, 1050, 1.4, 0.16); },
    acierto: (t) => [0, 0.07, 0.16].forEach((s, i) => { tono(t + s, 2100 + i * 420, 0.35, 0.09); tono(t + s, 5200 + i * 700, 0.12, 0.03); }),
    fallo: (t) => { for (const h of [-24, -17, -23]) tono(t, nota(h), 0.95, 0.05, { tipo: "triangle", ataque: 0.08 }); },
    bomba: (t) => ["E5", "A4", "C5", "E5", "G5", "E5"].forEach((n, i) => lamina(t + i * 0.13, nota(N[n] + 12), i > 3 ? 0.16 : 0.11)),
    caso: (t) => { [0, 0.24, 0.48].forEach((s) => golpe(t + s, 0.4)); for (let i = 0; i < 9; i++) ruido(t + 1 + i * 0.1, 0.07, 0.05, 4200 + (i % 3) * 500, { q: 2, ataque: 0.02 }); },
    abasto: (t) => { [0, 0.55].forEach((s) => { chirrido(t + s); golpe(t + s + 0.36, 0.14); }); agua(t + 0.45, 1.5); },
    clausurar: (t) => { chirrido(t); [0.45, 0.85, 1.25].forEach((s) => { metal(t + s, 0.13); golpe(t + s, 0.32); }); },
    higiene: (t) => [0, 0.5, 1].forEach((s) => ruido(t + s, 0.4, 0.17, 2400, { q: 0.7, ataque: 0.13, hasta: 1100 })),
    asistencia: (t) => { [0, 0.28].forEach((s) => campana(t + s, 1300, 0.9, 0.12)); [0.8, 1.02, 1.7, 1.92].forEach((s) => tono(t + s, 75, 0.17, 0.42, { hasta: 48 })); },
    agua: (t) => { for (let i = 0; i < 7; i++) golpe(t + i * 0.13 + (i % 2) * 0.03, 0.13); agua(t + 0.85, 1.4); },
    parte: (t) => campana(t, 220, 3, 0.32),
    dados: (t) => [0, 0.06, 0.11, 0.19, 0.3].forEach((s) => ruido(t + s, 0.03, 0.3, 3000 + Math.random() * 1200, { q: 4 })),
    victoria: (t) => [12, 8, 5, 3, 12, 5, 8, 3, 0].forEach((n, i) => campana(t + i * 0.32, nota(n), 2, 0.17)),
    derrota: (t) => [0, 1.5, 3].forEach((s) => campana(t + s, 147, 3.2, 0.34)),
  };

  /** Una vuelta del vals, de 32 segundos, en el instante `t`. */
  function vals(t, a) {
    VALS.forEach(([acorde, frase], c) => {
      const b = t + c * COMPAS, [bajo, ...resto] = ACORDE[acorde], v = frase.split(" ");
      tono(b, nota(bajo), COMPAS * 0.95, 0.09, { tipo: "triangle", ataque: 0.12, a });
      for (const p of [1, 2]) for (const n of resto) tono(b + p * PULSO, nota(n), PULSO * 0.8, 0.022, { tipo: "triangle", ataque: 0.05, a });
      for (let i = 0, p = 0; i < v.length; p += +v[i + 1], i += 2) lamina(b + p * PULSO, nota(N[v[i]] + 12), 0.075, a);
    });
    return VALS.length * COMPAS;
  }
  return { efectos, vals };
}

const CLAVE = "john-snow:sonido";
let ctx = null, sonidos = null, musica = null, vuelta = 0, callado = false;
try { callado = localStorage.getItem(CLAVE) === "no"; } catch { /* sin almacenamiento: empieza con sonido */ }

/** El navegador solo deja sonar después de un toque, así que se prepara con el primero. */
function listo() {
  if (callado) return false;
  try {
    if (!ctx) { ctx = new (globalThis.AudioContext ?? globalThis.webkitAudioContext)(); const tope = ctx.createDynamicsCompressor(); tope.connect(ctx.destination); sonidos = crearSonidos(ctx, tope); }
    if (ctx.state === "suspended") ctx.resume();
    return true;
  } catch { callado = true; return false; } // sin audio en este navegador: se juega en silencio
}
export const hayaSonido = () => !callado;
export function sonar(que, espera = 0) { if (listo()) sonidos.efectos[que](ctx.currentTime + 0.02 + espera); }
export function empezarMusica() {
  if (musica || !listo()) return;
  musica = ctx.createGain(); musica.gain.value = 0.7; musica.connect(ctx.destination);
  const tocar = (t) => { const dura = sonidos.vals(t, musica); vuelta = setTimeout(() => tocar(t + dura), (t + dura - ctx.currentTime - 1) * 1000); };
  tocar(ctx.currentTime + 0.05);
}
export function pararMusica() {
  if (!musica) return;
  const m = musica, t = ctx.currentTime; musica = null; clearTimeout(vuelta);
  m.gain.setValueAtTime(m.gain.value, t); m.gain.linearRampToValueAtTime(0, t + 0.4); setTimeout(() => m.disconnect(), 500);
}
export function alternarSonido() {
  if (!callado) pararMusica();
  callado = !callado;
  if (callado) ctx?.suspend(); else listo();
  try { localStorage.setItem(CLAVE, callado ? "no" : "si"); } catch { /* no se recuerda */ }
}
