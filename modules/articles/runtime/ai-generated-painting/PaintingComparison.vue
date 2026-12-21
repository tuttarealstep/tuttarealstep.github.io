<!-- ::painting-comparison in an article: drag between a first painting and the one that replaced it. -->
<script setup lang="ts">
import examples from '~/data/examples.json'

const { baseURL } = useRuntimeConfig().app

const paintings = [
  { id: 'perseids', name: 'Shooting stars', problem: 'There are no shooting stars.', alt: 'A small tent on a dark mountain under an empty night sky.' },
  { id: 'halloween', name: 'Halloween', problem: 'It is in black and white, and nothing says Halloween.', alt: 'A black and white ink drawing of a hut on a bare hill.' },
  { id: 'christmas', name: 'Christmas', problem: 'It is a square with some snow.', alt: 'A snowy square with a fountain and no Christmas decorations.' },
]

const current = ref(paintings[0]!)
const position = ref(50)
const replacementAlt = computed(() => examples.find(example => example.id === current.value.id)?.alt)

function choose(painting: typeof paintings[number]) {
  current.value = painting
  position.value = 50
}
</script>

<template>
  <figure>
    <div
      class="choices"
      role="group"
      aria-label="Painting"
    >
      <button
        v-for="painting in paintings"
        :key="painting.id"
        type="button"
        :aria-pressed="painting.id === current.id"
        @click="choose(painting)"
      >
        {{ painting.name }}
      </button>
    </div>
    <div
      class="frame"
      :style="{ '--position': position + '%' }"
    >
      <img
        :src="`${baseURL}${current.id}.webp`"
        :alt="replacementAlt"
        width="1344"
        height="736"
        loading="lazy"
      >
      <img
        class="first"
        :src="`${baseURL}articles/ai-generated-painting/first-${current.id}.webp`"
        :alt="current.alt"
        width="900"
        height="493"
        loading="lazy"
      >
      <span
        class="line"
        aria-hidden="true"
      />
      <input
        v-model.number="position"
        type="range"
        min="0"
        max="100"
        aria-label="Show more of the first painting"
      >
    </div>
    <figcaption>
      <span>First: {{ current.problem }}</span>
      <span>Now</span>
    </figcaption>
  </figure>
</template>

<style scoped>
.choices {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}

button {
  padding: 6px 14px;
  border: 1px solid var(--color-line);
  border-radius: 4px;
  font-size: 15px;
  cursor: pointer;
}

button[aria-pressed="true"] {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-paper);
}

.frame {
  position: relative;
  aspect-ratio: 1344 / 736;
  overflow: hidden;
  border-radius: 2px;
}

img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.first { clip-path: inset(0 calc(100% - var(--position)) 0 0); }

.line {
  position: absolute;
  inset: 0 auto 0 var(--position);
  width: 3px;
  background: #fff;
  translate: -50%;

  &::after {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    width: 34px;
    height: 34px;
    border: 3px solid #fff;
    border-radius: 50%;
    background: var(--color-accent);
    translate: -50% -50%;
  }
}

/* The native slider covers the image, so mouse, touch and keyboard all work. */
input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: ew-resize;
  touch-action: pan-y;
}

.frame:has(input:focus-visible) {
  outline: 3px solid var(--color-accent);
  outline-offset: 3px;
}

figcaption {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  margin-top: 10px;
  font-size: 15px;
}
</style>
