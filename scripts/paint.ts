// Paints the picture on the home page. See "The painting" in README.md.
import { mkdir, writeFile } from 'node:fs/promises'
import { inspect, parseArgs } from 'node:util'
import { describeActivity, type GitHubEvent } from './painting/activity.ts'
import { chooseScene } from './painting/calendar.ts'
import { createPainting } from './painting/createPainting.ts'
import { readJson, writeJson } from './painting/files.ts'
import { addToGallery } from './painting/gallery.ts'
import { fetchEvents, fetchRepositories } from './painting/github.ts'
import { createOpenRouter } from './painting/openrouter.ts'
import { chooseSubject, dateInRome, lastActiveDay, planPainting, type Brief, type History } from './painting/plan.ts'

const ART_FILE = 'app/art.json'
const PAINTING_FILE = 'public/painting.webp'
const STATE_FILE = 'scripts/painting/state.json'

const print = (brief: Brief) => console.log(inspect(brief, { depth: null }))

async function activityOf(events: GitHubEvent[]) {
  return events.length ? describeActivity(events, await fetchRepositories(events)) : undefined
}

async function paint(brief: Brief) {
  const { alt } = await readJson<{ alt: string }>(ART_FILE)
  return createPainting(createOpenRouter(process.env.OPENROUTER_API_KEY), brief, alt)
}

/** Paid. Saves a trial under output/ and leaves the site untouched. */
async function preview(brief: Brief) {
  print(brief)
  const { webp, art, world, subject, imagePrompt } = await paint(brief)
  const folder = `output/painting-${brief.date}-${Date.now()}`
  await mkdir(folder, { recursive: true })
  await writeFile(folder + '/painting.webp', webp)
  await writeJson(folder + '/painting.json', { art, brief, world, subject, imagePrompt })
  console.log('Saved in', folder)
}

/** Shows today's plan for free. With `publish`, pays for the painting and updates the site. */
async function today(publish: boolean) {
  const history = await readJson<History>(STATE_FILE)
  const now = new Date()
  // The night run only paints for the calendar, never because of new activity.
  const calendarOnly = process.env.CALENDAR_ONLY === 'true'
  const skip = calendarOnly && !planPainting([], history, now)
  const plan = skip ? null : planPainting(await fetchEvents(), history, now)
  if (!plan) return console.log('Nothing new to paint today.')

  const brief: Brief = { ...plan.scene, activity: await activityOf(plan.events) }
  brief.subject = chooseSubject(brief, history.recent)
  print(brief)
  if (!publish) return console.log('Plan only. Add --publish to paint it.')

  const { webp, art, world } = await paint(brief)
  await writeFile(PAINTING_FILE, webp)
  await writeJson(ART_FILE, await addToGallery(webp, art))
  await writeJson(STATE_FILE, plan.historyWith({ world, subject: brief.subject }))
}

const { values: options } = parseArgs({
  options: {
    publish: { type: 'boolean', default: false },
    preview: { type: 'boolean', default: false },
    date: { type: 'string' },
  },
})
if (options.publish && (options.preview || options.date)) throw Error('--publish only works on its own')
const date = options.date ?? dateInRome(new Date())
if (Number.isNaN(Date.parse(date)) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw Error('Use --date YYYY-MM-DD')

const calendarBrief: Brief = { date, ...chooseScene(date) }
if (options.preview) {
  // Without a date, a trial uses the last day with real GitHub activity.
  const activity = options.date ? undefined : await activityOf(lastActiveDay(await fetchEvents()))
  const brief: Brief = { ...calendarBrief, activity }
  await preview({ ...brief, subject: chooseSubject(brief) })
}
else if (options.date) print(calendarBrief)
else await today(options.publish)
