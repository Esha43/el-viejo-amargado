// Guardar y reanudar la partida en el móvil.
const KEY = "imaginaria.partida";

export function save(state, store = globalThis.localStorage) {
  try { store.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export function load(store = globalThis.localStorage) {
  try {
    const s = JSON.parse(store.getItem(KEY));
    return s && s.version === 1 ? s : null;
  } catch { return null; }
}

export function clear(store = globalThis.localStorage) {
  try { store.removeItem(KEY); } catch { /* sin almacenamiento */ }
}
