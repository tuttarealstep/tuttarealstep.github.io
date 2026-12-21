<script setup lang="ts">
const canvas = ref<HTMLCanvasElement>()
let dispose: (() => void) | undefined

onMounted(() => {
  const element = canvas.value
  if (!element) return
  const drawing = element.getContext('2d')
  if (!drawing) return
  const context = drawing

  let width = 0
  let height = 0
  let animationFrame = 0
  let visible = false
  let time = 0
  let previousTime = 0
  let pointerX = 0.5
  let pointerY = 0.5
  let x = pointerX
  let y = pointerY

  function updatePointer(event: PointerEvent) {
    pointerX = event.clientX / window.innerWidth
    pointerY = event.clientY / window.innerHeight
  }

  function draw(now: number) {
    animationFrame = 0
    if (!visible || width === 0 || height === 0) return

    animationFrame = requestAnimationFrame(draw)
    if (now - previousTime < 30) return
    time += Math.min(50, now - previousTime) * 0.00072
    previousTime = now
    x += (pointerX - x) * 0.12
    y += (pointerY - y) * 0.12

    context.clearRect(0, 0, width, height)
    context.strokeStyle = getComputedStyle(context.canvas).color
    context.lineWidth = 0.85

    for (let index = 0; index < 15; index++) {
      const progress = index / 14
      const phase = time + progress * 0.95
      context.globalAlpha = 0.06 + 0.18 * Math.sin(progress * Math.PI) ** 2
      context.beginPath()
      context.moveTo(-20, height * (0.58 + 0.16 * Math.sin(phase) + 0.14 * progress + (y - 0.5) * 0.57 * (1 - x)))
      context.bezierCurveTo(
        width * 0.14,
        height * (0.19 + 0.45 * progress + 0.23 * Math.cos(phase) + 0.32 * (y - 0.5)),
        width * 0.22,
        height * 0.82,
        width * 0.5,
        height * 0.48,
      )
      context.bezierCurveTo(
        width * 0.81,
        height * 0.11,
        width * 0.88,
        height * (0.26 + 0.48 * progress + 0.18 * Math.sin(phase) + 0.34 * (y - 0.5)),
        width + 20,
        height * (0.36 + 0.14 * Math.cos(phase) + 0.12 * progress + (y - 0.5) * 0.55 * x),
      )
      context.stroke()
    }
    context.globalAlpha = 1
  }

  function resume() {
    if (!animationFrame && visible) animationFrame = requestAnimationFrame(draw)
  }

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false
    resume()
  })
  const size = new ResizeObserver(() => {
    const ratio = Math.min(window.devicePixelRatio, 1.5)
    width = element.clientWidth
    height = element.clientHeight
    element.width = width * ratio
    element.height = height * ratio
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    resume()
  })

  visibility.observe(element)
  size.observe(element)

  window.addEventListener('pointermove', updatePointer, { passive: true })
  dispose = () => {
    visibility.disconnect()
    size.disconnect()
    cancelAnimationFrame(animationFrame)

    window.removeEventListener('pointermove', updatePointer)
  }
})

onBeforeUnmount(() => dispose?.())
</script>

<template>
  <canvas
    ref="canvas"
    class="contours pointer-events-none absolute inset-0 size-full text-accent max-md:opacity-50"
    aria-hidden="true"
  />
</template>

<style scoped>
@media (min-width: 48rem) {
  .contours {
    mask-image: linear-gradient(to right, #000, transparent 4%, transparent 6%, #000 11%, #000 89%, transparent 94%, transparent 96%, #000);
  }
}
</style>
