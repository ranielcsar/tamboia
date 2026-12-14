import {
  CONFIG,
  getTheme,
  THEMES,
  setTheme,
  loadStoredTheme,
  storeTheme,
  OPERATIONS,
  getOperation,
  setOperation,
  loadStoredOperation,
  storeOperation,
  hasSeenTutorial,
  markTutorialSeen,
} from './config.js'
import { createState } from './state.js'
import { bindControls } from './controls.js'
import { startLoop, resetGame, stopLoop } from './game.js'
import { updateValues } from './ui.js'
import { render } from './render.js'
import { bindScreens, showScreen } from './screens.js'
import { startTutorial } from './tutorial.js'
import { bindThemeSelector, bindVolumeSlider } from './settings.js'

function applyThemeVariables(name) {
  setTheme(name)
  const t = getTheme()
  const root = document.documentElement.style
  root.setProperty('--bg', t.background)
  root.setProperty('--head', t.head)
  root.setProperty('--body', t.body)
  root.setProperty('--text', t.text)
  root.setProperty('--ui-text', t.uiText)
  root.setProperty('--stroke', t.stroke)
  root.setProperty('--fruit', t.fruit)
  root.setProperty('--surface', t.surface)
  root.setProperty('--surface-text', t.surfaceText)
  return t
}

const initialStoredTheme = loadStoredTheme()
if (initialStoredTheme && THEMES[initialStoredTheme]) {
  applyThemeVariables(initialStoredTheme)
}
const initialStoredOperation = loadStoredOperation()
if (initialStoredOperation && OPERATIONS[initialStoredOperation]) {
  setOperation(initialStoredOperation)
}

async function waitForFonts() {
  if (!document.fonts?.ready) return
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 2000)),
    ])
  } catch {}
}

