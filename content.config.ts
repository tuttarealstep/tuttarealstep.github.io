import { defineCollection, defineContentConfig, z } from '@nuxt/content'

const project = z.object({
  name: z.string(),
  description: z.string(),
  language: z.string(),
  url: z.string().url(),
})

export default defineContentConfig({
  collections: {
    home: defineCollection({
      type: 'data',
      source: 'index.yml',
      schema: z.object({
        title: z.string(),
        description: z.string(),
        name: z.string(),
        projects: z.array(project),
      }),
    }),
    pages: defineCollection({
      type: 'page',
      source: '*.md',
    }),
    blog: defineCollection({
      type: 'page',
      source: 'blog/*.md',
      schema: z.object({
        date: z.string().date(),
        minutes: z.number(),
        tags: z.array(z.string()),
        interactive: z.boolean().default(false),
        image: z.object({ src: z.string(), alt: z.string() }).optional(),
      }),
    }),
  },
})
