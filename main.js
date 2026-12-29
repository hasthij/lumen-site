(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

  // Scroll reveal
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .12, rootMargin: '0px 0px -5% 0px' });
  $$('.reveal, .bars').forEach(el => io.observe(el));

  // Nav: progress line and border once scrolled
  const nav = $('#nav');
  let tick = false;
  const onScroll = () => {
    if (tick) return; tick = true;
    requestAnimationFrame(() => {
      const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      nav.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
      nav.classList.toggle('scrolled', y > 8);
      tick = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Count-up
  const fmt = (el, v) => { el.textContent = (el.dataset.prefix || '') + v.toFixed(+el.dataset.dec || 0) + (el.dataset.suffix || ''); };
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const el = e.target, to = +el.dataset.count;
    if (reduce || !to) return fmt(el, to);
    const t0 = performance.now(), dur = 1300;
    const step = t => {
      const p = Math.min((t - t0) / dur, 1);
      fmt(el, to * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: .5 });
  $$('[data-count]').forEach(el => { fmt(el, 0); cio.observe(el); });

  // Typing: real launcher frames captured at every keystroke
  const F = { a: 7, b: 7 }; // frames 0..n per query ("spotify", "=24*7+3")
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // Every frame is a decoded <img> layer: showing one is a class toggle, no re-decode or layout.
  const buildFrames = (box, keys) => {
    box.replaceChildren();
    const m = {};
    for (const k of keys) for (let i = 0; i <= F[k]; i++) {
      const im = Object.assign(new Image(), { src: `shots/type-${k}-${i}.png`, alt: '', decoding: 'async' });
      box.append(im); m[k + i] = im;
    }
    let cur = null;
    return key => { if (cur === m[key]) return; cur?.classList.remove('on'); cur = m[key]; cur?.classList.add('on'); };
  };
  const visible = el => { const s = { v: true }; new IntersectionObserver(([e]) => { s.v = e.isIntersecting; }).observe(el); return s; };

  // Hero desk: types "spotify", then a calculation, forever
  const heroBox = $('#heroType'), desk = $('.desk');
  const setHero = buildFrames(heroBox, ['a', 'b']);
  const heroVis = visible(desk);
  (async function heroTyping() {
    if (reduce) { setHero('a' + F.a); return; }
    setHero('a0');
    await sleep(2200);
    for (;;) for (const k of ['a', 'b']) {
      for (let i = 0; i <= F[k]; i++) { while (!heroVis.v || document.hidden) await sleep(300); setHero(k + i); await sleep(i === 0 ? 900 : 120 + Math.random() * 70); }
      await sleep(2600);
      for (let i = F[k] - 1; i >= 0; i--) { setHero(k + i); await sleep(38); }
      await sleep(500);
    }
  })();

  // Bento launcher card: looping "=24*7+3"
  const bentoBox = $('#bentoType');
  if (bentoBox) {
    const setB = buildFrames(bentoBox, ['b']);
    const bv = visible(bentoBox);
    (async function loop() {
      if (reduce) { setB('b' + F.b); return; }
      setB('b0');
      for (;;) {
        for (let i = 0; i <= F.b; i++) { while (!bv.v || document.hidden) await sleep(300); setB('b' + i); await sleep(i === 0 ? 700 : 140 + Math.random() * 70); }
        await sleep(2400);
        for (let i = F.b - 1; i >= 0; i--) { setB('b' + i); await sleep(40); }
        await sleep(400);
      }
    })();
  }

  // Screenshot stacks
  const show = (stack, i) => $$(':scope>.shot', stack).forEach((s, k) => s.classList.toggle('on', k === i));
  if (!reduce) {
    $$('[data-cycle]').forEach(stack => {
      const n = $$(':scope>.shot', stack).length, v = visible(stack); let i = 0;
      setInterval(() => { if (v.v && !document.hidden) show(stack, i = (i + 1) % n); }, +stack.dataset.cycle);
    });
  }

  // Scroll-driven story: the pinned stage plays the same real frames as you scroll
  const sec = $('#demo');
  if (sec) {
    const steps = $$('.story li', sec), stage = $('.stage2', sec), setLaunch = buildFrames($('#scLaunch'), ['a', 'b']), isl = $('#scIsl');
    show(isl, 0);
    const N = steps.length;
    let lastKey = '';
    const draw = () => {
      const r = sec.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 0.9999);
      const s = Math.floor(p * N), local = p * N - s;
      sec.style.setProperty('--sp', p.toFixed(3));
      steps.forEach((li, k) => li.classList.toggle('on', k === s));
      let key;
      if (s === 0) key = local < .45 ? 'keys' : 'a0';
      else if (s === 1) key = 'a' + (1 + Math.floor(clamp(local / .85, 0, 1) * (F.a - .01)));
      else if (s === 2) key = local < .12 ? 'b0' : 'b' + (1 + Math.floor(clamp((local - .12) / .75, 0, 1) * (F.b - .01)));
      else key = 'i' + (s - 3);
      if (key === lastKey) return; lastKey = key;
      stage.classList.toggle('keys', key === 'keys');
      stage.classList.toggle('mode-isl', key[0] === 'i');
      if (key[0] === 'a' || key[0] === 'b') setLaunch(key);
      if (key === 'keys') setLaunch('a0');
      if (key[0] === 'i') show(isl, +key.slice(1));
    };
    if (reduce) { steps.forEach(li => li.classList.add('on')); stage.classList.remove('keys'); setLaunch('a' + F.a); }
    else { addEventListener('scroll', draw, { passive: true }); addEventListener('resize', draw); draw(); }
  }

  // Tabbed showcases (island tabs, settings pages): segmented control with a sliding pill
  $$('[data-tabs]').forEach(root => {
    const stack = $('.tabbed', root), seg = $('.seg', root);
    const shots = $$(':scope>.shot', stack);
    const pill = Object.assign(document.createElement('span'), { className: 'pill' });
    seg.append(pill);
    let cur = 0, auto = !!root.dataset.auto;
    const btns = shots.map((s, i) => {
      const b = Object.assign(document.createElement('button'), { textContent: s.dataset.t, type: 'button' });
      b.setAttribute('role', 'tab');
      b.addEventListener('click', () => { auto = false; go(i); });
      seg.append(b); return b;
    });
    const place = () => {
      const b = btns[cur];
      pill.style.width = b.offsetWidth + 'px'; pill.style.height = b.offsetHeight + 'px';
      pill.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`;
    };
    const go = i => {
      cur = i; show(stack, i);
      btns.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); });
      place();
    };
    go(0);
    addEventListener('resize', place);
    document.fonts?.ready.then(place);
    if (!reduce && root.dataset.auto) {
      const v = visible(root);
      setInterval(() => { if (auto && v.v && !document.hidden) go((cur + 1) % shots.length); }, +root.dataset.auto);
    }
  });
})();
