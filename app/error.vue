<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.statusCode === 404)

useHead({
  title: () => notFound.value ? 'Page not found' : 'Something went wrong',
  meta: [{ name: 'robots', content: 'noindex' }],
})

const goTo = (path: string) => clearError({ redirect: path })
</script>

<template>
  <NuxtLayout>
    <section class="mx-auto w-[85%] max-w-3xl py-16 md:py-24">
      <small
        v-if="notFound"
        class="font-mono text-xs tracking-[0.11em] text-accent uppercase"
      >404</small>
      <h1 class="mt-2 mb-6 text-5xl font-extrabold tracking-tighter md:text-7xl">
        {{ notFound ? 'This fish swam off.' : 'Something went wrong.' }}
      </h1>
      <p
        v-if="notFound"
        class="mb-10 max-w-[55ch] text-lg leading-relaxed"
      >
        There is nothing at this address. It may have moved, or it never existed.
      </p>
      <nav
        aria-label="Where to go next"
        class="flex gap-6 text-lg underline"
      >
        <NuxtLink
          to="/"
          @click.prevent="goTo('/')"
        >
          Back home
        </NuxtLink>
        <NuxtLink
          v-if="notFound"
          to="/blog"
          @click.prevent="goTo('/blog')"
        >
          Read the blog
        </NuxtLink>
      </nav>
    </section>
  </NuxtLayout>
</template>
