# Pebble Rush

An original momentum platformer about **Pebble**, a penguin. This is the first playable slice: he runs, jumps and slides on the ice of **Floe Drift**, and a downhill actually builds speed.

Nothing here is taken from another game. Physics follows ordinary momentum-platformer ideas (a single ground speed, a slope factor, two angle sensors) written for this project. Art is placeholder shapes.

## Run it locally

The game is static ES modules. There is no build step. Open it over HTTP, not as a file.

```bash
npx serve
```

or

```bash
python -m http.server
```

Then open the URL it prints (for example `http://localhost:3000` or `http://localhost:8000`).

## Live site

`main` is published by the **Deploy GitHub Pages** workflow. The site is meant to be <https://raul-gharu.github.io/pebble-rush/>.

GitHub only serves that URL after Pages is switched on once, and this repo's automation token cannot flip that switch. In the repo on GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Then re-run **Deploy GitHub Pages**. After that, every push to `main` updates the site.

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Run | Drag anywhere on the **left** half | Left / Right, or A / D |
| Jump | Tap the **right** half. Let go early for a shorter hop | Space, or Up |
| Belly slide | Pull the stick **down** while moving | Down |
| Debug readout | The **dbg** button in the corner | `` ` `` (backquote) |

D runs right, so it is not the debug key. The readout shows state (`ground`, `air`, `roll`), speed in pixels per second, and the ground angle. Use it while tuning.

The page locks scrolling, pinch-zoom and pull-to-refresh while it is open, so a drag moves Pebble rather than the browser.

## What to look for

1. On the flat runway he accelerates up to top speed and no further.
2. He follows gentle and steep slopes, and his body rotates to match.
3. Stop on the sharp face after the first crest and he loses his grip.
4. The long downhill pushes him **past** top speed. That extra speed should still be there on the flat basin after it.
5. A tap jumps lower than a held jump.

`node --test tests/physics.test.mjs` checks those rules without a browser.

With the game open, `__pebble.player` is the live body (`groundSpeed`, `angle`, `state`) if you want to read numbers from the console. Every tunable value, and what changing it does, lives in [`src/config.js`](src/config.js).

## Layout

- `index.html`, `manifest.webmanifest`, `sw.js` — page, installable app, network-first cache
- `src/config.js` — all physics values
- `src/physics.js` — sensors, slopes, ground and air steps
- `src/player.js` — ground / air / roll. Charge-dash is stubbed
- `src/tilemap.js`, `levels/floe-drift.js` — the height polyline
- `src/camera.js` — follow camera with look-ahead
- `src/ui.js` — HUD, stick, debug
- `src/scenes/play.js` — fixed 60 Hz accumulator and drawing
- `src/entities/` — placeholder Pebble and the igloo flag (scenery for now)

The service worker is network-first, so a refresh shows updates. It falls back to the cache only when the network fails. Relative URLs are used throughout so the game works under the `/pebble-rush/` subpath.

## Art, audio and licences

Use only art and audio we made ourselves, or that is CC0. Check the licence before adding a file, and record it in [`assets/LICENCES.md`](assets/LICENCES.md). Phaser is loaded from a CDN and is MIT; it is not bundled here.

Useful tools later:

- Sprites: [Aseprite](https://www.aseprite.org/) or [Piskel](https://www.piskelapp.com/)
- Music and effects: [BeepBox](https://www.beepbox.co/)
- Levels: [Tiled](https://www.mapeditor.org/)
