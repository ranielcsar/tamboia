import { getLevel } from './fruit.js'

export function updateHUD(state, dom) {
  const score = Math.max(0, state.snake.length - 3)
  const level = getLevel(state)

  if (level !== state.displayedLevel) {
    state.displayedLevel = level
    dom.levelDisplay.innerText = `nível: ${level}`
  }
  if (score !== state.displayedScore) {
    state.displayedScore = score
    dom.scoreDisplay.innerText = `pontos: ${score}`
  }
}

export function updateValues(state, dom) {
  const { a, b } = state.values

  if (a !== state.displayedA) {
    state.displayedA = a
    dom.leftNumber.textContent = a === null ? '?' : a
    dom.leftNumber.classList.toggle('filled')
  }

  if (b !== state.displayedB) {
    state.displayedB = b
    dom.rightNumber.textContent = b === null ? '?' : b
    dom.rightNumber.classList.toggle('filled')
  }

  updateHUD(state, dom)
}

export function showGameOver(state, dom) {
  const score = Math.max(0, state.snake.length - 3)
  dom.finalScoreDisplay.innerText = `pontos: ${score}`
  dom.gameOverDisplay.classList.remove('hidden')
}
