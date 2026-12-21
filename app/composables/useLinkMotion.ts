export function useLinkMotion() {
  let active: HTMLElement | null = null
  let frame = 0
  let bend = 0
  const controller = new AbortController()

  function reset() {
    active?.style.removeProperty('--mx')
    active?.style.removeProperty('--my')
    active = null
  }

  function move(event: PointerEvent) {
    if (event.pointerType === 'touch' || !(event.target instanceof Element)) return
    const link = event.target.closest<HTMLElement>('.magnetic, .portfolio-row')
    if (link !== active) reset()
    if (!link) return

    active = link
    const box = link.getBoundingClientRect()
    link.style.setProperty('--mx', `${(event.clientX - box.left - box.width / 2) * 0.1}px`)
    link.style.setProperty('--my', `${(event.clientY - box.top - box.height / 2) * 0.11}px`)
  }

  function settle() {
    bend *= 0.84
    if (Math.abs(bend) < 0.03) {
      frame = 0
      document.documentElement.style.removeProperty('--bend')
      return
    }
    document.documentElement.style.setProperty('--bend', `${bend}deg`)
    frame = requestAnimationFrame(settle)
  }

  onMounted(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)')
    const options = { passive: true, signal: controller.signal }
    let previousY = window.scrollY

    window.addEventListener('pointermove', (event) => {
      if (motion.matches) move(event)
    }, options)
    document.documentElement.addEventListener('pointerleave', reset, options)
    window.addEventListener('scroll', () => {
      reset()
      const delta = window.scrollY - previousY
      previousY = window.scrollY
      if (!motion.matches) return
      bend = Math.max(-4, Math.min(4, bend * 0.55 + delta * 0.045))
      if (!frame) frame = requestAnimationFrame(settle)
    }, options)
    motion.addEventListener('change', reset, options)
  })

  onBeforeUnmount(() => {
    controller.abort()
    cancelAnimationFrame(frame)
    document.documentElement.style.removeProperty('--bend')
    reset()
  })
}
