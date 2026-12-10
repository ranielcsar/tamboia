export const SOUNDS = {
  eat: './assets/sfx/882269__qvantor__cartoon-bubble-pop.wav',
  wrong: './assets/sfx/517664__devern__8-bit-cannon.wav',
  win: './assets/sfx/floraphonic-multi-pop-6-188170.mp3',
  gameOver: './assets/sfx/517664__devern__8-bit-cannon.wav',
}

const STORAGE_KEY = 'tamboia:volume'
const AUDIO_CACHE = {}
let unlocked = false

function loadVolume() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return 1
    const v = parseFloat(raw)
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1
  } catch {
    return 1
  }
}

let currentVolume = loadVolume()

export function getVolume() {
  return currentVolume
}

export function setVolume(v) {
  currentVolume = Math.min(1, Math.max(0, v))
  try {
    localStorage.setItem(STORAGE_KEY, String(currentVolume))
  } catch {}
  for (const audio of Object.values(AUDIO_CACHE)) {
    audio.volume = currentVolume
  }
}

export function playSound(src) {
  if (!AUDIO_CACHE[src]) {
    const audio = new Audio(src)
    audio.preload = 'auto'
    audio.volume = currentVolume
    AUDIO_CACHE[src] = audio
  }
  const audio = AUDIO_CACHE[src]
  audio.volume = currentVolume
  audio.currentTime = 0
  audio.play().catch(() => {})
}

export function unlockAudio() {
  if (unlocked) return
  unlocked = true

  const primer = new Audio(SOUNDS.eat)
  primer.muted = true
  primer
    .play()
    .then(() => {
      primer.pause()
      primer.currentTime = 0
      Object.values(SOUNDS).forEach((src) => {
        if (!AUDIO_CACHE[src]) {
          const a = new Audio(src)
          a.preload = 'auto'
          a.volume = currentVolume
          AUDIO_CACHE[src] = a
        }
      })
    })
    .catch(() => {})
}

document.addEventListener('touchend', unlockAudio, { once: true })
document.addEventListener('pointerdown', unlockAudio, { once: true })
