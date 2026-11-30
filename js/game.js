import { moveSnake, addNewSnakePart } from './snake.js'
import {
  hasEatedFruit,
  createFruit,
  createResultFruit,
  updateExtraFruits,
  resetValuesAndFruits,
  spawnCellAnim,
} from './fruit.js'
import { render } from './render.js'
import { updateValues, showGameOver } from './ui.js'

export function gameLoop(_, state, dom) {
  if (state.snake.length < 3) {
    gameOver(state, dom)
    return
  }

  const alive = moveSnake(state)
  if (!alive) {
    gameOver(state, dom)
    return
  }

  hasEatedFruit(state)

  if (
    state.values.a !== null &&
    state.values.b !== null &&
    !state.resultFruit
  ) {
    state.resultFruit = createResultFruit(state, state.values.a, state.values.b)
    state.fruit = createFruit(state, state.resultFruit.value)
  }

  updateExtraFruits(state)
  updateValues(state, dom)
}

export function startLoop(ctx, state, dom) {
  if (state.running) return
  state.running = true
  state.lastTime = performance.now()
  state.accumulator = 0
  state.rafId = requestAnimationFrame((t) => loop(t, ctx, state, dom))
}

export function stopLoop(state) {
  state.running = false
  if (state.rafId !== null) cancelAnimationFrame(state.rafId)
  state.rafId = null
}

function updateAnimations(state, delta) {
  state.shakeT = Math.max(0, state.shakeT - delta)

  if (state.growWave) {
    state.growWave.t += delta
    if (
      state.growWave.t >= state.growWave.duration &&
      state.growWave.pendingGrow
    ) {
      state.growWave.pendingGrow = false
      addNewSnakePart(state)
      const newTail = state.snake[state.snake.length - 1]
      spawnCellAnim(state, newTail, 'grow', 400)
      state.growWave = null
    }
  }

  for (let i = state.animations.length - 1; i >= 0; i--) {
    const a = state.animations[i]
    a.t += delta
    if (a.t >= a.duration) state.animations.splice(i, 1)
  }

  for (let i = state.effects.length - 1; i >= 0; i--) {
    const e = state.effects[i]
    e.t += delta
    if (e.t >= e.duration) state.effects.splice(i, 1)
  }
}

function loop(now, ctx, state, dom) {
  if (!state.running) return
  let delta = now - state.lastTime
  state.lastTime = now
  if (delta > 250) delta = 250

  updateAnimations(state, delta)

  state.accumulator += delta
  let stepped = false
  while (state.running && state.accumulator >= state.currentSpeed) {
    gameLoop(ctx, state, dom)
    state.accumulator -= state.currentSpeed
    stepped = true
  }

  if (
    stepped ||
    state.animations.length ||
    state.effects.length ||
    state.growWave !== null ||
    state.shakeT > 0
  ) {
    render(ctx, state)
  }

  if (state.running)
    state.rafId = requestAnimationFrame((t) => loop(t, ctx, state, dom))
}

function gameOver(state, dom) {
  stopLoop(state)
  showGameOver(state, dom)
}

export function resetGame(state, dom, ctx) {
  resetValuesAndFruits(state)
  state.values = { a: null, b: null }
  state.fruit = createFruit(state)
  state.resultFruit = null
  state.extraNormalFruits = []
  state.currentSpeed = 100
  state.queuedDirection = null
  state.animations = []
  state.effects = []
  state.growWave = null
  state.shakeT = 0

  dom.gameOverDisplay.classList.add('hidden')

  state.snake.length = 0
  state.snake.push({ x: 3, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 1 })
  state.direction = { x: 1, y: 0 }
  state.occupancy.fill(0)
  for (const s of state.snake) state.occupancy[s.y * state.cols + s.x] = 1

  stopLoop(state)
  startLoop(ctx, state, dom)
}
