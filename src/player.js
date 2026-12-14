/**
 * Pebble's state machine: ground, air, and roll (the belly slide).
 * Charge-dash is intentionally a stub until a later slice.
 */

import { resolvePhysics } from './config.js'
import {
  angleAt,
  clamp,
  launchVelocity,
  sampleGround,
  shouldLoseGrip,
  sinkingSpeed,
  speedAlongGround,
  stepAir,
  updateGroundSpeed,
} from './physics.js'

export function createPlayer(level, cfg) {
  const c = resolvePhysics(cfg)
  const x = level.startX
  const y = sampleGround(level.ground, x)
  const angle = angleAt(level.ground, x, c.sensorSpacing)
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    groundSpeed: 0,
    angle,
    // 'ground' | 'air' | 'roll'
    state: 'ground',
    facing: 1,
    canCutJump: false,
    unstick: 0,
    // True while a lost grip is sliding him along the ice, still in the air state.
    sliding: false,
    dashCharge: 0,
    teleported: false,
  }
}

/**
 * Later slice: holding the belly slide will fill a dash.
 * Returns the charge, which is always empty for now.
 */
export function chargeDash() {
  return 0
}

export function stepPlayer(player, level, input, dt, cfg) {
  const c = resolvePhysics(cfg)
  const pressed = input.consumeJump()

  if (player.state !== 'air' && pressed) {
    const launched = launchVelocity(player.groundSpeed, player.angle, c.jumpSpeed)
    player.vx = launched.vx
    player.vy = launched.vy
    player.state = 'air'
    player.sliding = false
    player.canCutJump = true
    player.unstick = 0
  }

  if (player.state === 'air') {
    stepAirborne(player, level, input, dt, c)
  } else {
    if (player.state === 'ground') {
      if (input.rollHeld && Math.abs(player.groundSpeed) >= c.rollEnterSpeed) {
        player.state = 'roll'
      }
    } else if (!input.rollHeld || Math.abs(player.groundSpeed) < c.rollExitSpeed) {
      player.state = 'ground'
    }
    stepOnGround(player, level, input, dt, c)
  }

  if (Math.abs(input.axis) > c.inputDeadzone) {
    player.facing = Math.sign(input.axis)
  } else if (player.state !== 'air' && Math.abs(player.groundSpeed) > 40) {
    player.facing = Math.sign(player.groundSpeed)
  }

  if (player.state === 'roll') {
    player.dashCharge = chargeDash()
  } else {
    player.dashCharge = 0
  }

  if (player.y > level.maxY + c.fallRescue) {
    const fresh = createPlayer(level, c)
    Object.assign(player, fresh)
    player.teleported = true
  }
}

function stepAirborne(player, level, input, dt, cfg) {
  if (player.vy >= 0) player.canCutJump = false
  else if (player.canCutJump && !input.jumpHeld) {
    player.vy *= cfg.jumpCutMultiplier
    player.canCutJump = false
  }

  if (player.unstick > 0) player.unstick -= dt

  // Still on the ice (a slip, or the frame before a landing). Slide on it
  // instead of falling through. A real jump is moving strongly outward and
  // is left to the ballistic path below.
  if (stickIfClose(player, level, dt, cfg)) return

  const next = stepAir(player.vx, player.vy, input.axis, dt, cfg)
  player.vx = next.vx
  player.vy = next.vy
  player.sliding = false
  player.x = clampCourse(level, player.x + player.vx * dt)
  player.y += player.vy * dt
  // Horizontal speed is what the debug readout should track in open air.
  player.groundSpeed = player.vx
  resolveLanding(player, level, dt, cfg)
}

/**
 * If his feet are on the surface and he is not jumping away, move him
 * along it. Returns true when that contact handled the step.
 */
