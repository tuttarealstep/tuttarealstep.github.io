// New implementation of the 40-25-3 network in neuralnetworkjs/test/world.

export const models = {
  v3: { inputs: 12, width: 16 },
  v2: { inputs: 12, width: 16 },
  v1: { inputs: 40, width: 25 },
}

export const senses = [
  'Velocity X',
  'Velocity Y',
  'Nearby centre X',
  'Nearby centre Y',
  'Mean velocity X',
  'Mean velocity Y',
  'Nearest fish X',
  'Nearest fish Y',
  'Pointer X',
  'Pointer Y',
  'Density',
  'Stimulus',
]

export type Point = { x: number, y: number }
export type Position = Point & { vx: number, vy: number }
export type Pointer = (Point & { burst?: boolean }) | null
export type Version = keyof typeof models

/**
 * Writes the 12 local observations of one fish into `fish.input` and the
 * training target into `goal`. Distances are normalized by `radius`, so a
 * neighbour at the edge of the circle of vision scores 1.
 */
export function observe(
  fish: Position & { input: Float32Array },
  agents: Position[],
  width: number,
  height: number,
  pointer: Pointer,
  radius = 180,
  goal: Float32Array | number[] = new Array<number>(3),
) {
  let sumX = 0
  let sumY = 0
  let sumVx = 0
  let sumVy = 0
  let neighbours = 0
  let nearestDistance = Infinity
  let nearestX = 0
  let nearestY = 0

  for (const other of agents) {
    if (other === fish) continue
    const x = ((other.x - fish.x) * width) / radius
    const y = ((other.y - fish.y) * height) / radius
    const distanceSquared = x * x + y * y
    if (distanceSquared > 1) continue
    neighbours++
    sumX += x
    sumY += y
    sumVx += other.vx
    sumVy += other.vy
    if (distanceSquared < nearestDistance) {
      nearestDistance = distanceSquared
      nearestX = x
      nearestY = y
    }
  }

  const divisor = neighbours || 1
  const pointerX = pointer ? (pointer.x - fish.x * width) / radius : 0
  const pointerY = pointer ? (pointer.y - fish.y * height) / radius : 0
  const stimulus = pointer
    ? Math.max(0, 1 - Math.hypot(pointerX, pointerY)) * (pointer.burst ? -1 : 1)
    : 0

  // Direct writes avoid allocating a temporary 12-value array for every fish
  // on every simulation step.
  const input = fish.input
  input[0] = fish.vx / 6
  input[1] = fish.vy / 6
  input[2] = sumX / divisor
  input[3] = sumY / divisor
  input[4] = sumVx / divisor / 6
  input[5] = sumVy / divisor / 6
  input[6] = nearestX
  input[7] = nearestY
  input[8] = stimulus ? pointerX : 0
  input[9] = stimulus ? pointerY : 0
  input[10] = neighbours / (agents.length - 1)
  input[11] = stimulus

  const turn
    = (fish.vx * sumVy - fish.vy * sumVx)
      / (Math.hypot(fish.vx, fish.vy) * Math.hypot(sumVx, sumVy) || 1)

  goal[0] = sumX / divisor
  goal[1] = sumY / divisor
  goal[2] = turn
  return goal
}

const radius = 180

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

function randomWeights(count: number, random: () => number) {
  return Float32Array.from({ length: count }, () => 0.18 * (random() - 0.5))
}

/**
 * One neural network with a single hidden layer. Calling the returned
 * function runs a forward pass; passing a goal also trains the weights by
 * backpropagation and returns the prediction made before the update.
 */
