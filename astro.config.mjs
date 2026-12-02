import { defineConfig } from 'astro/config';
import { siteUrl, normalizedBase } from './site.config.mjs';
import remarkBasePath from './remark-base-path.mjs';

export default defineConfig({
  site: siteUrl,
  base: normalizedBase === '/' ? '/' : normalizedBase.replace(/\/$/, ''),
  output: 'static',
  trailingSlash: 'always',
  markdown: {
    remarkPlugins: [[remarkBasePath, { base: normalizedBase }]],
  },
  build: {
    format: 'directory',
  },
});
