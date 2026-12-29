/** The fields used from GitHub's events API. */
export type GitHubEvent = {
  id: string
  type: string
  /** False in private repositories. */
  public: boolean
  created_at: string
  repo: { name: string }
  payload?: { action?: string, ref_type?: string, number?: number }
}

/** The main language of a repository. Names are never sent to the models. */
export type Repository = { language: string | null }

export type Activity = ReturnType<typeof describeActivity>

type Kind = {
  one: string
  many: string
  /** What it means. */
  idea: string
  /** What can carry the whole painting. Things and animals: with a traveller, every painting became the same one. */
  subjects: string[]
  matches: (event: GitHubEvent) => boolean
  /** Private ones stay out: they would announce something not public yet. */
  publicOnly?: true
}

const isPull = (event: GitHubEvent, action: string) =>
  event.type === 'PullRequestEvent' && event.payload?.action === action

/** Most memorable first: the first one that happened becomes the main element. */
const kinds: Kind[] = [
  {
    one: 'release',
    many: 'releases',
    idea: 'a departure',
    subjects: [
      'a spaceship lifting off',
      'an airship slipping its moorings',
      'a tall ship leaving harbour',
      'a hot air balloon rising',
      'an immense flock of birds taking flight',
      'a whale breaching',
    ],
    matches: event => event.type === 'ReleaseEvent',
    publicOnly: true,
  },
  {
    one: 'new project',
    many: 'new projects',
    idea: 'a beginning',
    subjects: [
      'a seed splitting open, as large as a house',
      'a lighthouse lit for the first time',
      'a gate opening for the first time',
      'a phoenix rising from its nest',
      'the first fire in a great forge',
      'a giant flower opening',
    ],
    matches: event => event.type === 'PublicEvent'
      || (event.type === 'CreateEvent' && event.payload?.ref_type === 'repository'),
    publicOnly: true,
  },
  {
    one: 'merged pull request',
    many: 'merged pull requests',
    idea: 'a joining',
    subjects: [
      'a bridge whose two halves meet',
      'two rivers of different colours that merge',
      'two trees with braided trunks',
      'two airships docking in the sky',
      'two moons eclipsing each other',
      'two giant koi circling into one ring',
    ],
    matches: event => isPull(event, 'merged'),
  },
  {
    one: 'opened pull request',
    many: 'opened pull requests',
    idea: 'something under construction',
    subjects: [
      'the bare ribs of a ship on the slipway',
      'a giant nest being woven by birds',
      'a half-built tower with wooden cranes',
      'an airship in its hangar, half covered in cloth',
      'a great clock with its wheels in the open',
      'a giant shell growing its spiral',
    ],
    matches: event => isPull(event, 'opened'),
  },
  {
    one: 'code review',
    many: 'code reviews',
    idea: 'someone looking closely',
    subjects: [
      'a giant telescope turning to the sky',
      'a lighthouse sweeping the dark with its beam',
      'an owl with enormous eyes',
      'a diving bell lighting the deep',
      'an old observatory opening its dome',
      'a heron still over the water',
    ],
    matches: event => event.type === 'PullRequestReviewEvent',
  },
  {
    one: 'issue or comment',
    many: 'issues and comments',
    idea: 'a conversation',
    subjects: [
      'two colossal statues face to face',
      'two lighthouses signalling to each other',
      'a ring of birds on bare branches',
      'a great bell in full swing',
      'two whales circling',
      'a bonfire in a ring of standing stones',
    ],
    matches: event => ['IssuesEvent', 'IssueCommentEvent', 'PullRequestReviewCommentEvent'].includes(event.type),
  },
  {
    one: 'push',
    many: 'pushes',
    idea: 'movement',
    subjects: [
      'a sailing ship leaning into the wind',
      'a comet crossing the sky',
      'a herd of wild horses',
      'a whale swimming through the clouds',
      'a caravan of beetles as large as houses',
      'a windmill in a gale',
      'a school of giant manta rays',
    ],
    matches: event => event.type === 'PushEvent',
  },
  {
    one: 'starred project',
    many: 'starred projects',
    idea: 'one light brighter than the others',
    subjects: [
      'a single star reflected in still water',
      'a giant firefly over a dark forest',
      'a crystal lit from inside',
      'a comet hanging over the sea',
    ],
    matches: event => event.type === 'WatchEvent',
  },
]

/** Leaves out what has no subjects, such as a new branch, and the private events that must stay private. */
export function isPaintable(event: GitHubEvent) {
  return kinds.some(({ matches, publicOnly }) => matches(event) && (event.public || !publicOnly))
}

/** A material or colour for the main language, so projects leave a trace. */
const materials: Record<string, string> = {
  'Rust': 'weathered copper and oxidised iron',
  'TypeScript': 'deep cobalt blue',
  'JavaScript': 'warm yellow lamplight',
  'Vue': 'fresh green leaves',
  'Python': 'reeds and winding water',
  'Shell': 'seashells and wet sand',
  'Go': 'pale turquoise enamel',
  'C++': 'dark polished steel',
  'C': 'rough grey stone',
  'HTML': 'terracotta brick',
  'CSS': 'striped violet fabric',
}

const romeHour = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hourCycle: 'h23' })

function partOfDay(event: GitHubEvent) {
  const hour = Number(romeHour.format(new Date(event.created_at)))
  if (hour < 6) return 'night'
  if (hour < 12) return 'morning'
  if (hour < 18) return 'afternoon'
  return 'evening'
}

function mostCommon<T>(items: T[]) {
  const counts = new Map<T, number>()
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1]).map(([item]) => item)
}

function paceOf(eventCount: number) {
  if (eventCount <= 4) return 'calm'
  return eventCount <= 20 ? 'steady' : 'intense'
}

/** GitHub can report the same pull request action twice. */
function withoutRepeats(events: GitHubEvent[]) {
  const seen = new Set<string>()
  return events.filter((event) => {
    if (event.type !== 'PullRequestEvent') return true
    const key = `${event.repo.name}#${event.payload?.number}:${event.payload?.action}`
    return !seen.has(key) && seen.add(key)
  })
}

/** Turns raw events into elements the art director can paint. */
export function describeActivity(events: GitHubEvent[], repositories: Repository[] = []) {
  const unique = withoutRepeats(events)
  const elements = kinds.flatMap(({ one, many, idea, subjects, matches }) => {
    const count = unique.filter(matches).length
    return count ? [{ what: `${count} ${count === 1 ? one : many}`, idea, subjects }] : []
  })
  const languages = mostCommon(repositories.flatMap(({ language }) => language ?? []))
  return {
    elements,
    languages,
    material: languages.map(language => materials[language]).find(Boolean),
    light: mostCommon(unique.map(partOfDay))[0],
    pace: paceOf(unique.length),
  }
}
