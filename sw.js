/**
 * Offline shell for Pebble Rush.
 *
 * Fetches are network-first, so a refresh shows new code. The cache is only
 * the fallback when the network fails. Bump CACHE if you change the precache
 * list and want old caches dropped immediately on activate.
 */
const CACHE = 'pebble-rush-v1'

const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './src/main.js',
  './src/config.js',
  './src/player.js',
  './src/physics.js',
  './src/tilemap.js',
  './src/camera.js',
  './src/ui.js',
  './src/scenes/play.js',
  './src/entities/pebble.js',
  './src/entities/marker.js',
  './levels/floe-drift.js',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.all(PRECACHE.map(async (url) => {
        try {
          await cache.add(url)
        } catch {
          // One missing file should not block the rest of the install.
        }
      }))
    }).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok && response.type !== 'opaque') {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {})
        }
        return response
      })
      .catch(() => caches.match(request).then((hit) => hit || caches.match('./index.html'))),
  )
})
