import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { SITE, articleSlug, stripMarkdown, withBase } from '../utils/site';

export const GET: APIRoute = async ({ site }) => {
  const articles = (await getCollection('articles', ({ data }) => !data.draft))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
    .slice(0, 30);
  const origin = site ?? new URL('https://psychetoons.com');

  return rss({
    title: SITE.siteName,
    description: SITE.description,
    site: new URL(withBase('/'), origin),
    customData: '<language>en-GH</language>',
    items: articles.map((article) => ({
      title: article.data.title,
      description: article.data.description || stripMarkdown(article.body || '').slice(0, 220),
      pubDate: article.data.date,
      link: new URL(withBase(`/read/${articleSlug(article)}/`), origin).toString(),
      content: stripMarkdown(article.body || ''),
      categories: [article.data.category, ...article.data.tags].filter(Boolean),
      author: article.data.author,
    })),
  });
};
