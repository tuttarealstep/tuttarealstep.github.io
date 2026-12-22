import { brain, observe, type Position, type Pointer } from './flock.ts'

type Genes = [number, number, number, number, number, number]
type Weights = [Float32Array, Float32Array]
type Genome = {
  id: number
  genes: Genes
  parents: number[]
  ancestry: number[][]
  changes: number
  weights: Weights
}
export type HistoryEntry = { generation: number, mean: number, best: number }

/** Steps in one generation, after which selection runs. */
export const duration = 3000

const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))
const sightRange = (genes: Genes) => Math.round(100 + 160 * genes[3])

// A population consists of three islands. Only the first one is rendered.
// The options exist for scripts/fish-experiment.ts: the site uses the defaults.
export function evolution(random = Math.random, { instinct = true, selection = true } = {}) {
  let nextId = 1
  let steps = 0
  let history: HistoryEntry[] = []
  let mutations = 0

  function founder(): Genome {
    const learn = brain(random)
    const inputWeights = learn.weights[0]!
    const outputWeights = learn.weights[1]!
    // Seed weak social and pointer responses. All these synapses can mutate.
    for (const layer of learn.weights) {
      for (let j = 0; j < layer.length; j++) {
        layer[j] = layer[j]! * 2
      }
    }
    for (let k = 0; instinct && k < 2; k++) {
      inputWeights[k * 13 + 2 + k] = 1.4
      inputWeights[(k + 2) * 13 + 6 + k] = 1.5
      inputWeights[(k + 4) * 13 + 8 + k] = 2
      outputWeights[k * 17 + k] = 1.15
      outputWeights[k * 17 + 2 + k] = -0.38
      outputWeights[k * 17 + 4 + k] = 1.6
    }
    return {
      id: nextId++,
      genes: Array.from({ length: 6 }, random) as Genes,
      parents: [],
      ancestry: [],
      changes: 0,
      weights: [inputWeights, outputWeights],
    }
  }

  function createFish(genome: Genome, position: Position) {
    // Inference only: the weights come from the genome, never from training.
    const learn = brain(() => 0.5)
    learn.weights[0]!.set(genome.weights[0])
    learn.weights[1]!.set(genome.weights[1])
    return {
      genome,
      learn,
      input: new Float32Array(12),
      x: position.x,
      y: position.y,
      vx: position.vx,
      vy: position.vy,
      nextX: 0,
      nextY: 0,
      score: 0,
      visited: 0,
      tiles: 0,
    }
  }

  function initial() {
    return Array.from({ length: 3 }, () =>
      Array.from({ length: 10 }, (_, i) => {
        const angle = (i * Math.PI) / 5
        return createFish(founder(), {
          x: 0.5 + 0.13 * Math.cos(angle),
          y: 0.5 + 0.13 * Math.sin(angle),
          vx: -Math.sin(angle),
          vy: Math.cos(angle),
        })
      }),
    )
  }

  let groups = initial()

  function child(parentA: Genome, parentB: Genome) {
    let changes = 0

    function cross<T extends number[] | Float32Array>(
      source: T,
      other: T,
      rate: number,
      scale: number,
      low: number,
      high: number,
    ): T {
      return source.map((value, k) => {
        let inherited = random() < 0.5 ? value : other[k]!
        if (random() < rate) {
          changes++
          inherited += scale * (random() * 2 - 1)
        }
        return clamp(inherited, low, high)
      }) as T
    }

    const weights: Weights = [
      cross(parentA.weights[0], parentB.weights[0], 0.055, 0.23, -3, 3),
      cross(parentA.weights[1], parentB.weights[1], 0.055, 0.23, -3, 3),
    ]
    const genes = cross(parentA.genes, parentB.genes, 0.23, 0.17, 0, 1) as Genes
    mutations += changes
    return {
      id: nextId++,
      parents: [parentA.id, parentB.id],
      ancestry: [parentA.parents, parentB.parents],
      weights,
      genes,
      changes,
    }
  }

  function shuffle(group: unknown[]) {
    for (let i = group.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [group[i], group[j]] = [group[j], group[i]]
    }
  }

  function select() {
    const ranked = groups.map(group =>
      [...group].sort((a, b) => b.score - a.score),
    )
    const scores = ranked[0]!.map(fish => fish.score / duration)
    history.push({
      generation: steps / duration,
      mean: scores.reduce((a, b) => a + b) / 10,
      best: scores[0]!,
    })
    if (history.length > 60) history.shift()

    // Without selection the scores are recorded, but chance picks who survives.
    if (!selection) ranked.forEach(shuffle)

    // Per island: two elites survive unchanged, six children inherit a mixture
    // of two genomes (one child has a parent from the next island) and two
    // immigrants arrive with fresh DNA.
    groups = groups.map((group, k) => {
      const pool = ranked[k]!
      let slot = 0
      return group.map((fish) => {
        if (fish === pool[0] || fish === pool[1]) return createFish(fish.genome, fish)
        const n = slot++
        if (n >= 6) return createFish(founder(), fish)
        const parentA = pool[n % 2]!
        const parentB
          = n === 5
            ? ranked[(k + 1) % 3]![0]!
            : pool[2 + Math.floor(random() * 3)]!
        return createFish(child(parentA.genome, parentB.genome), fish)
      })
    })
  }

  function tick(width: number, height: number, pointer: Pointer, current = { x: 0.5, y: 0.5 }) {
    for (const [k, group] of groups.entries()) {
      // The visible island follows the reader's pointer; the other two chase
      // a moving virtual stimulus.
      const time = steps * 0.013 + k * 2
      const stimulus
        = k === 0
          ? pointer
          : {
              x: width * (0.5 + 0.32 * Math.cos(time)),
              y: height * (0.5 + 0.34 * Math.sin(time * 0.7)),
              burst: steps % 160 < 14,
            }

      for (const fish of group) {
        const genes = fish.genome.genes
        observe(fish, group, width, height, stimulus, sightRange(genes))

        // Genes scale how strongly each sense reaches the network.
        const input = fish.input
        const strength = input[11]!
        const sensitivity = strength < 0 ? 0.65 + genes[1] : 0.5 + genes[0]
        input[8] = input[8]! * strength * sensitivity
        input[9] = input[9]! * strength * sensitivity
        input[2] = input[2]! * (0.5 + genes[2])
        input[3] = input[3]! * (0.5 + genes[2])

        const prediction = fish.learn(input)
        const x = prediction[0]!
        const y = prediction[1]!
        const throttle = prediction[2]!
        const speed = (1.8 + 2.4 * genes[5]) * (0.75 + 0.25 * throttle)
        const gain = 0.12 + 0.33 * genes[4]
        let vx = fish.vx * 0.947 + x * gain + (current.x - fish.x) * 0.115
        let vy = fish.vy * 0.947 + y * gain + (current.y - fish.y) * 0.115
        const magnitude = Math.hypot(vx, vy) || 1
        const factor = clamp(magnitude, 0.6, speed) / magnitude
        vx *= factor
        vy *= factor
        fish.nextX = vx
        fish.nextY = vy

        let nearestSquared = Infinity
        for (const other of group) {
          if (other !== fish) {
            nearestSquared = Math.min(
              nearestSquared,
              ((fish.x - other.x) * width) ** 2 + ((fish.y - other.y) * height) ** 2,
            )
          }
        }
        const nearest = Math.sqrt(nearestSquared)
        const spacing = Math.exp(-((nearest - 46) ** 2) / 4400)
        const safe = clamp((nearest - 8) / 18)
        const response = strength
          ? (1
            + clamp(
              (vx * input[8]! + vy * input[9]!)
              / (Math.hypot(vx, vy) * Math.hypot(input[8]!, input[9]!) || 1),
              -1,
              1,
            ))
            / 2
          : 0.5

        const tile = 1 << (Math.floor(fish.x * 6) + 6 * Math.floor(fish.y * 5))
        if (!(fish.visited & tile)) {
          fish.visited |= tile
          fish.tiles++
        }
        const efficiency = 1 - clamp(Math.hypot(vx - fish.vx, vy - fish.vy) / 0.5)
        fish.score
          += 0.3 * spacing
            + 0.25 * safe
            + 0.2 * response
            + (0.15 * fish.tiles) / 30
            + 0.1 * efficiency
      }

      for (const fish of group) {
        const x = fish.x + fish.nextX / width
        const y = fish.y + fish.nextY / height
        fish.vx = x < 10 / width || x > 1 - 10 / width ? -fish.nextX : fish.nextX
        fish.vy = y < 10 / height || y > 1 - 10 / height ? -fish.nextY : fish.nextY
        fish.x = clamp(x, 10 / width, 1 - 10 / width)
        fish.y = clamp(y, 10 / height, 1 - 10 / height)
      }
    }

    if (++steps % duration === 0) select()
  }

  function snapshot() {
    return {
      steps,
      history,
      nextId,
      mutations,
      groups: groups.map(group =>
        group.map(({ genome, x, y, vx, vy, score, visited, tiles }) => ({
          genome,
          x,
          y,
          vx,
          vy,
          score,
          visited,
          tiles,
        })),
      ),
    }
  }

  function restore(input: unknown) {
    const state = input as ReturnType<typeof snapshot>
    if (
      !Number.isSafeInteger(state.steps)
      || state.steps < 0
      || !Array.isArray(state.history)
      || state.groups?.length !== 3
    ) {
      throw Error('Invalid population')
    }
    const loaded = state.groups.map((group) => {
      if (group.length !== 10) throw Error('Invalid school')
      return group.map((saved) => {
        const { genes, weights } = saved.genome
        if (
          genes.length !== 6
          || weights.length !== 2
          || weights[0]!.length !== 208
          || weights[1]!.length !== 51
          || ![
            saved.x,
            saved.y,
            saved.vx,
            saved.vy,
            saved.score,
            saved.tiles,
            saved.visited,
            ...genes,
            ...weights[0]!,
            ...weights[1]!,
          ].every(Number.isFinite)
        ) {
          throw Error('Invalid genome')
        }
        const genome = {
          ...saved.genome,
          weights: [Float32Array.from(weights[0]!), Float32Array.from(weights[1]!)] as Weights,
        }
        return {
          ...createFish(genome, saved),
          score: saved.score,
          visited: saved.visited,
          tiles: saved.tiles,
        }
      })
    })
    groups = loaded;
    ({ steps, history, nextId, mutations } = state)
  }

  function inspect(i: number) {
    const fish = groups[0]![i]!
    const { id, genes, parents, ancestry, changes } = fish.genome
    return {
      ...fish.learn.inspect(),
      input: fish.input.slice(),
      fitness: fish.score / (steps % duration || 1),
      id,
      genes,
      parents,
      ancestry,
      changes,
      range: sightRange(genes),
    }
  }

  return {
    tick,
    snapshot,
    restore,
    inspect,
    get agents() {
      return groups[0]!
    },
    get steps() {
      return steps
    },
  }
}

export function encode(state: ReturnType<ReturnType<typeof evolution>['snapshot']>) {
  return JSON.stringify(state, (_, value) =>
    value instanceof Float32Array ? Array.from(value) : value,
  )
}
