import test from 'node:test'
import assert from 'node:assert/strict'
import { brain, school, snapshot, restore } from '../modules/fish/runtime/flock.ts'

test('a brain learns from repeated observations', () => {
  const predict = brain(() => 0.55),
    input = Array(12).fill(0.15),
    target = [-0.4, 0.3, 0.2]
  const error = () =>
    predict(input, target).reduce((sum, v, i) => sum + (v - target[i]) ** 2, 0)
  const before = error()
  for (let n = 0; n < 150; n++) error()
  assert.ok(error() < before * 0.01)
})
test('stimulus reverses the steering force and agents stay inside', () => {
  const a = school(() => 0.5),
    b = school(() => 0.5)
  const p = { x: 180, y: 140 }
  a.step(360, 280, p)
  b.step(360, 280, { ...p, burst: true })
  assert.ok(a.agents[0].vx < b.agents[0].vx)
  assert.equal(a.agents.length, 10)
  for (let n = 0; n < 800; n++) {
    a.step(360, 280, n % 3 ? p : { ...p, burst: true })
    for (const c of a.agents)
      assert.ok(c.x > 0 && c.x < 1 && c.y > 0 && c.y < 1)
  }
})
test('the school follows the visible current without pointer input', () => {
  const left = school(() => 0.55),
    right = school(() => 0.55)
  for (let step = 0; step < 150; step++) {
    left.step(950, 700, null, { x: 0.12, y: 0.7 })
    right.step(950, 700, null, { x: 0.88, y: 0.7 })
  }
  const meanX = (group: ReturnType<typeof school>) =>
    group.agents.reduce((sum, c) => sum + c.x, 0) / group.agents.length
  assert.ok(meanX(right) - meanX(left) > 0.15)
})
test('saved weights restore exactly and invalid snapshots never partially load', () => {
  const a = school(),
    b = school()
  for (let i = 0; i < 20; i++) a.step(800, 600)
  assert.ok(Number.isFinite(a.inspect(0).error))
  const data = snapshot(a, 20)
  assert.equal(restore(b, data), 20)
  assert.equal(snapshot(b, 20), data)
  const bad = JSON.parse(data)
  bad.weights[0][0] = 42
  bad.weights.at(-1).pop()
  assert.throws(() => restore(b, JSON.stringify(bad)))
  assert.equal(snapshot(b, 20), data)
})
test('monitor exposes 1075 links plus 28 biases in independent snapshots', () => {
  const world = school(Math.random, 'v1')
  world.step(800, 600)
  const view = world.inspect(0)
  assert.deepEqual(
    view.weights.map(layer => layer.length),
    [41 * 25, 26 * 3],
  )
  assert.equal(view.input.length + view.hidden.length + view.out.length, 68)
  const first = view.weights[0][0]
  view.weights[0][0] = 42
  assert.equal(world.inspect(0).weights[0][0], first)
})
test('local observations ignore distant fish and distant pointer', () => {
  const world = school(Math.random, 'v2', 3)
  const [a, b, c] = world.agents
  Object.assign(a, { x: 0.5, y: 0.5, vx: 3, vy: -3 })
  Object.assign(b, { x: 0.59, y: 0.5, vx: 1.5, vy: 3 })
  Object.assign(c, { x: 0.1, y: 0.1 })
  world.step(1000, 800, { x: 900, y: 400 })
  const data = world.inspect(0)
  assert.deepEqual(
    [...data.input],
    [0.5, -0.5, 0.5, 0, 0.25, 0.5, 0.5, 0, 0, 0, 0.5, 0],
  )
  assert.deepEqual(
    data.weights.map(a => a.length),
    [208, 51],
  )
  assert.equal(
    world
      .inspect(2)
      .input.slice(2)
      .every(v => v === 0),
    true,
  )
})
test('pointer stimulus is signed and relative to each individual', () => {
  for (const burst of [true, false]) {
    const world = school()
    const a = world.agents[0]
    world.step(900, 600, { x: a.x * 900 + 90, y: a.y * 600, burst })
    const { input } = world.inspect(0)
    assert.equal(input[8], 0.5)
    assert.equal(input[11], burst ? -0.5 : 0.5)
  }
})
test('v2 weights stay bounded and separate from legacy saves', () => {
  const v1 = school(Math.random, 'v1'),
    v2 = school()
  const original = snapshot(v1, 30)
  assert.throws(() => restore(v2, original))
  const copy = school(Math.random, 'v1')
  assert.equal(restore(copy, original), 30)
  assert.equal(snapshot(copy, 30), original)
  for (let n = 0; n < 2000; n++)
    v2.step(390, 844, { x: 100, y: 300, burst: n % 70 < 5 })
  assert.equal(restore(school(), snapshot(v2, 2000)), 2000)
  assert.ok(snapshot(v2, 2000).length < original.length * 0.3)
})
