// screens.js
import { hasSeenTutorial } from './config.js'

const SCREENS = ['menu', 'settings', 'about', 'game']

function updateTutorialButtonVisibility() {
  const btnTutorial = document.getElementById('btn-tutorial')
  if (btnTutorial) {
    btnTutorial.classList.toggle('hidden', !hasSeenTutorial())
  }
}

export function showScreen(name) {
  if (!SCREENS.includes(name)) return
  if (name === 'menu') {
    updateTutorialButtonVisibility()
  }
  for (const s of SCREENS) {
    const el = document.getElementById(`screen-${s}`)
    if (!el) continue
    el.classList.toggle('hidden', s !== name)
  }
}

export function bindScreens() {
  updateTutorialButtonVisibility()

  document.getElementById('btn-settings')?.addEventListener('click', () => {
    showScreen('settings')
  })

  document.getElementById('btn-about')?.addEventListener('click', () => {
    showScreen('about')
  })

  document.querySelectorAll('[data-back]').forEach((btn) => {
    btn.addEventListener('click', () => showScreen('menu'))
  })

  document.getElementById('menu-btn')?.addEventListener('click', () => {
    showScreen('menu')
  })
}
