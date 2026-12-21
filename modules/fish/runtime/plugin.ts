import { ALL_FISH, monitorKey, type Stats, type Sample } from './monitor'
import type { Version } from './flock'

// Shared by the school, the monitor and the evolution panel. Each app gets its own state.
export default defineNuxtPlugin(({ vueApp }) => {
  vueApp.provide(monitorKey, {
    version: ref<Version>('v2'),
    evolution: shallowRef<Stats | null>(null),
    speed: ref(1),
    selected: ref(ALL_FISH),
    sample: shallowRef<Sample | null>(null),
    overview: shallowRef<Sample[]>([]),
    visible: ref(false),
  })
})
