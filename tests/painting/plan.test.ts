import test from 'node:test'
import assert from 'node:assert/strict'
import { chooseScene, media } from '../../scripts/painting/calendar.ts'
import { describeActivity } from '../../scripts/painting/activity.ts'
import { chooseSubject, lastActiveDay, planPainting, type History } from '../../scripts/painting/plan.ts'

const now = new Date('2026-12-20T20:00Z')
const empty: History = { checked: null, seen: [], recent: [] }
const event = {
  id: '1',
  repo: { name: 'hidden' },
  type: 'PullRequestEvent',
  public: true,
  created_at: now.toISOString(),
}

test('a quiet ordinary day keeps the current painting', () => {
  assert.equal(planPainting([], empty, now), null)
})

test('Italian holidays, movable Easter dates and international days', () => {
  assert.match(chooseScene('2027-01-06').holiday!, /Befana/)
  assert.equal(chooseScene('2026-04-05').holiday, 'Easter')
  assert.match(chooseScene('2027-03-29').holiday!, /Pasquetta/)
  assert.equal(chooseScene('2027-05-16').holiday, 'International Day of Light')
  assert.equal(chooseScene('2027-10-31').holiday, 'Halloween')
})

test('Christmas week changes once a day and clears the theme after Santo Stefano', () => {
  let history = empty
  for (const day of [24, 25, 26, 27]) {
    const time = new Date(`2026-12-${day}T00:10Z`)
    const plan = planPainting([], history, time)
    assert.ok(plan)
    assert.equal(Boolean(plan.scene.holiday), day <= 26)
    history = plan.historyWith({ world: plan.scene.worlds[0]! })
    assert.equal(planPainting([], history, time), null)
  }
  assert.equal(planPainting([], history, new Date('2026-12-28T00:10Z')), null)
})

test('dates follow Rome, not UTC', () => {
  assert.equal(planPainting([], empty, new Date('2026-12-24T23:10Z'))!.scene.holiday, 'Christmas')
  assert.match(planPainting([], empty, new Date('2027-08-09T22:15Z'))!.scene.holiday!, /shooting stars/)
})

test('events are painted once and at most daily', () => {
  const { events, scene, historyWith } = planPainting([event], empty, now)!
  const history = historyWith({ world: scene.worlds[0]! })
  assert.deepEqual(events, [event])
  assert.equal(planPainting([{ ...event, id: '2' }], history, now), null)
  assert.equal(planPainting([event], history, new Date('2026-12-21T20:00Z')), null)
})

test('private events are painted once and their ids are never saved', () => {
  const at = (id: string, created_at: string) => ({ ...event, id, created_at, public: false })
  const before = at('private-1', '2026-12-20T19:00Z')
  const after = at('private-2', '2026-12-20T21:00Z')
  const history: History = { ...empty, checked: '2026-12-19T20:00:00Z' }

  const first = planPainting([event, before], history, now)!
  assert.deepEqual(first.events, [event, before])
  const saved = first.historyWith({ world: first.scene.worlds[0]! })
  assert.deepEqual(saved.seen, [event.id])

  const second = planPainting([event, before, after], saved, new Date('2026-12-21T20:00Z'))!
  assert.deepEqual(second.events, [after])
})

test('a trial replays the last active day in Rome', () => {
  const at = (id: string, created_at: string) => ({ ...event, id, created_at })
  const events = [at('a', '2026-12-10T22:59:00Z'), at('b', '2026-12-10T23:10:00Z'), at('c', '2026-12-11T21:00:00Z')]
  assert.deepEqual(lastActiveDay(events).map(({ id }) => id), ['b', 'c'])
  assert.deepEqual(lastActiveDay([]), [])
})

test('the moon follows the real calendar', () => {
  assert.equal(chooseScene('2026-08-28').moon, 'full moon')
  assert.match(chooseScene('2026-08-12').moon, /new moon/)
})

test('subjects, places, colours and media do not come back for a while', () => {
  let history = empty
  for (let day = 1; day <= 40; day++) {
    const time = new Date(Date.UTC(2027, 1, day, 20))
    const plan = planPainting([{ ...event, id: String(day), created_at: time.toISOString() }], history, time)!
    const activity = describeActivity([{ ...event, type: 'PushEvent' }])
    const subject = chooseSubject({ ...plan.scene, activity }, history.recent)
    // Holidays have their own places, and are the subject themselves.
    assert.equal(Boolean(subject), !plan.scene.holiday)
    assert.equal(Boolean(plan.scene.palette), !plan.scene.holiday)
    if (!plan.scene.holiday) {
      assert.ok(!history.recent.slice(0, 3).some(scene => scene.medium === plan.scene.medium))
      assert.ok(!history.recent.slice(0, 3).some(scene => scene.view === plan.scene.view || scene.subject === subject))
      assert.ok(!history.recent.slice(0, 5).some(scene => scene.palette === plan.scene.palette))
      assert.equal(new Set(plan.scene.worlds).size, 3)
      assert.ok(!history.recent.some(scene => plan.scene.worlds.includes(scene.world)))
    }
    history = plan.historyWith({ world: plan.scene.worlds.at(-1)!, subject })
  }
  assert.equal(history.recent.length, 8)
})

test('every medium is a painting technique', () => {
  for (const medium of media) assert.match(medium, /painting/)
})
