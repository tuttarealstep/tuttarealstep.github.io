import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { chooseScene } from '../../scripts/painting/calendar.ts'
import { createPainting, focusOn, selectModels } from '../../scripts/painting/createPainting.ts'
import { numberFor } from '../../scripts/painting/gallery.ts'
import { directionPrompt, parseDirection } from '../../scripts/painting/direction.ts'
import { createOpenRouter, type Fetch } from '../../scripts/painting/openrouter.ts'
import { describeActivity, type GitHubEvent } from '../../scripts/painting/activity.ts'
import { parseLook, parseVerdict } from '../../scripts/painting/review.ts'

const brief = { date: '2026-12-25', ...chooseScene('2026-12-25') }
const models = { director: 'a/director', painter: 'b/painter', reviewer: 'c/reviewer' }
const snow = { type: 'snow', intensity: 0.6, density: 0.5, speed: 1 }
const direction = { world: brief.worlds.at(-1)!, subject: 'a decorated tree lighting up', prompt: 'Two snowy hills at dawn' }
const look = {
  alt: 'Snowy hills',
  subject: 'Two hills under the snow',
  occasion: 'winter',
  defects: '',
  subjectLeft: 0.4,
  subjectRight: 0.6,
  palette: 'clay',
  effects: [snow],
}
const verdict = { approved: true, problem: '', title: 'Two Hills', note: 'Winter light' }
const png = await sharp({
  create: { width: 160, height: 90, channels: 3, background: '#ab4020' },
}).png().toBuffer()
const image = { data: [{ b64_json: png.toString('base64') }] }

const chatAnswer = (answer: object) => ({
  choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(answer) } }],
})

/** Paints with fake models. Each call takes the next answer; the requests are returned. */
async function paintWith(...answers: object[]) {
  const requests: { model: string, prompt?: string, messages?: { content: unknown }[] }[] = []
  const request: Fetch = async (_url, options) => {
    requests.push(JSON.parse(String(options.body)))
    return Response.json(answers[requests.length - 1])
  }
  const painting = createPainting(createOpenRouter('test', request), brief, 'Previous scene', models)
  return { requests, painting: await painting.catch((error: Error) => error) }
}

test('a date overrides holidays, which override the default models', () => {
  const settings = {
    default: models,
    holiday: { painter: 'b/special' },
    byDate: { '12-25': { director: 'a/christmas' } },
  }
  assert.deepEqual(selectModels(brief, settings), { ...models, director: 'a/christmas', painter: 'b/special' })
  assert.deepEqual(selectModels({ date: '2026-12-27', holiday: null }, settings), models)
})

