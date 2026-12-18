// © 2026 Emilio · Sport Model: The Unknown — Prototype 0.1
// Mundo: cielo, luz, terreno de la Pacific Test Zone, agua, vegetación,
// arrecife, pecio, peces y nubes. Todo procedural (no hay modelos externos).
(function () {
  'use strict';
  const SM = window.SM = window.SM || {};
  const T = window.Terreno;

  const TAM = 4000;          // lado del terreno (m)
  const SEG = 250;           // segmentos por lado
  const PASO = TAM / SEG;

  // Malla de alturas compartida con la física (interpolación bilineal)
  const alturas = new Float32Array((SEG + 1) * (SEG + 1));

  function alturaMalla(x, z) {
    const gx = (x + TAM / 2) / PASO, gz = (z + TAM / 2) / PASO;
    if (gx < 0 || gz < 0 || gx >= SEG || gz >= SEG) return -55;
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
    const i = iz * (SEG + 1) + ix;
    const a = alturas[i], b = alturas[i + 1], c = alturas[i + SEG + 1], d = alturas[i + SEG + 2];
    return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
  }

  // Plataforma de despegue en la playa sur
  const PLATAFORMA = { x: 0, z: 590, r: 14, y: 3.4 };

  function alturaSuelo(x, z) {
    let h = alturaMalla(x, z);
    const dx = x - PLATAFORMA.x, dz = z - PLATAFORMA.z;
    if (dx * dx + dz * dz < PLATAFORMA.r * PLATAFORMA.r) h = Math.max(h, PLATAFORMA.y);
    return h;
  }

  function normalSuelo(x, z, out) {
    const e = 2;
    const hx = alturaSuelo(x + e, z) - alturaSuelo(x - e, z);
    const hz = alturaSuelo(x, z + e) - alturaSuelo(x, z - e);
    return out.set(-hx, 2 * e, -hz).normalize();
  }

  function texturaCanvas(w, h, dibujar) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    dibujar(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function crearCielo() {
    const geo = new THREE.SphereGeometry(9000, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        cenit: { value: new THREE.Color(0x1d5fbf) },
        horizonte: { value: new THREE.Color(0xbfe3ff) },
        calido: { value: new THREE.Color(0xffc48a) },
        sol: { value: new THREE.Vector3(-0.45, 0.32, -0.83).normalize() }
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'uniform vec3 cenit; uniform vec3 horizonte; uniform vec3 calido; uniform vec3 sol; varying vec3 vDir;',
        'void main(){',
        ' float y = max(vDir.y, 0.0);',
        ' vec3 col = mix(horizonte, cenit, pow(y, 0.55));',
        ' float s = max(dot(vDir, sol), 0.0);',
        ' col = mix(col, calido, pow(s, 6.0) * 0.55 * (1.0 - y));',
        ' col += vec3(1.0, 0.92, 0.75) * pow(s, 900.0) * 3.0;',
        ' col += vec3(1.0, 0.85, 0.6) * pow(s, 40.0) * 0.35;',
        ' if (vDir.y < 0.0) col = mix(horizonte, vec3(0.05,0.3,0.4), min(-vDir.y*4.0,1.0));',
        ' gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = -10;
    return m;
  }

  function colorTerreno(h, pend, x, z, c) {
    const v = T.noise(x * 0.05, z * 0.05) * 0.12 - 0.06;
    if (h < -1) {
      // fondo marino: arena turquesa en lo somero, azul en lo profundo
      const t = Math.min(1, -h / 30);
      c.setRGB(0.85 - 0.6 * t + v, 0.8 - 0.45 * t + v, 0.62 - 0.2 * t + v);
    } else if (h < 4.5 && pend < 0.5) {
      c.setRGB(0.93 + v, 0.84 + v, 0.62 + v);           // arena
    } else if (pend > 0.85 || h > 150) {
      const t = Math.min(1, Math.max(0, (h - 150) / 80));
      c.setRGB(0.42 - 0.12 * t + v, 0.37 - 0.1 * t + v, 0.33 - 0.08 * t + v); // roca y ceniza
    } else {
      const t = Math.min(1, h / 120);
      c.setRGB(0.25 + 0.15 * t + v, 0.46 - 0.1 * t + v, 0.2 + 0.05 * t + v); // vegetación
    }
    return c;
  }

  function crearTerreno() {
    const geo = new THREE.PlaneGeometry(TAM, TAM, SEG, SEG);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const h = T.altura(pos.getX(i), pos.getZ(i));
      pos.setY(i, h);
    }
    // PlaneGeometry rotada: los vértices van por filas de z creciente
    for (let iz = 0; iz <= SEG; iz++) for (let ix = 0; ix <= SEG; ix++) {
      alturas[iz * (SEG + 1) + ix] = pos.getY(iz * (SEG + 1) + ix);
    }
    geo.computeVertexNormals();
    const nor = geo.attributes.normal;
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const pend = 1 - nor.getY(i);
      colorTerreno(pos.getY(i), pend * 3, pos.getX(i), pos.getZ(i), c);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    // los colores calculados están en sRGB: pasar a lineal
    for (let i = 0; i < col.length; i++) col[i] = Math.pow(Math.max(0, col[i]), 2.2);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    return new THREE.Mesh(geo, mat);
  }

  function crearAgua() {
    const normal = texturaCanvas(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        // suma de ondas periódicas: la textura se repite sin costuras
        const f = (a, b) => {
          const k = 6.2832 / 256;
          return 0.5 * Math.sin(k * (3 * a + 2 * b)) + 0.35 * Math.sin(k * (-5 * a + 7 * b) + 1.3) +
            0.25 * Math.sin(k * (11 * a - 4 * b) + 2.1) + 0.15 * Math.sin(k * (9 * a + 13 * b) + 0.7);
        };
        // derivadas periódicas aproximadas
        const dx = f(x + 1, y) - f(x - 1, y), dy = f(x, y + 1) - f(x, y - 1);
        const i = (y * w + x) * 4;
        img.data[i] = 128 + dx * 150; img.data[i + 1] = 128 + dy * 150; img.data[i + 2] = 255; img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
    normal.encoding = THREE.LinearEncoding;
    normal.wrapS = normal.wrapT = THREE.RepeatWrapping;
    normal.repeat.set(300, 300);
    const mat = new THREE.MeshPhongMaterial({
      color: 0x0b7d99, specular: 0x6699aa, shininess: 60,
      transparent: true, opacity: 0.8, side: THREE.DoubleSide,
      normalMap: normal, normalScale: new THREE.Vector2(0.35, 0.35), depthWrite: false
    });
    const geo = new THREE.PlaneGeometry(20000, 20000);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 2;
    return m;
  }

  // Lugares aleatorios (deterministas) que cumplen una condición
  function lugares(n, semilla, cond) {
    const out = [];
    let s = semilla;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let k = 0; k < n * 40 && out.length < n; k++) {
      const x = (rnd() - 0.5) * 3000, z = (rnd() - 0.5) * 2600;
      const h = alturaMalla(x, z);
      const dx = x - PLATAFORMA.x, dz = z - PLATAFORMA.z;
      if (dx * dx + dz * dz < 40 * 40) continue;
      if (cond(h, x, z)) out.push({ x, z, h, r: rnd(), r2: rnd() });
    }
    return out;
  }

  function instanciar(geo, mat, lista, colocar) {
    const im = new THREE.InstancedMesh(geo, mat, lista.length);
    const o = new THREE.Object3D();
    lista.forEach((p, i) => { colocar(o, p, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.instanceMatrix.needsUpdate = true;
    return im;
  }

  function crearVegetacion(grupo) {
    // Palmeras en la franja de playa
    const palmas = lugares(260, 11, h => h > 2.2 && h < 9);
    const tronco = new THREE.CylinderGeometry(0.25, 0.45, 9, 5);
    tronco.translate(0, 4.5, 0);
    grupo.add(instanciar(tronco, new THREE.MeshLambertMaterial({ color: 0x8a6a45 }), palmas, (o, p) => {
      o.position.set(p.x, p.h - 0.3, p.z); o.rotation.set((p.r - 0.5) * 0.4, p.r2 * 6, (p.r2 - 0.5) * 0.4); o.scale.setScalar(0.8 + p.r * 0.6);
    }));
    const copa = new THREE.ConeGeometry(4.2, 2.2, 7);
    copa.translate(0, 9.4, 0);
    grupo.add(instanciar(copa, new THREE.MeshLambertMaterial({ color: 0x2f8a3b }), palmas, (o, p) => {
      o.position.set(p.x, p.h - 0.3, p.z); o.rotation.set((p.r - 0.5) * 0.4, p.r2 * 6, (p.r2 - 0.5) * 0.4); o.scale.setScalar(0.8 + p.r * 0.6);
    }));
    // Bosque tropical en las laderas
    const arboles = lugares(700, 23, h => h > 10 && h < 120);
    const cono = new THREE.ConeGeometry(4, 12, 6);
    cono.translate(0, 5.5, 0);
    const bosque = instanciar(cono, new THREE.MeshLambertMaterial({ color: 0xffffff }), arboles, (o, p) => {
      o.position.set(p.x, p.h - 1, p.z); o.rotation.y = p.r * 6; o.scale.setScalar(0.7 + p.r2 * 0.9);
    });
    const c = new THREE.Color();
    arboles.forEach((p, i) => bosque.setColorAt(i, c.setHSL(0.28 + p.r * 0.06, 0.55, 0.22 + p.r2 * 0.1)));
    grupo.add(bosque);
    // Rocas en costa y fondo
    const rocas = lugares(220, 37, h => h > -25 && h < 6);
    grupo.add(instanciar(new THREE.DodecahedronGeometry(3, 0), new THREE.MeshLambertMaterial({ color: 0x6d6a66 }), rocas, (o, p) => {
      o.position.set(p.x, p.h, p.z); o.rotation.set(p.r * 3, p.r2 * 3, 0); o.scale.set(0.6 + p.r * 1.6, 0.4 + p.r2, 0.6 + p.r2 * 1.4);
    }));
  }

  function crearArrecife(grupo) {
    const corales = lugares(700, 51, h => h < -2.5 && h > -24);
    const geos = [new THREE.IcosahedronGeometry(1.2, 0), new THREE.ConeGeometry(0.8, 3, 5), new THREE.TorusKnotGeometry(0.7, 0.25, 24, 4)];
    const colores = [0xff6f91, 0xff9f43, 0xa66cff, 0x4dd6c2, 0xffd166];
    const c = new THREE.Color();
    geos.forEach((g, k) => {
      const lista = corales.filter((_, i) => i % 3 === k);
      const im = instanciar(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), lista, (o, p) => {
        o.position.set(p.x, p.h + 0.5, p.z); o.rotation.set(p.r, p.r2 * 6, 0); o.scale.setScalar(0.8 + p.r * 2);
      });
      lista.forEach((p, i) => im.setColorAt(i, c.setHex(colores[Math.floor(p.r2 * colores.length) % colores.length])));
      grupo.add(im);
    });
  }

  function crearPecio(grupo) {
    const x = 300, z = 900, h = alturaMalla(x, z);
    const g = new THREE.Group();
    const madera = new THREE.MeshLambertMaterial({ color: 0x5a4a3a });
    const casco = new THREE.Mesh(new THREE.CylinderGeometry(4, 2.5, 26, 8, 1, true, 0, Math.PI), madera);
    casco.rotation.set(Math.PI / 2, 0, Math.PI);
    casco.material.side = THREE.DoubleSide;
    g.add(casco);
    const mastil = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 16, 6), madera);
    mastil.position.set(0, 6, -3); mastil.rotation.z = 0.5;
    g.add(mastil);
    g.position.set(x, h + 1.5, z);
    g.rotation.set(0.12, 0.8, 0.25);
    grupo.add(g);
  }

  function crearPeces(grupo) {
    const geo = new THREE.ConeGeometry(0.25, 1, 4);
    geo.rotateX(Math.PI / 2);
    const bancos = [
      { x: 220, z: 860, y: -11, r: 18, n: 36, col: 0xffd34d },
      { x: 360, z: 800, y: -16, r: 14, n: 30, col: 0x6fd0ff },
      { x: -520, z: 420, y: -5, r: 10, n: 24, col: 0xff8f6b }
    ];
    bancos.forEach(b => {
      b.im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: b.col }), b.n);
      b.fases = Array.from({ length: b.n }, (_, i) => ({ a: i / b.n * 6.283, dr: Math.sin(i * 7.1) * 3, dy: Math.cos(i * 3.3) * 2, v: 0.35 + (i % 5) * 0.03 }));
      grupo.add(b.im);
    });
    const o = new THREE.Object3D();
    return function animar(t) {
      bancos.forEach(b => {
        b.fases.forEach((f, i) => {
          const a = f.a + t * f.v;
          const r = b.r + f.dr;
          o.position.set(b.x + Math.cos(a) * r, b.y + f.dy + Math.sin(t + i) * 0.3, b.z + Math.sin(a) * r);
          o.rotation.set(0, -a, 0);
          o.updateMatrix();
          b.im.setMatrixAt(i, o.matrix);
        });
        b.im.instanceMatrix.needsUpdate = true;
      });
    };
  }

  function crearNubes(grupo) {
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8899aa, flatShading: true, transparent: true, opacity: 0.92 });
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const lista = [];
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39, d = 700 + (i * 137) % 1900;
      const cx = Math.cos(a) * d, cz = Math.sin(a) * d, cy = 320 + (i * 53) % 180;
      for (let k = 0; k < 5; k++) lista.push({ x: cx + (k - 2) * 45 + Math.sin(i + k) * 20, y: cy + Math.cos(k * 2 + i) * 10, z: cz + Math.cos(i * k) * 30, s: 40 + ((i + k) * 17) % 35 });
    }
    grupo.add(instanciar(geo, mat, lista, (o, p) => { o.position.set(p.x, p.y, p.z); o.scale.set(p.s * 1.4, p.s * 0.55, p.s); }));
  }

  function crearPlataforma(grupo) {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x8c97a3, metalness: 0.7, roughness: 0.4 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(PLATAFORMA.r, PLATAFORMA.r + 2, PLATAFORMA.y + 4, 40), metal);
    base.position.y = (PLATAFORMA.y - 4) / 2;
    g.add(base);
    const luz = new THREE.Mesh(new THREE.TorusGeometry(PLATAFORMA.r - 1.5, 0.18, 8, 64), new THREE.MeshBasicMaterial({ color: 0x45d4ff }));
    luz.rotation.x = Math.PI / 2; luz.position.y = PLATAFORMA.y + 0.03;
    g.add(luz);
    const luz2 = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.12, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffb020 }));
    luz2.rotation.x = Math.PI / 2; luz2.position.y = PLATAFORMA.y + 0.03;
    g.add(luz2);
    g.position.set(PLATAFORMA.x, 0, PLATAFORMA.z);
    grupo.add(g);
  }

  // Mapa del radar: imagen cenital de la isla (se dibuja una vez)
  function crearMapa() {
    const N = 256, c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d'), img = g.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i / N - 0.5) * TAM, z = (j / N - 0.5) * TAM, h = alturaMalla(x, z);
      const k = (j * N + i) * 4;
      if (h > 0) { const t = Math.min(1, h / 200); img.data[k] = 60 + 120 * t; img.data[k + 1] = 150 + 60 * t; img.data[k + 2] = 120 + 100 * t; img.data[k + 3] = 230; }
      else { const t = Math.min(1, -h / 40); img.data[k] = 10; img.data[k + 1] = 90 - 50 * t; img.data[k + 2] = 120 - 40 * t; img.data[k + 3] = 200; }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  SM.Mundo = {
    TAM, PLATAFORMA, alturaSuelo, normalSuelo,
    crear(escena, renderer) {
      const sol = new THREE.DirectionalLight(0xfff1d6, 2.2);
      sol.position.set(-450, 320, -830);
      escena.add(sol);
      escena.add(new THREE.HemisphereLight(0xbfe3ff, 0x3a6b5a, 0.9));

      const cielo = crearCielo();
      escena.add(cielo);

      // Mapa de entorno para el metal de la nave (reflejo del cielo)
      const pm = new THREE.PMREMGenerator(renderer);
      const esc2 = new THREE.Scene();
      esc2.add(crearCielo());
      const suelo = new THREE.Mesh(new THREE.CircleGeometry(8000, 16), new THREE.MeshBasicMaterial({ color: 0x0e5a66 }));
      suelo.rotation.x = -Math.PI / 2; suelo.position.y = -200;
      esc2.add(suelo);
      escena.environment = pm.fromScene(esc2, 0.03, 0.1, 20000).texture;

      // todo lo de la isla va en un grupo para poder ocultarlo (Gravity Lab)
      const isla = new THREE.Group();
      escena.add(isla);
      const terreno = crearTerreno();
      isla.add(terreno);
      const agua = crearAgua();
      isla.add(agua);

      const deco = new THREE.Group();
      crearVegetacion(deco);
      crearArrecife(deco);
      crearPecio(deco);
      crearNubes(deco);
      crearPlataforma(deco);
      isla.add(deco);
      const animarPeces = crearPeces(isla);

      return {
        cielo, agua, isla, mapa: crearMapa(),
        animar(t, camara) {
          animarPeces(t);
          agua.material.normalMap.offset.set(t * 0.004, t * 0.003);
          cielo.position.copy(camara.position);
        }
      };
    }
  };
})();
