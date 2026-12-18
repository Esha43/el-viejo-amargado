// © 2026 Emilio · Sport Model: The Unknown — Prototype 0.1
// Sonido sintetizado con Web Audio: zumbido del campo, viento, salpicaduras,
// anillos e impactos. Aire y agua suenan distinto (filtro paso bajo bajo el agua).
(function () {
  'use strict';
  const SM = window.SM = window.SM || {};
  let ctx = null, filtro, zumbido1, zumbido2, gZumbido, gViento, filtroViento, maestro, ruido;

  function bufferRuido() {
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function fuenteRuido() {
    const s = ctx.createBufferSource();
    s.buffer = ruido; s.loop = true;
    return s;
  }

  SM.Audio = {
    activo: true,
    iniciar() {
      if (ctx) { ctx.resume(); return; }
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      ruido = bufferRuido();
      maestro = ctx.createGain(); maestro.gain.value = 0.8; maestro.connect(ctx.destination);
      filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 1800; filtro.connect(maestro);
      gZumbido = ctx.createGain(); gZumbido.gain.value = 0.0; gZumbido.connect(filtro);
      zumbido1 = ctx.createOscillator(); zumbido1.type = 'sawtooth'; zumbido1.frequency.value = 55;
      zumbido2 = ctx.createOscillator(); zumbido2.type = 'sine'; zumbido2.frequency.value = 110;
      const g1 = ctx.createGain(); g1.gain.value = 0.25;
      const fz = ctx.createBiquadFilter(); fz.type = 'lowpass'; fz.frequency.value = 420;
      zumbido1.connect(g1).connect(fz).connect(gZumbido);
      zumbido2.connect(gZumbido);
      zumbido1.start(); zumbido2.start();
      const v = fuenteRuido();
      filtroViento = ctx.createBiquadFilter(); filtroViento.type = 'bandpass'; filtroViento.frequency.value = 700; filtroViento.Q.value = 0.6;
      gViento = ctx.createGain(); gViento.gain.value = 0;
      v.connect(filtroViento).connect(gViento).connect(filtro);
      v.start();
    },
    // intensidad 0..1+, velocidad m/s, bajoAgua 0..1
    actualizar(intensidad, velocidad, bajoAgua, impulso) {
      if (!ctx) return;
      const t = ctx.currentTime;
      const f = 48 + intensidad * 30 + velocidad * 0.25 + (impulso ? 25 : 0);
      zumbido1.frequency.setTargetAtTime(f, t, 0.08);
      zumbido2.frequency.setTargetAtTime(f * 2.01, t, 0.08);
      gZumbido.gain.setTargetAtTime(this.activo ? 0.08 + intensidad * 0.12 : 0, t, 0.1);
      const viento = bajoAgua > 0.5 ? 0 : Math.min(0.5, velocidad / 160);
      gViento.gain.setTargetAtTime(this.activo ? viento : 0, t, 0.15);
      filtroViento.frequency.setTargetAtTime(400 + velocidad * 12, t, 0.2);
      filtro.frequency.setTargetAtTime(bajoAgua > 0.5 ? 380 : 2400, t, 0.05);
    },
    golpe(tipo, fuerza = 1) {
      if (!ctx || !this.activo) return;
      const t = ctx.currentTime;
      if (tipo === 'anillo' || tipo === 'meta') {
        const notas = tipo === 'meta' ? [660, 880, 1320] : [880, 1320];
        notas.forEach((n, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'triangle'; o.frequency.value = n;
          g.gain.setValueAtTime(0, t + i * 0.07);
          g.gain.linearRampToValueAtTime(0.18, t + i * 0.07 + 0.01);
          g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.35);
          o.connect(g).connect(maestro); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.4);
        });
        return;
      }
      // ruidos: salpicadura, impulso, choque
      const s = fuenteRuido(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
      const dur = tipo === 'choque' ? 0.35 : tipo === 'impulso' ? 0.6 : 0.9;
      fl.type = tipo === 'choque' ? 'lowpass' : 'bandpass';
      fl.frequency.setValueAtTime(tipo === 'choque' ? 300 : tipo === 'impulso' ? 300 : 1200, t);
      fl.frequency.exponentialRampToValueAtTime(tipo === 'impulso' ? 2500 : 400, t + dur);
      g.gain.setValueAtTime(Math.min(0.9, 0.3 * fuerza), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(fl).connect(g).connect(maestro);
      s.start(t, Math.random()); s.stop(t + dur);
    }
  };
})();
