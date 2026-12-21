import { addComponent, addPlugin, createResolver, defineNuxtModule } from '@nuxt/kit'

export default defineNuxtModule({
  meta: { name: 'portfolio-fish' },
  setup() {
    const { resolve } = createResolver(import.meta.url)

    // State shared by the school behind the page and the monitor in the article.
    addPlugin(resolve('./runtime/plugin'))

    // Mounted by the default layout on every page. Do not make it client-only:
    // Nuxt would mount a placeholder first and the simulation needs its canvas.
    addComponent({
      name: 'FishSchool',
      filePath: resolve('./runtime/FishSchool.vue'),
    })

    // Used in Markdown as ::fish-monitor. It is not global: Nuxt Content loads
    // its chunk only on the articles that contain the tag.
    addComponent({
      name: 'FishMonitor',
      filePath: resolve('./runtime/FishMonitorEmbed.vue'),
    })
    addComponent({
      name: 'FishComparison',
      filePath: resolve('./runtime/FishComparison.vue'),
    })
  },
})
