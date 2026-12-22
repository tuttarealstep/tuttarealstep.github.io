/**
 * Measures the fish without a browser, for the numbers in content/blog/neural-fish.md.
 *
 *   node scripts/fish-experiment.ts learning
 *   node scripts/fish-experiment.ts evolution
 *   node scripts/fish-experiment.ts ablation [seed]
 */
import { evolution, duration } from '../modules/fish/runtime/evolution.ts'
import { school } from '../modules/fish/runtime/flock.ts'

const width = 1280
const height = 720
const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

/** Mulberry32: a small seeded generator, so every run gives the same numbers. */
function seededRandom(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6D2B79F5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

function summary(values: number[], digits: number) {
  const [average, low, high] = [mean(values), Math.min(...values), Math.max(...values)].map(n => n.toFixed(digits))
  return `${average} (${low} to ${high})`
}

type School = ReturnType<typeof school>

/** Average distance in pixels between each fish and the centre of the school. */
function spread({ agents }: School) {
  const x = mean(agents.map(fish => fish.x))
  const y = mean(agents.map(fish => fish.y))
  return mean(agents.map(fish => Math.hypot((fish.x - x) * width, (fish.y - y) * height)))
}

/** Runs the school and returns its average spread over the second half. */
function averageSpread(world: School, steps = 10_000) {
  const samples: number[] = []
  for (let i = 0; i < steps; i++) {
    world.step(width, height)
    if (i >= steps / 2) samples.push(spread(world))
  }
  return mean(samples)
}

/** Error of the networks, next to the error of always answering zero. */
function errors(world: School, steps: number) {
  const network: number[] = []
  const zero: number[] = []
  for (let i = 0; i < steps; i++) {
    world.step(width, height)
    world.agents.forEach((fish, index) => {
      network.push(world.inspect(index).error!)
      zero.push(mean(Array.from(fish.goal, value => value ** 2)))
    })
  }
  return { network: mean(network), zero: mean(zero) }
}

/** Replaces the brain of every fish, keeping only what the simulation calls. */
function replaceBrains(world: School, think: (fish: School['agents'][number]) => Float32Array<ArrayBuffer>) {
  for (const fish of world.agents) {
    fish.learn = Object.assign(() => think(fish), { weights: fish.learn.weights, inspect: fish.learn.inspect })
  }
}

/** The networks keep answering but stop learning. */
function freeze(world: School) {
  for (const fish of world.agents) {
    const { learn } = fish
    fish.learn = Object.assign((input: ArrayLike<number>) => learn(input), { weights: learn.weights, inspect: learn.inspect })
  }
}

function measureLearning() {
  const results: Record<string, number[]> = {}
  const record = (name: string, value: number) => (results[name] ??= []).push(value)

  for (const seed of seeds) {
    const learning = school(seededRandom(seed))
    const start = errors(learning, 100)
    record('error, first 100 steps', start.network)
    record('  answering zero', start.zero)
    for (let i = 0; i < 10_000; i++) learning.step(width, height)
    const end = errors(learning, 1000)
    record('error, after 10,000 steps', end.network)
    record('  answering zero ', end.zero)
    record('spread, learning', averageSpread(learning))

    freeze(learning)
    record('spread, trained then frozen', averageSpread(learning))

    const silent = school(seededRandom(seed))
    const nothing = new Float32Array(3)
    replaceBrains(silent, () => nothing)
    record('spread, no network', averageSpread(silent))

    const untrained = school(seededRandom(seed))
    freeze(untrained)
    record('spread, never trained', averageSpread(untrained))

    const perfect = school(seededRandom(seed))
    replaceBrains(perfect, fish => fish.goal)
    record('spread, exact targets', averageSpread(perfect))
  }
  for (const [name, values] of Object.entries(results)) console.log(name.padEnd(30), summary(values, name.startsWith('spread') ? 0 : 4))
}

/** Average scores of the visible group, in the first and in the last ten generations. */
function evolve(seed: number, visitor: boolean, generations: number, options?: Parameters<typeof evolution>[1]) {
  const population = evolution(seededRandom(seed), options)
  for (let i = 0; i < generations * duration; i++) {
    const pointer = { x: width * (0.5 + 0.32 * Math.cos(i * 0.013)), y: height * (0.5 + 0.34 * Math.sin(i * 0.0091)), burst: i % 160 < 14 }
    population.tick(width, height, visitor ? pointer : null)
  }
  const { history } = population.snapshot()
  const average = (entries: typeof history, key: 'mean' | 'best') => mean(entries.map(entry => entry[key]))
  const [first, last] = [history.slice(0, 10), history.slice(-10)]
  return {
    mean: [average(first, 'mean'), average(last, 'mean')] as const,
    best: [average(first, 'best'), average(last, 'best')] as const,
  }
}

function measureEvolution(generations = 60) {
  const results: Record<string, number[]> = {}
  const record = (name: string, value: number) => (results[name] ??= []).push(value)

  for (const seed of seeds) {
    for (const visitor of [false, true]) {
      const scores = evolve(seed, visitor, generations)
      const label = visitor ? 'moving pointer' : 'no pointer'
      for (const key of ['mean', 'best'] as const) {
        record(`${label}, ${key}, generations 1-10`, scores[key][0])
        record(`${label}, ${key}, generations 51-60`, scores[key][1])
      }
    }
  }
  for (const [name, values] of Object.entries(results)) console.log(name.padEnd(42), summary(values, 3))
}

/** Prints a CSV with and without the hand-set connections, and with and without selection. */
function measureAblation(onlySeed?: number, generations = 60) {
  console.log('seed,pointer,instinct,parents,best_first_10,best_last_10,mean_first_10,mean_last_10')
  for (const seed of onlySeed ? [onlySeed] : seeds) {
    for (const visitor of [false, true]) {
      for (const selection of [true, false]) {
        for (const instinct of [true, false]) {
          const { best, mean } = evolve(seed, visitor, generations, { instinct, selection })
          const labels = [visitor ? 'moving' : 'none', instinct ? 'yes' : 'no', selection ? 'selected' : 'random']
          console.log([seed, ...labels, ...[...best, ...mean].map(score => score.toFixed(9))].join(','))
        }
      }
    }
  }
}

if (process.argv[2] === 'learning') measureLearning()
else if (process.argv[2] === 'evolution') measureEvolution()
else if (process.argv[2] === 'ablation') measureAblation(Number(process.argv[3]))
else console.log('Usage: node scripts/fish-experiment.ts learning | evolution | ablation [seed]')