function stickIfClose(player, level, dt, cfg) {
  const surface = sampleGround(level.ground, player.x)
  if (surface == null) return false
  const gap = surface - player.y
  if (gap > 8 || gap < -24) return false

  const angle = angleAt(level.ground, player.x, cfg.sensorSpacing)
  if (sinkingSpeed(player.vx, player.vy, angle) < -80) return false

  let along = speedAlongGround(player.vx, player.vy, angle)
  along -= Math.sin(angle) * cfg.slopeFactor * dt
  along = clamp(along, -cfg.maxSpeed, cfg.maxSpeed)

  const dist = along * dt
  const nextX = clampCourse(level, player.x + Math.cos(angle) * dist)
  const predictedY = player.y - Math.sin(angle) * dist
  const nextSurface = sampleGround(level.ground, nextX)
  if (nextSurface == null || nextSurface - predictedY > cfg.snapLimit) {
    player.x = nextX
    player.y = predictedY
    player.vx = along * Math.cos(angle)
    player.vy = -along * Math.sin(angle)
    player.groundSpeed = along
    player.sliding = false
    player.state = 'air'
    return true
  }

  player.x = nextX
  player.y = nextSurface
  player.angle = angleAt(level.ground, player.x, cfg.sensorSpacing)
  player.groundSpeed = along
  plantVelocity(player)

  const gripped = player.unstick <= 0 && !shouldLoseGrip(player.angle, along, cfg)
  player.state = gripped ? 'ground' : 'air'
  player.sliding = !gripped
  if (gripped) player.canCutJump = false
  return true
}

function stepOnGround(player, level, input, dt, cfg) {
  if (player.unstick > 0) player.unstick -= dt

  const mode = player.state === 'roll' ? 'roll' : 'ground'
  player.groundSpeed = updateGroundSpeed(player.groundSpeed, input.axis, player.angle, dt, cfg, mode)

  if (shouldLoseGrip(player.angle, player.groundSpeed, cfg)) {
    loseGrip(player, cfg)
    return
  }

  const angle = player.angle
  const dist = player.groundSpeed * dt
  const nextX = player.x + Math.cos(angle) * dist
  const clamped = clampCourse(level, nextX)
  if (clamped !== nextX) player.groundSpeed = 0
  player.x = clamped
  player.y += -Math.sin(angle) * dist

  const surface = sampleGround(level.ground, player.x)
  if (surface == null) {
    leaveGround(player)
    return
  }

  const gap = surface - player.y
  if (gap > cfg.snapLimit) {
    leaveGround(player)
    return
  }

  player.y = surface
  player.angle = angleAt(level.ground, player.x, cfg.sensorSpacing)
  player.sliding = false
  player.canCutJump = false
  plantVelocity(player)

  if (shouldLoseGrip(player.angle, player.groundSpeed, cfg)) {
    loseGrip(player, cfg)
  }
}

function resolveLanding(player, level, dt, cfg) {
  const surface = sampleGround(level.ground, player.x)
  if (surface == null || player.y < surface) return

  const angle = angleAt(level.ground, player.x, cfg.sensorSpacing)
  // Heading back out of the ground: a jump that started embedded. Don't glue it.
  if (sinkingSpeed(player.vx, player.vy, angle) < 0 && player.y <= surface + 2) {
    player.y = Math.min(player.y, surface)
    return
  }

  let along = speedAlongGround(player.vx, player.vy, angle)
  along -= Math.sin(angle) * cfg.slopeFactor * dt
  along = clamp(along, -cfg.maxSpeed, cfg.maxSpeed)
  player.y = surface
  player.angle = angle
  player.groundSpeed = along
  plantVelocity(player)

  const gripped = player.unstick <= 0 && !shouldLoseGrip(angle, along, cfg)
  player.state = gripped ? 'ground' : 'air'
  player.sliding = !gripped
  if (gripped) player.canCutJump = false
}

function plantVelocity(player) {
  player.vx = player.groundSpeed * Math.cos(player.angle)
  player.vy = -player.groundSpeed * Math.sin(player.angle)
}

function leaveGround(player) {
  plantVelocity(player)
  player.state = 'air'
  player.sliding = false
}

function loseGrip(player, cfg) {
  // Stay on the ice, but drop out of the run so he slides downhill
  // instead of standing still on a face that will not hold him.
  plantVelocity(player)
  player.state = 'air'
  player.sliding = true
  player.unstick = cfg.slipLockTime
}

function clampCourse(level, x) {
  const min = level.minX + 4
  const max = level.maxX - 4
  if (x < min) return min
  if (x > max) return max
  return x
}
