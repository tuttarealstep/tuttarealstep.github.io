import sharp from 'sharp'
import { directionPrompt, parseDirection } from './direction.ts'
import settings from './models.json' with { type: 'json' }
import type { OpenRouter } from './openrouter.ts'
import { inspirationOf, type Brief } from './plan.ts'
import { reviewPainting } from './review.ts'
import { accentFrom } from './style.ts'

export type Models = { director: string, painter: string, reviewer: string }
type Settings = {
  default: Models
  holiday?: Partial<Models>
  byDate?: Record<string, Partial<Models>>
}

/** Share of the painting's width that phones show. */
const MOBILE_WIDTH = 0.49

/** Later settings win: default, then holidays, then a specific MM-DD. */
export function selectModels(brief: Pick<Brief, 'date' | 'holiday'>, config: Settings = settings): Models {
  return {
    ...config.default,
    ...(brief.holiday && config.holiday),
    ...config.byDate?.[brief.date.slice(5)],
  }
}

/** The CSS object-position, from 0 to 1, that centres the subject in the mobile crop. */
export function focusOn(subjectLeft: number, subjectRight: number) {
  const cropLeft = (subjectLeft + subjectRight - MOBILE_WIDTH) / 2
  const position = cropLeft / (1 - MOBILE_WIDTH)
  return Number(Math.min(1, Math.max(0, position)).toFixed(2))
}

async function toWebp(image: Buffer) {
  const source = sharp(image, { limitInputPixels: 32_000_000 })
  const { width, height } = await source.metadata()
  if (width <= height) throw Error('Expected a landscape image')
  return source.resize(1344, 736).webp({ quality: 90 }).toBuffer()
}

/**
 * One model directs the scene, one paints it and one reviews the result.
 * A rejected painting is repainted once, and the second attempt is kept.
 * Every call is paid.
 */
export async function createPainting(
  openRouter: OpenRouter,
  brief: Brief,
  previousAlt: string,
  models = selectModels(brief),
) {
  const { world, subject, prompt } = parseDirection(
    await openRouter.askJson(models.director, directionPrompt(brief, previousAlt)),
    brief.worlds,
  )

  async function paintAndReview(imagePrompt: string) {
    const webp = await toWebp(await openRouter.drawImage(models.painter, imagePrompt))
    const review = await reviewPainting(openRouter, models.reviewer, brief, subject, webp)
    return { webp, review, imagePrompt }
  }

  const imagePrompt = `${brief.medium}. Hand-painted, visibly textured pigments, non-photographic. ${prompt}`
  let result = await paintAndReview(imagePrompt)
  if (!result.review.approved) {
    console.log('Repainting:', result.review.problem)
    result = await paintAndReview(`${imagePrompt} Most important: ${result.review.problem}`)
    if (!result.review.approved) console.log('Kept despite:', result.review.problem)
  }

  const { title, alt, note, subjectLeft, subjectRight, palette, effects } = result.review
  const accent = await accentFrom(result.webp, palette)
  const focus = focusOn(subjectLeft, subjectRight)
  return {
    webp: result.webp,
    world,
    subject,
    imagePrompt: result.imagePrompt,
    art: { title, date: brief.date, focus, alt, note, inspiration: inspirationOf(brief), palette, ...(accent && { accent }), effects },
  }
}
