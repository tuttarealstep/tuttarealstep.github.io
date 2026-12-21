import { inject, type InjectionKey, type Ref } from 'vue'
import type { school, Version, Position, Pointer, Point } from './flock'
import type { evolution } from './evolution'

export type School = ReturnType<typeof school>
type Simulation = ReturnType<typeof evolution>
export type Population = ReturnType<Simulation['snapshot']>
export type Evolved = ReturnType<Simulation['inspect']>

/**
 * Messages sent to the evolution worker. `init` seeds (or restores) the
 * population; the third variant advances the simulation by `batch` steps and
 * optionally asks for a fresh inspection of every network.
 */
export type WorkerCommand
  = | {
    init: true
    state: Population | null
    positions: Position[]
    batch: 0
    inspect: true
  }
  | {
    init?: false
    batch: 0
    inspect: true
  }
  | {
    init?: false
    batch: number
    inspect: boolean
    w: number
    h: number
    point: Pointer
    current: Point
  }

/**
 * The worker omits genomes and history from its replies when no generation
 * turned over, because DNA never changes within one generation. `Frame` is
 * that lighter shape.
 */
type Frame = Omit<Population, 'groups' | 'history'> & {
  groups: Omit<Population['groups'][number][number], 'genome'>[][]
}
export type WorkerReply = { state: Population | Frame, samples: Evolved[] | null }

/** Reattaches the genomes and history that a light worker frame omits. */
export function restoreFrame(state: Population | Frame, prior: Population | null): Population {
  if ('history' in state) return state
  if (!prior) throw Error('Missing initial population')
  return {
    ...state,
    history: prior.history,
    groups: state.groups.map((group, k) =>
      group.map((fish, i) => ({ ...fish, genome: prior.groups[k]![i]!.genome })),
    ),
  }
}

type Local = ReturnType<School['inspect']>
/** One inspected network: local (v1/v2) readings plus optional evolved (v3) traits. */
export type Sample = Local & Partial<Evolved>
export type Stats = Pick<Population, 'steps' | 'mutations' | 'history'>

/**
 * What the simulation loop holds: either a locally learning school, or an
 * evolving population whose visible agents mirror the worker's first island.
 */
export type World = (School & { evolving?: false }) | {
  evolving: true
  state: Population | null
  agents: (Position & { phase: number })[]
}

/** Value of `selected` when the monitor shows the whole school. */
export const ALL_FISH = -1

/** Shared state between the school, the monitor and the evolution panel. */
type Monitor = {
  version: Ref<Version>
  evolution: Ref<Stats | null>
  speed: Ref<number>
  selected: Ref<number>
  sample: Ref<Sample | null>
  overview: Ref<Sample[]>
  visible: Ref<boolean>
}

export const monitorKey: InjectionKey<Monitor> = Symbol('fishMonitor')

export function useMonitor() {
  const monitor = inject(monitorKey)
  if (!monitor) throw Error('Missing fish monitor')
  return monitor
}
