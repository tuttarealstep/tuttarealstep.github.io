import art from '~/art.json'

interface PageMetadata {
  title: string
  description?: string
  date?: string
  tags?: string[]
  /** Picture for social previews. Defaults to the current painting. */
  image?: { src: string, alt: string }
}

export function usePageSeo({ title, description, date, tags, image: ownImage }: PageMetadata) {
  const { siteUrl } = useRuntimeConfig().public
  const path = useRoute().path.replace(/^\/+|\/+$/g, '')
  const url = path ? siteUrl + path + '/' : siteUrl
  const markdown = 'raw/' + (path || 'index') + '.md'
  if (import.meta.prerender) prerenderRoutes('/' + markdown)

  const author = {
    '@type': 'Person',
    'name': 'Stefano Valenzano',
    'url': siteUrl,
    'alternateName': 'tuttarealstep',
    'sameAs': ['https://github.com/tuttarealstep', 'https://x.com/tuttarealstep'],
  }
  const pageTitle = path ? title + ' - ' + author.name : title
  const painting = (import.meta.dev ? 'painting.webp' : 'social.jpg') + '?v=' + art.date
  const image = siteUrl + (ownImage?.src ?? painting)
  const imageAlt = ownImage?.alt ?? art.alt
  useSeoMeta({
    title: pageTitle,
    description,
    author: author.name,
    ogSiteName: author.name,
    ogTitle: pageTitle,
    ogDescription: description,
    ogUrl: url,
    ogType: date ? 'article' : 'website',
    articlePublishedTime: date,
    articleTag: tags,
    ogImage: image,
    ogImageAlt: imageAlt,
    twitterCard: 'summary_large_image',
    twitterCreator: '@tuttarealstep',
    twitterTitle: pageTitle,
    twitterDescription: description,
    twitterImage: image,
    twitterImageAlt: imageAlt,
  })

  const schema = date
    ? { '@type': 'BlogPosting', 'headline': title, 'datePublished': date, 'keywords': tags, author }
    : path === '' || path === 'about'
      ? { '@type': 'ProfilePage', 'mainEntity': author }
      : { '@type': path === 'blog' ? 'Blog' : 'WebPage', author }

  useHead({
    link: [
      { rel: 'canonical', href: url },
      { rel: 'alternate', type: 'text/markdown', href: siteUrl + markdown },
      { rel: 'alternate', type: 'text/plain', title: 'Portfolio in plain text', href: siteUrl + 'llms-full.txt' },
    ],
    script: [{
      type: 'application/ld+json',
      textContent: JSON.stringify({
        '@context': 'https://schema.org', ...schema, 'name': title, url, description, image,
      }).replaceAll('<', '\\u003c'),
    }],
  })
}
