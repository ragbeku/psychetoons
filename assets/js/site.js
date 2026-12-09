/* PsycheToons: lightweight mobile navigation, article progress and optional search. */
(() => {
  'use strict';

  const body = document.body;
  const root = (body.dataset.siteRoot || '.').replace(/\/$/, '') || '.';
  const urlFromRoot = (path) => `${root}/${String(path).replace(/^\//, '')}`;
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));

  const dateLabel = (value) => {
    if (!value) return 'Recently published';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? String(value)
      : new Intl.DateTimeFormat('en-GH', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
  };

  const articleUrl = (item) => {
    const path = String(item.url || `articles/${item.slug}.html`);
    return /^https?:\/\//i.test(path) ? path : urlFromRoot(path);
  };

  const imageUrl = (item) => {
    if (!item.image) return '';
    return /^https?:\/\//i.test(item.image) ? item.image : urlFromRoot(item.image);
  };

  const articleCard = (item) => {
    const image = imageUrl(item);
    const visual = image
      ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(item.imageAlt || item.title)}" loading="lazy">`
      : `<span class="post-card-placeholder">P</span>`;
    return `<article class="post-card"><a class="post-card-image" href="${escapeHtml(articleUrl(item))}">${visual}</a><div class="post-card-content"><div class="article-meta"><span class="article-category">${escapeHtml(item.category || 'Psychology')}</span><span class="dot"></span><span>${escapeHtml(dateLabel(item.datePublished))}</span><span class="dot"></span><span>${Math.max(1, Number(item.readingMinutes) || 1)} min read</span></div><h3><a href="${escapeHtml(articleUrl(item))}">${escapeHtml(item.title)}</a></h3><p>${escapeHtml(item.summary || '')}</p><a class="text-link" href="${escapeHtml(articleUrl(item))}">Read article</a></div></article>`;
  };

  const emptyState = (heading, message) => `<div class="empty-state"><h2>${escapeHtml(heading)}</h2><p>${escapeHtml(message)}</p></div>`;

  // Mobile navigation drawer with keyboard and focus handling.
  const drawer = document.getElementById('mobile-drawer');
  const openButton = document.querySelector('[data-menu-open]');
  const closeButtons = document.querySelectorAll('[data-menu-close]');
  if (drawer && openButton) {
    const selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusable = () => Array.from(drawer.querySelectorAll(selector)).filter((el) => el.getClientRects().length);

    const closeMenu = () => {
      body.classList.remove('drawer-open');
      drawer.setAttribute('aria-hidden', 'true');
      if ('inert' in drawer) drawer.inert = true;
      openButton.setAttribute('aria-expanded', 'false');
      openButton.focus();
    };

    const openMenu = () => {
      if ('inert' in drawer) drawer.inert = false;
      drawer.setAttribute('aria-hidden', 'false');
      body.classList.add('drawer-open');
      openButton.setAttribute('aria-expanded', 'true');
      drawer.querySelector('.drawer-close')?.focus();
    };

    if ('inert' in drawer) drawer.inert = true;
    openButton.addEventListener('click', openMenu);
    closeButtons.forEach((button) => button.addEventListener('click', closeMenu));
    drawer.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => body.classList.remove('drawer-open')));

    document.addEventListener('keydown', (event) => {
      if (!body.classList.contains('drawer-open')) return;
      if (event.key === 'Escape') return closeMenu();
      if (event.key === 'Tab') {
        const items = focusable();
        if (!items.length) return event.preventDefault();
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  // Reading progress on article pages.
  const progress = document.querySelector('[data-reading-progress]');
  const article = document.querySelector('[data-article-content]');
  if (progress && article) {
    const bar = progress.querySelector('span');
    const updateProgress = () => {
      const rect = article.getBoundingClientRect();
      const total = article.offsetHeight - window.innerHeight * 0.55;
      const travelled = Math.max(0, Math.min(total, -rect.top + window.innerHeight * 0.35));
      if (bar) bar.style.width = `${total > 0 ? (travelled / total) * 100 : 0}%`;
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();
  }

  // Search is the only page that needs to fetch the article manifest in the browser.
  const searchResults = document.getElementById('search-results');
  if (searchResults) {
    const loadSearch = async () => {
      const response = await fetch(urlFromRoot('data/articles.json'), { cache: 'no-cache' });
      if (!response.ok) throw new Error(`Article index could not be loaded (${response.status}).`);
      const data = await response.json();
      return (Array.isArray(data) ? data : [])
        .filter((item) => item && item.published !== false)
        .sort((a, b) => new Date(b.datePublished || 0) - new Date(a.datePublished || 0));
    };

    const field = document.getElementById('results-search');
    const summary = document.getElementById('search-summary');
    const query = (new URLSearchParams(window.location.search).get('q') || '').trim();
    if (field) field.value = query;

    if (!query) {
      searchResults.innerHTML = emptyState('Search PsycheToons', 'Enter a psychology topic, article title, author or keyword above.');
      if (summary) summary.textContent = 'Enter a word or phrase to search.';
    } else {
      loadSearch().then((items) => {
        const term = query.toLocaleLowerCase();
        const matches = items.filter((item) => [item.title, item.summary, item.category, item.author, ...(item.tags || [])]
          .join(' ').toLocaleLowerCase().includes(term));
        if (summary) summary.textContent = `${matches.length} ${matches.length === 1 ? 'result' : 'results'} for “${query}”`;
        searchResults.innerHTML = matches.length
          ? matches.map(articleCard).join('')
          : emptyState('No matching articles', 'Try another keyword or browse all psychology articles.');
      }).catch(() => {
        searchResults.innerHTML = emptyState('Search is temporarily unavailable', 'Please try again later or browse the Psychology archive.');
      });
    }
  }

  document.querySelectorAll('[data-current-year]').forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });
})();
