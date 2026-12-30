// The portrait drawn in numbers, the viewfinder, and the page's animations.
{
  const $ = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calm) document.documentElement.classList.add('move');

  /* Portrait: every figure below is stated on this page or in Hindalco's published results */
  const figures = '790 2117 110 20 10 4 5 7 15 24410 10250 274944 38097 13391 2024 2026 2027 '.replaceAll(' ', '');
  const box = document.querySelector('.portrait'), canvas = box.querySelector('canvas'), pen = canvas.getContext('2d');
  const { cols, rows, light } = PORTRAIT;
  let done = calm ? 1 : 0;
  const draw = (now = 0) => {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, w, h);
    const cw = w / cols, ch = h / rows;
    pen.font = `650 ${ch * 1.22}px "Anek Latin", sans-serif`;
    pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillStyle = '#fff';
    for (let i = 0; i < light.length; i++) {
      const x = i % cols, y = Math.floor(i / cols), v = parseInt(light[i], 16) / 15;
      const settled = done >= 1 || y / rows < done * 1.3 - .3 * ((x * 7 + y * 13) % 10) / 10;
      pen.globalAlpha = settled ? .05 + .95 * v ** 1.5 : .16;
      pen.fillText(settled ? figures[i % figures.length] : (i * 7 + Math.floor(now / 60)) % 10, (x + .5) * cw, (y + .5) * ch);
    }
  };
  const start = performance.now();
  const count = now => { done = Math.min((now - start) / 1500, 1); draw(now); if (done < 1) requestAnimationFrame(count); };
  document.fonts.load('650 12px "Anek Latin"').then(() => calm ? draw() : requestAnimationFrame(count));

  /* Viewfinder: a window onto the photo that follows the pointer and returns to the face */
  const finder = box.querySelector('.finder'), photo = finder.querySelector('img');
  const place = () => {
    const c = canvas.getBoundingClientRect(), f = finder.getBoundingClientRect();
    photo.style.width = c.width + 'px'; photo.style.height = c.height + 'px';
    photo.style.left = c.left - f.left + 'px'; photo.style.top = c.top - f.top + 'px';
  };
  const follow = until => { place(); if (performance.now() < until) requestAnimationFrame(() => follow(until)); };
  const move = e => {
    const b = box.getBoundingClientRect(), f = finder.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - b.left - f.width / 2, b.width - f.width));
    const y = Math.max(0, Math.min(e.clientY - b.top - f.height / 2, b.height - f.height));
    finder.classList.remove('rest');
    finder.style.setProperty('--x', x + 'px'); finder.style.setProperty('--y', y + 'px');
    follow(performance.now() + 260);
  };
  const home = () => {
    finder.classList.add('rest');
    finder.style.removeProperty('--x'); finder.style.removeProperty('--y');
    follow(performance.now() + 1000);
  };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', move);
  box.addEventListener('pointerleave', home);
  box.addEventListener('pointercancel', home);
  new ResizeObserver(() => { place(); if (done >= 1) draw(); }).observe(canvas);
  place();

  /* Hem & Him film: plays while it is on screen, unless the visitor paused it or prefers less motion */
  const film = document.querySelector('.film video'), button = document.querySelector('.film .play');
  let wanted = !calm;
  const label = () => { button.textContent = film.paused ? 'Play' : 'Pause'; };
  film.addEventListener('play', label); film.addEventListener('pause', label);
  button.addEventListener('click', () => { wanted = film.paused; wanted ? film.play() : film.pause(); });
  new IntersectionObserver(([e]) => { if (e.isIntersecting && wanted) film.play().catch(() => {}); else film.pause(); }, { threshold: .25 }).observe(film);

  /* Levr phone: scrolls itself while on screen, with the same rules */
  const phone = document.querySelector('.phone'), scroller = document.querySelector('.device .play');
  let browsing = !calm, visible = false;
  const set = () => { phone.classList.toggle('on', browsing && visible); scroller.textContent = browsing ? 'Pause' : 'Scroll'; };
  scroller.addEventListener('click', () => { browsing = !browsing; set(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; set(); }, { threshold: .3 }).observe(phone);

  if (!calm && 'IntersectionObserver' in window) {
    // Numbers count up to the figure already written in the page
    const tally = el => {
      const text = el.textContent, end = Number(text.replace(/\D/g, '')), from = performance.now();
      const step = now => {
        const t = Math.min((now - from) / 1300, 1), n = Math.round(end * (1 - (1 - t) ** 4));
        el.textContent = t < 1 ? text.replace(/[\d,]+/, n.toLocaleString('en-US')) : text;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const seen = new IntersectionObserver(all => all.filter(e => e.isIntersecting).forEach(({ target }) => {
      seen.unobserve(target);
      target.classList.replace('wait', 'seen');
      const n = target.matches('[data-count]') ? target : target.querySelector('dd');
      if (n) tally(n);
    }), { rootMargin: '0px 0px -8% 0px' });
    $('.brief h2, .figures > div, .looking, .top > *, .shot, .pair > div, .stack > *, .charts h3, .charts p, .bar i, .strip img, .sahu > div, .story h2, tbody tr, tfoot tr, .details > div, .how h2, .three > div, footer h2, .ways a').forEach(el => {
      if (el.matches('.figures > div, .pair > div, .strip img, .three > div, .ways a')) el.style.setProperty('--d', [...el.parentElement.children].indexOf(el));
      el.classList.add('wait');
      seen.observe(el);
    });

    // Tall projects pause when their end reaches the bottom of the window, then the next one covers them
    const pages = $('main > section');
    const stick = () => pages.forEach(s => s.style.setProperty('--stick', Math.min(0, innerHeight - s.offsetHeight) + 'px'));
    const watch = new ResizeObserver(stick);
    pages.forEach(s => watch.observe(s));
    addEventListener('resize', stick);
  }
}
