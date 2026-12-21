<script setup lang="ts">
import { ALL_FISH, useMonitor } from './monitor'
import { models } from './flock'
import { formatReading, isEvolving } from './networkLayout'
import EvolutionPanel from './EvolutionPanel.vue'
import NetworkGraph from './NetworkGraph.vue'
import NetworkOverview from './NetworkOverview.vue'

const { selected, sample, version, overview, visible } = useMonitor()

const versionTitles = {
  v1: 'V1 · Original',
  v2: 'V2 · Local',
  v3: 'V3 · Evolution',
}

const root = useTemplateRef<HTMLElement>('root')
const graph = useTemplateRef('graph')
const miniatures = useTemplateRef('miniatures')

const evolving = computed(() => isEvolving(version.value))
const showingOverview = computed(() => selected.value === ALL_FISH)
const readingName = computed(() => evolving.value ? 'Fitness' : 'Mean squared error')

function toggleOverview() {
  selected.value = showingOverview.value ? 0 : ALL_FISH
}

function inspectFish(index: number) {
  selected.value = index
  nextTick(() => root.value?.scrollIntoView({ block: 'nearest' }))
}

let drawFrame = 0

function scheduleDraw() {
  if (drawFrame) return
  drawFrame = requestAnimationFrame(() => {
    drawFrame = 0
    if (!visible.value) return
    graph.value?.draw()
    miniatures.value?.draw()
  })
}

const colorMode = useColorMode()
watch(
  [() => colorMode.value, sample, overview, selected, version, visible],
  scheduleDraw,
  { flush: 'post' },
)

let resizeObserver: ResizeObserver | undefined
let visibilityObserver: IntersectionObserver | undefined

onMounted(() => {
  resizeObserver = new ResizeObserver(scheduleDraw)
  resizeObserver.observe(root.value!)
  visibilityObserver = new IntersectionObserver(([entry]) => {
    if (!entry) return
    visible.value = entry.isIntersecting
    if (visible.value) scheduleDraw()
  })
  visibilityObserver.observe(root.value!)
})

onBeforeUnmount(() => {
  visibilityObserver?.disconnect()
  visible.value = false
  resizeObserver?.disconnect()
  cancelAnimationFrame(drawFrame)
})
</script>

<template>
  <div
    ref="root"
    class="monitor"
    data-fish-monitor
    @keydown.esc="graph?.clearSelection()"
  >
    <div
      class="versions"
      role="group"
      aria-label="Active network"
    >
      <button
        v-for="(arch, id) in models"
        :key="id"
        :aria-pressed="version === id"
        @click="version = id"
      >
        <strong>{{ versionTitles[id] }}</strong>
        <span>{{ arch.inputs }} → {{ arch.width }} → 3</span>
      </button>
    </div>
    <div class="readings">
      <button
        class="all"
        :aria-pressed="showingOverview"
        @click="toggleOverview"
      >
        {{ showingOverview ? "Single fish" : "All fish" }}
      </button>
      <select
        v-if="!showingOverview"
        v-model="selected"
        aria-label="Inspect a fish"
      >
        <option
          v-for="i in 10"
          :key="i"
          :value="i - 1"
        >
          Fish {{ i }}
        </option>
      </select>
      <small v-if="showingOverview">10 networks · {{ readingName }} per
        fish</small><small v-else>{{ readingName }}
        {{ formatReading(version, sample) }}</small>
    </div>
    <EvolutionPanel v-if="evolving" />
    <div class="legend">
      <span>+ Positive</span><span>- Negative</span>
    </div>

    <NetworkOverview
      v-if="showingOverview"
      ref="miniatures"
      @select="inspectFish"
    />
    <NetworkGraph
      v-else
      ref="graph"
      @change="scheduleDraw"
    />
  </div>
</template>

<style scoped>
.monitor {
  --positive: #008547;
  --negative: #d83241;
  background: transparent;
  margin: 28px 0;
  padding: 20px 0;
  border-block: 1px solid var(--color-line);
}
:global(html.dark .monitor) {
  --positive: #50dc91;
  --negative: #ff747a;
}
button {
  color: inherit;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font: inherit;
}
.versions {
  display: flex;
  gap: 6px;
  padding: 4px;
  background: color-mix(in srgb, var(--color-ink) 6%, var(--color-paper));
  border-radius: 8px;
  margin-bottom: 18px;
}
.versions button {
  flex: 1;
  display: grid;
  gap: 4px;
  padding: 10px 5px;
  border-radius: 6px;
  font-size: 14px;
}
.versions button[aria-pressed="true"] {
  color: var(--color-paper);
  background: var(--color-accent);
}
.versions span {
  font:
    12px "IBM Plex Mono",
    monospace;
}
.readings,
.legend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.all {
  color: var(--color-accent);
  font-weight: 650;
  padding: 8px 0;
}
.all:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
select {
  background: var(--color-paper);
  color: var(--color-ink);
  border: 1px solid var(--color-line);
  padding: 8px;
  font: inherit;
}
.legend {
  justify-content: center;
  gap: 22px;
  font-size: 13px;
  font-weight: 700;
  margin: 22px 0;
}
.legend span:first-child {
  color: var(--positive);
}
.legend span:last-child {
  color: var(--negative);
}
@media (max-width: 540px) {
  .versions {
    gap: 2px;
  }
  .versions button {
    font-size: 11px;
    padding: 10px 1px;
  }
  .versions span {
    font-size: 10px;
  }
}
</style>
