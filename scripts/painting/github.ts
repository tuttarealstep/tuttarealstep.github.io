import type { GitHubEvent, Repository } from './activity.ts'

const USER = 'tuttarealstep'
const MAX_REPOSITORIES = 5

async function getJson<T>(path: string): Promise<T> {
  const headers: HeadersInit = process.env.GH_TOKEN ? { Authorization: 'Bearer ' + process.env.GH_TOKEN } : {}
  const response = await fetch('https://api.github.com/' + path, { headers, signal: AbortSignal.timeout(30_000) })
  if (!response.ok) throw Error('GitHub HTTP ' + response.status)
  return response.json()
}

export async function fetchEvents() {
  const events: GitHubEvent[] = []
  // GitHub serves at most 300 public events.
  for (let page = 1; page <= 3; page++) {
    const batch = await getJson<GitHubEvent[]>(`users/${USER}/events/public?per_page=100&page=${page}`)
    events.push(...batch)
    if (batch.length < 100) break
  }
  return events
}

/** Languages of the user's own repositories. Other people's text stays out of the prompt. */
export async function fetchRepositories(events: GitHubEvent[]) {
  const names = new Set(events.map(event => event.repo.name).filter(name => name.startsWith(USER + '/')))
  return Promise.all([...names].slice(0, MAX_REPOSITORIES).map(name => getJson<Repository>('repos/' + name)))
}
