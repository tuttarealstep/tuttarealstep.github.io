import type { Activity, GitHubEvent } from './activity.ts'
import { chooseScene, pickFresh, type Scene } from './calendar.ts'

const DAY = 86_400_000
const REMEMBERED_PAINTINGS = 8

/** What has already been painted, saved in state.json. */
export type History = {
  /** When GitHub was last checked for a painting. */
  checked: string | null
  /** The public events of the day before the check. The file is public, so private ids stay out. */
  seen: string[]
  /** The last published scenes, newest first. */
  recent: PaintedScene[]
}

/** What changes from one painting to the next: the place the art director chose and the subject it received. */
type Painted = { world: string, subject?: string }

/** A published scene. The oldest ones have no palette and view. */
type PaintedScene = Omit<Scene, 'worlds' | 'palette' | 'view'> & Partial<Pick<Scene, 'palette' | 'view'>> & Painted & { date: string }

/** Everything the models are told. Without new activity only the calendar speaks. */
export type Brief = Scene & { date: string, activity?: Activity, subject?: string }

const romeDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' })

export function dateInRome(time: Date) {
  return romeDate.format(time)
}

/** A subject for the most memorable thing that happened. On holidays the holiday is the subject. */
export function chooseSubject(brief: Brief, recent: { subject?: string }[] = [], random = Math.random) {
  if (brief.holiday || !brief.activity?.elements.length) return undefined
  return pickFresh(brief.activity.elements[0]!.subjects, recent.map(scene => scene.subject), 1, random)[0]
}

/** The facts behind a painting, as shown in the gallery. */
export function inspirationOf({ holiday, activity }: Brief) {
  return [
    ...(holiday ? [holiday] : []),
    ...(activity?.elements.map(element => element.what) ?? []),
    ...(activity?.languages ?? []),
  ]
}

/** Events of the most recent active day, to try the pipeline on real activity. */
export function lastActiveDay(events: GitHubEvent[]) {
  const dayOf = (event: GitHubEvent) => dateInRome(new Date(event.created_at))
  const latest = events.map(dayOf).sort().at(-1)
  return events.filter(event => dayOf(event) === latest)
}

/** Events of the last week that the previous painting has not already used. */
function newEvents(events: GitHubEvent[], history: History, now: Date) {
  const seen = new Set(history.seen)
  const lastCheck = history.checked ? Date.parse(history.checked) : now.getTime()
  // GitHub can publish events late, so look one day behind the last check.
  const since = Math.max(now.getTime() - 7 * DAY, lastCheck - DAY)
  return events.filter((event) => {
    const created = Date.parse(event.created_at)
    if (created < since) return false
    // Private ids are not saved, so the time of the last check tells what is new.
    // A private event that GitHub reports late is lost, but none is painted twice.
    if (!event.public) return created > lastCheck && created <= now.getTime()
    return !seen.has(event.id)
  })
}

/**
 * Decides whether today deserves a new painting: at most one a day, when there
 * is new activity, on a holiday, or on the day after one to clear its theme.
 * Returns the scene, the events behind it and a function that gives the history
 * to save afterwards, once the place and the subject are known.
 */
export function planPainting(events: GitHubEvent[], history: History, now: Date) {
  const date = dateInRome(now)
  const last = history.recent[0]
  if (last?.date === date) return null

  const scene = { date, ...chooseScene(date, history.recent) }
  const fresh = newEvents(events, history, now)
  if (!fresh.length && !scene.holiday && !last?.holiday) return null

  const { worlds: _worlds, ...details } = scene
  const historyWith = (painted: Painted): History => ({
    checked: now.toISOString(),
    // Older events are left out by the date, see newEvents.
    seen: events
      .filter(event => event.public && Date.parse(event.created_at) >= now.getTime() - DAY)
      .map(event => event.id),
    recent: [{ ...details, ...painted }, ...history.recent].slice(0, REMEMBERED_PAINTINGS),
  })
  return { scene, events: fresh, historyWith }
}
