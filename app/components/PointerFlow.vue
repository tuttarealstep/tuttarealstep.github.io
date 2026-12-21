<script setup lang="ts">
import { startPointerFlow } from '~/utils/pointer/flow'

const props = withDefaults(defineProps<{ distortion?: number, intensity?: number }>(), {
  distortion: 1,
  intensity: 1,
})

const lens = ref<HTMLElement>()
const ink = ref<HTMLCanvasElement>()
const map = ref<SVGFEImageElement>()
let dispose: (() => void) | undefined

onMounted(() => {
  if (lens.value && ink.value && map.value) {
    dispose = startPointerFlow(lens.value, ink.value, map.value, () => props)
  }
})

onBeforeUnmount(() => dispose?.())
</script>

<template>
  <div
    class="pointer-events-none fixed inset-0 z-20 overflow-hidden motion-reduce:hidden"
    aria-hidden="true"
  >
    <svg
      width="0"
      height="0"
    >
      <defs>
        <filter
          id="pointer-refraction"
          filterUnits="userSpaceOnUse"
          x="0"
          y="0"
          :width="224"
          :height="224"
          color-interpolation-filters="sRGB"
        >
          <feImage
            ref="map"
            x="0"
            y="0"
            :width="224"
            :height="224"
            preserveAspectRatio="none"
            result="wave"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="wave"
            scale="34"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
    <div
      ref="lens"
      class="lens absolute top-0 left-0 size-56 opacity-0"
    />
    <canvas
      ref="ink"
      class="absolute inset-0 size-full text-accent"
    />
  </div>
</template>

<style scoped>
.lens {
  backdrop-filter: url(#pointer-refraction);
  mask-image: radial-gradient(closest-side, #000 65%, transparent);
}
</style>
