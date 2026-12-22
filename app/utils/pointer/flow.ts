const LENS_SIZE = 224
const LENS_CENTER = LENS_SIZE / 2
const MAX_PIXEL_RATIO = 1.5
const DISPLACEMENT_SCALE = 34

let refractionMap: string | undefined

function createRefractionMap() {
  if (refractionMap) return refractionMap

  const source = document.createElement('canvas')
  source.width = source.height = LENS_SIZE
  const context = source.getContext('2d')
  if (!context) return ''

  const pixels = context.createImageData(LENS_SIZE, LENS_SIZE)
  for (let y = 0; y < LENS_SIZE; y++) {
    for (let x = 0; x < LENS_SIZE; x++) {
      const dx = x - LENS_CENTER
      const dy = y - LENS_CENTER
      const distance = Math.hypot(dx, dy) / LENS_CENTER
      const power = Math.max(0, 1 - distance) ** 2 * Math.cos(distance * 6.7) * 7
      const index = (y * LENS_SIZE + x) * 4
      pixels.data[index] = 128 - dx * power
      pixels.data[index + 1] = 128 - dy * power
      pixels.data[index + 2] = 128
      pixels.data[index + 3] = 255
    }
  }

  context.putImageData(pixels, 0, 0)
  refractionMap = source.toDataURL()
  return refractionMap
}

type PointerStrength = {
  /** How much the lens bends the page, from 0 to 1. */
  distortion: number
  /** Size and opacity of the click rings, from 0 to 1. */
  intensity: number
}

export function startPointerFlow(
  lens: HTMLElement,
  canvas: HTMLCanvasElement,
  map: SVGFEImageElement,
  strengthOf: () => PointerStrength,
) {
  const context = canvas.getContext('2d')
  if (!context) return () => undefined
  const drawingContext: CanvasRenderingContext2D = context

  const controller = new AbortController()

  const displacement = map.nextElementSibling as SVGFEDisplacementMapElement | null
  const trail: Array<{ x: number, y: number, time: number }> = []

  if (!displacement) return () => controller.abort()
  const displacementEffect = displacement

  // Built on the first movement, so it never slows down the page load.
  function prepareLens() {
    if (map.hasAttribute('href')) return
    const mapUrl = createRefractionMap()
    map.setAttribute('href', mapUrl)
    map.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', mapUrl)
  }

  let frame = 0
  let lastFrameTime = performance.now()
  let lastPointerTime = -Infinity
  let pointerDownTime = -Infinity
  let x = 0
  let y = 0
  let targetX = 0
  let targetY = 0
  let clickX = 0
  let clickY = 0
  let amplitude = 0
  let limit = DISPLACEMENT_SCALE

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
    canvas.width = Math.round(window.innerWidth * ratio)
    canvas.height = Math.round(window.innerHeight * ratio)
    drawingContext.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw)
  }

  function move(event: PointerEvent) {
    prepareLens()
    const now = performance.now()
    const target = event.target
    if (target instanceof Element) {
      limit = target.closest('.kinetic, [data-fish-monitor], [data-fish-controls], [data-painting-back]')
        ? 0
        : target.closest('a, button') ? 5 : DISPLACEMENT_SCALE
    }
    targetX = event.clientX
    targetY = event.clientY
    if (now - lastPointerTime > 1200) {
      x = targetX
      y = targetY
      trail.length = 0
    }
    lastPointerTime = now

    if (event.type === 'pointerdown') {
      pointerDownTime = now
      clickX = targetX
      clickY = targetY
    }
    schedule()
  }

  function draw(now: number) {
    frame = 0
    drawingContext.clearRect(0, 0, window.innerWidth, window.innerHeight)

    const age = Math.max(0, now - lastPointerTime)
    const { distortion, intensity } = strengthOf()
    const pulse = (now - pointerDownTime) / 760
    x += (targetX - x) * 0.24
    y += (targetY - y) * 0.24
    const speed = Math.hypot(targetX - x, targetY - y)
    const progress = Math.min(1, Math.max(0, (age - 100) / 920))
    const strength = 1 - progress * progress * (3 - 2 * progress)
    const delta = Math.max(1, Math.min(60, now - lastFrameTime))
    lastFrameTime = now
    const targetAmplitude = Math.min(limit, DISPLACEMENT_SCALE * distortion) * strength * Math.cos(progress * 2.7)
    amplitude += (targetAmplitude - amplitude) * (1 - Math.exp(-delta / 65))
    if (!strength && Math.abs(amplitude) < 0.035) amplitude = 0

    displacementEffect.setAttribute('scale', amplitude.toFixed(3))
    const pulseScale = pulse < 1 ? 1 + 0.48 * Math.sin(Math.PI * Math.max(0, pulse)) : 1
    lens.style.transform = `translate3d(${x - LENS_CENTER}px, ${y - LENS_CENTER}px, 0) scale(${pulseScale})`
    lens.style.opacity = String(Math.min(1, Math.abs(amplitude) * 2))

    if (age < 100 || speed > 1) trail.push({ x, y, time: now })
    while (trail.length) {
      const first = trail[0]
      if (!first || now - first.time < 340) break
      trail.shift()
    }
    trail.splice(0, Math.max(0, trail.length - 27))

    drawingContext.strokeStyle = drawingContext.fillStyle = getComputedStyle(canvas).color
    drawingContext.lineCap = 'round'
    for (let index = 1; index < trail.length; index++) {
      const previous = trail[index - 1]
      const point = trail[index]
      if (!previous || !point) continue
      const fraction = index / trail.length
      drawingContext.globalAlpha = 0.54 * fraction * strength
      drawingContext.lineWidth = 0.6 + Math.sin(fraction * Math.PI) * Math.min(5, speed * 0.08)
      drawingContext.beginPath()
      drawingContext.moveTo(previous.x, previous.y)
      drawingContext.lineTo(point.x, point.y)
      drawingContext.stroke()
    }

    if (strength > 0) {
      drawingContext.globalAlpha = strength * 0.9
      drawingContext.beginPath()
      drawingContext.arc(x, y, limit === 5 ? 1.8 : 3, 0, Math.PI * 2)
      drawingContext.fill()
    }

    if (pulse >= 0 && pulse < 1) {
      for (let index = 0; index < 2; index++) {
        drawingContext.globalAlpha = (1 - pulse) ** 2 * 0.7 * intensity
        drawingContext.lineWidth = 1.6 - index * 0.8
        drawingContext.beginPath()
        drawingContext.arc(clickX, clickY, (1 - (1 - pulse) ** 3) * (106 - index * 26) * intensity, 0, Math.PI * 2)
        drawingContext.stroke()
      }
    }

    if (amplitude || strength || pulse < 1 || trail.length) schedule()
  }

  const listen = <K extends keyof WindowEventMap>(name: K, handler: (event: WindowEventMap[K]) => void) => {
    window.addEventListener(name, handler, { signal: controller.signal, passive: true })
  }

  resize()
  listen('resize', resize)
  listen('pointermove', move)
  listen('pointerdown', move)
  return () => {
    controller.abort()
    if (frame) cancelAnimationFrame(frame)
    drawingContext.clearRect(0, 0, window.innerWidth, window.innerHeight)
  }
}
