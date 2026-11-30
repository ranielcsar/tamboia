import { CONFIG, getTheme } from './config.js'
import { getCellIndex } from './snake.js'

const FX = {
  flashDuration: 400,
  shakeDuration: 400,
  growDuration: 400,
  shrinkDuration: 400,
  headPulseDuration: 300,
  particleDuration: 450,
  particleCount: 6,
  particleDistance: 1.4,
}

const GROW_WAVE = {
  baseDuration: 120,
  perSegmentDuration: 40,
  amplitude: 0.25,
}

const NEAR = {
  minCenterDist: 6,
  maxCenterDist: 12,
  minFruitDist: 2,
}

function spawnParticles(state, cell, color) {
  const particles = []
  for (let i = 0; i < FX.particleCount; i++) {
    particles.push({
      angle: (Math.PI * 2 * i) / FX.particleCount + Math.random() * 0.4,
      distance: FX.particleDistance * (0.7 + Math.random() * 0.6),
    })
  }
  state.effects.push({
    type: 'particles',
    x: cell.x,
    y: cell.y,
    color,
    t: 0,
    duration: FX.particleDuration,
    particles,
  })
}

export function spawnCellAnim(state, cell, type, duration) {
  if (!cell) return
  state.animations.push({
    type,
    cell: { x: cell.x, y: cell.y },
    t: 0,
    duration,
  })
}

export function startGrowWave(state) {
  state.growWave = {
    t: 0,
    duration:
      GROW_WAVE.baseDuration +
      GROW_WAVE.perSegmentDuration * state.snake.length,
    length: state.snake.length,
    pendingGrow: true,
  }
}

function isOccupied(state, x, y) {
  if (state.occupancy[getCellIndex(state, x, y)] === 1) return true
  for (const f of state.extraNormalFruits)
    if (f.x === x && f.y === y) return true
  if (state.fruit && state.fruit.x === x && state.fruit.y === y) return true
  if (
    state.resultFruit &&
    state.resultFruit.x === x &&
    state.resultFruit.y === y
  )
    return true
  return false
}

function getManhattanDist(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
}

function isFarEnoughFromExistingFruits(state, x, y, minDist) {
  const fruits = [
    ...state.extraNormalFruits,
    state.fruit,
    state.resultFruit,
  ].filter(Boolean)

  return fruits.every((f) => getManhattanDist({ x, y }, f) >= minDist)
}

function collectNearbyCandidates(
  state,
  center,
  minCenterDist,
  maxCenterDist,
  minFruitDist
) {
  const candidates = []

  for (let y = 0; y < state.rows; y++) {
    for (let x = 0; x < state.cols; x++) {
      if (isOccupied(state, x, y)) continue

      const distFromCenter = getManhattanDist({ x, y }, center)
      if (distFromCenter < minCenterDist || distFromCenter > maxCenterDist)
        continue
      if (!isFarEnoughFromExistingFruits(state, x, y, minFruitDist)) continue

      candidates.push({ x, y })
    }
  }

  return candidates
}

function getNearbyPosition(state, center) {
  if (!center) return null

  const ideal = collectNearbyCandidates(
    state,
    center,
    NEAR.minCenterDist,
    NEAR.maxCenterDist,
    NEAR.minFruitDist
  )
  if (ideal.length > 0) {
    return ideal[Math.floor(Math.random() * ideal.length)]
  }

  const relaxedSpacing = collectNearbyCandidates(
    state,
    center,
    NEAR.minCenterDist,
    NEAR.maxCenterDist + 4,
    1
  )
  if (relaxedSpacing.length > 0) {
    return relaxedSpacing[Math.floor(Math.random() * relaxedSpacing.length)]
  }

  const anyNearby = collectNearbyCandidates(
    state,
    center,
    4,
    Math.max(state.cols, state.rows),
    0
  )
  if (anyNearby.length > 0) {
    return anyNearby[Math.floor(Math.random() * anyNearby.length)]
  }

  return null
}

export function getEmptyPosition(state) {
  const total = state.cols * state.rows
  const occupied =
    state.snake.length +
    state.extraNormalFruits.length +
    (state.fruit ? 1 : 0) +
    (state.resultFruit ? 1 : 0)

  if (occupied >= total) return null

  const maxAttempts = Math.min(32, total - occupied)
  for (let i = 0; i < maxAttempts; i++) {
    const x = Math.floor(Math.random() * state.cols)
    const y = Math.floor(Math.random() * state.rows)
    if (!isOccupied(state, x, y)) return { x, y }
  }

  const start = Math.floor(Math.random() * total)
  for (let i = 0; i < total; i++) {
    const index = (start + i) % total
    const x = index % state.cols
    const y = Math.floor(index / state.cols)
    if (!isOccupied(state, x, y)) return { x, y }
  }
  return null
}

function getResultAnchor(state) {
  return state.resultFruit || state.fruit || state.snake[0] || null
}

