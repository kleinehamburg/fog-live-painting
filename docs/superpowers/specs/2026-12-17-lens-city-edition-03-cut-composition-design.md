# Cut / Composition: Edition 03 Design

Date: 2026-12-17
Status: Awaiting written-spec review

## Objective

Add **Edition 03 — Cut / Composition**, a two-perspective Sino-Russian mutual-media artwork inside Lens City.

- **CHINA → RUSSIA · Paper Lens** uses Chinese mainstream-media reporting on Russia. The result is generated through Chinese traditional paper-cutting.
- **RUSSIA → CHINA · Composition Lens** uses Russian mainstream-media reporting on China. The result is generated through a Kandinsky-inspired non-objective language of points, lines, planes, colour, and tension.

The perspectives share one Edition 03 interface but retain independent news pipelines, caches, art generators, source evidence, and dissolve behaviours. Lens City becomes **3 ACTIVE · 7 COMING SOON**.

## Naming

- Series: **Lens City / 《镜城》**
- Edition 03 title: **Cut / Composition**
- Chinese view title: **Paper Lens**
- Russian view title: **Composition Lens**
- Perspective labels:
  - `CHINA → RUSSIA`
  - `RUSSIA → CHINA`

The interface remains English. Source material remains in its original language.

## Perspective 1: China → Russia

### Source lens

Collect Chinese mainstream-media reporting on Russia from:

- Xinhua;
- People's Daily;
- China News Service;
- CCTV;
- China Daily;
- a Google News fallback restricted to those publisher domains when direct feeds contain no Russia-related report.

Preserve the Chinese title, summary, outlet, publication date, and original report link. Label the evidence `Source text · Chinese`.

### Visual language: Paper Lens

The image uses Chinese traditional paper-cutting as its visual grammar:

- saturated vermilion, cinnabar, ink red, and warm xuan-paper ground;
- positive/negative paper relationships and crisp cut edges;
- symmetrical window-flower structures, radial mandalas, sawtooth motifs, crescent cuts, cloud curls, water lines, and floral perforations;
- flat silhouettes of buildings, trains, bridges, towers, industrial structures, rivers, crowds, flags, birds, and trees;
- layered fields of cut paper that suggest depth without realistic perspective;
- large paper forms connected by hand-cut lattices and narrow uncut bridges.

The result is a contemporary generated artwork in the language of Chinese traditional paper-cutting, not a reproduction of one historical work and not an ethnographic diagram.

### News-to-paper mapping

The selected report and its keywords control:

- primary motif and dominant silhouette;
- symmetry axis and overall compositional frame;
- paper-piece count, perforation density, and lattice complexity;
- architectural and industrial motifs;
- human figures, vehicles, birds, and landscape patterns;
- colour balance between red paper and empty paper ground;
- the size and location of the leading cut-paper form;
- which region remains connected and which is intentionally severed.

### Dissolve / Reinterpret: segmented cutting

The Chinese view uses a paper-cut removal sequence:

1. the current image is divided into interlocking paper regions along real cut contours;
2. a moving cut front enters and sequentially severs pieces from the whole;
3. each severed piece separates, tips, swings, rotates, and falls under gravity;
4. pieces leave the bottom of the frame at different speeds;
5. the backing paper remains empty and visible;
6. a new cut-paper composition is generated from the same report.

The sequence must feel like cut paper falling, not like glass shattering or particle noise. Reduced motion shortens the sequence to a staged downward slide and fade.

## Perspective 2: Russia → China

### Source lens

Collect Russian mainstream-media reporting on China from:

- TASS;
- RIA Novosti;
- Kommersant;
- RBK;
- Lenta.ru;
- additional tested Russian-language publisher feeds where appropriate;
- a Google News fallback restricted to Russian mainstream domains when direct feeds contain no China-related report.

Preserve the Russian title, summary, outlet, publication date, and original report link. Label the evidence `Source text · Russian`.

### Visual language: Composition Lens

The image uses a Kandinsky-inspired non-objective vocabulary:

- points as isolated events, signals, and accents;
- lines as movement, direction, and tension;
- planes as emotional and structural fields;
- circles, arcs, triangles, checker fields, parallel strokes, free curves, and intersecting diagonals;
- pure colour relationships, warm/cool opposition, transparency, and overlapping fields;
- balance between dense clusters and empty space;
- non-perspectival space organized by rhythm, weight, direction, and inner resonance.

The work adopts an abstract method rather than copying a specific painting. It does not reproduce an identifiable composition, signature, or trademark arrangement.

The image is not an illustration of abstract art placed over a conventional city. The reported subject is present through its structural traces: how issues cluster, collide, radiate, stabilize, or break apart.

### News-to-composition mapping

The selected report controls:

- dominant colour key and accent colours;
- number and scale of points, lines, and planes;
- geometric family: circles, triangles, arcs, grids, or free curves;
- dominant diagonal or rotational axis;
- density, contrast, tension, and open space;
- clustering of events and the relationship among figure groups;
- visual rhythm derived from keyword count, sentence length, and report theme.

### Dissolve / Reinterpret: escaping points, lines, and planes

The Russian view uses a coordinated flight sequence:

1. a brief compression pulls elements toward several temporary centres;
2. points, lines, and planes acquire independent direction, speed, rotation, and acceleration;
3. small elements dart out first while larger planes tip and slide away;
4. lines whip, curl, fracture, and trail beyond the canvas edge;
5. the elements disperse outward like a crowd suddenly scattering;
6. the canvas empties and a new composition is generated from the same report.

