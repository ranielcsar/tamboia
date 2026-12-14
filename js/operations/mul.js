export function normalizePair(a, b) {
  return { a, b }
}

export function getNormalValue(state, isSecond) {
  return Math.floor(Math.random() * 9) + 1
}

export function computeResult(a, b) {
  return a * b
}

export function getWrongCandidates(a, b, resultValue) {
  return [
    a * (b - 1),
    a * (b + 1),
    (a - 1) * b,
    (a + 1) * b,
    resultValue - 2,
    resultValue + 2,
    resultValue - 3,
    resultValue + 3,
  ]
}
