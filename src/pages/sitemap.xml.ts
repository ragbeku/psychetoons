import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { articleSlug, withBase } from '../utils/site';

const escapeXml = (value: string) => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

export const GET: APIRoute = async ({ site }) => {
  const origin = site ?? new URL('https://psychetoons.com');
  const pages = [
    '/', '/psychology/', '/news/', '/ideas/', '/about/', '/contact/', '/privacy-policy/',
  ];
  const articles = await getCollection('articles', ({ data }) => !data.draft);
  const urls = [
    ...pages.map((path) => ({ path, date: undefined as Date | undefined })),
    ...articles.map((article) => ({
      path: `/read/${articleSlug(article)}/`,
      date: article.data.updatedDate || article.data.date,
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
    urls.map(({ path, date }) => {
      const loc = escapeXml(new URL(withBase(path), origin).toString());
      return `<url><loc>${loc}</loc>${date ? `<lastmod>${date.toISOString()}</lastmod>` : ''}</url>`;
    }).join('') +
    `</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400',
    },
  });
};
