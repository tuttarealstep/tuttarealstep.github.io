import { encode } from './evolution'
import { restore, snapshot, type Version } from './flock'
import type { Population, World } from './monitor'
import { readStorage, removeStorage, writeStorage } from './safeStorage'

const STORAGE_PREFIX = 'sv-fish-networks-'

type Session = { world: World, clock: number, saved: number }

/**
 * Keeps each version's world, clock and save state in memory, so switching
 * back and forth loses nothing, and persists the active version's networks
 * to localStorage. `saved` is the clock value last written (0 when none).
 */
export function createVersionSessions() {
  const sessions = new Map<Version, Session>()
  let storageKey = ''
  let saved = 0

  function select(version: Version) {
    storageKey = STORAGE_PREFIX + version
  }

  /** Writes the world unless the clock has not moved since the last save. */
  function save(world: World, clock: number) {
    if (saved === clock || (world.evolving && !world.state)) return
    writeStorage(storageKey, world.evolving ? encode(world.state!) : snapshot(world, clock))
    saved = clock
  }

  function markSaved(clock: number) {
    saved = clock
  }

  function markUnsaved() {
    saved = 0
  }

  /** Saves the version being left and keeps its session in memory. */
  function park(version: Version, world: World, clock: number) {
    save(world, clock)
    sessions.set(version, { world, clock, saved })
  }

  function recall(version: Version) {
    const session = sessions.get(version)
    if (session) saved = session.saved
    return session
  }

  /** The evolving population of a version: from memory, else from storage. */
  function recallPopulation(version: Version): Population | null {
    const session = sessions.get(version)?.world
    if (session?.evolving && session.state) return session.state
    try {
      return JSON.parse(readStorage(storageKey) ?? 'null') as Population | null
    }
    catch {
      return null
    }
  }

  /** Restores the stored snapshot into a local school. Returns its clock, or null if none usable. */
  function restoreSnapshot(world: Extract<World, { evolving?: false }>) {
    const stored = readStorage(storageKey)
    if (!stored) return null
    try {
      return restore(world, stored)
    }
    catch {
      // Ignore incompatible or corrupt snapshots.
      return null
    }
  }

  function discardStored() {
    saved = 0
    removeStorage(storageKey)
  }

  return { select, save, markSaved, markUnsaved, park, recall, recallPopulation, restoreSnapshot, discardStored }
}
