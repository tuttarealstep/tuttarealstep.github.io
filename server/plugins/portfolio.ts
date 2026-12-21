// Nuxt Content handles Markdown pages. The homepage is a YAML data collection.
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook('llms:generate:full', async (event, _options, documents) => {
    documents.unshift(await homeMarkdown(event))
  })
})
