/* =============================================================
   BREATHING FILMS — scroll & animation logic
   Lenis smooth scroll + GSAP ScrollTrigger.
   ============================================================= */

(function () {
  'use strict';

  const prefersReducedMotion =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ----------------------------------------------------------
  // Showreel loading shimmer — hide once video can play
  // ----------------------------------------------------------
  const showreel = document.getElementById('showreel');
  const shimmer = document.getElementById('showreel-shimmer');
  if (showreel && shimmer) {
    const hideShimmer = () => shimmer.classList.add('is-hidden');
    if (showreel.readyState >= 3) {
      hideShimmer();
    } else {
      showreel.addEventListener('canplay', hideShimmer, { once: true });
      // Belt-and-braces: hide after 4s even if canplay never fires
      setTimeout(hideShimmer, 4000);
    }
    // Some browsers need an explicit play() call after autoplay attribute
    const tryPlay = () => {
      const p = showreel.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    };
    tryPlay();
    document.addEventListener('click', tryPlay, { once: true });
  }

  // ----------------------------------------------------------
  // Stars — generate cutout-style starbursts in process section
  // Density increases with Y position.
  // ----------------------------------------------------------
  function createStarPath(cx, cy, points, outerR, innerR) {
    const angles = [];
    const step = Math.PI / points;
    for (let i = 0; i < points * 2; i++) angles.push(i * step - Math.PI / 2);
    return (
      angles
        .map((a, i) => {
          const r = i % 2 === 0 ? outerR : innerR;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(' ') + ' Z'
    );
  }

  function generateStars() {
    const starsGroup = document.querySelector('.process .stars');
    if (!starsGroup) return;

    const NS = 'http://www.w3.org/2000/svg';
    const VBW = 1440;
    const VBH = 2400;
    const starCount = 90;
    const seedY = []; // store y values for each star (for scroll fade-in)

    for (let i = 0; i < starCount; i++) {
      // Distribute weighted toward the bottom (more stars lower down)
      const t = Math.pow(Math.random(), 0.55); // bias toward 1
      const y = 200 + t * (VBH - 300);

      const yRatio = (y - 200) / (VBH - 300);
      const horizSpread = 120 + yRatio * 580;
      const xJitter = (Math.random() - 0.5) * horizSpread * 2;
      const x = 720 + xJitter;

      const pointsChoices = [4, 5, 6, 8];
      const points = pointsChoices[Math.floor(Math.random() * pointsChoices.length)];
      // Sharper, slightly bigger stars — min 10, max 32, with a 4-point inner ratio for crisp asterisks
      const outer = 10 + Math.random() * 22;
      const inner = outer * (0.28 + Math.random() * 0.20);
      const rotate = Math.random() * 360;

      const star = document.createElementNS(NS, 'path');
      star.setAttribute('d', createStarPath(0, 0, points, outer, inner));
      star.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rotate.toFixed(0)})`);
      star.setAttribute('opacity', '0');
      star.dataset.y = y;
      starsGroup.appendChild(star);
      seedY.push({ el: star, y });
    }

    return seedY;
  }

  const starData = generateStars();

  // ----------------------------------------------------------
  // Reduced motion — render everything as static and bail out
  // ----------------------------------------------------------
  if (prefersReducedMotion) {
    // Reveal statements stacked vertically rather than overlapped
    document.querySelectorAll('.statement').forEach((s, i) => {
      s.style.position = 'static';
      s.style.opacity = '1';
      s.style.minHeight = '60vh';
      s.style.padding = '60px 6vw';
    });
    // Make stars visible
    if (starData) starData.forEach(({ el }) => el.setAttribute('opacity', '0.85'));
    // Hide showreel-fade so showreel stays visible (or doesn't matter — main flow uses statements layout)
    return;
  }

  // ----------------------------------------------------------
  // Lenis smooth scroll
  // ----------------------------------------------------------
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({
      // Snappier scroll — shorter duration, higher lerp (less smoothing),
      // wheel travels further per tick. Still glides, but reactive.
      duration: 0.85,
      easing: (t) => 1 - Math.pow(1 - t, 2.2),
      smoothWheel: true,
      smoothTouch: false,
      touchMultiplier: 1.4,
      wheelMultiplier: 1.25,
      lerp: 0.14,
    });
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  // ----------------------------------------------------------
  // GSAP / ScrollTrigger setup
  // ----------------------------------------------------------
  if (!window.gsap || !window.ScrollTrigger) {
    console.warn('GSAP / ScrollTrigger not loaded; scroll animations disabled.');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  if (lenis) {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  // ==========================================================
  // SECTION 1 — HERO EXIT (pin + scrub, slide up with feathered edge)
  // ==========================================================
  ScrollTrigger.create({
    trigger: '.hero',
    start: 'top top',
    end: '+=150%', // 1.5 viewport heights of scroll
    pin: true,
    pinSpacing: true,
    scrub: 0.5,
    animation: gsap.to('#hero-overlay', {
      yPercent: -100,
      ease: 'none',
    }),
  });

  // ==========================================================
  // SECTION 2 — STATEMENTS PIN
  // Showreel blurs once at start of pin, holds.
  // Each statement fades in/out sequentially with no overlap.
  // After statement 004, showreel fades to black.
  // ==========================================================
  const statements = ['001', '002', '003', '004', '005'];
  const stmtEls = statements.map((id) => document.querySelector(`.statement[data-id='${id}']`));
  const showreelEl = document.getElementById('showreel');
  const fadeEl = document.getElementById('showreel-fade');

  // 5 statements * 0.18 = 0.90, leaving 0.10 for the fade-to-black at the end.
  const STMT_WIDTH = 0.18;
  const FADE_IN = 0.045;
  const FADE_OUT = 0.045;

  let blurApplied = false;
  ScrollTrigger.create({
    trigger: '.statements',
    start: 'top top',
    end: '+=500%',
    pin: true,
    pinSpacing: true,
    scrub: 0.5,
    onUpdate: (self) => {
      const p = self.progress;

      // Apply showreel blur once at start of section
      if (p > 0.002 && !blurApplied) {
        gsap.to(showreelEl, {
          filter: 'blur(11px) brightness(0.5) saturate(1.05)',
          duration: 0.45,
          ease: 'power2.out',
        });
        blurApplied = true;
      }
      if (p < 0.001 && blurApplied) {
        gsap.to(showreelEl, { filter: 'none', duration: 0.4 });
        blurApplied = false;
      }

      // Sequential statements
      stmtEls.forEach((el, i) => {
        if (!el) return;
        const base = i * STMT_WIDTH + 0.02;
        const fadeInEnd = base + FADE_IN;
        const holdEnd = base + STMT_WIDTH - FADE_OUT;
        const fadeOutEnd = base + STMT_WIDTH;

        let opacity = 0;
        if (p >= base && p < fadeInEnd) {
          opacity = (p - base) / FADE_IN;
        } else if (p >= fadeInEnd && p < holdEnd) {
          opacity = 1;
        } else if (p >= holdEnd && p < fadeOutEnd) {
          opacity = 1 - (p - holdEnd) / FADE_OUT;
        }
        el.style.opacity = opacity.toFixed(3);
      });

      // After the last statement fully out, fade showreel to black
      const fadeStart = statements.length * STMT_WIDTH + 0.02;
      if (p > fadeStart) {
        const k = Math.min(1, (p - fadeStart) / (1 - fadeStart));
        fadeEl.style.opacity = k.toFixed(3);
      } else {
        fadeEl.style.opacity = '0';
      }
    },
  });

  // Once we're past the statements section completely, hide the showreel stage
  ScrollTrigger.create({
    trigger: '.problem',
    start: 'top 80%',
    onEnter: () => {
      document.getElementById('showreel-stage').style.opacity = '0';
    },
    onLeaveBack: () => {
      document.getElementById('showreel-stage').style.opacity = '1';
    },
  });

  // ==========================================================
  // SECTION 3 — PROBLEM lines color journey is baked into the SVG gradient.
  // Add a subtle reveal on the line glow opacity for cinematic feel.
  // ==========================================================
  gsap.fromTo(
    '.problem__lines',
    { opacity: 0 },
    {
      opacity: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: '.problem',
        start: 'top 90%',
        end: 'top 30%',
        scrub: 0.4,
      },
    }
  );

  // Reveal each problem block on scroll
  gsap.utils.toArray('.problem__block').forEach((block) => {
    gsap.fromTo(
      block,
      { opacity: 0, y: 40 },
      {
        opacity: 1,
        y: 0,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: block,
          start: 'top 78%',
          end: 'top 50%',
          scrub: 0.4,
        },
      }
    );
  });

  // ==========================================================
  // SECTION 5 — PROCESS stars: density ramps with scroll
  // ==========================================================
  if (starData && starData.length) {
    ScrollTrigger.create({
      trigger: '.process',
      start: 'top 80%',
      end: 'bottom top',
      scrub: 0.6,
      onUpdate: (self) => {
        const p = self.progress;
        starData.forEach(({ el, y }) => {
          const yNorm = (y - 200) / (2400 - 300); // 0..1
          // Star fades in when scroll progress passes its position
          let opacity = (p - (yNorm - 0.18)) / 0.18;
          opacity = Math.max(0, Math.min(1, opacity));
          // All stars fade out together near the end (before spire)
          if (p > 0.86) {
            opacity *= 1 - Math.min(1, (p - 0.86) / 0.14);
          }
          el.setAttribute('opacity', opacity.toFixed(2));
        });
      },
    });
  }

  // Reveal process heading + steps
  gsap.from('.process__heading', {
    opacity: 0,
    y: 30,
    duration: 1,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.process__heading', start: 'top 80%' },
  });
  gsap.utils.toArray('.process__step').forEach((step) => {
    gsap.from(step, {
      opacity: 0,
      y: 30,
      duration: 1,
      ease: 'power3.out',
      scrollTrigger: { trigger: step, start: 'top 78%' },
    });
  });

  // ==========================================================
  // SECTION 6 — SPIRE convergence + flash + splay
  // Draws strands inward, bright flash at meeting point, then splays outward.
  // ==========================================================
  const spireConverge = gsap.utils.toArray('.spire-converge path');
  const spireSplay = gsap.utils.toArray('.spire-splay path');
  const spireFlash = document.querySelector('.spire-flash');
  const spireFlashCore = document.querySelector('.spire-flash-core');

  spireConverge.forEach((path) => {
    const len = path.getTotalLength ? path.getTotalLength() : 400;
    gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
  });
  spireSplay.forEach((path) => {
    const len = path.getTotalLength ? path.getTotalLength() : 400;
    gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
  });
  gsap.set([spireFlash, spireFlashCore], { opacity: 0, transformOrigin: '50% 50%' });

  const offerTL = gsap.timeline({
    scrollTrigger: {
      trigger: '.offer',
      start: 'top 75%',
      end: 'top 15%',
      scrub: 0.5,
    },
  });
  // 1. Converging strands draw toward the meeting point
  offerTL.to(spireConverge, { strokeDashoffset: 0, duration: 1, ease: 'none' }, 0);
  // 2. Brief intense flash at the moment of convergence
  offerTL.fromTo(spireFlashCore,
    { opacity: 0, scale: 0.2 },
    { opacity: 1, scale: 2.4, duration: 0.25, ease: 'power3.out' }, 0.85);
  offerTL.fromTo(spireFlash,
    { opacity: 0, scale: 0.4 },
    { opacity: 0.95, scale: 1.4, duration: 0.4, ease: 'power3.out' }, 0.85);
  // 3. Flash fades as splay opens outward
  offerTL.to(spireFlashCore, { opacity: 0, scale: 4, duration: 0.6, ease: 'power2.in' }, 1.15);
  offerTL.to(spireFlash, { opacity: 0, scale: 2.2, duration: 0.9, ease: 'power2.in' }, 1.2);
  offerTL.to(spireSplay, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.out' }, 1.05);

  // Reveal offer content
  gsap.from('.offer__title, .offer__sub, .offer__subtle, .offer__col', {
    opacity: 0,
    y: 26,
    duration: 1.1,
    ease: 'power3.out',
    stagger: 0.08,
    scrollTrigger: { trigger: '.offer__content', start: 'top 75%' },
  });

  // ==========================================================
  // SECTION 7 — BIO subtle reveal
  // ==========================================================
  gsap.from('.bio__image', {
    opacity: 0,
    scale: 1.04,
    duration: 1.4,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.bio', start: 'top 80%' },
  });
  gsap.from('.bio__body', {
    opacity: 0,
    y: 24,
    duration: 1.1,
    delay: 0.2,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.bio__body', start: 'top 85%' },
  });

  // ==========================================================
  // SECTION 8 — TRACK SLIDER parallax + CTA reveal
  // ==========================================================
  document.querySelectorAll('.rails__rail').forEach((rail) => {
    const strip = rail.querySelector('.rails__strip');
    if (!strip) return;
    const speed = parseFloat(rail.dataset.speed) || 1;
    // Start position: strip slightly below; move upward as user scrolls
    gsap.set(strip, { yPercent: 30 });
    gsap.to(strip, {
      yPercent: -60 * speed,
      ease: 'none',
      scrollTrigger: {
        trigger: '.contact',
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.5,
      },
    });
  });

  // CTA reveals with a small stagger between the small "Let's Make Things" and the big "HAPPEN"
  gsap.from('.contact__ctaTop', {
    opacity: 0,
    y: 30,
    duration: 1.1,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.contact', start: 'top 70%' },
  });
  gsap.from('.contact__ctaBig', {
    opacity: 0,
    y: 60,
    scale: 0.96,
    duration: 1.4,
    ease: 'expo.out',
    delay: 0.12,
    scrollTrigger: { trigger: '.contact', start: 'top 70%' },
  });
  gsap.from('.contact__form, .contact__fallback, .contact__thanks', {
    opacity: 0,
    y: 24,
    duration: 1,
    ease: 'power3.out',
    stagger: 0.12,
    scrollTrigger: { trigger: '.contact__form', start: 'top 85%' },
  });

  // ==========================================================
  // Form: prevent submit if endpoint is empty placeholder
  // ==========================================================
  const form = document.querySelector('.contact__form');
  if (form) {
    form.addEventListener('submit', (e) => {
      const action = form.getAttribute('action') || '';
      if (!action.trim()) {
        e.preventDefault();
        alert('Form endpoint is not yet configured. Please email us directly at Breathingfilms.yn@gmail.com.');
      }
    });
  }

  // Refresh ScrollTrigger after fonts and images load to avoid layout jumps
  window.addEventListener('load', () => {
    ScrollTrigger.refresh();
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => {});
  }
})();
