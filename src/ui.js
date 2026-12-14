/**
 * HUD, the debug readout, and touch / keyboard input.
 *
 * Touch: drag anywhere on the left half to run (a virtual stick).
 * Tap the right half to jump. Pull the stick down to belly-slide.
 * Keyboard: arrows or A/D to run, Space or Arrow Up to jump, Arrow Down to slide.
 * The debug readout is the corner button or the ` key. D alone runs right.
 */

const STICK_RADIUS = 72
const ROLL_PULL = 36

export function createControls() {
  const panel = document.getElementById('debug')
  const button = document.getElementById('debug-toggle')
  const stick = document.getElementById('stick')
  const knob = document.getElementById('stick-knob')
  const hint = document.getElementById('hint')

  const held = new Set()
  const pointers = new Map()
  let jumpEdge = false
  let debugOn = false
  let hintOn = true

  function dismissHint() {
    if (!hintOn) return
    hintOn = false
    if (hint) hint.hidden = true
  }

  function setDebug(next) {
    debugOn = next
    if (panel) panel.hidden = !debugOn
    if (button) button.setAttribute('aria-pressed', debugOn ? 'true' : 'false')
  }

  function hideStick() {
    if (stick) stick.hidden = true
  }

  function showStick(originX, originY, dx, dy) {
    if (!stick || !knob) return
    stick.hidden = false
    stick.style.left = `${originX}px`
    stick.style.top = `${originY}px`
    const mag = Math.hypot(dx, dy)
    const scale = mag > STICK_RADIUS ? STICK_RADIUS / mag : 1
    knob.style.left = `${dx * scale}px`
    knob.style.top = `${dy * scale}px`
  }

  function onKeyDown(event) {
    if (event.code === 'Backquote' && !event.repeat) {
      event.preventDefault()
      setDebug(!debugOn)
      return
    }
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault()
    if (event.repeat) return
    held.add(event.code)
    if (event.code === 'Space' || event.code === 'ArrowUp') {
      jumpEdge = true
      dismissHint()
    }
  }

  function onKeyUp(event) {
    held.delete(event.code)
  }

  function onPointerDown(event) {
    if (event.target.closest && event.target.closest('#debug-toggle')) return
    const kind = event.clientX < window.innerWidth * 0.5 ? 'stick' : 'jump'
    pointers.set(event.pointerId, {
      kind,
      originX: event.clientX,
      originY: event.clientY,
      x: event.clientX,
      y: event.clientY,
    })
    if (kind === 'jump') {
      jumpEdge = true
      dismissHint()
    } else {
      showStick(event.clientX, event.clientY, 0, 0)
      dismissHint()
    }
    if (event.target.setPointerCapture) {
      try { event.target.setPointerCapture(event.pointerId) } catch { /* already gone */ }
    }
    event.preventDefault()
  }

  function onPointerMove(event) {
    const pointer = pointers.get(event.pointerId)
    if (!pointer) return
    pointer.x = event.clientX
    pointer.y = event.clientY
    if (pointer.kind === 'stick') {
      showStick(pointer.originX, pointer.originY, pointer.x - pointer.originX, pointer.y - pointer.originY)
    }
  }

  function onPointerUp(event) {
    const pointer = pointers.get(event.pointerId)
    pointers.delete(event.pointerId)
    if (pointer && pointer.kind === 'stick' && !hasStick()) hideStick()
  }

  function hasStick() {
    for (const pointer of pointers.values()) {
      if (pointer.kind === 'stick') return true
    }
    return false
  }

  function readStick() {
    let axis = 0
    let roll = false
    for (const pointer of pointers.values()) {
      if (pointer.kind !== 'stick') continue
      const dx = pointer.x - pointer.originX
      const dy = pointer.y - pointer.originY
      axis = clampUnit(dx / STICK_RADIUS)
      if (Math.hypot(dx, dy) < STICK_RADIUS * 0.12) axis = 0
      if (dy > ROLL_PULL && dy > Math.abs(dx)) roll = true
    }
    return { axis, roll }
  }

  button?.addEventListener('click', (event) => {
    event.preventDefault()
    event.stopPropagation()
    setDebug(!debugOn)
  })

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('pointerdown', onPointerDown)
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)
  window.addEventListener('blur', () => {
    held.clear()
    pointers.clear()
    hideStick()
  })

  // Block scroll, pinch-zoom and pull-to-refresh while the game is open.
  document.addEventListener('touchmove', (event) => event.preventDefault(), { passive: false })
  document.addEventListener('gesturestart', (event) => event.preventDefault())
  window.addEventListener('wheel', (event) => {
    if (event.ctrlKey) event.preventDefault()
  }, { passive: false })
  document.addEventListener('contextmenu', (event) => event.preventDefault())

  return {
    get axis() {
      const stick = readStick()
      const keys = (held.has('ArrowRight') || held.has('KeyD') ? 1 : 0)
        - (held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0)
      if (keys !== 0 && stick.axis !== 0) return clampUnit(keys + stick.axis)
      if (keys !== 0) return keys
      return stick.axis
    },
    get jumpHeld() {
      if (held.has('Space') || held.has('ArrowUp')) return true
      for (const pointer of pointers.values()) {
        if (pointer.kind === 'jump') return true
      }
      return false
    },
    get rollHeld() {
      if (held.has('ArrowDown')) return true
      return readStick().roll
    },
    consumeJump() {
      const pressed = jumpEdge
      jumpEdge = false
      return pressed
    },
    get debug() {
      return debugOn
    },
    setDebugText(text) {
      if (panel) panel.textContent = text
    },
  }
}

function clampUnit(value) {
  if (value > 1) return 1
  if (value < -1) return -1
  return value
}
