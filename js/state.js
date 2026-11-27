import { CONFIG } from './config.js'

export function createState(cols, rows) {
  return {
    cols,
    rows,
    pixel: 0,

    snake: CONFIG.initialSnake.map((s) => ({ ...s })),
    direction: { ...CONFIG.initialDirection },
    queuedDirection: null,

    fruit: null,
    resultFruit: null,
    extraNormalFruits: [],
    values: { a: null, b: null },

    currentSpeed: CONFIG.initialSpeed,
    running: false,
    rafId: null,
    lastTime: 0,
    accumulator: 0,
    tutorialActive: false,

    displayedScore: -1,
    displayedLevel: -1,
    displayedA: null,
    displayedB: null,

    occupancy: new Uint8Array(cols * rows),

    animations: [],
    effects: [],
    headPulseT: 0,
    shakeT: 0,
  }
}

export function resetState(state) {
  state.snake = CONFIG.initialSnake.map((s) => ({ ...s }))
  state.direction = { ...CONFIG.initialDirection }
  state.queuedDirection = null
  state.fruit = null
  state.resultFruit = null
  state.extraNormalFruits = []
  state.values = { a: null, b: null }
  state.currentSpeed = CONFIG.initialSpeed
  state.displayedScore = -1
  state.displayedLevel = -1
  state.occupancy.fill(0)
  state.animations = []
  state.effects = []
  state.headPulseT = 0
  state.shakeT = 0
}
