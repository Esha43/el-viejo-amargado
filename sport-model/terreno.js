// © 2026 Emilio · Sport Model: The Unknown — Prototype 0.1
// Terreno de la Pacific Test Zone: función de altura determinista.
// La usan el render (malla), la física (colisiones) y el circuito (colocar anillos).
(function (root) {
  'use strict';

  // Ruido de valor 2D con hash determinista (sin dependencias)
  function hash(x, y) {
    let h = x * 374761393 + y * 668265263;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = smooth(x - xi), yf = smooth(y - yi);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return (a + (b - a) * xf) + ((c + (d - c) * xf) - (a + (b - a) * xf)) * yf;
  }
  function fbm(x, y, oct) {
    let s = 0, amp = 0.5, f = 1;
    for (let i = 0; i < oct; i++) { s += amp * (noise(x * f, y * f) * 2 - 1); f *= 2; amp *= 0.5; }
    return s;
  }
  function sstep(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  // Islas: centro, radio de costa
  const ISLAS = [
    { x: 0, z: 0, r: 620, alto: 1 },
    { x: 1250, z: -650, r: 230, alto: 0.5 },
    { x: -1150, z: 850, r: 170, alto: 0.4 }
  ];
  const VOLCAN = { x: 60, z: -180 };

  function altura(x, z) {
    let h = -55;
    for (const isla of ISLAS) {
      const dx = x - isla.x, dz = z - isla.z;
      const d = Math.sqrt(dx * dx + dz * dz);
      // costa irregular
      const r = d / isla.r + fbm(x * 0.004 + isla.x, z * 0.004, 3) * 0.22;
      let hi;
      if (r < 1) {
        const t = 1 - r;
        hi = 1.5 + 150 * isla.alto * t * t + fbm(x * 0.012, z * 0.012, 4) * 30 * sstep(0.05, 0.35, t) * isla.alto;
      } else {
        hi = 1.5 - (r - 1) * 70;
        // arrecife: cresta poco profunda alrededor de la isla
        hi += 9 * Math.exp(-Math.pow((r - 1.32) / 0.05, 2));
        hi = Math.max(hi, -48);
        hi += fbm(x * 0.03, z * 0.03, 2) * 2.5;
      }
      h = Math.max(h, hi);
    }
    // volcán con cráter en la isla principal
    const vx = x - VOLCAN.x, vz = z - VOLCAN.z;
    const vd2 = vx * vx + vz * vz;
    h += 170 * Math.exp(-vd2 / (170 * 170)) - 55 * Math.exp(-vd2 / (38 * 38));
    return h;
  }

  root.Terreno = { altura, fbm, noise, ISLAS, VOLCAN, NIVEL_AGUA: 0 };
})(typeof window !== 'undefined' ? window : globalThis);
