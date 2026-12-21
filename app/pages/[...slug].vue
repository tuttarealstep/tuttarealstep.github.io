<script setup lang="ts">
const path = useRoute().path.replace(/\/$/, '')

const { data: page } = await useAsyncData(path, () => queryCollection('pages').path(path).first())
if (!page.value) throw createError({ statusCode: 404, statusMessage: 'Page not found' })

usePageSeo(page.value)
</script>

<template>
  <ContentArticle
    v-if="page"
    :page="page"
  />
</template>
