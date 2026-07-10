# Orbitune

**Gravity, played like an instrument.**

![Orbitune screenshot](screenshot.png)

Orbitune is a website where gravity is the instrument. Click anywhere and a star appears. A body immediately falls into orbit around it. Every time that body completes one full cycle, it plays a note — the pitch is set by where its star sits on the screen, the tone colored by how fast it's moving. Drop a few more stars, drag them around, and you're conducting a tiny solar system, and it composes for you in real time.

---

## Why this is different

- The **music comes from motion**, not a track — a note fires exactly once per orbital cycle, all emerging from the same simulation.
- The **visual is the mechanism**, not decoration — the grid you see is the actual field your bodies are falling through, recalculated every frame from every star.
- The **interface**: tap empty space to create, tap a star to add an orbiting object to it, drag a star to move it, hold a star to remove it.

## Features

- **gravity simulation** — every body interacts with every star using physics for realistic orbits.
- **music** — live Web Audio creates notes from orbit, with stereo panning based on position.
- **Dynamic grid** — a real-time mesh visualizes gravity around stars.
- **Absorption & growth** — bodies consumed by stars trigger particle bursts, sound effects, and star evolution.
- **“Surprise me” mode** — generates a full system.
- **No dependencies** — just three files, no setup, works offline.


## How to use it

You don't need this section to enjoy Orbitune — but here's what's happening:

| Gesture | Effect |
|---|---|
| Tap / click empty space | Drops a new star, already orbited by one body |
| Tap / click an existing star | Adds another orbiting body to it |
| Drag a star | Moves it — every body's orbit bends in real time |
| Press and hold a star | Removes/Deletes it |

The toolbar at the bottom: **Surprise** reseeds the sky, **Grid** and **Trails** toggle the two visual layers, **Sound** mutes, and the slider sets volume. **Clear** wipes everything.

A star's vertical position sets its pitch (higher on screen = higher note); its horizontal position sets its stereo pan.

## Running it

No server, either:

1. Double-click `index.html` and open it in browser, or
2. locally, e.g.:
   ```bash
   python3 -m http.server 8000
   ```
   then visit `http://localhost:8000`.

## File structure

```
orbitune/
├── index.html
├── style.css
├── script.js
├── screenshot.png
└── README.md
```

## How it works, briefly

- **Physics** — each frame, every body sums the gravitational pull of every star (`F = G·m / r²`), integrates velocity and position, and tracks its angle around whichever star dominates its pull. Crossing a full circle triggers a note.
- **Audio** — a single shared `AudioContext` and master gain feed oscillator voices and a noise buffer, each with its own filter, and stereo panner.
- **Rendering** — a single 2D canvas is redrawn every frame: nebula glow, twinkling stars, the gravity grid, particle bursts, stars, and orbiting bodies.

## Performance & compatibility

Works in any modern browser (Chrome, Firefox, Safari, Edge). It leans on the Web Audio API's `StereoPannerNode`, which is universal. Star and body counts are capped so the scene stays smooth. (At least for me :D)

## Tuning it

If you want to experiment, everything that shapes the feel of the simulation is a named constant at the top of `script.js` — gravitational strength (`G`), orbit distances (`MIN_ORBIT` / `MAX_ORBIT`), population caps (`MAX_SUNS` / `MAX_PLANETS`), and the musical scale (`SCALE`, in semitones from `BASE_FREQ`). Small changes there produce very different personalities. I just liked this version.

## License

MIT — do anything you like with it, but please mention me :D