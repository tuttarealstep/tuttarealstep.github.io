import { queryCollection } from '@nuxt/content/server'

export default defineEventHandler(async (event) => {
  const { siteUrl } = useRuntimeConfig(event).public
  const [pages, posts] = await Promise.all([
    queryCollection(event, 'pages').select('path').all(),
    queryCollection(event, 'blog').select('path').all(),
  ])
  const urls = [siteUrl, ...[...pages, ...posts].map(({ path }) => new URL(path.slice(1) + '/', siteUrl).href)]
  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.sort().map(url => `  <url><loc>${escapeXml(url)}</loc></url>`),
    '</urlset>',
  ].join('\n')
})
