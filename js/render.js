import { getTheme } from './config.js'

const ANIMATION = {
  growDuration: 400,
  shrinkDuration: 400,
  headPulseDuration: 300,
  shakeDuration: 200,
  particleDuration: 450,
  particleCount: 8,
  particleSpeed: 0.004,
  particleSize: 0.18,
  shakeMagnitude: 3,
  growOvershoot: 0.18,
  shrinkUndershoot: 0.15,
  waveSpread: 3.5,
  waveAmplitude: 0.25,
}

const HALF_PI = Math.PI * 0.5

function easeInCubic(progress) {
  return progress * progress * progress
}

function easeGrowWave(progress) {
  const baseCurve = Math.sin(progress * HALF_PI),
    pulseCurve = Math.sin(progress * Math.PI) * ANIMATION.waveAmplitude
  return baseCurve + pulseCurve * progress
}

function buildAnimationMap(animations) {
  const animationMap = new Map()
  for (
    let animationIndex = 0;
    animationIndex < animations.length;
    animationIndex++
  ) {
    const animation = animations[animationIndex]
    if (animation.cell) {
      animationMap.set(`${animation.cell.x},${animation.cell.y}`, animation)
    }
  }
  return animationMap
}

function drawRectSegment(
  context,
  cellX,
  cellY,
  pixelSize,
  fillColor,
  strokeColor,
  scale,
  alpha
) {
  const scaledSize = pixelSize * scale,
    centeringOffset = (pixelSize - scaledSize) * 0.5,
    screenX = cellX * pixelSize + centeringOffset,
    screenY = cellY * pixelSize + centeringOffset
  context.globalAlpha = alpha
  context.fillStyle = fillColor
  context.strokeStyle = strokeColor
  context.fillRect(screenX, screenY, scaledSize, scaledSize)
  context.strokeRect(screenX, screenY, scaledSize, scaledSize)
}

function getWaveScale(waveProgress, waveLength, waveAmplitude, segmentIndex) {
  if (waveProgress < 0 || waveLength <= 0) return 1
  const waveSpan = waveLength + ANIMATION.waveSpread,
    waveCenter = waveProgress * waveSpan - ANIMATION.waveSpread * 0.5,
    distanceFromCenter = Math.abs(segmentIndex - waveCenter)
  if (distanceFromCenter >= ANIMATION.waveSpread) return 1
  const proximityPhase = 1 - distanceFromCenter / ANIMATION.waveSpread
  return 1 + Math.sin(proximityPhase * HALF_PI) * waveAmplitude
}

export function drawSnake(context, state, theme, animationMap) {
  const snake = state.snake,
    snakeLength = snake.length
  if (snakeLength === 0) return

  const pixelSize = state.pixel
  let waveProgress = -1,
    waveLength = 0,
    waveAmplitude = 0
  if (state.growWave) {
    waveProgress = state.growWave.t / state.growWave.duration
    if (waveProgress > 1) waveProgress = 1
    waveLength = state.growWave.length
    waveAmplitude = state.growWave.amplitude
  }

  let shakeOffsetX = 0,
    shakeOffsetY = 0
  if (state.shakeT > 0) {
    const shakeProgress = 1 - state.shakeT / ANIMATION.shakeDuration,
      shakeAmplitude = ANIMATION.shakeMagnitude * (1 - shakeProgress)
    shakeOffsetX = Math.sin(shakeProgress * Math.PI * 8) * shakeAmplitude
    shakeOffsetY = Math.cos(shakeProgress * Math.PI * 6) * shakeAmplitude * 0.5
  }

  const headFillColor = theme.head,
    bodyFillColor = theme.body,
    strokeColor = theme.stroke

  context.save()
  context.lineWidth = 1
  context.translate(shakeOffsetX, shakeOffsetY)

  for (let segmentIndex = snakeLength - 1; segmentIndex >= 0; segmentIndex--) {
    const segment = snake[segmentIndex],
      animation =
        animationMap !== null
          ? animationMap.get(`${segment.x},${segment.y}`)
          : null

    let segmentScale = getWaveScale(
        waveProgress,
        waveLength,
        waveAmplitude,
        segmentIndex
      ),
      segmentAlpha = 1

    if (animation !== null && animation !== undefined) {
      const rawProgress = animation.t / animation.duration,
        clampedProgress = rawProgress > 1 ? 1 : rawProgress
      if (animation.type === 'grow') {
        segmentScale = easeGrowWave(clampedProgress)
        segmentAlpha = Math.sin(clampedProgress * HALF_PI)
      } else if (animation.type === 'shrink') {
        segmentScale = 1 - easeInCubic(clampedProgress)
        segmentAlpha = 1 - clampedProgress
      }
    }

    drawRectSegment(
      context,
      segment.x,
      segment.y,
      pixelSize,
      segmentIndex === 0 ? headFillColor : bodyFillColor,
      strokeColor,
      segmentScale,
      segmentAlpha
    )
  }

  context.restore()
}

