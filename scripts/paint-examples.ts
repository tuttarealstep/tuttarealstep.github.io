// Repaints the ?preview= examples. Paid: four to seven model calls for each one.
// Usage: npm run paint:examples -- christmas earth   (no names means all)
import { writeFile } from 'node:fs/promises'
import { chooseScene } from './painting/calendar.ts'
import { createPainting } from './painting/createPainting.ts'
import { readJson, writeJson } from './painting/files.ts'
import { createOpenRouter } from './painting/openrouter.ts'

const EXAMPLES_FILE = 'app/data/examples.json'

type Example = { id: string, name: string, date: string, alt: string }

const examples = await readJson<Example[]>(EXAMPLES_FILE)
const requested = process.argv.slice(2)
const unknown = requested.filter(id => !examples.some(example => example.id === id))
if (unknown.length) throw Error('Unknown examples: ' + unknown.join(', '))

const openRouter = createOpenRouter(process.env.OPENROUTER_API_KEY)
for (const [index, { id, name, date, alt }] of examples.entries()) {
  if (requested.length && !requested.includes(id)) continue
  console.log('Painting', name)
  const { webp, art } = await createPainting(openRouter, { date, ...chooseScene(date) }, alt)
  await writeFile(`public/${id}.webp`, webp)
  examples[index] = { id, name, ...art }
  // Saved after each one, so a later failure keeps what was already paid for.
  await writeJson(EXAMPLES_FILE, examples)
}
