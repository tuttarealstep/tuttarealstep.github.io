import test from 'node:test'
import assert from 'node:assert/strict'
import { evolution, encode, duration } from '../modules/fish/runtime/evolution.ts'

function random() {
  let state = 313
  return () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
}
test('V3 uses inference only, then selects elites, children and immigrants', () => {
  const sim = evolution(random())
  const weights = sim.inspect(0).weights
  for (let i = 0; i < duration - 1; i++)
    sim.tick(1024, 720, { x: 300, y: 400, burst: i % 100 === 0 })
  assert.deepEqual(sim.inspect(0).weights, weights)
  const before = sim.snapshot()
  sim.tick(1024, 720, null)
  const after = sim.snapshot()
  assert.equal(after.history.length, 1)
  assert.ok(
    after.history[0].mean > 0
    && after.history[0].best >= after.history[0].mean
    && after.history[0].best <= 1,
  )
  assert.ok(after.mutations > 0)
  for (const [k, group] of after.groups.entries()) {
    const old = before.groups[k].map(c => c.genome.id)
    assert.equal(group.filter(c => old.includes(c.genome.id)).length, 2)
    assert.equal(group.filter(c => c.genome.parents.length === 2).length, 6)
    assert.equal(
      group.filter(
        c => !old.includes(c.genome.id) && !c.genome.parents.length,
      ).length,
      2,
    )
    assert.ok(
      group.some(c => c.genome.parents.some(id => !old.includes(id))),
    )
  }
  const copy = evolution()
  copy.restore(JSON.parse(encode(after)))
  assert.deepEqual(copy.snapshot(), after)
  assert.throws(() => copy.restore({ steps: 9, groups: [] }))
})
