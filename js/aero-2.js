/* Aero: comparador MVP/hoy y los videos de la simulación. Cada grupo arranca cuando se ve; si tiene dos videos, van en el mismo cuadro. */
(() => {
  document.querySelectorAll('[data-compara]').forEach(c => {
    const r = c.querySelector('input'), pon = () => c.style.setProperty('--x', r.value + '%');
    r.addEventListener('input', pon); pon();
  });
  document.querySelectorAll('[data-aire]').forEach(caja => {
    const v = [...caja.querySelectorAll('video')], b = caja.querySelector('.a2-pausa');
    let quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator.connection || {}).saveData, cargado = false, visible = false;
    const rotulo = () => b.classList.toggle('quieto', quieto);
    const carga = () => {
      if (cargado) return; cargado = true;
      v.forEach(x => { x.src = x.dataset.mp4; x.preload = 'auto'; x.load(); });
    };
    // los dos arrancan en el mismo cuadro
    const anda = () => {
      rotulo();
      if (quieto || !visible) { v.forEach(x => x.pause()); return; }
      carga();
      Promise.all(v.map(x => x.readyState > 2 ? 0 : new Promise(f => x.addEventListener('canplay', f, { once: true })))).then(() => {
        if (quieto || !visible) return;
        if (v[1]) v[1].currentTime = v[0].currentTime; v.forEach(x => x.play().catch(() => {}));
      });
    };
    b.addEventListener('click', () => { quieto = !quieto; anda(); });
    new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; anda(); }, { threshold: .25 }).observe(caja);
    rotulo();
  });
})();
