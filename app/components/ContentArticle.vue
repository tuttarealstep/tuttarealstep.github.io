<script setup lang="ts">
import type { PageCollectionItemBase } from '@nuxt/content'

defineProps<{ page: PageCollectionItemBase }>()
</script>

<template>
  <article class="mx-auto w-[85%] max-w-3xl py-16 md:py-24">
    <h1 class="mb-10 text-5xl font-extrabold tracking-tighter md:text-7xl">
      {{ page.title }}
    </h1>
    <slot name="meta" />
    <ContentRenderer
      :value="page"
      class="article-body space-y-6 text-lg leading-relaxed [&_:is(p,li)_a]:underline [&_h2]:text-3xl [&_h2]:font-bold"
    />
    <slot />
  </article>
</template>

<style scoped>
.article-body :deep(:is(p, li) code) {
  font-family: var(--font-mono);
  font-size: 0.88em;
}

.article-body :deep(ul:not([class])) {
  padding-left: 1.2em;
  list-style: disc;
}

/* Wide code and tables scroll on their own instead of widening the page on phones. */
.article-body :deep(pre) {
  overflow-x: auto;
  padding: 1.2rem 1.4rem;
  border: 1px solid var(--color-line);
  font: 400 0.8em/1.7 var(--font-mono);
}

.article-body :deep(table) {
  display: block;
  overflow-x: auto;
  border-collapse: collapse;
  font-size: 0.9em;
}

.article-body :deep(:is(th, td)) {
  padding: 0.7rem 2rem 0.7rem 0;
  border-bottom: 1px solid var(--color-line);
  text-align: left;
}
</style>
