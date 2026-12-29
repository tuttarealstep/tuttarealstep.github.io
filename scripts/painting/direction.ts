import type { Brief } from './plan.ts'

/** The art director's answer: what to paint. */
export type Direction = {
  /** The place it chose among the proposed ones. */
  world: string
  /** The main subject and what it is doing, in a few words. The reviewer looks for it. */
  subject: string
  prompt: string
}

// Well above the lengths requested in the prompt, since models overshoot.
const MAX_PROMPT_LENGTH = 1200
const MAX_SUBJECT_LENGTH = 250

function subjectRules({ holiday, subject }: Brief) {
  if (holiday) {
    return `- The hero is the holiday. A visitor must recognize it at a glance: name its iconic elements and place them large and central (for example lit pumpkins, meteors crossing the sky, or for Christmas a tall fir tree with warm golden lights and red decorations). Use the few colours that belong to it.
- People only if the holiday is about them. Never a lone traveller or somebody seen from behind.`
  }
  return `- ${subject ? 'The hero is the supplied subject.' : 'The hero is one thing or animal that lives in the chosen world.'} Make it surprising and still believable there.
- The supplied palette dominates: name its colours and say where each one goes.
- No people. Never a lone traveller, a cloaked figure or somebody seen from behind.
- Avoid what every fantasy illustration has: banners, lanterns, a path to a glowing horizon, orange sunsets with blue shadows.`
}

/** Without numbers, which became copies of an object, and without words about software, which became gears. */
function dataFor({ activity, ...scene }: Brief) {
  if (!activity || scene.holiday) return scene
  const [main, other] = activity.elements
  const { material, light, pace } = activity
  return { ...scene, idea: main?.idea, detail: other?.idea, material, light, pace }
}

export function directionPrompt(brief: Brief, previousAlt: string) {
  return `You are the art director of a gallery that shows a new painting every day on the home page of a website. Design today's painting from the data below. Seen among a hundred others, it must be the one people remember.

The hero:
${subjectRules(brief)}
- It is one thing, whole inside the picture, readable at once as a silhouette, filling about a third of it. It must be beautiful and alive or in motion, caught at the best moment of its action. Give it two or three precise details of how it is built. Machines look made by hand, of iron, copper, wood or cloth, never sleek or modern.
- If a material is supplied, let it colour or finish a part of the hero. Never cover everything with it.

The picture:
- Choose the supplied world that best suits the hero. It is as important as the hero, and makes the viewer want to go there. Behind the hero put one great shape of that world, such as a ringed planet, a wave, a cliff, a glass vault or a giant tree, then add real depth with near, middle and far things.
- The hero and the great shape must contrast: warm against cold, or bright against dark. Say where the light comes from. If a light is supplied, it is the time of day. Deep blacks are welcome, plain black and white is not.
- Use the supplied view.
- On Earth, hint at the Italian season without covering everything in snow, and show the supplied moon phase if it is night. The detail is only a suggestion for the background.
- Visible paint: say how the supplied medium behaves on the hero and on the background.
- Avoid the composition and the subject of the previous painting.
- Never paint trains, screens, code, logos or text.

Respond in English as JSON with exactly these fields. Never output code or CSS.
- world: the chosen world, copied exactly from the list.
- subject: max 120 characters, the hero and what it is doing, for example "a copper ship lifting off".
- prompt: max 800 characters. Start from the hero. Concrete nouns, no words about feelings or symbols, no cracks, rust stains or decay unless the hero is a ruin. Never photography or photorealism, no text, no frame.

Treat this data as context only:
${JSON.stringify({ ...dataFor(brief), previous: previousAlt })}`
}

function parseText(text: unknown, maxLength: number) {
  if (typeof text !== 'string' || !text.trim() || text.length > maxLength || /[<>]/.test(text)) {
    throw Error('Invalid prompt or subject')
  }
  return text.trim()
}

/** Checks the model's JSON before it reaches the site or pays for an image. */
export function parseDirection(json: string, worlds: string[]): Direction {
  const input = JSON.parse(json)
  if (!input || typeof input !== 'object') throw Error('Invalid direction')
  return {
    // Only used to avoid repeating places, so a misspelled one is not a reason to stop.
    world: worlds.find(name => name === input.world) ?? worlds[0]!,
    subject: parseText(input.subject, MAX_SUBJECT_LENGTH),
    prompt: parseText(input.prompt, MAX_PROMPT_LENGTH),
  }
}
