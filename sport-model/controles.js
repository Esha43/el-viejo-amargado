// © 2026 Emilio · Sport Model: The Unknown — Prototype 0.1
// Controles: dos joysticks táctiles flotantes, botón de impulso y teclado.
(function () {
  'use strict';
  const SM = window.SM = window.SM || {};

  const ent = { mx: 0, mz: 0, sube: 0, giro: 0, impulso: false };
  // Modo Piloto: corrección de cada emisor (triángulo de potencia) y emisores dañados
  const ajusteTactil = [0, 0, 0];
  const tri = { x: 0, y: 0, activo: false };
  const danado = [false, false, false];
  const TECLAS_EM = [['KeyT', 'KeyG'], ['KeyY', 'KeyH'], ['KeyU', 'KeyJ']];
  const teclas = new Set();
  const RADIO = 56;

  function crearStick(zona, lado) {
    const base = document.createElement('div');
    base.className = 'stick ' + lado;
    base.innerHTML = '<div class="bola"></div>';
    zona.appendChild(base);
    const bola = base.firstChild;
    const st = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
    function mover(px, py) {
      let dx = px - st.x0, dy = py - st.y0;
      const d = Math.hypot(dx, dy);
      if (d > RADIO) { dx *= RADIO / d; dy *= RADIO / d; }
      st.x = dx / RADIO; st.y = -dy / RADIO;
      bola.style.transform = `translate(${dx}px,${dy}px)`;
    }
    zona.addEventListener('pointerdown', e => {
      if (st.id !== null) return;
      st.id = e.pointerId;
      zona.setPointerCapture(e.pointerId);
      const r = zona.getBoundingClientRect();
      st.x0 = e.clientX; st.y0 = e.clientY;
      base.style.left = (e.clientX - r.left) + 'px';
      base.style.top = (e.clientY - r.top) + 'px';
      base.classList.add('activo');
      mover(e.clientX, e.clientY);
      e.preventDefault();
    });
    zona.addEventListener('pointermove', e => { if (e.pointerId === st.id) mover(e.clientX, e.clientY); });
    const soltar = e => {
      if (e.pointerId !== st.id) return;
      st.id = null; st.x = 0; st.y = 0;
      bola.style.transform = '';
      base.classList.remove('activo');
      base.style.left = ''; base.style.top = '';
    };
    zona.addEventListener('pointerup', soltar);
    zona.addEventListener('pointercancel', soltar);
    return st;
  }

  // Zona muerta y curva suave para precisión
  function curva(v) {
    const a = Math.abs(v);
    if (a < 0.08) return 0;
    const t = (a - 0.08) / 0.92;
    return Math.sign(v) * (0.35 * t + 0.65 * t * t);
  }

  SM.Controles = {
    ent,
    iniciar() {
      const izq = crearStick(document.getElementById('zona-izq'), 'izq');
      const der = crearStick(document.getElementById('zona-der'), 'der');
      const btn = document.getElementById('btn-impulso');
      let tocandoImpulso = false;
      btn.addEventListener('pointerdown', e => { tocandoImpulso = true; btn.classList.add('activo'); btn.setPointerCapture(e.pointerId); e.preventDefault(); e.stopPropagation(); });
      const fin = () => { tocandoImpulso = false; btn.classList.remove('activo'); };
      btn.addEventListener('pointerup', fin);
      btn.addEventListener('pointercancel', fin);

      // Triángulo de potencia (Modo Piloto y Gravity Lab): un dedo reparte la fuerza entre A, B y C.
      // Arrastrar hacia una esquina da más fuerza a ese emisor y menos a los otros; al soltar vuelve al centro.
      const nivel = document.getElementById('nivel');
      const DIRS = [[0, -1], [-0.866, 0.5], [0.866, 0.5]];
      const RT = 46;
      let idT = null, tx0 = 0, ty0 = 0;
      nivel.addEventListener('pointerdown', e => {
        if (!document.body.classList.contains('piloto') || idT !== null) return;
        idT = e.pointerId; tx0 = e.clientX; ty0 = e.clientY;
        nivel.setPointerCapture(idT); tri.activo = true;
        e.preventDefault(); e.stopPropagation();
      });
      nivel.addEventListener('pointermove', e => {
        if (e.pointerId !== idT) return;
        let x = (e.clientX - tx0) / RT, y = (e.clientY - ty0) / RT;
        const m = Math.hypot(x, y);
        if (m > 1) { x /= m; y /= m; }
        tri.x = x; tri.y = y;
        DIRS.forEach((d, i) => { ajusteTactil[i] = Math.max(-1, Math.min(1, x * d[0] + y * d[1])); });
      });
      const finT = e => { if (e.pointerId !== idT) return; idT = null; tri.x = tri.y = 0; tri.activo = false; ajusteTactil.fill(0); };
      nivel.addEventListener('pointerup', finT);
      nivel.addEventListener('pointercancel', finT);

      // Botón de averías: cada toque daña el siguiente emisor (A, B, C) y luego los repara
      const btnAv = document.getElementById('btn-averia');
      let averia = -1;
      const pintarAveria = () => {
        danado.fill(false); if (averia >= 0) danado[averia] = true;
        btnAv.textContent = averia >= 0 ? 'AV·' + 'ABC'[averia] : 'AV';
        btnAv.classList.toggle('on', averia >= 0);
        document.querySelectorAll('#emisores .em').forEach((el, i) => el.classList.toggle('danado', danado[i]));
      };
      btnAv.addEventListener('click', () => { averia = averia >= 2 ? -1 : averia + 1; pintarAveria(); try { navigator.vibrate && navigator.vibrate(30); } catch (x) { /* */ } });
      this._reparar = () => { averia = -1; pintarAveria(); };

      addEventListener('keydown', e => { teclas.add(e.code); if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); });
      addEventListener('keyup', e => teclas.delete(e.code));
      addEventListener('blur', () => teclas.clear());

      this.leer = () => {
        const k = c => teclas.has(c) ? 1 : 0;
        const kx = k('KeyD') - k('KeyA');
        const kz = k('KeyW') - k('KeyS');
        const ky = k('ArrowUp') + k('Space') - k('ArrowDown') - k('ShiftLeft') - k('ShiftRight') - k('KeyC');
        const kg = k('ArrowRight') + k('KeyE') - k('ArrowLeft') - k('KeyQ');
        ent.mx = Math.max(-1, Math.min(1, curva(izq.x) + kx));
        ent.mz = Math.max(-1, Math.min(1, curva(izq.y) + kz));
        ent.sube = Math.max(-1, Math.min(1, curva(der.y) + ky));
        ent.giro = Math.max(-1, Math.min(1, curva(der.x) + kg));
        ent.impulso = tocandoImpulso || teclas.has('KeyF') || teclas.has('Enter');
        ent.ajuste = ajusteTactil.map((a, i) => Math.max(-1, Math.min(1, a + k(TECLAS_EM[i][0]) - k(TECLAS_EM[i][1]))));
        ent.apagado = danado.map(d => d ? 'danado' : false);
        return ent;
      };
    },
    leer() { return ent; },
    tri,
    reparar() { if (this._reparar) this._reparar(); else danado.fill(false); },
    tecla(c) { return teclas.has(c); }
  };
})();