async function Game() {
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
    operationSelector: document.getElementById('operation-selector'),
    operatorSymbol: document.getElementById('calc-operator'),
  }

  let state = null
  let controlsBound = false
  let fontsReady = false

  function getPixelValue(width, height) {
    const minCellSize = 24
    const maxCellSize = 48
    const targetCells = 24

    const smallerSide = width < height ? width : height
    const rawSize = Math.floor(smallerSide / targetCells)

    if (rawSize < minCellSize) return minCellSize
    if (rawSize > maxCellSize) return maxCellSize

    return rawSize
  }

  function applyCanvasFont(pixel) {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `${pixel / 1.4}px Fredoka`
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
    applyCanvasFont(PIXEL)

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

  function applyOperation(name) {
    setOperation(name)
    storeOperation(CONFIG.operation)
    if (dom.operatorSymbol) {
      dom.operatorSymbol.innerHTML = getOperation().icon
    }
    if (state) {
      state.operation = CONFIG.operation
    }
  }

  if (dom.operatorSymbol) {
    dom.operatorSymbol.innerHTML = getOperation().icon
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
    if (state?.pixel) applyCanvasFont(state.pixel)
  }

  function applyTheme(name) {
    applyThemeVariables(name)
    storeTheme(name)
    themeIndex = Math.max(0, themeNames.indexOf(CONFIG.theme))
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

  await waitForFonts()
  fontsReady = true

  bindScreens()
  showScreen('menu')

  if (initialStoredTheme && THEMES[initialStoredTheme]) {
    applyTheme(initialStoredTheme)
    themeIndex = themeNames.indexOf(initialStoredTheme)
  } else {
    applyThemeToCanvas()
  }

  bindThemeSelector(dom.themeSelector, CONFIG.theme, applyTheme)

  document.fonts?.addEventListener?.('loadingdone', () => {
    if (!fontsReady) return
    if (state?.pixel) {
      applyCanvasFont(state.pixel)
      render(ctx, state)
    }
  })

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

  document.querySelectorAll('.about-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab

      document.querySelectorAll('.about-tab').forEach((t) => {
        t.classList.remove('active')
        t.setAttribute('aria-selected', 'false')
      })

      document.querySelectorAll('.about-panel').forEach((panel) => {
        panel.classList.remove('active')
      })

      tab.classList.add('active')
      tab.setAttribute('aria-selected', 'true')
      document
        .querySelector(`.about-panel[data-panel="${target}"]`)
        ?.classList.add('active')
    })
  })

  bindVolumeSlider(
    document.getElementById('volume-slider'),
    document.getElementById('volume-value')
  )

  const operationDialog = document.getElementById('operation-dialog')
  const confirmPlayBtn = document.getElementById('confirm-play-btn')
  const operationChoiceButtons = document.querySelectorAll('.operation-choice')
  let selectedOperation = CONFIG.operation || 'mul'
  let dialogMode = 'play'

  function syncOperationDialogSelection(opName) {
    selectedOperation = opName
    operationChoiceButtons.forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.operation === opName)
    })
  }

  const closeOperationDialog = document.getElementById('close-operation-dialog')

  closeOperationDialog.addEventListener('click', () => {
    operationDialog.close()
  })

  operationDialog.addEventListener('click', (e) => {
    if (e.target === operationDialog) {
      operationDialog.close()
    }
  })

  operationChoiceButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      syncOperationDialogSelection(btn.dataset.operation)
    })
  })

  document.getElementById('btn-start')?.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopImmediatePropagation()
    dialogMode = 'play'
    syncOperationDialogSelection(CONFIG.operation || 'mul')
    operationDialog?.showModal()
  })

  document.getElementById('btn-tutorial')?.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopImmediatePropagation()
    dialogMode = 'tutorial'
    syncOperationDialogSelection(CONFIG.operation || 'mul')
    operationDialog?.showModal()
  })

  confirmPlayBtn?.addEventListener('click', () => {
    setOperation(selectedOperation)
    storeOperation(CONFIG.operation)
    if (dom.operatorSymbol) {
      dom.operatorSymbol.innerHTML = getOperation().icon
    }
    if (state) {
      state.operation = CONFIG.operation
    }
    operationDialog?.close()
    showScreen('game')
    if (dialogMode === 'tutorial') {
      if (!state) setupCanvas()
      resetGame(state, dom, ctx)
      stopLoop(state)
      startTutorial(ctx, state, dom, () => {
        showScreen('menu')
      })
      return
    }
    if (!hasSeenTutorial()) {
      if (!state) setupCanvas()

      stopLoop(state)
      resetGame(state, dom, ctx)
      stopLoop(state)
      startTutorial(ctx, state, dom, () => {
        markTutorialSeen()
        resetGame(state, dom, ctx)
        updateValues(state, dom)
        startLoop(ctx, state, dom)
      })
    } else {
      window.dispatchEvent(new CustomEvent('game:start'))
    }
  })

  // confirmPlayBtn?.addEventListener('click', () => {
  //   setOperation(selectedOperation)
  //   storeOperation(CONFIG.operation)
  //   if (dom.operatorSymbol) {
  //     dom.operatorSymbol.innerHTML = getOperation().icon
  //   }
  //   if (state) {
  //     state.operation = CONFIG.operation
  //   }
  //   bindOperationSelector(
  //     dom.operationSelector,
  //     CONFIG.operation,
  //     applyOperation
  //   )
  //   operationDialog?.close()
  //   showScreen('game')
  //   if (!hasSeenTutorial()) {
  //     if (!state) setupCanvas()

  //     stopLoop(state)
  //     resetGame(state, dom, ctx)
  //     stopLoop(state)
  //     startTutorial(ctx, state, dom, () => {
  //       markTutorialSeen()
  //       resetGame(state, dom, ctx)
  //       updateValues(state, dom)
  //       startLoop(ctx, state, dom)
  //     })
  //   } else {
  //     window.dispatchEvent(new CustomEvent('game:start'))
  //   }
  // })
}

Game()
