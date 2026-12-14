/**
 * Placeholder Pebble: a rounded dark body, white belly, orange beak.
 * Drawn in local space with the feet at (0, 0) and the head toward -y,
 * so the scene can rotate him around the ground contact.
 */

const BODY = 0x1b2744
const BELLY = 0xf7fbff
const BEAK = 0xf08a2c
const FEET = 0xe07020
const EYE = 0xffffff
const PUPIL = 0x142033

export function drawPebble(g, pose) {
  const dir = pose.facing >= 0 ? 1 : -1
  const rolling = pose.state === 'roll'
  const moving = pose.state !== 'air' && Math.abs(pose.speed) > 24
  const bob = moving && !rolling
    ? Math.sin(pose.time * (7 + Math.abs(pose.speed) / 90)) * 1.4
    : 0

  g.clear()

  if (rolling) {
    g.fillStyle(BODY, 1)
    g.fillEllipse(0, -16 + bob, 50, 30)
    g.fillStyle(BELLY, 1)
    g.fillEllipse(2 * dir, -12 + bob, 28, 16)
    g.fillStyle(EYE, 1)
    g.fillCircle(10 * dir, -20 + bob, 3.2)
    g.fillStyle(PUPIL, 1)
    g.fillCircle(11.2 * dir, -20 + bob, 1.5)
    g.fillStyle(BEAK, 1)
    g.fillTriangle(
      14 * dir, -18 + bob,
      26 * dir, -14 + bob,
      14 * dir, -12 + bob,
    )
    return
  }

  g.fillStyle(FEET, 1)
  if (pose.state !== 'air') {
    g.fillEllipse(-9, -3, 12, 7)
    g.fillEllipse(9, -3, 12, 7)
  }

  g.fillStyle(BODY, 1)
  g.fillEllipse(0, -30 + bob, 42, 50)
  g.fillStyle(BELLY, 1)
  g.fillEllipse(4 * dir, -24 + bob, 22, 28)
  g.fillStyle(EYE, 1)
  g.fillCircle(8 * dir, -38 + bob, 4)
  g.fillStyle(PUPIL, 1)
  g.fillCircle(9.3 * dir, -38 + bob, 1.8)
  g.fillStyle(BEAK, 1)
  g.fillTriangle(
    12 * dir, -34 + bob,
    24 * dir, -30 + bob,
    12 * dir, -26 + bob,
  )
}
