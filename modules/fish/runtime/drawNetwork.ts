import type { Sample } from './monitor'
import { columnX, nodeY, type Layer, type NodeIndex } from './networkLayout'

const MAX_PIXEL_RATIO = 2

/** Weights are small, so they are scaled up until a weight of 1/6 draws at full strength. */
const WEIGHT_GAIN = 6

const CURVE_HANDLE_WIDTH = 0.16

const MINIATURE_LINE_WIDTH = 0.65
/** Miniatures skip weak input connections to stay readable. */
const MINIATURE_MIN_INPUT_WEIGHT = 0.04

const DOT_MAX_RADIUS = [2.4, 2.8, 4]
const DOT_HEIGHT_SHARE = 0.39
const DOT_MIN_ALPHA = 0.42

type Colors = { positive: string, negative: string, neutral: string }
type Canvas2D = { ctx: CanvasRenderingContext2D, width: number, height: number }

/** Draws the full network, dimming everything not linked to the focused node. */
export function drawNetworkGraph(
  canvas: HTMLCanvasElement,
  layers: readonly Layer[],
  sample: Sample | null,
  focus: NodeIndex | null,
) {
  if (!canDraw(canvas, layers, sample)) return
  const surface = prepareCanvas(canvas)
  drawConnections(surface, layers, sample, readColors(canvas), focus, false)
}

/** Draws a small network with connections plus one dot per neuron value. */
export function drawMiniature(
  canvas: HTMLCanvasElement,
  layers: readonly Layer[],
  sample: Sample | null,
) {
  if (!canDraw(canvas, layers, sample)) return
  const surface = prepareCanvas(canvas)
  const colors = readColors(canvas)
  drawConnections(surface, layers, sample, colors, null, true)
  drawNeuronDots(surface, layers, sample, colors)
}

function canDraw(
  canvas: HTMLCanvasElement,
  layers: readonly Layer[],
  sample: Sample | null,
): sample is Sample {
  // A sample from another version can arrive for a frame after a switch.
  return !!sample && canvas.clientWidth > 0 && sample.hidden.length === layers[1]!.count
}

/** Matches the backing store to the displayed size and returns a cleared context. */
function prepareCanvas(canvas: HTMLCanvasElement): Canvas2D {
  const ctx = canvas.getContext('2d')!
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  const ratio = Math.min(devicePixelRatio, MAX_PIXEL_RATIO)
  const pixelWidth = Math.round(width * ratio)
  const pixelHeight = Math.round(height * ratio)
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth
    canvas.height = pixelHeight
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, width, height)
  return { ctx, width, height }
}

function readColors(canvas: HTMLCanvasElement): Colors {
  const style = getComputedStyle(canvas)
  return {
    positive: style.getPropertyValue('--positive').trim(),
    negative: style.getPropertyValue('--negative').trim(),
    neutral: style.color,
  }
}

function touchesFocus(focus: NodeIndex, layer: number, source: number, destination: number) {
  return (
    (focus.layer === layer && focus.node === source)
    || (focus.layer === layer + 1 && focus.node === destination)
  )
}

function lineWidth(magnitude: number, focused: boolean, miniature: boolean) {
  if (miniature) return MINIATURE_LINE_WIDTH
  return focused ? 1 + 1.3 * magnitude : 0.7 + 0.55 * magnitude
}

function lineAlpha(magnitude: number, layer: number, focused: boolean) {
  if (focused) return 0.32 + 0.62 * magnitude
  return layer === 0 ? 0.025 + 0.14 * magnitude : 0.12 + 0.43 * magnitude
}

function drawConnections(
  { ctx, width, height }: Canvas2D,
  layers: readonly Layer[],
  sample: Sample,
  colors: Colors,
  focus: NodeIndex | null,
  miniature: boolean,
) {
  for (let layer = 0; layer < layers.length - 1; layer++) {
    const sources = layers[layer]!.count
    const destinations = layers[layer + 1]!.count
    const weights = sample.weights[layer]!
    const startX = columnX(layer) * width
    const endX = columnX(layer + 1) * width
    const handle = width * CURVE_HANDLE_WIDTH

    for (let source = 0; source < sources; source++) {
      for (let destination = 0; destination < destinations; destination++) {
        if (focus && !touchesFocus(focus, layer, source, destination)) continue
        // Each destination has one final bias weight, with no source node.
        const weight = weights[destination * (sources + 1) + source]
        if (!weight) continue
        if (miniature && layer === 0 && Math.abs(weight) < MINIATURE_MIN_INPUT_WEIGHT) continue

        const magnitude = Math.min(1, Math.abs(weight) * WEIGHT_GAIN)
        ctx.strokeStyle = weight > 0 ? colors.positive : colors.negative
        ctx.lineWidth = lineWidth(magnitude, !!focus, miniature)
        ctx.globalAlpha = lineAlpha(magnitude, layer, !!focus)
        const startY = nodeY(layers, layer, source) * height
        const endY = nodeY(layers, layer + 1, destination) * height
        ctx.beginPath()
        ctx.moveTo(startX, startY)
        ctx.bezierCurveTo(startX + handle, startY, endX - handle, endY, endX, endY)
        ctx.stroke()
      }
    }
  }
}

function drawNeuronDots(
  { ctx, width, height }: Canvas2D,
  layers: readonly Layer[],
  sample: Sample,
  colors: Colors,
) {
  layers.forEach(({ key, count }, layer) => {
    const radius = Math.min(DOT_MAX_RADIUS[layer]!, (height * DOT_HEIGHT_SHARE) / count)
    for (let node = 0; node < count; node++) {
      const activation = sample[key][node]!
      ctx.globalAlpha = DOT_MIN_ALPHA + (1 - DOT_MIN_ALPHA) * Math.min(1, Math.abs(activation))
      ctx.fillStyle = activation > 0 ? colors.positive : activation < 0 ? colors.negative : colors.neutral
      ctx.beginPath()
      ctx.arc(columnX(layer) * width, nodeY(layers, layer, node) * height, radius, 0, Math.PI * 2)
      ctx.fill()
    }
  })
}
