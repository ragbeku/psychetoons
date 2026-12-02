import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { articleSlug, stripMarkdown, withBase } from '../utils/site';

export const GET: APIRoute = async () => {
  const articles = (await getCollection('articles', ({ data }) => !data.draft))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());

  const index = articles.map((article) => ({
    title: article.data.title,
    description: article.data.description,
    section: article.data.section,
    category: article.data.category,
    tags: article.data.tags,
    path: withBase(`/read/${articleSlug(article)}/`),
    cover: article.data.cover ? withBase(article.data.cover) : '',
    coverAlt: article.data.coverAlt || article.data.title,
    text: stripMarkdown(article.body || ''),
    date: article.data.date.toISOString(),
  }));

  return new Response(JSON.stringify(index), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400',
    },
  });
};
