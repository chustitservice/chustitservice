(() => {
  /* ---------- Mobile menu ---------- */
  const burger = document.querySelector('.burger');
  const menu = document.getElementById('mobile-menu');
  const closeMenu = () => { menu.hidden = true; burger.setAttribute('aria-expanded', 'false'); };
  burger.addEventListener('click', () => {
    const open = burger.getAttribute('aria-expanded') === 'true';
    menu.hidden = open;
    burger.setAttribute('aria-expanded', String(!open));
  });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));

  /* ---------- Course link → prefill form ---------- */
  const topic = document.getElementById('topic');
  document.querySelectorAll('[data-course]').forEach(a => {
    a.addEventListener('click', () => {
      topic.value = 'Kursga yozilish';
      const msg = document.querySelector('textarea[name="msg"]');
      msg.value = `Kurs: ${a.dataset.course}`;
    });
  });

  /* ---------- Form validation ---------- */
  const form = document.getElementById('contact-form');
  const status = form.querySelector('.form-status');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = form.elements.name;
    const phone = form.elements.phone;
    let firstBad = null;
    [name, phone].forEach(f => {
      const bad = f === phone ? f.value.replace(/\D/g, '').length < 9 : !f.value.trim();
      f.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad && !firstBad) firstBad = f;
    });
    if (firstBad) {
      status.className = 'form-status err';
      status.textContent = firstBad === name ? 'Ismingizni kiriting.' : 'Telefon raqamini toʻliq kiriting, masalan +998 90 123 45 67.';
      firstBad.focus();
      return;
    }
    // TODO: soʻrovni serverga (yoki Telegram botga) yuborish shu yerda ulanadi
    status.className = 'form-status ok';
    status.textContent = 'Soʻrov yuborildi. Bir ish kuni ichida qoʻngʻiroq qilamiz.';
    form.reset();
  });

  /* ---------- Animations ---------- */
  if (!window.gsap) return; // CDN yuklanmasa sayt animatsiyasiz ishlaydi
  gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);

  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    /* Hero: one orchestrated load sequence */
    const split = SplitText.create('#hero-title', { type: 'lines', mask: 'lines', linesClass: 'line' });
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl.from('.em-ring', { drawSVG: '0%', duration: 1.4, stagger: .15, ease: 'power2.inOut' }, 0)
      .from('.lobe-out', { drawSVG: '0%', duration: 1.2, stagger: .18, ease: 'power2.inOut' }, .2)
      .from('.lobe-in', { scale: 0, transformOrigin: '50% 50%', opacity: 0, duration: .8, stagger: .12, ease: 'back.out(1.6)' }, .9)
      .from('.lobe-dot', { scale: 0, transformOrigin: '50% 50%', duration: .4, stagger: .03 }, 1.2)
      .from('.em-core', { scale: 0, rotation: -180, transformOrigin: '50% 50%', duration: .9, ease: 'back.out(2)' }, 1.3)
      .from(split.lines, { yPercent: 110, duration: 1, stagger: .1 }, .15)
      .from('.hero-lead, .hero-actions, .emblem-note', { y: 24, opacity: 0, duration: .8, stagger: .1 }, .6)
      .from('.nav', { y: -30, opacity: 0, duration: .7 }, .4);

    // slow idle rotation of the dashed ring, and emblem parallax on scroll
    gsap.to('.em-ring-dash', { rotation: 360, transformOrigin: '50% 50%', duration: 60, repeat: -1, ease: 'none' });
    gsap.to('.lobes', {
      rotation: 45, transformOrigin: '50% 50%', ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });

    /* Mission statement: words light up as you read */
    const words = SplitText.create('#mission-text', { type: 'words', wordsClass: 'word' });
    gsap.fromTo(words.words, { opacity: .15 }, {
      opacity: 1, stagger: .05, ease: 'none',
      scrollTrigger: { trigger: '.mission', start: 'top 75%', end: 'bottom 60%', scrub: true }
    });

    /* Process: line fills as steps come in */
    const steps = document.querySelector('.steps');
    gsap.fromTo(steps, { '--progress': 0 }, {
      '--progress': 1, ease: 'none',
      scrollTrigger: { trigger: steps, start: 'top 80%', end: 'top 35%', scrub: true }
    });
    gsap.from('.step-n', {
      scale: 0, duration: .5, stagger: .15, ease: 'back.out(2)',
      scrollTrigger: { trigger: steps, start: 'top 80%' }
    });

    return () => { split.revert(); words.revert(); };
  });

  /* Directions: pinned scroll story on desktop */
  mm.add('(min-width: 961px) and (prefers-reduced-motion: no-preference)', () => {
    const section = document.querySelector('.dirs');
    const panels = gsap.utils.toArray('.panel');
    const lobes = gsap.utils.toArray('.dlobe');
    const items = gsap.utils.toArray('.dirs-index li');
    section.classList.add('is-pinned');

    const setActive = i => {
      lobes.forEach((l, k) => l.classList.toggle('is-active', k === i));
      items.forEach((l, k) => l.classList.toggle('is-active', k === i));
    };
    setActive(0);

    gsap.set(panels.slice(1), { yPercent: 105, opacity: 0 });

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section, start: 'top top', end: () => '+=' + window.innerHeight * 3,
        pin: true, scrub: .6, anticipatePin: 1,
        snap: { snapTo: 1 / 3, duration: .4, ease: 'power1.inOut' },
        onUpdate: self => setActive(Math.min(3, Math.round(self.progress * 3)))
      }
    });
    panels.slice(1).forEach((p, i) => {
      tl.to(panels[i], { yPercent: -12, scale: .94, opacity: 0, duration: 1 }, i)
        .to(p, { yPercent: 0, opacity: 1, duration: 1 }, i)
        .to('#dirs-svg', { rotation: -(i + 1) * 90, transformOrigin: '50% 50%', duration: 1, ease: 'power2.inOut' }, i);
    });

    return () => {
      section.classList.remove('is-pinned');
      gsap.set(panels, { clearProps: 'all' });
      lobes.forEach(l => l.classList.remove('is-active'));
    };
  });

  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
