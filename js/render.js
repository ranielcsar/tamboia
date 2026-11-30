import { getTheme } from './config.js'

const ANIM = {
  growDuration: 400,
  shrinkDuration: 400,
  headPulseDuration: 300,
  shakeDuration: 200,
  particleDuration: 450,
  particleCount: 6,
  particleSpeed: 0.004,
  particleSize: 0.18,
  shakeMagnitude: 3,
  growOvershoot: 0.18,
  shrinkUndershoot: 0.15,
  waveSpread: 3.5,
  waveAmplitude: 0.25,
}

function easeInCubic(t) {
  return t * t * t
}

function easeGrowWave(t) {
  const base = Math.sin(t * Math.PI * 0.5)
  const pulse = Math.sin(t * Math.PI) * ANIM.waveAmplitude
  return base + pulse * t
}

function buildAnimMap(animations) {
  const map = new Map()
  for (let i = 0; i < animations.length; i++) {
    const a = animations[i]
    if (a.cell) {
      map.set(`${a.cell.x},${a.cell.y}`, a)
    }
  }
  return map
}

function drawRectSegment(ctx, x, y, pixel, fill, stroke, scale, alpha) {
  const size = pixel * scale
  const offset = (pixel - size) / 2
  ctx.globalAlpha = alpha
  ctx.fillStyle = fill
  ctx.strokeStyle = stroke
  ctx.fillRect(x * pixel + offset, y * pixel + offset, size, size)
  ctx.strokeRect(x * pixel + offset, y * pixel + offset, size, size)
}

function getWaveScale(waveP, waveLength, segIndex) {
  if (waveP < 0 || waveLength <= 0) return 1
  const span = waveLength + ANIM.waveSpread
  const center = waveP * span - ANIM.waveSpread * 0.5
  const dist = Math.abs(segIndex - center)
  if (dist >= ANIM.waveSpread) return 1
  const phase = 1 - dist / ANIM.waveSpread
  return 1 + Math.sin(phase * Math.PI * 0.5) * ANIM.waveAmplitude
}

export function drawSnake(ctx, state, theme, animMap) {
  const { snake, pixel } = state
  if (snake.length === 0) return

  let waveP = -1
  let waveLength = 0
  if (state.growWave) {
    waveP = Math.min(1, state.growWave.t / state.growWave.duration)
    waveLength = state.growWave.length
  }

  let shakeX = 0
  let shakeY = 0
  if (state.shakeT > 0) {
    const p = 1 - state.shakeT / ANIM.shakeDuration
    const amp = ANIM.shakeMagnitude * (1 - p)
    shakeX = Math.sin(p * Math.PI * 8) * amp
    shakeY = Math.cos(p * Math.PI * 6) * amp * 0.5
  }

  ctx.save()
  ctx.lineWidth = 1
  ctx.translate(shakeX, shakeY)

  for (let i = snake.length - 1; i >= 0; i--) {
    const s = snake[i]
    const anim = animMap ? animMap.get(`${s.x},${s.y}`) : null

    let scale = getWaveScale(waveP, waveLength, i)
    let alpha = 1

    if (anim) {
      const p = Math.min(1, anim.t / anim.duration)
      if (anim.type === 'grow') {
        scale = easeGrowWave(p)
        alpha = Math.sin(p * Math.PI * 0.5)
      } else if (anim.type === 'shrink') {
        scale = 1 - easeInCubic(p)
        alpha = 1 - p
      }
    }

    const fill = i === 0 ? theme.head : theme.body
    drawRectSegment(ctx, s.x, s.y, pixel, fill, theme.stroke, scale, alpha)
  }

  ctx.restore()
}

export function drawFruit(ctx, state, fruit, theme, animMap) {
  if (!fruit) return
  const { pixel } = state

  const anim = animMap ? animMap.get(`${fruit.x},${fruit.y}`) : null
  let scale = 1
  let alpha = 1
  let shakeX = 0

  if (anim) {
    const p = Math.min(1, anim.t / anim.duration)
    if (anim.type === 'flash') {
      scale = 1 + Math.sin(p * Math.PI) * 0.35
      alpha = 1 - p
    } else if (anim.type === 'shake') {
      shakeX = Math.sin(p * Math.PI * 8) * pixel * 0.25
      alpha = 1 - p * 0.5
    }
  }

  const size = pixel * scale
  const offset = (pixel - size) / 2
  const bx = fruit.x * pixel + offset + shakeX
  const by = fruit.y * pixel + offset

  ctx.globalAlpha = alpha
  ctx.fillStyle = theme.fruit
  ctx.fillRect(bx, by, size, size)
  ctx.fillStyle = theme.text
  ctx.fillText(fruit.value, bx + size / 2, by + size / 2)
}

function drawParticles(ctx, state) {
  if (state.effects.length === 0) return
  const { pixel } = state
  const baseSize = pixel * ANIM.particleSize

  for (let i = 0; i < state.effects.length; i++) {
    const e = state.effects[i]
    if (e.type !== 'particles') continue
    const p = e.t / e.duration
    const alpha = 1 - p
    const cx = e.x * pixel + pixel / 2
    const cy = e.y * pixel + pixel / 2
    const size = baseSize * (1 - p * 0.5)

    ctx.globalAlpha = alpha
    ctx.fillStyle = e.color

    for (let j = 0; j < e.particles.length; j++) {
      const particle = e.particles[j]
      const dist = particle.distance * p
      const px = cx + Math.cos(particle.angle) * dist * pixel
      const py = cy + Math.sin(particle.angle) * dist * pixel
      ctx.fillRect(px - size / 2, py - size / 2, size, size)
    }
  }
}

export function render(ctx, state) {
  if (state.tutorialActive) return
  const theme = getTheme()
  const animMap =
    state.animations.length > 0 ? buildAnimMap(state.animations) : null

  ctx.save()
  ctx.strokeStyle = theme.stroke
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)

  drawSnake(ctx, state, theme, animMap)

  if (state.fruit) drawFruit(ctx, state, state.fruit, theme, animMap)
  if (state.resultFruit)
    drawFruit(ctx, state, state.resultFruit, theme, animMap)
  for (let i = 0; i < state.extraNormalFruits.length; i++) {
    drawFruit(ctx, state, state.extraNormalFruits[i], theme, animMap)
  }

  drawParticles(ctx, state)
  ctx.restore()
}
