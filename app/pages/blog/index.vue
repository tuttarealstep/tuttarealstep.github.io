<script setup lang="ts">
const { data: page } = await useAsyncData('blog-index', () => queryCollection('pages').path('/blog').first())
if (!page.value) throw createError({ statusCode: 404, statusMessage: 'Page not found' })

usePageSeo(page.value)
</script>

<template>
  <ContentArticle
    v-if="page"
    :page="page"
  >
    <BlogSearch class="mt-10" />
  </ContentArticle>
</template>
