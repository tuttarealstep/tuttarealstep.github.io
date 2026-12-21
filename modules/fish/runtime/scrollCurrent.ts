import type { Point } from './flock'

const WAKE_WINDOW = 120

/**
 * The current is a moving point the school follows. Scrolling stirs it and
 * briefly brightens the wakes; near the home painting the point hugs the
 * sides so the fish never cover the artwork.
 */
export function createScrollCurrent(isHomePage: () => boolean) {
  let scrollY = window.scrollY
  let lag = 0
  let lastScroll = Number.NEGATIVE_INFINITY
  let wakeOpacity = 1

  function onScroll(viewportHeight: number, stirs: boolean) {
    lastScroll = performance.now()
    if (stirs) {
      lag = Math.max(
        -viewportHeight * 0.42,
        Math.min(viewportHeight * 0.42, lag + (window.scrollY - scrollY) * 0.42),
      )
    }
    scrollY = window.scrollY
  }

  function calm() {
    lag = 0
  }

  /** Moves the wakes and the current one frame forward and returns the current point. */
  function advance(clock: number, viewportHeight: number): Point {
    const scrolling = performance.now() - lastScroll < WAKE_WINDOW
    wakeOpacity += scrolling ? -wakeOpacity * 0.55 : (1 - wakeOpacity) * 0.18
    const drift = Math.max(-8, Math.min(8, lag * 0.09))
    lag -= drift
    const progress = scrollY / Math.max(viewportHeight, 1)
    const phase = clock * 0.004 + progress * 2.7
    const nearPainting = isHomePage() && progress < 0.72
    const current = {
      x: 0.5 - 0.42 * Math.cos(phase),
      y: nearPainting
        ? 0.51 + 0.37 * Math.cos(phase) - progress
        : 0.5 + 0.32 * Math.cos(phase * 1.6) + drift * 0.018,
    }
    if (nearPainting && current.y > 0.17 && current.y < 0.83) {
      current.x = current.x < 0.5 ? 0.055 : 0.945
    }
    current.y = Math.max(0.08, Math.min(0.92, current.y))
    return current
  }

  return {
    onScroll,
    calm,
    advance,
    get wakeOpacity() {
      return wakeOpacity
    },
  }
}
