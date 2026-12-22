<script setup lang="ts">
const path = useRoute().path.replace(/\/$/, '')

const { data: page } = await useAsyncData(path, () => queryCollection('blog').path(path).first())
if (!page.value) throw createError({ statusCode: 404, statusMessage: 'Page not found' })

usePageSeo(page.value)
</script>

<template>
  <ContentArticle
    v-if="page"
    :page="page"
  >
    <template #meta>
      <PostMeta
        :post="page"
        class="-mt-4 mb-3"
      />
      <ul
        v-if="page.tags.length"
        aria-label="Tags"
        class="mb-10 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-ink/60"
      >
        <li
          v-for="tag in page.tags"
          :key="tag"
        >
          #{{ tag }}
        </li>
      </ul>
    </template>
    <FollowNote />
    <RelatedPosts :path="path" />
  </ContentArticle>
</template>
