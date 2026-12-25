(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'expo.out', duration: 1 });

  /* ---------- smooth scroll and links ---------- */
  let lenis;
  if (!calm) {
    lenis = new Lenis({ lerp: 0.12 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const goTo = (target, offset = 0) => {
    if (lenis) lenis.scrollTo(target, { offset, duration: 1.3 });
    else if (target === 0) scrollTo(0, 0);
    else target.scrollIntoView();
  };
  const menu = $('#menu'), toggle = $('.nav__toggle');
  const setMenu = open => {
    toggle.setAttribute('aria-expanded', open);
    menu.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));

  const toast = $('.toast');
  let toastTimer;
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    setMenu(false);
    if (a.hasAttribute('data-soon')) {
      toast.textContent = `The ${a.textContent} page is coming soon.`;
      toast.classList.add('is-on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2600);
      return;
    }
    if (a.dataset.plan) {
      const m = $('.form textarea');
      if (!m.value || m.dataset.auto) { m.value = `I'm interested in the ${a.dataset.plan} plan.`; m.dataset.auto = 1; }
    }
    const id = a.getAttribute('href');
    history.replaceState(null, '', id === '#top' ? location.pathname : id);
    id === '#top' ? goTo(0) : goTo($(id), id === '#contact' ? -60 : 40);
  });
  $('.form textarea').addEventListener('input', e => delete e.target.dataset.auto);

  /* ---------- nav ---------- */
  const nav = $('.nav');
  const stick = () => nav.classList.toggle('is-stuck', scrollY > 24);
  addEventListener('scroll', stick, { passive: true });
  stick();
  $$('.nav__links a').forEach(a => ScrollTrigger.create({
    trigger: a.getAttribute('href'), start: 'top 45%', end: 'bottom 45%',
    onToggle: s => a.classList.toggle('is-here', s.isActive)
  }));

  /* ---------- dashboard preview ---------- */
  const svg = $('.window__svg'), n = id => $(`[data-n="${id}"]`, svg);
  const NS = 'http://www.w3.org/2000/svg';

  // The cards and the long middle column scroll together, behind the fixed header and side bars.
  const col = document.createElementNS(NS, 'g');
  n(9788).before(col);
  col.append(n(9788), n(9825));
  col.classList.add('drag');
  const VIEW = 711, END = -(272 + 3272 - VIEW + 24);
  const pos = { y: 0 };
  const place = () => col.setAttribute('transform', `translate(0 ${pos.y.toFixed(1)})`);

  const bars = [9837, 9840, 9843, 9846].map(id => $('rect', n(id)));
  bars.forEach(b => b.classList.add('bar'));
  const pct = [[9908, 78.9], [9912, 21.1]].map(([id, v]) => [$('text', n(id)), v]);
  const wedges = [9894, 9895, 9896, 9897, 9898, 9899, 9900, 9901, 9902, 9903].map(n);

  let gaugeRun = false;
  const gauge = () => {
    if (gaugeRun || calm) return;
    gaugeRun = true;
    gsap.fromTo(wedges, { opacity: 0 }, { opacity: 1, duration: 0.35, stagger: 0.05, ease: 'none' });
    pct.forEach(([el, v]) => {
      const o = { v: 0 };
      gsap.to(o, { v, duration: 1.2, onUpdate: () => (el.textContent = o.v.toFixed(1) + '%') });
    });
  };

  // Side menu: each item moves the dashboard to its card.
  const stops = [[10219, 0, 'Dashboard'], [10226, -(272 + 2134 - 101), 'Ai Conversation'], [10232, 0, 'Businesses'], [10240, 0, 'Employees'], [10248, -(272 + 628 - 101), 'Goals'], [10255, END, 'Insights']];
  const items = stops.map(([id]) => n(id));
  const pill = $('rect', items[0]);
  const itemY = items.map(g => +(g.getAttribute('transform')?.match(/translate\([\d.-]+ ([\d.-]+)\)/)?.[1] || 0));
  items[0].parentNode.prepend(pill);
  const mark = i => {
    items.forEach((g, k) => { g.classList.toggle('is-on', k === i); g.setAttribute('aria-pressed', k === i); });
    gsap.to(pill, { y: i ? itemY[i] - 5 : 0, duration: 0.6 });
  };
  const openAt = i => {
    mark(i);
    gsap.to(pos, { y: stops[i][1], duration: calm ? 0 : 1.1, ease: 'power3.inOut', onUpdate: place, onComplete: place });
    if (stops[i][1] === 0 && i) { // Businesses and Employees point at the two cards on top
      gsap.fromTo(n(i === 2 ? 9789 : 9805), { opacity: 0.35 }, { opacity: 1, duration: 0.9 });
      if (i === 3) gsap.fromTo(n(10132), { opacity: 0.2 }, { opacity: 1, duration: 0.9 });
    }
  };
  items.forEach((g, i) => {
    const hit = document.createElementNS(NS, 'rect'); // a full-width click area
    Object.entries({ width: 246, height: 50, fill: 'transparent' }).forEach(([k, v]) => hit.setAttribute(k, v));
    g.append(hit);
    g.classList.add('go');
    g.setAttribute('role', 'button');
    g.setAttribute('tabindex', 0);
    g.setAttribute('aria-label', stops[i][2]);
    g.addEventListener('click', () => openAt(i));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAt(i); } });
  });
  mark(0);

  // The middle column can also be dragged with a mouse.
  let grab = null;
  col.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    e.preventDefault();
    gsap.killTweensOf(pos);
    grab = { y: e.clientY, from: pos.y, k: svg.viewBox.baseVal.width / svg.clientWidth, v: 0, last: e.clientY };
    col.classList.add('is-down');
  });
  addEventListener('pointermove', e => {
    if (!grab) return;
    grab.v = (e.clientY - grab.last) * grab.k; grab.last = e.clientY;
    pos.y = gsap.utils.clamp(END, 0, grab.from + (e.clientY - grab.y) * grab.k);
    place();
    if (pos.y < -60) gauge();
  });
  const release = () => {
    if (!grab) return;
    gsap.to(pos, { y: gsap.utils.clamp(END, 0, pos.y + grab.v * 12), duration: 0.9, onUpdate: place });
    grab = null;
    col.classList.remove('is-down');
    mark(pos.y < -2500 ? 5 : pos.y < -2100 ? 1 : pos.y < -500 ? 4 : 0);
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);

  // On phones, show the working part of the dashboard instead of shrinking the whole window.
  const small = matchMedia('(max-width: 640px)');
  const crop = () => svg.setAttribute('viewBox', small.matches ? '313 63 630 711' : '0 0 1280 784');
  small.addEventListener('change', crop);
  crop();

  /* ---------- feature cards ---------- */
  const feats = $$('.feat');
  const flip = (card, open, focus) => {
    card.classList.toggle('is-open', open);
    const btn = $('.feat__open', card);
    btn.setAttribute('aria-expanded', open);
    $('.feat__back', card).inert = !open;
    $('.feat__front', card).inert = open;
    if (focus) (open ? $('.feat__close', card) : btn).focus({ preventScroll: true });
  };
  feats.forEach(card => {
    $('.feat__open', card).addEventListener('click', () => { feats.forEach(c => c !== card && flip(c, false)); flip(card, true, true); });
    $('.feat__close', card).addEventListener('click', () => flip(card, false, true));
    card.addEventListener('keydown', e => e.key === 'Escape' && card.classList.contains('is-open') && flip(card, false, true));
  });

  /* ---------- "Who Managai is for" slider ---------- */
  const track = $('.who__track');
  const whoBtns = $$('[data-pager="who"] button');
  const step = () => $('.card', track).offsetWidth + parseFloat(getComputedStyle(track).columnGap);
  let dir = 1;
  const light = d => whoBtns.forEach(b => b.classList.toggle('is-on', +b.dataset.dir === d));
  // Past either end, the wide blue button switches to the direction that still has cards.
  const settle = () => {
    const max = track.scrollWidth - track.clientWidth;
    if (track.scrollLeft < 8) dir = 1; else if (track.scrollLeft > max - 8) dir = -1;
    light(dir);
  };
  track.addEventListener('scroll', settle, { passive: true });
  whoBtns.forEach(b => b.addEventListener('click', () => {
    const d = +b.dataset.dir;
    dir = d;
    settle();
    track.scrollBy({ left: d * step(), behavior: calm ? 'auto' : 'smooth' });
  }));
  let pull = null;
  track.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) pull = { x: e.clientX, l: track.scrollLeft }; });
  addEventListener('pointermove', e => {
    if (!pull) return;
    if (Math.abs(e.clientX - pull.x) > 4) track.classList.add('is-drag');
    track.scrollLeft = pull.l - (e.clientX - pull.x);
  });
  addEventListener('pointerup', e => {
    if (!pull) return;
    const moved = e.clientX - pull.x; pull = null;
    if (!track.classList.contains('is-drag')) return;
    const i = Math[moved < 0 ? 'ceil' : 'floor'](track.scrollLeft / step());
    track.scrollTo({ left: i * step(), behavior: 'smooth' });
    setTimeout(() => track.classList.remove('is-drag'), 500);
  });

  /* ---------- customer story: steps through the three results ---------- */
  const count = (el, d = 1.2) => {
    const v = +el.dataset.count, o = { v: 0 };
    gsap.to(o, { v, duration: calm ? 0 : d, onUpdate: () => (el.textContent = Math.round(o.v) + (el.dataset.suffix || '')) });
  };
  const stats = $$('.story__stats li'), bar = $('.quote__bar i'), storyBtns = $$('[data-pager="story"] button');
  let at = 0, play;
  const show = i => {
    at = (i + stats.length) % stats.length;
    stats.forEach((s, k) => s.classList.toggle('is-on', k === at));
    if (calm) return;
    play?.kill();
    play = gsap.fromTo(bar, { width: `${at / 3 * 100}%` }, { width: `${(at + 1) / 3 * 100}%`, duration: 4, ease: 'none', onComplete: () => show(at + 1) });
  };
  storyBtns.forEach(b => b.addEventListener('click', () => {
    storyBtns.forEach(x => x.classList.toggle('is-on', x === b));
    show(at + +b.dataset.dir);
    count($('b', stats[at]), 0.8);
  }));
  if (!calm) ScrollTrigger.create({
    trigger: '.story', start: 'top 80%', end: 'bottom top',
    onEnter: () => { stats.forEach(s => count($('b', s))); show(0); },
    onToggle: s => play && play.paused(!s.isActive)
  });

  /* ---------- pricing: light follows the pointer ---------- */
  $$('.plan').forEach(p => p.addEventListener('pointermove', e => {
    const r = p.getBoundingClientRect();
    p.style.setProperty('--x', `${e.clientX - r.left}px`);
    p.style.setProperty('--y', `${e.clientY - r.top}px`);
  }));

  /* ---------- call to action: tiles light up ---------- */
  const tiles = $$('.cta__grid rect[stroke]');
  tiles.filter(t => t.getAttribute('fill') === 'none').forEach(t => { t.setAttribute('fill', '#0069fe'); t.setAttribute('fill-opacity', 0); });
  const flash = t => { t.style.transitionDuration = '.1s'; t.style.fillOpacity = 0.5; setTimeout(() => { t.style.transitionDuration = ''; t.style.fillOpacity = ''; }, 260); };
  tiles.forEach(t => t.addEventListener('pointerenter', () => flash(t)));
  if (!calm) {
    let live = false;
    ScrollTrigger.create({ trigger: '.cta', start: 'top bottom', end: 'bottom top', onToggle: s => (live = s.isActive) });
    setInterval(() => live && !document.hidden && flash(gsap.utils.random(tiles)), 320);
  }

  /* ---------- contact form ---------- */
  const form = $('.form'), note = $('.form__note');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = [...form.elements].filter(f => f.name && (!f.value.trim() || !f.checkValidity()));
    [...form.elements].forEach(f => { f.classList.toggle('is-bad', bad.includes(f)); f.name && f.setAttribute('aria-invalid', bad.includes(f)); });
    note.classList.toggle('is-err', bad.length > 0);
    if (bad.length) {
      note.textContent = bad[0].name === 'email' && bad[0].value ? 'That email address looks incomplete.' : `Please fill in your ${bad.map(f => f.name).join(', ')}.`;
      bad[0].focus();
      return;
    }
    // This page has no server behind it, so say that instead of pretending the message was sent.
    note.textContent = `Thanks, ${form.elements.name.value.trim().split(' ')[0]}. This is a design demo, so your message was not sent.`;
    form.reset();
  });
  form.addEventListener('input', e => e.target.classList.remove('is-bad'));

  /* ---------- motion on load and scroll ---------- */
  if (calm) return;

  // Split a heading into the lines it wraps to, so each line can slide up from behind its own edge.
  const split = el => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', words.join(' '));
    el.innerHTML = words.map(w => `<span style="display:inline-block">${w}</span>`).join(' ');
    const lines = [];
    let top = null;
    [...el.children].forEach(s => {
      if (top === null || Math.abs(s.offsetTop - top) > 5) { lines.push([]); top = s.offsetTop; }
      lines.at(-1).push(s.textContent);
    });
    el.innerHTML = lines.map(l => `<span class="ln" aria-hidden="true"><span>${l.join(' ')}</span></span>`).join('');
    el.classList.add('is-split');
    return $$('.ln>span', el);
  };
  const unsplit = el => { el.textContent = el.getAttribute('aria-label'); el.removeAttribute('aria-label'); };

  const start = () => {
    const h1 = $('h1');
    const lines = split(h1);
    gsap.timeline({ delay: 0.1 })
      .from(lines, { yPercent: 110, duration: 1.2, stagger: 0.1 })
      .fromTo('.hero__copy>p,.hero__copy>a', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.09, clearProps: 'transform' }, 0.35)
      .fromTo('.window', { y: 110, opacity: 0, rotationX: 14, transformPerspective: 1400, transformOrigin: '50% 0%' }, { y: 0, opacity: 1, rotationX: 0, duration: 1.5, clearProps: 'transform' }, 0.5)
      .fromTo(bars, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 1.1, stagger: 0.08 }, 1)
      .add(() => { [[9797, 5], [9817, 10]].forEach(([id, v]) => { const t = $('text', n(id)), o = { v: 0 }; gsap.to(o, { v, duration: 1.1, onUpdate: () => (t.textContent = Math.round(o.v)) }); }); }, 0.9)
      .add(() => unsplit(h1), 1.7);

    $$('[data-split]').filter(e => e !== h1).forEach(el => {
      const parts = split(el);
      gsap.from(parts, { yPercent: 110, duration: 1.1, stagger: 0.09, scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onComplete: () => unsplit(el) });
    });
    ScrollTrigger.refresh();
  };
  document.fonts.ready.then(start);

  gsap.to('.hero__bg img', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.fromTo('.memo__bg img', { yPercent: -5 }, { yPercent: 3, ease: 'none', scrollTrigger: { trigger: '.memo', start: 'top bottom', end: 'bottom top', scrub: true } });
  ScrollTrigger.create({ trigger: '.window', start: 'top 20%', once: true, onEnter: gauge });

  const rise = (targets, trigger, extra = {}) => gsap.from(targets, { y: 48, opacity: 0, duration: 1.1, stagger: 0.08, clearProps: 'transform,opacity', scrollTrigger: { trigger, start: 'top 86%', once: true }, ...extra });
  rise('.feat', '.features__grid');
  rise('.card', '.who__track', { x: 90, y: 0 });
  rise('.plan', '.plans');
  rise('.story,.quote', '.stories__row');
  $$('.split').forEach(s => {
    rise($$('p,.btn', s), $('.split__copy', s), { y: 24 });
    rise($('.frame', s), $('.frame', s));
    gsap.from($('.frame img', s), { y: 130, duration: 1.4, scrollTrigger: { trigger: $('.frame', s), start: 'top 75%', once: true } });
  });
  ScrollTrigger.create({ trigger: '.plans', start: 'top 80%', once: true, onEnter: () => $$('.plan [data-count]').forEach(e => count(e, 1.4)) });

  // Each photo layer settles back as the next one slides over it.
  $$('.layer').forEach((l, i, all) => {
    const next = all[i + 1];
    gsap.from($$('h2,p', l), { y: 40, opacity: 0, duration: 1, stagger: 0.1, scrollTrigger: { trigger: l, start: 'top 45%', once: true } });
    gsap.fromTo($('.layer__img img', l), { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: l, start: 'top bottom', end: 'top top', scrub: true } });
    if (next) gsap.to($('.layer__in', l), { scale: 0.9, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true } });
  });

  rise('.memo__card', '.memo__card', { y: 80 });
  gsap.fromTo('.memo__sig', { clipPath: 'inset(-70% 100% -40% -10%)' }, { clipPath: 'inset(-70% -10% -40% -10%)', duration: 1.8, ease: 'power2.inOut', scrollTrigger: { trigger: '.memo__sign', start: 'top 88%', once: true } });
  gsap.to('.cta__logo', { rotation: 180, transformOrigin: '50% 50%', ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: 1 } });
  addEventListener('load', () => ScrollTrigger.refresh());
})();
