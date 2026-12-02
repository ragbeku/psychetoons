import siteData from '../data/site.json';

export const SITE = siteData;

/** Prefix an internal path with Astro's configured GitHub Pages base path. */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL.slice(0, -1)
    : import.meta.env.BASE_URL;
  const cleanPath = path.replace(/^\/+/, '');
  return `${base}/${cleanPath}` || '/';
}

export function canonicalUrl(path: string, site: URL | undefined): string {
  const target = withBase(path);
  return new URL(target, site ?? 'https://psychetoons.com').toString();
}

export function articleSlug(entry: { id: string; data: { slug?: string } }): string {
  return entry.data.slug || entry.id;
}

export function sectionLabel(section: string): string {
  return ({ psychology: 'Psychology', news: 'News', ideas: 'Ideas' } as Record<string, string>)[section] || 'Article';
}

export function formatDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GH', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(date);
}

export function readingTime(value: string): number {
  const plain = value
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~|-]/g, ' ')
    .trim();
  const words = plain ? plain.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(words / 220));
}

export function stripMarkdown(value: string): string {
  return value
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/[*_~`>]/g, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
