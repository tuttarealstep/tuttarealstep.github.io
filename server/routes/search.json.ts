import { queryCollection, queryCollectionSearchSections } from '@nuxt/content/server'

// Prerendered as a static file: querying the collection in the browser would download the SQLite WASM engine.
export default defineEventHandler(async (event) => {
  const [sections, posts] = await Promise.all([
    queryCollectionSearchSections(event, 'blog'),
    queryCollection(event, 'blog').select('path', 'title', 'tags').all(),
  ])
  const tags = posts.map(({ path, title, tags }) => ({ id: path + '#tags', title, content: tags.join(', ') }))
  return [...sections, ...tags]
})
