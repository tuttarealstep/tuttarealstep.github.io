<!--
  ::fish-comparison in an article: two schools with the same start, one without its networks.
  They swim in the same 1280 x 720 space as scripts/fish-experiment.ts, so the distances match.
-->
<script setup lang="ts">
import { school } from './flock'
import { createFishRenderer } from './renderer'

const WIDTH = 1280
const HEIGHT = 720
const FRAME_INTERVAL = 1000 / 40

type School = ReturnType<typeof school>

const canvases = useTemplateRef<HTMLCanvasElement[]>('canvases')
const running = ref(false)
const distances = ref([0, 0])
const labels = ['Without the network', 'With the network']

const colorMode = useColorMode()
let restart = () => {}

function withoutNetwork(world: School) {
  const noAnswer = new Float32Array(3)
  for (const fish of world.agents) {
    fish.learn = Object.assign(() => noAnswer, { weights: fish.learn.weights, inspect: fish.learn.inspect })
  }
  return world
}

/** Average distance in pixels between each fish and the centre of its school. */
function distanceFromCentre({ agents }: School) {
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length
  const x = mean(agents.map(fish => fish.x))
  const y = mean(agents.map(fish => fish.y))
  return mean(agents.map(fish => Math.hypot((fish.x - x) * WIDTH, (fish.y - y) * HEIGHT)))
}

onMounted(() => {
  const elements = canvases.value!
  const renderers = elements.map(createFishRenderer)
  let worlds: School[] = []
  let averages: number[] = []
  let clock = 0
  let frame = 0
  let previousTime = 0
  let visible = false

  function draw() {
    worlds.forEach((world, i) => renderers[i]!.draw(world.agents, clock, 0, 1, colorMode.value === 'dark'))
  }

  function step() {
    clock++
    worlds.forEach((world, i) => {
      world.step(WIDTH, HEIGHT)
      averages[i] = averages[i]! + (distanceFromCentre(world) - averages[i]!) * 0.02
    })
    if (clock % 10 === 0) distances.value = averages.map(Math.round)
  }

  function loop(now: number) {
    frame = 0
    if (!running.value || !visible) return
    if (now - previousTime >= FRAME_INTERVAL) {
      previousTime = now
      step()
      draw()
    }
    frame = requestAnimationFrame(loop)
  }

  function schedule() {
    if (!frame && running.value && visible) frame = requestAnimationFrame(loop)
  }

  restart = () => {
    worlds = [withoutNetwork(school()), school()]
    averages = worlds.map(distanceFromCentre)
    distances.value = averages.map(Math.round)
    clock = 0
    draw()
  }

  const resizeObserver = new ResizeObserver(() => {
    elements.forEach((element, i) => renderers[i]!.resize(element.clientWidth, element.clientHeight))
    draw()
  })
  elements.forEach(element => resizeObserver.observe(element))

  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false
    schedule()
  })
  visibilityObserver.observe(elements[0]!.closest('figure')!)

  restart()
  watch(running, schedule)
  watch(() => colorMode.value, draw)
  running.value = window.matchMedia('(prefers-reduced-motion: no-preference)').matches

  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    resizeObserver.disconnect()
    visibilityObserver.disconnect()
  })
})
</script>

<template>
  <figure>
    <div class="schools">
      <div
        v-for="(label, i) in labels"
        :key="label"
      >
        <canvas
          ref="canvases"
          role="img"
          :aria-label="`Ten fish swimming. ${label}.`"
        />
        <p>
          <span>{{ label }}</span>
          <strong>{{ distances[i] }} px</strong>
        </p>
      </div>
    </div>
    <div class="controls">
      <button
        type="button"
        @click="running = !running"
      >
        {{ running ? 'Pause' : 'Play' }}
      </button>
      <button
        type="button"
        @click="restart()"
      >
        Restart
      </button>
    </div>
  </figure>
</template>

<style scoped>
.schools {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 20px;
}

canvas {
  width: 100%;
  aspect-ratio: 16 / 9;
  border: 1px solid var(--color-line);
}

p {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 15px;
}

.controls {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

button {
  padding: 6px 14px;
  border: 1px solid var(--color-line);
  border-radius: 4px;
  font-size: 15px;
  cursor: pointer;
}
</style>