export function drawFruit(context, state, fruit, theme, animationMap) {
  if (!fruit) return
  const pixelSize = state.pixel

  const animation =
    animationMap !== null ? animationMap.get(`${fruit.x},${fruit.y}`) : null
  let fruitScale = 1,
    fruitAlpha = 1,
    fruitShakeX = 0

  if (animation !== null && animation !== undefined) {
    const rawProgress = animation.t / animation.duration,
      clampedProgress = rawProgress > 1 ? 1 : rawProgress
    if (animation.type === 'flash') {
      fruitScale = 1 + Math.sin(clampedProgress * Math.PI) * 0.35
      fruitAlpha = 1 - clampedProgress
    } else if (animation.type === 'shake') {
      fruitShakeX = Math.sin(clampedProgress * Math.PI * 8) * pixelSize * 0.25
      fruitAlpha = 1 - clampedProgress * 0.5
    }
  }

  const scaledSize = pixelSize * fruitScale,
    centeringOffset = (pixelSize - scaledSize) * 0.5,
    fruitX = fruit.x * pixelSize + centeringOffset + fruitShakeX,
    fruitY = fruit.y * pixelSize + centeringOffset

  context.globalAlpha = fruitAlpha
  context.fillStyle = theme.fruit
  context.fillRect(fruitX, fruitY, scaledSize, scaledSize)
  context.fillStyle = theme.text
  context.fillText(
    fruit.value,
    fruitX + scaledSize * 0.5,
    fruitY + scaledSize * 0.5
  )
}

function drawParticles(context, state) {
  const effects = state.effects,
    effectsLength = effects.length
  if (effectsLength === 0) return

  const pixelSize = state.pixel,
    baseParticleSize = pixelSize * ANIMATION.particleSize

  for (let effectIndex = 0; effectIndex < effectsLength; effectIndex++) {
    const effect = effects[effectIndex]
    if (effect.type !== 'particles') continue
    const effectProgress = effect.t / effect.duration,
      effectAlpha = 1 - effectProgress,
      effectCenterX = effect.x * pixelSize + pixelSize * 0.5,
      effectCenterY = effect.y * pixelSize + pixelSize * 0.5,
      particleSize = baseParticleSize * (1 - effectProgress * 0.5),
      particleHalf = particleSize * 0.5,
      particles = effect.particles,
      particlesLength = particles.length

    context.globalAlpha = effectAlpha
    context.fillStyle = effect.color

    for (
      let particleIndex = 0;
      particleIndex < particlesLength;
      particleIndex++
    ) {
      const particle = particles[particleIndex],
        particleDistance = particle.distance * effectProgress * pixelSize,
        particleAngle = particle.angle,
        particleX = effectCenterX + Math.cos(particleAngle) * particleDistance,
        particleY = effectCenterY + Math.sin(particleAngle) * particleDistance
      context.fillRect(
        particleX - particleHalf,
        particleY - particleHalf,
        particleSize,
        particleSize
      )
    }
  }
}

export function render(context, state) {
  if (state.tutorialActive) return
  const theme = getTheme(),
    animationMap =
      state.animations.length > 0 ? buildAnimationMap(state.animations) : null

  context.save()
  context.strokeStyle = theme.stroke
  context.clearRect(0, 0, context.canvas.width, context.canvas.height)

  drawSnake(context, state, theme, animationMap)

  if (state.fruit) drawFruit(context, state, state.fruit, theme, animationMap)
  if (state.resultFruit)
    drawFruit(context, state, state.resultFruit, theme, animationMap)

  const extraFruits = state.extraNormalFruits,
    extraFruitsLength = extraFruits.length
  for (
    let extraFruitIndex = 0;
    extraFruitIndex < extraFruitsLength;
    extraFruitIndex++
  ) {
    drawFruit(context, state, extraFruits[extraFruitIndex], theme, animationMap)
  }

  drawParticles(context, state)
  context.restore()
}