export function brain(random = Math.random, { inputs, width } = models.v2) {
  const inputWeights = randomWeights((inputs + 1) * width, random)
  const outputWeights = randomWeights((width + 1) * 3, random)
  const hidden = new Float32Array(width + 1)
  const out = new Float32Array(3)
  const gradient = new Float32Array(width)
  // The extra hidden unit is a constant bias of 1.
  hidden[width] = 1

  let error: number | null = null

  function learn(input: ArrayLike<number>, goal?: ArrayLike<number>) {
    // Forward pass, one bias per unit. The returned prediction precedes training.
    for (let j = 0; j < width; j++) {
      let sum = inputWeights[j * (inputs + 1) + inputs]!
      for (let i = 0; i < inputs; i++) {
        sum += input[i]! * inputWeights[j * (inputs + 1) + i]!
      }
      hidden[j] = Math.tanh(sum)
    }

    if (!goal) {
      for (let k = 0; k < 3; k++) {
        let sum = 0
        for (let j = 0; j <= width; j++) {
          sum += hidden[j]! * outputWeights[k * (width + 1) + j]!
        }
        out[k] = Math.tanh(sum)
      }
      return out
    }

    gradient.fill(0)
    error = 0
    for (let k = 0; k < 3; k++) {
      let sum = 0
      for (let j = 0; j < width + 1; j++) {
        sum += hidden[j]! * outputWeights[k * (width + 1) + j]!
      }
      const value = (out[k] = Math.tanh(sum))
      error += (goal[k]! - value) ** 2 / 3
      const delta = (goal[k]! - value) * (1 - value * value)
      for (let j = 0; j < width + 1; j++) {
        if (j < width) {
          gradient[j] = gradient[j]! + delta * outputWeights[k * (width + 1) + j]!
        }
        outputWeights[k * (width + 1) + j]
          = outputWeights[k * (width + 1) + j]! + 0.035 * delta * hidden[j]!
      }
    }
    for (let j = 0; j < width; j++) {
      const delta = 0.035 * gradient[j]! * (1 - hidden[j]! * hidden[j]!)
      for (let i = 0; i < inputs; i++) {
        inputWeights[j * (inputs + 1) + i]
          = inputWeights[j * (inputs + 1) + i]! + input[i]! * delta
      }
      inputWeights[j * (inputs + 1) + inputs]
        = inputWeights[j * (inputs + 1) + inputs]! + delta
    }
    return out
  }

  learn.weights = [inputWeights, outputWeights]
  learn.inspect = () => ({
    weights: [inputWeights.slice(), outputWeights.slice()],
    hidden: hidden.slice(0, width),
    out: out.slice(),
    error,
  })
  return learn
}

/**
 * A school of fish steered by their own networks. In `v2` each fish sees only
 * its neighbourhood; in `v1` every network receives the state of the whole
 * school through one shared input array.
 */
