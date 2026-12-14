/**
 * The igloo flag that will eventually end a zone.
 * Slice 1 draws it as scenery only; touching it does not win yet.
 */

export function drawIgloo(g, x, groundY) {
  g.fillStyle(0xd7f4ff, 1)
  g.fillEllipse(x, groundY - 6, 100, 22)

  g.fillStyle(0xf7fdff, 1)
  g.fillEllipse(x, groundY - 30, 74, 58)

  g.fillStyle(0x1b3c4e, 1)
  g.fillEllipse(x - 2, groundY - 16, 20, 28)

  g.lineStyle(3, 0xf4fbff, 1)
  g.beginPath()
  g.moveTo(x + 40, groundY - 4)
  g.lineTo(x + 40, groundY - 86)
  g.strokePath()

  g.fillStyle(0xf08a2c, 1)
  g.fillTriangle(
    x + 40, groundY - 86,
    x + 68, groundY - 76,
    x + 40, groundY - 66,
  )
}
