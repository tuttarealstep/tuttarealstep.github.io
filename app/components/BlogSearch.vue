<script setup lang="ts">
import type { SearchSection } from '~/utils/searchPosts'

const { data: posts } = await useBlogPosts()

const query = ref('')
const sections = ref<SearchSection[]>()
const failed = ref(false)

// Fetched on first use, not on page load, so readers who never search never download it.
async function loadIndex() {
  if (sections.value) return
  try {
    sections.value = await $fetch<SearchSection[]>('/search.json')
    failed.value = false
  }
  catch {
    failed.value = true
  }
}

const results = computed(() => {
  const all = posts.value ?? []
  if (!query.value.trim() || !sections.value) return all
  const found = new Map(searchPosts(sections.value, query.value).map(hit => [hit.path, hit.excerpt]))
  return all.filter(post => found.has(post.path)).map(post => ({ ...post, excerpt: found.get(post.path) }))
})

const status = computed(() => {
  if (failed.value) return 'Search is unavailable right now.'
  if (!query.value.trim() || !sections.value) return ''
  const count = results.value.length
  if (!count) return `No notes match "${query.value.trim()}".`
  return count === 1 ? '1 note found.' : `${count} notes found.`
})
</script>

<template>
  <div>
    <label
      for="blog-search"
      class="sr-only"
    >Search the notes</label>
    <input
      id="blog-search"
      v-model="query"
      type="search"
      placeholder="Search the notes"
      autocomplete="off"
      class="w-full border-0 border-b border-line bg-transparent py-3 text-2xl outline-none focus:border-accent"
      @focus="loadIndex"
      @input="loadIndex"
    >
    <p
      role="status"
      class="my-4 min-h-6 font-mono text-xs tracking-widest uppercase"
    >
      {{ status }}
    </p>
    <BlogPosts
      v-if="results.length || !query"
      :posts="results"
    />
  </div>
</template>
