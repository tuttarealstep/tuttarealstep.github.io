import { queryCollection } from '@nuxt/content/server'

export default defineEventHandler(async (event) => {
  const { siteUrl } = useRuntimeConfig(event).public
  const posts = await queryCollection(event, 'blog')
    .select('path', 'title', 'description', 'date', 'tags')
    .order('date', 'DESC')
    .all()
  const feedUrl = new URL('rss.xml', siteUrl).href
  setResponseHeader(event, 'Content-Type', 'application/rss+xml; charset=utf-8')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>Field notes</title>',
    '    <description>Notes by Stefano Valenzano on AI, software, interfaces and creative coding.</description>',
    `    <link>${escapeXml(siteUrl)}</link>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ...posts.map((post) => {
      const url = escapeXml(new URL(post.path.slice(1) + '/', siteUrl).href)
      return [
        '    <item>',
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${url}</link>`,
        `      <guid>${url}</guid>`,
        `      <pubDate>${new Date(post.date).toUTCString()}</pubDate>`,
        `      <description>${escapeXml(post.description)}</description>`,
        ...post.tags.map(tag => `      <category>${escapeXml(tag)}</category>`),
        '    </item>',
      ].join('\n')
    }),
    '  </channel>',
    '</rss>',
  ].join('\n')
})
