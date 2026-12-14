import assert from 'node:assert/strict'
import test from 'node:test'
import { PHYSICS, resolvePhysics } from '../src/config.js'
import { floeDrift } from '../levels/floe-drift.js'
import { createPlayer, stepPlayer, chargeDash } from '../src/player.js'
import {
  angleAt,
  launchVelocity,
  sampleGround,
  shouldLoseGrip,
  sinkingSpeed,
  speedAlongGround,
  updateGroundSpeed,
} from '../src/physics.js'
import { createLevel } from '../src/tilemap.js'

const cfg = resolvePhysics(PHYSICS)
const level = createLevel(floeDrift)

function hold(axis, extra = {}) {
  return {
    axis,
    jumpHeld: extra.jumpHeld ?? false,
    rollHeld: extra.rollHeld ?? false,
    jumpPressed: extra.jumpPressed ?? false,
    consumeJump() {
      const pressed = this.jumpPressed
      this.jumpPressed = false
      return pressed
    },
  }
}

function run(player, input, seconds) {
  const steps = Math.round(seconds / cfg.fixedDt)
  let maxSpeed = 0
  let minY = player.y
  let maxX = player.x
  for (let i = 0; i < steps; i++) {
    stepPlayer(player, level, input, cfg.fixedDt, cfg)
    const speed = player.state === 'air' ? Math.abs(player.vx) : Math.abs(player.groundSpeed)
    maxSpeed = Math.max(maxSpeed, speed)
    minY = Math.min(minY, player.y)
    maxX = Math.max(maxX, player.x)
    assert.ok(Number.isFinite(player.x) && Number.isFinite(player.y), 'position stayed finite')
    assert.ok(Number.isFinite(player.groundSpeed) && Number.isFinite(player.angle), 'motion stayed finite')
  }
  return { maxSpeed, minY, maxX }
}

test('sensors read flat, uphill and downhill', () => {
  const flat = [{ x: 0, y: 100 }, { x: 200, y: 100 }]
  assert.equal(sampleGround(flat, 50), 100)
  assert.equal(angleAt(flat, 50, 20), 0)

  const rise = [{ x: 0, y: 200 }, { x: 100, y: 100 }]
  assert.ok(angleAt(rise, 50, 20) > 0, 'rising to the right is a positive angle')

  const drop = [{ x: 0, y: 100 }, { x: 100, y: 200 }]
  assert.ok(angleAt(drop, 50, 20) < 0, 'falling to the right is a negative angle')
  assert.equal(sampleGround(rise, 50), 150)
  assert.equal(sampleGround(rise, -10), null)
})

test('running on the flat approaches top speed and does not pass it', () => {
  let speed = 0
  for (let i = 0; i < 300; i++) {
    speed = updateGroundSpeed(speed, 1, 0, cfg.fixedDt, cfg, 'ground')
  }
  assert.ok(Math.abs(speed - cfg.topSpeed) < 1, `speed ${speed}`)
})

test('a downhill pushes speed past the flat top speed', () => {
  const angle = -20 * Math.PI / 180
  let speed = cfg.topSpeed
  for (let i = 0; i < 120; i++) {
    speed = updateGroundSpeed(speed, 1, angle, cfg.fixedDt, cfg, 'ground')
  }
  assert.ok(speed > cfg.topSpeed + 80, `downhill speed ${speed}`)
  assert.ok(speed <= cfg.maxSpeed + 0.001)
})

test('an uphill slows a run', () => {
  const angle = 30 * Math.PI / 180
  let speed = cfg.topSpeed
  for (let i = 0; i < 60; i++) {
    speed = updateGroundSpeed(speed, 1, angle, cfg.fixedDt, cfg, 'ground')
  }
  assert.ok(speed < cfg.topSpeed - 40, `uphill speed ${speed}`)
})

test('letting go on flat ground slows you down', () => {
  let speed = cfg.topSpeed
  for (let i = 0; i < 90; i++) {
    speed = updateGroundSpeed(speed, 0, 0, cfg.fixedDt, cfg, 'ground')
  }
  assert.ok(speed < cfg.topSpeed - 40, `coast ${speed}`)
})