export function school(random = Math.random, version: Version = 'v2', count = 10) {
  const local = version === 'v2'
  const model = models[version]
  if (
    !model
    || version === 'v3'
    || !Number.isInteger(count)
    || count < 2
    || (!local && count !== 10)
  ) {
    throw Error('Invalid school configuration')
  }

  const sharedInput = new Float32Array(model.inputs)
  const agents = Array.from({ length: count }, (_, i) => {
    const angle = (i * 2 * Math.PI) / count
    return {
      x: 0.5 + Math.cos(angle) * 0.18,
      y: 0.5 + 0.24 * Math.sin(angle),
      vx: -Math.sin(angle),
      vy: Math.cos(angle),
      learn: brain(random, model),
      input: local ? new Float32Array(model.inputs) : sharedInput,
      goal: new Float32Array(3),
      phase: angle,
      ax: 0,
      ay: 0,
    }
  })

  let ticks = 0

  function step(width: number, height: number, pointer: Pointer = null, current?: Point) {
    // In v1 the shared input holds the state of every fish, and the school
    // centre and mean velocity feed the steering target.
    let centreX = 0
    let centreY = 0
    let meanVx = 0
    let meanVy = 0
    if (!local) {
      agents.forEach(({ x, y, vx, vy }, i) => {
        sharedInput.set([2 * x - 1, 2 * y - 1, vx / 5, vy / 5], 4 * i)
        centreX += x
        centreY += y
        meanVx += vx
        meanVy += vy
      })
    }

    for (const fish of agents) {
      const speed = Math.hypot(fish.vx, fish.vy) || 1
      const turn
        = (fish.vx * meanVy - fish.vy * meanVx)
          / (speed * (Math.hypot(meanVx - fish.vx, meanVy - fish.vy) || 1))
      const goal = fish.goal
      if (local) {
        observe(fish, agents, width, height, pointer, radius, goal)
      }
      else {
        goal[0] = (2 * (centreX - fish.x)) / 9 - 1
        goal[1] = (2 * (centreY - fish.y)) / 9 - 1
        goal[2] = turn
      }

      const prediction = fish.learn(fish.input, goal)
      const x = prediction[0]!
      const y = prediction[1]!
      const t = prediction[2]!
      let ax
        = (local ? x * radius : ((x + 1) * 0.5 - fish.x) * width) * 0.0025
          - fish.vy * t * 0.065
      let ay
        = (local ? y * radius : ((y + 1) * 0.5 - fish.y) * height) * 0.0025
          + fish.vx * t * 0.065

      // Short-range spacing, a gentle current and wall forces are deterministic.
      for (const other of agents) {
        const dx = (fish.x - other.x) * width
        const dy = (fish.y - other.y) * height
        const distance = Math.hypot(dx, dy)
        if (distance > 0 && distance < 44) {
          ax += (dx / distance) * (44 - distance) * 0.011
          ay += (dy / distance) * (44 - distance) * 0.011
        }
      }

      // The school follows a moving point in the visible page. Each agent moves
      // slightly off-axis, keeping a loose formation even in a still current.
      const course = ticks * 0.019 + fish.phase
      const attraction = pointer ? 0.16 : 0.43
      ax += ((current?.x ?? 0.5) - fish.x) * attraction + 0.095 * Math.cos(course)
      ay += ((current?.y ?? 0.5) - fish.y) * attraction + 0.09 * Math.sin(course)

      if (pointer) {
        const dx = pointer.x - fish.x * width
        const dy = pointer.y - fish.y * height
        const distance = Math.hypot(dx, dy) || 1
        const force = pointer.burst
          ? -1.45 * Math.max(0, 1 - distance / 300)
          : 0.38 * Math.max(0, 1 - distance / Math.min(430, width * 0.65))
        ax += (dx / distance) * force
        ay += (dy / distance) * force
      }

      fish.ax = ax
      fish.ay = ay
    }

    for (const fish of agents) {
      fish.vx += fish.ax
      fish.vy += fish.ay
      const speed = Math.hypot(fish.vx, fish.vy) || 1
      const factor = clamp(speed * 0.966, 1.05, pointer ? 5.8 : 3.2) / speed
      fish.vx *= factor
      fish.vy *= factor
      fish.x += fish.vx / width
      fish.y += fish.vy / height
      if (fish.x < 10 / width || fish.x > 1 - 10 / width) fish.vx *= -0.75
      if (fish.y < 10 / height || fish.y > 1 - 10 / height) fish.vy *= -0.75
      fish.x = clamp(fish.x, 10 / width, 1 - 10 / width)
      fish.y = clamp(fish.y, 10 / height, 1 - 10 / height)
    }

    ticks++
  }

  return {
    agents,
    step,
    inspect(i: number) {
      const fish = agents[i]!
      return { input: fish.input.slice(), ...fish.learn.inspect() }
    },
  }
}

export function snapshot(world: ReturnType<typeof school>, steps: number) {
  return JSON.stringify({
    steps,
    weights: world.agents.flatMap(fish =>
      fish.learn.weights.map(layer => Array.from(layer)),
    ),
  })
}

export function restore(world: ReturnType<typeof school>, json: string) {
  const { steps, weights } = JSON.parse(json)
  const layers = world.agents.flatMap(fish => fish.learn.weights)
  if (
    !Number.isSafeInteger(steps)
    || steps < 0
    || !Array.isArray(weights)
    || weights.length !== layers.length
    || layers.some(
      (layer, i) =>
        !Array.isArray(weights[i])
        || weights[i]!.length !== layer.length
        || weights[i]!.some((v: number) => !Number.isFinite(v) || Math.abs(v) > 1000),
    )
  ) {
    throw Error('Invalid network snapshot')
  }
  layers.forEach((layer, i) => layer.set(weights[i]!))
  return steps
}
