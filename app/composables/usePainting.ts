import current from '~/art.json'
import type { Painting } from '~/data/paintings'

/** The current painting, or the one chosen with /?preview=id. */
export function usePainting() {
  const route = useRoute()
  const previewId = computed(() => route.path === '/' ? route.query.preview : undefined)
  const preview = shallowRef<Painting>()

  // The static page always holds the current painting, so previews start in the browser.
  onMounted(() => watch(previewId, async (id) => {
    if (!id) return preview.value = undefined
    // Loaded on demand because the gallery grows with every painting.
    const { previews } = await import('~/data/paintings')
    if (id === previewId.value) preview.value = previews.find(painting => painting.id === id)
  }, { immediate: true }))

  return computed(() => preview.value ?? current as Painting)
}
