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
  alternativeYellow: {
    head: '#f59e0b',
    body: '#fef08a',
    fruit: '#84cc16',
    text: '#1e293b',
    uiText: '#1e293b',
    stroke: '#1e293b',
    background: '#fefce8',
    surface: '#fffafa',
    surfaceText: '#1e293b',
  },
  contrast: {
    head: '#00ff00',
    body: '#008000',
    fruit: '#ff0000',
    text: '#ffffff',
    uiText: '#ffffff',
    stroke: '#ffffff',
    background: '#000000',
    surface: '#595962',
    surfaceText: '#ffffff',
  },
  monochrome: {
    head: '#072607',
    body: '#2e8b57',
    fruit: '#3da93d',
    text: '#f4fbf4',
    uiText: '#0b2e0b',
    stroke: '#f4fbf4',
    background: '#edf7ed',
    surface: '#fffafa',
    surfaceText: '#0b2e0b',
  },
  dalton: {
    head: '#0072b2',
    body: '#56b4e9',
    fruit: '#e69f00',
    text: '#000000',
    uiText: '#000000',
    stroke: '#ffffff',
    background: '#f5f5f5',
    surface: '#fffafa',
    surfaceText: '#000000',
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

export const CONFIG = {
  initialSnake: [
    { x: 3, y: 1 },
    { x: 2, y: 1 },
    { x: 1, y: 1 },
  ],
  initialDirection: { x: 1, y: 0 },
  initialSpeed: 100,
  minSpeed: 50,
  speedStep: 10,
  levelScoreStep: 10,
  maxFruits: 6,
  theme: 'classic',
}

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
