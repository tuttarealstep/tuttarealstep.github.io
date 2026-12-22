<script setup lang="ts">
import { withChristmasSnow } from '~/shared/atmosphere'

defineProps<{ name: string }>()

const art = usePainting()
const motionEnabled = useMotionEnabled()

// A click turns the painting around, to read the label on its back.
const turned = ref(false)
// The back and its textures load when the browser is idle.
const backReady = ref(false)
onMounted(() => onNuxtReady(() => backReady.value = true))

function turn() {
  turned.value = !turned.value && backReady.value
}

/** Selecting text on the label also makes clicks, which must not turn the painting. */
function turnUnlessSelecting(event: MouseEvent) {
  // A touch selects with a long press, so a tap on the label can still turn it.
  const isTouch = event instanceof PointerEvent && event.pointerType === 'touch'
  const onLabel = event.target instanceof Element && event.target.closest('[data-painting-label]')
  if (onLabel && !isTouch) return
  if (!window.getSelection()?.toString()) turn()
}

watch(art, () => turned.value = false)
watch(turned, (isTurned, _, onCleanup) => {
  if (!isTurned) return
  const controller = new AbortController()
  const { signal } = controller
  const startY = window.scrollY
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') turned.value = false
  }, { signal })
  window.addEventListener('scroll', () => {
    if (Math.abs(window.scrollY - startY) > window.innerHeight / 3) turned.value = false
  }, { signal, passive: true })
  onCleanup(() => controller.abort())
})

const { baseURL } = useRuntimeConfig().app
const imageUrl = computed(() => baseURL + (art.value.image ?? 'painting.webp?v=' + art.value.date))

// The snow follows today's date, or the painting's own date in a preview.
// Effects only run in the browser, so this is never the date of the build.
const effects = computed(() => {
  const { id, date, effects } = art.value
  if (!id) return withChristmasSnow(effects, new Date())
  return date ? withChristmasSnow(effects, new Date(date + 'T12:00')) : effects
})
</script>

<template>
  <section class="relative grid min-h-[calc(100svh-5rem)] place-items-center pt-16 pb-24 md:min-h-[calc(100svh-6rem)] md:pt-4">
    <LazyPaintingContours v-if="motionEnabled" />
    <div class="absolute inset-x-[4.7%] top-5 flex justify-between font-mono text-[10px] tracking-widest uppercase md:top-[43%] md:-translate-y-1/2 md:text-xs md:tracking-[0.19em] md:*:[writing-mode:vertical-rl]">
      <span class="md:rotate-180">{{ name }}</span>
      <span>Software Engineer</span>
    </div>

    <!-- Fades the rest of the page while the back is showing. -->
    <div
      class="fixed inset-0 z-10 bg-paper/80 transition-opacity duration-700"
      :class="{ 'pointer-events-none opacity-0': !turned }"
      @click="turned = false"
    />

    <figure
      class="relative w-[90vw] text-center md:w-[min(76vw,1550px,max(620px,160svh-370px))]"
      :class="{ 'z-11': turned }"
    >
      <div class="stage">
        <div
          class="canvas relative cursor-pointer"
          :class="{ turned }"
          @click="turnUnlessSelecting"
        >
          <PaintingSurface
            class="front"
            :motion="motionEnabled"
            :src="imageUrl"
            :alt="art.alt"
            :focus="art.focus"
            :inert="turned"
          />
          <template v-if="backReady">
            <i class="edge left-0" />
            <i class="edge right-0" />
            <LazyPaintingBack
              id="painting-back"
              class="back absolute inset-0"
              :painting="art"
              :inert="!turned"
            />
          </template>
        </div>
      </div>
      <figcaption>
        <button
          type="button"
          class="mt-3.5 ml-auto block cursor-pointer text-right hover:text-accent lg:absolute lg:right-0 lg:max-w-[30%]"
          aria-controls="painting-back"
          :aria-expanded="turned"
          @click="turn"
        >
          <PaintingLabel :painting="art" />
        </button>
        <div class="pt-3.5">
          <NuxtLink
            to="/blog/ai-generated-painting"
            class="magnetic group relative inline-block font-serif text-[38px] font-normal tracking-[-0.055em] italic"
          >
            <Icon
              name="lucide:sparkle"
              size="21"
              class="absolute top-3 -left-8 text-accent motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-125 motion-safe:group-hover:rotate-180 motion-safe:group-focus-visible:rotate-180 motion-safe:group-focus-visible:scale-125"
            />
            Code is art<span class="text-accent">.</span>
          </NuxtLink>
          <p class="mt-3 text-sm leading-[1.55] text-ink/75">
            This painting evolves with my GitHub activity.
          </p>
          <div class="mt-1 flex justify-center gap-4 font-mono text-xs text-ink/70 underline underline-offset-4">
            <NuxtLink
              to="/blog/ai-generated-painting"
              class="magnetic p-2"
            >
              How it works
            </NuxtLink>
            <NuxtLink
              to="/gallery"
              class="magnetic inline-flex items-center gap-1 p-2"
            >
              View collection <Icon name="lucide:arrow-up-right" />
            </NuxtLink>
          </div>
        </div>
      </figcaption>
    </figure>

    <NuxtLink
      v-if="art.id"
      to="/"
      class="absolute bottom-6 p-2 font-mono text-xs text-accent"
    >
      {{ art.name }} · Exit preview x
    </NuxtLink>
    <a
      v-else
      href="#projects"
      class="magnetic absolute bottom-6 p-2"
      aria-label="Scroll to projects"
    >
      <Icon
        name="lucide:arrow-down"
        class="scroll-arrow"
        size="24"
      />
    </a>
    <LazyAmbientEffects
      v-if="motionEnabled"
      :layers="effects"
    />
  </section>
