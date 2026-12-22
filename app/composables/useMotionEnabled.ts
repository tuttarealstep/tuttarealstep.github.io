/**
 * False on the server and with reduced motion. Follows the system preference live.
 * It turns on when the browser is idle, so the effects never delay the content.
 */
export function useMotionEnabled() {
  const enabled = ref(false)
  let preference: MediaQueryList | undefined

  function sync() {
    enabled.value = preference?.matches ?? false
  }

  onMounted(() => {
    preference = window.matchMedia('(prefers-reduced-motion: no-preference)')
    preference.addEventListener('change', sync)
    onNuxtReady(sync)
  })
  onBeforeUnmount(() => {
    preference?.removeEventListener('change', sync)
    preference = undefined
  })

  return enabled
}
