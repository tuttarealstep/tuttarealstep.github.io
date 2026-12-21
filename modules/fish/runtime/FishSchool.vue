<script setup lang="ts">
import FishFold from './FishFold.vue'
import { useFishSimulation } from './useFishSimulation'

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const controls = useTemplateRef<HTMLElement>('controls')
const corner = useTemplateRef<HTMLButtonElement>('corner')
const open = ref(false)
const { hidden, paused, ticks, toggle, advance, reset } = useFishSimulation(canvas, controls, open)

const route = useRoute()
watch(() => route.path, () => open.value = false)

function dismiss(event: PointerEvent) {
  if (event.target instanceof Node && !controls.value?.contains(event.target)) open.value = false
}

function escape(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  open.value = false
  corner.value?.focus({ preventScroll: true })
}

watch(open, (expanded, _, onCleanup) => {
  if (!expanded) return
  const controller = new AbortController()
  window.addEventListener('pointerdown', dismiss, { signal: controller.signal })
  window.addEventListener('keydown', escape, { signal: controller.signal })
  onCleanup(() => controller.abort())
})
</script>

<template>
  <div>
    <canvas
      ref="canvas"
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 -z-10 size-full motion-safe:transition-opacity"
      :class="{ 'opacity-0': hidden }"
    />
    <div
      ref="controls"
      data-fish-controls
      class="fish-controls fixed right-0 bottom-0 z-35"
      :class="{ expanded: open }"
    >
      <button
        ref="corner"
        type="button"
        class="corner absolute z-10 grid cursor-pointer place-items-center text-paper focus-visible:outline-accent"
        :aria-expanded="open"
        aria-controls="school-panel"
        aria-label="Fish controls"
        @click="open = !open"
      >
        <Icon
          v-if="open"
          name="lucide:x"
          size="18"
        />
        <svg
          v-else
          class="fish-mark"
          viewBox="-4.8 -2.5 7.8 5"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M-2.2 0L-4.6 -1.6Q-3.9 0 -4.6 1.6Z M-2.9 0C-.8 -2.5 2.7 -2.1 2.7 0C2.7 2.1 -.8 2.5 -2.9 0Z" />
        </svg>
      </button>
      <div class="underlay absolute right-0 bottom-0 overflow-hidden text-paper">
        <div
          id="school-panel"
          :inert="!open"
          :aria-hidden="!open"
          role="group"
          aria-label="Neural network controls"
          class="absolute right-3 bottom-3 grid w-[min(224px,68vw)] justify-items-end gap-3"
        >
          <div class="grid justify-items-end gap-1">
            <NuxtLink
              to="/blog/neural-fish"
              class="inline-flex items-center gap-1 font-serif text-xl text-inherit italic hover:underline"
              @click="open = false"
            >
              Little fish <Icon
                name="lucide:arrow-up-right"
                size="16"
              />
            </NuxtLink>
            <small class="text-[11px] tracking-wide tabular-nums">{{ ticks }} {{ ticks === 1 ? 'step' : 'steps' }}</small>
          </div>
          <div class="actions flex w-full gap-1 text-xs font-semibold">
            <button
              type="button"
              :disabled="hidden"
              @click="toggle"
            >
              {{ paused ? 'Play' : 'Pause' }}
            </button>
            <button
              type="button"
              :disabled="hidden"
              @click="advance"
            >
              Step
            </button>
            <button
              type="button"
              :disabled="hidden"
              @click="reset"
            >
              Reset
            </button>
            <button
              type="button"
              @click="hidden = !hidden"
            >
              {{ hidden ? 'Show' : 'Hide' }}
            </button>
          </div>
        </div>
      </div>
      <FishFold />
    </div>
  </div>
</template>

<style scoped>
.fish-controls {
  --lift-x: 52px;
  --lift-y: 52px;
  --turn: 720ms cubic-bezier(0.33, 0.04, 0.16, 1);
}
@media (prefers-reduced-motion: reduce) {
  .fish-controls { --turn: 0s; }
}
@media (hover: hover) {
  .fish-controls:not(.expanded):has(.corner:hover) {
    --lift-x: 78px;
    --lift-y: 76px;
  }
}
.expanded {
  --lift-x: min(390px, 100vw);
  --lift-y: 275px;
}
.corner {
  right: 0;
  bottom: 0;
  width: 50px;
  height: 50px;
  transition: bottom var(--turn), right var(--turn);
}
.expanded .corner {
  bottom: 111px;
  right: 6px;
  width: 34px;
  height: 34px;
}
.fish-mark {
  position: absolute;
  bottom: 7px;
  right: 6px;
  width: 12px;
  transform: rotate(-18deg);
  transition: transform var(--turn);
}
.corner:hover .fish-mark { transform: translate(-5px, -4px) rotate(-30deg); }
.underlay {
  width: var(--lift-x);
  height: var(--lift-y);
  transition: width var(--turn), height var(--turn);
  clip-path: polygon(100% 0, 100% 100%, 0 100%);
  background: linear-gradient(to bottom right, color-mix(in srgb, var(--color-accent), black 55%), var(--color-accent) 75%);
}
#school-panel[inert] { visibility: hidden; }
.actions button {
  flex: 1;
  padding-block: 10px;
  border-radius: 4px;
  border: 1px solid color-mix(in srgb, currentColor 45%, transparent);
  cursor: pointer;
}
.actions button:disabled { opacity: 0.42; cursor: default; }
.actions button:enabled:is(:hover, :focus-visible, :first-child),
.actions button:disabled + button:last-child {
  background: var(--color-paper);
  color: var(--color-accent);
}
</style>
