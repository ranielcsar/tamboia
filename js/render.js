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
}

function easeInCubic(t) {
  return t * t * t
}

function easeOutBack(t, overshoot = ANIM.growOvershoot) {
  const c = overshoot * 1.70158
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2)
}

function findAnimForCell(state, cell) {
  if (!cell) return null
  for (const a of state.animations) {
    if (a.cell && a.cell.x === cell.x && a.cell.y === cell.y) return a
  }
  return null
}

function drawCellRect(ctx, x, y, pixel, theme, scale = 1, alpha = 1) {
  const size = pixel * scale
  const offset = (pixel - size) / 2
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.lineWidth = 1
  ctx.strokeStyle = theme.stroke
  ctx.fillStyle = theme.body
  ctx.fillRect(x * pixel + offset, y * pixel + offset, size, size)
  ctx.strokeRect(x * pixel + offset, y * pixel + offset, size, size)
  ctx.restore()
}

export function drawSnake(ctx, state, theme) {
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
  ctx.translate(shakeX, shakeY)

  for (let i = snake.length - 1; i >= 0; i--) {
    const s = snake[i]
    const anim = findAnimForCell(state, s)

    let scale = 1
    let alpha = 1

    if (waveP >= 0 && waveLength > 0) {
      const segPhase = Math.max(0, Math.min(1, waveP * (waveLength + 1) - i))
      scale *= 1 + Math.sin(segPhase * Math.PI) * 0.25
    }

    if (anim) {
      const p = Math.min(1, anim.t / anim.duration)
      if (anim.type === 'grow') {
        scale = easeOutBack(p)
      } else if (anim.type === 'shrink') {
        scale = 1 - easeInCubic(p)
        alpha = 1 - p
      }
    }

    if (i === 0) {
      ctx.save()
      ctx.fillStyle = theme.head
      ctx.strokeStyle = theme.stroke
      ctx.lineWidth = 1
      ctx.globalAlpha = alpha

      const size = pixel * scale
      const offset = (pixel - size) / 2
      ctx.fillRect(s.x * pixel + offset, s.y * pixel + offset, size, size)
      ctx.strokeRect(s.x * pixel + offset, s.y * pixel + offset, size, size)
      ctx.restore()
    } else {
      drawCellRect(ctx, s.x, s.y, pixel, theme, scale, alpha)
    }
  }

  ctx.restore()
}

export function drawFruit(ctx, state, fruit, theme) {
  if (!fruit) return
  const { pixel } = state

  const anim = findAnimForCell(state, fruit)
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

  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = theme.fruit
  ctx.fillRect(bx, by, size, size)
  ctx.fillStyle = theme.text
  ctx.fillText(fruit.value, bx + size / 2, by + size / 2)
  ctx.restore()
}

function drawParticles(ctx, state, theme) {
  if (state.effects.length === 0) return
  const { pixel } = state

  ctx.save()
  for (const e of state.effects) {
    if (e.type !== 'particles') continue
    const p = e.t / e.duration
    const alpha = 1 - p
    const cx = e.x * pixel + pixel / 2
    const cy = e.y * pixel + pixel / 2
    const baseSize = pixel * ANIM.particleSize

    for (const particle of e.particles) {
      const dist = particle.distance * p
      const px = cx + Math.cos(particle.angle) * dist * pixel
      const py = cy + Math.sin(particle.angle) * dist * pixel
      const size = baseSize * (1 - p * 0.5)

      ctx.globalAlpha = alpha
      ctx.fillStyle = e.color
      ctx.fillRect(px - size / 2, py - size / 2, size, size)
    }
  }
  ctx.restore()
}

export function render(ctx, state) {
  if (state.tutorialActive) return
  const theme = getTheme()
  ctx.strokeStyle = theme.stroke
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  drawSnake(ctx, state, theme)
  if (state.fruit) drawFruit(ctx, state, state.fruit, theme)
  if (state.resultFruit) drawFruit(ctx, state, state.resultFruit, theme)
  for (const f of state.extraNormalFruits) drawFruit(ctx, state, f, theme)
  drawParticles(ctx, state, theme)
}