</template>

<style scoped>
.back { opacity: 0; }
.turned .back { opacity: 1; }
.front, .back { transition: opacity 300ms; }
.turned .front { opacity: 0; }
.edge { display: none; }

@media (prefers-reduced-motion: no-preference) {
  .scroll-arrow { animation: bob 2.4s infinite; }

  /* With motion the painting turns in space instead of fading. */
  .stage { perspective: 2400px; }

  .canvas {
    --depth: clamp(16px, 2.4vw, 32px);
    --turn: 1200ms cubic-bezier(0.45, 0.05, 0.15, 1);
    transform-style: preserve-3d;
    transform-origin: 50% 50% calc(var(--depth) / -2);
    transition: transform var(--turn);
  }

  .canvas.turned { transform: rotateY(180deg); }

  .canvas :is(.front, .back) {
    opacity: 1;
    backface-visibility: hidden;
    transition: filter var(--turn);
  }

  .back { transform: translateZ(calc(var(--depth) * -1)) rotateY(180deg); }

  /* Each side gets darker as it turns away from the light. */
  .turned .front, .canvas:not(.turned) .back { filter: brightness(0.35); }

  /* The canvas wrapped around the sides gives the painting its thickness. */
  .edge {
    display: block;
    position: absolute;
    inset-block: 0;
    width: var(--depth);
    background: linear-gradient(90deg, #0003, #0007), url("~/assets/painting/linen.webp") 0 0 / 320px;
  }

  .edge.left-0 { transform-origin: left; transform: rotateY(90deg); }
  .edge.right-0 { transform-origin: right; transform: rotateY(-90deg); }

  figure {
    animation: reveal 720ms ease-out both;
  }

  @supports (animation-timeline: scroll()) {
    figure {
      animation: reveal 720ms ease-out both, recede linear both;
      animation-timeline: auto, scroll(root);
      animation-range: normal, 0 85vh;
    }
  }
}

@keyframes bob {
  50% { translate: 0 6px; }
}

@keyframes reveal {
  from { opacity: 0.3; transform: translateY(12px); }
}

@keyframes recede {
  to { scale: 0.76; rotate: x 27deg; opacity: 0.25; }
}
</style>
