import type { OpenRouter } from './openrouter.ts'
import type { Brief } from './plan.ts'
import { parseStyle, styleFields, type Style } from './style.ts'

/** What a model sees in the painting before it knows what was asked for. */
export type Look = Style & {
  alt: string
  subject: string
  occasion: string
  defects: string
  /** Horizontal edges of the main subject, from 0 (left) to 1 (right). */
  subjectLeft: number
  subjectRight: number
}

export type Verdict = { approved: boolean, problem: string, title: string, note: string }

// Slightly above the lengths requested in the prompts, since models overshoot.
const maxLengths = { alt: 180, subject: 220, occasion: 160, defects: 300, problem: 300, title: 60, note: 135 }

/** Says nothing about the request: a model that knows it sees it in the image too. */
const lookPrompt = `Describe this painting for someone who cannot see it. Report only what is visible. If an object is unclear, say what it looks like and do not guess what it was meant to be.

Answer in English as JSON with exactly these fields:
- alt: max 150 characters, a plain description of the scene, with what is in the sky if it is visible.
- subject: max 180 characters, the main subject, what it is doing, and whether it is lit, moving or still.
- occasion: max 120 characters, the holiday or event it shows, with the visible objects that prove it, or "none". Snow, night or an old town alone prove nothing.
- defects: an empty string, or the serious ones: it looks like a photograph, is plain black and white, contains text, or has obvious deformities.
- subjectLeft, subjectRight: horizontal edges of the main subject, including any companion beside it, as fractions of the image width from 0 to 1.
${styleFields}`

function verdictPrompt(brief: Brief, requested: string, look: Look) {
  const occasion = brief.holiday ?? `an ordinary ${brief.season} day`
  // The first element is the main subject, so the caption should be about it.
  // Without its count, which the model turned into versions such as "1.0".
  const mainEvent = brief.holiday ? undefined : brief.activity?.elements[0]?.what.replace(/^\d+ /, '')
  const link = mainEvent
    ? `the ${mainEvent} on GitHub it stands for, naming it plainly. You do not know which project it was, so never name one`
    : `the ${brief.holiday ? 'occasion' : 'season'}. Never mention GitHub, code or activity`
  return `A painter was asked for a painting for ${occasion}. Someone who did not know the request described the result. Compare the two.

Requested main subject: ${requested}
Description: ${JSON.stringify({ scene: look.alt, subject: look.subject, occasion: look.occasion })}

Answer in English as JSON with exactly these fields:
- approved: false only if ${brief.holiday ? `nothing described belongs to ${brief.holiday}` : 'the thing or animal that was requested is not there'}, or if the request names a clear event, such as a meteor shower, that the description never mentions. Compare only what the subject is: a windmill for a windmill, a bell for a bell. A painting cannot move, so approve it even if the subject looks still, faces another way or is not doing what was requested. The description can be less precise than the request: a pink bird can be the requested heron, and a large fish the requested koi. A different thing is not it, such as an owl for a heron or a windmill for a lighthouse. The subject does not have to be the first thing described. Ignore everything else: numbers, colours, materials, place and extra details.
- problem: if not approved, one instruction for the painter that would fix it. Otherwise an empty string.
- title: the title on its museum label, from 2 to 5 words in title case, like "The Final Departure". Take it from what is described. No numbers, quotes, final period or words about GitHub and code.
- note: one vivid sentence of at most 115 characters linking the subject, as it was described, to ${link}. It is a caption for visitors: name only things that are in the description, and never criticize the painting, mention the request or judge the work on GitHub. Never invent counts, numbers or versions, never call the activity digital, and do not write in the first person.`
}

function parseText(input: Record<string, unknown>, field: keyof typeof maxLengths) {
  const text = input[field]
  if (typeof text !== 'string' || text.length > maxLengths[field] || /[<>]/.test(text)) {
    throw Error('Invalid ' + field)
  }
  // Models like curly quotes. The site uses the ones on the keyboard.
  return text.trim().replace(/[“”]/g, '"').replace(/[‘’]/g, '\'')
}

/** Models sometimes write a number as text, like "0.33". */
function parseFraction(value: unknown) {
  return typeof value === 'string' && value.trim() ? Number(value) : typeof value === 'number' ? value : NaN
}

export function parseLook(json: string): Look {
  const input = JSON.parse(json) ?? {}
  const subjectLeft = parseFraction(input.subjectLeft)
  const subjectRight = parseFraction(input.subjectRight)
  if (!(subjectLeft >= 0 && subjectLeft < subjectRight && subjectRight <= 1)) {
    throw Error('Invalid subject position')
  }
  const look = {
    ...parseStyle(input),
    alt: parseText(input, 'alt'),
    subject: parseText(input, 'subject'),
    occasion: parseText(input, 'occasion'),
    defects: parseText(input, 'defects'),
    subjectLeft,
    subjectRight,
  }
  if (!look.alt || !look.subject) throw Error('Missing description')
  return look
}

export function parseVerdict(json: string): Verdict {
  const input = JSON.parse(json) ?? {}
  if (typeof input.approved !== 'boolean') throw Error('Invalid approval')
  const verdict = { approved: input.approved, problem: parseText(input, 'problem'), title: parseText(input, 'title'), note: parseText(input, 'note') }
  if (!verdict.title || !verdict.note) throw Error('Missing title or note')
  return verdict
}

/** Two calls: one looks at the image, the other compares what it saw with the request. */
export async function reviewPainting(openRouter: OpenRouter, model: string, brief: Brief, requested: string, webp: Buffer) {
  const look = parseLook(await openRouter.askJson(model, lookPrompt, webp))
  const verdict = parseVerdict(await openRouter.askJson(model, verdictPrompt(brief, requested, look)))
  // Numbers in a caption are always invented. The plain description is true.
  const note = /\d/.test(verdict.note) ? look.alt : verdict.note
  // The model that compares sometimes forgives a defect, so it is not asked about them.
  if (look.defects) return { ...look, ...verdict, note, approved: false, problem: `Avoid this defect: ${look.defects}.` }
  return { ...look, ...verdict, note }
}
