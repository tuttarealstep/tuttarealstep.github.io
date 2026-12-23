import test, { afterEach, beforeEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { fetchEvents } from '../../scripts/painting/github.ts'

const PUBLIC = '/users/tuttarealstep/events/public'
const LIST = '/user/repos'
const eventsOf = (name: string) => `/repos/tuttarealstep/${name}/events`

function push(id: string) {
  return {
    id,
    type: 'PushEvent',
    public: true,
    created_at: new Date().toISOString(),
    actor: { login: 'tuttarealstep' },
    repo: { name: 'tuttarealstep/any' },
  }
}
const repository = (name: string) => ({ full_name: 'tuttarealstep/' + name, pushed_at: new Date().toISOString() })

/** Answers with JSON, or with an error when the answer is a status code. */
function answerWith(answers: Record<string, unknown>) {
  return mock.method(globalThis, 'fetch', async (url: string) => {
    const answer = answers[new URL(url).pathname] ?? 404
    return typeof answer === 'number' ? new Response(null, { status: answer }) : Response.json(answer)
  })
}
const readIds = async () => (await fetchEvents()).map(event => event.id)

let warn: ReturnType<typeof mock.method>
beforeEach(() => {
  process.env.GH_TOKEN = 'public-token'
  process.env.ACTIVITY_TOKEN = 'private-token'
  warn = mock.method(console, 'warn', () => {})
})
afterEach(() => mock.restoreAll())

test('an unreadable private repository leaves the other events', async () => {
  answerWith({
    [PUBLIC]: [push('public')],
    [LIST]: [repository('secret-gone'), repository('secret-fine')],
    [eventsOf('secret-gone')]: 404,
    [eventsOf('secret-fine')]: [push('private')],
  })
  assert.deepEqual(await readIds(), ['public', 'private'])
  assert.equal(warn.mock.callCount(), 1)
  assert.doesNotMatch(JSON.stringify(warn.mock.calls[0]!.arguments), /secret/)
})

test('a refused list of private repositories leaves the public events', async () => {
  for (const status of [401, 403]) {
    answerWith({ [PUBLIC]: [push('public')], [LIST]: status })
    assert.deepEqual(await readIds(), ['public'])
  }
})

test('public events do not depend on the personal token', async () => {
  const request = answerWith({ [PUBLIC]: [push('public')], [LIST]: [] })
  await fetchEvents()
  const tokenFor = (path: string) => {
    const call = request.mock.calls.find(call => String(call.arguments[0]).includes(path))
    const options = call!.arguments[1 as 0] as unknown as RequestInit
    return new Headers(options.headers).get('Authorization')
  }
  assert.equal(tokenFor(PUBLIC), 'Bearer public-token')
  assert.equal(tokenFor(LIST), 'Bearer private-token')

  delete process.env.ACTIVITY_TOKEN
  request.mock.resetCalls()
  await fetchEvents()
  assert.equal(request.mock.callCount(), 1)
})

test('events of a private repository are private even if it was public before', async () => {
  answerWith({ [PUBLIC]: [], [LIST]: [repository('secret')], [eventsOf('secret')]: [push('old')] })
  assert.deepEqual((await fetchEvents()).map(event => event.public), [false])
})

test('unreadable public events still stop the painting', async () => {
  answerWith({ [PUBLIC]: 500, [LIST]: [] })
  await assert.rejects(fetchEvents(), /GitHub HTTP 500/)
})
