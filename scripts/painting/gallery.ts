import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'
import { readJson, writeJson } from './files.ts'

const GALLERY_FILE = 'app/data/gallery.json'
const IMAGES_FOLDER = 'public/gallery'

/** Keeps a published painting with its style, so /gallery can reopen it on the home page. */
export async function addToGallery(webp: Buffer, art: { date: string }) {
  await mkdir(IMAGES_FOLDER, { recursive: true })
  await Promise.all([
    sharp(webp).avif({ quality: 60 }).toFile(`${IMAGES_FOLDER}/${art.date}.avif`),
    sharp(webp).resize(800).webp({ quality: 78 }).toFile(`${IMAGES_FOLDER}/${art.date}-small.webp`),
  ])
  const entries = await readJson<{ date: string }[]>(GALLERY_FILE)
  await writeJson(GALLERY_FILE, [art, ...entries.filter(entry => entry.date !== art.date)])
}
