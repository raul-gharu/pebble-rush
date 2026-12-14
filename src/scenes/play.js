/**
 * The play scene. Phaser draws; our own loop steps the simulation
 * at the fixed rate in config, then renders between those steps.
 */

import { PHYSICS, SLICE, resolvePhysics } from '../config.js'
import { createCamera } from '../camera.js'
import { drawIgloo } from '../entities/marker.js'
import { drawPebble } from '../entities/pebble.js'
import { floeDrift } from '../../levels/floe-drift.js'
import { createPlayer, stepPlayer } from '../player.js'
import { createLevel, drawGround, groundY } from '../tilemap.js'
import { createControls } from '../ui.js'

const FLOES = [
  { x: 180, y: 280, w: 160, h: 28 },
  { x: 720, y: 210, w: 220, h: 36 },
  { x: 1400, y: 320, w: 120, h: 22 },
  { x: 2100, y: 180, w: 260, h: 40 },
  { x: 3200, y: 260, w: 180, h: 30 },
  { x: 4500, y: 200, w: 240, h: 34 },
  { x: 5800, y: 300, w: 150, h: 24 },
  { x: 6900, y: 220, w: 200, h: 32 },
]

const PhaserRef = globalThis.Phaser

export class PlayScene extends PhaserRef.Scene {
  constructor() {
    super('play')
  }

  create() {
    this.cfg = resolvePhysics(PHYSICS)
    this.level = createLevel(floeDrift)
    this.player = createPlayer(this.level, this.cfg)
    this.controls = createControls()
    this.rig = createCamera()
    this.accumulator = 0
    this.prev = { x: this.player.x, y: this.player.y, angle: this.player.angle }
    this.specks = makeSpecks(40)

    this.sky = this.add.graphics().setScrollFactor(0).setDepth(1)
    this.far = this.add.graphics().setScrollFactor(0.4).setDepth(2)
    this.world = this.add.graphics().setDepth(3)
    this.pebbleGfx = this.add.graphics()
    this.pebble = this.add.container(0, 0, [this.pebbleGfx]).setDepth(5)

    const label = {
      fontFamily: 'Verdana, sans-serif',
      color: '#e8f7ff',
      stroke: '#0b3040',
      strokeThickness: 4,
    }
    this.add.text(48, 500, 'SHIVERREACH', { ...label, fontSize: '13px', color: '#d7f3ff' }).setDepth(4)
    this.add.text(48, 520, 'Floe Drift', { ...label, fontSize: '32px', color: '#ffffff' }).setDepth(4)

    globalThis.__pebble = {
      slice: SLICE,
      player: this.player,
      level: this.level,
      physics: PHYSICS,
    }
  }

  update(time, delta) {
    const dt = this.cfg.fixedDt
    let frame = delta / 1000
    if (frame > 0.1) frame = 0.1
    this.accumulator += frame

    let steps = 0
    while (this.accumulator >= dt && steps < this.cfg.maxSubsteps) {
      this.prev.x = this.player.x
      this.prev.y = this.player.y
      this.prev.angle = this.player.angle
      stepPlayer(this.player, this.level, this.controls, dt, this.cfg)
      if (this.player.teleported) {
        this.prev.x = this.player.x
        this.prev.y = this.player.y
        this.prev.angle = this.player.angle
        this.player.teleported = false
      }
      this.accumulator -= dt
      steps += 1
    }
    if (steps === this.cfg.maxSubsteps && this.accumulator > dt) this.accumulator = 0

    const alpha = Math.min(1, this.accumulator / dt)
    const x = lerp(this.prev.x, this.player.x, alpha)
    const y = lerp(this.prev.y, this.player.y, alpha)
    const angle = lerp(this.prev.angle, this.player.angle, alpha)

    const view = { w: this.scale.width, h: this.scale.height }
    this.rig.update(
      { x, y, vx: this.player.vx },
      frame,
      view,
      this.level,
      this.cfg.maxSpeed,
    )
    this.cameras.main.setScroll(this.rig.x, this.rig.y)

    ensureSky(this, view.w, view.h)
    drawSpecks(this.sky, view.w, view.h, this.specks, time / 1000)
    drawFar(this.far)
    this.world.clear()
    drawGround(this.world, this.level)
    const flagY = groundY(this.level, this.level.flagX)
    if (flagY != null) drawIgloo(this.world, this.level.flagX, flagY)
    drawShadow(this.world, x, y, this.player.state)
    drawStreaks(this.world, x, y, this.player.vx)

    this.pebble.setPosition(x, y)
    // Positive slope rises to the right; the sprite rotates the other way
    // so his feet stay flat on the ice (Phaser rotation is clockwise).
    this.pebble.rotation = -angle
    drawPebble(this.pebbleGfx, {
      facing: this.player.facing,
      state: this.player.state,
      time: time / 1000,
      speed: this.player.state === 'air' ? this.player.vx : this.player.groundSpeed,
    })

    if (this.controls.debug) {
      const onIce = this.player.state !== 'air' || this.player.sliding
      const speed = onIce ? this.player.groundSpeed : this.player.vx
      const degrees = (this.player.angle * 180) / Math.PI
      this.controls.setDebugText(
        `state  ${this.player.state}\n${onIce ? 'gspeed' : 'vx    '} ${speed.toFixed(0)} px/s\nangle  ${degrees.toFixed(1)}°\nslice  ${SLICE}`,
      )
    }

    globalThis.__pebble.view = {
      x,
      y,
      angle,
      rotation: this.pebble.rotation,
      state: this.player.state,
    }
  }
}

