# Pebble The Penguin

An original momentum platformer. Pebble races three zones — Ice Shelf, Crystal Caves and Aurora Summit — to relight the aurora beacons. High, mid and low routes split and rejoin. The whole game is one plain-JS file, `index.html`, using Canvas and Web Audio. There is no Phaser, no build, and no external assets.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
python -m http.server
```

or `npx serve`.

The site is meant to be published from `main` by the **Deploy GitHub Pages** workflow, at <https://raul-gharu.github.io/pebble-rush-grok/>. GitHub will not serve it until **Settings → Pages → Build and deployment → Source** is set to **GitHub Actions**.

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Run | Left and right buttons, bottom left | Arrows, or A / D |
| Jump | JUMP, bottom right. Let go early for a shorter hop | Space, W, or Up |
| Belly-slide | Hold SLIDE | Hold S or Down |
| Charge-dash | While sliding, tap JUMP. Release SLIDE to launch | Same keys |
| Pause | II button | Esc or P |
| Mute | SFX button | M |

Zone 1 teaches the slide and the charge-dash on screen.

## Licence

Everything in the game is original: the penguin, the zones, the drawings and the chiptune. Nothing is taken from another game. There are no third-party art or audio files to licence. Do not add characters, names, sprites, music, layouts or zone themes from Sega or anyone else. If you later add a file you did not make, record its licence here before it ships, and only use work that is yours or CC0.
