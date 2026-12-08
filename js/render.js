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

const HALF_PI = Math.PI * 0.5

function easeInCubic(t) {
  return t * t * t
}

function easeGrowWave(t) {
  const base = Math.sin(t * HALF_PI)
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
  const offset = (pixel - size) * 0.5
  const px = x * pixel + offset
  const py = y * pixel + offset
  ctx.globalAlpha = alpha
  ctx.fillStyle = fill
  ctx.strokeStyle = stroke
  ctx.fillRect(px, py, size, size)
  ctx.strokeRect(px, py, size, size)
}

function getWaveScale(waveP, waveLength, segIndex) {
  if (waveP < 0 || waveLength <= 0) return 1
  const span = waveLength + ANIM.waveSpread
  const center = waveP * span - ANIM.waveSpread * 0.5
  const dist = Math.abs(segIndex - center)
  if (dist >= ANIM.waveSpread) return 1
  const phase = 1 - dist / ANIM.waveSpread
  return 1 + Math.sin(phase * HALF_PI) * ANIM.waveAmplitude
}

export function drawSnake(ctx, state, theme, animMap) {
  const snake = state.snake
  const len = snake.length
  if (len === 0) return

  const pixel = state.pixel
  let waveP = -1
  let waveLength = 0
  if (state.growWave) {
    waveP = state.growWave.t / state.growWave.duration
    if (waveP > 1) waveP = 1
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

  const headFill = theme.head
  const bodyFill = theme.body
  const stroke = theme.stroke

  ctx.save()
  ctx.lineWidth = 1
  ctx.translate(shakeX, shakeY)

  for (let i = len - 1; i >= 0; i--) {
    const s = snake[i]
    const anim = animMap !== null ? animMap.get(`${s.x},${s.y}`) : null

    let scale = getWaveScale(waveP, waveLength, i)
    let alpha = 1

    if (anim !== null && anim !== undefined) {
      const p = anim.t / anim.duration
      const cp = p > 1 ? 1 : p
      if (anim.type === 'grow') {
        scale = easeGrowWave(cp)
        alpha = Math.sin(cp * HALF_PI)
      } else if (anim.type === 'shrink') {
        scale = 1 - easeInCubic(cp)
        alpha = 1 - cp
      }
    }

    drawRectSegment(
      ctx,
      s.x,
      s.y,
      pixel,
      i === 0 ? headFill : bodyFill,
      stroke,
      scale,
      alpha
    )
  }

  ctx.restore()
}

export function drawFruit(ctx, state, fruit, theme, animMap) {
  if (!fruit) return
  const pixel = state.pixel

  const anim = animMap !== null ? animMap.get(`${fruit.x},${fruit.y}`) : null
  let scale = 1
  let alpha = 1
  let shakeX = 0

  if (anim !== null && anim !== undefined) {
    const p = anim.t / anim.duration
    const cp = p > 1 ? 1 : p
    if (anim.type === 'flash') {
      scale = 1 + Math.sin(cp * Math.PI) * 0.35
      alpha = 1 - cp
    } else if (anim.type === 'shake') {
      shakeX = Math.sin(cp * Math.PI * 8) * pixel * 0.25
      alpha = 1 - cp * 0.5
    }
  }

  const size = pixel * scale
  const offset = (pixel - size) * 0.5
  const bx = fruit.x * pixel + offset + shakeX
  const by = fruit.y * pixel + offset

  ctx.globalAlpha = alpha
  ctx.fillStyle = theme.fruit
  ctx.fillRect(bx, by, size, size)
  ctx.fillStyle = theme.text
  ctx.fillText(fruit.value, bx + size * 0.5, by + size * 0.5)
}

function drawParticles(ctx, state) {
  const effects = state.effects
  const elen = effects.length
  if (elen === 0) return

  const pixel = state.pixel
  const baseSize = pixel * ANIM.particleSize

  for (let i = 0; i < elen; i++) {
    const e = effects[i]
    if (e.type !== 'particles') continue
    const p = e.t / e.duration
    const alpha = 1 - p
    const cx = e.x * pixel + pixel * 0.5
    const cy = e.y * pixel + pixel * 0.5
    const size = baseSize * (1 - p * 0.5)
    const half = size * 0.5
    const particles = e.particles
    const plen = particles.length

    ctx.globalAlpha = alpha
    ctx.fillStyle = e.color

    for (let j = 0; j < plen; j++) {
      const particle = particles[j]
      const dist = particle.distance * p * pixel
      const angle = particle.angle
      const px = cx + Math.cos(angle) * dist
      const py = cy + Math.sin(angle) * dist
      ctx.fillRect(px - half, py - half, size, size)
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

  const extras = state.extraNormalFruits
  const xlen = extras.length
  for (let i = 0; i < xlen; i++) {
    drawFruit(ctx, state, extras[i], theme, animMap)
  }

  drawParticles(ctx, state)
  ctx.restore()
}