export function createFruit(state, value, position) {
  let newValue = Math.floor(Math.random() * 9) + 1

  if (value !== undefined) {
    const { a, b } = state.values

    if (a === 1 && b === 1) return null

    if (a === 0 || a === 1 || b === 0 || b === 1) {
      newValue = a === 0 || b === 0 ? 0 : 1
    } else {
      const candidates = [
        a * (b - 1),
        a * (b + 1),
        (a - 1) * b,
        (a + 1) * b,
        value - 2,
        value + 2,
        value - 4,
        value + 4,
      ]
      const used = new Set()
      for (const f of state.extraNormalFruits) used.add(f.value)
      if (state.fruit) used.add(state.fruit.value)

      let count = 0
      for (let i = 0; i < candidates.length; i++) {
        const c = candidates[i]
        if (c >= 0 && c !== value && c % 2 === value % 2 && !used.has(c)) {
          candidates[count++] = c
        }
      }
      if (count > 0) newValue = candidates[Math.floor(Math.random() * count)]
      else {
        let fallback = value + 2
        while (used.has(fallback) || fallback === value) fallback += 2
        newValue = fallback
      }
    }
  }

  const pos = position || getNearbyPosition(state, getResultAnchor(state))
  if (!pos) return null
  return { x: pos.x, y: pos.y, value: newValue }
}

export function createResultFruit(state, a, b) {
  const pos = getEmptyPosition(state)
  if (!pos) return null
  return { x: pos.x, y: pos.y, value: a * b }
}

export function updateExtraFruits(state) {
  const { a, b } = state.values
  if (a === null || b === null || a === 1 || b === 1) {
    state.extraNormalFruits = []
    return
  }

  const target = getTargetFruitCount(state)
  let total =
    (state.fruit ? 1 : 0) +
    (state.resultFruit ? 1 : 0) +
    state.extraNormalFruits.length

  const anchor = getResultAnchor(state)

  while (total < target) {
    const pos = getNearbyPosition(state, anchor)
    if (!pos) break
    const refVal = state.resultFruit ? state.resultFruit.value : undefined
    const nf = createFruit(state, refVal, pos)
    if (!nf) break
    state.extraNormalFruits.push(nf)
    total++
  }
  while (total > target && state.extraNormalFruits.length > 0) {
    state.extraNormalFruits.pop()
    total--
  }
}

function getTargetFruitCount(state) {
  const level = getLevel(state)
  if (level <= 1) return 2
  return Math.min(1 + level, CONFIG.maxFruits)
}

export function getLevel(state) {
  const score = Math.max(0, state.snake.length - 3)
  return Math.floor(score / CONFIG.levelScoreStep) + 1
}

export function checkSpeed(state) {
  const level = getLevel(state)
  state.currentSpeed = Math.max(
    CONFIG.minSpeed,
    CONFIG.initialSpeed - (level - 1) * CONFIG.speedStep
  )
}

function hasEatFruit(snake, fruit) {
  if (!fruit) return false
  const head = snake[0]
  return head.x === fruit.x && head.y === fruit.y
}

export function resetValuesAndFruits(state) {
  state.values = { a: null, b: null }
  state.extraNormalFruits = []
  state.fruit = createFruit(state)
  state.resultFruit = null
}

export function hasEatedFruit(state) {
  const snake = state.snake
  const fruitColor = getTheme().fruit

  for (let i = 0; i < state.extraNormalFruits.length; i++) {
    if (hasEatFruit(snake, state.extraNormalFruits[i])) {
      const eaten = state.extraNormalFruits[i]
      const eatenVal = eaten.value
      state.extraNormalFruits.splice(i, 1)
      spawnCellAnim(state, eaten, 'flash', FX.flashDuration)
      spawnParticles(state, eaten, fruitColor)

      if (!state.values.a) {
        state.values.a = eatenVal
      } else if (!state.values.b) {
        state.values.b = eatenVal
      } else if (state.values.a && state.values.b && state.resultFruit) {
        resetValuesAndFruits(state)
        const removed = snake.pop()
        if (removed) {
          state.occupancy[getCellIndex(state, removed.x, removed.y)] = 0
          spawnCellAnim(state, removed, 'shrink', FX.shrinkDuration)
          spawnParticles(state, removed, fruitColor)
          state.shakeT = FX.shakeDuration
        }
      }
      checkSpeed(state)
      return
    }
  }

  if (hasEatFruit(snake, state.fruit)) {
    const eaten = state.fruit
    spawnCellAnim(state, eaten, 'flash', FX.flashDuration)
    spawnParticles(state, eaten, fruitColor)

    if (!state.values.a) {
      state.values.a = state.fruit.value
      state.fruit = createFruit(state)
    } else if (!state.values.b) {
      state.values.b = state.fruit.value
    } else if (state.values.a && state.values.b && state.resultFruit) {
      resetValuesAndFruits(state)
      const removed = snake.pop()
      if (removed) {
        state.occupancy[getCellIndex(state, removed.x, removed.y)] = 0
        spawnCellAnim(state, removed, 'shrink', FX.shrinkDuration)
        spawnParticles(state, removed, fruitColor)
        state.shakeT = FX.shakeDuration
      }
    }
    checkSpeed(state)
    return
  }

  if (state.resultFruit && hasEatFruit(snake, state.resultFruit)) {
    const eaten = state.resultFruit
    spawnCellAnim(state, eaten, 'flash', FX.flashDuration)
    spawnParticles(state, eaten, fruitColor)
    resetValuesAndFruits(state)
    startGrowWave(state)
    checkSpeed(state)
  }
}
