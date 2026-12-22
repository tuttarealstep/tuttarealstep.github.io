<script setup lang="ts">
import { gallery } from '~/data/paintings'

const { data: page } = await useAsyncData('gallery', () => queryCollection('pages').path('/gallery').first())
if (!page.value) throw createError({ statusCode: 404, statusMessage: 'Page not found' })

usePageSeo(page.value)

const { baseURL } = useRuntimeConfig().app
</script>

<template>
  <div
    v-if="page"
    class="mx-auto w-[85%] max-w-6xl py-16 md:py-24"
  >
    <h1 class="mb-6 text-5xl font-extrabold tracking-tighter md:text-7xl">
      {{ page.title }}
    </h1>
    <ContentRenderer
      :value="page"
      class="mb-16 max-w-[650px] text-lg leading-relaxed"
    />

    <ul class="grid gap-x-8 gap-y-12 md:grid-cols-2">
      <li
        v-for="(painting, index) in gallery"
        :key="painting.date"
      >
        <NuxtLink
          :to="{ path: '/', query: { preview: painting.date } }"
          class="group block"
        >
          <img
            :src="`${baseURL}gallery/${painting.date}-small.webp`"
            :alt="painting.alt"
            width="800"
            height="438"
            :loading="index < 2 ? 'eager' : 'lazy'"
            decoding="async"
            class="aspect-[800/438] w-full rounded-sm border border-line"
          >
          <time
            :datetime="painting.date"
            class="mt-4 inline-block font-mono text-xs tracking-widest underline-offset-4 group-hover:underline"
          >{{ painting.date }}</time>
          <p class="mt-2 text-sm leading-[1.55] text-ink/75">
            {{ painting.note }}
          </p>
          <p
            v-if="painting.inspiration?.length"
            class="mt-2 font-mono text-xs text-ink/60"
          >
            {{ painting.inspiration.join(' · ') }}
          </p>
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>
