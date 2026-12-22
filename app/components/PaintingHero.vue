<script setup lang="ts">
import { withChristmasSnow } from '~/shared/atmosphere'

defineProps<{ name: string }>()

const art = usePainting()
const motionEnabled = useMotionEnabled()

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

    <figure class="relative w-[90vw] text-center md:w-[min(76vw,1550px,max(620px,160svh-425px))]">
      <PaintingSurface
        :motion="motionEnabled"
        :src="imageUrl"
        :alt="art.alt"
        :focus="art.focus"
      />
      <figcaption class="mt-6">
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
        <p class="mx-auto mt-3 max-w-[58ch] text-sm leading-[1.55] text-balance text-ink/75">
          {{ art.note }}
        </p>
        <p class="mt-3 font-mono text-xs text-ink/70">
          This painting changes with my GitHub activity.
        </p>
        <div class="flex justify-center gap-4 font-mono text-xs text-ink/70 underline underline-offset-4">
          <NuxtLink
            to="/blog/ai-generated-painting"
            class="magnetic p-2"
          >
            How it works
          </NuxtLink>
          <NuxtLink
            to="/gallery"
            class="magnetic p-2"
          >
            All paintings
          </NuxtLink>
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
@media (prefers-reduced-motion: no-preference) {
  .scroll-arrow { animation: bob 2.4s infinite; }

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
