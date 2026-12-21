<script setup lang="ts">
import { models, senses } from './flock'
import { useMonitor } from './monitor'
import { drawNetworkGraph } from './drawNetwork'
import {
  columnX,
  describeLayers,
  isEvolving,
  nodeLabel,
  nodeY,
  type NodeIndex,
} from './networkLayout'

const emit = defineEmits<{ change: [] }>()

const { sample, version, selected } = useMonitor()

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const evolving = computed(() => isEvolving(version.value))
const model = computed(() => models[version.value])
const layers = computed(() => describeLayers(version.value))

const densityNode = senses.indexOf('Density')
const DENSITY_RANGE_V2 = 180

const locked = ref<NodeIndex | null>(null)
const hover = ref<NodeIndex | null>(null)
const active = computed(() => hover.value ?? locked.value)

function clearSelection() {
  locked.value = null
  hover.value = null
}

// Synchronous so that no frame shows a selection that belongs to another network.
watch([version, selected], clearSelection, { flush: 'sync' })
watch(active, () => emit('change'), { flush: 'post' })

function isNode(target: NodeIndex | null, layer: number, node: number) {
  return target?.layer === layer && target.node === node
}

function choose(layer: number, node: number) {
  locked.value = isNode(locked.value, layer, node) ? null : { layer, node }
  hover.value = null
}

function hoverNode(event: PointerEvent, layer: number, node: number) {
  if (locked.value || event.pointerType !== 'mouse') return
  hover.value = { layer, node }
}

function clearHover() {
  hover.value = null
}

function valueOf(layer: number, node: number) {
  return sample.value?.[layers.value[layer]!.key][node] ?? 0
}

const signColor = (value: number) =>
  value > 0 ? 'var(--positive)' : value < 0 ? 'var(--negative)' : 'var(--color-line)'

/** Nodes stay fully visible unless a node is selected and they are not linked to it. */
function isLinked(layer: number, node: number) {
  if (!active.value) return true
  return Math.abs(active.value.layer - layer) === 1 || isNode(active.value, layer, node)
}

function nodeStyle(layer: number, node: number) {
  const value = valueOf(layer, node)
  return {
    'top': nodeY(layers.value, layer, node) * 100 + '%',
    'color': signColor(value),
    'opacity': isLinked(layer, node) ? 1 : 0.28,
    '--power': 0.3 + 0.7 * Math.min(1, Math.abs(value)),
  }
}

function neighbourCount() {
  const data = sample.value
  if (!data || (!evolving.value && data.error == null)) return '-'
  return Math.round(data.input[densityNode]! * 9) + ' / 9'
}

function draw() {
  if (canvas.value) drawNetworkGraph(canvas.value, layers.value, sample.value, active.value)
}

defineExpose({ draw, clearSelection })
</script>

<template>
  <button
    v-if="version !== 'v1'"
    class="density"
    :aria-pressed="isNode(locked, 0, densityNode)"
    @click="choose(0, densityNode)"
  >
    Density · {{ neighbourCount() }} neighbours within
    {{ evolving ? sample?.range : DENSITY_RANGE_V2 }} px
  </button>
  <div class="labels">
    <small
      v-for="layer of layers"
      :key="layer.key"
    >{{ layer.name }} · {{ layer.count }}</small>
  </div>
  <div
    class="graph"
    :class="{ local: version !== 'v1' }"
    @pointerleave="clearHover"
  >
    <canvas
      ref="canvas"
      aria-hidden="true"
    />

    <div
      v-for="(layer, layerIndex) in layers"
      :key="layer.key"
      class="column"
      :style="{ left: columnX(layerIndex) * 100 + '%' }"
    >
      <button
        v-for="nodeNumber in layer.count"
        :key="nodeNumber"
        type="button"
        :aria-label="nodeLabel(version, layerIndex, nodeNumber - 1)"
        :aria-pressed="isNode(locked, layerIndex, nodeNumber - 1)"
        :class="{ highlight: isNode(active, layerIndex, nodeNumber - 1) }"
        :style="nodeStyle(layerIndex, nodeNumber - 1)"
        @pointerenter="hoverNode($event, layerIndex, nodeNumber - 1)"
        @pointerleave="clearHover"
        @click="choose(layerIndex, nodeNumber - 1)"
      />
    </div>
  </div>
  <div class="status">
    <span v-if="active">{{ nodeLabel(version, active.layer, active.node) }} &nbsp;
      {{ valueOf(active.layer, active.node).toFixed(4) }}</span>
    <span v-else>{{ (model.inputs + 3) * model.width }} connections ·
      {{ (model.inputs + 4) * model.width + 3 }} parameters</span>
    <button
      v-if="locked"
      @click="clearSelection"
    >
      Show all
    </button>
  </div>
  <div class="caption">
    Select a node to isolate its connections. Dots show neuron values and
    lines show weights. Stronger colour means a larger magnitude. Use Pause
    and Step in the folded corner to inspect one update.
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
.labels,
.status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.density {
  color: var(--color-accent);
  font-weight: 650;
  padding: 8px 0;
  font-size: 14px;
  margin-bottom: 12px;
}
.density:hover,
.density[aria-pressed="true"] {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.graph {
  position: relative;
  height: 500px;
  margin: 6px 0;
}
.graph.local {
  height: 380px;
}
.graph canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.column {
  position: absolute;
  top: 0;
  height: 100%;
}
.column button {
  position: absolute;
  display: grid;
  place-items: center;
  transform: translate(-50%, -50%);
  width: 32px;
  height: 12px;
}
.column button:before {
  content: "";
  width: 9px;
  height: 9px;
  background: color-mix(
    in srgb,
    currentColor calc(var(--power) * 100%),
    var(--color-paper)
  );
  border: 1px solid currentColor;
  box-sizing: border-box;
  border-radius: 50%;
  box-shadow: 0 0 0 1px var(--color-paper);
}
.column:nth-last-child(2) button {
  height: 16px;
}
.column:nth-last-child(2) button:before {
  width: 12px;
  height: 12px;
}
.column:last-child button {
  height: 36px;
}
.column:last-child button:before {
  width: 17px;
  height: 17px;
}
.column button.highlight:before {
  outline: 2px solid var(--color-ink);
  outline-offset: 2px;
}
.local .column button {
  height: 19px;
}
.local .column:first-of-type button {
  height: 28px;
}
.local .column:first-of-type button:before {
  width: 12px;
  height: 12px;
}
.local .column:last-child button {
  height: 38px;
}
.status {
  font:
    12px "IBM Plex Mono",
    monospace;
  min-height: 32px;
}
.status button {
  color: var(--color-accent);
  text-decoration: underline;
}
.caption {
  margin-top: 8px;
  font-size: 14px;
  line-height: 1.55;
}
@media (max-width: 600px) {
  .labels small {
    font-size: 10px;
    letter-spacing: 0;
  }
  .labels {
    gap: 4px;
  }
  .graph {
    height: 540px;
  }
}
</style>
