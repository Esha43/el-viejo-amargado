// © 2026 Emilio · Sport Model: The Unknown — Prototype 0.1
// La nave: modelo 3D, sistema de tres emisores gravitatorios y física ficticia.
//
// Física: un sólido rígido (masa 1) sobre el que actúan tres fuerzas aplicadas
// en la posición de cada emisor, más peso, arrastre del medio y flotabilidad.
//   F_total = F_A + F_B + F_C + peso + arrastre + flotabilidad
//   M_total = Σ r_i × F_i
// En Modo Arcade, el "mezclador" decide qué fuerza pide cada emisor para cumplir
// lo que quiere el jugador (velocidad, subir, girar) y mantener la nave nivelada.
(function () {
  'use strict';
  const SM = window.SM = window.SM || {};
  const V3 = THREE.Vector3, Q = THREE.Quaternion;

  // Parámetros de diseño (todo lo ajustable está aquí)
  const P = {
    g: 9.81,
    radioEmisores: 3.2,
    fuerzaMax: 4 / 3 * 9.81,       // por emisor: los tres juntos = 4 veces el peso
    inclinMax: Math.tan(60 * Math.PI / 180), // inclinación máxima de cada campo
    inclinImpulso: Math.tan(72 * Math.PI / 180), // la concentración permite campos más inclinados
    respuesta: 0.07,               // s: respuesta temporal de los emisores
    velMaxAire: 75, velMaxAgua: 24, velVertAire: 28, velVertAgua: 10,
    velImpulso: 115, velImpulsoAgua: 40,
    ganVel: 1.8,                   // cuánto corrige el mezclador la velocidad
    arrastreAire: [0.02, 0.0006],  // lineal, cuadrático
    arrastreAgua: [0.45, 0.008],
    flotabilidad: 3.2,
    campoInercia: 28,              // frenado extra al soltar los mandos (m/s²)
    giroMax: 2.0,                  // rad/s
    inercia: new V3(6, 10, 6),     // momentos de inercia (local)
    amortAngular: 1.2,
    autonivel: 3,                  // rad/s² por radian de inclinación
    inclinVisual: 0.2,             // rad: la nave se inclina un poco hacia donde acelera
    energiaImpulso: 0.33,          // energía/s gastada por el impulso
    recargaEnergia: 0.12,
    semiAltura: 0.85
  };

  const R = P.radioEmisores, S = R * 0.866;
  // Posiciones locales (adelante = -Z). A delantero, B trasero izquierdo, C trasero derecho
  const POS_EMISORES = [new V3(0, 0, -R), new V3(-S, 0, R / 2), new V3(S, 0, R / 2)];
  const TANGENTES = POS_EMISORES.map(r => new V3(-r.z, 0, r.x).divideScalar(R));
  const NOMBRES = ['A', 'B', 'C'];

  function crearModelo() {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0xd9dee5, metalness: 0.95, roughness: 0.22, envMapIntensity: 1.3 });
    const perfil = [
      [0, -0.8], [2.2, -0.78], [4.2, -0.55], [5.6, -0.2], [6.05, 0.05], [5.8, 0.32],
      [4.6, 0.78], [3.2, 1.12], [2.25, 1.28], [0, 1.3]
    ].map(p => new THREE.Vector2(p[0], p[1]));
    const casco = new THREE.Mesh(new THREE.LatheGeometry(perfil, 64), metal);
    g.add(casco);
    // juntas de paneles
    const oscuro = new THREE.MeshStandardMaterial({ color: 0x3a4049, metalness: 0.8, roughness: 0.5 });
    [3.0, 4.4].forEach((r, i) => {
      const j = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 6, 64), oscuro);
      j.rotation.x = Math.PI / 2; j.position.y = i ? 0.82 : 1.17;
      g.add(j);
    });
    for (let k = 0; k < 12; k++) {
      const radial = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 2.6), oscuro);
      const a = k / 12 * Math.PI * 2;
      radial.position.set(Math.sin(a) * 3.75, 0.98, Math.cos(a) * 3.75);
      radial.rotation.set(0, a, 0);
      radial.rotateX(-0.29);
      g.add(radial);
    }
    // cúpula de la cabina
    const vidrio = new THREE.MeshStandardMaterial({ color: 0x0b1a2a, metalness: 0.9, roughness: 0.06, envMapIntensity: 1.6 });
    const cupula = new THREE.Mesh(new THREE.SphereGeometry(2.2, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), vidrio);
    cupula.scale.y = 0.62; cupula.position.y = 1.22;
    g.add(cupula);
    // anillo de luz del borde
    const anillo = new THREE.Mesh(new THREE.TorusGeometry(5.95, 0.06, 6, 96), new THREE.MeshBasicMaterial({ color: 0x5fe3ff }));
    anillo.rotation.x = Math.PI / 2; anillo.position.y = 0.06;
    g.add(anillo);
    // luces pequeñas del borde
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2 + 0.2;
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xbff4ff }));
      l.position.set(Math.sin(a) * 5.4, 0.45, Math.cos(a) * 5.4);
      g.add(l);
    }
    // emisores
    const brillo = crearTexturaBrillo();
    const emisores = POS_EMISORES.map((p) => {
      const mat = new THREE.MeshBasicMaterial({ color: 0x40c8ff });
      const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.18, 32), mat);
      disco.position.set(p.x, -0.82, p.z);
      g.add(disco);
      const aro = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.08, 6, 32), oscuro);
      aro.rotation.x = Math.PI / 2; aro.position.set(p.x, -0.8, p.z);
      g.add(aro);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo, color: 0x5fd8ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      halo.position.set(p.x, -1.1, p.z);
      g.add(halo);
      return { mat, halo };
    });
    // campo protector (visible al tocar el agua)
    const campo = new THREE.Mesh(new THREE.SphereGeometry(7, 32, 16), new THREE.MeshBasicMaterial({
      color: 0x7fe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide
    }));
    campo.scale.y = 0.45;
    g.add(campo);
    return { grupo: g, emisores, campo, cupula };
  }

  function crearTexturaBrillo() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.25, 'rgba(160,230,255,0.7)');
    gr.addColorStop(1, 'rgba(0,120,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // Temporales reutilizados (sin basura por frame)
  const tmp = {
    qi: new Q(), qYaw: new Q(), v: new V3(), v2: new V3(), v3: new V3(), up: new V3(), upT: new V3(),
    fDes: new V3(), tDes: new V3(), fLoc: new V3(), f: new V3(), tau: new V3(), fTot: new V3(), n: new V3(),
    eje: new V3(0, 1, 0)
  };

  class Nave {
    constructor(escena) {
      this.modelo = crearModelo();
      escena.add(this.modelo.grupo);
      this.p = new V3(); this.v = new V3(); this.q = new Q(); this.w = new V3();
      this.fuerzas = POS_EMISORES.map(() => new V3());   // fuerza real de cada emisor (local)
      this.intensidad = [0, 0, 0];
      this.energia = 1;
      this.sumergida = 0;
      this.enSuelo = false;
      this.aterrizada = true;
      this.impulsando = false;
      this.eventos = [];       // 'agua-entra', 'agua-sale', 'choque' (los consume el juego)
      this.rumbo = 0;
    }

    colocar(x, y, z, rumbo) {
      this.p.set(x, y, z); this.v.set(0, 0, 0); this.w.set(0, 0, 0);
      this.rumbo = rumbo;
      this.q.setFromAxisAngle(tmp.eje, rumbo);
      this.fuerzas.forEach(f => f.set(0, 0, 0));
      this.energia = 1; this.aterrizada = true; this.enSuelo = true;
      this.sumergida = this.p.y < 0 ? 1 : 0;
      this.sincronizar();
    }

    medio() { return this.sumergida > 0.5 ? 'agua' : 'aire'; }

    // ent: {mx, mz, sube, giro, impulso}  (de -1 a 1) y, opcionalmente:
    //   modo: 'arcade' | 'piloto' | 'manual'
    //   ajuste: [a, b, c]   (Modo Piloto: corrección de cada emisor, -1 a 1)
    //   apagado: [a, b, c]  (emisor desactivado)
    //   manual: [{int, tf, tl}, ...]  (Gravity Lab: intensidad 0-1.1, inclinación adelante y lateral en rad)
    //   estab: 'completo' | 'parcial' | 'apagado'
    //   inercia: false para quitar el campo de inercia
    paso(dt, ent, mundo) {
      const modo = ent.modo || 'arcade';
      const manual = modo === 'manual';
      const estab = modo === 'arcade' ? 'completo' : (ent.estab || 'completo');
      const { qi, qYaw, v, v2, up, upT, fDes, tDes, fLoc, f, tau, fTot } = tmp;
      const s = this.sumergida;
      const arr = [P.arrastreAire[0] + (P.arrastreAgua[0] - P.arrastreAire[0]) * s, P.arrastreAire[1] + (P.arrastreAgua[1] - P.arrastreAire[1]) * s];
      const velMax = P.velMaxAire + (P.velMaxAgua - P.velMaxAire) * s;
      const velVert = P.velVertAire + (P.velVertAgua - P.velVertAire) * s;

      // Rumbo actual (giro alrededor de la vertical)
      const fw = v.set(0, 0, -1).applyQuaternion(this.q);
      this.rumbo = Math.atan2(-fw.x, -fw.z);
      qYaw.setFromAxisAngle(tmp.eje, this.rumbo);

      const ajusteTotal = ent.ajuste ? Math.abs(ent.ajuste[0]) + Math.abs(ent.ajuste[1]) + Math.abs(ent.ajuste[2]) : 0;
      const pideSubir = manual ? ent.manual.reduce((t, m, i) => t + (ent.apagado && ent.apagado[i] === true ? 0 : m.int), 0) > 0.78 : false;
      this.ultimaSube = manual ? (pideSubir ? 1 : 0) : Math.max(ent.sube, ajusteTotal > 0.3 ? 1 : 0);
      const hayMando = manual || Math.abs(ent.mx) + Math.abs(ent.mz) + Math.abs(ent.sube) > 0.06;
      // Despegue / aterrizaje
      if (this.aterrizada) {
        if (ent.sube > 0.15 || ent.impulso || ajusteTotal > 0.3) this.aterrizada = false;
        if (pideSubir) this.aterrizada = false;
      }

      // Impulso: concentración de los tres campos
      this.impulsando = !manual && ent.impulso && this.energia > 0.02 && !this.aterrizada;
      if (this.impulsando) this.energia = Math.max(0, this.energia - P.energiaImpulso * dt);
      else this.energia = Math.min(1, this.energia + P.recargaEnergia * dt);

      // --- MEZCLADOR (Modo Arcade): velocidad deseada -> fuerza total deseada
      const vObj = v2.set(ent.mx * velMax, ent.sube * velVert, -ent.mz * velMax).applyQuaternion(qYaw);
      // asistente de aterrizaje: cerca del suelo, el descenso se suaviza solo
      const alt = this.p.y - P.semiAltura - mundo.alturaSuelo(this.p.x, this.p.z);
      if (vObj.y < 0) vObj.y = Math.max(vObj.y, -(1.5 + alt * 1.1));
      if (this.impulsando) {
        const vi = P.velImpulso + (P.velImpulsoAgua - P.velImpulso) * s;
        const dir = tmp.v3.set(ent.mx, 0, -Math.max(ent.mz, 0.3)).normalize().applyQuaternion(qYaw);
        vObj.x = dir.x * vi; vObj.z = dir.z * vi;
      }
      fDes.copy(vObj).sub(this.v).multiplyScalar(P.ganVel);
      // compensar peso, flotabilidad y arrastre conocidos
      const vel = this.v.length();
      fDes.y += P.g - P.flotabilidad * s;
      fDes.addScaledVector(this.v, arr[0] + arr[1] * vel);

      // --- ESTABILIZADOR: mantener la nave casi nivelada (inclinación visual leve)
      up.set(0, 1, 0).applyQuaternion(this.q);
      if (manual) upT.set(0, 1, 0);
      else upT.set(fDes.x * 0.02, 1, fDes.z * 0.02);
      const hz = Math.hypot(upT.x, upT.z), lim = Math.tan(P.inclinVisual);
      if (hz > lim) { upT.x *= lim / hz; upT.z *= lim / hz; }
      upT.normalize();
      // niveles: completo (siempre nivela), parcial (solo pasados 25° o si va a volcar), apagado
      const inclin = Math.acos(Math.max(-1, Math.min(1, up.y)));
      this.inclinacion = inclin;
      // al quedar volcada en el suelo, el estabilizador vuelve solo para enderezarla
      if (this.enSuelo && inclin > 0.9) this.tVolcada = (this.tVolcada || 0) + dt; else this.tVolcada = 0;
      let kp = 26, kd = 7, zona = 0;
      if (estab === 'parcial') { kd = 2.5; zona = inclin > 1.6 ? 0 : 0.44; }
      if (estab === 'apagado') { kp = 0; kd = 0; }
      if (this.tVolcada > 1.5) { kp = 26; kd = 7; zona = 0; }
      tDes.crossVectors(up, upT);
      const sinE = tDes.length();
      if (sinE > 1e-6) {
        const angE = Math.atan2(sinE, up.dot(upT));
        tDes.multiplyScalar(kp * (Math.max(0, angE - zona) + 0.12 * Math.min(angE, zona)) / sinE);   // proporcional
      }
      const wy = this.w.dot(up);
      tDes.addScaledVector(this.w, -kd).addScaledVector(up, kd * wy); // derivativo (sin tocar el giro)
      if (!manual) tDes.addScaledVector(up, (-ent.giro * P.giroMax - wy) * 6);  // giro deseado
      else if (estab !== 'apagado') tDes.addScaledVector(up, -wy * 2);
      // pasar a coordenadas locales y multiplicar por la inercia
      qi.copy(this.q).invert();
      tDes.applyQuaternion(qi).multiply(P.inercia);
      fLoc.copy(fDes).applyQuaternion(qi);

      // --- REPARTO entre los tres emisores
      const dA = tDes.x / (1.5 * R);
      const e = tDes.z / (2 * S);
      const dif = [dA, -dA / 2 - e, -dA / 2 + e];
      const h = -tDes.y / (3 * R);
      const fMax = P.fuerzaMax * (this.impulsando ? 1.1 : 1);
      for (let i = 0; i < 3; i++) {
        if (manual) {
          // Gravity Lab: el jugador fija intensidad y orientación de cada campo
          const m = ent.manual[i];
          f.set(Math.tan(m.tl), 1, -Math.tan(m.tf)).normalize().multiplyScalar(m.int * P.fuerzaMax);
        } else f.copy(fLoc).divideScalar(3);
        f.y += dif[i];
        f.addScaledVector(TANGENTES[i], h);
        if (ent.ajuste) f.y += ent.ajuste[i] * P.fuerzaMax * (estab === 'completo' ? 0.5 : 0.3); // Modo Piloto: corrección del jugador
        if (this.aterrizada) f.set(0, P.g / 3 * 0.15, 0);          // en reposo: campos al mínimo
        // emisor apagado (true) o dañado ('danado': como mucho, la mitad de su parte del peso)
        if (ent.apagado && ent.apagado[i] === true) f.set(0, 0, 0);
        else if (ent.apagado && ent.apagado[i] === 'danado') { const lm = P.g / 6; if (f.length() > lm) f.setLength(lm); }
        // límites físicos del emisor
        if (f.y < 0) f.y = 0;
        const fh = Math.hypot(f.x, f.z), fhMax = f.y * (this.impulsando ? P.inclinImpulso : P.inclinMax) + 0.5;
        if (fh > fhMax) { f.x *= fhMax / fh; f.z *= fhMax / fh; }
        const m = f.length();
        if (m > fMax) f.multiplyScalar(fMax / m);
        // respuesta temporal
        this.fuerzas[i].lerp(f, 1 - Math.exp(-dt / (ent.respuesta || P.respuesta)));
        this.intensidad[i] = this.fuerzas[i].length() / P.fuerzaMax;
      }

      // --- DINÁMICA
      fTot.set(0, 0, 0); tau.set(0, 0, 0);
      for (let i = 0; i < 3; i++) {
        fTot.add(this.fuerzas[i]);
        tau.add(v.crossVectors(POS_EMISORES[i], this.fuerzas[i]));
      }
      fTot.applyQuaternion(this.q);
      fTot.y += -P.g + P.flotabilidad * s;
      fTot.addScaledVector(this.v, -(arr[0] + arr[1] * vel));
      // campo de inercia: frenado en seco al soltar los mandos
      if (ent.inercia !== false && !hayMando && !this.impulsando && !this.aterrizada && vel > 0.05) {
        const fr = Math.min(P.campoInercia, vel * 3);
        fTot.addScaledVector(this.v, -fr / vel);
      }
      this.v.addScaledVector(fTot, dt);
      this.p.addScaledVector(this.v, dt);

      // rotación: α = I⁻¹ τ (local) -> mundo
      tau.divide(P.inercia).applyQuaternion(this.q);
      this.w.addScaledVector(tau, dt);
      // autonivelación del campo (ficticia): la nave tiende a volver a la horizontal
      v.set(0, 1, 0).applyQuaternion(this.q);
      this.w.addScaledVector(v2.crossVectors(v, tmp.eje), (estab === 'apagado' ? P.autonivel * 0.5 : P.autonivel) * dt);
      this.w.multiplyScalar(Math.exp(-P.amortAngular * dt));
      const ang = this.w.length();
      if (ang > 1e-6) {
        qi.setFromAxisAngle(v.copy(this.w).divideScalar(ang), ang * dt);
        this.q.premultiply(qi).normalize();
      }

      this.colisiones(mundo);

      // medio: fracción sumergida
      const antes = this.sumergida;
      this.sumergida = Math.min(1, Math.max(0, (P.semiAltura - this.p.y) / (2 * P.semiAltura)));
      if (antes < 0.5 && this.sumergida >= 0.5) this.eventos.push({ tipo: 'agua-entra', vel: this.v.length() });
      if (antes >= 0.5 && this.sumergida < 0.5) this.eventos.push({ tipo: 'agua-sale', vel: this.v.length(), vy: this.v.y });
    }

    colisiones(mundo) {
      const suelo = mundo.alturaSuelo(this.p.x, this.p.z);
      const fondo = this.p.y - P.semiAltura;
      this.enSuelo = false;
      if (fondo < suelo + 0.02) {
        const n = mundo.normalSuelo(this.p.x, this.p.z, tmp.n);
        this.p.y = suelo + P.semiAltura;
        const vn = this.v.dot(n);
        if (vn < 0) {
          if (-vn > 11) this.eventos.push({ tipo: 'choque', fuerza: -vn });
          this.v.addScaledVector(n, -vn * (-vn > 11 ? 1.35 : 1)); // rebote de campo si es fuerte
          this.v.multiplyScalar(0.96);
        }
        this.enSuelo = true;
        if (this.v.length() < 2.5 && n.y > 0.9 && !(this.ultimaSube > 0.05)) {
          // posarse: suavemente nivelada sobre el suelo
          this.v.multiplyScalar(0.8);
          this.w.multiplyScalar(0.8);
        }
      }
      // aterrizaje: en el suelo, despacio y sin pedir subir
      if (this.enSuelo && !this.aterrizada && this.ultimaSube <= 0.05 && this.v.length() < 3 && this.v.y <= 0.5) this.aterrizadaTiempo = (this.aterrizadaTiempo || 0) + 1;
      else this.aterrizadaTiempo = 0;
      if (this.aterrizadaTiempo > 30) this.aterrizada = true;
      // límites de la zona de pruebas
      const L = mundo.limites || { cx: 0, cz: 0, r: 1900, techo: 700 };
      const lx = this.p.x - L.cx, lz = this.p.z - L.cz;
      if (Math.abs(lx) > L.r) { this.p.x = L.cx + Math.sign(lx) * L.r; this.v.x *= -0.3; this.eventos.push({ tipo: 'limite' }); }
      if (Math.abs(lz) > L.r) { this.p.z = L.cz + Math.sign(lz) * L.r; this.v.z *= -0.3; this.eventos.push({ tipo: 'limite' }); }
      if (this.p.y > L.techo) { this.p.y = L.techo; this.v.y = Math.min(this.v.y, 0); this.eventos.push({ tipo: 'techo' }); }
    }

    sincronizar(t = 0) {
      const g = this.modelo.grupo;
      g.position.copy(this.p);
      g.quaternion.copy(this.q);
      this.modelo.emisores.forEach((e, i) => {
        const k = Math.min(1.2, this.intensidad[i]);
        const c = this.impulsando ? 1.3 : 1;
        e.mat.color.setRGB(0.15 + 0.5 * k * c, 0.45 + 0.5 * k, 0.8 + 0.3 * k);
        const tam = 1.2 + 5.5 * k * c + Math.sin(t * 30 + i) * 0.15 * k;
        e.halo.scale.set(tam, tam, 1);
        e.halo.material.opacity = 0.25 + 0.75 * Math.min(1, k);
      });
      const campo = this.modelo.campo.material;
      const objetivo = (this.sumergida > 0.02 && this.sumergida < 0.98) ? 0.35 : (this.sumergida >= 0.98 ? 0.08 : (this.impulsando ? 0.12 : 0));
      campo.opacity += (objetivo - campo.opacity) * 0.15;
    }
  }

  SM.Nave = Nave;
  SM.Nave.P = P;
  SM.Nave.NOMBRES = NOMBRES;
  SM.Nave.POS_EMISORES = POS_EMISORES;
})();
