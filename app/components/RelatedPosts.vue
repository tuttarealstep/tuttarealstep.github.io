<script setup lang="ts">
const props = defineProps<{ path: string }>()

const { data: posts } = await useBlogPosts()

// The two posts closest by date: a window of three around the current one, minus the current.
const related = computed(() => {
  const all = posts.value ?? []
  const index = all.findIndex(post => post.path === props.path)
  const start = Math.min(Math.max(index - 1, 0), Math.max(all.length - 3, 0))
  return all.slice(start, start + 3).filter(post => post.path !== props.path)
})
</script>

<template>
  <section
    v-if="related.length"
    class="mt-20"
  >
    <h2 class="mb-6 text-3xl font-bold">
      Keep reading
    </h2>
    <BlogPosts :posts="related" />
  </section>
</template>
