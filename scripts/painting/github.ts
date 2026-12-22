import { isPaintable, type GitHubEvent, type Repository } from './activity.ts'

const USER = 'tuttarealstep'
const MAX_REPOSITORIES = 5
const WEEK = 7 * 86_400_000

async function getJson<T>(path: string): Promise<T> {
  const headers: HeadersInit = process.env.GH_TOKEN ? { Authorization: 'Bearer ' + process.env.GH_TOKEN } : {}
  const response = await fetch('https://api.github.com/' + path, { headers, signal: AbortSignal.timeout(30_000) })
  if (!response.ok) throw Error('GitHub HTTP ' + response.status)
  return response.json()
}

type RepositoryEvent = GitHubEvent & { actor: { login: string } }

async function getEvents(path: string) {
  const events: RepositoryEvent[] = []
  // GitHub serves at most 300 events.
  for (let page = 1; page <= 3; page++) {
    const batch = await getJson<RepositoryEvent[]>(`${path}?per_page=100&page=${page}`)
    events.push(...batch)
    if (batch.length < 100) break
  }
  return events
}

/** The private repositories changed in the last week. The token of GitHub Actions cannot list them. */
async function findPrivateRepositories() {
  if (!process.env.GH_TOKEN?.startsWith('github_pat_')) return []
  const repositories = await getJson<{ full_name: string, pushed_at: string }[]>(
    'user/repos?visibility=private&affiliation=owner&sort=pushed&per_page=100',
  )
  return repositories
    .filter(repository => Date.parse(repository.pushed_at) >= Date.now() - WEEK)
    .map(repository => repository.full_name)
}

/** What the user did. A fine-grained token sees private events only one repository at a time. */
export async function fetchEvents() {
  const repositories = await findPrivateRepositories()
  const batches = await Promise.all([
    getEvents(`users/${USER}/events/public`),
    ...repositories.map(name => getEvents(`repos/${name}/events`)),
  ])
  return batches.flat().filter(event => event.actor.login === USER && isPaintable(event))
}

/** Languages of the user's own repositories. Other people's text stays out of the prompt. */
export async function fetchRepositories(events: GitHubEvent[]): Promise<Repository[]> {
  const names = new Set(events.map(event => event.repo.name).filter(name => name.startsWith(USER + '/')))
  return Promise.all([...names].slice(0, MAX_REPOSITORIES).map(name =>
    // A deleted or unreadable repository only costs its material, not the painting.
    getJson<Repository>('repos/' + name).catch(() => ({ language: null })),
  ))
}
