import type { Ref } from 'vue'
import type { Pointer } from './flock'

type Stimulus = Exclude<Pointer, null> & { expires: number }

const TAP_DURATION = 260
const HOVER_DURATION = 1_500

/** The pointer attraction the school reacts to: a hover that lingers, or a short tap burst. */
export function createPointerStimulus(controls: Ref<HTMLElement | null>) {
  let stimulus: Stimulus | null = null

  function isInsideControls(target: Element) {
    return controls.value?.contains(target)
      || target.closest('[data-fish-controls], [data-fish-monitor]') !== null
  }

  /** Records a pointer event on the page. Returns true when it was a tap. */
  function track(event: PointerEvent) {
    if (!(event.target instanceof Element) || isInsideControls(event.target)) return false
    const tap = event.type === 'pointerdown'
    const now = performance.now()
    // A hover must not cut a tap burst short.
    if (!tap && stimulus?.burst && stimulus.expires > now) return false
    stimulus = {
      x: event.clientX,
      y: event.clientY,
      burst: tap,
      expires: now + (tap ? TAP_DURATION : HOVER_DURATION),
    }
    return tap
  }

  /** The stimulus to apply now, or null once it has expired. */
  function active() {
    if (stimulus && stimulus.expires < performance.now()) stimulus = null
    return stimulus
  }

  function clear() {
    stimulus = null
  }

  function leaveWindow(event: PointerEvent) {
    if (!event.relatedTarget && !stimulus?.burst) stimulus = null
  }

  return { track, active, clear, leaveWindow }
}
