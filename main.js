(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches && !reduce;
  const nav = document.getElementById('nav');
  const progress = document.querySelector('.progress');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const isShown = (el) => el && !el.closest('[hidden]');

  // ---------- Premium loader ----------
  const root = document.documentElement;
  const loader = document.querySelector('.loader');
  if (loader && root.classList.contains('is-loading')) {
    const pctEl = loader.querySelector('.loader__pct');
    const t0 = performance.now(), MIN = reduce ? 200 : 1300, MAX = 4500;
    const imgs = [...document.images].filter((i) => !i.closest('[hidden]') && i.loading !== 'lazy' && !i.closest('.loader'));
    let loaded = 0, done = false, shown = 0;
    const bump = () => loaded++;
    imgs.forEach((i) => { if (i.complete) bump(); else { i.addEventListener('load', bump, { once: true }); i.addEventListener('error', bump, { once: true }); } });
    const finish = () => (done = true);
    if (document.readyState === 'complete') finish(); else addEventListener('load', finish);
    setTimeout(finish, MAX);
    const leave = () => {
      loader.classList.add('is-leaving');
      root.classList.remove('is-loading');
      setTimeout(() => loader.remove(), 1500);
    };
    const tick = () => {
      const t = performance.now() - t0;
      const byImgs = imgs.length ? loaded / imgs.length : 1;
      const goal = done ? 1 : Math.min(0.92, Math.max(byImgs * 0.9, Math.min(t / 2600, 0.85)));
      shown += (goal - shown) * (done ? 0.2 : 0.08);
      if (goal - shown < 0.004) shown = goal;
      loader.style.setProperty('--lp', shown.toFixed(3));
      pctEl.textContent = Math.round(shown * 100) + '%';
      if (done && shown >= 1 && t >= MIN) return setTimeout(leave, 180);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } else {
    root.classList.remove('is-loading');
  }

  // ---------- Text splitting ----------
  const splitWords = (node, counter) => {
    [...node.childNodes].forEach((ch) => {
      if (ch.nodeType === 3) {
        const frag = document.createDocumentFragment();
        ch.textContent.split(/( +)/).forEach((part) => {
          if (!part) return;
          if (/^ +$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const i = document.createElement('span'); i.textContent = part; i.style.setProperty('--i', counter.n++);
          w.appendChild(i); frag.appendChild(w);
        });
        ch.replaceWith(frag);
      } else if (ch.nodeType === 1) splitWords(ch, counter);
    });
  };
  document.querySelectorAll('main h2.reveal').forEach((h) => {
    h.classList.remove('reveal'); h.classList.add('split'); splitWords(h, { n: 0 });
  });

  // ---------- Reveal on scroll ----------
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal, .split, .footer__mark').forEach((el) => io.observe(el));

  // ---------- Counters ----------
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, target = +el.dataset.count;
      countIO.unobserve(el);
      if (reduce) { el.textContent = target; return; }
      const dur = 1600, start = performance.now();
      const tick = (t) => {
        const p = Math.min((t - start) / dur, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach((el) => countIO.observe(el));

  // ---------- Scroll loop: nav, progress, parallax + section hooks ----------
  const parallax = [...document.querySelectorAll('[data-parallax]')];
  const totop = document.querySelector('.totop');
  const fab = document.querySelector('.fab-call');
  const scrollHooks = [];
  let lastY = 0, ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    const sp = max > 0 ? y / max : 0;
    progress.style.transform = `scaleX(${sp})`;
    totop.style.setProperty('--sp', sp.toFixed(4));
    totop.classList.toggle('is-on', y > 700);
    fab.classList.toggle('is-on', y > innerHeight * .9);
    nav.classList.toggle('is-scrolled', y > 40);
    nav.classList.toggle('is-hidden', y > 400 && y > lastY && !nav.classList.contains('is-open'));
    const dy = y - lastY;
    lastY = y;
    if (!reduce) {
      parallax.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const offset = (r.top + r.height / 2 - innerHeight / 2) * parseFloat(el.dataset.parallax);
        const target = el.tagName === 'IMG' ? el : (el.querySelector('img') || el);
        target.style.transform = `translate3d(0, ${offset}px, 0)`;
      });
      scrollHooks.forEach((fn) => fn(dy));
    }
    ticking = false;
  };
  const requestScroll = () => { if (!ticking) { requestAnimationFrame(() => onScroll()); ticking = true; } };
  addEventListener('scroll', requestScroll, { passive: true });
  addEventListener('resize', requestScroll);

  // Active nav link
  const links = [...document.querySelectorAll('.nav__links a[href^="#"]')];
  const secIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('section[id]').forEach((s) => secIO.observe(s));

  // Mobile menu
  const toggle = document.querySelector('.nav__toggle');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', open);
  });
  links.forEach((a) => a.addEventListener('click', () => { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', false); }));

  // ---------- Hero 1: rotating words ----------
  const words = [...document.querySelectorAll('.rotator__word')];
  const rot = document.querySelector('.rotator');
  if (words.length && !reduce) {
    let idx = 0;
    setInterval(() => {
      const prev = words[idx]; idx = (idx + 1) % words.length; const next = words[idx];
      prev.classList.remove('is-active'); prev.classList.add('is-out');
      next.classList.add('is-active');
      rot.setAttribute('aria-label', next.textContent);
      setTimeout(() => { prev.style.transition = 'none'; prev.classList.remove('is-out'); void prev.offsetWidth; prev.style.transition = ''; }, 850);
    }, 2600);
  }

  // ---------- Pointer effects (desktop) ----------
  if (fine) {
    const hero = document.querySelector('.hero1');
    const layers = [...document.querySelectorAll('#scene .layer')];
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      hero.style.setProperty('--x', px * 100 + '%'); hero.style.setProperty('--y', py * 100 + '%');
      layers.forEach((l) => { const d = +l.dataset.depth * 22; l.style.transform = `translate3d(${(px - .5) * -d}px, ${(py - .5) * -d}px, 0)`; });
    });
    hero.addEventListener('mouseleave', () => layers.forEach((l) => (l.style.transform = '')));

    document.querySelectorAll('.magnetic').forEach((b) => {
      b.addEventListener('mousemove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`;
      });
      b.addEventListener('mouseleave', () => (b.style.transform = ''));
    });

    document.querySelectorAll('.card').forEach((c) => {
      c.addEventListener('transitionend', () => c.classList.contains('is-in') && c.classList.add('ready'), { once: true });
      setTimeout(() => c.classList.add('ready'), 2500);
      c.addEventListener('mousemove', (e) => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
      });
    });

    // spotlight that follows the mouse (bento tiles, glow cards)
    document.querySelectorAll('.glow-card').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', e.clientX - r.left + 'px'); el.style.setProperty('--my', e.clientY - r.top + 'px');
      });
    });

    // custom cursor
    const ring = document.createElement('div'); ring.className = 'cursor';
    const dot = document.createElement('div'); dot.className = 'cursor-dot';
    document.body.append(ring, dot);
    let mx = 0, my = 0, rx = 0, ry = 0;
    const lightZones = '.hero1, .hero3, .hero5, .hero7, .team, .footer, .marquee, .svc-panel, .visit, .hero2__stat, .acc, .stack-card--red, .hs-card, .svc-glow, .future';
    addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; const lt = !!(e.target.closest && e.target.closest(lightZones)); ring.classList.toggle('is-light', lt); dot.classList.toggle('is-light', lt); dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%,-50%)`; document.body.classList.add('has-cursor'); });
    document.addEventListener('mouseleave', () => document.body.classList.remove('has-cursor'));
    const loop = () => { rx += (mx - rx) * .18; ry += (my - ry) * .18; ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`; requestAnimationFrame(loop); };
    loop();
    document.querySelectorAll('a, button, input, textarea, .card, .fan-card, .acc').forEach((el) => {
      el.addEventListener('mouseenter', () => ring.classList.add('is-hover'));
      el.addEventListener('mouseleave', () => ring.classList.remove('is-hover'));
    });
  }

  // ---------- Hero 5: slideshow ----------
  const h5 = document.querySelector('.hero5');
  if (h5) {
    const slides = [...h5.querySelectorAll('.h5slide')];
    const dots = [...h5.querySelectorAll('.h5dot')];
    const count = h5.querySelector('.hero5__count b');
    let cur = 0;
    const go = (i) => {
      i = (i + slides.length) % slides.length;
      if (i === cur) return;
      slides.forEach((s) => s.classList.remove('is-prev'));
      slides[cur].classList.remove('is-active'); slides[cur].classList.add('is-prev');
      slides[i].classList.add('is-active');
      dots.forEach((d, k) => { d.classList.toggle('is-active', k === i); d.classList.toggle('is-done', k < i); });
      count.textContent = String(i + 1).padStart(2, '0');
      cur = i;
    };
    dots.forEach((d, i) => {
      d.addEventListener('click', () => go(i));
      d.querySelector('i').addEventListener('animationend', () => { if (d.classList.contains('is-active')) go(cur + 1); });
    });
    h5.querySelector('.h5prev').addEventListener('click', () => go(cur - 1));
    h5.querySelector('.h5next').addEventListener('click', () => go(cur + 1));
    // swipe on touch
    let sx = null;
    h5.addEventListener('touchstart', (e) => (sx = e.touches[0].clientX), { passive: true });
    h5.addEventListener('touchend', (e) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1)); sx = null; });
  }

  // ---------- Hero 7: dot field canvas + typewriter ----------
  const h7 = document.querySelector('.hero7');
  if (h7) {
    const cv = h7.querySelector('canvas'), ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, dotsArr = [], running = false, t = 0;
    const mouse = { x: -9999, y: -9999 };
    const build = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = h7.clientWidth; H = h7.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gap = W < 700 ? 26 : 32; dotsArr = [];
      for (let y = gap / 2; y < H; y += gap) for (let x = gap / 2; x < W; x += gap) dotsArr.push({ x, y });
    };
    const draw = () => {
      if (!running) return;
      t += 0.012;
      ctx.clearRect(0, 0, W, H);
      for (const d of dotsArr) {
        const dx = d.x - mouse.x, dy = d.y - mouse.y, dist = Math.hypot(dx, dy);
        const f = Math.max(0, 1 - dist / 170);
        const wave = (Math.sin(d.x * 0.012 + t * 2) + Math.cos(d.y * 0.016 - t * 1.4)) * 0.5;
        const ox = dist ? (dx / dist) * f * 16 : 0, oy = dist ? (dy / dist) * f * 16 : 0;
        const r = 1.1 + f * 2.6 + wave * 0.35;
        ctx.globalAlpha = 0.16 + f * 0.6 + wave * 0.07;
        ctx.beginPath(); ctx.arc(d.x + ox, d.y + oy, Math.max(r, .4), 0, 6.283); ctx.fillStyle = '#fff'; ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    };
    const start = () => { if (running || !isShown(h7)) return; build(); running = true; if (reduce) { running = false; t = 0; drawStatic(); } else requestAnimationFrame(draw); };
    const drawStatic = () => { running = true; draw(); running = false; };
    const stop = () => (running = false);
    new IntersectionObserver((en) => en.forEach((e) => (e.isIntersecting ? start() : stop()))).observe(h7);
    addEventListener('resize', () => { if (isShown(h7)) build(); });
    h7.addEventListener('mousemove', (e) => { const r = h7.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    h7.addEventListener('mouseleave', () => { mouse.x = mouse.y = -9999; });
    document.addEventListener('variant', () => { stop(); start(); });

    const typer = h7.querySelector('.typer');
    const list = typer.dataset.words.split('|');
    if (!reduce) {
      let wi = 0, ci = list[0].length, del = true;
      const step = () => {
        const w = list[wi];
        if (del) { ci--; if (ci <= 0) { del = false; wi = (wi + 1) % list.length; } }
        else { ci++; if (ci >= list[wi].length) { del = true; typer.textContent = list[wi]; h7.querySelector('h1').setAttribute('aria-label', 'Wir machen Steuern ' + list[wi]); return setTimeout(step, 2200); } }
        typer.textContent = (del ? w : list[wi]).slice(0, ci);
        setTimeout(step, del ? 45 : 85);
      };
      setTimeout(step, 2600);
    }
  }

  // ---------- Services 2: tabs with autoplay ----------
  const tabsWrap = document.querySelector('.svc-tabs');
  if (tabsWrap) {
    const tabs = [...tabsWrap.querySelectorAll('.svc-tab')], panels = [...tabsWrap.querySelectorAll('.svc-panel')];
    let cur = 0, timer;
    const show = (i) => {
      cur = i;
      tabs.forEach((t, k) => t.classList.toggle('is-active', k === i));
      panels.forEach((p, k) => p.classList.toggle('is-active', k === i));
      const bar = tabs[i].querySelector('.svc-tab__bar'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
    };
    const play = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => { if (!tabsWrap.classList.contains('is-paused') && !tabsWrap.hidden) show((cur + 1) % tabs.length); }, 5000); };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { show(i); play(); });
      if (fine) t.addEventListener('mouseenter', () => { show(i); play(); });
    });
    tabsWrap.addEventListener('mouseenter', () => tabsWrap.classList.add('is-paused'));
    tabsWrap.addEventListener('mouseleave', () => tabsWrap.classList.remove('is-paused'));
    play();
  }

  // ---------- Services 3: accordion ----------
  const accs = [...document.querySelectorAll('.acc')];
  const openAcc = (a) => accs.forEach((x) => x.classList.toggle('is-active', x === a));
  accs.forEach((a) => {
    if (fine) a.addEventListener('mouseenter', () => openAcc(a));
    a.addEventListener('focus', () => openAcc(a));
    // on touch: first tap opens, second tap follows the link
    a.addEventListener('click', (e) => { if (!a.classList.contains('is-active')) { e.preventDefault(); openAcc(a); } });
  });

  // ---------- Services 4: stacking cards ----------
  const stack = document.querySelector('.svc-stack');
  const stackCards = stack ? [...stack.querySelectorAll('.stack-card')] : [];
  scrollHooks.push(() => {
    if (!isShown(stack)) return;
    stackCards.forEach((c, i) => {
      const inner = c.firstElementChild;
      const next = stackCards[i + 1];
      if (!next) { inner.style.setProperty('--s', 1); inner.style.setProperty('--b', 1); return; }
      const a = c.getBoundingClientRect(), b = next.getBoundingClientRect();
      const p = clamp(1 - (b.top - a.top) / a.height);
      inner.style.setProperty('--s', (1 - p * 0.06).toFixed(4));
      inner.style.setProperty('--b', (1 - p * 0.18).toFixed(4));
    });
  });

  // ---------- Services 5: horizontal scroll ----------
  const hs = document.querySelector('.svc-hscroll');
  const hsTrack = hs && hs.querySelector('.hs__track');
  const hsCards = hs ? [...hs.querySelectorAll('.hs-card')] : [];
  const hsBar = hs && hs.querySelector('.hs__bar');
  const hsPinned = () => !reduce && innerWidth > 820;
  const sizeHs = () => {
    if (!isShown(hs)) return;
    if (!hsPinned()) { hs.style.height = ''; return; }
    const dist = hsTrack.scrollWidth - innerWidth;
    hs.style.height = innerHeight + Math.max(dist, 0) + 'px';
  };
  let skew = 0;
  scrollHooks.push((dy) => {
    if (!isShown(hs) || !hsPinned()) return;
    const r = hs.getBoundingClientRect();
    const dist = hsTrack.scrollWidth - innerWidth;
    const p = clamp(-r.top / (r.height - innerHeight));
    hsTrack.style.transform = `translate3d(${-p * dist}px,0,0)`;
    hsBar.style.setProperty('--hp', p.toFixed(4));
    const inView = r.top <= 0 && r.bottom >= innerHeight;
    skew += ((inView ? clamp(dy * -0.12, -6, 6) : 0) - skew) * 0.3;
    hsCards.forEach((c) => c.style.setProperty('--skew', skew.toFixed(2) + 'deg'));
    clearTimeout(sizeHs.t); sizeHs.t = setTimeout(() => hsCards.forEach((c) => c.style.setProperty('--skew', '0deg')), 140);
  });
  addEventListener('resize', sizeHs);
  addEventListener('load', sizeHs);

  // ---------- Design variants + switcher ----------
  const params = new URLSearchParams(location.search);
  const switcher = document.querySelector('.switcher');
  const nameEl = switcher.querySelector('.switcher__name');
  const setVariant = (group, v, announce) => {
    v = String(v);
    if (!document.querySelector(`[data-variant="${group}"][data-v="${v}"]`)) v = '1';
    let shown;
    document.querySelectorAll(`[data-variant="${group}"]`).forEach((el) => { el.hidden = el.dataset.v !== v; if (!el.hidden) shown = el; });
    switcher.querySelectorAll(`[data-set="${group}"]`).forEach((b) => {
      const on = b.dataset.v === v;
      b.classList.toggle('is-active', on);
      if (on && announce) nameEl.textContent = `${group === 'hero' ? 'Hero' : 'Leistungen'} ${v} · ${b.dataset.name}`;
    });
    if (group === 'hero') { document.body.classList.toggle('hero-light', shown.hasAttribute('data-light')); document.body.dataset.hero = v; }
    params.set(group, v);
    history.replaceState(null, '', `${location.pathname}?${params}${location.hash}`);
    sizeHs();
    document.dispatchEvent(new Event('variant'));
    requestScroll();
  };
  setVariant('services', params.get('services') || 1, true);
  setVariant('hero', params.get('hero') || 1, true);
  switcher.querySelectorAll('button[data-set]').forEach((b) => b.addEventListener('click', () => {
    setVariant(b.dataset.set, b.dataset.v, true);
    if (b.dataset.set === 'services') document.getElementById('leistungen').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    else scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }));
  const swToggle = switcher.querySelector('.switcher__toggle');
  const setSw = (open) => { switcher.classList.toggle('is-closed', !open); swToggle.setAttribute('aria-expanded', open); };
  if (innerWidth <= 820) setSw(false);
  swToggle.addEventListener('click', () => setSw(switcher.classList.contains('is-closed')));

  // ---------- Contact form -> mailto (static hosting) ----------
  document.getElementById('contactForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const subject = f.get('subject') || 'Anfrage über die Website';
    const body = `Name: ${f.get('name')}\nUnternehmen: ${f.get('company')}\nTelefon: ${f.get('phone')}\nE-Mail: ${f.get('email')}\n\n${f.get('message')}`;
    location.href = `mailto:steuerkanzlei@schaudeck-stb.de?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  onScroll();
})();