test('grip fails only when a steep slope is taken too slowly', () => {
  const steep = 55 * Math.PI / 180
  const gentle = 20 * Math.PI / 180
  assert.equal(shouldLoseGrip(steep, 10, cfg), true)
  assert.equal(shouldLoseGrip(steep, cfg.slipSpeed + 30, cfg), false)
  assert.equal(shouldLoseGrip(gentle, 0, cfg), false)
})

test('jump launch keeps along-slope speed and adds an outward kick', () => {
  const flat = launchVelocity(200, 0, cfg.jumpSpeed)
  assert.ok(Math.abs(flat.vx - 200) < 0.001)
  assert.ok(flat.vy < 0)

  const angle = 0.4
  const sloped = launchVelocity(200, angle, cfg.jumpSpeed)
  const along = speedAlongGround(sloped.vx, sloped.vy, angle)
  assert.ok(Math.abs(along - 200) < 0.001, `along ${along}`)
  assert.ok(sinkingSpeed(sloped.vx, sloped.vy, angle) < -cfg.jumpSpeed * 0.5)
  assert.ok(sinkingSpeed(0, 40, 0) > 0)
  assert.ok(sinkingSpeed(0, -40, 0) < 0)
})

test('charge dash is stubbed', () => {
  assert.equal(chargeDash(), 0)
})

test('from the start he runs, climbs, and builds speed on the long drop', () => {
  const player = createPlayer(level, cfg)
  const startY = player.y
  const input = hold(1)
  const early = run(player, input, 5)
  assert.ok(early.minY < startY - 40, `he should have climbed, min y ${early.minY}`)

  const later = run(player, input, 14)
  assert.ok(later.maxX > 3000, `he should reach the downhill, x ${player.x}`)
  assert.ok(later.maxSpeed > cfg.topSpeed + 100, `downhill speed ${later.maxSpeed}`)
  assert.ok(player.y > startY, `the drop should carry him lower, y ${player.y}`)
})

test('a jump leaves the ground and a tap is shorter than a hold', () => {
  function peak(held) {
    const player = createPlayer(level, cfg)
    const input = hold(0, { jumpPressed: true, jumpHeld: held })
    let minY = player.y
    let left = false
    for (let i = 0; i < 120; i++) {
      stepPlayer(player, level, input, cfg.fixedDt, cfg)
      minY = Math.min(minY, player.y)
      if (player.state === 'air') left = true
    }
    assert.equal(left, true)
    return minY
  }
  const heldPeak = peak(true)
  const tapPeak = peak(false)
  // y grows downward, so a higher hop has a smaller y.
  assert.ok(heldPeak < tapPeak - 15, `hold ${heldPeak} tap ${tapPeak}`)
})

test('standing on the sharp face slips him downward', () => {
  const player = createPlayer(level, cfg)
  player.x = 2040
  player.y = sampleGround(level.ground, player.x)
  player.angle = angleAt(level.ground, player.x, cfg.sensorSpacing)
  player.groundSpeed = 0
  player.state = 'ground'
  const startY = player.y
  assert.ok(Math.abs(player.angle) > cfg.slipAngle, `angle ${player.angle}`)
  stepPlayer(player, level, hold(0), cfg.fixedDt, cfg)
  assert.equal(player.state, 'air')
  run(player, hold(0), 0.55)
  assert.ok(player.y > startY + 20, `he should slide down the face, y ${player.y} from ${startY}`)
  const surface = sampleGround(level.ground, player.x)
  assert.ok(Math.abs(player.y - surface) < 12, 'the slip stays on the ice')
})

test('a fast run keeps its grip on the sharp face', () => {
  const player = createPlayer(level, cfg)
  player.x = 2040
  player.y = sampleGround(level.ground, player.x)
  player.angle = angleAt(level.ground, player.x, cfg.sensorSpacing)
  player.groundSpeed = cfg.slipSpeed + 80
  player.vx = player.groundSpeed
  player.state = 'ground'
  run(player, hold(1), 0.3)
  assert.equal(player.state, 'ground')
})

test('belly slide engages above the threshold and keeps a low-friction coast', () => {
  const player = createPlayer(level, cfg)
  player.groundSpeed = cfg.rollEnterSpeed + 40
  player.vx = player.groundSpeed
  const input = hold(0, { rollHeld: true })
  stepPlayer(player, level, input, cfg.fixedDt, cfg)
  assert.equal(player.state, 'roll')
  const after = run(player, input, 1)
  assert.ok(after.maxSpeed > cfg.rollExitSpeed)
})
