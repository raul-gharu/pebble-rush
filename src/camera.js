/**
 * A gentle follow camera with a little look-ahead.
 * The lens eases toward Pebble and shifts in the direction he is moving,
 * so the course in front of him stays in view. This is presentation only;
 * it never feeds back into the physics.
 */

import { clamp } from './physics.js'

export const CAMERA = {
  // 0.5 would centre him. A little under that shows more course ahead
  // even when he is standing still.
  anchorX: 0.46,
  // Where his feet sit down the screen. Higher puts the ground lower.
  anchorY: 0.58,
  // Largest look-ahead in pixels. Also capped to a fraction of the view
  // so a portrait phone cannot shove him off the left edge.
  lookAheadMax: 130,
  lookAheadFraction: 0.18,
  // How quickly the lens catches the focus. Higher is tighter.
  stiffness: 8,
  // How far past the course the lens may travel, in pixels.
  padX: 80,
  padY: 220,
}

export function createCamera() {
  return {
    x: 0,
    y: 0,
    ready: false,
    update(focus, dt, view, level, leadSpeed) {
      const maxLead = Math.min(CAMERA.lookAheadMax, view.w * CAMERA.lookAheadFraction)
      const lead = clamp(focus.vx / Math.max(1, leadSpeed), -1, 1) * maxLead
      let x = focus.x + lead - view.w * CAMERA.anchorX
      let y = focus.y - view.h * CAMERA.anchorY
      const limits = scrollLimits(view, level)
      x = clamp(x, limits.minX, limits.maxX)
      y = clamp(y, limits.minY, limits.maxY)
      if (!this.ready || dt <= 0) {
        this.x = x
        this.y = y
        this.ready = true
        return
      }
      const blend = 1 - Math.exp(-CAMERA.stiffness * dt)
      this.x += (x - this.x) * blend
      this.y += (y - this.y) * blend
    },
  }
}

function scrollLimits(view, level) {
  const minX = level.minX - CAMERA.padX
  const maxX = Math.max(minX, level.maxX + CAMERA.padX - view.w)
  const minY = level.minY - view.h * 0.75
  const maxY = Math.max(minY, level.maxY + CAMERA.padY - view.h * 0.35)
  return { minX, maxX, minY, maxY }
}
