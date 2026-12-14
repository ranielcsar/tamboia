import { CONFIG, getTheme } from './config.js'
import { getCellIndex } from './snake.js'
import { playSound, SOUNDS } from './audio.js'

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
  minDuration: 230,
  maxDuration: 470,
  perSegmentDuration: 8,
  baseAmplitude: 0.25,
  amplitudeBoost: 0.8,
  maxAmplitude: 0.5,
}

const NEAR = {
  minCenterDist: 6,
  maxCenterDist: 12,
  minFruitDist: 2,
}

const PI2 = Math.PI * 2

function spawnParticles(state, cell, color) {
  const count = FX.particleCount
  const particles = new Array(count)
  const baseDist = FX.particleDistance
  for (let i = 0; i < count; i++) {
    particles[i] = {
      angle: (PI2 * i) / count + Math.random() * 0.4,
      distance: baseDist * (0.7 + Math.random() * 0.6),
    }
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
  const len = state.snake.length
  const rawDuration = GROW_WAVE.minDuration + GROW_WAVE.perSegmentDuration * len
  const duration =
    rawDuration < GROW_WAVE.maxDuration ? rawDuration : GROW_WAVE.maxDuration
  const amplitude =
    GROW_WAVE.baseAmplitude + GROW_WAVE.amplitudeBoost / (len > 0 ? len : 1)
  state.growWave = {
    t: 0,
    duration,
    length: len,
    amplitude:
      amplitude < GROW_WAVE.maxAmplitude ? amplitude : GROW_WAVE.maxAmplitude,
    pendingGrow: true,
  }
}

function isOccupied(state, x, y) {
  if (state.occupancy[getCellIndex(state, x, y)] === 1) return true
  const fruit = state.fruit
  if (fruit && fruit.x === x && fruit.y === y) return true
  const rf = state.resultFruit
  if (rf && rf.x === x && rf.y === y) return true
  const extras = state.extraNormalFruits
  for (let i = 0; i < extras.length; i++) {
    const f = extras[i]
    if (f.x === x && f.y === y) return true
  }
  return false
}

function getManhattanDist(ax, ay, bx, by) {
  const dx = ax - bx
  const dy = ay - by
  return (dx < 0 ? -dx : dx) + (dy < 0 ? -dy : dy)
}

function isFarEnoughFromFruits(state, x, y, minDist) {
  if (minDist <= 0) return true
  const fruit = state.fruit
  if (fruit && getManhattanDist(x, y, fruit.x, fruit.y) < minDist) return false
  const rf = state.resultFruit
  if (rf && getManhattanDist(x, y, rf.x, rf.y) < minDist) return false
  const extras = state.extraNormalFruits
  for (let i = 0; i < extras.length; i++) {
    const f = extras[i]
    if (getManhattanDist(x, y, f.x, f.y) < minDist) return false
  }
  return true
}

function pickCandidate(
  state,
  center,
  minCenterDist,
  maxCenterDist,
  minFruitDist
) {
  let count = 0
  let pickedX = 0
  let pickedY = 0
  const rows = state.rows
  const cols = state.cols
  const cx = center.x
  const cy = center.y

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (isOccupied(state, x, y)) continue
      const dist = getManhattanDist(x, y, cx, cy)
      if (dist < minCenterDist || dist > maxCenterDist) continue
      if (!isFarEnoughFromFruits(state, x, y, minFruitDist)) continue

      count++
      if (Math.random() * count < 1) {
        pickedX = x
        pickedY = y
      }
    }
  }

  return count > 0 ? { x: pickedX, y: pickedY } : null
}

function getNearbyPosition(state, center) {
  if (!center) return null

  return (
    pickCandidate(
      state,
      center,
      NEAR.minCenterDist,
      NEAR.maxCenterDist,
      NEAR.minFruitDist
    ) ||
    pickCandidate(
      state,
      center,
      NEAR.minCenterDist,
      NEAR.maxCenterDist + 4,
      1
    ) ||
    pickCandidate(state, center, 4, Math.max(state.cols, state.rows), 0)
  )
}

