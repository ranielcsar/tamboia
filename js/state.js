import { CONFIG } from './config.js'

export function createState(cols, rows) {
  return {
    cols,
    rows,
    pixel: 0,

    snake: CONFIG.initialSnake.map((s) => ({ ...s })),
    direction: { ...CONFIG.initialDirection },
    queuedDirection: null,

    operation: CONFIG.operation,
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
    growWave: null,
    shakeT: 0,
  }
}
