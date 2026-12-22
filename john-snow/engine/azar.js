// Azar reproducible. El estado (un entero) se guarda con la partida: al continuarla, los dados siguen igual.
export const azar = (caja) => () => {
  caja.azar = (caja.azar + 0x6d2b79f5) | 0;
  let t = caja.azar;
  t = Math.imul(t ^ (t >>> 15), 1 | t);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const uno = (lista, R) => lista[Math.floor(R() * lista.length)];
export const dosDados = (R) => [1 + Math.floor(R() * 6), 1 + Math.floor(R() * 6)];
export const gauss = (R) => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
/** Índice elegido con probabilidad proporcional a su peso. */
export function pesado(pesos, R) {
  let u = R() * pesos.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pesos.length; i++) if ((u -= pesos[i]) <= 0) return i;
  return pesos.length - 1;
}
export function barajar(lista, R) {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
