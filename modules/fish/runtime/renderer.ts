import type { Position } from './flock'
import { night, pigments } from './fishColors'

type Fish = Position & { phase: number }

// Keep the drawing in local fish coordinates so page motion never stretches a wake.
const body = 'M-2.9 0 C-.8 -2.5 2.7 -2.1 2.7 0 C2.7 2.1 -.8 2.5 -2.9 0Z'

export function createFishRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  const shape = new Path2D(body)
  // Centres of the fish drawn in the previous frame, so their wakes can be
  // erased without repainting the whole canvas.
  const previous = new Float32Array(pigments.length * 2)
  let count = 0
  let width = 0
  let height = 0

  function resize(canvasWidth: number, canvasHeight: number) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    width = canvasWidth
    height = canvasHeight
    canvas.width = Math.round(canvasWidth * ratio)
    canvas.height = Math.round(canvasHeight * ratio)
    context?.setTransform(ratio, 0, 0, ratio, 0, 0)
    count = 0
  }

  function clear() {
    // At maximum scale the wake extends 25 CSS pixels from its centre.
    for (let i = 0; i < count; i += 2) {
      context?.clearRect(previous[i]! - 27, previous[i + 1]! - 27, 54, 54)
    }
    count = 0
  }

  function draw(
    agents: readonly Fish[],
    clock: number,
    flash: number,
    wakeOpacity: number,
    dark: boolean,
  ) {
    if (!context) return
    clear()
    const colors = dark ? night : pigments
    const scale = (width < 650 ? 0.88 : 1) * (1 + flash * 0.55)

    for (const [i, fish] of agents.entries()) {
      const color = colors[i]!
      const x = fish.x * width
      const y = fish.y * height
      previous[count++] = x
      previous[count++] = y

      context.save()
      context.translate(x, y)
      context.rotate(Math.atan2(fish.vy, fish.vx))
      context.scale(scale, scale)
      if (wakeOpacity > 0.01) drawWake(context, fish, clock, color, wakeOpacity)

      const sway = Math.sin(clock * 0.34 + fish.phase) * 0.65
      context.fillStyle = color
      context.fill(shape)
      context.beginPath()
      context.moveTo(-2.2, 0)
      context.lineTo(-4.6, sway - 1.6)
      context.quadraticCurveTo(-3.9, sway, -4.6, sway + 1.6)
      context.fill()
      context.restore()
    }
  }

  return { resize, clear, draw }
}

function drawWake(
  ctx: CanvasRenderingContext2D,
  fish: Fish,
  clock: number,
  color: string,
  opacity: number,
) {
  const length = 6 + Math.min(7, Math.hypot(fish.vx, fish.vy) * 2.4)
  const bend = 1.4 * Math.sin(clock * 0.21 + fish.phase)
  const fade = ctx.createLinearGradient(-3, 0, -3 - length, 0)
  fade.addColorStop(0, color)
  fade.addColorStop(1, color + '00')
  ctx.globalAlpha = 0.32 * opacity
  ctx.fillStyle = fade
  ctx.beginPath()
  ctx.moveTo(-3, -1.3)
  ctx.quadraticCurveTo(-3 - length / 2, -1.1, -3 - length, bend)
  ctx.quadraticCurveTo(-3 - length / 2, 1.1, -3, 1.3)
  ctx.fill()
  ctx.globalAlpha = 1
}
