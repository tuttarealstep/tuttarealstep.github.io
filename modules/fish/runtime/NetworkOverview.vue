<script setup lang="ts">
import { useMonitor } from './monitor'
import { pigments, night } from './fishColors'
import { drawMiniature } from './drawNetwork'
import { describeLayers, formatReading } from './networkLayout'

const emit = defineEmits<{ select: [fish: number] }>()

const { overview, version } = useMonitor()

const grid = useTemplateRef<HTMLElement>('grid')
const layers = computed(() => describeLayers(version.value))

let frame = 0
let next = 0
let remaining = 0

/** Redraws every miniature, one per frame, so slow phones stay responsive. */
function draw() {
  remaining = overview.value.length
  if (!frame && remaining) frame = requestAnimationFrame(drawNext)
}

function drawNext() {
  frame = 0
  const canvas = grid.value?.querySelectorAll('canvas')[next]
  if (canvas) drawMiniature(canvas, layers.value, overview.value[next] ?? null)
  next = (next + 1) % 10
  if (--remaining > 0) frame = requestAnimationFrame(drawNext)
}

onBeforeUnmount(() => cancelAnimationFrame(frame))

defineExpose({ draw })
</script>

<template>
  <div
    ref="grid"
    class="overview"
  >
    <button
      v-for="i in 10"
      :key="i"
      class="mini"
      :aria-label="'Inspect fish ' + i"
      @click="emit('select', i - 1)"
    >
      <strong><svg
        :style="{ '--light': pigments[i - 1], '--dark': night[i - 1] }"
        viewBox="-4.8 -2.5 7.8 5"
        width="17"
        aria-hidden="true"
      >
        <path
          d="M-2.2 0L-4.6 -1.6Q-3.9 0 -4.6 1.6Z M-2.9 0C-.8 -2.5 2.7 -2.1 2.7 0C2.7 2.1 -.8 2.5 -2.9 0Z"
        /></svg>Fish {{ i }}</strong>
      <canvas aria-hidden="true" />
      <small>{{ formatReading(version, overview[i - 1] ?? null) }}</small>
    </button>
  </div>
  <div class="caption">
    Select a fish to inspect its brain. The overview omits weak input
    connections for clarity.
  </div>
</template>

<style scoped>
button {
  color: inherit;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font: inherit;
}
.overview {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 16px 10px;
  margin-bottom: 15px;
}
.mini {
  display: grid;
  justify-items: center;
  gap: 6px;
  border-block: 1px solid var(--color-line);
  padding: 10px 0;
}
.mini strong {
  display: flex;
  gap: 7px;
  align-items: center;
  font-size: 14px;
}
.mini svg {
  fill: var(--light);
}
:global(html.dark .mini svg) {
  fill: var(--dark);
}
.mini:hover,
.mini:focus-visible {
  color: var(--color-accent);
  border-color: currentColor;
}
.mini canvas {
  position: static;
  opacity: 1;
  display: block;
  width: 100%;
  height: 145px;
  min-width: 0;
  pointer-events: none;
}
.caption {
  margin-top: 8px;
  font-size: 14px;
  line-height: 1.55;
}
@media (max-width: 720px) {
  .overview {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
