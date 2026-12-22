<script setup lang="ts">
import type { PaintingRipple } from '~/utils/painting/createRippleEffect'

const props = withDefaults(defineProps<{
  motion: boolean
  src: string
  alt: string
  focus?: number
}>(), {
  focus: 0.5,
})

const image = useTemplateRef<HTMLImageElement>('image')
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
// The build adds an AVIF next to every WebP painting. In development only the WebP exists.
const avif = computed(() => import.meta.dev ? undefined : props.src.replace('.webp', '.avif'))

let ripple: PaintingRipple | null = null
let starting: Promise<void> | null = null

function disposeRipple() {
  ripple?.dispose()
  ripple = null
  starting = null
}

/** The effect copies the painting to the GPU, so it starts with the first touch and not with the page. */
async function addWave(event: PointerEvent) {
  starting ??= initialiseRipple()
  await starting
  ripple?.addWave(event)
}

async function initialiseRipple() {
  if (!props.motion || !image.value?.complete || !image.value.naturalWidth) return
  const { createRippleEffect } = await import('~/utils/painting/createRippleEffect')
  if (ripple || !props.motion || !canvas.value || !image.value?.naturalWidth) return
  ripple = createRippleEffect(canvas.value, image.value, props.focus)
}

watch(() => [props.motion, props.src, props.focus], disposeRipple, { flush: 'post' })
onBeforeUnmount(disposeRipple)
</script>

<template>
  <div
    class="relative h-[min(52svh,100vw)] w-full motion-safe:cursor-crosshair overflow-hidden bg-[#182e51] shadow-[0_16px_30px_-20px_#211d1990] md:h-auto md:aspect-[1.88]"
    @pointermove="addWave"
    @pointerdown="addWave"
  >
    <picture>
      <source
        v-if="avif"
        :srcset="avif"
        type="image/avif"
      >
      <img
        ref="image"
        :src="src"
        :alt="alt"
        :style="{ objectPosition: `${focus * 100}% center` }"
        class="absolute inset-0 size-full object-cover"
        fetchpriority="high"
        @load="disposeRipple"
      >
    </picture>
    <canvas
      v-if="motion"
      ref="canvas"
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 size-full opacity-0"
    />
  </div>
</template>
