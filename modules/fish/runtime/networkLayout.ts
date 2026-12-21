import { models, senses, type Version } from './flock'
import type { Sample } from './monitor'

export type NodeIndex = { layer: number, node: number }

export const OUTPUT_COUNT = 3
const LAYER_INPUT = 0
const LAYER_OUTPUT = 2

/** Horizontal position of a layer column, as a 0..1 fraction of the width. */
const FIRST_COLUMN_X = 0.05
const COLUMN_GAP = 0.45

/** Vertical share of the height that each layer's nodes are spread over. */
const LAYER_SPREAD = [0.96, 0.825, 0.72]

export const isEvolving = (version: Version) => version === 'v3'

export function describeLayers(version: Version) {
  const { inputs, width } = models[version]
  return [
    { key: 'input', name: 'Inputs', count: inputs },
    { key: 'hidden', name: 'Hidden', count: width },
    { key: 'out', name: 'Outputs', count: OUTPUT_COUNT },
  ] as const
}

export type Layer = ReturnType<typeof describeLayers>[number]

export function columnX(layer: number) {
  return FIRST_COLUMN_X + layer * COLUMN_GAP
}

/** Vertical position of a node inside its layer column, as a 0..1 fraction. */
export function nodeY(layers: readonly Layer[], layer: number, node: number) {
  const count = layers[layer]!.count
  return 0.5 + ((node - (count - 1) / 2) * LAYER_SPREAD[layer]!) / count
}

export function nodeLabel(version: Version, layer: number, node: number) {
  if (layer === LAYER_INPUT) {
    if (version !== 'v1') return senses[node]
    // The original network sees ten fish as four numbers each.
    const fish = Math.floor(node / 4) + 1
    return `Fish ${fish} · ${['X', 'Y', 'Velocity X', 'Velocity Y'][node % 4]}`
  }
  if (layer === LAYER_OUTPUT) {
    return isEvolving(version)
      ? ['Thrust X', 'Thrust Y', 'Throttle'][node]
      : ['Centre X', 'Centre Y', 'Turn'][node]
  }
  return 'Hidden ' + (node + 1)
}

/** The number each panel shows for a fish: fitness when evolving, otherwise the error. */
export function formatReading(version: Version, sample: Sample | null) {
  if (isEvolving(version)) {
    return sample?.fitness == null ? '-' : (100 * sample.fitness).toFixed(1) + '%'
  }
  return sample?.error?.toFixed(4) ?? '-'
}