function lerp(a, b, t) {
  return a + (b - a) * t
}

function makeSpecks(count) {
  const specks = []
  for (let i = 0; i < count; i++) {
    specks.push({
      x: ((i * 97) % 1000) / 1000,
      y: ((i * 53) % 1000) / 1000,
      r: 1 + (i % 3) * 0.6,
      v: 0.015 + (i % 5) * 0.008,
    })
  }
  return specks
}

function ensureSky(scene, w, h) {
  const width = Math.max(2, Math.floor(w))
  const height = Math.max(2, Math.floor(h))
  if (scene.skySize && scene.skySize.w === width && scene.skySize.h === height) return
  const key = 'sky-gradient'
  if (scene.textures.exists(key)) scene.textures.remove(key)
  const texture = scene.textures.createCanvas(key, width, height)
  const ctx = texture.context
  const gradient = ctx.createLinearGradient(0, 0, 0, height)
  gradient.addColorStop(0, '#071620')
  gradient.addColorStop(0.45, '#14556f')
  gradient.addColorStop(1, '#b7e6f5')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
  texture.update()
  if (!scene.skyImage) {
    scene.skyImage = scene.add.image(0, 0, key).setOrigin(0, 0).setScrollFactor(0).setDepth(0)
  } else {
    scene.skyImage.setTexture(key)
  }
  scene.skyImage.setDisplaySize(width, height)
  scene.skySize = { w: width, h: height }
}

function drawSpecks(g, w, h, specks, time) {
  g.clear()
  g.fillStyle(0xffffff, 0.55)
  for (const speck of specks) {
    const y = (speck.y + time * speck.v) % 1
    g.fillCircle(speck.x * w, y * h, speck.r)
  }
}

function drawFar(g) {
  g.clear()
  g.fillStyle(0xd4f2fb, 0.28)
  for (const floe of FLOES) g.fillEllipse(floe.x, floe.y, floe.w, floe.h)
}

function drawShadow(g, x, y, state) {
  const wide = state === 'roll' ? 46 : 34
  g.fillStyle(0x062433, 0.28)
  g.fillEllipse(x, y + 3, wide, 10)
}

function drawStreaks(g, x, y, vx) {
  const speed = Math.abs(vx)
  if (speed < 300) return
  const dir = Math.sign(vx)
  const alpha = Math.min(0.45, (speed - 300) / 900)
  g.lineStyle(2, 0xd7f6ff, alpha)
  for (let i = 0; i < 3; i++) {
    const ox = -dir * (22 + i * 12)
    const oy = -18 - i * 8
    g.beginPath()
    g.moveTo(x + ox, y + oy)
    g.lineTo(x + ox - dir * (14 + i * 6), y + oy)
    g.strokePath()
  }
}
