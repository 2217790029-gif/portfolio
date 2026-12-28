/* Portfolio 2026 — shared, dependency-free interactions */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- images: keep the sketch plate visible until (or unless) the real file loads ---------- */
  const markMissing = (img) => img.classList.add('is-missing');
  $$('.frame > img').forEach((img) => {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) markMissing(img);
    img.addEventListener('error', () => markMissing(img));
  });

  /* ---------- 百家衣: 108 swatches, one missing ---------- */
  const swatches = ['#2b46b0', '#5b6fc4', '#d6dcf0', '#1d1b22', '#e8e0cd', '#a99c80', '#c9bfa8', '#3a3f6e', '#f3eee3', '#8f9fe0'];
  let seed = 13;
  const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const pattern = (a, b) => {
    const r = rand();
    if (r < 0.42) return a;
    if (r < 0.58) return `repeating-linear-gradient(45deg, ${a} 0 3px, ${b} 3px 6px)`;
    if (r < 0.72) return `repeating-linear-gradient(0deg, ${a} 0 2px, ${b} 2px 5px)`;
    if (r < 0.86) return `radial-gradient(circle at 50% 50%, ${b} 1.3px, transparent 1.6px) 0 0 / 6px 6px, ${a}`;
    return `repeating-conic-gradient(${a} 0 25%, ${b} 0 50%) 0 0 / 8px 8px`;
  };
  $$('[data-quilt]').forEach((quilt) => {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 108; i++) {
      const cell = document.createElement('span');
      if (i === 58) cell.className = 'is-gap';
      else cell.style.background = pattern(pick(swatches), pick(swatches));
      frag.appendChild(cell);
    }
    quilt.appendChild(frag);
  });

  /* ---------- floating bubbles (symbiosis) ---------- */
  $$('[data-bubbles]').forEach((box) => {
    const n = Number(box.dataset.bubbles) || 9;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const b = document.createElement('span');
      b.className = 'bubble';
      const size = 18 + Math.random() * 90;
      b.style.width = size + 'px';
      b.style.height = size + 'px';
      b.style.left = (4 + Math.random() * 90) + '%';
      b.style.setProperty('--t', (11 + Math.random() * 12) + 's');
      b.style.setProperty('--d', (-Math.random() * 16) + 's');
      b.style.setProperty('--x', (Math.random() * 70 - 35) + 'px');
      b.style.setProperty('--o', (0.25 + Math.random() * 0.45).toFixed(2));
      frag.appendChild(b);
    }
    box.appendChild(frag);
  });

  /* ---------- reveal on scroll ---------- */
  const revealables = $$('[data-reveal], .chapter__title, .wall__grid, .chapter__body > p, .works__grid, .pages, .shots');
  if ('IntersectionObserver' in window && !reduceMotion) {
    revealables.forEach((el) => el.classList.add('rv'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.06 });
    revealables.forEach((el) => io.observe(el));
    // safety: never leave anything hidden if the observer doesn't fire
    setTimeout(() => revealables.forEach((el) => el.classList.add('is-in')), 1400);
  } else {
    revealables.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- nav state + red-thread progress ---------- */
  const nav = $('.nav');
  const thread = $('.thread');
  let ticking = false;
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    thread && thread.style.setProperty('--p', p.toFixed(4));
    nav && nav.classList.toggle('is-scrolled', window.scrollY > 40);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- lightbox: single image, or a gallery ---------- */
  const lb = $('#lb');
  if (!lb) return;
  const lbImg = $('#lbImg');
  const lbCap = $('#lbCap');
  const lbCount = $('#lbCount');
  const lbPrev = $('#lbPrev');
  const lbNext = $('#lbNext');
  const lbClose = $('#lbClose');
  const lbFig = $('.lb__figure');
  let lastFocus = null;
  let group = [];
  let idx = 0;

  const collect = (btn) => {
    const g = btn.dataset.gallery;
    if (!g) return [btn];
    return $$(`[data-gallery="${g}"]`);
  };

  const showPlate = (btn) => {
    lbImg.hidden = true;
    lbImg.removeAttribute('src');
    const plate = $('.plate', btn);
    $('.lb__plate', lb)?.remove();
    if (!plate) return;
    const box = document.createElement('div');
    box.className = 'lb__plate';
    box.appendChild(plate.cloneNode(true));
    lbFig.insertBefore(box, lbFig.firstChild);
  };

  const render = () => {
    const btn = group[idx];
    if (!btn) return;
    $('.lb__plate', lb)?.remove();
    const img = $('img', btn);
    const isPage = btn.dataset.page === '1';
    lbImg.classList.toggle('is-page', isPage);
    if (btn.dataset.full) {
      lbImg.hidden = false;
      lbImg.alt = (img && img.alt) || '';
      lbImg.onerror = () => { lbImg.onerror = null; showPlate(btn); };
      lbImg.src = btn.dataset.full;
    } else if (img && !img.classList.contains('is-missing')) {
      lbImg.hidden = false;
      lbImg.alt = img.alt || '';
      lbImg.onerror = () => { lbImg.onerror = null; showPlate(btn); };
      lbImg.src = btn.dataset.full || img.currentSrc || img.src;
    } else {
      showPlate(btn);
    }
    lbCap.textContent = btn.dataset.cap || '';
    const many = group.length > 1;
    lbPrev.hidden = !many;
    lbNext.hidden = !many;
    lbCount.hidden = !many;
    lbCount.textContent = `${idx + 1} / ${group.length}`;
  };

  const openLb = (btn) => {
    group = collect(btn);
    idx = Math.max(0, group.indexOf(btn));
    render();
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    lastFocus = btn;
    lbClose.focus({ preventScroll: true });
  };

  const closeLb = () => {
    if (!lb.classList.contains('is-open')) return;
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    lbImg.removeAttribute('src');
    lastFocus && lastFocus.focus({ preventScroll: true });
  };

  const step = (d) => {
    if (group.length < 2) return;
    idx = (idx + d + group.length) % group.length;
    render();
  };

  $$('[data-full]').forEach((btn) => btn.addEventListener('click', (e) => { e.preventDefault(); openLb(btn); }));
  lbClose.addEventListener('click', closeLb);
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  lbPrev.addEventListener('click', () => step(-1));
  lbNext.addEventListener('click', () => step(1));
  document.addEventListener('keydown', (e) => {
    if (!lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  // touch swipe
  let sx = null;
  lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 48) step(dx < 0 ? 1 : -1);
    sx = null;
  }, { passive: true });

  /* ---------- videos: click-to-load, one per button ---------- */
  $$('[data-video]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = document.createElement('video');
      v.className = 'video__el';
      v.controls = true;
      v.playsInline = true;
      v.preload = 'metadata';
      const cover = $('img', btn);
      if (cover && !cover.classList.contains('is-missing')) v.poster = cover.currentSrc || cover.src;
      const note = btn.dataset.note ? $(btn.dataset.note) : null;
      v.addEventListener('error', () => {
        v.remove();
        btn.hidden = false;
        if (note) note.hidden = false;
      }, { once: true });
      v.src = btn.dataset.video;
      btn.hidden = true;
      btn.after(v);
      const played = v.play();
      if (played && played.catch) played.catch(() => {});
      v.focus({ preventScroll: true });
    });
  });
})();
