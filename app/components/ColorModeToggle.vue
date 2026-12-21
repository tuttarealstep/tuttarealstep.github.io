<script setup lang="ts">
const mode = useColorMode()

function toggle() {
  mode.preference = mode.value === 'dark' ? 'light' : 'dark'
}
</script>

<template>
  <button
    type="button"
    class="relative grid size-10 cursor-pointer place-items-center rounded-full hover:bg-accent/10 hover:text-accent focus-visible:outline-accent motion-safe:transition-colors"
    aria-label="Dark mode"
    :aria-pressed="!mode.unknown && mode.value === 'dark'"
    @click="toggle"
  >
    <Icon
      name="lucide:moon"
      size="21"
      class="mode-icon dark:scale-25 dark:-rotate-90 dark:opacity-0"
    />
    <Icon
      name="lucide:sun"
      size="21"
      class="mode-icon scale-25 -rotate-90 opacity-0 dark:scale-100 dark:rotate-0 dark:opacity-100"
    />
  </button>
</template>

<style scoped>
.mode-icon { position: absolute; }

@media (prefers-reduced-motion: no-preference) {
  .mode-icon {
    transition: opacity 350ms, rotate 600ms, scale 600ms cubic-bezier(0.15, 0.9, 0.3, 1.3);
  }
}
</style>
