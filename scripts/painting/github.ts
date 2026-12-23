import { isPaintable, type GitHubEvent, type Repository } from './activity.ts'

const USER = 'tuttarealstep'
const MAX_REPOSITORIES = 5
const WEEK = 7 * 86_400_000

/** Two tokens, so public activity can still be read when the personal one expires. */
const publicToken = () => process.env.GH_TOKEN
const privateToken = () => process.env.ACTIVITY_TOKEN

async function getJson<T>(path: string, token?: string): Promise<T> {
  const headers: HeadersInit = token ? { Authorization: 'Bearer ' + token } : {}
  const response = await fetch('https://api.github.com/' + path, { headers, signal: AbortSignal.timeout(30_000) })
  if (!response.ok) throw Error('GitHub HTTP ' + response.status)
  return response.json()
}

type RepositoryEvent = GitHubEvent & { actor: { login: string } }

async function getEvents(path: string, token?: string) {
  const events: RepositoryEvent[] = []
  // GitHub serves at most 300 events.
  for (let page = 1; page <= 3; page++) {
    const batch = await getJson<RepositoryEvent[]>(`${path}?per_page=100&page=${page}`, token)
    events.push(...batch)
    if (batch.length < 100) break
  }
  return events
}

/** The private repositories changed in the last week. */
async function findPrivateRepositories() {
  const repositories = await getJson<{ full_name: string, pushed_at: string }[]>(
    'user/repos?visibility=private&affiliation=owner&sort=pushed&per_page=100',
    privateToken(),
  )
  return repositories
    .filter(repository => Date.parse(repository.pushed_at) >= Date.now() - WEEK)
    .map(repository => repository.full_name)
}

/** Private activity is optional: what cannot be read is left out. The log is public, so it never names a repository. */
function skipPrivate(error: unknown) {
  console.warn('Some private activity was left out:', error instanceof Error ? error.message : 'unknown error')
  return []
}

/** A fine-grained token sees private events only one repository at a time. */
async function fetchPrivateEvents() {
  if (!privateToken()) return []
  const repositories = await findPrivateRepositories().catch(skipPrivate)
  const batches = await Promise.all(repositories.map(name =>
    getEvents(`repos/${name}/events`, privateToken()).catch(skipPrivate),
  ))
  // Events from before a repository became private are still marked as public.
  return batches.flat().map(event => ({ ...event, public: false }))
}

/** What the user did. Only the public events are required. */
export async function fetchEvents() {
  const batches = await Promise.all([
    getEvents(`users/${USER}/events/public`, publicToken()),
    fetchPrivateEvents(),
  ])
  return batches.flat().filter(event => event.actor.login === USER && isPaintable(event))
}

/** Languages of the user's own repositories. Other people's text stays out of the prompt. */
export async function fetchRepositories(events: GitHubEvent[]): Promise<Repository[]> {
  const own = events.filter(event => event.repo.name.startsWith(USER + '/'))
  const isPublic = new Map(own.map(event => [event.repo.name, event.public]))
  return Promise.all([...isPublic].slice(0, MAX_REPOSITORIES).map(([name, visible]) =>
    // A deleted or unreadable repository only costs its material, not the painting.
    getJson<Repository>('repos/' + name, visible ? publicToken() : privateToken()).catch(() => ({ language: null })),
  ))
}
