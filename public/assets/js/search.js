(() => {
  const form = document.querySelector('[data-site-search]');
  const input = form?.querySelector('input[name="q"]');
  const results = document.querySelector('[data-search-results]');
  const status = document.querySelector('[data-search-status]');
  if (!form || !input || !results || !status) return;

  let articlesPromise;
  const loadArticles = () => {
    if (!articlesPromise) {
      articlesPromise = fetch(form.dataset.indexUrl, { headers: { Accept: 'application/json' } })
        .then((response) => {
          if (!response.ok) throw new Error('Search index could not be loaded.');
          return response.json();
        });
    }
    return articlesPromise;
  };

  const makeResult = (article) => {
    const card = document.createElement('article');
    card.className = 'post-card search-result-card';
    const imageLink = document.createElement('a');
    imageLink.className = 'post-card-image';
    imageLink.href = article.path;
    imageLink.setAttribute('aria-label', `Read ${article.title}`);

    if (article.cover) {
      const image = document.createElement('img');
      image.src = article.cover;
      image.alt = article.coverAlt || article.title;
      image.loading = 'lazy';
      imageLink.append(image);
    } else {
      const placeholder = document.createElement('span');
      placeholder.className = 'post-card-placeholder';
      placeholder.textContent = (article.category || 'P').slice(0, 1).toUpperCase();
      imageLink.append(placeholder);
    }

    const content = document.createElement('div');
    content.className = 'post-card-content';
    const meta = document.createElement('div');
    meta.className = 'article-meta';
    const category = document.createElement('span');
    category.className = 'article-category';
    category.textContent = article.category || article.section || 'Article';
    const date = document.createElement('span');
    date.textContent = new Date(article.date).toLocaleDateString('en-GH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    meta.append(category, date);

    const heading = document.createElement('h3');
    const titleLink = document.createElement('a');
    titleLink.href = article.path;
    titleLink.textContent = article.title;
    heading.append(titleLink);

    const description = document.createElement('p');
    description.textContent = article.description || '';
    const readLink = document.createElement('a');
    readLink.className = 'text-link';
    readLink.href = article.path;
    readLink.textContent = 'Read article';
    content.append(meta, heading, description, readLink);
    card.append(imageLink, content);
    return card;
  };

  const search = async (query) => {
    const term = query.trim().toLocaleLowerCase();
    results.replaceChildren();
    if (!term) {
      status.textContent = 'Enter a word or phrase to search published articles.';
      return;
    }

    status.textContent = 'Searching articles…';
    try {
      const articles = await loadArticles();
      const matches = articles.filter((article) => [
        article.title, article.description, article.category, article.section,
        ...(article.tags || []), article.text,
      ].join(' ').toLocaleLowerCase().includes(term));

      if (!matches.length) {
        status.textContent = `No articles found for “${query.trim()}”. Try a different word or phrase.`;
        return;
      }

      matches.forEach((article) => results.append(makeResult(article)));
      status.textContent = `${matches.length} ${matches.length === 1 ? 'article' : 'articles'} found for “${query.trim()}”.`;
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'Search is temporarily unavailable.';
    }
  };

  const params = new URLSearchParams(window.location.search);
  const initialQuery = params.get('q') || '';
  input.value = initialQuery;
  if (initialQuery) search(initialQuery);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const query = input.value.trim();
    const url = new URL(window.location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    history.replaceState({}, '', url);
    search(query);
  });
})();
