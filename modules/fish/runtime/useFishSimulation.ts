import type { Ref } from 'vue'
import { duration } from './evolution'
import { createEvolutionClient } from './evolutionClient'
import { school, type Position, type Version } from './flock'
import { ALL_FISH, restoreFrame, useMonitor, type Evolved, type Population, type WorkerReply, type World } from './monitor'
import { createPointerStimulus } from './pointerStimulus'
import { createFishRenderer } from './renderer'
import { readStorage, writeStorage } from './safeStorage'
import { createScrollCurrent } from './scrollCurrent'
import { createVersionSessions } from './versionSessions'

const VISIBILITY_KEY = 'sv-lights'
const FISH_VERSION_KEY = 'sv-fish-version'
const FRAME_INTERVAL = 1000 / 40
const SAVE_INTERVAL = 30_000

function positionsOf(world?: World): Position[] {
  return world?.agents.map(({ x, y, vx, vy }) => ({ x, y, vx, vy })) ?? []
}

function withPhases(positions: Position[]) {
  return positions.map((fish, index) => ({ ...fish, phase: index * Math.PI / 5 }))
}

/**
 * Runs the fish simulation behind the page: the animation loop, the version
 * switch and the persistence of each version's networks. Returns the controls
 * exposed to the corner panel.
 */