The escape must read as movement into surrounding space, not as an explosion. Reduced motion replaces rapid trajectories with a short outward fade and slide.

## Combined Interface

Edition 03 uses a single 16:9 shell with two embedded renderer surfaces and a fixed top-centre switch:

- `CHINA → RUSSIA`
- `RUSSIA → CHINA`

The active view fades in over 700 ms. Switching does not regenerate the hidden view. Query parameters:

- `/` or `/?perspective=cn-ru` opens Paper Lens;
- `/?perspective=ru-cn` opens Composition Lens;
- unknown values resolve to `cn-ru`.

The shell posts perspective state to both iframes so hidden views can stop expensive motion without losing their current artwork.

## Application Architecture

Create:

`mirror-city/editions/edition-03-cut-composition/`

Route layout:

- `/` — Edition 03 shell;
- `/paper/` — Chinese paper-cut renderer;
- `/paper/api/world`, `/paper/api/refresh`, `/paper/api/health`;
- `/composition/` — Russian abstract renderer;
- `/composition/api/world`, `/composition/api/refresh`, `/composition/api/health`;
- `/shared/` — deterministic utilities;
- `/api/health` — aggregate perspective health.

The application reuses the proven combined-server pattern from Edition 02, with independent service instances and separate cache directories.

## Snapshot Contracts

### Paper Lens

- edition: `edition-03`
- perspective: `cn-ru`
- lens: `Chinese mainstream media`
- subject: `Russia`
- sourceLanguage: `zh-CN`
- visualStyle: `chinese-paper-cut`
- dissolveStyle: `segmented-cut-fall`

### Composition Lens

- edition: `edition-03`
- perspective: `ru-cn`
- lens: `Russian mainstream media`
- subject: `China`
- sourceLanguage: `ru-RU`
- visualStyle: `kandinsky-inspired-nonobjective`
- dissolveStyle: `point-line-plane-escape`

Both snapshots contain a source, original-language article, deterministic seed, mapped theme, reasoning terms, fetch errors, and a live/cached/demo status.

## Edition Registry and Suite

Edition 03 becomes active:

- title: `Cut / Composition`;
- lens: `Sino-Russian mutual media lens`;
- subject: `Russia / China`;
- port: `4321`;
- visual style: `Chinese paper-cutting and Kandinsky-inspired non-objective composition`;
- dissolve style: `segmented paper cut fall and point-line-plane escape`.

The suite becomes **3 ACTIVE · 7 COMING SOON**. It receives `EDITION_03_URL` and renders a split thumbnail: red paper-cut lattice on one half and Kandinsky-inspired circles, diagonals, and planes on the other.

## Deployment

- Add a new Render Web Service named `mirror-city-edition-03` from `mirror-city/editions/edition-03-cut-composition`.
- Public URL: `https://mirror-city-edition-03.onrender.com/`.
- Add `EDITION_03_URL` to the suite service.
- Keep Edition 01 and Edition 02 unchanged.
- Extend the scheduled keep-awake workflow to request the suite and the three active edition health endpoints with bounded retries.

## Error Handling

- One perspective failing must not prevent the shell or the other perspective from loading.
- Each service retains its last successful snapshot as `cached` after a failed refresh.
- First-run failures display a clearly labelled `demo` artwork.
- Oversized or malformed feeds are rejected without crashing the service.
- Russian RSS must correctly preserve Cyrillic text and decode HTML entities/CDATA.
- Unknown query values resolve to `cn-ru`.

## Accessibility and Reduced Motion

- Perspective buttons expose selected state and visible focus.
- Canvas scenes have descriptive labels and source evidence remains readable as DOM text.
- Pause stops animation without losing state.
- Reduced-motion mode shortens both dissolve sequences and removes fast spatial trajectories.
- Colour is not the only carrier of meaning in either view.

## Testing

Automated tests must cover:

1. Chinese and Russian relevance filters;
2. Chinese HTML/RSS collection and Russian Cyrillic RSS parsing;
3. live snapshot validation for both perspectives;
4. deterministic paper-cut generation and keyword-driven variation;
5. segmented cut geometry, piece detachment order, falling trajectory, and reduced-motion fallback;
6. deterministic Kandinsky-inspired composition generation and keyword mapping;
7. independent velocities, outward escape trajectories, complete exit, and reduced-motion fallback;
8. combined route mounting and single-perspective failure isolation;
9. shell toggle, URL normalization, and iframe state messaging;
10. registry state with three active and seven reserved lenses;
11. suite URLs and 3-active status;
12. all existing Lens City, Fog, and Voice Trace tests.

## Non-goals

- Do not copy a specific paper-cut artwork or a specific Kandinsky painting.
- Do not use Kandinsky's signature or estate branding.
- Do not present either image as an objective portrait of Russia or China.
- Do not add audio unless separately requested.
- Do not alter Edition 01 or Edition 02's visual languages or URLs.
- Do not merge paper-cutting and non-objective abstraction into one hybrid scene.

## Success Criteria

- Edition 03 appears as the third active lens and opens from the suite.
- China's view of Russia is unmistakably Chinese paper-cutting and uses segmented falling-cut dissolution.
- Russia's view of China is unmistakably built from points, lines, planes, colour, and tension, and uses coordinated outward escape dissolution.
- Both perspectives retain live/cached evidence in original languages.
- The suite reports `3 ACTIVE · 7 COMING SOON`.
- Existing artworks remain fully operational.
