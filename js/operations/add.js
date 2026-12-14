export function normalizePair(a, b) {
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
  const max = getScoreLimit(state)
  return Math.floor(Math.random() * max) + 1
}

export function computeResult(a, b) {
  return a + b
}

export function getWrongCandidates(a, b, resultValue) {
  return [
    resultValue + 1,
    resultValue + 2,
    resultValue + 3,
    resultValue - 1,
    a + b + 2,
    a + b + 5,
  ]
}
