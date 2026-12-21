export const colorsPalette = ['cobalt', 'pine', 'clay', 'violet', 'rose', 'teal', 'amber'] as const

export const effectNames = ['stars', 'snow', 'fireflies', 'meteors', 'leaves', 'petals', 'rain', 'bubbles', 'embers'] as const

/** A shade taken from the painting, for the light and the dark theme. */
export type Accent = { light: string, dark: string }

export type VisualEffect = {
  type: typeof effectNames[number]
  intensity: number
  density: number
  speed: number
}

const christmasSnow: VisualEffect = { type: 'snow', intensity: 0.9, density: 1, speed: 0.8 }

/** From 20 to 30 December it snows on the site, whatever the painting shows. */
export function withChristmasSnow(effects: VisualEffect[], date: Date): VisualEffect[] {
  const isDecember = date.getMonth() === 11
  const day = date.getDate()
  if (!isDecember || day < 20 || day > 30 || effects.some(effect => effect.type === 'snow')) return effects
  return [christmasSnow, ...effects.slice(0, 1)]
}