test('an approved painting becomes a WebP described by its reviewer', async () => {
  const { requests, painting } = await paintWith(chatAnswer(direction), image, chatAnswer(look), chatAnswer(verdict))
  assert.ok(!(painting instanceof Error))
  assert.deepEqual(requests.map(request => request.model), [models.director, models.painter, models.reviewer, models.reviewer])
  assert.match(JSON.stringify(requests[0]!.messages), /Christmas/)
  assert.ok(requests[1]!.prompt!.includes(direction.prompt))
  assert.equal(painting.world, direction.world)
  // The first look must not know what was asked for.
  const firstLook = JSON.stringify(requests[2]!.messages)
  assert.match(firstLook, /data:image\/webp;base64/)
  assert.doesNotMatch(firstLook, /Christmas|decorated tree/)
  const comparison = JSON.stringify(requests[3]!.messages)
  assert.match(comparison, /Christmas/)
  assert.ok(comparison.includes(direction.subject) && comparison.includes(look.subject))

  assert.deepEqual(painting.art, {
    title: verdict.title,
    date: '2026-12-25',
    focus: 0.5,
    alt: look.alt,
    note: verdict.note,
    inspiration: ['Christmas'],
    palette: 'clay',
    accent: painting.art.accent,
    effects: [snow],
  })
  assert.match(painting.art.accent!.light, /^#[0-9a-f]{6}$/)
  const { width, height, format } = await sharp(painting.webp).metadata()
  assert.deepEqual([width, height, format], [1344, 736, 'webp'])
})

test('a rejected painting is repainted once, following the reviewer', async () => {
  const rejected = chatAnswer({ ...verdict, approved: false, problem: 'Add a Christmas tree.' })
  const { requests, painting } = await paintWith(chatAnswer(direction), image, chatAnswer(look), rejected, image, chatAnswer(look), rejected)
  assert.ok(!(painting instanceof Error))
  assert.equal(requests.length, 7)
  assert.match(requests[4]!.prompt!, /Add a Christmas tree/)
})

test('a painting with a defect is painted again even if its subject is right', async () => {
  const withText = chatAnswer({ ...look, defects: 'contains text' })
  const { requests, painting } = await paintWith(chatAnswer(direction), image, withText, chatAnswer(verdict), image, chatAnswer(look), chatAnswer(verdict))
  assert.ok(!(painting instanceof Error))
  assert.equal(requests.length, 7)
  assert.match(requests[4]!.prompt!, /contains text/)
})

test('a caption with an invented version gives way to the description', async () => {
  const invented = chatAnswer({ ...verdict, note: 'The release of Rust 1.0' })
  const { painting } = await paintWith(chatAnswer(direction), image, chatAnswer(look), invented)
  assert.ok(!(painting instanceof Error))
  assert.equal(painting.art.note, look.alt)
})

test('an invalid direction stops before paying for an image', async () => {
  const noPrompt = { ...direction, prompt: '' }
  for (const answer of [{ error: {} }, { choices: [] }, chatAnswer(noPrompt)]) {
    const { requests, painting } = await paintWith(answer)
    assert.ok(painting instanceof Error)
    assert.equal(requests.length, 1)
  }
})

test('a missing or corrupt image is an error', async () => {
  for (const data of [[], [{ b64_json: 'AAAA' }]]) {
    const { painting } = await paintWith(chatAnswer(direction), { data })
    assert.ok(painting instanceof Error)
  }
})

test('refused requests are retried once, other failures are not', async () => {
  for (const [status, expectedCalls] of [[503, 2], [429, 2], [401, 1]] as const) {
    let calls = 0
    const openRouter = createOpenRouter('test', async () => {
      calls++
      return new Response('', { status })
    }, 0)
    await assert.rejects(openRouter.askJson('a/b', 'Hello'), new RegExp(String(status)))
    assert.equal(calls, expectedCalls)
  }
  assert.throws(() => createOpenRouter(''), /OPENROUTER_API_KEY/)
})

test('the art director gets the subject, but no counts, projects or software', () => {
  const pushes: GitHubEvent[] = ['1', '2', '3'].map(id => ({
    id, type: 'PushEvent', public: true, created_at: '2026-12-11T21:00:00Z', repo: { name: 'secret-name' },
  }))
  const activity = describeActivity(pushes, [{ language: 'Rust' }])
  const ordinary = { date: '2026-12-11', ...chooseScene('2026-12-12'), activity, subject: 'a windmill in a gale' }
  const prompt = directionPrompt(ordinary, '')
  for (const expected of ['a windmill in a gale', ordinary.palette!, ordinary.view, 'copper']) assert.ok(prompt.includes(expected))
  assert.doesNotMatch(prompt, /3 push|secret-name|GitHub|Rust/)
  assert.doesNotMatch(directionPrompt({ ...brief, activity }, ''), /weathered copper|supplied palette/)
})

test('the direction needs a place, a subject and a prompt', () => {
  const parse = (changes: object) => parseDirection(JSON.stringify({ ...direction, ...changes }), brief.worlds)
  assert.deepEqual(parse({}), direction)
  assert.equal(parse({ world: 'somewhere else' }).world, brief.worlds[0])

  assert.throws(() => parse({ prompt: ' ' }))
  assert.throws(() => parse({ subject: '' }))
})

test('the review needs a verdict, plain descriptions and a subject inside the image', () => {
  assert.deepEqual(parseLook(JSON.stringify(look)), look)
  assert.deepEqual(parseLook(JSON.stringify({ ...look, subjectLeft: '0.4' })), look)
  for (const changes of [{ alt: '' }, { subject: '' }, { subjectRight: 0.3 }, { subjectRight: 60 }, { subjectLeft: null }, { subjectLeft: '' }]) {
    assert.throws(() => parseLook(JSON.stringify({ ...look, ...changes })))
  }
  assert.deepEqual(parseVerdict(JSON.stringify(verdict)), verdict)
  for (const changes of [{ approved: 'yes' }, { note: '' }, { title: '' }, { note: '<b>Winter</b>' }]) {
    assert.throws(() => parseVerdict(JSON.stringify({ ...verdict, ...changes })))
  }
})

test('a new painting takes the next number and a repainted day keeps its own', () => {
  const entries = [{ date: '2026-12-22', number: 2 }, { date: '2026-12-21', number: 1 }]
  assert.equal(numberFor('2026-12-24', entries), 3)
  assert.equal(numberFor('2026-12-21', entries), 1)
  assert.equal(numberFor('2026-12-21', []), 1)
})

test('the mobile crop follows the subject and stays inside the painting', () => {
  assert.equal(focusOn(0.4, 0.6), 0.5)
  assert.equal(focusOn(0, 0.2), 0)
  assert.equal(focusOn(0.9, 1), 1)
})
