import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'
import { readJson, writeJson } from './files.ts'

const GALLERY_FILE = 'app/data/gallery.json'
const IMAGES_FOLDER = 'public/gallery'

type Entry = { date: string, number: number }

/** The next number in the collection. A day that is painted again keeps its own. */
export function numberFor(date: string, entries: Entry[]) {
  const sameDay = entries.find(entry => entry.date === date)
  return sameDay?.number ?? Math.max(0, ...entries.map(entry => entry.number)) + 1
}

/** Keeps a published painting with its style, so /gallery can reopen it on the home page. Returns it numbered. */
export async function addToGallery<Art extends { date: string }>(webp: Buffer, art: Art) {
  await mkdir(IMAGES_FOLDER, { recursive: true })
  await Promise.all([
    sharp(webp).avif({ quality: 60 }).toFile(`${IMAGES_FOLDER}/${art.date}.avif`),
    sharp(webp).resize(800).webp({ quality: 78 }).toFile(`${IMAGES_FOLDER}/${art.date}-small.webp`),
  ])
  const entries = await readJson<Entry[]>(GALLERY_FILE)
  const numbered = { number: numberFor(art.date, entries), ...art }
  await writeJson(GALLERY_FILE, [numbered, ...entries.filter(entry => entry.date !== art.date)])
  return numbered
}
