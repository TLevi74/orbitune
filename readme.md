# Orbitune

**Gravity, played like an instrument.**

![Orbitune screenshot](screenshot.png)

Orbitune is a playful little web app where gravity becomes your musical instrument. Just click anywhere on the screen, and a star appears. Almost immediately, a body starts falling into orbit around it. Each time that body completes a full orbit, it triggers a note—its pitch depends on where the star sits vertically, and the tone shifts based on how quickly it’s moving. Add a few more stars, drag them around, and you’re basically conducting your own tiny solar system—an improvisation that composes itself in real time.

---

## What makes this special

- The **music is born from motion**—not from pre-recorded tracks. Every note plays exactly once per orbit, all from the same simulation.

- The **visuals are integral**—the grid you see isn’t just decoration; it’s the actual gravitational field, recalculated every frame based on all the stars.

- The **interface is intuitive**: tap empty space to create a star with a nearby orbiting body, tap a star to add another orbiting object, drag a star to reposition it, or hold a star to remove it.

## Features

- **Realistic gravity simulation**—each body interacts with every star through physics, producing natural-looking orbits.

- **Live music**—built with Web Audio, generating notes from the orbits, with stereo panning that matches the position.

- **Dynamic grid**—a visual mesh that shows how gravity flows around your stars.

- **Absorption & growth**—when bodies are eaten by stars, you see particle bursts, hear sound effects, and watch stars evolve.

- **“Surprise me” mode**—creates a full, random system for you to explore.

- **No fuss setup**—just three files, works offline, no dependencies needed.

## How to play

You probably don’t need instructions to enjoy Orbitune, but here’s a quick rundown:

| Gesture | Effect |
|---|---|
| Tap or click on empty space | Drops a new star with a single orbiting body |
| Tap or click on a star | Adds another orbiting body around it |
| Drag a star | Moves it—your bodies’ orbits shift in real time |
| Hold down a star | Deletes it |

At the bottom, the toolbar: **Surprise** resets the sky with a new system, **Grid** and **Trails** toggle visual layers, **Sound** mutes the audio, and the volume slider adjusts the sound level. **Clear** wipes everything away.

A star’s vertical position sets its pitch (higher up = higher note), while its horizontal position controls stereo panning.

## Getting it running

No server needed:

1. Double-click `index.html` and open in your browser, or

2. Run a local server, like:

   ```bash

   python3 -m http.server 8000

   ```

   then visit `http://localhost:8000`.

## The folder layout

```
orbitune/
├── index.html
├── style.css
├── script.js
├── screenshot.png
└── README.md
```

## A quick peek under the hood

- **Physics**—each frame, every body feels the pull of all stars (`F = G·m / r²`), updates its velocity and position, and tracks its angle around its main star. When it completes a full circle, that’s when a note plays.

- **Audio**—using a shared `AudioContext`, it mixes oscillators, noise, filters, and stereo panners to produce the soundscape.

- **Rendering**—a single 2D canvas gets redrawn every frame, showing glowing nebulae, twinkling stars, the gravity grid, particle effects, and orbiting bodies.

## Compatibility & performance

Works smoothly in all modern browsers—Chrome, Firefox, Safari, Edge. It relies on the Web Audio API’s `StereoPannerNode`, which is widely supported. To keep things snappy, the scene caps the number of stars and bodies, but it’s still plenty fun.

## Tuning and customization

Want to tweak the vibe? Everything that influences how it feels is at the top of `script.js`, like gravity strength (`G`), orbit ranges (`MIN_ORBIT`, `MAX_ORBIT`), population limits (`MAX_SUNS`, `MAX_PLANETS`), and the musical scale (`SCALE`, relative to `BASE_FREQ`). Small tweaks there can totally change the mood—personally, I like this version as it is, but feel free to experiment.

## License

MIT license—feel free to do whatever you like with it, just give me a shoutout!