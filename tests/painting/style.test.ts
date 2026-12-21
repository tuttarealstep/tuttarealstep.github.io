import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import art from '../../app/art.json' with { type: 'json' }
import examples from '../../app/data/examples.json' with { type: 'json' }
import gallery from '../../app/data/gallery.json' with { type: 'json' }
import { colorsPalette, effectNames, withChristmasSnow } from '../../app/shared/atmosphere.ts'
import { accentFrom, contrast, parseStyle } from '../../scripts/painting/style.ts'

const snow = { type: 'snow' as const, intensity: 0.6, density: 0.5, speed: 1 }
const rgb = (hex: string) => [1, 3, 5].map(start => Number.parseInt(hex.slice(start, start + 2), 16))
const plain = (background: string) => sharp({ create: { width: 160, height: 88, channels: 3, background } }).webp().toBuffer()

test('every saved painting uses colours and effects that the site has', () => {
  for (const { palette, effects } of [art, ...examples, ...gallery]) {
    assert.ok(colorsPalette.some(name => name === palette), 'Unknown palette: ' + palette)
    for (const { type } of effects) assert.ok(effectNames.some(name => name === type), 'Unknown effect: ' + type)
  }
})

test('a wrong colour or effect is dropped without losing the painting', () => {
  assert.deepEqual(parseStyle({ palette: 'purple', effects: [{ type: 'bad' }, null, snow, snow] }), { palette: 'cobalt', effects: [snow] })
  assert.deepEqual(parseStyle({}), { palette: 'cobalt', effects: [] })
  assert.deepEqual(parseStyle({ palette: 'clay', effects: [{ ...snow, speed: 3, density: -1 }] }).effects, [{ ...snow, speed: 2, density: 0.1 }])
})

test('it snows from 20 to 30 December, with at most two effects', () => {
  const stars = { ...snow, type: 'stars' as const }
  const embers = { ...snow, type: 'embers' as const }
  for (const date of ['2026-12-20', '2026-12-25', '2027-12-30']) {
    assert.deepEqual(withChristmasSnow([stars, embers], new Date(date + 'T12:00')).map(effect => effect.type), ['snow', 'stars'])
  }
  assert.deepEqual(withChristmasSnow([snow], new Date('2026-12-25T12:00')), [snow])
  for (const date of ['2026-12-19', '2026-12-31', '2027-01-01', '2027-11-25']) {
    assert.deepEqual(withChristmasSnow([stars], new Date(date + 'T12:00')), [stars])
  }
})

test('the accent follows the painting and stays readable', async () => {
  const accent = (await accentFrom(await plain('#e8791a'), 'amber'))!
  assert.ok(contrast(rgb(accent.light), [250, 249, 246]) >= 4.5)
  assert.ok(contrast(rgb(accent.dark), [16, 18, 26]) >= 4.5)
  assert.equal(await accentFrom(await plain('#2040c0'), 'amber'), undefined)
})
