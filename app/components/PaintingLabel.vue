<script setup lang="ts">
import type { Painting } from '~/data/paintings'

const props = defineProps<{ painting: Painting }>()

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })

/** Published paintings have a number. The examples only have a name, such as "22 Apr · Earth Day". */
const details = computed(() => {
  const { number, date, name } = props.painting
  if (!number || !date) return name
  return `No. ${String(number).padStart(3, '0')} · ${dateFormat.format(new Date(date))}`
})
</script>

<template>
  <span class="block">
    <span class="block font-serif text-[17px] leading-snug italic">{{ painting.title }}</span>
    <span class="mt-1 block font-mono text-[11px] text-ink/70">{{ details }}</span>
  </span>
</template>
