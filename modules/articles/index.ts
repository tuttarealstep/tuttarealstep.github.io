import { addComponentsDir, createResolver, defineNuxtModule } from '@nuxt/kit'

// The interactive parts of the articles, one folder per article, named after its slug.
// They are not global: Nuxt Content loads a component only where an article uses it.
export default defineNuxtModule({
  meta: { name: 'portfolio-articles' },
  setup() {
    const { resolve } = createResolver(import.meta.url)
    addComponentsDir({ path: resolve('./runtime'), pathPrefix: false })
  },
})
