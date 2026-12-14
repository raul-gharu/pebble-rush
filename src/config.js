/**
 * Physics for Pebble Rush.
 *
 * Units are pixels and seconds. The simulation always steps at fixedDt,
 * however fast or slow the screen is refreshing.
 * Angles in this file are degrees, because that is the useful unit when tuning.
 * A positive angle rises as you travel to the right.
 *
 * Tweak one value at a time and watch the debug readout (ground speed, angle, state).
 */

export const SLICE = '1'

export const PHYSICS = {
  // Length of one simulation step, in seconds. Leave this at 1/60 so the
  // feel does not change between a 60 Hz laptop and a 120 Hz phone.
  fixedDt: 1 / 60,

  // If a frame arrives very late we simulate at most this many steps, then
  // drop the backlog. Stops one hitch turning into a catch-up spiral.
  maxSubsteps: 5,

  // How quickly Pebble gains speed when you hold the direction he is already
  // moving, in pixels per second squared. Raise it if the run-up feels
  // sluggish; lower it if he reaches top speed before you have noticed.
  acceleration: 220,

  // How hard the brakes bite when you push against the current direction.
  // Higher means a snappier turn-around. This does not cap downhill speed.
  deceleration: 1100,

  // Speed lost each second on flat ground when you let go, in pixels per
  // second squared. Low values let him keep a run; high values make the
  // ice feel sticky. Slopes can overpower this.
  friction: 36,

  // Fastest speed the run button will accelerate you to on its own.
  // Slopes may push past this, up to maxSpeed.
  topSpeed: 320,

  // Absolute speed cap, including downhill. Raise it if the long drop
  // should feel wilder; lower it if the camera cannot keep up.
  maxSpeed: 760,

  // How quickly speed above topSpeed bleeds back when the slope is no
  // longer helping (a flat or an uphill). Higher shortens the glide
  // after a drop.
  overspeedFriction: 130,

  // Downhill pull, in pixels per second squared, before it is multiplied
  // by the sine of the slope. Raise it to make hills matter more; lower
  // it if Pebble stalls on slopes he should still run.
  slopeFactor: 620,

  // A slope must push at least this hard (pixels per second squared) to
  // count as "still helping", and so to keep speed above topSpeed.
  // Stops a nearly-flat patch holding a huge downhill run forever.
  slopeHold: 36,

  // Speeds slower than this, on nearly flat ground, with no input, snap
  // to rest. Stops an endless creep. Does not snap on a real slope, so
  // ice can still drift.
  stopSpeed: 10,

  // Below this angle, ground counts as flat for the stop snap above.
  flatSnapDegrees: 2.5,

  // Horizontal push while airborne. He should be able to steer a jump
  // without matching his ground acceleration.
  airAcceleration: 260,

  // Downward pull in the air, in pixels per second squared. Raise it for
  // a snappier, shorter hop; lower it for a floatier one.
  gravity: 1450,

  // Upward speed given the moment you jump, before the slope's own
  // velocity is added. Combined with gravity this sets the jump height.
  jumpSpeed: 545,

  // If you let go of jump while still rising, upward speed is multiplied
  // by this. Smaller means a shorter tap-jump. 1 disables the cut.
  jumpCutMultiplier: 0.48,

  // Terminal falling speed, so a long drop does not become a teleport.
  maxFallSpeed: 980,

  // Distance between the two ground sensors under Pebble's feet.
  // Wider smooths the angle on sharp corners; narrower tracks them.
  // Keep it close to how wide his stance looks.
  sensorSpacing: 22,

  // How far below his feet the ground may be, after a step, and still
  // count as "connected". Needs to cover a sharp convex kink at top speed.
  // Larger values make him stick to bigger drops; smaller values let him
  // launch off crests more easily.
  snapLimit: 42,

  // Steeper than this, and slower than slipSpeed, he loses his grip and
  // slides off. Raise the angle to let him cling to steeper ice.
  slipAngleDegrees: 50,

  // Below this speed (pixels per second) a steep slope will not hold him.
  // Raise it if he should peel off unless he is really moving.
  slipSpeed: 75,

  // After losing grip, he will not re-grab a run for this long (seconds),
  // even if the slide speeds up. Stops a steep face sticking him on the
  // same instant he slipped. He still slides along the ice.
  slipLockTime: 0.12,

  // Belly slide. Friction is lower than a run, so speed is kept.
  // He does not accelerate himself while sliding; only slopes do.
  rollFriction: 16,

  // He will only drop into the slide at or above this speed, and he
  // pops back to a run below rollExitSpeed. The gap stops him flickering
  // between the two at the threshold.
  rollEnterSpeed: 150,
  rollExitSpeed: 80,

  // How sharply you can brake or steer while sliding.
  rollSteering: 520,

  // Stick deflection inside this fraction is treated as no input.
  // Raise it if a resting thumb makes him creep.
  inputDeadzone: 0.12,

  // If he ever drops this far below the lowest ground (a collision bug,
  // or a future pit), put him back at the start of the course.
  fallRescue: 800,
}

/**
 * Degrees in the tuning file become radians for the maths.
 * Safe to call more than once.
 */
export function resolvePhysics(cfg = PHYSICS) {
  if (cfg.__resolved) return cfg
  return {
    ...cfg,
    __resolved: true,
    slipAngle: (cfg.slipAngleDegrees * Math.PI) / 180,
    flatSnapAngle: (cfg.flatSnapDegrees * Math.PI) / 180,
  }
}
