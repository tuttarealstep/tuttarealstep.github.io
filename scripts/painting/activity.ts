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
  /** What the painter can turn it into. */
  symbol: string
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
    symbol: 'a departure: a ship leaving harbour, a spaceship taking off, a balloon lifting off, a flock of birds taking flight',
    matches: event => event.type === 'ReleaseEvent',
    publicOnly: true,
  },
  {
    one: 'new project',
    many: 'new projects',
    symbol: 'a beginning: an open gate, a sprout, the first lit window',
    matches: event => event.type === 'PublicEvent'
      || (event.type === 'CreateEvent' && event.payload?.ref_type === 'repository'),
    publicOnly: true,
  },
  {
    one: 'merged pull request',
    many: 'merged pull requests',
    symbol: 'a joining: a bridge, streams or paths that meet',
    matches: event => isPull(event, 'merged'),
  },
  {
    one: 'opened pull request',
    many: 'opened pull requests',
    symbol: 'something under construction: scaffolding, an unfinished stair, a half-built boat',
    matches: event => isPull(event, 'opened'),
  },
  {
    one: 'code review',
    many: 'code reviews',
    symbol: 'someone looking closely: a lamp held up, a figure at a telescope',
    matches: event => event.type === 'PullRequestReviewEvent',
  },
  {
    one: 'issue or comment',
    many: 'issues and comments',
    symbol: 'a conversation: birds on a wire, figures around a fire',
    matches: event => ['IssuesEvent', 'IssueCommentEvent', 'PullRequestReviewCommentEvent'].includes(event.type),
  },
  {
    one: 'push',
    many: 'pushes',
    symbol: 'movement: a traveller on the way, a river, wind, running clouds',
    matches: event => event.type === 'PushEvent',
  },
  {
    one: 'starred project',
    many: 'starred projects',
    symbol: 'one star or lamp brighter than the others',
    matches: event => event.type === 'WatchEvent',
  },
]

/** Leaves out what has no symbol, such as a new branch, and the private events that must stay private. */
export function isPaintable(event: GitHubEvent) {
  return kinds.some(({ matches, publicOnly }) => matches(event) && (event.public || !publicOnly))
}

/** A material or colour for the main language, so projects leave a trace. */
const materials: Record<string, string> = {
  'Rust': 'weathered copper and oxidised iron',
  'TypeScript': 'deep cobalt blue on domes, sails or banners',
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
  const elements = kinds.flatMap(({ one, many, symbol, matches }) => {
    const count = unique.filter(matches).length
    return count ? [{ what: `${count} ${count === 1 ? one : many}`, symbol }] : []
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
