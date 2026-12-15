// snake.js
import { playSound, SOUNDS } from './audio.js'

export function getCellIndex(state, x, y) {
  return y * state.cols + x
}

function wrapCoord(value, size) {
  return ((value % size) + size) % size
}

function getTailStep(curr, prev, size) {
  const diff = curr - prev
  if (diff > 1) return -1
  if (diff < -1) return 1
  return diff
}

export function moveSnake(state) {
  const queued = state.queuedDirection
  if (queued !== null) {
    const dir = state.direction
    if (!(queued.x === -dir.x && queued.y === -dir.y)) {
      state.direction = queued
    }
    state.queuedDirection = null
  }

  const snake = state.snake
  const cols = state.cols
  const rows = state.rows
  const dir = state.direction
  const head = snake[0]

  const nx = wrapCoord(head.x + dir.x, cols)
  const ny = wrapCoord(head.y + dir.y, rows)

  const last = snake.length - 1
  const tail = snake[last]
  const isTail = nx === tail.x && ny === tail.y

  if (!isTail && state.occupancy[ny * cols + nx] === 1) {
    playSound(SOUNDS.gameOver)
    return false
  }

  const newHead = { x: nx, y: ny }
  snake.unshift(newHead)
  snake.pop()

  const occupancy = state.occupancy
  occupancy[tail.y * cols + tail.x] = 0
  occupancy[ny * cols + nx] = 1
  return true
}

export function addNewSnakePart(state) {
  const snake = state.snake
  const last = snake.length - 1
  const tail = snake[last]
  const beforeTail = snake[last - 1]
  const dx = getTailStep(tail.x, beforeTail.x, state.cols)
  const dy = getTailStep(tail.y, beforeTail.y, state.rows)
  const newTail = {
    x: wrapCoord(tail.x + dx, state.cols),
    y: wrapCoord(tail.y + dy, state.rows),
  }
  snake.push(newTail)
  state.occupancy[getCellIndex(state, newTail.x, newTail.y)] = 1
}