export function getEmptyPosition(state) {
  const cols = state.cols
  const rows = state.rows
  const total = cols * rows
  const occupied =
    state.snake.length +
    state.extraNormalFruits.length +
    (state.fruit ? 1 : 0) +
    (state.resultFruit ? 1 : 0)

  if (occupied >= total) return null

  const free = total - occupied
  const maxAttempts = free < 32 ? free : 32
  for (let i = 0; i < maxAttempts; i++) {
    const x = Math.floor(Math.random() * cols)
    const y = Math.floor(Math.random() * rows)
    if (!isOccupied(state, x, y)) return { x, y }
  }

  const start = Math.floor(Math.random() * total)
  for (let i = 0; i < total; i++) {
    const index = (start + i) % total
    const x = index % cols
    const y = Math.floor(index / cols)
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
    const values = state.values
    const a = values.a
    const b = values.b

    if (a === 1 && b === 1) return null

    if (a === 0 || a === 1 || b === 0 || b === 1) {
      newValue = a === 0 || b === 0 ? 0 : 1
    } else {
      const rawCandidates = [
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
      const extras = state.extraNormalFruits
      for (let i = 0; i < extras.length; i++) {
        used.add(extras[i].value)
      }
      const fruit = state.fruit
      if (fruit) used.add(fruit.value)

      const valid = []
      const parity = value % 2
      for (let i = 0; i < rawCandidates.length; i++) {
        const c = rawCandidates[i]
        if (c >= 0 && c !== value && c % 2 === parity && !used.has(c)) {
          valid.push(c)
        }
      }

      if (valid.length > 0) {
        newValue = valid[Math.floor(Math.random() * valid.length)]
      } else {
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

  const op = state.operation || CONFIG.operation
  let result = a * b
  if (op === 'add') result = a + b
  else if (op === 'sub') result = a - b
  else if (op === 'div') result = b !== 0 ? Math.floor(a / b) : 0

  return { x: pos.x, y: pos.y, value: result }
}

export function updateExtraFruits(state) {
  const values = state.values
  const a = values.a
  const b = values.b
  const extras = state.extraNormalFruits

  if (a === null || b === null || a === 1 || b === 1) {
    extras.length = 0
    return
  }

  const target = getTargetFruitCount(state)
  let total =
    (state.fruit ? 1 : 0) + (state.resultFruit ? 1 : 0) + extras.length

  const anchor = getResultAnchor(state)
  const rf = state.resultFruit
  const refVal = rf ? rf.value : undefined

  while (total < target) {
    const pos = getNearbyPosition(state, anchor)
    if (!pos) break
    const nf = createFruit(state, refVal, pos)
    if (!nf) break
    extras.push(nf)
    total++
  }
  while (total > target && extras.length > 0) {
    extras.pop()
    total--
  }
}

function getTargetFruitCount(state) {
  const level = getLevel(state)
  if (level <= 1) return 2
  const cap = 1 + level
  return cap < CONFIG.maxFruits ? cap : CONFIG.maxFruits
}

export function getLevel(state) {
  const score = state.snake.length - 3
  const s = score > 0 ? score : 0
  return Math.floor(s / CONFIG.levelScoreStep) + 1
}

export function checkSpeed(state) {
  const level = getLevel(state)
  const speed = CONFIG.initialSpeed - (level - 1) * CONFIG.speedStep
  state.currentSpeed = speed > CONFIG.minSpeed ? speed : CONFIG.minSpeed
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

function handleNormalFruitEaten(state, eaten, fruitColor, isExtra) {
  const eatenVal = eaten.value
  spawnCellAnim(state, eaten, 'flash', FX.flashDuration)
  spawnParticles(state, eaten, fruitColor)

  const values = state.values
  const isWrong = !!(values.a && values.b && state.resultFruit)
  playSound(isWrong ? SOUNDS.wrong : SOUNDS.eat)

  if (!values.a) {
    values.a = eatenVal
    if (!isExtra) state.fruit = createFruit(state)
  } else if (!values.b) {
    values.b = eatenVal
  } else if (isWrong) {
    resetValuesAndFruits(state)
    const removed = state.snake.pop()
    if (removed) {
      state.occupancy[getCellIndex(state, removed.x, removed.y)] = 0
      spawnCellAnim(state, removed, 'shrink', FX.shrinkDuration)
      spawnParticles(state, removed, fruitColor)
      state.shakeT = FX.shakeDuration
    }
  }
  checkSpeed(state)
}

export function hasEatedFruit(state) {
  const snake = state.snake
  const fruitColor = getTheme().fruit

  const extras = state.extraNormalFruits
  for (let i = 0; i < extras.length; i++) {
    if (hasEatFruit(snake, extras[i])) {
      const eaten = extras[i]
      extras.splice(i, 1)
      handleNormalFruitEaten(state, eaten, fruitColor, true)
      return
    }
  }

  if (hasEatFruit(snake, state.fruit)) {
    const eaten = state.fruit
    handleNormalFruitEaten(state, eaten, fruitColor, false)
    return
  }

  const rf = state.resultFruit
  if (rf && hasEatFruit(snake, rf)) {
    playSound(SOUNDS.win)
    const eaten = rf
    spawnCellAnim(state, eaten, 'flash', FX.flashDuration)
    spawnParticles(state, eaten, fruitColor)
    resetValuesAndFruits(state)
    startGrowWave(state)
    checkSpeed(state)
  }
}
