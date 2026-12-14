function isPrime(n) {
  if (n < 2) return false
  if (n === 2) return true
  if (n % 2 === 0) return false
  for (let i = 3; i * i <= n; i += 2) {
    if (n % i === 0) return false
  }
  return true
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

export function normalizePair(a, b) {
  if (a < b) {
    const temp = a
    a = b
    b = temp
  }
  if (b === 0) {
    b = a >= 1 ? 1 : 0
  }
  return { a, b }
}

export function getNormalValue(state, isSecond) {
  const max = getScoreLimit(state)

  if (!isSecond) {
    return Math.floor(Math.random() * max) + 1
  }

  const first = state.values.a !== null ? state.values.a : max
  if (isPrime(first)) {
    return Math.random() < 0.5 ? first : 1
  }

  const divisors = []
  for (let d = 1; d <= first; d++) {
    if (first % d === 0) divisors.push(d)
  }

  if (divisors.length > 0) {
    return divisors[Math.floor(Math.random() * divisors.length)]
  }

  return 1
}

export function computeResult(a, b) {
  if (b === 0) return 0
  return Math.floor(a / b)
}

export function getWrongCandidates(a, b, resultValue) {
  return [
    resultValue - 1,
    resultValue + 1,
    resultValue + 2,
    a > 0 && b > 0 ? Math.floor(a / (b + 1)) : resultValue + 1,
    b > 1 ? Math.floor(a / (b - 1)) : resultValue + 2,
  ]
}
