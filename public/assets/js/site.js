(() => {
  const toggle = document.querySelector('[data-menu-open]');
  const drawer = document.getElementById('mobile-drawer');
  const closers = document.querySelectorAll('[data-menu-close]');
  let previousFocus = null;

  if (toggle && drawer) {
    const openMenu = () => {
      previousFocus = document.activeElement;
      drawer.removeAttribute('inert');
      drawer.setAttribute('aria-hidden', 'false');
      drawer.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      document.body.classList.add('drawer-open');
      drawer.querySelector('button, a, input')?.focus();
    };

    const closeMenu = () => {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      drawer.setAttribute('inert', '');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('drawer-open');
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };

    toggle.addEventListener('click', openMenu);
    closers.forEach((element) => element.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && drawer.classList.contains('is-open')) closeMenu();
    });
  }

  const progress = document.querySelector('[data-reading-progress] span');
  const article = document.querySelector('[data-article-content]');
  if (progress && article) {
    let frame = 0;
    const updateProgress = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const top = article.getBoundingClientRect().top + window.scrollY;
        const distance = Math.max(1, article.offsetHeight - window.innerHeight);
        const amount = Math.min(100, Math.max(0, ((window.scrollY - top) / distance) * 100));
        progress.style.width = `${amount}%`;
        frame = 0;
      });
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();
  }
})();
