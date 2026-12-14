import {
  THEMES,
  OPERATIONS,
  CONFIG,
  setOperation,
  storeOperation,
} from './config.js'
import { getVolume, setVolume, playSound, SOUNDS } from './audio.js'

const LABELS = {
  classic: 'Clássico',
  autumn: 'Outono',
  contrast: 'Contraste',
  monochrome: 'Monocromático',
  retro: 'Retrô',
}

const SWATCH_KEYS = ['background', 'uiText', 'body', 'head', 'fruit']

function renderThemeContent(target, name) {
  const colors = THEMES[name] ?? THEMES.classic
  target.innerHTML = ''

  const label = document.createElement('span')
  label.className = 'theme-name'
  label.textContent = LABELS[name] ?? name

  const palette = document.createElement('span')
  palette.className = 'theme-palette'

  for (const key of SWATCH_KEYS) {
    const swatch = document.createElement('span')
    swatch.className = 'theme-swatch'
    swatch.style.backgroundColor = colors[key]
    palette.appendChild(swatch)
  }

  target.append(label, palette)
}

/* TEMA */
export function bindThemeSelector(container, current, onSelect) {
  if (!container) return

  const details = container.closest('details')
  const summary = document.getElementById('theme-summary')

  if (summary) renderThemeContent(summary, current)

  if (!container.dataset.bound) {
    container.innerHTML = ''

    for (const name of Object.keys(THEMES)) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'theme-option'
      btn.dataset.theme = name

      renderThemeContent(btn, name)

      btn.addEventListener('click', () => {
        container
          .querySelectorAll('.theme-option')
          .forEach((el) => el.classList.toggle('active', el === btn))
        if (summary) renderThemeContent(summary, name)
        if (details) details.open = false
        onSelect(name)
      })

      container.appendChild(btn)
    }

    container.dataset.bound = 'true'
  }

  container
    .querySelectorAll('.theme-option')
    .forEach((el) =>
      el.classList.toggle('active', el.dataset.theme === current)
    )
}

/* VOLUME */
export function bindVolumeSlider(input, valueLabel) {
  if (!input) return

  const updateLabel = (v) => {
    if (valueLabel) valueLabel.textContent = `${Math.round(v * 100)}%`
  }

  input.value = String(getVolume())
  updateLabel(getVolume())

  input.addEventListener('input', () => {
    const v = parseFloat(input.value)
    setVolume(v)
    updateLabel(v)
  })

  input.addEventListener('change', () => {
    playSound(SOUNDS.eat)
  })
}

/* SELETOR DE OPERAÇÃO */
export function bindOperationSelector(container, current, onSelect) {
  if (!container) return

  if (!container.dataset.bound) {
    container.innerHTML = ''

    for (const key of Object.keys(OPERATIONS)) {
      const op = OPERATIONS[key]
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'theme-option'
      btn.dataset.operation = op.id
      btn.textContent = `${op.symbol} · ${op.label}`

      btn.addEventListener('click', () => {
        container
          .querySelectorAll('.theme-option')
          .forEach((el) => el.classList.toggle('active', el === btn))
        onSelect(op.id)
      })

      container.appendChild(btn)
    }

    container.dataset.bound = 'true'
  }

  container
    .querySelectorAll('.theme-option')
    .forEach((el) =>
      el.classList.toggle('active', el.dataset.operation === current)
    )
}
