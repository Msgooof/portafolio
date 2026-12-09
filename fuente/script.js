  // ── Ornamento y scroll: marcas de tonos, tonos y fotos ──
  const capa = document.getElementById('ornamentos');
  const sinMov = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TIEMPO = 60000 / 72;                      // un tiempo a 72 bpm
  document.documentElement.style.setProperty('--tiempo', `${Math.round(TIEMPO)}ms`);
  const CABECERA = 68;
  const TONOS = [22, 45, 70, 100];
  const pag = el => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
  const pieza = (cls, css) => { const d = document.createElement('div'); d.className = cls; Object.assign(d.style, css); capa.appendChild(d); return d; };
  const px = n => `${Math.round(n)}px`;
  const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  // Un color por cosa.
  const colorDe = el => el.classList.contains('c-kharo') ? 'azul-kharo' : el.classList.contains('c-alejandria') ? 'plano-naranja'
                      : el.classList.contains('c-p3') ? 'plano-morado' : el.classList.contains('contacto') ? 'tinta' : null;
  const tono = (c, k) => k >= 100 ? `var(--${c})` : `color-mix(in srgb, var(--${c}) ${k}%, var(--papel))`;

  // ── Marcas de tonos: corte en las esquinas, registro y la barra del proyecto al 100, 70, 45 y 22 % ──
  // Se dibujan al entrar en pantalla la primera vez; al volver a medir (abrir un caso, cambiar el ancho) aparecen ya puestas.
  let ojosMarcas = [];
  const marcas = (animar) => {
    ojosMarcas.forEach(o => o.disconnect()); ojosMarcas = []; capa.replaceChildren();
    const L = 22, sep = 10;
    document.querySelectorAll('.caso-cabeza, .hueco.ancha, .contacto, .filas, .bandas').forEach(el => {
      if (!el.offsetParent) return;
      const r = pag(el), ps = [];
      [[r.x, r.y, -1, -1], [r.x + r.w, r.y, 1, -1], [r.x, r.y + r.h, -1, 1], [r.x + r.w, r.y + r.h, 1, 1]].forEach(([x, y, sx, sy]) => {
        ps.push(pieza('corte', { left: px(sx < 0 ? x - sep - L : x + sep), top: px(y - .5), width: px(L), height: '1px', transformOrigin: sx < 0 ? 'right' : 'left' }));
        ps.push(pieza('corte', { left: px(x - .5), top: px(sy < 0 ? y - sep - L : y + sep), width: '1px', height: px(L), transformOrigin: sy < 0 ? 'bottom' : 'top' }));
      });
      if (el.matches('.caso-cabeza, .contacto')) ps.push(pieza('registro', { left: px(r.x + r.w / 2 - 11), top: px(r.y - 40) }));
      const c = colorDe(el);
      if (el.matches('.caso-cabeza') && c) {
        const b = pieza('barra', { left: px(r.x + r.w - 5 * 20 - 12), top: px(r.y + r.h + 14) });
        [...TONOS].reverse().forEach(k => { const i = document.createElement('i'); i.style.background = tono(c, k); b.appendChild(i); });
        const t = document.createElement('i'); t.style.background = 'var(--tinta)'; b.appendChild(t);
        ps.push(b);
      }
      if (!animar || sinMov) return;
      ps.forEach(p => p.classList.add('oculta'));
      const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect();
        ps.forEach((p, n) => setTimeout(() => p.classList.remove('oculta'), n * 60)); }, { threshold: .3 });
      o.observe(el); ojosMarcas.push(o);
    });
  };

  // ── Tonos ──
  // El avance de un bloque es cuánto de él se ve: 0 al asomar, 1 cuando se ve entero o llena el 60 % de la pantalla.
  // Mientras siga en pantalla no baja de escalón; vuelve a pálido solo cuando sale del todo por abajo.
  const bloques = [...document.querySelectorAll('.fila, .banda, .caso-cabeza, .contacto')].filter(colorDe)
    .map(el => ({ el, c: colorDe(el), paso: -1 }));
  const visto = el => { const r = el.getBoundingClientRect();
    const dentro = Math.min(r.bottom, innerHeight) - Math.max(r.top, CABECERA);
    return lim(dentro / Math.min(r.height, (innerHeight - CABECERA) * .6)); };
  const pintaBloque = (b, paso) => {
    if (paso === b.paso) return; b.paso = paso;
    const k = TONOS[paso];
    b.el.style.backgroundColor = tono(b.c, k);
    if (k < 100) b.el.style.setProperty('color', 'var(--tinta)', 'important'); else b.el.style.removeProperty('color');
  };
  const tonos = () => bloques.forEach(b => {
    const r = b.el.getBoundingClientRect();
    if (r.top >= innerHeight) { pintaBloque(b, 0); return; }          // salió por abajo: vuelve a empezar
    const paso = Math.min(3, Math.floor(visto(b.el) * 4 + .001));
    pintaBloque(b, Math.max(paso, b.paso));
  });

  // La barra de lectura: cinco cuadros que se llenan con lo leído, en el color del caso o del contacto; fuera de ellos, gris.
  const barra = document.createElement('div'); barra.className = 'lectura'; barra.setAttribute('aria-hidden', 'true');
  barra.innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
  document.querySelector('.cabecera nav').append(barra);
  const cuadros = [...barra.children];
  const secciones = [...document.querySelectorAll('.caso, .contacto')];
  const lectura = () => {
    const centro = innerHeight / 2;
    const s = secciones.find(el => { const r = el.getBoundingClientRect(); return r.top < centro && r.bottom > centro; });
    const c = s ? colorDe(s.querySelector('.caso-cabeza') || s) : 'gris';
    const p = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
    cuadros.forEach((q, n) => { q.style.backgroundColor = p * 5 > n + .5 ? `var(--${c})` : ''; });
  };

  // ── Fotos (con inercia) ──
  // Cada efecto tiene una meta que sale del scroll y un valor actual que se le acerca un 14 % por fotograma.
  const avance = (el, hasta = .35) => { const r = el.getBoundingClientRect(); return lim((innerHeight - r.top) / (innerHeight * (1 - hasta))); };
  const efectos = [];
  document.querySelectorAll('.fotos').forEach(grupo => {
    let n = 0;
    grupo.querySelectorAll('.hueco').forEach(el => {
      const img = el.querySelector('img'), pie = el.querySelector('figcaption');
      if (el.classList.contains('ancha')) {
        // La foto ancha entra recortada por los lados y se abre a todo el ancho; el pie sigue al recorte.
        efectos.push({ meta: () => avance(el, .3), aplica: p => { const m = (1 - p) * 16, v = m * .6;
          el.style.clipPath = `inset(${v.toFixed(2)}% ${m.toFixed(2)}%)`;
          if (pie) { pie.style.left = `${m.toFixed(2)}%`; pie.style.bottom = `${v.toFixed(2)}%`; }
          if (img) img.style.transform = `scale(${(1 + (1 - p) * .12).toFixed(4)})`; } });
      } else {
        // Las pequeñas suben desde abajo, una columna tras otra.
        const retraso = n++ * .06;
        efectos.push({ meta: () => lim(avance(el, .45) * 1.15 - retraso), aplica: p => {
          el.style.clipPath = `inset(${((1 - p) * 30).toFixed(2)}% 0 0 0)`;
          if (img) img.style.transform = `scale(${(1 + (1 - p) * .12).toFixed(4)})`; } });
      }
    });
  });
  // El número de cada caso sube hasta 32 px: va más rápido que la página y nunca toca el titular.
  document.querySelectorAll('.caso-cabeza .num').forEach(num => {
    const cab = num.closest('.caso-cabeza');
    efectos.push({ meta: () => lim((innerHeight - cab.getBoundingClientRect().top) / innerHeight), aplica: p => {
      num.style.transform = `translateY(${(-32 * p).toFixed(2)}px)`; } });
  });

  let rafId = 0;
  const fotograma = () => {
    let sigue = false;
    efectos.forEach(e => { const meta = e.meta(), d = meta - e.cur;
      if (Math.abs(d) > .001) { e.cur += d * .14; sigue = true; } else e.cur = meta;
      e.aplica(e.cur); });
    rafId = sigue ? requestAnimationFrame(fotograma) : 0;
  };
  const alScroll = () => { tonos(); lectura(); if (!sinMov && !rafId) rafId = requestAnimationFrame(fotograma); };

  // Arranque: estado inicial calculado ya, sin animar y sin esperar a las letras (así no hay destello).
  if (sinMov) {
    bloques.forEach(b => b.el.classList.remove('tonal'));
    lectura(); addEventListener('scroll', lectura, { passive: true });
  } else {
    tonos(); bloques.forEach(b => b.el.classList.add('tonal'));
    efectos.forEach(e => { e.cur = e.meta(); e.aplica(e.cur); });
    lectura();
    addEventListener('scroll', alScroll, { passive: true });
    addEventListener('resize', alScroll);
  }
  // Las marcas miden posiciones: se montan con las letras cargadas y solo ellas se vuelven a medir.
  document.fonts.ready.then(() => marcas(true));
  let espera; const remide = () => { clearTimeout(espera); espera = setTimeout(() => { marcas(false); alScroll(); }, 150); };
  let anchoPrevio = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== anchoPrevio) { anchoPrevio = innerWidth; remide(); } });
  document.addEventListener('toggle', remide, true);

  // Aparecer al entrar en pantalla.
  const obs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visto'); obs.unobserve(e.target); }
  }), { threshold: .2 });
  document.querySelectorAll('.aparece').forEach(el => obs.observe(el));

  // Las cifras ruedan una vez (dura un tiempo: 500 ms).
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const obsC = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, fin = +el.dataset.cifra, t0 = performance.now();
      const paso = t => { const k = Math.min(1, (t - t0) / 500);
        el.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso); obsC.unobserve(el);
    }), { threshold: .6 });
    document.querySelectorAll('[data-cifra]').forEach(el => obsC.observe(el));
  }
