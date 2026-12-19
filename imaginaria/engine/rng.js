// Azar con semilla (mulberry32). El estado es un número, así se guarda dentro
// de la partida y una partida reanudada sigue igual que si no se hubiera cerrado.

/** Devuelve [número en 0..1, nuevo estado]. */
export function next(state) {
  let t = (state + 0x6d2b79f5) >>> 0;
  let r = Math.imul(t ^ (t >>> 15), t | 1);
  r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
  return [((r ^ (r >>> 14)) >>> 0) / 4294967296, t];
}

/** Baraja una copia del array. Devuelve [array, nuevo estado]. */
export function shuffle(items, state) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    let x;
    [x, state] = next(state);
    const j = Math.floor(x * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return [a, state];
}

/** Entero en 0..n-1. Devuelve [entero, nuevo estado]. */
export function int(n, state) {
  const [x, s] = next(state);
  return [Math.floor(x * n), s];
}
