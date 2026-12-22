import test from 'node:test'
import assert from 'node:assert/strict'
import { describeActivity, isPaintable, type GitHubEvent } from '../../scripts/painting/activity.ts'
import { inspirationOf } from '../../scripts/painting/plan.ts'
import { chooseScene } from '../../scripts/painting/calendar.ts'

let id = 0
function event(type: string, payload = {}, created_at = '2026-12-11T21:00:00Z'): GitHubEvent {
  return { id: String(id++), type, public: true, payload, created_at, repo: { name: 'tuttarealstep/secret-name' } }
}
const whatHappened = (events: GitHubEvent[]) => describeActivity(events).elements.map(element => element.what)

test('different activity gives different elements, the most memorable first', () => {
  const pushes = [event('PushEvent'), event('PushEvent')]
  assert.deepEqual(whatHappened(pushes), ['2 pushes'])
  assert.deepEqual(
    whatHappened([...pushes, event('PullRequestEvent', { action: 'merged', number: 1 }), event('ReleaseEvent')]),
    ['1 release', '1 merged pull request', '2 pushes'],
  )
  assert.deepEqual(whatHappened([event('CreateEvent', { ref_type: 'repository' }), event('CreateEvent', { ref_type: 'branch' })]), ['1 new project'])
})

test('a pull request reported twice counts once', () => {
  const merged = () => event('PullRequestEvent', { action: 'merged', number: 7 })
  assert.deepEqual(whatHappened([merged(), merged()]), ['1 merged pull request'])
})

test('time in Rome sets the light and the number of events sets the pace', () => {
  const morning = describeActivity([event('PushEvent', {}, '2026-12-11T08:00:00Z')])
  assert.deepEqual([morning.light, morning.pace], ['morning', 'calm'])
  const night = describeActivity(Array.from({ length: 21 }, () => event('PushEvent', {}, '2026-12-11T23:30:00Z')))
  assert.deepEqual([night.light, night.pace], ['night', 'intense'])
})

test('private activity counts, but releases and new projects stay private', () => {
  const inPrivate = (type: string, payload = {}) => ({ ...event(type, payload), public: false })
  assert.ok(isPaintable(inPrivate('PushEvent')))
  assert.ok(isPaintable(inPrivate('PullRequestEvent', { action: 'merged' })))
  assert.ok(!isPaintable(inPrivate('ReleaseEvent')))
  assert.ok(!isPaintable(inPrivate('CreateEvent', { ref_type: 'repository' })))
  assert.ok(isPaintable(event('ReleaseEvent')))
  assert.ok(!isPaintable(event('CreateEvent', { ref_type: 'branch' })))
})

test('projects leave their language, never their names', () => {
  const activity = describeActivity([event('PushEvent')], [
    { language: 'Rust' },
    { language: null },
  ])
  assert.deepEqual(activity.languages, ['Rust'])
  assert.match(activity.material!, /copper/)
  assert.doesNotMatch(JSON.stringify(activity), /secret-name/)
  assert.deepEqual(inspirationOf({ date: '2026-12-11', ...chooseScene('2026-12-12'), activity }), ['1 push', 'Rust'])
})
