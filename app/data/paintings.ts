import type { Accent, colorsPalette, VisualEffect } from '../shared/atmosphere'
import examples from './examples.json'
import published from './gallery.json'

export interface Painting {
  date?: string
  /** Its position in the collection. The examples have none. */
  number?: number
  title: string
  name?: string
  id?: string
  /** File under public/. Only previews have one. */
  image?: string
  /** Horizontal point to keep visible when the painting is cropped, from 0 to 1. */
  focus?: number
  alt: string
  note?: string
  /** The facts behind it, such as "2 merged pull requests". */
  inspiration?: string[]
  palette: typeof colorsPalette[number]
  /** The shade of the palette in this painting. Without it the site uses the standard one. */
  accent?: Accent
  effects: VisualEffect[]
}

/** Every published painting, newest first. */
export const gallery = published as (Painting & { date: string })[]

/** Paintings the home page can show with ?preview=id: examples by name, published ones by date. */
export const previews: Painting[] = [
  ...(examples as Painting[]).map(painting => ({ ...painting, image: painting.id + '.webp' })),
  ...gallery.map(painting => ({
    ...painting,
    id: painting.date,
    name: painting.date,
    image: `gallery/${painting.date}.avif`,
  })),
]
