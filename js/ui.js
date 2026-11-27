import { getLevel } from './fruit.js'

function triggerPop(el) {
  el.classList.remove('filled')
  void el.offsetWidth
  el.classList.add('filled')
}

function triggerAnim(el, className) {
  el.classList.remove('anim-gain', 'anim-loss', 'anim-level')
  void el.offsetWidth
  if (className) el.classList.add(className)
}

export function updateHUD(state, dom) {
  const score = Math.max(0, state.snake.length - 3)
  const level = getLevel(state)

  if (level !== state.displayedLevel) {
    state.displayedLevel = level
    dom.levelDisplay.innerText = `nível: ${level}`
    triggerAnim(dom.levelDisplay, 'anim-level')
  }

  if (score !== state.displayedScore) {
    const prevScore = state.displayedScore ?? 0
    state.displayedScore = score
    dom.scoreDisplay.innerText = `pontos: ${score}`
    if (score > prevScore) triggerAnim(dom.scoreDisplay, 'anim-gain')
    else if (score < prevScore) triggerAnim(dom.scoreDisplay, 'anim-loss')
  }
}

export function updateValues(state, dom) {
  const { a, b } = state.values

  if (a !== state.displayedA) {
    state.displayedA = a
    dom.leftNumber.textContent = a === null ? '?' : a
    dom.leftNumber.classList.toggle('empty', a === null)
    triggerPop(dom.leftNumber)
  }

  if (b !== state.displayedB) {
    state.displayedB = b
    dom.rightNumber.textContent = b === null ? '?' : b
    dom.rightNumber.classList.toggle('empty', b === null)
    triggerPop(dom.rightNumber)
  }

  updateHUD(state, dom)
}

export function showGameOver(state, dom) {
  const score = Math.max(0, state.snake.length - 3)
  dom.finalScoreDisplay.innerText = `pontos: ${score}`
  dom.gameOverDisplay.classList.remove('hidden')
}
