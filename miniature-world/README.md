# Mirror City: A Reported American Day

A flat 16:9 Chinese ink-wash urban map generated from U.S.-related reporting in Chinese media.

The work separates:

- **Lens:** Chinese mainstream media
- **Subject:** The United States
- **City:** Meridian, a fictional composite American city
- **Style:** Contemporary Chinese ink-wash urban map
- **Dissolve:** Ink bleed and Chinese fireworks

It is an artistic translation of a reported perspective, not an objective representation of the United States.

## Run

Requires Node.js 22 or newer. There are no third-party dependencies.

```bash
cd /Users/fengrunze/Documents/ChatGPT/art\ project
node miniature-world/server/index.js
```

Open:

```text
http://127.0.0.1:4318
```

## Visual direction

- Flat 1920 × 1080 canvas; no 3D scene, orbit camera, volume walls or depth sorting.
- Warm xuan-paper ground, ink washes, dry brush, flying-white, short texture strokes and splatter.
- Rivers, roads, rail and bridges form the city skeleton.
- Buildings appear as ink masses and roof marks, not architectural models.
- English map annotations use a restrained architectural-catalogue style.
- Each news category changes composition bias, ink mood and stroke pattern.

Core news-to-ink mappings:

- Federal Politics → upright central axis and heavy civic ink
- Economy & Finance → diagonal flow and dense financial blocks
- Technology → open grid and precise geometric marks
- Industry & Infrastructure → dry brush, rail lines and harbor marks
- Society & Rights → scattered people marks and open public space
- Climate & Disaster → wet bleed, broken strokes and splatter
- Culture & Media → curved expressive lines and clustered activity

## Data and language

Sources remain:

- Xinhua world news: <https://www.news.cn/world/>
- CCTV world news: <https://news.cctv.com/world/>
- China Daily Chinese world news: <https://world.chinadaily.com.cn/>

Only U.S.-related reports enter the candidate pool. The original Chinese headline and summary are preserved and marked `Source text · Chinese`. Controls, map labels and explanatory text are English.

## Interaction

- Drag: pan across the flat ink map
- Scroll / pinch: zoom from 0.9× to 2.2×
- Hover: ink-halo highlight and English object label
- Click: source evidence and ink translation
- `Space`: pause / resume
- `H`: hide / show interface
- `F`: fullscreen
- `D`: dissolve and reinterpret
- `Esc`: close details

There is no camera rotation. The view behaves like a horizontal painted scroll.

## Dissolve

`DISSOLVE & REINTERPRET` keeps the same report and creates a new ink composition.

The animation proceeds through wet-edge bleed, ink bloom, paper dissolution, ink drops, fiber strands, gold-red/blue-green fireworks and a clean paper reform. It avoids fireballs, blast waves, rubble and injury imagery.

Reduced-motion mode replaces particles with a short fade and still generates a new deterministic composition.

## Status and cache

- `LIVE`: generated from the current U.S.-related reports.
- `CACHED`: refresh failed; showing the latest successful v3 snapshot.
- `DEMO`: no usable report; showing the English-labelled demonstration ink map.

Cache:

```text
miniature-world/data/latest-world.json
```

Snapshot `version: 3` and `profileVersion: "mirror-city-ink-v1"` are required. Older architectural or Tang caches are ignored.

## Tests

```bash
cd miniature-world
node --test
```

Tests cover U.S. filtering, ink grammar, v3 cache migration, flat-scene determinism, procedural brush primitives, 2D pan/zoom, ink dissolve, reduced-motion behavior, English UI contracts and existing repo artwork regressions.

## Design documents

- `docs/superpowers/specs/2026-12-12-mirror-city-ink-design.md`
- `docs/superpowers/plans/2026-12-12-mirror-city-ink.md`

## Note

Earlier Tang and three-dimensional architectural versions remain in Git history. The active `4318` artwork is now the flat ink-wash edition.
