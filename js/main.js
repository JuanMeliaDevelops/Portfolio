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

  /* ---------- Videos que se mueven solos ----------
     El iPad y el iPhone los rechazan en modo de bajo consumo y los pausan al salir a otra app, sin
     retomarlos. Acá queda anotado cuáles tendrían que estar andando: se reintentan al volver a la
     página y con cada toque (con un toque, el modo de bajo consumo sí los deja). */
  const andando = new Set();
  const anda = v => { andando.add(v); return v.play(); };
  const frena = v => { andando.delete(v); v.pause(); };
  const retoma = () => {
    if (!document.hidden) andando.forEach(v => { if (v.paused && !v.ended) v.play().catch(() => {}); });
  };
  ['touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, retoma, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', retoma);
  addEventListener('pageshow', retoma);

  /* ---------- Video sin <video> ----------
     En modo de bajo consumo, el iPad y el iPhone no dejan arrancar ningún <video> sin un toque. Acá se
     bajan los mismos mp4, se descomprimen cuadro por cuadro (WebCodecs) y se dibujan en un canvas, que no
     tiene esa traba. Lee solo lo que hace falta de nuestros archivos: una pista H.264 a 30 cuadros fijos. */
  const leerMp4 = buf => {
    const d = new DataView(buf), b = new Uint8Array(buf);
    const cajas = ([i, fin]) => {
      const c = {};
      for (let n; i + 8 <= fin && (n = d.getUint32(i)) >= 8; i += n) c[String.fromCharCode(...b.subarray(i + 4, i + 8))] = [i + 8, i + n];
      return c;
    };
    const s = cajas(['moov', 'trak', 'mdia', 'minf', 'stbl'].reduce((r, t) => cajas(r)[t], [0, buf.byteLength]));
    const u = (caja, k) => d.getUint32(s[caja][0] + 4 * k);
    const ficha = s.stsd[0] + 8, avcC = cajas([ficha + 86, ficha + d.getUint32(ficha)]).avcC;
    const paso = u('stts', 3), total = u('stsz', 2);
    const orden = [];                                    // en qué lugar se muestra cada cuadro (vienen desordenados)
    if (s.ctts) for (let e = 0; e < u('ctts', 1); e++) for (let k = u('ctts', 2 + 2 * e); k--;) orden.push(u('ctts', 3 + 2 * e));
    const corrida = orden[0] || 0, clave = new Set();
    if (s.stss) for (let k = 0; k < u('stss', 1); k++) clave.add(u('stss', 2 + k) - 1);
    const cuadros = [];
    for (let trozo = 1, regla = 0, i = 0; i < total; trozo++) {
      if (regla + 1 < u('stsc', 1) && u('stsc', 2 + 3 * (regla + 1)) === trozo) regla++;
      let pos = u('stco', 1 + trozo);
      for (let k = u('stsc', 3 + 3 * regla); k-- && i < total; i++) {
        const largo = u('stsz', 3 + i);
        cuadros.push({ n: i + ((orden[i] || 0) - corrida) / paso, clave: !s.stss || clave.has(i), datos: b.subarray(pos, pos + largo) });
        pos += largo;
      }
    }
    return {
      cuadros, ancho: d.getUint16(ficha + 32), alto: d.getUint16(ficha + 34),
      config: {
        codec: 'avc1.' + [1, 2, 3].map(k => b[avcC[0] + k].toString(16).padStart(2, '0')).join(''),
        description: b.slice(...avcC), codedWidth: d.getUint16(ficha + 32), codedHeight: d.getUint16(ficha + 34),
      },
    };
  };
  // Pasa las partes en orden y repite la última sin corte. Devuelve la función para frenarlo
  const enLienzo = (lienzo, partes, { visible, alMostrar, alFallar }) => {
    const ctx = lienzo.getContext('2d', { alpha: false }), cola = [];
    let vivo = true, dec = null, pedido = 0, reloj = 0, antes = 0, mostrado = -1;
    const parar = () => {
      vivo = false; cancelAnimationFrame(pedido);
      cola.splice(0).forEach(f => f.close());
      if (dec && dec.state !== 'closed') dec.close();
    };
    const falla = e => { if (vivo) { parar(); alFallar(e); } };
    const espera = ms => new Promise(r => setTimeout(r, ms));
    // Se empieza a dibujar con lo que ya bajó, sin esperar el archivo entero (el índice viene adelante)
    const traer = async url => {
      const r = await fetch(url);
      if (!r.ok) throw Error(r.status);
      const total = +r.headers.get('content-length');
      if (!total || !r.body || r.headers.get('content-encoding')) return { ...leerMp4(await r.arrayBuffer()), hasta: async () => {} };
      const datos = new Uint8Array(total), lector = r.body.getReader();
      let hay = 0, error = null;
      (async () => {
        for (let p; !(p = await lector.read()).done; hay += p.value.length) {
          if (!vivo) return lector.cancel();
          datos.set(p.value, hay);
        }
        if (hay < total) throw Error('cortado');
      })().catch(e => { error = e; });
      const hasta = async fin => { while (vivo && hay < fin) { if (error) throw error; await espera(15); } };
      const d = new DataView(datos.buffer);
      for (let i = 0, listo = false; !listo && vivo; i += d.getUint32(i)) {
        await hasta(i + 8);
        listo = d.getUint32(i + 4) === 0x6d6f6f76;       // "moov"
        await hasta(i + d.getUint32(i));
      }
      return { ...leerMp4(datos.buffer), hasta };
    };
    const pinta = t => {
      if (!vivo) return;
      pedido = requestAnimationFrame(pinta);
      const dt = Math.min(t - antes, 100); antes = t;
      if (!cola.length || !visible()) return;            // sin cuadros listos, el reloj espera
      reloj += mostrado < 0 ? 0 : dt * .03;              // 30 cuadros por segundo
      let f = null;
      while (cola.length && Math.round(cola[0].timestamp / 33333) <= reloj + .01) { if (f) f.close(); f = cola.shift(); }
      if (!f) return;
      if (lienzo.width !== f.displayWidth) { lienzo.width = f.displayWidth; lienzo.height = f.displayHeight; }
      ctx.drawImage(f, 0, 0, lienzo.width, lienzo.height);
      mostrado = Math.round(f.timestamp / 33333); f.close();
      alMostrar(mostrado);
    };
    (async () => {
      const bajadas = [traer(partes[0])];
      dec = new VideoDecoder({ output: f => vivo ? cola.push(f) : f.close(), error: falla });
      for (let k = 0, base = 0; vivo; k++) {
        const p = Math.min(k, partes.length - 1);
        const mp4 = await bajadas[p];
        if (!vivo) return;
        if (p + 1 < partes.length && !bajadas[p + 1]) (bajadas[p + 1] = traer(partes[p + 1])).catch(() => {});
        dec.configure(mp4.config);
        for (const c of mp4.cuadros) {
          while (vivo && cola.length + dec.decodeQueueSize > 8) await espera(15);
          await mp4.hasta(c.datos.byteOffset + c.datos.length);
          if (!vivo) return;
          dec.decode(new EncodedVideoChunk({ type: c.clave ? 'key' : 'delta', timestamp: Math.round((base + c.n) * 33333), duration: 33333, data: c.datos }));
        }
        await dec.flush();
        base += mp4.cuadros.length;
      }
    })().catch(falla);
    pedido = requestAnimationFrame(pinta);
    return parar;
  };

  /* ---------- Hero: imagen fija → intro → loop; el texto aparece con la luz ---------- */
  const hero = $('.hero');
  if (hero) {
    const LAMP_ON = 160 / 30;                 // segundo en que se prende el velador
    const intro = $('.intro', hero);
    const loop = $('.loop', hero);
    const still = $('.hero-still', hero);
    const cel = matchMedia('(max-width: 600px)');
    const tablet = matchMedia('(min-width: 601px) and (max-aspect-ratio: 1/1)');   // vertical: cámara propia, dispositivo centrado
    const acostada = matchMedia('(min-width: 601px) and (min-height: 501px) and (min-aspect-ratio: 1001/1000) and (max-aspect-ratio: 16/10)');   // tablet en horizontal: entra la lámpara
    const conn = navigator.connection || {};
    const lite = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
    // La variante más chica que no haya que estirar en esta pantalla (píxeles reales)
    const elegir = () => {
      const px = innerWidth * devicePixelRatio;
      if (tablet.matches) return px > 1200 ? 't1600' : 't1080';
      if (cel.matches) return px > 800 ? 'm1080' : 'm720';
      if (acostada.matches) return px > 1300 ? 'h1860' : 'h1080';
      return px > 1920 ? 'd1440' : px > 1280 ? 'd1080' : 'd720';
    };
    let v = elegir();
    // ?v=2: recortes de celular y tablet vertical con el dispositivo centrado (1/1/2027)
    const archivo = (parte, ext, cual = v) => `/assets/hero/hero-${parte}-${cual}.${ext}?v=3`;
    const light = () => hero.classList.add('lit');
    const alGirar = fn => [cel, tablet, acostada].forEach(m => m.addEventListener('change', fn));
    const endStill = () => {
      $$('picture source', hero).forEach(s => s.remove());
      still.removeAttribute('srcset');
      still.src = archivo('end', 'webp');
    };

    if (lite) {
      endStill(); light();
      alGirar(() => { v = elegir(); endStill(); });
    } else {
      const av1 = intro.canPlayType('video/mp4; codecs="av01.0.08M.08"') === 'probably';
      // HEVC: la mitad de peso con la misma calidad, para iPhone y iPad; solo está para las escenas verticales
      const hevc = !av1 && intro.canPlayType('video/mp4; codecs="hvc1.1.6.L150.90"') === 'probably';
      const src = part => archivo(part, (av1 ? 'av1' : hevc && v[0] !== 'd' ? 'hevc' : 'h264') + '.mp4');

      let vid = intro, cerca = true;        // el video que toca ahora, y si la portada está a la vista
      let enImagen = false;                 // el loop va como imagen animada, sin video
      let parar = null, fallas = 0;         // los mismos videos dibujados en un canvas (ver "Video sin <video>")
      const sigue = () => {
        if (!cerca || enImagen || parar) return;
        anda(vid).catch(e => {
          if (e.name === 'NotAllowedError') dibujar();
          else if (e.name === 'NotSupportedError') sinIntro();
          else setTimeout(retoma, 400);
        });
      };
      const alLoop = () => {
        light();
        if (vid === loop) return;
        frena(intro);
        vid = loop;
        if (loop.getAttribute('src') !== src('loop')) loop.src = src('loop');
        sigue();
      };
      // No se pudo ver la intro: queda la escena ya iluminada y el loop entra apenas el navegador lo deje
      const sinIntro = () => {
        if (vid === loop) return;
        endStill();
        intro.classList.remove('on');
        alLoop();
      };
      // iPad y iPhone en modo de bajo consumo: el video no arranca solo, así que se dibuja en un canvas
      const suelta = el => { frena(el); el.classList.remove('on'); if (el.getAttribute('src')) { el.removeAttribute('src'); el.load(); } };
      const dibujar = () => {
        if (parar || enImagen) return;
        if (!('VideoDecoder' in window) || fallas > 2) return sinPermiso();
        const desdeIntro = vid === intro && intro.currentTime < .2 && !fallas;
        if (!desdeIntro) { endStill(); light(); }
        suelta(intro); suelta(loop); vid = loop;
        const lienzo = $('canvas', hero) || loop.parentNode.appendChild(document.createElement('canvas'));
        lienzo.setAttribute('aria-hidden', 'true');
        parar = enLienzo(lienzo, (desdeIntro ? ['intro', 'loop'] : ['loop']).map(p => archivo(p, 'h264.mp4')), {
          visible: () => cerca,
          alMostrar: n => { lienzo.classList.add('on'); if (desdeIntro && n >= 36 && still.srcset) endStill(); if (!desdeIntro || n >= LAMP_ON * 30) light(); },
          alFallar: () => { parar = null; fallas++; lienzo.classList.remove('on'); endStill(); light(); setTimeout(dibujar, 300); },
        });
      };
      // Último recurso: el mismo loop como imagen animada (AVIF). Si tampoco carga, queda la escena fija
      // y el loop entra con un toque
      const sinPermiso = () => {
        endStill(); light();
        intro.classList.remove('on'); loop.classList.remove('on');
        if (vid === intro) { andando.delete(intro); vid = loop; }
        if (!loop.getAttribute('src')) loop.src = src('loop');
        andando.add(loop);
        const cual = v, img = new Image();
        img.onload = () => {
          if (cual !== v || enImagen || parar || loop.classList.contains('on')) return;
          enImagen = true;
          andando.delete(loop);
          still.src = img.src;
        };
        img.src = archivo('loop', 'avif', v[0] === 'm' ? v : v[0] + '1080');   // m720, m1080, t1080, h1080 y d1080
      };
      // Safari avisa "playing" un instante antes de mostrar el primer cuadro: la intro queda abajo, quieta en
      // su último cuadro, hasta que el loop se vea de verdad. Si no, parpadea la escena de fondo
      loop.addEventListener('playing', () => {
        if (vid !== loop) return;
        let ya = false;
        const entra = () => { if (ya) return; ya = true; loop.classList.add('on'); setTimeout(() => intro.remove(), 500); };
        if (loop.requestVideoFrameCallback) loop.requestVideoFrameCallback(entra);
        setTimeout(entra, 400);
      });
      // Con la caída ya en pantalla: abajo queda la escena final (es igual al primer cuadro del loop) y el loop
      // se deja cargado y frenado en el principio, para entrar sin pausa
      const prepara = () => {
        if (intro.currentTime < 1.2) return;
        intro.removeEventListener('timeupdate', prepara);
        if (vid !== intro) return;
        endStill();
        loop.play().then(() => { if (vid === intro) { loop.pause(); loop.currentTime = 0; } }).catch(() => {});
      };
      intro.addEventListener('timeupdate', prepara);

      // La caída va siempre, en todas las pantallas y también con "reducir movimiento": lo pidió Juani (1/1/2027)
      const empezo = () => {
        intro.classList.add('on');
        if (vid !== intro || loop.getAttribute('src')) return;
        loop.src = src('loop');               // el loop se baja recién cuando arranca la intro
        loop.preload = 'auto';
      };
      if (intro.getAttribute('src') !== src('intro')) intro.src = src('intro');   // ya viene pedida desde el HTML
      intro.addEventListener('playing', empezo, { once: true });
      if (!intro.paused && intro.readyState > 2) empezo();
      intro.error ? sinIntro() : sigue();
      intro.addEventListener('timeupdate', () => { if (intro.currentTime >= LAMP_ON) light(); });
      intro.addEventListener('ended', alLoop);
      intro.addEventListener('error', sinIntro);
      // Fuera de la vista no se decodifica: ese trabajo le queda al resto de la página
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(e => { cerca = e[e.length - 1].isIntersecting; cerca ? sigue() : frena(vid); }).observe(hero);
      }
      // Si el video queda colgado sin avisar: a los 3 s se reintenta y a los 6 s se dibuja en el canvas
      let antes = -1, quieto = 0;
      setInterval(() => {
        if (document.hidden || !cerca || enImagen || parar) return;
        if (vid.currentTime !== antes) { antes = vid.currentTime; quieto = 0; return; }
        quieto++;
        if (quieto === 2 && vid.readyState > 2) return dibujar();   // ya bajó y no se mueve: no hay nada que esperar
        if (quieto === 3) {
          if (!vid.paused && vid.networkState !== 2) { if (vid === loop) endStill(); vid.load(); }   // 2 = todavía está bajando
          sigue();
        } else if (quieto === 6) dibujar();
      }, 1000);
      // Si giran la pantalla, sigue el loop en el encuadre de esa posición
      alGirar(() => {
        const previa = v;
        v = elegir(); light();
        if (v === previa) return;
        endStill();
        enImagen = false;
        frena(vid); intro.remove();
        vid = loop;
        if (parar) { parar(); parar = null; $('canvas', hero).classList.remove('on'); dibujar(); return; }
        loop.src = src('loop');
        sigue();
      });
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

  /* Sobre mí: corazones y cruces en píxeles. Unos pocos fijos junto a la foto y otros que suben despacio por los costados; nunca sobre el texto */
  const hearts = $('.about-frente');
  if (hearts) {
    const ctx = hearts.getContext('2d'), sec = hearts.parentElement;
    const HEART = [[1, 0, 2, 1], [4, 0, 2, 1], [0, 1, 7, 2], [1, 3, 5, 1], [2, 4, 3, 1], [3, 5, 1, 1]], CROSS = [[1, 0, 1, 3], [0, 1, 3, 1]];
    const clamp = v => Math.min(1, Math.max(0, v)), rnd = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
    let W, H, list, cross, fly, avoid, t = 0;
    const size = () => {
      const r = sec.getBoundingClientRect(), d = Math.min(Math.ceil(devicePixelRatio || 1), 2);
      const p = $('.about-foto img', sec).getBoundingClientRect(), l = p.left - r.left, R = p.right - r.left, T = p.top - r.top, B = p.bottom - r.top;
      const under = $('.about-foto .hero-actions', sec).getBoundingClientRect().bottom - r.top;
      W = r.width; H = r.height;
      hearts.width = Math.round(W * d); hearts.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0);
      // cada uno: x, y, tamaño del píxel y opacidad
      list = W <= 760 ? [[Math.min(R + 4, W - 30), T + 34, 6, 1], [Math.min(R + 26, W - 20), T + 86, 3.4, .5], [l + 8, B - 26, 4.4, .8], [W - 40, H - 48, 4, .6]]
        : W < 1100 ? [[l + 6, T + 34, 6, 1], [R - 6, B - 40, 4.4, .8], [l + 40, under + 60, 5, .7], [l + 84, under + 96, 3.4, .45]]
        : [[l + 4, T + 58, 10, 1], [R - 4, B - 92, 8, .9], [R + 34, B - 40, 4, .5]];
      if (W >= 1100) list.forEach(h => { const m = h[2] * 4 + 8; h[0] = Math.min(W - m, Math.max(m, h[0])); });   // enteros, sin cortarse contra el borde
      cross = W < 1100 ? [] : [[R + 38, T + 120]];
      // lo que no se pisa: cada bloque de texto por su ancho real, los botones, los datos y la foto
      const box = n => { const g = document.createRange(); g.selectNodeContents(n); const q = g.getBoundingClientRect(); return [q.left - r.left, q.top - r.top, q.right - r.left, q.bottom - r.top]; };
      avoid = [...sec.querySelectorAll('.about-texto > .label, h1, .bio p, .facts, .about-foto .hero-actions')].map(box).concat([[l, T, R, B]]);
      // carriles por donde suben: [desde, hasta, cuántos, tamaño]
      const right = Math.max(...avoid.slice(0, -1).filter(q => q[1] < T + (B - T) * .6).map(q => q[2]));
      fly = W <= 760 ? [[Math.min(R + 14, W - 40), W - 14, 2, 3]] : W < 1100 ? [[12, l - 12, 2, 2.6], [W - l + 12, W - 12, 2, 2.6]] : [[16, l - 16, 4, 4.4], [right + 34, W - 18, 7, 4.4]];
    };
    const shape = (parts, x, y, u, color) => { const e = Math.round; ctx.fillStyle = color; parts.forEach(([a, b, w, h]) => ctx.fillRect(e(x + a * u), e(y + b * u), e(x + (a + w) * u) - e(x + a * u), e(y + (b + h) * u) - e(y + b * u))); };   // bordes en píxeles enteros
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      list.forEach(([x, y, u, a], i) => {   // flotan apenas y laten de a uno
        const k = u * (1 + .12 * Math.max(0, Math.sin(t * 1.7 + i * 5.2)) ** 6);
        shape(HEART, x + Math.sin(t * .5 + i * 2) * 3 - 3.5 * k, y + Math.sin(t * .7 + i * 1.7) * 6 - 3 * k, k, 'rgba(143,151,88,' + a + ')');
      });
      fly.forEach(([x0, x1, n, u], c) => {
        for (let i = 0; i < n; i++) {
          const life = (i + .6 * rnd(i, c)) / n + t * (.017 + .008 * rnd(i, c + 9)), p = life % 1, turn = Math.floor(life);   // cada vuelta, otro lugar y otro tamaño
          const k = u * (.7 + .5 * rnd(i + turn * 7, c + 3)), half = 3.5 * k;
          const x = x0 + half + rnd(i + turn * 7, c + 5) * Math.max(0, x1 - x0 - 2 * half) + Math.sin(t * .5 + i * 2.4) * Math.min(6, half), y = H + 20 - p * (H - 50);
          const gap = Math.min(...avoid.map(q => Math.max(q[0] - x, x - q[2], q[1] - y, y - q[3]))) - half;
          const a = (.3 + .3 * rnd(i + turn * 7, c + 7)) * clamp((y - 76) / 90) * clamp((H - y) / 70) * clamp((gap - 4) / 22);
          if (a > .02) i % 4 === 3 ? shape(CROSS, x - 1.5 * k, y - 1.5 * k, k, 'rgba(217,120,75,' + a + ')') : shape(HEART, x - half, y - 3 * k, k, 'rgba(143,151,88,' + a + ')');
        }
      });
      cross.forEach(([x, y]) => shape(CROSS, x - 7.5, y - 7.5, 5, 'rgba(217,120,75,.8)'));
    };
    size(); draw();
    new ResizeObserver(() => { size(); draw(); }).observe(sec);
    if (document.fonts) document.fonts.ready.then(() => { size(); draw(); });
    if (!reduceMotion) {
      let seen = true, last = 0;
      new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(sec);
      const loop = now => {
        requestAnimationFrame(loop);
        if (!seen || now - last < 40) return;          // ~24 cuadros por segundo: fluido y casi no consume
        t += Math.min(now - last, 200) / 1000; last = now;
        draw();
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
        anda(v).catch(() => {});
      }
      else frena(v);
    }), { threshold: .4 });
    minis.forEach(v => io.observe(v));
  }

  /* ---------- Tarjetas vivas: luz que se mueve y detalles animados solo mientras se ven ---------- */
  const stages = $$('.cases .stage');
  if (stages.length) {
    stages.forEach(s => {
      if (s.matches('.stage--mt, .stage--perchero, .stage--cu, .stage--bnc')) return;   // fondo liso, sin luz de color
      const luz = document.createElement('span');
      luz.className = 'stage-luz';
      luz.setAttribute('aria-hidden', 'true');
      s.prepend(luz);
    });
    if ('IntersectionObserver' in window && !reduceMotion) {
      const io = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('vivo', e.isIntersecting)), { threshold: .15 });
      stages.forEach(s => io.observe(s));
    }
  }

  /* ---------- CLEANUNIT_1: al pasar el mouse se prende el display y el producto acompaña apenas ----------
     Sin mouse (celular, tablet) se prende cuando la card está bien a la vista. */
  const cu = $('.stage--cu'), disp = $('.cu-disp');
  if (cu && disp && !reduceMotion && !(navigator.connection || {}).saveData) {
    const INTERFAZ = 2.8;               // segundo del video en que la interfaz ya está prendida: de ahí en más se repite
    let off;
    const baja = () => {
      if (disp.getAttribute('src')) return;
      disp.src = disp.dataset.encendido;
      disp.preload = 'auto';
    };
    const prende = () => {
      if (cu.classList.contains('on')) return;
      clearTimeout(off); baja();
      disp.currentTime = 0;
      cu.classList.add('on');
      anda(disp).catch(() => {});
    };
    const apaga = () => {
      cu.classList.remove('on');
      clearTimeout(off); off = setTimeout(() => frena(disp), 400);   // termina de apagarse y recién ahí frena
    };
    disp.addEventListener('ended', () => { if (cu.classList.contains('on')) { disp.currentTime = INTERFAZ; disp.play().catch(() => {}); } });
    cu.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') prende(); });
    cu.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') apaga(); });
    cu.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      prende();
      const r = cu.getBoundingClientRect();
      cu.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
      cu.style.setProperty('--my', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e], io) => { if (e.isIntersecting) { baja(); io.disconnect(); } }, { rootMargin: '200px' }).observe(cu);
      if (matchMedia('(hover: none)').matches) new IntersectionObserver(([e]) => { e.intersectionRatio >= .75 ? prende() : apaga(); }, { threshold: [.4, .75] }).observe(cu);
    }
  }

  /* ---------- Aero: las líneas de viento corren solo mientras la escena se ve ---------- */
  const escenas = $$('.kv-escena');
  if (escenas.length && 'IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('vivo', e.isIntersecting)), { threshold: .15 });
    escenas.forEach(s => io.observe(s));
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
    const cta = $('.lb-cta', lb);
    let list = [], idx = 0;

    // las láminas con texto ([data-movil]) tienen una versión vertical, para que se lean en el celular
    const fileOf = el => el.hasAttribute('data-movil') && innerWidth < innerHeight && innerWidth < 760 ? el.dataset.full.replace('.webp', '-m.webp') : el.dataset.full;
    const srcsetOf = src => src.includes('-m.webp') ? '' : src + ' 1x, ' + src.replace('.webp', '-2x.webp') + ' 2x';   // en alta para pantallas retina
    const render = () => {
      const el = list[idx];
      const src = fileOf(el);
      fig.replaceChildren();
      let media;
      if (el.dataset.type === 'video') {
        media = Object.assign(document.createElement('video'), { src, autoplay: true, loop: true, muted: true, playsInline: true });
      } else {
        media = Object.assign(document.createElement('img'), { alt: el.querySelector('img')?.alt || el.getAttribute('aria-label') || '' });
        if (el.hasAttribute('data-movil')) { media.className = 'lb-lamina'; media.srcset = srcsetOf(src); }
        media.src = src;
      }
      fig.append(media);
      counter.textContent = `${idx + 1} / ${list.length}`;
      if (cap) cap.textContent = el.matches('.screen:not([data-movil]), .zoom') ? (el.querySelector('img')?.alt || el.getAttribute('aria-label') || '') : '';
      // precargar la siguiente para que pasar de una a otra no parpadee
      const next = list[(idx + 1) % list.length];
      if (next && next.dataset.type !== 'video') { const pre = new Image(); if (next.hasAttribute('data-movil')) pre.srcset = srcsetOf(fileOf(next)); pre.src = fileOf(next); }
    };
    const step = d => { idx = (idx + d + list.length) % list.length; render(); };
    openLightbox = (items, el, demo) => {
      lb.classList.toggle('con-cta', !!(cta && demo));   // la presentación de una app lleva abajo el botón para probarla
      if (cta && demo) cta.href = demo;
      list = items; idx = Math.max(0, items.indexOf(el)); render(); lb.showModal();
    };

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
    // Al cambiar de categoría lo anterior se desvanece y lo nuevo entra de a uno, subiendo apenas
    let turno = 0;
    const change = async cat => {
      const n = ++turno;
      if (reduceMotion || !gallery.animate) return show(cat);
      items.forEach(i => i.getAnimations().forEach(a => a.cancel()));
      const sale = gallery.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: 'ease-out', fill: 'forwards' });
      await sale.finished.catch(() => {});
      if (n !== turno) return sale.cancel();
      show(cat);
      // El orden sigue la posición en pantalla (de arriba abajo), no el orden de las columnas
      const enPantalla = items.filter(i => !i.hidden).map(i => [i, i.getBoundingClientRect()]).filter(([, r]) => r.top < innerHeight && r.bottom > 0)
        .sort(([, a], [, b]) => a.top - b.top || a.left - b.left);
      enPantalla.forEach(([i], k) => i.animate(
        [{ opacity: 0, transform: 'translateY(18px) scale(.985)' }, { opacity: 1, transform: 'none' }],
        { duration: 520, delay: Math.min(k, 9) * 45, easing: 'cubic-bezier(.2, .7, .2, 1)', fill: 'backwards' }));
      sale.cancel();
    };
    tabs.forEach(b => b.addEventListener('click', () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      tabs.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      change(b.dataset.filter);
    }));
    show(tabs.find(b => b.getAttribute('aria-pressed') === 'true')?.dataset.filter);
    gallery.addEventListener('click', e => {
      const btn = e.target.closest('.g-item');
      if (btn) openLightbox(items.filter(i => !i.hidden && i.classList.contains('g-item')), btn);
    });
  }

  /* Presentación de una app: la abren el botón "Presentación", el título y la imagen de la tarjeta */
  $$('[data-screens]').forEach(btn => {
    const strip = document.getElementById(btn.dataset.screens);
    if (!strip) return;
    const items = $$('.screen', strip);
    btn.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;   // abrir en otra pestaña sigue llevando a la demo
      e.preventDefault();
      openLightbox(items, items[0], strip.dataset.demo);
    });
  });

  /* Láminas de un caso (planos, manual): cada grupo [data-zoom] se abre en el lightbox */
  $$('[data-zoom]').forEach(group => {
    const items = $$('.zoom', group);
    items.forEach(b => b.addEventListener('click', () => openLightbox(items, b)));
  });

  /* Año del footer */
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
