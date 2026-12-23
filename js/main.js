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
       data-en-src, data-en-srcset, data-en-full, data-en-href        imágenes y archivos que cambian con el idioma
       data-cv                        link al CV del idioma activo        */
  const LANG_KEY = 'selectedLanguage';
  const CV = { es: '/cv/JuanMelia-CV-es.pdf', en: '/cv/JuanMelia-CV-en.pdf' };
  const ATTRS = [['', null], ['Placeholder', 'placeholder'], ['AriaLabel', 'aria-label'], ['Alt', 'alt'], ['Content', 'content'],
    ['Src', 'src'], ['Srcset', 'srcset'], ['Full', 'data-full'], ['Href', 'href']];
  const SEL = '[data-en], [data-en-placeholder], [data-en-aria-label], [data-en-alt], [data-en-content], [data-en-src], [data-en-full], [data-en-href]';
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
          Src: el.getAttribute('src'),
          Srcset: el.getAttribute('srcset'),
          Full: el.getAttribute('data-full'),
          Href: el.getAttribute('href'),
        });
      }
      const orig = originals.get(el);
      for (const [key, attr] of ATTRS) {
        if (!(('en' + key) in el.dataset)) continue;
        const own = lang === pageLang ? orig[key] : el.dataset[lang + key];
        const value = own ?? orig[key];
        if (attr) { if (el.getAttribute(attr) !== value) el.setAttribute(attr, value ?? ''); } else el.innerHTML = value;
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

  /* ---------- Bajada animada: la misma para todos los links a una sección de la página ----------
     Curva suave de entrada y salida, con la duración según la distancia; la rueda o un toque
     cortan la animación. Dónde frena lo deciden scroll-padding y scroll-margin en el CSS. */
  const smoothTo = (e, id) => {
    const target = document.getElementById(id);
    if (!target || reduceMotion) return;
    e.preventDefault();
    const pad = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
    const from = scrollY, goal = () => Math.max(0, Math.min(target.getBoundingClientRect().top + scrollY - pad, document.documentElement.scrollHeight - innerHeight));
    const dist = goal() - from, dur = Math.min(1700, Math.max(650, Math.abs(dist) * 0.55));
    const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let start = null, stop = false;
    const cancel = () => { stop = true; };
    ['wheel', 'touchstart', 'keydown'].forEach(ev => addEventListener(ev, cancel, { once: true, passive: true }));
    const step = now => {
      if (stop) return;
      start ??= now;
      const t = Math.min(1, (now - start) / dur);
      scrollTo(0, from + (goal() - from) * ease(t));   // el destino se recalcula por si algo cambia de alto en el camino
      if (t < 1) requestAnimationFrame(step);
      else {
        ['wheel', 'touchstart', 'keydown'].forEach(ev => removeEventListener(ev, cancel));
        history.replaceState(history.state, '', '#' + id);
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });   // el teclado sigue desde la sección
      }
    };
    requestAnimationFrame(step);
  };
  $$('a[href^="#"]:not(.skip)').forEach(a => { if (a.hash.length > 1) a.addEventListener('click', e => smoothTo(e, a.hash.slice(1))); });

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

  /* ---------- Sobre mí: papel del CV que se deshace en píxeles ----------
     El papel ocupa solo la zona de la foto y nunca llega al texto. El borde respira muy despacio, con
     cuadraditos que aparecen y se van con un fundido, y los corazones casi flotan quietos. */
  const paper = $('.about-paper');
  if (paper) {
    const ctx = paper.getContext('2d'), sec = paper.parentElement, photo = $('.wrap > img', sec), text = $('.wrap > div', sec);
    const rnd = (x, y, k = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return n - Math.floor(n); };
    const mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
    const noise = (x, y, t) => {   // ruido suave 3D: hace respirar el borde
      const X = Math.floor(x), Y = Math.floor(y), T = Math.floor(t), u = ease(x - X), v = ease(y - Y), w = ease(t - T);
      const plane = k => mix(mix(rnd(X, Y, k), rnd(X + 1, Y, k), u), mix(rnd(X, Y + 1, k), rnd(X + 1, Y + 1, k), u), v);
      return mix(plane(T), plane(T + 1), w);
    };
    const HEART = [[1, 0, 2, 1], [4, 0, 2, 1], [0, 1, 7, 2], [1, 3, 5, 1], [2, 4, 3, 1], [3, 5, 1, 1]], CROSS = [[1, 0, 1, 3], [0, 1, 3, 1]];
    let W, H, C, xr, yb, band, dots, t0 = 0;
    const size = () => {
      const r = sec.getBoundingClientRect(), p = photo.getBoundingClientRect(), q = text.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height; paper.width = Math.round(W * d); paper.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0);
      const phone = W <= 760;
      C = phone ? 12 : 24; band = phone ? 40 : 90;
      xr = phone ? W + 999 : q.left - r.left - band - 12;           // el corte: termina antes del texto (compu)…
      yb = phone ? q.top - r.top - band - 6 : H - 130;              // …o antes de que empiece el texto (celu)
      const tile = document.createElement('canvas'); tile.width = tile.height = 12 * d;
      const c = tile.getContext('2d'); c.fillStyle = 'rgba(30,30,30,.13)'; c.fillRect(5 * d, 5 * d, 2 * d, 2 * d);
      dots = ctx.createPattern(tile, 'repeat'); dots.setTransform(new DOMMatrix([1 / d, 0, 0, 1 / d, 0, 0]));
    };
    const shape = (list, x, y, u, color) => { ctx.fillStyle = color; list.forEach(([a, b, w, h]) => ctx.fillRect(x + a * u, y + b * u, w * u, h * u)); };
    const draw = t => {
      ctx.clearRect(0, 0, W, H);
      const accents = [];
      ctx.fillStyle = '#fdfcfa';
      for (let j = 0; j * C < H; j++) for (let i = 0; i * C < W; i++) {
        const x = i * C + C / 2, y = j * C + C / 2, wave = Math.sin(y / 160 + t * .1) * 10;
        let s = Math.min((xr + wave - x) / band, (yb + Math.sin(x / 190 - t * .08) * (W > 760 ? 10 : 4) - y) / band);
        s = Math.min(s, (H - 34 - y) / 40);   // termina antes de la sección siguiente
        if (s < -1) continue;
        const a = Math.min(1, (s + (noise(i * .22, j * .22, t * .08) - .5) * .7 - (rnd(i, j) - .5) * .9) / .16);   // cada cuadradito entra y sale de a poco
        if (a > 0) {
          ctx.globalAlpha = a; ctx.fillRect(i * C, j * C, C, C);
          if (s < .4 && y > 90 && rnd(i, j, 9) < .022) accents.push([i, j]);
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-atop';   // de acá en más, solo sobre el papel
      ctx.fillStyle = dots; ctx.fillRect(0, 0, W, H);
      const T = W > 760 ? 250 : 190, off = (t * 2) % T, n0 = Math.floor(t * 2 / T), u = W > 760 ? 5 : 4;
      for (let j = -1; j * T < H + T; j++) for (let i = -1; i * T < W + T; i++) {
        const a = i + n0, b = j + n0, k = rnd(a, b, 3), x = i * T - off + rnd(a, b, 4) * 130, y = j * T - off + rnd(a, b, 5) * 130, top = Math.min(1, Math.max(0, (y - 64) / 50));   // detrás del menú no hay figuras
        if (!top) continue;
        if (k < .5) shape(HEART, x, y, u, 'rgba(159,165,108,' + (top * (.34 + .08 * Math.sin(t * .5 + k * 20))).toFixed(3) + ')');
        else shape(CROSS, x, y, u * .75, 'rgba(217,120,75,' + (top * .4).toFixed(3) + ')');
      }
      accents.forEach(([i, j]) => { ctx.fillStyle = rnd(i, j, 11) < .75 ? 'rgba(197,210,124,.42)' : 'rgba(255,90,31,.2)'; ctx.fillRect(i * C, j * C, C, C); });
      ctx.globalCompositeOperation = 'source-over';
    };
    size(); draw(0);
    new ResizeObserver(() => { size(); draw(t0); }).observe(sec);
    if (!reduceMotion) {
      let seen = true, last = 0;
      new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(sec);
      const loop = now => {
        requestAnimationFrame(loop);
        if (!seen || now - last < 70) return;          // ~14 cuadros por segundo: se siente píxel y casi no consume
        t0 += Math.min(now - last, 200) / 1000; last = now;
        draw(t0);
      };
      requestAnimationFrame(loop);
    }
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
    clipBtns.forEach(b => b.addEventListener('click', e => {
      e.preventDefault();   // el video del escenario vive dentro del link a la página
      const [w, h] = (b.dataset.ratio || '16/9').split('/').map(Number);
      dv.style.setProperty('--r', (w / h).toFixed(4));
      dv.loop = 'loop' in b.dataset;
      dv.src = b.dataset.video;
      closeBtn.setAttribute('aria-label', t('Cerrar video', 'Close video'));
      dlg.showModal();
      dv.play().catch(() => {});
    }));
  }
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

  /* ---------- Tarjetas vivas: luz que se mueve y detalles animados solo mientras se ven ---------- */
  const stages = $$('.cases .stage');
  if (stages.length) {
    stages.forEach(s => {
      if (s.matches('.stage--mt, .stage--perchero')) return;   // fondos claros: sin luz de color
      const luz = document.createElement('span');
      luz.className = 'stage-luz';
      luz.setAttribute('aria-hidden', 'true');
      s.prepend(luz);
    });
    // CLEANUNIT_1: cuadros de KeyShot con fondo transparente, ida y vuelta, despacio
    const cu = $('.cu-prod canvas');
    let cuPlay = null;
    if (cu && !reduceMotion && !(navigator.connection || {}).saveData) {
      const n = +cu.dataset.n, base = cu.dataset.frames, ctx = cu.getContext('2d');
      const imgs = [];
      let loaded = 0, i = 0, dir = 1, last = 0, raf = 0;
      const cargar = () => {
        if (imgs.length) return;
        for (let k = 0; k < n; k++) {
          const im = new Image();
          im.decoding = 'async';
          im.onload = () => { if (++loaded === n) { cu.parentElement.classList.add('listo'); draw(); } };
          im.src = base + String(k).padStart(2, '0') + '.webp';
          imgs.push(im);
        }
      };
      const draw = () => { ctx.clearRect(0, 0, cu.width, cu.height); ctx.drawImage(imgs[i], 0, 0, cu.width, cu.height); };
      const tick = now => {
        raf = requestAnimationFrame(tick);
        if (loaded < n || now - last < 110) return;   // ~9 cuadros por segundo
        last = now;
        i += dir;
        if (i === n - 1 || i === 0) dir = -dir;
        draw();
      };
      cuPlay = on => { if (on) { cargar(); if (!raf) raf = requestAnimationFrame(tick); } else { cancelAnimationFrame(raf); raf = 0; } };
    }
    if ('IntersectionObserver' in window && !reduceMotion) {
      const io = new IntersectionObserver(entries => entries.forEach(e => {
        e.target.classList.toggle('vivo', e.isIntersecting);
        if (cuPlay && e.target.classList.contains('stage--cu')) cuPlay(e.isIntersecting);
      }), { threshold: .15 });
      stages.forEach(s => io.observe(s));
    }
  }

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
      if (cap) cap.textContent = el.matches('.screen, .zoom') ? (el.querySelector('img')?.alt || '') : '';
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
    lb.addEventListener('close', () => { if (!lb.open) fig.replaceChildren(); });   // si ya se abrió otra, no la borra
  }

  /* Galería (Sobre mí): filtro por categoría */
  const gallery = $('.gallery');
  if (gallery) {
    const tabs = $$('[data-filters="gallery"] button');
    const items = $$('.gallery > [data-category]');
    const show = cat => items.forEach(i => { i.hidden = cat !== 'all' && i.dataset.category !== cat; });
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

  /* Láminas de un caso (planos, manual): cada grupo [data-zoom] se abre en el lightbox */
  $$('[data-zoom]').forEach(group => {
    const items = $$('.zoom', group);
    items.forEach(b => b.addEventListener('click', () => openLightbox(items, b)));
  });

  /* Año del footer */
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
