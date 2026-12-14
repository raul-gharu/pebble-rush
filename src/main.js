/**
 * Boots Pebble Rush. Phaser is only the renderer and the frame clock.
 * Movement is stepped in the play scene at the fixed rate from config.js.
 */

import { PlayScene } from './scenes/play.js'

const PhaserRef = globalThis.Phaser

if (!PhaserRef) {
  const note = document.getElementById('boot-error')
  if (note) {
    note.hidden = false
    note.textContent = 'The game runtime did not load. Check the network connection and refresh.'
  }
  throw new Error('Phaser did not load')
}

const game = new PhaserRef.Game({
  type: PhaserRef.AUTO,
  parent: 'game',
  backgroundColor: '#12384a',
  banner: false,
  // Our own physics only. Do not enable Arcade or Matter.
  audio: { noAudio: true },
  input: { activePointers: 4 },
  scale: {
    mode: PhaserRef.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  scene: [PlayScene],
})

registerServiceWorker()

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return
  // updateViaCache: 'none' so a new sw.js is noticed without a stale copy.
  navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).catch(() => {
    // The game still runs if the worker is blocked; offline install can wait.
  })
}

void game
