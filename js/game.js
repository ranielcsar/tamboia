// game.js
import { CONFIG } from './config.js'
import { moveSnake, addNewSnakePart, getCellIndex } from './snake.js'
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

const FX_GROW_DURATION = 600
const MAX_FRAME_DELTA = 250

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
  updateValues(state, dom)

  const values = state.values
  const a = values.a
  const b = values.b

  if (a !== null && b !== null && !state.resultFruit) {
    const rf = createResultFruit(state, a, b)
    state.resultFruit = rf
    state.fruit = rf ? createFruit(state, rf.value) : null
  }

  updateExtraFruits(state)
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
  state.shakeT = state.shakeT > delta ? state.shakeT - delta : 0

  const gw = state.growWave
  if (gw !== null) {
    gw.t += delta
    if (gw.t >= gw.duration && gw.pendingGrow) {
      gw.pendingGrow = false
      addNewSnakePart(state)
      const snake = state.snake
      const newTail = snake[snake.length - 1]
      spawnCellAnim(state, newTail, 'grow', FX_GROW_DURATION)
      state.growWave = null
    }
  }

  const anims = state.animations
  for (let i = anims.length - 1; i >= 0; i--) {
    const a = anims[i]
    a.t += delta
    if (a.t >= a.duration) anims.splice(i, 1)
  }

  const effects = state.effects
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i]
    e.t += delta
    if (e.t >= e.duration) effects.splice(i, 1)
  }
}

function loop(now, ctx, state, dom) {
  if (!state.running) return
  let delta = now - state.lastTime
  state.lastTime = now
  if (delta > MAX_FRAME_DELTA) delta = MAX_FRAME_DELTA

  updateAnimations(state, delta)

  const speed = state.currentSpeed
  state.accumulator += delta
  let stepped = false
  while (state.running && state.accumulator >= speed) {
    gameLoop(ctx, state, dom)
    state.accumulator -= speed
    stepped = true
  }

  if (
    stepped ||
    state.animations.length > 0 ||
    state.effects.length > 0 ||
    state.growWave !== null ||
    state.shakeT > 0
  ) {
    render(ctx, state)
  }

  if (state.running) {
    state.rafId = requestAnimationFrame((t) => loop(t, ctx, state, dom))
  }
}

function gameOver(state, dom) {
  stopLoop(state)
  showGameOver(state, dom)
}

export function resetGame(state, dom, ctx) {
  stopLoop(state)

  const snake = state.snake
  const occupancy = state.occupancy
  const initial = CONFIG.initialSnake
  const initialLen = initial.length

  snake.length = 0
  occupancy.fill(0)
  for (let i = 0; i < initialLen; i++) {
    const seg = initial[i]
    snake.push({ x: seg.x, y: seg.y })
    occupancy[getCellIndex(state, seg.x, seg.y)] = 1
  }

  state.direction = {
    x: CONFIG.initialDirection.x,
    y: CONFIG.initialDirection.y,
  }
  state.queuedDirection = null
  state.currentSpeed = CONFIG.initialSpeed
  state.animations.length = 0
  state.effects.length = 0
  state.growWave = null
  state.shakeT = 0

  resetValuesAndFruits(state)
  dom.gameOverDisplay.classList.add('hidden')

  startLoop(ctx, state, dom)
}
