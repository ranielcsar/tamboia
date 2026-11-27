import { CONFIG, getTheme } from './config.js'
import { getCellIndex, addNewSnakePart } from './snake.js'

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

function spawnCellAnim(state, cell, type, duration) {
  if (!cell) return
  state.animations.push({
    type,
    cell: { x: cell.x, y: cell.y },
    t: 0,
    duration,
  })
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

const NEAR = {
  minDist: 2,
  spreadX: 0.3,
  spreadY: 0.3,
}
function getNearbyPosition(state, center) {
  const rx = Math.max(1, Math.round(state.cols * NEAR.spreadX))
  const ry = Math.max(1, Math.round(state.rows * NEAR.spreadY))

  const candidates = []
  const relaxed = []

  for (let dy = -ry; dy <= ry; dy++) {
    for (let dx = -rx; dx <= rx; dx++) {
      const x = center.x + dx
      const y = center.y + dy
      if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) continue
      if (isOccupied(state, x, y)) continue

      const dist = Math.max(Math.abs(dx), Math.abs(dy))
      if (dist >= NEAR.minDist) candidates.push({ x, y })
      else if (dist >= 1) relaxed.push({ x, y })
    }
  }

  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)]
  }
  if (relaxed.length > 0) {
    return relaxed[Math.floor(Math.random() * relaxed.length)]
  }
  return getEmptyPosition(state)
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

  const pos = position || getEmptyPosition(state)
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

  while (total < target) {
    const pos = state.resultFruit
      ? getNearbyPosition(state, state.resultFruit)
      : getEmptyPosition(state)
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
    addNewSnakePart(state)
    const newTail = state.snake[state.snake.length - 1]
    spawnCellAnim(state, newTail, 'grow', FX.growDuration)
    state.headPulseT = FX.headPulseDuration
    checkSpeed(state)
  }
}
