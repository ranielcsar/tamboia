import {
  getTheme,
  THEMES,
  setTheme,
  loadStoredTheme,
  storeTheme,
  CONFIG,
} from './config.js'
import { createState } from './state.js'
import { bindControls } from './controls.js'
import { startLoop, resetGame, stopLoop } from './game.js'
import { updateValues } from './ui.js'
import { render } from './render.js'
import { bindScreens, showScreen } from './screens.js'
import { startTutorial } from './tutorial.js'
import { bindThemeSelector } from './settings.js'

function Game() {
  bindScreens()
  showScreen('menu')

  const main = document.querySelector('#screen-game main'),
    canvas = main.querySelector('#screen'),
    ctx = canvas.getContext('2d')

  const dom = {
    levelDisplay: document.getElementById('level-display'),
    scoreDisplay: document.getElementById('score-display'),
    calc: document.querySelector('.calc'),
    gameOverDisplay: document.getElementById('game-over'),
    finalScoreDisplay: document.getElementById('final-score'),
    restartButton: document.getElementById('restart-btn'),
    leftNumber: document.querySelector('.left-number'),
    rightNumber: document.querySelector('.right-number'),
    controlButtons: document.querySelectorAll('.ctrl-btn[data-direction]'),
    themeSelector: document.getElementById('theme-selector'),
  }

  let state = null
  let controlsBound = false

  function getPixelValue(w, h) {
    let wd = 16,
      hd = 9
    if (w > 1360) wd *= 3
    if (h > 600) hd *= 3
    return Math.min(Math.floor(w / wd), Math.floor(h / hd))
  }

  function setupCanvas() {
    const width = main.clientWidth,
      height = main.clientHeight

    const PIXEL = getPixelValue(width, height),
      COLS = Math.max(1, Math.floor(width / PIXEL)),
      ROWS = Math.max(1, Math.floor(height / PIXEL))

    canvas.width = COLS * PIXEL
    canvas.height = ROWS * PIXEL

    ctx.strokeStyle = getTheme().stroke
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `${PIXEL / 1.4}px Fredoka`

    state = createState(COLS, ROWS)
    state.pixel = PIXEL

    if (!controlsBound) {
      bindControls(state, dom.controlButtons)
      dom.restartButton.addEventListener('click', () =>
        resetGame(state, dom, ctx)
      )
      controlsBound = true
    }

    return state
  }

  window.addEventListener('game:start', () => {
    if (!state) setupCanvas()
    resetGame(state, dom, ctx)
    updateValues(state, dom)
    startLoop(ctx, state, dom)
  })

  window.addEventListener('game:tutorial', (e) => {
    if (!state) setupCanvas()

    resetGame(state, dom, ctx)
    stopLoop(state)
    startTutorial(ctx, state, dom, () => {
      if (e.detail?.fromMenu) {
        showScreen('menu')
      } else {
        resetGame(state, dom, ctx)
        updateValues(state, dom)
        startLoop(ctx, state, dom)
      }
    })
  })

  function applyThemeToCanvas() {
    const t = getTheme()
    ctx.strokeStyle = t.stroke
    ctx.fillStyle = t.text
  }

  function applyTheme(name) {
    setTheme(name)
    storeTheme(name)
    themeIndex = Math.max(0, themeNames.indexOf(CONFIG.theme))
    const t = getTheme()
    const root = document.documentElement.style
    root.setProperty('--bg', t.background)
    root.setProperty('--text', t.text)
    root.setProperty('--ui-text', t.uiText)
    root.setProperty('--stroke', t.stroke)
    root.setProperty('--fruit', t.fruit)
    root.setProperty('--surface', t.surface)
    root.setProperty('--surface-text', t.surfaceText)
    applyThemeToCanvas()
    bindThemeSelector(dom.themeSelector, CONFIG.theme, applyTheme)
    if (state) render(ctx, state)
  }

  const hamburgerBtn = document.getElementById('hamburger-btn'),
    floatingMenu = document.getElementById('floating-menu'),
    themeBtn = document.getElementById('theme-btn'),
    menuHomeBtn = document.getElementById('menu-home-btn'),
    themeNames = Object.keys(THEMES)
  let themeIndex = 0

  const storedTheme = loadStoredTheme()
  if (storedTheme && THEMES[storedTheme]) {
    applyTheme(storedTheme)
    themeIndex = themeNames.indexOf(storedTheme)
  }

  bindThemeSelector(dom.themeSelector, CONFIG.theme, applyTheme)

  function toggleMenu(force) {
    const isOpen =
      force ?? hamburgerBtn.getAttribute('aria-expanded') !== 'true'
    hamburgerBtn.setAttribute('aria-expanded', String(isOpen))
    floatingMenu.classList.toggle('hidden', !isOpen)
  }

  hamburgerBtn?.addEventListener('click', (e) => {
    e.stopPropagation()
    toggleMenu()
  })

  document.addEventListener('click', (e) => {
    if (
      !floatingMenu?.classList.contains('hidden') &&
      !e.target.closest('.menu-wrapper')
    ) {
      toggleMenu(false)
    }
  })

  themeBtn?.addEventListener('click', () => {
    themeIndex = (themeIndex + 1) % themeNames.length
    applyTheme(themeNames[themeIndex])
    bindThemeSelector(dom.themeSelector, themeNames[themeIndex], applyTheme)
    toggleMenu(false)
  })

  menuHomeBtn?.addEventListener('click', () => {
    toggleMenu(false)
    stopLoop(state)
    showScreen('menu')
  })

  window.setGameTheme = applyTheme
}

Game()
