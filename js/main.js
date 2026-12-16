/* Juani Melia — Portfolio. JS sin dependencias. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Idioma: /  = español, /en/ = inglés ----------
     Cada URL trae el HTML completo en su idioma (lo genera tools/build-i18n.js), así Google
     indexa las dos. El botón ES/EN cambia los textos en el momento y mueve la URL a la otra
     versión sin recargar. Atributos:
       data-en / data-es              innerHTML en cada idioma (si falta data-es, es el original)
       data-en-placeholder, data-en-aria-label, data-en-alt, data-en-content (+ sus data-es-*)
       data-cv                        link al CV del idioma activo        */
  const LANG_KEY = 'selectedLanguage';
  const CV = { es: '/cv/JuanMelia-CV-es.pdf', en: '/cv/JuanMelia-CV-en.pdf' };
  const ATTRS = [['', null], ['Placeholder', 'placeholder'], ['AriaLabel', 'aria-label'], ['Alt', 'alt'], ['Content', 'content']];
  const SEL = '[data-en], [data-en-placeholder], [data-en-aria-label], [data-en-alt], [data-en-content]';
  const pageLang = document.documentElement.lang === 'en' ? 'en' : 'es';
  const originals = new WeakMap();

  function applyLang(lang) {
    document.documentElement.lang = lang;
    $$(SEL).forEach(el => {
      if (!originals.has(el)) {
        originals.set(el, {
          '': el.innerHTML,
          Placeholder: el.getAttribute('placeholder'),
          AriaLabel: el.getAttribute('aria-label'),
          Alt: el.getAttribute('alt'),
          Content: el.getAttribute('content'),
        });
      }
      const orig = originals.get(el);
      for (const [key, attr] of ATTRS) {
        if (!(('en' + key) in el.dataset)) continue;
        const own = lang === pageLang ? orig[key] : el.dataset[lang + key];
        const value = own ?? orig[key];
        if (attr) el.setAttribute(attr, value ?? ''); else el.innerHTML = value;
      }
    });
    $$('[data-cv]').forEach(a => { a.href = CV[lang]; });
    $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    $$('input[name="lang"]').forEach(i => { i.value = lang; });
    // La URL pasa a la versión del idioma (los links relativos del menú la siguen)
    const alt = $(`link[rel="alternate"][hreflang="${lang}"]`);
    if (alt && /(^|\.)bymeliadesign\.com$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)) {
      try {
        const path = new URL(alt.href).pathname;
        if (path !== location.pathname) history.replaceState(history.state, '', path + location.search + location.hash);
      } catch {}
    }
  }

  // Idioma inicial: el que la persona eligió antes; si nunca eligió, el de su navegador.
  // A los buscadores no se les cambia: ven el idioma de cada URL.
  const bot = /bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(navigator.userAgent);
  let lang = pageLang;
  try {
    const saved = localStorage.getItem(LANG_KEY);
    lang = saved === 'es' || saved === 'en' ? saved
         : bot ? pageLang : (navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en';
  } catch {}
  applyLang(lang);

  // Cambio de idioma animado: los textos visibles se desvanecen con un leve blur,
  // se reemplazan y vuelven a aparecer escalonados.
  let swapping = false;
  function switchLang(next) {
    if (next === lang || swapping) return;
    lang = next;
    if (reduceMotion) { applyLang(lang); return; }
    const visible = $$('[data-en]').filter(el => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight && r.width > 0 && !el.closest('.hero:not(.lit)');
    });
    swapping = true;
    $$('.reveal').forEach(r => r.classList.remove('reveal')); // la intro del hero ya no se repite
    visible.forEach(el => el.classList.add('lang-out'));
    setTimeout(() => {
      applyLang(lang);
      visible.forEach((el, i) => {
        el.classList.remove('lang-out');
        el.style.animationDelay = `${Math.min(i, 12) * 25}ms`;
        el.classList.add('lang-in');
        setTimeout(() => { el.classList.remove('lang-in'); el.style.animationDelay = ''; }, 900);
      });
      swapping = false;
    }, 180);
  }
  $$('.lang button').forEach(b => b.addEventListener('click', () => {
    try { localStorage.setItem(LANG_KEY, b.dataset.lang); } catch {}
    switchLang(b.dataset.lang);
  }));
  const t = (es, en) => (lang === 'en' ? en : es);

  /* ---------- Bajada animada: "Ver trabajos" y "Contacto" en el home ----------
     Curva suave de entrada y salida, con la duración según la distancia; la rueda o un toque
     cortan la animación. El resto de los links de secciones sigue saltando directo. */
  const smoothTo = (e, id) => {
    const target = document.getElementById(id);
    if (!target || reduceMotion) return;
    e.preventDefault();
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const from = scrollY, to = Math.max(0, Math.min(target.getBoundingClientRect().top + scrollY - pad, document.documentElement.scrollHeight - innerHeight));
    const dist = to - from, dur = Math.min(1700, Math.max(650, Math.abs(dist) * 0.55));
    const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let start = null, stop = false;
    const cancel = () => { stop = true; };
    ['wheel', 'touchstart', 'keydown'].forEach(ev => addEventListener(ev, cancel, { once: true, passive: true }));
    const step = now => {
      if (stop) return;
      start ??= now;
      const t = Math.min(1, (now - start) / dur);
      scrollTo(0, from + dist * ease(t));
      if (t < 1) requestAnimationFrame(step);
      else {
        ['wheel', 'touchstart', 'keydown'].forEach(ev => removeEventListener(ev, cancel));
        history.replaceState(history.state, '', '#' + id);
      }
    };
    requestAnimationFrame(step);
  };
  $$('.hero a.btn[href="#work"]').forEach(a => a.addEventListener('click', e => smoothTo(e, 'work')));
  $$('a[href="#contact"]').forEach(a => a.addEventListener('click', e => smoothTo(e, 'contact')));

  /* ---------- Header y menú móvil ---------- */
  const header = $('.header');
  const onScroll = () => header?.classList.toggle('is-scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const menuBtn = $('.menu-btn');
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    menuBtn?.setAttribute('aria-expanded', String(open));
  };
  menuBtn?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('.nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Hero: imagen fija → intro → loop; el texto aparece con la luz ---------- */
  const hero = $('.hero');
  if (hero) {
    const LAMP_ON = 160 / 30;                 // segundo en que se prende el velador
    const intro = $('.intro', hero);
    const loop = $('.loop', hero);
    const still = $('.hero-still', hero);
    const mobile = matchMedia('(max-width: 820px)').matches;
    const conn = navigator.connection || {};
    const lite = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
    // La variante más chica que no haya que estirar en esta pantalla (píxeles reales)
    const px = innerWidth * devicePixelRatio;
    const v = mobile ? (px > 800 ? 'm1080' : 'm720') : (px > 1920 ? 'd1440' : px > 1280 ? 'd1080' : 'd720');
    const light = () => hero.classList.add('lit');
    const endStill = () => {
      $$('picture source', hero).forEach(s => s.remove());
      still.removeAttribute('srcset');
      still.src = `/assets/hero/hero-end-${v}.webp`;
    };

    if (lite || reduceMotion) { endStill(); light(); }
    else {
      const av1 = intro.canPlayType('video/mp4; codecs="av01.0.08M.08"') === 'probably';
      const src = part => `/assets/hero/hero-${part}-${v}.${av1 ? 'av1' : 'h264'}.mp4`;

      intro.src = src('intro');
      intro.play().catch(() => { endStill(); light(); });
      intro.addEventListener('playing', () => {
        intro.classList.add('on');
        loop.src = src('loop');               // el loop se baja recién cuando arranca la intro
        loop.preload = 'auto';
      }, { once: true });
      intro.addEventListener('timeupdate', () => { if (intro.currentTime >= LAMP_ON) light(); });
      intro.addEventListener('ended', () => {
        light();
        loop.play().then(() => { loop.classList.add('on'); intro.remove(); }).catch(() => {});
      });
      intro.addEventListener('error', () => { endStill(); light(); });
      // Red lenta: si en 9 s no se prendió la luz, mostrar el texto igual
      setTimeout(light, 9000);
      // Si la persona scrollea antes de que termine la intro, el texto ya está
      addEventListener('scroll', light, { once: true, passive: true });
    }
  }

  /* ---------- Aparición al hacer scroll ---------- */
  const revealables = $$('.case-info, .stage, .archive-list li, .about-band .wrap > *');
  // Chequeo por posición en cada scroll (más robusto que IntersectionObserver:
  // todo lo que ya pasó por arriba también se muestra, nunca queda contenido oculto).
  if (!reduceMotion) {
    let pending = revealables;
    pending.forEach((el, i) => {
      el.classList.add('rv');
      if (el.matches('.archive-list li')) el.style.transitionDelay = `${(i % 9) * 40}ms`;
    });
    const check = () => {
      const limit = innerHeight * 0.9;
      pending = pending.filter(el => {
        if (el.getBoundingClientRect().top < limit) { el.classList.add('in'); return false; }
        return true;
      });
      if (!pending.length) { removeEventListener('scroll', check); removeEventListener('resize', check); }
    };
    addEventListener('scroll', check, { passive: true });
    addEventListener('resize', check);
    check();
  }

  /* ---------- Archivo: preview que sigue al cursor ---------- */
  const preview = $('.archive-preview');
  if (preview && matchMedia('(hover: hover) and (min-width: 761px)').matches) {
    const pimg = $('img', preview);
    let x = 0, y = 0, px = 0, py = 0, raf = 0;
    const tick = () => {
      px += (x - px) * .18; py += (y - py) * .18;
      preview.style.transform = `translate(${px + 24}px, ${py - 100}px)`;
      raf = Math.abs(x - px) + Math.abs(y - py) > .5 ? requestAnimationFrame(tick) : 0;
    };
    $$('.archive-list a').forEach(a => {
      a.addEventListener('mouseenter', e => {
        pimg.src = $('img', a).currentSrc || $('img', a).src;
        if (!preview.classList.contains('is-on')) { px = x = e.clientX; py = y = e.clientY; tick(); }
        preview.classList.add('is-on');
      });
      a.addEventListener('mouseleave', () => preview.classList.remove('is-on'));
      a.addEventListener('mousemove', e => { x = e.clientX; y = e.clientY; if (!raf) raf = requestAnimationFrame(tick); });
    });
  }

  /* ---------- Clips de video: miniatura → reproductor en grande ----------
     <button data-video="archivo.mp4" data-ratio="16/9" [data-loop]>
     El video grande recién se baja al abrirlo. Los <video data-src> (miniaturas y escenarios)
     se reproducen solos (mudas, en loop) mientras están a la vista. */
  const clipBtns = $$('[data-video]');
  if (clipBtns.length) {
    const dlg = document.createElement('dialog');
    dlg.className = 'clip-dialog';
    dlg.innerHTML = '<button class="clip-close" type="button">×</button><video controls playsinline preload="none"></video>';
    document.body.append(dlg);
    const dv = $('video', dlg);
    const closeBtn = $('.clip-close', dlg);
    closeBtn.addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });   // clic en el fondo
    dlg.addEventListener('close', () => { dv.pause(); dv.removeAttribute('src'); dv.load(); });
    clipBtns.forEach(b => b.addEventListener('click', () => {
      const [w, h] = (b.dataset.ratio || '16/9').split('/').map(Number);
      dv.style.setProperty('--r', (w / h).toFixed(4));
      dv.loop = 'loop' in b.dataset;
      dv.src = b.dataset.video;
      closeBtn.setAttribute('aria-label', t('Cerrar video', 'Close video'));
      dlg.showModal();
      dv.play().catch(() => {});
    }));

    const minis = $$('video[data-src]');
    if (minis.length && !reduceMotion && 'IntersectionObserver' in window && !(navigator.connection || {}).saveData) {
      const io = new IntersectionObserver(entries => entries.forEach(e => {
        const v = e.target;
        if (e.isIntersecting) {
          // webm (VP9) pesa bastante menos; el mp4 queda para los navegadores que no lo reproducen
          if (!v.getAttribute('src')) v.src = v.dataset.srcWebm && v.canPlayType('video/webm; codecs="vp9"') ? v.dataset.srcWebm : v.dataset.src;
          v.play().catch(() => {});
        }
        else v.pause();
      }), { threshold: .4 });
      minis.forEach(v => io.observe(v));
    }
  }

  /* Pantalla espejo: copia un <video> de la página dentro de un cuadrilátero en perspectiva
     (la pantalla del cajero del mockup). Un solo video para las dos vistas. Sin video (reducir
     movimiento, ahorro de datos) el canvas queda vacío y se ve la imagen fija de abajo. */
  $$('canvas[data-mirror]').forEach(cv => {
    const fig = cv.parentElement, v = $(cv.dataset.mirror);
    if (!v || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    const [qw, qh] = cv.dataset.quadSize.split(',').map(Number);
    const quad = cv.dataset.quad.split(' ').map(p => p.split(',').map(Number)); // arriba izq, arriba der, abajo izq, abajo der
    const adj = m => [m[4]*m[8]-m[5]*m[7], m[2]*m[7]-m[1]*m[8], m[1]*m[5]-m[2]*m[4], m[5]*m[6]-m[3]*m[8], m[0]*m[8]-m[2]*m[6], m[2]*m[3]-m[0]*m[5], m[3]*m[7]-m[4]*m[6], m[1]*m[6]-m[0]*m[7], m[0]*m[4]-m[1]*m[3]];
    const mul = (a, b) => { const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c[3*i+j] = a[3*i]*b[j] + a[3*i+1]*b[3+j] + a[3*i+2]*b[6+j]; return c; };
    const basis = p => { const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1]; const a = adj(m), x = p[3][0], y = p[3][1];
      const v3 = [a[0]*x + a[1]*y + a[2], a[3]*x + a[4]*y + a[5], a[6]*x + a[7]*y + a[8]]; return mul(m, [v3[0], 0, 0, 0, v3[1], 0, 0, 0, v3[2]]); };
    const place = () => {
      const sx = fig.clientWidth / qw, sy = fig.clientHeight / qh, w = cv.offsetWidth, h = cv.offsetHeight;
      const H = mul(basis(quad.map(([x, y]) => [x * sx, y * sy])), adj(basis([[0, 0], [w, 0], [0, h], [w, h]]))).map((n, _, a) => n / a[8]);
      cv.style.transform = `matrix3d(${H[0]},${H[3]},0,${H[6]},${H[1]},${H[4]},0,${H[7]},0,0,1,0,${H[2]},${H[5]},0,${H[8]})`;
    };
    place();
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(fig);
    const draw = () => { if (v.readyState >= 2) ctx.drawImage(v, 0, 0, cv.width, cv.height); };
    const loop = () => { draw(); if (!v.paused) v.requestVideoFrameCallback ? v.requestVideoFrameCallback(loop) : requestAnimationFrame(loop); };
    v.addEventListener('play', loop);
  });

  /* ---------- Copiar email ---------- */
  $$('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      const prev = btn.innerHTML;
      btn.textContent = t('Copiado ✓', 'Copied ✓');
      setTimeout(() => { btn.innerHTML = prev; }, 1600);
    } catch {}
  }));

  /* ---------- Formulario de contacto ---------- */
  const form = $('#contact-form');
  if (form) {
    const status = $('.form-status', form);
    const submit = $('button[type="submit"]', form);
    const email = form.dataset.email;
    const say = (msg, cls) => { status.className = 'form-status ' + cls; status.innerHTML = msg; };

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        if (e.agentInvoked && e.respondWith) e.respondWith(Promise.resolve('Some fields are missing or invalid: name (2+ chars), a valid email, subject (3+ chars) and message (10+ chars).'));
        return;
      }
      let done;
      if (e.agentInvoked && e.respondWith) e.respondWith(new Promise(r => { done = r; }));
      submit.disabled = true;
      say(t('Enviando…', 'Sending…'), '');
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form) });
        const body = (await res.text()).trim();
        if (!res.ok || body !== '1') throw new Error(body);
        form.reset();
        say(t('¡Gracias! Te respondo pronto.', 'Thanks! I’ll get back to you soon.'), 'ok');
        done?.('Message sent. Juani will reply by email; the sender also gets an automatic confirmation.');
      } catch {
        // Sin PHP (p. ej. GitHub Pages) o error del servidor: ofrecer el mail directo.
        const d = new FormData(form);
        const href = `mailto:${email}?subject=${encodeURIComponent(d.get('subject') || 'Portfolio')}&body=${encodeURIComponent(`${d.get('message') || ''}\n\n— ${d.get('name') || ''}`)}`;
        done?.('The message could not be sent from the site. Write to ' + email + ' instead.');
        say(t(`No se pudo enviar desde acá. <a href="${href}">Mandalo por mail</a>.`,
              `Couldn’t send from here. <a href="${href}">Send it by email</a>.`), 'err');
      } finally {
        submit.disabled = false;
      }
    });
  }

  /* ---------- Lightbox compartido: galería de Sobre mí y pantallas de las apps ---------- */
  const lb = $('.lightbox');
  let openLightbox = () => {};
  if (lb) {
    const fig = $('figure', lb);
    const counter = $('.lb-count', lb);
    const cap = $('.lb-cap', lb);
    let list = [], idx = 0;

    const render = () => {
      const el = list[idx];
      const src = el.dataset.full;
      fig.replaceChildren();
      let media;
      if (el.dataset.type === 'video') {
        media = Object.assign(document.createElement('video'), { src, autoplay: true, loop: true, muted: true, playsInline: true });
      } else {
        media = Object.assign(document.createElement('img'), { src, alt: el.querySelector('img')?.alt || '' });
      }
      fig.append(media);
      counter.textContent = `${idx + 1} / ${list.length}`;
      if (cap) cap.textContent = el.classList.contains('screen') ? (el.querySelector('img')?.alt || '') : '';
      // precargar la siguiente para que pasar de una a otra no parpadee
      const next = list[(idx + 1) % list.length];
      if (next && next.dataset.type !== 'video') new Image().src = next.dataset.full;
    };
    const step = d => { idx = (idx + d + list.length) % list.length; render(); };
    openLightbox = (items, el) => { list = items; idx = Math.max(0, items.indexOf(el)); render(); lb.showModal(); };

    $('.lb-close', lb).addEventListener('click', () => lb.close());
    $('.lb-prev', lb).addEventListener('click', () => step(-1));
    $('.lb-next', lb).addEventListener('click', () => step(1));
    lb.addEventListener('click', e => { if (e.target === lb || e.target === fig) lb.close(); });
    lb.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
    lb.addEventListener('close', () => fig.replaceChildren());
  }

  /* Galería (Sobre mí): filtro por categoría */
  const gallery = $('.gallery');
  if (gallery) {
    const tabs = $$('[data-filters="gallery"] button');
    const items = $$('.gallery > [data-category]');
    const show = cat => items.forEach(i => { i.hidden = i.dataset.category !== cat; });
    tabs.forEach(b => b.addEventListener('click', () => {
      tabs.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      show(b.dataset.filter);
    }));
    show(tabs.find(b => b.getAttribute('aria-pressed') === 'true')?.dataset.filter);
    gallery.addEventListener('click', e => {
      const btn = e.target.closest('.g-item');
      if (btn) openLightbox(items.filter(i => !i.hidden && i.classList.contains('g-item')), btn);
    });
  }

  /* Pantallas de una app: el botón "Ver pantallas" abre su lista en el lightbox */
  $$('[data-screens]').forEach(btn => {
    const strip = document.getElementById(btn.dataset.screens);
    if (!strip) return;
    const items = $$('.screen', strip);
    btn.addEventListener('click', () => openLightbox(items, items[0]));
  });

  /* Año del footer */
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
