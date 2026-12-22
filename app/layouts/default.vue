<script setup lang="ts">
useLinkMotion()
const painting = usePainting()
const motionEnabled = useMotionEnabled()

// Calmer pointer effects where people read.
const route = useRoute()
const pointerStrength = computed(() => route.path.startsWith('/blog')
  ? { distortion: 0.2, intensity: 0.8 }
  : { distortion: 1, intensity: 1 },
)

const { siteUrl } = useRuntimeConfig().public

const accentStyle = computed(() => {
  const { accent } = painting.value
  return accent && `--color-accent: light-dark(${accent.light}, ${accent.dark})`
})

useHead(() => ({
  htmlAttrs: { 'data-palette': painting.value.palette, 'style': accentStyle.value },
  link: [{ rel: 'alternate', type: 'application/rss+xml', title: 'Field notes', href: new URL('rss.xml', siteUrl).href }],
}))
</script>

<template>
  <div class="isolate">
    <SiteHeader />
    <main class="min-h-[calc(100svh-12rem)]">
      <slot />
    </main>
    <SiteFooter />
    <LazyFishSchool hydrate-on-idle />
    <LazyPointerFlow
      v-if="motionEnabled"
      v-bind="pointerStrength"
    />
  </div>
</template>
