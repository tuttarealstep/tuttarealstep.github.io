import sharp from 'sharp'
import { colorsPalette, effectNames, type Accent, type VisualEffect } from '../../app/shared/atmosphere.ts'

export type Palette = typeof colorsPalette[number]
export type Style = { palette: Palette, effects: VisualEffect[] }

const MAX_EFFECTS = 2

/** The fields a model fills in while it looks at the finished painting. */
export const styleFields = `- palette: the accent colour of the page around the painting, one of ${colorsPalette.join(', ')}. Choose the most vivid colour that is really in the painting.
- effects: array of 0 to 2 unique effects that continue outside the frame something visible in the painting, such as snow, falling leaves or stars. Empty if nothing fits. Each has type (one of ${effectNames.join(', ')}), intensity (opacity, 0.1 to 1), density (0.1 to 1) and speed (0.5 to 2). Use JSON numbers, for example {"type":"snow","intensity":0.8,"density":0.7,"speed":0.8}.`

const inRange = (value: unknown, min: number, max: number) => {
  const number = Number(value)
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : min
}

/** Drops what the site can't show. The painting is already paid for, so nothing here stops it. */
export function parseStyle(input: Record<string, unknown>): Style {
  const effects = new Map<string, VisualEffect>()
  for (const effect of Array.isArray(input.effects) ? input.effects : []) {
    const type = effectNames.find(name => name === effect?.type)
    if (!type || effects.has(type) || effects.size === MAX_EFFECTS) continue
    effects.set(type, {
      type,
      intensity: inRange(effect.intensity, 0.1, 1),
      density: inRange(effect.density, 0.1, 1),
      speed: inRange(effect.speed, 0.5, 2),
    })
  }
  return {
    palette: colorsPalette.find(name => name === input.palette) ?? 'cobalt',
    effects: [...effects.values()],
  }
}

/** Centre of each palette on the colour wheel, in degrees. */
const paletteHues: Record<Palette, number> = { cobalt: 225, pine: 115, clay: 15, violet: 265, rose: 338, teal: 187, amber: 38 }
const HUE_RANGE = 25
const MIN_SHARE = 0.01

// The paper colours in main.css, and the contrast that small text needs with some margin.
const paper = { light: [250, 249, 246], dark: [16, 18, 26] }
const MIN_CONTRAST = 5

function toHsl([red, green, blue]: number[]) {
  const [r, g, b] = [red! / 255, green! / 255, blue! / 255]
  const max = Math.max(r, g, b)
  const range = max - Math.min(r, g, b)
  const lightness = max - range / 2
  if (!range) return { hue: 0, saturation: 0, lightness }
  const sector = max === r ? (g - b) / range : max === g ? 2 + (b - r) / range : 4 + (r - g) / range
  return { hue: (sector * 60 + 360) % 360, saturation: range / (1 - Math.abs(2 * lightness - 1)), lightness }
}

function toRgb(hue: number, saturation: number, lightness: number) {
  const channel = (offset: number) => {
    const k = (offset + hue / 30) % 12
    return Math.round(255 * (lightness - saturation * Math.min(lightness, 1 - lightness) * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
  }
  return [channel(0), channel(8), channel(4)]
}

function luminance(color: number[]) {
  const [r, g, b] = color.map(value => value / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

export function contrast(a: number[], b: number[]) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (light! + 0.05) / (dark! + 0.05)
}

const toHex = (color: number[]) => '#' + color.map(value => value.toString(16).padStart(2, '0')).join('')

/** The real shade of the palette in this painting, made readable on both themes. Undefined if it is barely there. */
export async function accentFrom(webp: Buffer, palette: Palette): Promise<Accent | undefined> {
  const pixels = await sharp(webp).resize(160, 88, { fit: 'fill' }).removeAlpha().raw().toBuffer()
  let weight = 0
  let offset = 0
  let saturation = 0
  let count = 0
  for (let i = 0; i < pixels.length; i += 3) {
    const color = toHsl([...pixels.subarray(i, i + 3)])
    const distance = (color.hue - paletteHues[palette] + 540) % 360 - 180
    if (Math.abs(distance) > HUE_RANGE || color.saturation < 0.4 || color.lightness < 0.2 || color.lightness > 0.85) continue
    const vividness = color.saturation ** 2
    weight += vividness
    offset += vividness * distance
    saturation += vividness * color.saturation
    count++
  }
  if (count < MIN_SHARE * pixels.length / 3) return undefined

  const hue = (paletteHues[palette] + offset / weight + 360) % 360
  const vivid = Math.min(0.95, Math.max(0.6, saturation / weight))
  let light = 0.5
  while (contrast(toRgb(hue, vivid, light), paper.light) < MIN_CONTRAST) light -= 0.01
  let dark = 0.68
  while (contrast(toRgb(hue, vivid, dark), paper.dark) < MIN_CONTRAST) dark += 0.01
  return { light: toHex(toRgb(hue, vivid, light)), dark: toHex(toRgb(hue, vivid, dark)) }
}
