<script setup lang="ts">
import type { BlogPost } from '~/composables/useBlogPosts'

defineProps<{ posts: (BlogPost & { excerpt?: string })[] }>()
</script>

<template>
  <ul v-if="posts.length">
    <li
      v-for="post in posts"
      :key="post.path"
    >
      <PortfolioRow
        :to="post.path"
        :title="post.title"
        post
      >
        <template #meta>
          <PostMeta
            :post="post"
            class="col-span-2 md:col-auto md:flex-col"
          />
        </template>
        <p
          v-if="post.excerpt"
          class="col-start-1 row-start-3 text-base opacity-80 md:col-start-2 md:row-start-2"
        >
          {{ post.excerpt }}
        </p>
      </PortfolioRow>
    </li>
  </ul>
  <p v-else>
    No posts yet.
  </p>
</template>
