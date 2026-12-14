/**
 * Floe Drift, a short test course in the Shiverreach.
 * One continuous ice sheet: a runway, a gentle rise, a steeper climb,
 * a sharp face, then a long downhill where speed should build past a flat run.
 *
 * y grows downward. Comments on each span are the approximate slope.
 */
export const floeDrift = {
  id: 'floe-drift',
  zone: 'Shiverreach',
  name: 'Floe Drift',
  startX: 180,
  flagX: 7350,
  ground: [
    { x: 0, y: 760 },
    { x: 700, y: 760 }, // flat runway, 0°
    { x: 1280, y: 610 }, // gentle rise, about 15°
    { x: 1560, y: 610 }, // flat approach
    { x: 1740, y: 480 }, // steeper climb, about 36°
    { x: 1960, y: 480 }, // crest
    { x: 2120, y: 700 }, // sharp face, about 54° — slow speed slides off
    { x: 2400, y: 700 }, // flat
    { x: 4900, y: 1500 }, // long downhill, about 18°
    { x: 5300, y: 1840 }, // sharper drop, about 40°
    { x: 6100, y: 1840 }, // basin, where the extra speed carries
    { x: 6480, y: 1580 }, // climb that wants the downhill speed, about 34°
    { x: 7080, y: 1420 }, // easier rise
    { x: 7600, y: 1420 }, // finish
  ],
}
