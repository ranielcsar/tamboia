export const SOUNDS = {
  eat: '../assets/sfx/882269__qvantor__cartoon-bubble-pop.wav',
  wrong: '../assets/sfx/517664__devern__8-bit-cannon.wav',
  win: '../assets/sfx/floraphonic-multi-pop-6-188170.mp3',
  gameOver: '../assets/sfx/517664__devern__8-bit-cannon.wav',
}

const AUDIO_CACHE = {}

export function playSound(src) {
  if (!AUDIO_CACHE[src]) {
    const audio = new Audio(src)
    audio.preload = 'auto'
    AUDIO_CACHE[src] = audio
  }
  const audio = AUDIO_CACHE[src]
  audio.currentTime = 0
  audio.play().catch(() => {})
}
