// © 2026 Emilio · Sport Model: The Unknown — Prototype 0.1
// Bucle principal: estados de juego, cámara, circuito de anillos, partículas,
// transición aire-agua y HUD.
(function () {
  'use strict';
  const SM = window.SM;
  const V3 = THREE.Vector3;
  const $ = id => document.getElementById(id);

  // ---------- Render y escena
  THREE.ColorManagement.legacyMode = false; // colores hex en sRGB, cálculo en lineal
  const tactil = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: !tactil, powerPreference: 'high-performance' });
  let calidad = Math.min(devicePixelRatio || 1, tactil ? 1.5 : 2);
  renderer.setPixelRatio(calidad);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  $('lienzo').appendChild(renderer.domElement);

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(65, 1, 0.3, 9500);
  const nieblaAire = new THREE.Fog(0xbfe3ff, 500, 3200);
  const colorAgua = new THREE.Color(0x0c6a84);
  const nieblaAgua = new THREE.FogExp2(0x0c6a84, 0.022);
  escena.fog = nieblaAire;

  const mundo = SM.Mundo.crear(escena, renderer);
  const nave = new SM.Nave(escena);
  const PL = SM.Mundo.PLATAFORMA;
  function naveAPlataforma() { nave.colocar(PL.x, PL.y + SM.Nave.P.semiAltura + 0.05, PL.z, Math.PI / 2); }
  naveAPlataforma();

  function redimensionar() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h);
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
    document.body.classList.toggle('vertical', h > w && tactil);
  }
  addEventListener('resize', redimensionar);
  redimensionar();

  // ---------- Partículas (salpicaduras, espuma, burbujas)
  const NP = 700;
  const part = {
    pos: new Float32Array(NP * 3), col: new Float32Array(NP * 3),
    vel: new Float32Array(NP * 3), vida: new Float32Array(NP), tipo: new Uint8Array(NP), sig: 0
  };
  const geoP = new THREE.BufferGeometry();
  geoP.setAttribute('position', new THREE.BufferAttribute(part.pos, 3));
  geoP.setAttribute('color', new THREE.BufferAttribute(part.col, 3));
  const puntoTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  })();
  const puntos = new THREE.Points(geoP, new THREE.PointsMaterial({ size: 1.1, map: puntoTex, vertexColors: true, transparent: true, depthWrite: false, opacity: 0.9 }));
  puntos.frustumCulled = false;
  escena.add(puntos);
  for (let i = 0; i < NP; i++) part.pos[i * 3 + 1] = -9999;

  function emitir(x, y, z, vx, vy, vz, vida, tipo) {
    const i = part.sig; part.sig = (part.sig + 1) % NP;
    part.pos.set([x, y, z], i * 3); part.vel.set([vx, vy, vz], i * 3);
    part.vida[i] = vida; part.tipo[i] = tipo;
    if (tipo === 1) part.col.set([0.7, 0.9, 1], i * 3); else part.col.set([1, 1, 1], i * 3);
  }
  function salpicar(p, v, fuerza) {
    const n = Math.min(260, 40 + fuerza * 5);
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.283, r = 2 + Math.random() * 6;
      const sube = 4 + Math.random() * (6 + fuerza * 0.5);
      emitir(p.x + Math.cos(a) * r, 0.3, p.z + Math.sin(a) * r,
        Math.cos(a) * (2 + Math.random() * 6) + v.x * 0.3, sube, Math.sin(a) * (2 + Math.random() * 6) + v.z * 0.3, 1.2 + Math.random(), 0);
    }
  }
  function actualizarParticulas(dt) {
    for (let i = 0; i < NP; i++) {
      if (part.vida[i] <= 0) continue;
      part.vida[i] -= dt;
      const j = i * 3;
      if (part.tipo[i] === 1) { // burbuja: sube y se deshace al llegar a la superficie
        part.vel[j + 1] += 6 * dt;
        if (part.pos[j + 1] > -0.2) part.vida[i] = 0;
      } else {
        part.vel[j + 1] -= 14 * dt;
        if (part.pos[j + 1] < -0.5 && part.vel[j + 1] < 0) part.vida[i] = 0;
      }
      part.pos[j] += part.vel[j] * dt; part.pos[j + 1] += part.vel[j + 1] * dt; part.pos[j + 2] += part.vel[j + 2] * dt;
      if (part.vida[i] <= 0) part.pos[j + 1] = -9999;
    }
    geoP.attributes.position.needsUpdate = true;
    geoP.attributes.color.needsUpdate = true;
  }

  // ---------- Circuito mixto de anillos (aire y agua)
  // x, z, y, radio. Los anillos con y < 0 están bajo el agua.
  const ANILLOS = [
    [0, 680, 12, 10], [200, 860, -9, 7], [380, 820, -12, 7], [520, 700, 22, 10],
    [620, 400, 22, 10], [620, 150, 24, 10], [380, -120, 62, 10], [60, -180, 240, 12],
    [-300, -80, 82, 10], [-560, 150, 16, 10], [-450, 480, 5, 9], [-120, 600, 10, 9], [-30, 590, 12, 9]
  ].map(([x, z, y, r]) => ({ c: new V3(x, y, z), r }));
  {
    const inicio = new V3(PL.x, PL.y + 10, PL.z);
    ANILLOS.forEach((a, i) => {
      const prev = i ? ANILLOS[i - 1].c : inicio;
      const next = ANILLOS[i + 1] ? ANILLOS[i + 1].c : a.c.clone().add(a.c.clone().sub(prev));
      a.n = next.clone().sub(prev).normalize();
      a.agua = a.c.y < 0;
      const mat = new THREE.MeshBasicMaterial({ color: 0x33ccff, transparent: true, opacity: 0.5 });
      a.malla = new THREE.Mesh(new THREE.TorusGeometry(a.r, a.agua ? 0.45 : 0.6, 10, 48), mat);
      a.malla.position.copy(a.c);
      a.malla.lookAt(a.c.clone().add(a.n));
      escena.add(a.malla);
    });
  }
  let longitud = 0;
  ANILLOS.reduce((prev, a) => { longitud += prev.distanceTo(a.c); return a.c; }, new V3(PL.x, PL.y, PL.z));
  const MEDALLAS = { oro: Math.round(longitud / 40), plata: Math.round(longitud / 30), bronce: Math.round(longitud / 22) };

  // ---------- Estado
  const est = {
    modo: 'menu',         // menu | libre | circuito | resultado
    t: 0, crono: 0, corriendo: false, objetivo: 0, penal: 0,
    camara: 'tercera', lento: 0, sinCambios: 0,
    mejor: {}, tutorial: {}, avisoLimite: 0,
    pilotaje: 'arcade',   // arcade | piloto
    estab: 'parcial'      // estabilizador en Modo Piloto: completo | parcial | apagado
  };
  try { const g = JSON.parse(localStorage.getItem('sportmodel-ajustes') || '{}'); if (g.pilotaje) est.pilotaje = g.pilotaje; if (g.estab) est.estab = g.estab; } catch (e) { /* sin almacenamiento */ }
  function guardarAjustes() { try { localStorage.setItem('sportmodel-ajustes', JSON.stringify({ pilotaje: est.pilotaje, estab: est.estab })); } catch (e) { /* sin almacenamiento */ } }
  const nieblaLab = new THREE.Fog(0x08202f, 120, 420);
  SM.Lab.crear(escena);
  const enLab = () => est.modo === 'lab';
  const fis = () => enLab() ? SM.Lab.mundo : SM.Mundo;
  function pintarPilotaje() {
    document.querySelectorAll('[data-pilotaje]').forEach(b => b.classList.toggle('sel', b.dataset.pilotaje === est.pilotaje));
    const piloto = est.pilotaje === 'piloto' || enLab();
    document.body.classList.toggle('piloto', piloto);
    $('btn-estab').textContent = 'EST ' + { completo: '●●●', parcial: '●●○', apagado: '○○○' }[est.estab];
    $('btn-estab').setAttribute('aria-label', 'Estabilizador: ' + est.estab);
  }
  try { est.mejor = JSON.parse(localStorage.getItem('sportmodel-mejor') || '{}'); } catch (e) { est.mejor = {}; }
  const hot = window.claude && window.claude.hot;
  if (hot) {
    hot.snapshot(() => ({ mejor: est.mejor }));
    hot.ready(d => { if (d && d.mejor) est.mejor = d.mejor; });
  }
  function guardarMejor() {
    try { localStorage.setItem('sportmodel-mejor', JSON.stringify(est.mejor)); } catch (e) { /* sin almacenamiento */ }
  }

  function vibrar(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* no disponible */ } }

  let avisoT = null;
  // Voz del instructor (síntesis de voz del móvil, en español). Respeta el botón SON.
  const voz = { sint: window.speechSynthesis || null, es: null };
  function elegirVoz() {
    if (!voz.sint) return;
    const vs = voz.sint.getVoices();
    voz.es = vs.find(v => /^es[-_]ES/i.test(v.lang)) || vs.find(v => /^es/i.test(v.lang)) || null;
  }
  if (voz.sint) { elegirVoz(); voz.sint.onvoiceschanged = elegirVoz; }
  function hablar(texto, alAcabar) {
    if (!voz.sint || !SM.Audio.activo) return false;
    try {
      voz.sint.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = 'es-ES'; if (voz.es) u.voice = voz.es;
      u.rate = 1; u.pitch = 1;
      u.onend = alAcabar;
      voz.sint.speak(u);
      return true;
    } catch (e) { return false; }
  }
  function callar() { try { voz.sint && voz.sint.cancel(); } catch (e) { /* */ } }

  // Mensajes del instructor (radio y descubrimientos): duran según lo largo del texto,
  // se leen en voz alta y se cierran tocándolos.
  let instrT = null;
  function cerrarInstructor() { clearTimeout(instrT); $('instructor').className = ''; callar(); }
  $('instructor').addEventListener('pointerdown', e => { e.stopPropagation(); cerrarInstructor(); });
  function instructor(texto, ms, clase) {
    const a = $('instructor');
    a.querySelector('.txt').textContent = texto;
    a.className = 'visible ' + clase;
    clearTimeout(instrT);
    const palabras = texto.split(/\s+/).length;
    const lectura = Math.max(ms, 3500 + palabras * 450);
    instrT = setTimeout(() => { a.className = ''; }, lectura);
    // si se oye, no se quita hasta 2,5 s después de que acabe la voz
    hablar(texto, () => { clearTimeout(instrT); instrT = setTimeout(() => { a.className = ''; }, Math.max(2500, lectura - palabras * 400)); });
  }
  function aviso(texto, ms = 2600, clase = '') {
    if (clase === 'radio' || clase === 'descubre') return instructor(texto, ms, clase);
    const a = $('aviso');
    a.textContent = texto;
    a.className = 'visible ' + clase;
    clearTimeout(avisoT);
    avisoT = setTimeout(() => { a.className = ''; }, ms);
  }
  function tutorial(clave, texto, ms = 4200) {
    if (est.tutorial[clave]) return;
    est.tutorial[clave] = true;
    aviso(texto, ms, 'radio');
  }

  function reiniciarAnillos() {
    est.objetivo = 0;
    ANILLOS.forEach(a => { a.malla.visible = est.modo === 'circuito'; a.pasado = false; });
    pintarAnillos();
  }
  function pintarAnillos() {
    ANILLOS.forEach((a, i) => {
      const m = a.malla.material;
      if (i === est.objetivo) { m.color.setHex(0xffb020); m.opacity = 1; }
      else if (i === est.objetivo + 1) { m.color.setHex(a.agua ? 0xb06bff : 0x7fe3ff); m.opacity = 0.75; }
      else { m.color.setHex(a.agua ? 0x8a5cff : 0x33ccff); m.opacity = 0.35; }
      a.malla.visible = est.modo === 'circuito' && !a.pasado;
    });
  }

  function empezar(modo) {
    SM.Audio.iniciar();
    try {
      const d = document.documentElement;
      if (tactil && d.requestFullscreen && !document.fullscreenElement) {
        d.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {});
      }
    } catch (e) { /* el marco puede no permitirlo */ }
    est.modo = modo;
    est.crono = 0; est.corriendo = false; est.penal = 0; est.tVuelo = 0;
    SM.Controles.reparar();
    const lab = modo === 'lab';
    mundo.isla.visible = !lab;
    SM.Lab.activar(lab);
    est.camBajo = undefined;
    if (lab) { const i = SM.Lab.inicio(); nave.colocar(i.x, i.y, i.z, 0); }
    else naveAPlataforma();
    reiniciarAnillos();
    pintarPilotaje();
    document.body.dataset.modo = modo;
    $('menu').hidden = true; $('resultado').hidden = true;
    $('crono').hidden = modo !== 'circuito';
    if (lab) aviso('Gravity Lab: aquí no hay tiempo ni puntuación. Prueba los emisores y completa los experimentos.', 5500, 'radio');
    else if (modo === 'circuito') aviso('Despega para empezar. Sigue los anillos dorados.', 3500, 'radio');
    else if (est.pilotaje === 'piloto') tutorial('piloto2', tactil ? 'Modo Piloto: arrastra el dedo dentro del triángulo hacia A, B o C para dar más fuerza a ese emisor. AV daña un emisor y EST cambia el estabilizador.' : 'Modo Piloto: T/G, Y/H y U/J suben o bajan A, B y C. X cambia el estabilizador.', 7000);
    else tutorial('despegar', tactil ? 'Instructor: arrastra la palanca derecha hacia arriba para despegar.' : 'Instructor: pulsa flecha arriba o espacio para despegar.', 5000);
  }

  function irAlMenu() {
    est.modo = 'menu';
    document.body.dataset.modo = 'menu';
    mundo.isla.visible = true;
    SM.Lab.activar(false);
    est.camBajo = undefined;
    pintarPilotaje();
    naveAPlataforma();
    reiniciarAnillos();
    $('menu').hidden = false; $('resultado').hidden = true;
    pintarRecords();
  }

  function formatoT(s) {
    const m = Math.floor(s / 60), r = s - m * 60;
    return `${m}:${r < 10 ? '0' : ''}${r.toFixed(2)}`;
  }
  function pintarRecords() {
    const b = est.mejor.circuito;
    $('record-menu').textContent = b ? `Tu récord en el circuito: ${formatoT(b)}` : `Medalla de oro: menos de ${formatoT(MEDALLAS.oro)}`;
  }

  function terminarCircuito() {
    est.corriendo = false;
    const t = est.crono + est.penal;
    const antes = est.mejor.circuito;
    const record = !antes || t < antes;
    if (record) { est.mejor.circuito = t; guardarMejor(); }
    const medalla = t <= MEDALLAS.oro ? 'Oro' : t <= MEDALLAS.plata ? 'Plata' : t <= MEDALLAS.bronce ? 'Bronce' : 'Sin medalla';
    $('res-tiempo').textContent = formatoT(t);
    $('res-medalla').textContent = medalla;
    $('res-medalla').className = 'medalla ' + medalla.toLowerCase().replace(' ', '-');
    $('res-detalle').textContent = (record ? '¡Nuevo récord! ' : `Récord: ${formatoT(antes)}. `) +
      `Oro ${formatoT(MEDALLAS.oro)} · Plata ${formatoT(MEDALLAS.plata)} · Bronce ${formatoT(MEDALLAS.bronce)}` +
      (est.penal ? ` · Penalización por choques: +${est.penal} s` : '');
    est.modo = 'resultado';
    document.body.dataset.modo = 'resultado';
    $('resultado').hidden = false;
    SM.Audio.golpe('meta');
    vibrar([60, 60, 120]);
  }

  // ---------- Eventos de la nave
  function procesarEventos() {
    while (nave.eventos.length) {
      const e = nave.eventos.shift();
      if (e.tipo === 'agua-entra') {
        salpicar(nave.p, nave.v, e.vel);
        SM.Audio.golpe('agua', 0.5 + e.vel / 30);
        vibrar(e.vel > 20 ? 90 : 40);
        tutorial('agua', 'Instructor: estás bajo el agua. El campo protector te deja navegar; el agua frena más.');
      } else if (e.tipo === 'agua-sale') {
        salpicar(nave.p, nave.v, e.vel * 0.8);
        SM.Audio.golpe('agua', 0.4 + e.vel / 40);
        if (e.vy > 8 && e.vel > 18) {
          est.lento = 0.55;
          vibrar(180);
          aviso('¡Salida espectacular!', 1600, 'grande');
        } else vibrar(40);
      } else if (e.tipo === 'choque') {
        if (est.sinCambios > 0) continue;
        est.sinCambios = 0.6;
        SM.Audio.golpe('choque', e.fuerza / 15);
        vibrar(120);
        $('destello').classList.remove('activo'); void $('destello').offsetWidth; $('destello').classList.add('activo');
        if (est.corriendo) { est.penal += 1; aviso('Rebote de campo: +1 s', 1400); }
        else aviso('Rebote de campo', 1200);
      } else if ((e.tipo === 'limite' || e.tipo === 'techo') && est.t - est.avisoLimite > 4) {
        est.avisoLimite = est.t;
        aviso(enLab() ? 'Pared del laboratorio' : 'Límite de la zona de pruebas', 1800);
      }
    }
  }

  // ---------- Cámara
  const camObj = new V3(), mira = new V3(), qYaw = new THREE.Quaternion(), eje = new V3(0, 1, 0), tmp = new V3();
  let orbita = 0;
  function actualizarCamara(dt) {
    const vel = nave.v.length();
    if (est.modo === 'menu') {
      orbita += dt * 0.12;
      camObj.set(nave.p.x + Math.sin(orbita) * 21, nave.p.y + 5, nave.p.z + Math.cos(orbita) * 21);
      camara.position.lerp(camObj, 0.05);
      camara.lookAt(nave.p.x, nave.p.y + 1, nave.p.z);
      // en pantallas anchas, la nave a la derecha del menú
      if (innerWidth > innerHeight) camara.rotateY(0.32);
      nave.modelo.cupula.visible = true;
      document.body.classList.remove('cabina');
      return;
    }
    document.body.classList.toggle('cabina', est.camara === 'primera');
    if (est.camara === 'primera') {
      tmp.set(0, 1.5, -1.6).applyQuaternion(nave.q).add(nave.p);
      camara.position.copy(tmp);
      camara.quaternion.copy(nave.q);
      camara.fov = 75;
      nave.modelo.cupula.visible = false;
    } else {
      qYaw.setFromAxisAngle(eje, nave.rumbo);
      camObj.set(0, 6.5 + vel * 0.03, 19 + vel * 0.08).applyQuaternion(qYaw).add(nave.p);
      const k = 1 - Math.exp(-6 * dt);
      camara.position.lerp(camObj, k);
      const suelo = fis().alturaSuelo(camara.position.x, camara.position.z);
      if (camara.position.y < suelo + 1.5) camara.position.y = suelo + 1.5;
      if (enLab()) {
        // dentro del hangar: la cámara no atraviesa paredes ni techo
        const L = SM.Lab.mundo.limites, r = L.r + 6;
        camara.position.x = Math.max(-r, Math.min(r, camara.position.x));
        camara.position.z = Math.max(-r, Math.min(r, camara.position.z));
        camara.position.y = Math.min(L.techo + 3, camara.position.y);
      }
      // evitar que la cámara quede justo en la superficie del agua
      if (Math.abs(camara.position.y) < 0.35) camara.position.y = nave.p.y < 0 ? -0.35 : 0.35;
      mira.set(0, -0.5, -14).applyQuaternion(qYaw).add(nave.p);
      camara.lookAt(mira);
      camara.fov += ((62 + Math.min(26, vel * 0.2) + (nave.impulsando ? 6 : 0)) - camara.fov) * k;
      nave.modelo.cupula.visible = true;
    }
    camara.updateProjectionMatrix();
  }

  function medioCamara() {
    const bajo = camara.position.y < 0;
    if (bajo !== est.camBajo) {
      est.camBajo = bajo;
      escena.fog = enLab() ? nieblaLab : bajo ? nieblaAgua : nieblaAire;
      escena.background = bajo ? colorAgua : null;
      mundo.cielo.visible = !bajo && !enLab();
      mundo.agua.material.opacity = bajo ? 0.88 : 0.8;
      document.body.classList.toggle('bajo-agua', bajo);
      $('linea-agua').classList.remove('activo'); void $('linea-agua').offsetWidth; $('linea-agua').classList.add('activo');
    }
  }

  // ---------- HUD
  const radar = $('radar'), rg = radar.getContext('2d');
  const proy = new V3();
  const barras = [0, 1, 2].map(i => $('em-' + i));
  function hud() {
    const vel = nave.v.length() * 3.6;
    $('vel').textContent = Math.round(vel);
    const bajo = nave.p.y < 0;
    $('alt-etq').textContent = bajo ? 'PROF' : 'ALT';
    $('alt').textContent = Math.round(Math.abs(bajo ? nave.p.y : nave.p.y - SM.Nave.P.semiAltura - (enLab() ? SM.Lab.SUELO : 0)));
    if (document.body.classList.contains('piloto')) nivelBurbuja();
    document.body.classList.toggle('nave-agua', bajo);
    barras.forEach((b, i) => { b.style.height = Math.min(100, Math.sqrt(nave.intensidad[i]) * 100) + '%'; }); // escala perceptiva: flotar ≈ 50 %
    $('energia').style.width = (nave.energia * 100) + '%';
    $('estado').textContent = nave.aterrizada ? 'POSADA' : nave.impulsando ? 'IMPULSO' : (nave.sumergida > 0.5 ? 'SUBMARINO' : 'VUELO');
    if (est.modo === 'circuito') {
      $('crono-t').textContent = formatoT(est.crono + est.penal);
      $('crono-a').textContent = `Anillo ${Math.min(est.objetivo + 1, ANILLOS.length)}/${ANILLOS.length}`;
    }
    // radar
    const W = radar.width, Rr = W / 2, esc = Rr / 650;
    rg.clearRect(0, 0, W, W);
    rg.save();
    rg.beginPath(); rg.arc(Rr, Rr, Rr - 2, 0, 6.283); rg.clip();
    rg.fillStyle = 'rgba(4,20,36,0.75)'; rg.fillRect(0, 0, W, W);
    rg.translate(Rr, Rr); rg.rotate(nave.rumbo);
    const M = SM.Mundo.TAM;
    rg.globalAlpha = 0.85;
    if (!enLab()) rg.drawImage(mundo.mapa, (-M / 2 - nave.p.x) * esc, (-M / 2 - nave.p.z) * esc, M * esc, M * esc);
    rg.globalAlpha = 1;
    if (est.modo === 'circuito') {
      ANILLOS.forEach((a, i) => {
        if (a.pasado) return;
        rg.fillStyle = i === est.objetivo ? '#ffb020' : (a.agua ? '#b06bff' : '#7fe3ff');
        rg.beginPath(); rg.arc((a.c.x - nave.p.x) * esc, (a.c.z - nave.p.z) * esc, i === est.objetivo ? 5 : 3, 0, 6.283); rg.fill();
      });
    }
    rg.restore();
    rg.strokeStyle = 'rgba(95,227,255,0.6)'; rg.lineWidth = 2;
    rg.beginPath(); rg.arc(Rr, Rr, Rr - 2, 0, 6.283); rg.stroke();
    rg.beginPath(); rg.arc(Rr, Rr, Rr / 2, 0, 6.283); rg.strokeStyle = 'rgba(95,227,255,0.2)'; rg.stroke();
    rg.fillStyle = '#fff';
    rg.beginPath(); rg.moveTo(Rr, Rr - 7); rg.lineTo(Rr - 5, Rr + 5); rg.lineTo(Rr + 5, Rr + 5); rg.fill();

    // flecha al siguiente anillo
    const fl = $('flecha');
    if (est.modo === 'circuito' && est.objetivo < ANILLOS.length) {
      const a = ANILLOS[est.objetivo];
      proy.copy(a.c).project(camara);
      const detras = proy.z > 1;
      const dentro = !detras && Math.abs(proy.x) < 0.85 && Math.abs(proy.y) < 0.8;
      const dist = Math.round(a.c.distanceTo(nave.p));
      if (dentro) {
        fl.className = 'marca';
        fl.style.left = ((proy.x + 1) / 2 * innerWidth) + 'px';
        fl.style.top = ((1 - proy.y) / 2 * innerHeight) + 'px';
        fl.style.setProperty('--giro', '0deg');
      } else {
        let x = proy.x, y = proy.y;
        if (detras) { x = -x; y = -y; }
        const ang = Math.atan2(-y, x);
        const k = 0.82 / Math.max(Math.abs(Math.cos(ang)), Math.abs(Math.sin(ang)));
        fl.className = 'borde';
        fl.style.left = ((Math.cos(ang) * k + 1) / 2 * innerWidth) + 'px';
        fl.style.top = ((Math.sin(ang) * k + 1) / 2 * innerHeight) + 'px';
        fl.style.setProperty('--giro', ang + 'rad');
      }
      $('flecha-d').textContent = dist + ' m';
    } else fl.className = 'oculta';
  }

  // ---------- Bucle
  const PASO = 1 / 120;
  let acum = 0, ultimo = performance.now(), mediaDt = 1 / 60, tCalidad = 0;
  const entMenu = { mx: 0, mz: 0, sube: 0, giro: 0, impulso: false };

  function cuadro(ahora) {
    requestAnimationFrame(cuadro);
    let dtReal = Math.min(0.1, (ahora - ultimo) / 1000);
    ultimo = ahora;
    mediaDt += (dtReal - mediaDt) * 0.05;
    // calidad automática: si va lento, bajar la resolución
    tCalidad += dtReal;
    if (tCalidad > 3 && mediaDt > 1 / 38 && calidad > 0.8) { calidad = Math.max(0.75, calidad - 0.25); renderer.setPixelRatio(calidad); redimensionar(); tCalidad = 0; }

    let escala = enLab() ? SM.Lab.ajustes.tiempo : 1;
    if (est.lento > 0) { est.lento -= dtReal; escala = 0.3; }
    if (est.sinCambios > 0) est.sinCambios -= dtReal;
    const dt = dtReal * escala;
    est.t += dt;

    const jugando = est.modo === 'libre' || est.modo === 'circuito' || enLab();
    let ent = entMenu;
    if (jugando) {
      ent = SM.Controles.leer();
      if (enLab()) ent = SM.Lab.entrada(Object.assign({}, ent, { estab: est.estab }));
      else if (est.pilotaje === 'piloto') { ent.modo = 'piloto'; ent.estab = est.estab; }
      else { ent.modo = 'arcade'; ent.ajuste = null; ent.apagado = null; }
    }
    if (jugando) {
      if (SM.Controles.tecla('KeyR')) empezar(est.modo);
    }

    acum += dt;
    let n = 0;
    while (acum >= PASO && n < 10) {
      const antes = nave.p.clone();
      nave.paso(PASO, ent, fis());
      acum -= PASO; n++;
      if (est.modo === 'circuito') comprobarAnillo(antes);
    }
    if (n === 10) acum = 0;

    if (est.modo === 'circuito' && !est.corriendo && !nave.aterrizada && est.objetivo === 0 && est.crono === 0) {
      est.corriendo = true;
    }
    if (est.corriendo) est.crono += dt;

    // tutorial contextual en vuelo libre
    if (est.modo === 'libre' && !nave.aterrizada) {
      est.tVuelo += dt;
      if (est.tVuelo > 1) tutorial('mover', tactil ? 'Instructor: el joystick izquierdo te desplaza sin girar. Palanca derecha a los lados: girar.' : 'Instructor: WASD te desplaza sin girar. Q/E o flechas laterales: girar.', 5000);
      if (est.tVuelo > 8 && nave.v.length() > 40) tutorial('frenar', 'Instructor: suelta todos los mandos y el campo de inercia te frena en seco.');
      if (est.tVuelo > 25) tutorial('impulso', tactil ? 'Instructor: mantén IMPULSO para concentrar los tres campos.' : 'Instructor: mantén F para concentrar los tres campos (impulso).');
      if (est.tVuelo > 45) tutorial('bucear', 'Instructor: prueba a meterte en el mar. Sal del agua rápido y hacia arriba para una salida espectacular.', 5500);
    }

    // estelas: espuma al volar rasante, burbujas bajo el agua
    const vel = nave.v.length();
    const altura = nave.p.y - SM.Nave.P.semiAltura;
    if (altura > -0.2 && altura < 4 && vel > 12 && nave.sumergida < 0.5) {
      for (let k = 0; k < 3; k++) emitir(nave.p.x + (Math.random() - 0.5) * 8, 0.2, nave.p.z + (Math.random() - 0.5) * 8, -nave.v.x * 0.15 + (Math.random() - 0.5) * 3, 2 + Math.random() * 4 * (1 - altura / 4), -nave.v.z * 0.15 + (Math.random() - 0.5) * 3, 0.8, 0);
    }
    if (nave.sumergida > 0.9 && Math.random() < 0.4 + vel / 30) {
      emitir(nave.p.x + (Math.random() - 0.5) * 8, nave.p.y - 0.5, nave.p.z + (Math.random() - 0.5) * 8, 0, 1, 0, 3, 1);
    }

    if (enLab()) { SM.Lab.comprobar(nave, dt, aviso); SM.Lab.actualizarFlechas(nave); }
    procesarEventos();
    actualizarParticulas(dt);
    nave.sincronizar(est.t);
    actualizarCamara(dtReal);
    medioCamara();
    mundo.animar(est.t, camara);
    pulsarAnillo(est.t);
    hud();
    const it = (nave.intensidad[0] + nave.intensidad[1] + nave.intensidad[2]) / 3;
    SM.Audio.actualizar(it, vel, camara.position.y < 0 ? 1 : 0, nave.impulsando);
    if (nave.impulsando && !est.impulsoSonando) SM.Audio.golpe('impulso', 1.2);
    est.impulsoSonando = nave.impulsando;
    renderer.render(escena, camara);
  }

  const rel = new V3();
  function comprobarAnillo(antes) {
    if (est.objetivo >= ANILLOS.length) return;
    const a = ANILLOS[est.objetivo];
    const d0 = rel.copy(antes).sub(a.c).dot(a.n);
    rel.copy(nave.p).sub(a.c);
    const d1 = rel.dot(a.n);
    const lateral = rel.addScaledVector(a.n, -d1).length();
    if ((d0 < 0 && d1 >= 0 && lateral < a.r + 1.2) || nave.p.distanceTo(a.c) < a.r * 0.6) {
      a.pasado = true;
      est.objetivo++;
      SM.Audio.golpe('anillo');
      vibrar(25);
      if (est.objetivo >= ANILLOS.length) terminarCircuito();
      else {
        const sig = ANILLOS[est.objetivo];
        if (sig.agua && !a.agua) aviso('Siguiente anillo bajo el agua: ¡sumérgete!', 2200, 'radio');
        else if (est.objetivo === 7) aviso('Sube al cráter del volcán', 2200, 'radio');
      }
      pintarAnillos();
    }
  }
  function pulsarAnillo(t) {
    if (est.modo !== 'circuito' || est.objetivo >= ANILLOS.length) return;
    const s = 1 + Math.sin(t * 5) * 0.04;
    ANILLOS[est.objetivo].malla.scale.setScalar(s);
  }

  // ---------- Botones
  // Indicador de equilibrio (nivel de burbuja en el triángulo de emisores)
  const nivel = $('nivel'), ng = nivel.getContext('2d');
  const upLocal = new V3(), qInv = new THREE.Quaternion();
  function nivelBurbuja() {
    const W = nivel.width, c = W / 2, r = W * 0.4;
    ng.clearRect(0, 0, W, W);
    const pA = [c, c - r], pB = [c - r * 0.866, c + r / 2], pC = [c + r * 0.866, c + r / 2];
    ng.strokeStyle = 'rgba(95,227,255,0.7)'; ng.lineWidth = 2;
    ng.beginPath(); ng.moveTo(...pA); ng.lineTo(...pB); ng.lineTo(...pC); ng.closePath(); ng.stroke();
    ng.beginPath(); ng.arc(c, c, r * 0.22, 0, 6.283); ng.strokeStyle = 'rgba(95,227,255,0.35)'; ng.stroke();
    [['#ff4d5e', pA], ['#38e07b', pB], ['#ffd23f', pC]].forEach(([col, p]) => { ng.fillStyle = col; ng.beginPath(); ng.arc(p[0], p[1], 4, 0, 6.283); ng.fill(); });
    // la burbuja va hacia el lado más alto de la nave
    upLocal.set(0, 1, 0).applyQuaternion(qInv.copy(nave.q).invert());
    let bx = upLocal.x, bz = upLocal.z;
    const m = Math.hypot(bx, bz), k = Math.min(1, m / 0.6);
    if (m > 1e-4) { bx = bx / m * k; bz = bz / m * k; }
    const incl = Math.acos(Math.max(-1, Math.min(1, upLocal.y))) * 57.3;
    ng.fillStyle = incl > 40 ? '#ff6b6b' : incl > 15 ? '#ffd23f' : '#bff4ff';
    ng.beginPath(); ng.arc(c + bx * r * 0.9, c + bz * r * 0.9, 6, 0, 6.283); ng.fill();
    ng.fillStyle = '#9fd8ea'; ng.font = '600 11px Rajdhani, sans-serif'; ng.textAlign = 'center';
    ng.fillText(Math.round(incl) + '°', c, W - 2);
    // punto del triángulo de potencia
    const tri = SM.Controles.tri;
    const px = c + tri.x * r * 0.95, py = c + tri.y * r * 0.95;
    ng.strokeStyle = tri.activo ? '#ffffff' : 'rgba(255,255,255,0.45)'; ng.lineWidth = tri.activo ? 3 : 2;
    ng.beginPath(); ng.arc(px, py, tri.activo ? 13 : 10, 0, 6.283); ng.stroke();
    if (tri.activo) { ng.beginPath(); ng.moveTo(c, c); ng.lineTo(px, py); ng.stroke(); }
  }

  SM.Controles.iniciar();
  document.querySelectorAll('[data-pilotaje]').forEach(b => b.onclick = () => { est.pilotaje = b.dataset.pilotaje; guardarAjustes(); pintarPilotaje(); });
  const ESTABS = ['completo', 'parcial', 'apagado'];
  function cambiarEstab() {
    est.estab = ESTABS[(ESTABS.indexOf(est.estab) + 1) % 3];
    if (enLab()) { SM.Lab.ajustes.estab = est.estab; document.querySelectorAll('[data-lab-estab]').forEach(b => b.classList.toggle('sel', b.dataset.labEstab === est.estab)); }
    guardarAjustes(); pintarPilotaje();
    aviso('Estabilizador: ' + est.estab, 1500);
  }
  $('btn-estab').onclick = cambiarEstab;
  $('btn-lab').onclick = () => empezar('lab');
  document.querySelectorAll('[data-lab-estab]').forEach(b => b.addEventListener('click', () => { est.estab = b.dataset.labEstab; guardarAjustes(); pintarPilotaje(); }));
  $('lab-reiniciar').onclick = () => { const i = SM.Lab.inicio(); nave.colocar(i.x, i.y, i.z, 0); };
  $('btn-circuito').onclick = () => empezar('circuito');
  $('btn-libre').onclick = () => empezar('libre');
  $('btn-repetir').onclick = () => empezar('circuito');
  $('btn-res-menu').onclick = irAlMenu;
  $('btn-pausa').onclick = irAlMenu;
  $('btn-camara').onclick = () => { est.camara = est.camara === 'tercera' ? 'primera' : 'tercera'; };
  $('btn-sonido').onclick = () => { SM.Audio.activo = !SM.Audio.activo; $('btn-sonido').classList.toggle('off', !SM.Audio.activo); if (!SM.Audio.activo) callar(); };
  addEventListener('keydown', e => {
    if (e.code === 'KeyX' && (est.pilotaje === 'piloto' || enLab()) && est.modo !== 'menu') cambiarEstab();
    if (e.code === 'KeyV') est.camara = est.camara === 'tercera' ? 'primera' : 'tercera';
    if (e.code === 'Escape' && est.modo !== 'menu') irAlMenu();
  });

  SM.Lab.ajustes.estab = est.estab;
  irAlMenu();
  $('cargando').hidden = true;
  requestAnimationFrame(cuadro);

  // Para pruebas automáticas
  SM.debug = { nave, est, ANILLOS, empezar, camara, MEDALLAS, longitud };
})();
