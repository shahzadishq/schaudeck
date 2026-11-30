(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = document.getElementById('nav');
  const progress = document.querySelector('.progress');

  // Split section headings into words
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

  // Reveal on scroll
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal, .split').forEach((el) => io.observe(el));

  // Counters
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

  // Scroll: nav state, progress bar, gentle parallax
  const parallax = [...document.querySelectorAll('[data-parallax]')];
  let lastY = 0, ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    nav.classList.toggle('is-scrolled', y > 40);
    nav.classList.toggle('is-hidden', y > 400 && y > lastY && !nav.classList.contains('is-open'));
    lastY = y;
    if (!reduce) {
      parallax.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const offset = (r.top + r.height / 2 - innerHeight / 2) * parseFloat(el.dataset.parallax);
        const target = el.tagName === 'IMG' ? el : (el.querySelector('img') || el);
        target.style.transform = `translate3d(0, ${offset}px, 0)`;
      });
    }
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  onScroll();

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

  // Rotating hero words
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

  const fine = matchMedia('(pointer: fine)').matches && !reduce;
  if (fine) {
    // Hero spotlight + layered mouse parallax
    const hero = document.querySelector('.hero1');
    const layers = [...document.querySelectorAll('#scene .layer')];
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      hero.style.setProperty('--x', px * 100 + '%'); hero.style.setProperty('--y', py * 100 + '%');
      layers.forEach((l) => { const d = +l.dataset.depth * 22; l.style.transform = `translate3d(${(px - .5) * -d}px, ${(py - .5) * -d}px, 0)`; });
    });
    hero.addEventListener('mouseleave', () => layers.forEach((l) => (l.style.transform = '')));

    // Magnetic buttons
    document.querySelectorAll('.magnetic').forEach((b) => {
      b.addEventListener('mousemove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`;
      });
      b.addEventListener('mouseleave', () => (b.style.transform = ''));
    });

    // 3D tilt cards with glare
    document.querySelectorAll('.card').forEach((c) => {
      c.addEventListener('transitionend', () => c.classList.contains('is-in') && c.classList.add('ready'), { once: true });
      setTimeout(() => c.classList.add('ready'), 2500);
      c.addEventListener('mousemove', (e) => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
        if (c.classList.contains('ready')) c.style.transform = `rotateY(${(x - .5) * 10}deg) rotateX(${(.5 - y) * 10}deg) translateY(-6px)`;
      });
      c.addEventListener('mouseleave', () => (c.style.transform = ''));
    });

    // Custom cursor
    const ring = document.createElement('div'); ring.className = 'cursor';
    const dot = document.createElement('div'); dot.className = 'cursor-dot';
    document.body.append(ring, dot);
    let mx = 0, my = 0, rx = 0, ry = 0;
    const lightZones = '.hero1, .hero3, .team, .footer, .marquee, .svc-row:hover, .svc-panel, .visit, .hero2__stat';
    addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; const lt = !!(e.target.closest && e.target.closest(lightZones)); ring.classList.toggle('is-light', lt); dot.classList.toggle('is-light', lt); dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%,-50%)`; document.body.classList.add('has-cursor'); });
    document.addEventListener('mouseleave', () => document.body.classList.remove('has-cursor'));
    const loop = () => { rx += (mx - rx) * .18; ry += (my - ry) * .18; ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`; requestAnimationFrame(loop); };
    loop();
    document.querySelectorAll('a, button, input, textarea, .card, .fan-card').forEach((el) => {
      el.addEventListener('mouseenter', () => ring.classList.add('is-hover'));
      el.addEventListener('mouseleave', () => ring.classList.remove('is-hover'));
    });
  }

  // ===== Design variants (hero / services) =====
  const params = new URLSearchParams(location.search);
  const setVariant = (group, v) => {
    v = String(v);
    if (!document.querySelector(`[data-variant="${group}"][data-v="${v}"]`)) v = '1';
    document.querySelectorAll(`[data-variant="${group}"]`).forEach((el) => (el.hidden = el.dataset.v !== v));
    document.querySelectorAll(`.switcher [data-set="${group}"]`).forEach((b) => b.classList.toggle('is-active', b.dataset.v === v));
    if (group === 'hero') document.body.classList.toggle('hero-light', v === '2');
    params.set(group, v);
    history.replaceState(null, '', `${location.pathname}?${params}${location.hash}`);
  };
  setVariant('hero', params.get('hero') || 1);
  setVariant('services', params.get('services') || 1);
  document.querySelectorAll('.switcher button').forEach((b) => b.addEventListener('click', () => {
    setVariant(b.dataset.set, b.dataset.v);
    if (b.dataset.set === 'services') document.getElementById('leistungen').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    else scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }));

  // Services V2: floating image preview following the cursor
  const preview = document.querySelector('.svc-preview');
  if (preview && fine) {
    const pimg = preview.querySelector('img');
    let tx = 0, ty = 0, cx = 0, cy = 0, on = false;
    document.querySelectorAll('.svc-row').forEach((row) => {
      row.addEventListener('mouseenter', () => { pimg.src = row.dataset.img; preview.classList.add('is-on'); on = true; });
      row.addEventListener('mouseleave', () => { preview.classList.remove('is-on'); on = false; });
      row.addEventListener('mousemove', (e) => { tx = e.clientX + 40; ty = e.clientY; if (!cx) { cx = tx; cy = ty; } });
    });
    const follow = () => { cx += (tx - cx) * .14; cy += (ty - cy) * .14; preview.style.transform = `translate(${cx}px, ${cy}px) translate(0,-50%) rotate(${on ? (tx - cx) * .05 : 0}deg)`; requestAnimationFrame(follow); };
    follow();
  }

  // Services V3: tabs with autoplay
  const tabsWrap = document.querySelector('.svc-tabs');
  if (tabsWrap) {
    const tabs = [...tabsWrap.querySelectorAll('.svc-tab')], panels = [...tabsWrap.querySelectorAll('.svc-panel')];
    let cur = 0, timer;
    const show = (i) => {
      cur = i;
      tabs.forEach((t, k) => { t.classList.toggle('is-active', k === i); if (k === i) { t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; } });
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

  // Contact form -> mailto (static hosting)
  document.getElementById('contactForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const subject = f.get('subject') || 'Anfrage über die Website';
    const body = `Name: ${f.get('name')}\nUnternehmen: ${f.get('company')}\nTelefon: ${f.get('phone')}\nE-Mail: ${f.get('email')}\n\n${f.get('message')}`;
    location.href = `mailto:steuerkanzlei@schaudeck-stb.de?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
})();
