<script setup lang="ts">
defineProps<{ as: 'h1' | 'h2', text: string }>()

function liftLetters(event: PointerEvent) {
  if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const title = event.currentTarget as HTMLElement
  const letters = title.querySelectorAll<HTMLElement>('[data-letter]')
  const height = title.clientHeight
  const lifts = Array.from(letters, (letter) => {
    const box = letter.getBoundingClientRect()
    const dx = event.clientX - box.left - box.width / 2
    const dy = event.clientY - box.top - box.height / 2
    return -Math.min(height, box.height) * 0.22 * Math.exp(-((dx / 75) ** 2 + (dy / box.height) ** 2))
  })
  letters.forEach((letter, index) => {
    letter.style.translate = `0 ${lifts[index]}px`
  })
}

function resetLetters(event: PointerEvent) {
  const title = event.currentTarget as HTMLElement
  title.querySelectorAll<HTMLElement>('[data-letter]').forEach(letter => letter.style.removeProperty('translate'))
}
</script>

<template>
  <component
    :is="as"
    :aria-label="text"
    class="reveal my-9 text-[clamp(44px,7vw,105px)] leading-[1.08] font-semibold tracking-[-0.075em]"
  >
    <span
      class="kinetic block"
      aria-hidden="true"
      @pointermove="liftLetters"
      @pointerleave="resetLetters"
      @pointercancel="resetLetters"
    >
      <template
        v-for="(word, index) in text.split(' ')"
        :key="index"
      >
        {{ index ? ' ' : '' }}<span class="inline-block"><span
          v-for="(letter, i) in word"
          :key="i"
          data-letter
          class="inline-block"
        >{{ letter }}</span></span>
      </template>
    </span>
  </component>
</template>

<style scoped>
.kinetic { word-spacing: 0.075em; }
@media (prefers-reduced-motion: no-preference) {
  .kinetic { transform: skewY(var(--bend, 0deg)); }
  [data-letter] { transition: translate 430ms cubic-bezier(0.16, 1.7, 0.45, 1); }
  .kinetic:hover [data-letter] { transition-duration: 220ms; }
}

@media (prefers-reduced-motion: reduce) {
  [data-letter] { translate: none !important; }
}
</style>
