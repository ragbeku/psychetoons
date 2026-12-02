import type { APIRoute } from 'astro';
import { withBase } from '../utils/site';

export const GET: APIRoute = ({ site }) => {
  const origin = site ?? new URL('https://psychetoons.com');
  const sitemap = new URL(withBase('/sitemap.xml'), origin).toString();
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
