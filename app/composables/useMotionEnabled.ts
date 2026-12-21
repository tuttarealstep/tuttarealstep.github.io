/** False on the server and with reduced motion. Follows the system preference live. */
export function useMotionEnabled() {
  const enabled = ref(false)
  let preference: MediaQueryList | undefined

  function sync() {
    enabled.value = preference?.matches ?? false
  }

  onMounted(() => {
    preference = window.matchMedia('(prefers-reduced-motion: no-preference)')
    preference.addEventListener('change', sync)
    sync()
  })
  onBeforeUnmount(() => preference?.removeEventListener('change', sync))

  return enabled
}
