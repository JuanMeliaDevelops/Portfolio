/* Despiece interactivo de ReLoop: tocar una pieza muestra su ficha; los botones filtran por material. */
(() => {
  const m = document.querySelector('[data-reloop]');
  if (!m) return;
  const tabla = m.querySelector('.rl-tabla'), piezas = [...m.querySelectorAll('.rl-p')], chips = [...m.querySelectorAll('.rl-chip')], fichas = [...m.querySelectorAll('[data-ficha]')];
  const ver = id => fichas.forEach(f => { f.hidden = f.dataset.ficha !== id; });
  const marcar = (on, id) => {
    piezas.forEach(p => { p.classList.toggle('on', on(p)); p.setAttribute('aria-pressed', String(p.dataset.p === id)); });
    chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.f === id)));
  };
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, caja = m.querySelector('.rl-fichas');
  const mostrar = () => caja.scrollIntoView({ block: 'nearest', behavior: quieto ? 'auto' : 'smooth' });
  const soltar = () => { tabla.removeAttribute('data-on'); marcar(() => false, ''); };
  piezas.forEach(p => p.addEventListener('click', () => {
    if (p.getAttribute('aria-pressed') === 'true') return soltar();
    tabla.setAttribute('data-on', ''); marcar(x => x === p, p.dataset.p); ver(p.dataset.p); mostrar();
  }));
  chips.forEach(c => c.addEventListener('click', () => {
    if (c.getAttribute('aria-pressed') === 'true') return soltar();
    const f = c.dataset.f;
    tabla.setAttribute('data-on', ''); marcar(x => x.dataset.f.split(' ').includes(f), f); ver(f); mostrar();
  }));
})();
