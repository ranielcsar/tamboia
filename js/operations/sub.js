export function normalizePair(a, b) {
  if (a < b) {
    const temp = a
    a = b
    b = temp
  }
  return { a, b }
}

function getScoreLimit(state) {
  const score =
    state &&
    typeof state.displayedScore === 'number' &&
    state.displayedScore >= 0
      ? state.displayedScore
      : 0
  if (score <= 5) return 5
  return score > 99 ? 99 : score
}

export function getNormalValue(state, isSecond) {
  if (isSecond && state.values.a !== null) {
    return Math.floor(Math.random() * (state.values.a + 1))
  }
  const max = getScoreLimit(state)
  return Math.floor(Math.random() * max) + 1
}

export function computeResult(a, b) {
  return a - b
}

export function getWrongCandidates(a, b, resultValue) {
  return [resultValue - 2, resultValue - 1, resultValue + 1, resultValue + 2]
}
