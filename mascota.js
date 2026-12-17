// © 2026 Emilio · El Cascarrabias. Todos los derechos reservados. Prohibido su uso comercial.
// Mascota 3D: micrófono naranja con ojos grandes y cascos
window.Mascota = (function () {
  const T = THREE;
  let renderer, scene, camera, root, body, eyes = [], pupils = [], lids = [], canvas;
  let estado = 'idle', t0 = 0, mirar = { x: 0, y: 0 }, nivel = 0, parpadeo = 3;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function mat(c, r = 0.45, m = 0.05) { return new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }); }

  function rejilla() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d'); g.fillStyle = '#1b1d22'; g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#3a3e47';
    for (let y = 4; y < 128; y += 8) for (let x = (y / 8) % 2 ? 4 : 8; x < 256; x += 8) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
    const tx = new T.CanvasTexture(c); tx.wrapS = T.RepeatWrapping; tx.repeat.set(2, 1); return tx;
  }

  function construir() {
    root = new T.Group(); scene.add(root);
    body = new T.Group(); body.position.y = 1.2; root.add(body);
    const naranja = mat(0xf2692a, 0.35), oscuro = mat(0x2a3440, 0.5), negro = mat(0x15171b, 0.6), gris = mat(0x6b7480, 0.3, 0.6);

    // cuerpo
    const cap = new T.Mesh(new T.CapsuleGeometry(1, 1.5, 12, 32), naranja); body.add(cap);
    // visera de la cara
    const cara = new T.Mesh(new T.SphereGeometry(1.0, 48, 32, Math.PI * 0.1, Math.PI * 0.8, Math.PI * 0.12, Math.PI * 0.3), oscuro);
    cara.scale.set(1.03, 1.05, 1.03); cara.position.y = 0.72; body.add(cara);
    // ojos
    for (const s of [-1, 1]) {
      const e = new T.Group(); e.position.set(0.36 * s, 0.98, 0.78); body.add(e);
      const blanco = new T.Mesh(new T.SphereGeometry(0.34, 32, 24), mat(0xf7f4ee, 0.25)); blanco.scale.z = 0.7; e.add(blanco);
      const iris = new T.Mesh(new T.SphereGeometry(0.15, 24, 16), mat(0x5a3418, 0.3)); iris.position.z = 0.2; iris.scale.z = 0.5; e.add(iris);
      const pup = new T.Mesh(new T.SphereGeometry(0.08, 16, 12), negro); pup.position.z = 0.07; iris.add(pup);
      const brillo = new T.Mesh(new T.SphereGeometry(0.035, 8, 8), new T.MeshBasicMaterial({ color: 0xffffff })); brillo.position.set(0.05, 0.06, 0.1); iris.add(brillo);
      const lid = new T.Mesh(new T.SphereGeometry(0.36, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), naranja); lid.scale.set(1, 1, 0.75); lid.rotation.x = -1.9; e.add(lid);
      eyes.push(e); pupils.push(iris); lids.push(lid);
    }
    // rejilla
    const rej = new T.Mesh(new T.CylinderGeometry(1.015, 1.015, 0.95, 48, 1, true, -Math.PI * 0.45, Math.PI * 0.9), new T.MeshStandardMaterial({ map: rejilla(), roughness: 0.8 }));
    rej.position.y = 0.05; rej.rotation.y = 0; body.add(rej);
    // ranuras
    for (let i = 0; i < 5; i++) { const r = new T.Mesh(new T.BoxGeometry(0.035, 0.32, 0.05), negro); r.position.set(0.25 + i * 0.075, -0.72, 0.93 - i * 0.02); r.rotation.y = 0.3; body.add(r); }
    // cascos
    for (const s of [-1, 1]) {
      const c = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.22, 32), negro); c.rotation.z = Math.PI / 2; c.position.set(1.08 * s, 0.75, 0); body.add(c);
      const a = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.05, 32), gris); a.rotation.z = Math.PI / 2; a.position.set(1.2 * s, 0.75, 0); body.add(a);
    }
    const banda = new T.Mesh(new T.TorusGeometry(1.12, 0.06, 12, 48, Math.PI), negro); banda.position.set(0, 0.75, -0.25); banda.rotation.x = -0.25; body.add(banda);
    // cuello y pie
    const cuello = new T.Mesh(new T.CylinderGeometry(0.22, 0.28, 0.5, 24), naranja); cuello.position.y = -1.95; body.add(cuello);
    const palo = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 1.3, 16), gris); palo.position.y = -0.1; root.add(palo);
    const base = new T.Mesh(new T.CylinderGeometry(0.9, 1, 0.18, 48), mat(0x3b434d, 0.4, 0.4)); base.position.y = -0.8; root.add(base);
    const cable = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(0.1, -0.2, 0.15), new T.Vector3(0.4, -0.5, 0.5), new T.Vector3(0.1, -0.85, 1.0), new T.Vector3(-0.9, -0.88, 0.8), new T.Vector3(-1.6, -0.88, 0.2)
    ]), 40, 0.03, 8), negro); root.add(cable);
    const sombra = new T.Mesh(new T.CircleGeometry(1.6, 48), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 }));
    sombra.rotation.x = -Math.PI / 2; sombra.position.y = -0.9; root.add(sombra);
    root.position.y = -0.3;
  }

  function iniciar(cv) {
    canvas = cv;
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch (e) { cv.replaceWith(Object.assign(document.createElement('div'), { className: 'sin3d', textContent: '🎤' })); return false; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(32, 1, 0.1, 50); camera.position.set(0, 1.0, 9.5); camera.lookAt(0, 0.9, 0);
    scene.add(new T.HemisphereLight(0xcff6ff, 0x1b3d44, 0.9));
    const d = new T.DirectionalLight(0xffffff, 1.1); d.position.set(3, 5, 6); scene.add(d);
    const r = new T.DirectionalLight(0x7fe3ff, 0.6); r.position.set(-5, 2, -3); scene.add(r);
    construir();
    const ro = new ResizeObserver(tam); ro.observe(canvas); tam();
    addEventListener('pointermove', e => { mirar.x = (e.clientX / innerWidth - 0.5) * 2; mirar.y = (e.clientY / innerHeight - 0.3) * 2; });
    requestAnimationFrame(bucle);
    return true;
  }
  function tam() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.z = w / h < 0.8 ? 12.5 : 9.5; camera.updateProjectionMatrix();
  }

  let last = 0;
  function bucle(ms) {
    requestAnimationFrame(bucle);
    if (document.hidden) return;
    const t = ms / 1000, dt = Math.min(0.05, t - last); last = t;
    const k = t - t0;
    let ry = Math.sin(t * 0.6) * 0.25, rz = 0, y = 0, sx = 1, sy = 1, ojoAb = 1, pupS = 1;
    if (reduce) ry = 0;
    if (estado === 'idle') { y = Math.sin(t * 2) * 0.06; }
    else if (estado === 'sortear') { ry = k * 14 * Math.max(0, 1 - k / 1.4); y = Math.abs(Math.sin(k * 7)) * 0.4 * Math.max(0, 1 - k / 1.4); if (k > 1.6) estado = 'idle'; }
    else if (estado === 'escuchar') { ry = mirar.x * 0.15; rz = 0; y = 0; sy = 1 + nivel * 0.15; sx = 1 - nivel * 0.05; pupS = 1.3; ojoAb = 1; }
    else if (estado === 'feliz') { y = Math.abs(Math.sin(k * 8)) * 0.6; sy = 1 + Math.sin(k * 16) * 0.05; ry = Math.sin(k * 6) * 0.4; ojoAb = 0.55; if (k > 3) estado = 'idle'; }
    else if (estado === 'ruido') { rz = Math.sin(k * 40) * 0.12 * Math.max(0, 1 - k / 1.2); sy = 0.92; ojoAb = 1.3; pupS = 0.6; if (k > 1.5) estado = 'triste', t0 = t; }
    else if (estado === 'triste') { rz = 0.18; y = -0.1; ojoAb = 0.45; ry = -0.2; if (k > 2.5) estado = 'idle'; }
    else if (estado === 'shh') { ry = 0; y = Math.sin(t * 1.5) * 0.03; ojoAb = 0.7; }
    const f = 1 - Math.pow(0.001, dt);
    root.rotation.y += (ry - root.rotation.y) * (estado === 'sortear' ? 1 : f * 4);
    body.rotation.z += (rz - body.rotation.z) * f * 6;
    body.position.y += (1.2 + y - body.position.y) * f * 8;
    body.scale.x += (sx - body.scale.x) * f * 8; body.scale.y += (sy - body.scale.y) * f * 8;
    // parpadeo
    parpadeo -= dt; let cerr = 0;
    if (parpadeo < 0.15 && !reduce) cerr = 1 - Math.abs(parpadeo - 0.075) / 0.075; if (parpadeo < 0) parpadeo = 2 + Math.random() * 3;
    const ab = Math.max(0, Math.min(1.3, ojoAb * (1 - cerr)));
    for (const l of lids) l.rotation.x += ((-1.9 + (1 - ab) * 1.4) - l.rotation.x) * f * 10;
    for (const p of pupils) { p.position.x += (mirar.x * 0.09 - p.position.x) * f * 5; p.position.y += (-mirar.y * 0.07 - p.position.y) * f * 5; p.scale.x += (pupS - p.scale.x) * f * 5; p.scale.y = p.scale.x; }
    for (const e of eyes) { const s = 1 + (estado === 'ruido' ? 0.15 : 0); e.scale.x += (s - e.scale.x) * f * 8; e.scale.y = e.scale.x; }
    renderer.render(scene, camera);
  }

  return {
    iniciar,
    poner(e) { estado = e; t0 = performance.now() / 1000; },
    nivel(v) { nivel = v; }
  };
})();
