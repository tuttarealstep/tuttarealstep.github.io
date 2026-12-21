<script setup lang="ts">
import type { BlogPost } from '~/composables/useBlogPosts'

defineProps<{ post: Pick<BlogPost, 'date' | 'minutes' | 'interactive'> }>()
</script>

<template>
  <small class="flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-xs tracking-widest uppercase">
    <time :datetime="post.date">{{ post.date }}</time>
    <span>{{ post.minutes }} min read</span>
    <span
      v-if="post.interactive"
      class="inline-flex items-center gap-2"
    >
      <i
        class="size-1.5 rounded-full bg-current"
        aria-hidden="true"
      />
      Interactive
    </span>
  </small>
</template>
