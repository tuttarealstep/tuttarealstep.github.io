import tailwindcss from '@tailwindcss/vite'

const origin = process.env.NUXT_PUBLIC_SITE_ORIGIN || 'https://stefanovalenzano.info'
const baseURL = process.env.NUXT_APP_BASE_URL || '/'
const siteUrl = new URL(baseURL, origin).href.replace(/\/?$/, '/')

export default defineNuxtConfig({
  modules: [
    '@nuxt/content',
    'nuxt-llms',
    '@nuxt/fonts',
    '@nuxt/icon',
    '@nuxtjs/color-mode',
    '@nuxt/eslint',
  ],
  devtools: { enabled: false },

  app: {
    pageTransition: { name: 'fade', mode: 'out-in' },
    head: {
      htmlAttrs: { lang: 'en' },
      link: [
        { rel: 'icon', href: baseURL + 'favicon.ico', sizes: '32x32' },
        { rel: 'icon', href: baseURL + 'favicon.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: baseURL + 'apple-touch-icon.png' },
      ],
    },
  },
  css: ['~/assets/style/main.css'],
  colorMode: { storageKey: 'sv-mode' },
  content: { llms: true, experimental: { nativeSqlite: true } },
  runtimeConfig: { public: { siteUrl } },
  compatibilityDate: '2026-01-01',
  nitro: { prerender: { routes: ['/search.json', '/rss.xml', '/sitemap.xml', '/robots.txt', '/raw/index.md'] } },
  vite: { plugins: [tailwindcss()] },
  hooks: {
    'content:file:afterParse'({ collection, file, content }) {
      if (collection.name !== 'blog') return
      const body = file.body.replace(/^---[\s\S]*?\n---/, '')
      const words = body.match(/[\p{L}\p{N}]+/gu)?.length ?? 0
      content.minutes = Math.max(1, Math.ceil(words / 220))
    },
  },
  eslint: { config: { stylistic: true } },
  fonts: {
    families: [
      { name: 'Manrope', weights: ['400 800'] },
      { name: 'IBM Plex Mono', weights: [400] },
    ],
    defaults: { subsets: ['latin'], styles: ['normal'] },
  },
  icon: { cssLayer: 'components', clientBundle: { scan: true } },
  llms: {
    domain: siteUrl,
    title: 'Stefano Valenzano',
    description: 'Software engineer working on AI, web apps, developer tools and interfaces.',
    full: { title: 'Full portfolio', description: 'Projects, current artwork, pages and articles in Markdown.' },
    sections: [{
      title: 'Portfolio',
      links: [
        { title: 'Home', href: siteUrl },
        { title: 'Projects and current painting', href: siteUrl + 'raw/index.md' },
        { title: 'GitHub', href: 'https://github.com/tuttarealstep' },
      ],
    }],
  },
})
