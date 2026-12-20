// © 2026 Emilio · Sport Model: The Unknown — versión 0.2
// Gravity Lab: hangar de pruebas sin tiempo ni puntuación. El jugador puede
// manejar cada emisor a mano, ver las fuerzas en 3D y descubrir conceptos de
// física con cinco experimentos guiados que se guardan en el diario del piloto.
(function () {
  'use strict';
  const SM = window.SM;
  const V3 = THREE.Vector3;
  const $ = id => document.getElementById(id);

  const SUELO = 30, MEDIO = 140, ALTO = 120;
  const mundoLab = {
    alturaSuelo: () => SUELO,
    normalSuelo: (x, z, o) => o.set(0, 1, 0),
    limites: { cx: 0, cz: 0, r: MEDIO - 8, techo: SUELO + ALTO - 6 }
  };

  // Estado de los mandos manuales
  const ajustes = {
    control: 'asistido',            // asistido | manual
    em: [0, 1, 2].map(() => ({ int: 0, tf: 0, tl: 0, on: true })),
    respuesta: 0.07, estab: 'completo', inercia: true, tiempo: 1
  };

  // Cada experimento guiado: pasos cortos, cómo se prepara la nave y solo los mandos que hacen falta.
  const EXPERIMENTOS = [
    { id: 'momento', titulo: 'Sube solo el emisor A', pista: 'En Manual, pon A un poco más fuerte que B y C (por ejemplo 35 % frente a 25 %).',
      pasos: ['Pulsa «Preparar la nave»: los tres emisores empujan igual y el estabilizador se apaga.', 'Sube el emisor A hasta un 35 % o más.', 'Mira cómo se levanta el morro.'],
      preparar: { control: 'manual', int: [27, 27, 27], estab: 'apagado', inercia: true },
      controles: ['intA'],
      descubre: 'Momento: una fuerza aplicada lejos del centro no solo empuja, también hace girar. Por eso el morro sube.' },
    { id: 'neta', titulo: 'Inclina los tres campos igual', pista: 'En Manual, da la misma inclinación lateral o hacia delante a A, B y C. Usa "Igualar".',
      pasos: ['Pulsa «Preparar la nave».', 'Mueve «Inclinar los tres» hacia un lado, más de 10°.', 'La nave se desliza sin girar.'],
      preparar: { control: 'manual', int: [27, 27, 27], estab: 'completo', inercia: true },
      controles: ['incl3', 'fuerza3'],
      descubre: 'Fuerza neta: si los tres campos empujan igual hacia un lado, sus fuerzas se suman y la nave se desplaza sin girar.' },
    { id: 'equilibrio', titulo: 'Quédate suspendido inclinado unos 30°', pista: 'Apaga el estabilizador y descompensa un emisor hasta que la nave se quede quieta e inclinada.',
      pasos: ['Pulsa «Preparar la nave»: el estabilizador se apaga y el tiempo va lento.', 'Despega con la palanca derecha hacia arriba.', 'Arrastra el triángulo hacia una esquina hasta que el nivel marque unos 30° (amarillo).', 'Aguanta quieto 3 segundos.'],
      preparar: { control: 'asistido', estab: 'apagado', inercia: true, tiempo: 0.25 },
      controles: ['tiempo', 'estab'],
      descubre: 'Equilibrio: cuando todas las fuerzas y giros se compensan, la nave se queda quieta aunque esté inclinada.' },
    { id: 'inercia', titulo: 'Quita el campo de inercia y déjate llevar', pista: 'Desactiva "Campo de inercia". En Manual, inclina los campos para moverte y luego vuelve a ponerlos rectos.',
      pasos: ['Pulsa «Preparar la nave»: el campo de inercia se apaga.', 'Inclina los tres para coger velocidad.', 'Pulsa «Poner rectos» y mira: la nave sigue moviéndose sola.'],
      preparar: { control: 'manual', int: [27, 27, 27], estab: 'completo', inercia: false },
      controles: ['incl3', 'rectos'],
      descubre: 'Inercia: si nada la frena, la nave sigue moviéndose a la misma velocidad. Hace falta una fuerza para parar.' },
    { id: 'rotacion', titulo: 'Haz girar la nave 360° sobre sí misma', pista: 'Con la palanca derecha a un lado, o en Manual inclinando cada campo en un sentido distinto.',
      pasos: ['Pulsa «Preparar la nave».', 'Despega con la palanca derecha hacia arriba.', 'Lleva la palanca derecha a un lado y mantenla hasta dar una vuelta completa.'],
      preparar: { control: 'asistido', estab: 'completo', inercia: true },
      controles: [],
      descubre: 'Rotación: las fuerzas que empujan en sentidos opuestos alrededor del centro hacen girar la nave sin desplazarla.' }
  ];
  let diario = [];
  try { diario = JSON.parse(localStorage.getItem('sportmodel-diario') || '[]'); } catch (e) { diario = []; }
  const progreso = { activo: 0, t: 0, giro: 0, listo: false };

  let grupo = null, flechas = [], flechaNeta, flechaPeso;
  const COLORES = [0xff4d5e, 0x38e07b, 0xffd23f];

  function texturaRejilla() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#0a1d2c'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(95,227,255,0.55)'; g.lineWidth = 2; g.strokeRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(95,227,255,0.18)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 128); g.moveTo(0, 64); g.lineTo(128, 64); g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  function crear(escena) {
    grupo = new THREE.Group();
    const tx = texturaRejilla();
    const suelo = tx.clone(); suelo.needsUpdate = true; suelo.repeat.set(28, 28);
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(MEDIO * 2, MEDIO * 2), new THREE.MeshLambertMaterial({ map: suelo }));
    piso.rotation.x = -Math.PI / 2; piso.position.y = SUELO;
    grupo.add(piso);
    const pared = tx.clone(); pared.needsUpdate = true; pared.repeat.set(28, 12);
    const matPared = new THREE.MeshLambertMaterial({ map: pared, side: THREE.BackSide });
    const caja = new THREE.Mesh(new THREE.BoxGeometry(MEDIO * 2, ALTO, MEDIO * 2), matPared);
    caja.position.y = SUELO + ALTO / 2 + 0.05;
    grupo.add(caja);
    // focos del techo y anillo central de referencia
    for (let i = -2; i <= 2; i++) {
      const tira = new THREE.Mesh(new THREE.BoxGeometry(MEDIO * 1.6, 0.6, 1.4), new THREE.MeshBasicMaterial({ color: 0xcff6ff }));
      tira.position.set(0, SUELO + ALTO - 1, i * 50);
      grupo.add(tira);
    }
    const marca = new THREE.Mesh(new THREE.RingGeometry(12, 13, 64), new THREE.MeshBasicMaterial({ color: 0xffb020, side: THREE.DoubleSide }));
    marca.rotation.x = -Math.PI / 2; marca.position.y = SUELO + 0.05;
    grupo.add(marca);
    // columnas de altura cada 10 m
    for (let k = 0; k < 4; k++) {
      const col = new THREE.Group();
      for (let h = 10; h < ALTO; h += 10) {
        const r = new THREE.Mesh(new THREE.BoxGeometry(3, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: h % 50 ? 0x2c6f86 : 0x5fe3ff }));
        r.position.y = SUELO + h;
        col.add(r);
      }
      col.position.set(k % 2 ? MEDIO - 1 : -MEDIO + 1, 0, k < 2 ? -40 : 40);
      grupo.add(col);
    }
    // flechas de fuerza: una por emisor, la resultante y el peso
    flechas = COLORES.map(c => new THREE.ArrowHelper(new V3(0, 1, 0), new V3(), 1, c, 1.2, 0.8));
    flechas.forEach(f => grupo.add(f));
    flechaNeta = new THREE.ArrowHelper(new V3(0, 1, 0), new V3(), 1, 0xffffff, 1.6, 1);
    flechaPeso = new THREE.ArrowHelper(new V3(0, -1, 0), new V3(), 1, 0xb06bff, 1.6, 1);
    grupo.add(flechaNeta); grupo.add(flechaPeso);
    [...flechas, flechaNeta, flechaPeso].forEach(f => { f.line.material.depthTest = false; f.cone.material.depthTest = false; f.renderOrder = 5; f.line.renderOrder = 5; f.cone.renderOrder = 5; });
    grupo.visible = false;
    escena.add(grupo);
    construirPanel();
  }

  // ---------- Panel HTML
  function construirPanel() {
    const filas = ['A', 'B', 'C'].map((n, i) => `
      <div class="lab-em em-${n.toLowerCase()}">
        <div class="lab-em-cab"><b>${n}</b><label><input type="checkbox" id="lab-on-${i}" checked> encendido</label></div>
        <label>Intensidad <span id="lab-iv-${i}">0 %</span><input type="range" id="lab-int-${i}" min="0" max="110" value="0"></label>
        <label>Adelante / atrás <span id="lab-fv-${i}">0°</span><input type="range" id="lab-tf-${i}" min="-45" max="45" value="0"></label>
        <label>Izquierda / derecha <span id="lab-lv-${i}">0°</span><input type="range" id="lab-tl-${i}" min="-45" max="45" value="0"></label>
      </div>`).join('');
    $('lab-emisores').innerHTML = filas + '<button class="btn-mini" id="lab-igualar">Igualar B y C a A</button><button class="btn-mini" id="lab-flotar">Los tres al 25 % (flotar)</button>';
    sync = () => {
      ajustes.em.forEach((e, i) => {
        e.int = +$('lab-int-' + i).value / 100;
        e.tf = +$('lab-tf-' + i).value * Math.PI / 180;
        e.tl = +$('lab-tl-' + i).value * Math.PI / 180;
        e.on = $('lab-on-' + i).checked;
        $('lab-iv-' + i).textContent = $('lab-int-' + i).value + ' %';
        $('lab-fv-' + i).textContent = $('lab-tf-' + i).value + '°';
        $('lab-lv-' + i).textContent = $('lab-tl-' + i).value + '°';
      });
      ajustes.respuesta = +$('lab-resp').value / 100;
      $('lab-resp-v').textContent = ajustes.respuesta.toFixed(2) + ' s';
      ajustes.inercia = $('lab-inercia').checked;
    };
    $('lab-panel').addEventListener('input', sync);
    $('lab-panel').addEventListener('change', sync);
    $('lab-igualar').onclick = () => {
      for (const k of ['int', 'tf', 'tl']) { $(`lab-${k}-1`).value = $(`lab-${k}-0`).value; $(`lab-${k}-2`).value = $(`lab-${k}-0`).value; }
      sync();
    };
    $('lab-flotar').onclick = () => {
      [0, 1, 2].forEach(i => { $('lab-int-' + i).value = 25; $('lab-tf-' + i).value = 0; $('lab-tl-' + i).value = 0; $('lab-on-' + i).checked = true; });
      sync();
    };
    document.querySelectorAll('[data-lab-control]').forEach(b => b.onclick = () => {
      ajustes.control = b.dataset.labControl;
      if (ajustes.control === 'manual') {
        // empezar desde lo que hacían los emisores
        const n = SM.debug.nave;
        [0, 1, 2].forEach(i => { $('lab-int-' + i).value = Math.round(Math.min(1.1, n.intensidad[i]) * 100); $('lab-tf-' + i).value = 0; $('lab-tl-' + i).value = 0; });
        sync();
      }
      pintarPanel();
    });
    document.querySelectorAll('[data-lab-estab]').forEach(b => b.onclick = () => { ajustes.estab = b.dataset.labEstab; pintarPanel(); });
    document.querySelectorAll('[data-lab-tiempo]').forEach(b => b.onclick = () => { ajustes.tiempo = +b.dataset.labTiempo; pintarPanel(); });
    $('lab-plegar').onclick = () => { document.body.classList.toggle('lab-plegado'); };
    // Avanzado: panel completo, y la nave se congela para tocar con calma (se puede poner en Normal)
    $('lab-modo').onclick = () => {
      const avz = document.body.classList.toggle('lab-avz');
      $('lab-modo').textContent = avz ? 'Guiado' : 'Avanzado';
      ajustes.tiempo = avz ? 0 : 1;
      document.body.classList.remove('lab-plegado');
      pintarPanel();
    };
    $('guia-ant').onclick = () => elegirExp(progreso.activo - 1);
    $('guia-sig').onclick = () => elegirExp(progreso.activo + 1);
    $('guia-preparar').onclick = () => {
      const ex = EXPERIMENTOS[progreso.activo < 0 ? 0 : progreso.activo];
      if (progreso.activo < 0) progreso.activo = 0;
      fijar(ex.preparar);
      $('lab-reiniciar').click();
      progreso.t = 0; progreso.giro = 0; progreso.listo = true; progreso.hecho = false;
      pintarPanel();
    };
    sync();
    pintarPanel();
  }

  // ---------- Modo guiado
  let sync = () => {};
  function fijar(cfg) {
    const ctl = cfg.control || 'asistido';
    ajustes.control = ctl;
    [0, 1, 2].forEach(i => {
      $('lab-int-' + i).value = cfg.int ? cfg.int[i] : 0;
      $('lab-tf-' + i).value = 0; $('lab-tl-' + i).value = 0; $('lab-on-' + i).checked = true;
    });
    $('lab-inercia').checked = cfg.inercia !== false;
    ajustes.estab = cfg.estab || 'completo';
    ajustes.tiempo = cfg.tiempo || 1;
    sync();
  }
  function controlGuia(tipo) {
    const d = document.createElement('div'); d.className = 'gc';
    const rango = (txt, min, max, val, uni, alCambiar) => {
      d.innerHTML = `<label><span>${txt}</span><b>${val}${uni}</b></label><input type="range" min="${min}" max="${max}" value="${val}">`;
      const r = d.querySelector('input'), v = d.querySelector('b');
      r.oninput = () => { v.textContent = r.value + uni; alCambiar(+r.value); sync(); };
    };
    const seg = (txt, attr, opciones, actual, alElegir) => {
      d.innerHTML = `<label><span>${txt}</span></label><div class="seg">${opciones.map(([v, n]) => `<button data-${attr}="${v}" class="${String(v) === String(actual) ? 'sel' : ''}">${n}</button>`).join('')}</div>`;
      d.querySelectorAll('button').forEach(b => b.onclick = () => { d.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); alElegir(b.dataset[attr.replace(/-./g, m => m[1].toUpperCase())]); });
    };
    switch (tipo) {
      case 'intA': rango('Emisor A', 0, 60, $('lab-int-0').value, ' %', v => { $('lab-int-0').value = v; }); break;
      case 'fuerza3': rango('Fuerza de los tres', 0, 60, $('lab-int-0').value, ' %', v => { [0, 1, 2].forEach(i => { $('lab-int-' + i).value = v; }); }); break;
      case 'incl3': rango('Inclinar los tres (atrás ◀ ▶ adelante)', -30, 30, $('lab-tf-0').value, '°', v => { [0, 1, 2].forEach(i => { $('lab-tf-' + i).value = v; }); }); break;
      case 'rectos': d.innerHTML = '<button class="btn-guia">Poner los tres rectos</button>';
        d.querySelector('button').onclick = () => {
          [0, 1, 2].forEach(i => { $('lab-tf-' + i).value = 0; $('lab-tl-' + i).value = 0; }); sync();
          const r = $('guia-controles').querySelector('input[type=range]'); if (r) { r.value = 0; r.oninput(); }
        }; break;
      case 'tiempo': seg('Tiempo', 'g-tiempo', [[1, 'Normal'], [0.25, 'Lento']], ajustes.tiempo, v => { ajustes.tiempo = +v; }); break;
      case 'estab': seg('Estabilizador', 'g-estab', [['completo', 'Completo'], ['apagado', 'Apagado']], ajustes.estab, v => { ajustes.estab = v; }); break;
    }
    return d;
  }
  function pintarGuia() {
    const i = progreso.activo < 0 ? EXPERIMENTOS.length - 1 : progreso.activo;
    const ex = EXPERIMENTOS[i];
    $('guia-num').textContent = `Experimento ${i + 1} de ${EXPERIMENTOS.length}` + (diario.includes(ex.id) ? ' · ✓ hecho' : '');
    $('guia-tit').textContent = ex.titulo;
    $('guia-pasos').innerHTML = ex.pasos.map(p => `<li>${p}</li>`).join('');
    $('guia-preparar').textContent = progreso.listo ? 'Empezar de nuevo' : 'Preparar la nave';
    const gc = $('guia-controles'); gc.innerHTML = '';
    if (progreso.listo) ex.controles.forEach(t => gc.appendChild(controlGuia(t)));
    if (progreso.listo && !ex.controles.length) gc.innerHTML = '<p class="gc-hecho">Usa las palancas de la pantalla.</p>';
  }
  function elegirExp(i) {
    progreso.activo = (i + EXPERIMENTOS.length) % EXPERIMENTOS.length;
    progreso.t = 0; progreso.giro = 0; progreso.listo = false; progreso.hecho = false;
    pintarPanel();
  }

  function pintarPanel() {
    document.querySelectorAll('[data-lab-control]').forEach(b => b.classList.toggle('sel', b.dataset.labControl === ajustes.control));
    document.querySelectorAll('[data-lab-estab]').forEach(b => b.classList.toggle('sel', b.dataset.labEstab === ajustes.estab));
    document.querySelectorAll('[data-lab-tiempo]').forEach(b => b.classList.toggle('sel', +b.dataset.labTiempo === ajustes.tiempo));
    $('lab-emisores').hidden = ajustes.control !== 'manual';
    document.body.classList.toggle('lab-manual', ajustes.control === 'manual');
    const ex = EXPERIMENTOS[progreso.activo];
    $('lab-exp').innerHTML = EXPERIMENTOS.map((e, i) =>
      `<button class="lab-exp-item${i === progreso.activo ? ' sel' : ''}${diario.includes(e.id) ? ' hecho' : ''}" data-exp="${i}">${diario.includes(e.id) ? '✓ ' : ''}${e.titulo}</button>`).join('');
    $('lab-pista').textContent = ex ? ex.pista : '';
    $('lab-diario').textContent = `Diario del piloto: ${diario.length}/${EXPERIMENTOS.length} descubrimientos`;
    document.querySelectorAll('[data-exp]').forEach(b => b.onclick = () => elegirExp(+b.dataset.exp));
    pintarGuia();
  }

  // ---------- Entradas para la física
  function entrada(entJugador) {
    const e = Object.assign({}, entJugador);
    e.estab = ajustes.estab;
    e.inercia = ajustes.inercia;
    e.respuesta = ajustes.respuesta;
    e.apagado = ajustes.em.map(x => !x.on);
    if (ajustes.control === 'manual') {
      e.modo = 'manual';
      e.manual = ajustes.em;
    } else if (!e.modo || e.modo === 'arcade') e.modo = 'piloto';
    return e;
  }

  // ---------- Experimentos
  const tmp = new V3(), tmp2 = new V3();
  function comprobar(nave, dt, aviso) {
    const ex = EXPERIMENTOS[progreso.activo];
    if (!ex || progreso.hecho) return;
    const fw = tmp.set(0, 0, -1).applyQuaternion(nave.q);
    const up = tmp2.set(0, 1, 0).applyQuaternion(nave.q);
    const incl = Math.acos(Math.min(1, up.y)) * 180 / Math.PI;
    const vh = Math.hypot(nave.v.x, nave.v.z);
    const wy = nave.w.dot(up);
    const I = nave.intensidad, em = ajustes.em;
    let ok = false;
    switch (ex.id) {
      case 'momento': ok = fw.y > 0.25 && I[0] > I[1] + 0.04 && I[0] > I[2] + 0.04; break;
      case 'neta': {
        const igual = Math.abs(em[0].tf - em[1].tf) + Math.abs(em[0].tf - em[2].tf) + Math.abs(em[0].tl - em[1].tl) + Math.abs(em[0].tl - em[2].tl) < 0.1;
        const incl3 = Math.abs(em[0].tf) + Math.abs(em[0].tl) > 0.17;
        ok = ajustes.control === 'manual' && igual && incl3 && vh > 4 && Math.abs(wy) < 0.25;
        break;
      }
      case 'equilibrio':
        progreso.t = (incl > 20 && incl < 40 && nave.v.length() < 1.5 && !nave.enSuelo) ? progreso.t + dt : 0;
        ok = progreso.t > 3; break;
      case 'inercia': {
        const rectos = em.every(x => Math.abs(x.tf) < 0.02 && Math.abs(x.tl) < 0.02);
        progreso.t = (!ajustes.inercia && ajustes.control === 'manual' && rectos && vh > 4) ? progreso.t + dt : 0;
        ok = progreso.t > 2; break;
      }
      case 'rotacion':
        progreso.giro = Math.abs(wy) > 0.3 ? progreso.giro + wy * dt : 0;
        ok = Math.abs(progreso.giro) > Math.PI * 2; break;
    }
    if (ok) {
      if (!diario.includes(ex.id)) {
        diario.push(ex.id);
        try { localStorage.setItem('sportmodel-diario', JSON.stringify(diario)); } catch (e) { /* sin almacenamiento */ }
      }
      aviso(ex.descubre, 7000, 'descubre');
      SM.Audio.golpe('meta');
      progreso.t = 0; progreso.giro = 0; progreso.hecho = true;
      pintarPanel();
      $('guia-controles').insertAdjacentHTML('afterbegin', '<p class="gc-hecho">✓ ¡Conseguido! Pulsa ▶ para el siguiente.</p>');
    }
  }

  // ---------- Flechas de fuerza
  const pos = new V3(), dir = new V3(), neta = new V3();
  function actualizarFlechas(nave) {
    const ver = !document.body.classList.contains('cabina');
    [...flechas, flechaNeta, flechaPeso].forEach(f => { f.visible = ver; });
    if (!ver) return;
    neta.set(0, 0, 0);
    nave.fuerzas.forEach((f, i) => {
      pos.copy(SM.Nave.POS_EMISORES[i]).setY(-0.9).applyQuaternion(nave.q).add(nave.p);
      dir.copy(f).applyQuaternion(nave.q);
      neta.add(dir);
      const L = dir.length();
      flechas[i].position.copy(pos);
      flechas[i].visible = L > 0.05;
      if (L > 0.05) { flechas[i].setDirection(dir.divideScalar(L)); flechas[i].setLength(L * 0.9 + 0.5, 1.2, 0.8); }
    });
    neta.y -= SM.Nave.P.g;
    const Ln = neta.length();
    flechaNeta.position.copy(nave.p).y += 1.6;
    flechaNeta.visible = Ln > 0.3;
    if (Ln > 0.3) { flechaNeta.setDirection(neta.divideScalar(Ln)); flechaNeta.setLength(Ln * 1.2 + 1, 1.6, 1); }
    flechaPeso.position.copy(nave.p);
    flechaPeso.setLength(SM.Nave.P.g * 0.9, 1.4, 1);
  }

  SM.Lab = {
    mundo: mundoLab, ajustes, SUELO,
    crear,
    activar(on) {
      if (grupo) grupo.visible = on;
      document.body.classList.toggle('en-lab', on);
      if (on) {
        document.body.classList.remove('lab-avz'); $('lab-modo').textContent = 'Avanzado';
        ajustes.tiempo = 1; progreso.listo = false; progreso.hecho = false;
        pintarPanel();
      }
    },
    entrada, comprobar, actualizarFlechas,
    inicio() { return { x: 0, y: SUELO + SM.Nave.P.semiAltura + 0.05, z: 30 }; }
  };
})();
