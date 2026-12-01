/**
 * Handles sticky header glassmorphism state, discrete scroll progress indicator,
 * and IntersectionObserver section entrance animations respecting reduced motion.
 */
export function initAnimations() {
  const header = document.querySelector('[data-site-header]');
  const progressBar = document.querySelector('[data-scroll-progress]');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let ticking = false;

  const updateScrollState = () => {
    ticking = false;
    const scrollY = window.scrollY || window.pageYOffset || 0;

    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 12);
    }

    if (progressBar) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0;
      progressBar.style.width = `${pct.toFixed(2)}%`;
      progressBar.setAttribute('aria-valuenow', String(Math.round(pct)));
    }
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollState);
        ticking = true;
      }
    },
    { passive: true },
  );

  updateScrollState();

  const revealEls = document.querySelectorAll('.reveal-section');
  if (!revealEls.length) return;

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.08,
      rootMargin: '0px 0px -24px 0px',
    },
  );

  revealEls.forEach((el) => observer.observe(el));
}