export function useFishSimulation(
  canvas: Ref<HTMLCanvasElement | null>,
  controls: Ref<HTMLElement | null>,
  panelOpen: Ref<boolean>,
) {
  const colorMode = useColorMode()
  const route = useRoute()
  const monitor = useMonitor()
  const hidden = ref(false)
  const paused = ref(false)
  const ticks = ref(0)

  // Assigned on mount, called from the controls and on unmount.
  let scheduleLoop: (() => void) | undefined
  let stepOnce: (() => void) | undefined
  let resetWorld: (() => void) | undefined
  let dispose: (() => void) | undefined

  function toggle() {
    paused.value = !paused.value
    scheduleLoop?.()
  }

  function advance() {
    stepOnce?.()
  }

  function reset() {
    resetWorld?.()
  }

  onMounted(() => {
    const canvasElement = canvas.value
    if (!canvasElement) return

    const renderer = createFishRenderer(canvasElement)
    const controller = new AbortController()
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = createPointerStimulus(controls)
    const scrollCurrent = createScrollCurrent(() => route.path === '/')
    const sessions = createVersionSessions()
    const evolution = createEvolutionClient({
      onReply: applyEvolutionReply,
      onQueuedStep: () => update(true),
      onError: () => monitor.version.value = 'v2',
    })

    let world: World | undefined
    let clock = 0
    let generationFlash = 0
    let inspectionTurn = 0
    let width = 1
    let height = 1
    let animationFrame = 0
    let previousFrame = 0

    paused.value = reducedMotion.matches
    hidden.value = readStorage(VISIBILITY_KEY) === 'hidden'
    monitor.version.value = readStorage(FISH_VERSION_KEY) as Version ?? 'v2'

    function listen<K extends keyof WindowEventMap>(
      target: Window,
      type: K,
      handler: (event: WindowEventMap[K]) => void,
    ): void
    function listen<K extends keyof DocumentEventMap>(
      target: Document,
      type: K,
      handler: (event: DocumentEventMap[K]) => void,
    ): void
    function listen(target: EventTarget, type: string, handler: EventListener) {
      target.addEventListener(type, handler, { passive: true, signal: controller.signal })
    }

    function render() {
      if (!world || hidden.value) {
        renderer.clear()
        return
      }
      renderer.draw(
        world.agents,
        clock,
        generationFlash,
        reducedMotion.matches ? 0 : scrollCurrent.wakeOpacity,
        colorMode.value === 'dark',
      )
    }

    function save() {
      if (world) sessions.save(world, clock)
    }

    // The school starts small, in the bottom-left corner.
    function seed() {
      world = school(Math.random, monitor.version.value)
      for (const fish of world.agents) {
        fish.x = 0.082 + (fish.x - 0.5) * 0.27
        fish.y = 0.84 + (fish.y - 0.5) * 0.29
      }
      clock = 0
      ticks.value = 0
      scrollCurrent.calm()
      pointer.clear()
      render()
    }

    // Version 3 evolves in a worker, so its world only mirrors the worker's first island.
    function startEvolution(state: Population | null, positions: Position[] = []) {
      stopEvolution()
      world = { evolving: true, state, agents: withPhases(positions) }
      clock = state?.steps ?? 0
      sessions.markSaved(clock)
      ticks.value = clock
      monitor.sample.value = null
      monitor.evolution.value = null
      monitor.overview.value = []
      evolution.start(state, positions)
    }

    function stopEvolution() {
      evolution.stop()
      generationFlash = 0
    }

    function applyEvolutionReply({ state, samples }: WorkerReply) {
      if (!world?.evolving) return
      if (Math.floor(clock / duration) !== Math.floor(state.steps / duration)) {
        generationFlash = reducedMotion.matches ? 0 : 1
      }
      generationFlash *= 0.85
      const population = restoreFrame(state, world.state)
      world.state = population
      world.agents = withPhases(population.groups[0] ?? [])
      clock = state.steps
      if (panelOpen.value) ticks.value = clock
      if (samples) reportEvolution(samples, population)
      render()
    }

    function reportEvolution(samples: Evolved[], population: Population) {
      monitor.evolution.value = {
        steps: clock,
        mutations: population.mutations,
        history: population.history,
      }
      monitor.overview.value = samples
      monitor.sample.value = samples[Math.max(0, monitor.selected.value)] ?? null
    }

    function inspect() {
      if (!world) return
      if (world.evolving) {
        evolution.inspect()
        return
      }
      if (!monitor.visible.value) return
      if (monitor.selected.value === ALL_FISH) {
        const localWorld = world
        monitor.overview.value = localWorld.agents.map((_, index) => localWorld.inspect(index))
      }
      else {
        monitor.sample.value = world.inspect(monitor.selected.value)
      }
    }

    function update(forceSingleStep = false) {
      if (!world) return
      const stimulus = pointer.active()
      const current = scrollCurrent.advance(clock, height)

      if (world.evolving) {
        if (evolution.busy) {
          if (forceSingleStep) evolution.queueStep()
          return
        }
        evolution.step({
          batch: forceSingleStep ? 1 : monitor.speed.value,
          w: width,
          h: height,
          point: stimulus,
          current,
          inspect: forceSingleStep || (monitor.visible.value && ++inspectionTurn % 4 === 0),
        })
        return
      }

      world.step(width, height, stimulus, current)
      clock++
      if (forceSingleStep || clock % (monitor.selected.value === ALL_FISH ? 10 : 4) === 0) inspect()
      if (panelOpen.value) ticks.value = clock
      render()
    }

    function loop(now: number) {
      animationFrame = 0
      if (hidden.value || paused.value || document.hidden) return
      if (now - previousFrame >= FRAME_INTERVAL) {
        previousFrame = now
        update()
      }
      scheduleLoop?.()
    }

    function resize() {
      width = canvasElement!.clientWidth
      height = canvasElement!.clientHeight
      renderer.resize(width, height)
      render()
    }

    function loadVersion(version: Version, previous?: Version) {
      const positions = positionsOf(world)
      if (previous && world) sessions.park(previous, world, clock)

      stopEvolution()
      monitor.speed.value = 1
      sessions.select(version)
      pointer.clear()
      scrollCurrent.calm()

      if (version === 'v3') {
        startEvolution(sessions.recallPopulation(version), positions)
        return
      }
      openLocalSchool(version)
      // Carry the positions over from the previous version.
      positions.forEach((position, index) => {
        const fish = world?.agents[index]
        if (fish) Object.assign(fish, position)
      })
      ticks.value = clock
      render()
      inspect()
    }

    function openLocalSchool(version: Version) {
      const session = sessions.recall(version)
      if (session) {
        world = session.world
        clock = session.clock
        return
      }
      seed()
      sessions.markUnsaved()
      if (!world || world.evolving) return
      const storedClock = sessions.restoreSnapshot(world)
      if (storedClock === null) return
      clock = storedClock
      sessions.markSaved(clock)
    }

    stepOnce = () => {
      paused.value = true
      update(true)
    }

    resetWorld = () => {
      paused.value = true
      if (!world) return
      if (world.evolving) {
        startEvolution(null, positionsOf(world))
      }
      else {
        seed()
        inspect()
      }
      sessions.discardStored()
    }

    scheduleLoop = () => {
      if (!animationFrame && !hidden.value && !paused.value && !document.hidden) {
        animationFrame = requestAnimationFrame(loop)
      }
    }

    function trackPointer(event: PointerEvent) {
      if (pointer.track(event)) panelOpen.value = false
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvasElement)
    resize()
    loadVersion(monitor.version.value)

    const stopColor = watch(() => colorMode.value, render, { flush: 'post' })
    const stopHidden = watch(hidden, (value) => {
      writeStorage(VISIBILITY_KEY, value ? 'hidden' : 'visible')
      pointer.clear()
      scrollCurrent.calm()
      if (value) renderer.clear()
      else scheduleLoop?.()
    })
    const stopPanel = watch(panelOpen, () => {
      ticks.value = clock
      pointer.clear()
    })
    const stopInspect = watch([monitor.selected, monitor.visible, paused], inspect)
    const stopVersion = watch(monitor.version, (version) => {
      writeStorage(FISH_VERSION_KEY, version)
      loadVersion(version)
    }, { flush: 'sync' })
    const saveTimer = window.setInterval(save, SAVE_INTERVAL)

    listen(window, 'pagehide', save)
    listen(document, 'visibilitychange', () => {
      if (document.hidden) save()
      else scheduleLoop?.()
    })
    listen(window, 'pointermove', trackPointer)
    listen(window, 'pointerdown', trackPointer)
    listen(window, 'pointerout', pointer.leaveWindow)
    listen(window, 'scroll', () => {
      scrollCurrent.onScroll(height, !hidden.value && !paused.value)
      pointer.clear()
    })
    reducedMotion.addEventListener('change', () => {
      paused.value = reducedMotion.matches
      scheduleLoop?.()
    }, { signal: controller.signal })
    scheduleLoop()

    dispose = () => {
      save()
      stopEvolution()
      window.clearInterval(saveTimer)
      stopColor()
      stopHidden()
      stopPanel()
      stopInspect()
      stopVersion()
      controller.abort()
      resizeObserver.disconnect()
      cancelAnimationFrame(animationFrame)
      renderer.clear()
    }
  })

  onBeforeUnmount(() => dispose?.())

  return { hidden, paused, ticks, toggle, advance, reset }
}
