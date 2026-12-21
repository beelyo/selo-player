(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  root.classList.add('motion');

  const visible = new Set();
  const eye = new IntersectionObserver((list) => list.forEach((e) => visible[e.isIntersecting ? 'add' : 'delete'](e.target)), { threshold: .3 });
  const play = (el, every, tick) => {
    const demo = { until: 0, stop() { this.until = performance.now() + 8000; } };
    eye.observe(el);
    setInterval(() => { if (performance.now() > demo.until && visible.has(el) && !document.hidden) tick(); }, every);
    return demo;
  };
  const halo = (ring, box, target) => {
    const a = box.getBoundingClientRect(), b = target.getBoundingClientRect();
    ring.style.width = `${b.width + 8}px`;
    ring.style.height = `${b.height + 8}px`;
    ring.style.transform = `translate(${b.left - a.left - 4}px, ${b.top - a.top - 4}px)`;
  };
  const onResize = [];
  new ResizeObserver(() => onResize.forEach((f) => f())).observe(document.body);

  const progs = $$('.prog'), epg = $('.epg'), ring = $('.halo', epg);
  let cur = progs[0];
  const pick = (p, user) => {
    cur = p;
    progs.forEach((o) => { o.setAttribute('aria-pressed', o === p); o.tabIndex = o === p ? 0 : -1; });
    halo(ring, epg, p);
    $('.pick').setAttribute('aria-live', user ? 'polite' : 'off');
    $('#g-title').textContent = p.textContent;
    $('#g-info').textContent = p.dataset.info;
    $('#g-air').textContent = p.dataset.start === '0' ? 'En direct' : 'À venir';
    const box = $('.scroll');
    if (box.scrollWidth > box.clientWidth) box.scrollTo({ left: p.offsetLeft - 130, behavior: 'smooth' });
  };
  const press = (key, user) => {
    const row = +cur.dataset.row, same = progs.filter((o) => +o.dataset.row === row), i = same.indexOf(cur);
    const b = $(`.remote [data-k=${key}]`);
    b.classList.add('hit');
    setTimeout(() => b.classList.remove('hit'), 190);
    if (key === 'ok') { cur.parentElement.classList.toggle('fav'); return; }
    const next = key === 'left' ? same[i - 1] : key === 'right' ? same[i + 1]
      : progs.find((o) => +o.dataset.row === row + (key === 'down' ? 1 : -1) && +o.dataset.end > +cur.dataset.start);
    if (next) pick(next, user);
  };
  const script = ['right', 'down', 'left', 'down', 'ok', 'right', 'down', 'right', 'up', 'up', 'left', 'left', 'up', 'left', 'ok'];
  let beat = 0;
  const guide = play($('.epg-box'), 1150, () => press(script[beat++ % script.length]));
  $$('.remote button').forEach((b) => b.addEventListener('click', () => { guide.stop(); press(b.dataset.k, true); }));
  const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  progs.forEach((p) => p.addEventListener('click', () => { guide.stop(); pick(p, true); }));
  $('#direct').addEventListener('keydown', (e) => {
    if (!keys[e.key]) return;
    e.preventDefault();
    guide.stop();
    press(keys[e.key], true);
    if (e.target.closest('.epg')) cur.focus({ preventScroll: true });
  });
  onResize.push(() => halo(ring, epg, cur));

  const tabs = $$('[role=tab]'), scene = $('.scene'), glider = $('.glider');
  const kindsOf = ['tv', 'mac', 'win', 'iphone', 'android'];
  const devs = kindsOf.map((k) => $(`.${k}`, scene));
  const path = (k, scr) => `img/ecrans/${k}-${scr}.jpg`;
  let front = 0, warm = false;
  const slide = () => {
    const t = tabs[front];
    Object.assign(glider.style, { width: `${t.offsetWidth}px`, height: `${t.offsetHeight}px`, transform: `translate(${t.offsetLeft}px, ${t.offsetTop}px)` });
  };
  const open = (n) => {
    front = n;
    const scr = tabs[n].dataset.scr;
    tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1; });
    slide();
    const box = tabs[n].parentElement;
    if (box.scrollWidth > box.clientWidth) box.scrollTo({ left: tabs[n].offsetLeft - 90, behavior: 'smooth' });
    scene.setAttribute('aria-labelledby', tabs[n].id);
    $('.says').textContent = tabs[n].dataset.says;
    devs.forEach((d, i) => {
      const glass = $('.glass', d), img = new Image(), flat = i > 2;
      img.alt = '';
      img.src = path(kindsOf[i], scr);
      img.className = flat && scr === 'lecteur' ? 'next wide' : 'next';
      img.style.setProperty('--late', `${[0, .1, .18, .26, .32][i]}s`);
      img.decode().catch(() => {}).then(() => {
        if (front !== n) return;
        glass.append(img);
        if (flat) d.classList.toggle('turn', scr === 'lecteur');
        setTimeout(() => { while (glass.firstElementChild !== img && glass.contains(img)) glass.firstElementChild.remove(); }, 1300);
      });
    });
  };
  slide();
  new IntersectionObserver((l, o) => l.forEach((e) => {
    if (!e.isIntersecting || warm) return;
    warm = true;
    o.disconnect();
    tabs.slice(1).forEach((t) => kindsOf.forEach((k) => { new Image().src = path(k, t.dataset.scr); }));
  }), { rootMargin: '600px' }).observe(scene);
  const tour = play(scene, 3600, () => open((front + 1) % tabs.length));
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { tour.stop(); if (i !== front) open(i); });
    t.addEventListener('keydown', (e) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      tour.stop();
      open((to + tabs.length) % tabs.length);
      tabs[front].focus();
    });
  });
  onResize.push(slide);

  const launch = $('.launch'), chrono = $('.chrono b');
  const start = () => {
    launch.classList.remove('go');
    void launch.offsetWidth;
    launch.classList.add('go');
    const t0 = performance.now();
    const tick = (now) => {
      const real = Math.min(142, Math.max(0, now - t0) / 10);
      chrono.textContent = `${(real / 1000).toFixed(2).replace('.', ',')}\u00a0s`;
      if (real < 142) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  play(launch, 4200, start);

  const duel = $('.versus'), knob = $('input', duel);
  let held = 0;
  const place = (v) => duel.style.setProperty('--x', `${v}%`);
  ['input', 'pointerdown', 'keydown'].forEach((k) => knob.addEventListener(k, () => { held = performance.now() + 8000; place(knob.value); }));

  const gear = $('.gear'), list = $('.pickers'), rows = $$('button', list), ring2 = $('.halo', list);
  let at = 0;
  const hold = (n) => {
    at = n;
    rows.forEach((r, i) => r.setAttribute('aria-pressed', i === n));
    gear.dataset.g = rows[n].dataset.g;
    $$('.film img').forEach((i) => i.classList.toggle('on', i.dataset.g === rows[n].dataset.g));
    halo(ring2, list, rows[n]);
  };
  hold(0);
  const swap = play($('.room'), 2600, () => hold((at + 1) % rows.length));
  rows.forEach((r, i) => r.addEventListener('click', () => { swap.stop(); hold(i); }));
  onResize.push(() => halo(ring2, list, rows[at]));

  const kinds = $$('.kinds button'), lens = $('.lens'), spot = $('.halo', lens);
  let kind = 0;
  const look = (n) => {
    kind = n;
    kinds.forEach((k, i) => k.setAttribute('aria-pressed', i === n));
    const [x, y, w, h] = kinds[n].dataset.at.split(' ').map(Number);
    Object.assign(spot.style, { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });
    const z = Math.min(2.1, 84 / w);
    const move = (c) => clamp(50 - c * z, 100 - 100 * z, 0);
    lens.style.transform = `translate(${move(x + w / 2)}%, ${move(y + h / 2)}%) scale(${z})`;
  };
  look(0);
  const probe = play($('.scan'), 3000, () => look((kind + 1) % kinds.length));
  kinds.forEach((k, i) => k.addEventListener('click', () => { probe.stop(); look(i); }));

  const grid = $('.grid-box'), ring3 = $('.halo', grid);
  if (matchMedia('(hover: hover)').matches) {
    $$('.grid > div', grid).forEach((d) => d.addEventListener('pointerenter', () => { halo(ring3, grid, d); grid.classList.add('live'); }));
    grid.addEventListener('pointerleave', () => grid.classList.remove('live'));
  }

  const split = (el) => {
    const words = el.textContent.trim().split(/ +/);
    el.textContent = '';
    return words.map((w, i) => {
      const s = document.createElement('span');
      s.textContent = w;
      s.style.setProperty('--i', i);
      el.append(s, i < words.length - 1 ? ' ' : '');
      return s;
    });
  };
  const arc = $('.arc'), posters = $$('img', arc), n = posters.length;
  let turn = 0;
  const fan = () => {
    const small = innerWidth <= 860, R = arc.offsetHeight * (small ? 2.6 : 3.1);
    posters.forEach((img, i) => {
      const o = ((i - turn) % n + n * 1.5) % n - n / 2, a = o * (small ? .24 : .2);
      img.style.transform = `translate3d(${Math.sin(a) * R}px, 0, ${(1 - Math.cos(a)) * R * .85}px) rotateY(${-a * 57.3}deg)`;
      img.style.opacity = Math.abs(a) > 1.12 ? 0 : 1;
    });
  };
  onResize.push(fan);

  const rise = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); rise.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('main h2').forEach((h) => { split(h); h.classList.add('rise'); rise.observe(h); });
  const said = $('.words'), words = split(said);

  const hero = $('.hero'), pin = $('.pin'), pitch = $('.pin .text');
  const flock = $$('.fly').map((el) => ({ el, k: el.dataset.d }));
  const big = {
    tv: { from: [22, -7, 0, -15, .53], to: [0, 0, 0, 0, .94] },
    win: { from: [39, 17, 30, -22, 1], to: [96, 26, 760, -44, 1] },
    mac: { from: [9, 21, 150, 14, 1], to: [-70, 34, 820, 40, 1] },
    android: { from: [31, 23, 230, -16, 1], to: [44, 92, 900, -30, 1] },
    iphone: { from: [23.5, 25, 290, -6, 1], to: [-6, 104, 1000, 18, 1] },
  };
  const small = {
    tv: { from: [5, 6, 0, -14, .92], to: [0, 0, 0, 0, 1] },
    win: { from: [29, 25, 10, -20, 1], to: [120, 40, 700, -40, 1] },
    mac: { from: [-23, 26, 60, 16, 1], to: [-120, 46, 700, 40, 1] },
    android: { from: [19, 29, 130, -14, 1], to: [60, 110, 800, -30, 1] },
    iphone: { from: [-2, 30, 170, 6, 1], to: [-40, 120, 800, 20, 1] },
  };
  flock.forEach(({ el, k }, i) => el.firstElementChild.animate(
    [{ transform: `translate3d(${[60, 0, -50, 40, -20][i]}vw, 70vh, -900px) rotateY(${[-80, 0, 70, -120, 120][i]}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 1500, delay: { tv: 0, mac: 170, win: 260, iphone: 380, android: 460 }[k], easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' }));
  [...pitch.children].forEach((c, i) => c.animate(
    [{ transform: 'translateY(34px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 900, delay: 120 + i * 110, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' }));
  eye.observe(duel);
  let mx = 0, my = 0, px = 0, py = 0, p = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } }, { passive: true });

  let spin = 0, grab = null, lastY = scrollY;
  arc.addEventListener('pointerdown', (e) => { grab = e.clientX; arc.setPointerCapture(e.pointerId); });
  arc.addEventListener('pointermove', (e) => { if (grab !== null) { spin = (grab - e.clientX) / 190; turn += spin; grab = e.clientX; } });
  ['pointerup', 'pointercancel'].forEach((k) => arc.addEventListener(k, () => { grab = null; }));

  let then = performance.now();
  const frame = (now) => {
    const dt = Math.min(50, now - then) / 16.7, vh = innerHeight, vw = innerWidth;
    then = now;
    const narrow = vw <= 860;
    const hr = hero.getBoundingClientRect();
    if (hr.bottom > 0) {
      const target = clamp(-(hr.top - 77) / (hr.height - pin.offsetHeight));
      p = mix(p, target, 1 - Math.pow(.82, dt));
      px = mix(px, mx, .06 * dt);
      py = mix(py, my, .06 * dt);
      const t = ease(clamp(p / .84)), rest = 1 - t, map = narrow ? small : big;
      flock.forEach(({ el, k }, i) => {
        const { from, to } = map[k], v = from.map((f, x) => mix(f, to[x], t));
        const bob = Math.sin(now / 1500 + i * 1.9) * rest, deep = 1 + v[2] / 160;
        el.style.transform = `translate3d(${v[0] - px * deep * 1.5 * rest}vw, ${v[1] - py * deep * 1.5 * rest + bob * .8}vh, ${v[2]}px) rotateX(${(5 - py * 8) * rest}deg) rotateY(${v[3] + px * 10 * rest}deg) rotateZ(${bob * .5}deg) scale(${v[4]})`;
        if (k !== 'tv') el.style.opacity = clamp((1 - t) * 2.6);
      });
      pitch.style.opacity = clamp(1 - p * 3.6);
      pitch.style.transform = `translateY(${p * -170}px)`;
      pitch.style.visibility = p > .3 ? 'hidden' : '';
      flock[1].el.style.setProperty('--lit', clamp((p - .66) * 4));
    }
    const dy = scrollY - lastY;
    lastY = scrollY;
    const ar = arc.getBoundingClientRect();
    if (ar.bottom > -100 && ar.top < vh + 100) {
      if (grab === null) { spin = mix(spin, 0, .06 * dt); turn += .0045 * dt + spin * dt * .6 + clamp(dy, -60, 60) * .0016; }
      fan();
    }
    if (now > held && visible.has(duel)) {
      const v = 50 + Math.sin(now / 1700) * 27;
      knob.value = v;
      place(v);
    }
    const sr = said.getBoundingClientRect();
    if (sr.top < vh && sr.bottom > 0) {
      const q = clamp((vh * .82 - sr.top) / (vh * .42 + sr.height * .4)) * (words.length + 3);
      words.forEach((w, i) => w.style.setProperty('--on', clamp((q - i) / 3)));
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
