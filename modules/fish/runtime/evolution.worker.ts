import { evolution, duration } from './evolution.ts'
import type { WorkerCommand, WorkerReply } from './monitor.ts'

const sim = evolution()

self.onmessage = ({ data }: MessageEvent<WorkerCommand>) => {
  if (data.init) {
    if (data.state) {
      try {
        sim.restore(data.state)
      }
      catch {
        // Discard an invalid local snapshot and start from a fresh population.
      }
    }
    if (data.positions) {
      data.positions.forEach((position, i) => Object.assign(sim.agents[i]!, position))
    }
  }

  const generationBefore = Math.floor(sim.steps / duration)
  if ('w' in data) {
    for (let i = 0; i < data.batch; i++) {
      sim.tick(data.w, data.h, data.point, data.current)
    }
  }

  const samples = data.inspect
    ? sim.agents.map((_, i) => sim.inspect(i))
    : null

  const state = sim.snapshot()
  // DNA never changes within one generation. Send it only at turnover.
  if (!data.init && generationBefore === Math.floor(sim.steps / duration)) {
    const { groups, steps, nextId, mutations } = state
    const frame = {
      steps,
      nextId,
      mutations,
      groups: groups.map(group => group.map(({ genome: _genome, ...fish }) => fish)),
    }
    self.postMessage({ state: frame, samples } satisfies WorkerReply)
  }
  else {
    self.postMessage({ state, samples } satisfies WorkerReply)
  }
}
