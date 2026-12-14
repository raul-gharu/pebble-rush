/**
 * Momentum-platformer maths for Pebble.
 *
 * Ground movement is a single speed along the surface. Two sensors under
 * his feet sample the ground height; the angle between them is the slope
 * he stands on. Air movement is ordinary horizontal speed plus gravity.
 * Nothing in here knows about Phaser or the screen.
 *
 * Coordinates: x grows to the right, y grows downward (same as the canvas).
 * A positive angle rises as x increases.
 */

/** Ground height at x, or null if x is outside the polyline. */
export function sampleGround(points, x) {
  const first = points[0]
  const last = points[points.length - 1]
  if (x < first.x - 0.001 || x > last.x + 0.001) return null
  if (x <= first.x) return first.y
  if (x >= last.x) return last.y

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    if (x >= a.x && x <= b.x) {
      const span = b.x - a.x
      const t = span === 0 ? 0 : (x - a.x) / span
      return a.y + (b.y - a.y) * t
    }
  }
  return last.y
}

/**
 * Slope at x from the height difference between the two foot sensors.
 * Near either end of the course the baseline shortens so we do not
 * sample past the polyline.
 */
export function angleAt(points, x, spacing) {
  const half = spacing / 2
  const min = points[0].x
  const max = points[points.length - 1].x
  const x0 = Math.max(min, x - half)
  const x1 = Math.min(max, x + half)
  if (x1 - x0 < 1) return 0
  const y0 = sampleGround(points, x0)
  const y1 = sampleGround(points, x1)
  return Math.atan2(y0 - y1, x1 - x0)
}

export function moveTowards(current, target, maxDelta) {
  const delta = target - current
  if (Math.abs(delta) <= maxDelta) return target
  return current + Math.sign(delta) * maxDelta
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

/**
 * One step of speed along the ground.
 * mode 'roll' is the belly slide: no self-acceleration, light friction.
 */
export function updateGroundSpeed(speed, axis, angle, dt, cfg, mode = 'ground') {
  const pushing = Math.abs(axis) > cfg.inputDeadzone

  if (mode === 'roll') {
    const braking = pushing && speed !== 0 && Math.sign(speed) !== Math.sign(axis)
    if (braking) {
      const next = speed + axis * cfg.rollSteering * dt
      speed = Math.sign(next) !== Math.sign(speed) ? 0 : next
    } else {
      speed = moveTowards(speed, 0, cfg.rollFriction * dt)
    }
  } else if (pushing) {
    const withTravel = speed === 0 || Math.sign(speed) === Math.sign(axis)
    if (withTravel) {
      if (Math.abs(speed) < cfg.topSpeed) {
        speed += axis * cfg.acceleration * dt
        if (Math.abs(speed) > cfg.topSpeed && Math.sign(speed) === Math.sign(axis)) {
          speed = Math.sign(axis) * cfg.topSpeed
        }
      }
    } else {
      const next = speed + axis * cfg.deceleration * dt
      // Brake to a stop, then let the next step accelerate the other way,
      // so a single frame of braking cannot fling him backwards.
      speed = speed !== 0 && Math.sign(next) !== Math.sign(speed) ? 0 : next
    }
  } else {
    speed = moveTowards(speed, 0, cfg.friction * dt)
  }

  // Uphill to the right (positive angle) reduces a rightward run.
  speed -= Math.sin(angle) * cfg.slopeFactor * dt

  const slopeAccel = -Math.sin(angle) * cfg.slopeFactor
  const slopeHelps = Math.abs(speed) > 1
    && Math.sign(slopeAccel) === Math.sign(speed)
    && Math.abs(slopeAccel) > cfg.slopeHold
  if (!slopeHelps && Math.abs(speed) > cfg.topSpeed) {
    speed = moveTowards(speed, Math.sign(speed) * cfg.topSpeed, cfg.overspeedFriction * dt)
  }

  speed = clamp(speed, -cfg.maxSpeed, cfg.maxSpeed)

  if (!pushing && Math.abs(angle) < cfg.flatSnapAngle && Math.abs(speed) < cfg.stopSpeed) {
    speed = 0
  }
  return speed
}

/** Horizontal steering and gravity while airborne. */
export function stepAir(vx, vy, axis, dt, cfg) {
  if (Math.abs(axis) > cfg.inputDeadzone) {
    const against = vx !== 0 && Math.sign(vx) !== Math.sign(axis)
    if (against || Math.abs(vx) < cfg.topSpeed) {
      vx += axis * cfg.airAcceleration * dt
      if (!against && Math.abs(vx) > cfg.topSpeed) {
        vx = Math.sign(axis) * cfg.topSpeed
      }
    }
  }
  vy += cfg.gravity * dt
  if (vy > cfg.maxFallSpeed) vy = cfg.maxFallSpeed
  return { vx, vy }
}

/** Speed along the slope, positive when travelling to the right. */
export function speedAlongGround(vx, vy, angle) {
  return vx * Math.cos(angle) - vy * Math.sin(angle)
}

/**
 * Positive when velocity is moving into the ground.
 * The outward normal is (-sin(angle), -cos(angle)) with y downward.
 */
export function sinkingSpeed(vx, vy, angle) {
  const nx = -Math.sin(angle)
  const ny = -Math.cos(angle)
  return -(vx * nx + vy * ny)
}

/**
 * Velocity at the instant of a jump. The run along the slope is kept, and
 * the hop is pushed out along the ground normal so a steep downhill cannot
 * cancel it.
 */
export function launchVelocity(groundSpeed, angle, jumpSpeed) {
  const nx = -Math.sin(angle)
  const ny = -Math.cos(angle)
  return {
    vx: groundSpeed * Math.cos(angle) + jumpSpeed * nx,
    vy: -groundSpeed * Math.sin(angle) + jumpSpeed * ny,
  }
}

export function shouldLoseGrip(angle, speed, cfg) {
  return Math.abs(angle) > cfg.slipAngle && Math.abs(speed) < cfg.slipSpeed
}

/** Outward normal, y growing downward, so flat ground points up the screen. */
export function outwardNormal(angle) {
  return { x: -Math.sin(angle), y: -Math.cos(angle) }
}
