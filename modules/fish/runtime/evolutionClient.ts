import type { Position } from './flock'
import type { Population, WorkerCommand, WorkerReply } from './monitor'

type StepCommand = Extract<WorkerCommand, { w: number }>

type Handlers = {
  onReply: (reply: WorkerReply) => void
  /** Called after a reply when a single step was queued while the worker was busy. */
  onQueuedStep: () => void
  onError: () => void
}

/** Owns the evolution worker. It handles one request at a time, so callers check `busy` first. */
export function createEvolutionClient({ onReply, onQueuedStep, onError }: Handlers) {
  let worker: Worker | null = null
  let busy = false
  let queuedStep = false

  function stop() {
    worker?.terminate()
    worker = null
    busy = false
    queuedStep = false
  }

  function start(state: Population | null, positions: Position[]) {
    stop()
    const activeWorker = new Worker(new URL('./evolution.worker.ts', import.meta.url), {
      type: 'module',
    })
    worker = activeWorker
    activeWorker.onmessage = ({ data }: MessageEvent<WorkerReply>) => {
      // A terminated worker can still deliver replies that were already in flight.
      if (worker !== activeWorker) return
      busy = false
      onReply(data)
      if (queuedStep) {
        queuedStep = false
        onQueuedStep()
      }
    }
    activeWorker.onerror = () => {
      if (worker === activeWorker) onError()
    }
    busy = true
    activeWorker.postMessage({
      init: true,
      state,
      positions,
      inspect: true,
      batch: 0,
    } satisfies WorkerCommand)
  }

  function step(command: StepCommand) {
    busy = true
    worker?.postMessage(command)
  }

  function queueStep() {
    queuedStep = true
  }

  /** Asks for a fresh inspection of every network, unless the worker is busy. */
  function inspect() {
    if (!worker || busy) return
    busy = true
    worker.postMessage({ batch: 0, inspect: true } satisfies WorkerCommand)
  }

  return {
    start,
    stop,
    step,
    queueStep,
    inspect,
    get busy() {
      return busy
    },
  }
}
