export const THEMES = {
  classic: {
    head: 'darkgreen',
    body: 'seagreen',
    fruit: '#c33',
    text: '#ffffff',
    uiText: '#161619',
    stroke: 'snow',
    background: 'khaki',
    surface: '#fffafa',
    surfaceText: '#161619',
  },
  manjericao: {
    head: '#224426',
    body: '#428a4a',
    fruit: '#a97a3d',
    text: '#f4fbf4',
    uiText: '#112213',
    stroke: '#f4fbf4',
    background: '#fdf0e1',
    surface: '#fffafa',
    surfaceText: '#112213',
  },
  autumn: {
    head: '#7f1d1d',
    body: '#ea580c',
    fruit: '#65a30d',
    text: '#fffbeb',
    uiText: '#451a03',
    stroke: '#fffbeb',
    background: '#fde68a',
    surface: '#fffbeb',
    surfaceText: '#451a03',
  },
  retro: {
    head: '#0f380f',
    body: '#54670d',
    fruit: '#e0a800',
    text: '#e0f8d0',
    uiText: '#0f380f',
    stroke: '#9bbc0f',
    background: '#8bac0f',
    surface: '#e0f8d0',
    surfaceText: '#0f380f',
  },
}

export const OPERATIONS = {
  mul: {
    id: 'mul',
    symbol: 'x',
    label: 'Multiplicação',
    icon: `<svg class="op-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 11l10 10M21 11L11 21" /></svg>`,
  },
  add: {
    id: 'add',
    symbol: '+',
    label: 'Adição',
    icon: `<svg class="op-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 10v12M10 16h12" /></svg>`,
  },
  div: {
    id: 'div',
    symbol: '÷',
    label: 'Divisão',
    icon: `<svg class="op-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 16h12" /><circle cx="16" cy="11" r="1.4" fill="currentColor" stroke="none" /><circle cx="16" cy="21" r="1.4" fill="currentColor" stroke="none" /></svg>`,
  },
  sub: {
    id: 'sub',
    symbol: '-',
    label: 'Subtração',
    icon: `<svg class="op-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 16h12" /></svg>`,
  },
}

export const CONFIG = {
  initialSnake: [
    { x: 3, y: 1 },
    { x: 2, y: 1 },
    { x: 1, y: 1 },
  ],
  initialDirection: { x: 1, y: 0 },
  initialSpeed: 200, // ms
  minSpeed: 100,
  speedStep: 10,
  levelScoreStep: 10,
  maxFruits: 6,
  theme: 'classic',
  operation: 'mul',
}

/* OPERAÇÃO */
const OPERATION_STORAGE_KEY = 'tamboia:operation'

export function getOperation() {
  return OPERATIONS[CONFIG.operation] ?? OPERATIONS.mul
}

export function setOperation(name) {
  if (OPERATIONS[name]) CONFIG.operation = name
}

export function loadStoredOperation() {
  try {
    return localStorage.getItem(OPERATION_STORAGE_KEY)
  } catch {
    return null
  }
}

export function storeOperation(name) {
  try {
    localStorage.setItem(OPERATION_STORAGE_KEY, name)
  } catch {}
}

export function getOperationSymbol() {
  return (OPERATIONS[CONFIG.operation] ?? OPERATIONS.mul).symbol
}

export function getOperationExpression(a, b, result) {
  const sym = getOperationSymbol()
  return `${a} ${sym} ${b} = ${result}`
}

/* TEMAS */
const THEME_STORAGE_KEY = 'tamboia:theme'

export function getTheme() {
  return THEMES[CONFIG.theme] ?? THEMES.classic
}

export function setTheme(name) {
  if (THEMES[name]) CONFIG.theme = name
}

export function loadStoredTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY)
  } catch {
    return null
  }
}

export function storeTheme(name) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, name)
  } catch {}
}

/* LAYOUT E ORIENTAÇÃO */
export function getLayoutAxis() {
  const portrait =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(orientation: portrait)').matches
  return portrait ? 'y' : 'x'
}

export function isPortraitLayout() {
  return getLayoutAxis() === 'y'
}

export function onOrientationChange(callback) {
  if (typeof window === 'undefined' || !window.matchMedia) return function () {}
  const mql = window.matchMedia('(orientation: portrait)')
  function handler() {
    callback(mql.matches ? 'y' : 'x')
  }
  mql.addEventListener?.('change', handler)
  return function () {
    mql.removeEventListener?.('change', handler)
  }
}

/* TUTORIAL */
export const TUTORIAL_SCENARIO = {
  mul: { a: 3, b: 4, correct: 12, wrong: 14 },
  add: { a: 3, b: 4, correct: 7, wrong: 9 },
  div: { a: 12, b: 3, correct: 4, wrong: 5 },
  sub: { a: 9, b: 4, correct: 5, wrong: 6 },
}

export function getTutorialScenario() {
  return TUTORIAL_SCENARIO[CONFIG.operation] ?? TUTORIAL_SCENARIO.mul
}

const TUTORIAL_SEEN_KEY = 'tamboia:tutorialSeen'

export function hasSeenTutorial() {
  try {
    return localStorage.getItem(TUTORIAL_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function markTutorialSeen() {
  try {
    localStorage.setItem(TUTORIAL_SEEN_KEY, '1')
  } catch {}
}
