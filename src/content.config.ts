import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const articles = defineCollection({
  loader: glob({ base: './src/content/articles', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string().min(1),
    slug: z.string().min(1).regex(/^[a-z0-9-]+$/),
    description: z.string().default(''),
    section: z.enum(['psychology', 'news', 'ideas']).default('psychology'),
    category: z.string().default('Psychology'),
    tags: z.array(z.string()).default([]),
    author: z.string().default('PsycheToons Editorial Desk'),
    date: z.coerce.date(),
    updatedDate: z.preprocess(
      (value) => value === '' || value === null ? undefined : value,
      z.coerce.date().optional(),
    ),
    cover: z.string().optional(),
    coverAlt: z.string().optional(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(true),
    videoUrl: z.string().optional(),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
  }),
});

export const collections = { articles };
