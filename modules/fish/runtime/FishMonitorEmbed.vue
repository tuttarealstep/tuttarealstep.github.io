<!--
  What ::fish-monitor{#id} renders inside an article.
  The monitor draws live client state, so the static page only holds its place.
-->
<script setup lang="ts">
import FishMonitor from './FishMonitor.vue'
</script>

<template>
  <div>
    <ClientOnly>
      <FishMonitor />
      <template #fallback>
        <p class="grid min-h-[780px] place-items-center text-base">
          The live network monitor needs JavaScript.
        </p>
      </template>
    </ClientOnly>
  </div>
</template>
