import { playSound, SOUNDS } from './audio.js'

export function getCellIndex(state, x, y) {
  return y * state.cols + x
}

export function updateSnakeOccupancy(state) {
  const occupancy = state.occupancy
  const snake = state.snake
  const cols = state.cols
  occupancy.fill(0)
  for (let i = 0; i < snake.length; i++) {
    const seg = snake[i]
    occupancy[seg.y * cols + seg.x] = 1
  }
}

export function checkSelfCollision(state, head) {
  return state.occupancy[head.y * state.cols + head.x] === 1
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

  let nx = head.x + dir.x
  let ny = head.y + dir.y

  if (nx < 0) nx = cols - 1
  else if (nx >= cols) nx = 0
  if (ny < 0) ny = rows - 1
  else if (ny >= rows) ny = 0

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
  const newTail = {
    x: tail.x + (tail.x - beforeTail.x),
    y: tail.y + (tail.y - beforeTail.y),
  }
  snake.push(newTail)
  state.occupancy[newTail.y * state.cols + newTail.x] = 1
}
