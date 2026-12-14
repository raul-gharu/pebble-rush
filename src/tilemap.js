/**
 * The course is a height polyline: one ground height per x, solid below it.
 * That is enough for flats and slopes. A tile editor can wait.
 */

import { sampleGround } from './physics.js'

// Placeholder ice colours for Floe Drift. Replace when painted art arrives.
const ICE_DEEP = 0x0b455c
const ICE_BODY = 0x1a7d9c
const ICE_CAP = 0xe9f9ff
const ICE_EDGE = 0xffffff
const CRACK = 0xc6e7f2

export function createLevel(data) {
  const ground = data.ground
  if (!ground || ground.length < 2) {
    throw new Error('A level needs a ground polyline with at least two points.')
  }
  let minY = Infinity
  let maxY = -Infinity
  for (let i = 0; i < ground.length; i++) {
    if (i > 0 && ground[i].x <= ground[i - 1].x) {
      throw new Error('Ground polyline must move strictly to the right.')
    }
    minY = Math.min(minY, ground[i].y)
    maxY = Math.max(maxY, ground[i].y)
  }
  return {
    name: data.name,
    zone: data.zone,
    ground,
    startX: data.startX,
    flagX: data.flagX,
    minX: ground[0].x,
    maxX: ground[ground.length - 1].x,
    minY,
    maxY,
  }
}

export function groundY(level, x) {
  return sampleGround(level.ground, x)
}

/** Fill the ice sheet and a bright lip so the slopes read clearly. */
export function drawGround(g, level) {
  const pts = level.ground
  const bottom = level.maxY + 900

  fillUnder(g, pts, bottom, 0, ICE_DEEP)
  fillUnder(g, pts, 0, 28, ICE_BODY)
  fillUnder(g, pts, 0, 10, ICE_CAP)

  g.lineStyle(3, ICE_EDGE, 0.95)
  g.beginPath()
  g.moveTo(pts[0].x, pts[0].y)
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y)
  g.strokePath()

  g.lineStyle(1.5, CRACK, 0.55)
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    if (b.x - a.x < 80) continue
    const t = 0.35 + ((i * 17) % 5) * 0.08
    const x = a.x + (b.x - a.x) * t
    const y = a.y + (b.y - a.y) * t
    g.beginPath()
    g.moveTo(x, y + 8)
    g.lineTo(x + 18, y + 16)
    g.strokePath()
  }
}

/**
 * Fill between the surface and a line `depth` pixels lower,
 * or down to an absolute y when `absoluteBottom` is set.
 */
function fillUnder(g, pts, absoluteBottom, depth, colour) {
  const last = pts.length - 1
  g.fillStyle(colour, 1)
  g.beginPath()
  g.moveTo(pts[0].x, pts[0].y)
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y)
  if (absoluteBottom) {
    g.lineTo(pts[last].x, absoluteBottom)
    g.lineTo(pts[0].x, absoluteBottom)
  } else {
    for (let i = last; i >= 0; i--) g.lineTo(pts[i].x, pts[i].y + depth)
  }
  g.closePath()
  g.fillPath()
}
