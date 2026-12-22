// Datos de prueba para la Fase 2. No hay reglas ni epidemia: solo sirve para ver los marcadores.
// El motor de juego de la Fase 3 sustituirá este archivo.
const NOMBRES = ["Thomas", "Mary", "William", "Ann", "James", "Sarah", "George", "Ellen", "Henry", "Jane", "Peter", "Emma"];
const APELLIDOS = ["Baker", "Turner", "Hale", "Morris", "Webb", "Pratt", "Giles", "Cole", "Finch", "Marsh", "Lamb", "Doyle", "Reed", "Stone", "Ellis", "Hobbs"];
const OFICIOS = ["una sastrería", "el mercado", "una imprenta", "una lavandería", "una zapatería", "unas cocheras", "una ebanistería", "una taberna", "una platería", "una panadería"];
const uno = (l, R) => l[Math.floor(R() * l.length)];

export const vistaVacia = () => ({ dia: 1, casos: [], abasto: {}, clausuradas: {} });

export function descubrirCaso(v, soho, R = Math.random) {
  const repetir = v.casos.length && R() < 0.15;
  const domicilio = repetir ? uno(v.casos, R).domicilio : uno(soho.domicilios, R).id;
  const edad = 1 + Math.floor(R() * 72);
  v.casos.push({ domicilio, nombre: `${uno(NOMBRES, R)} ${uno(APELLIDOS, R)}`, edad, oficio: edad >= 14 ? uno(OFICIOS, R) : null, dia: v.dia });
  return domicilio;
}

/** Reparto aproximado por cercanía andando, redondeado al 5 % y con suma 100. */
export function investigarCalle(v, soho, id) {
  const c = soho.calles.find((x) => x.id === id);
  const p = c.dist.map((d, i) => ({ fuente: soho.fuentes[i].id, w: Math.exp(-d / 1.35) })).sort((a, b) => b.w - a.w).slice(0, 4);
  const s = p.reduce((a, x) => a + x.w, 0);
  const r = p.map((x) => ({ fuente: x.fuente, pct: Math.round((x.w / s) * 20) * 5 })).filter((x) => x.pct > 0);
  r[0].pct += 100 - r.reduce((a, x) => a + x.pct, 0);
  v.abasto[id] = r;
}

export const clausurar = (v, id) => { v.clausuradas[id] = v.dia; };
