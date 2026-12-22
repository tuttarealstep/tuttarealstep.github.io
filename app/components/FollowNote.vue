<script setup lang="ts">
const { baseURL } = useRuntimeConfig().app
</script>

<template>
  <aside class="mt-16 border-t border-line pt-6 text-sm leading-relaxed text-ink/75 [&_a]:underline [&_a]:underline-offset-4">
    <p>
      I'm Stefano Valenzano, a software engineer. I work on AI and I experiment with interfaces and generative art.
    </p>
    <p>
      You can follow my experiments on <a href="https://x.com/tuttarealstep">X</a> or by <a :href="baseURL + 'rss.xml'">RSS</a>.
    </p>
  </aside>
</template>
