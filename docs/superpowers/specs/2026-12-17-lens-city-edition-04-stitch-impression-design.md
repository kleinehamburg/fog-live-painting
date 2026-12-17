# Stitch / Impression: Edition 04 Design

Date: 2026-12-17
Status: Awaiting written-spec review

## Objective

Add **Edition 04 — Stitch / Impression**, a two-perspective Sino-French mutual-media artwork inside Lens City.

- **CHINA → FRANCE · Stitch Lens** uses Chinese mainstream-media reporting on France and renders it through Su embroidery.
- **FRANCE → CHINA · Impression Lens** uses French mainstream-media reporting on China and renders it through a Monet-inspired Impressionist method.

The perspectives share one 16:9 Edition 04 interface but keep independent live news pipelines, caches, deterministic generators, original-language source evidence, and dissolve behaviours. Lens City becomes **4 ACTIVE · 6 COMING SOON**.

## Naming

- Series: **Lens City / 《镜城》**
- Edition title: **Stitch / Impression**
- Chinese view: **Stitch Lens**
- French view: **Impression Lens**
- Perspective labels:
  - `CHINA → FRANCE`
  - `FRANCE → CHINA`

The interface is English. Quoted source material remains in Chinese or French.

## Perspective 1: China → France

### Source lens

Collect Chinese mainstream-media reporting on France from:

- Xinhua;
- People's Daily;
- China News Service;
- CCTV;
- China Daily;
- a Google News fallback restricted to those Chinese publisher domains.

Preserve Chinese title, summary, outlet, publication date, and source URL. Label evidence `Source text · Chinese`.

### Visual language: Stitch Lens

Generate original procedural Su embroidery:

- warm silk-satin ground with fine sheen and subtle woven texture;
- extremely fine split-silk threads and softly blended colour runs;
- satin stitch, long-and-short stitch, seed stitch, outline/couching stitch, and layered fill;
- luminous silk palette of pearl ivory, celadon, indigo, lotus pink, pomegranate red, tea gold, and blue-green;
- French subjects rendered as needlework: architecture, bridges, rivers, boulevards, vineyards, coast, trains, cafés, people, birds, and flowers;
- visible thread direction and stitch rhythm that create volume without a photorealistic finish;
- a quiet embroidered border or corner motif, never a fabricated maker's seal.

The work uses Su embroidery as a living visual language, not as a reproduction of one historical textile.

### News-to-embroidery mapping

The lead report controls:

- silk palette and tonal transitions;
- primary motif and balance of architecture, water, people, and landscape;
- stitch count, thread density, stitch length, and layering;
- direction of satin-stitch fields;
- distribution of seed stitches and couched outlines;
- gloss and highlight placement;
- composition axis and scale of the dominant embroidered element.

### Dissolve / Reinterpret: pulled thread

The sequence begins at one loose stitch:

1. a single continuous silk thread catches the light;
2. the thread begins to pull away;
3. stitches along its path loosen, lift, shorten, and vanish in order;
4. the loose thread curls, lengthens, and travels out of the frame;
5. all embroidered sections disappear into the empty satin ground;
6. a new embroidery is generated from the same report.

The effect must read as one thread being withdrawn and undoing the stitching, not as a fade or particle explosion. Reduced motion uses a slower direct stitch-removal wipe.

## Perspective 2: France → China

### Source lens

Collect French mainstream-media reporting on China from:

- Le Figaro;
- Le Monde;
- France 24;
- RFI;
- Libération;
- a Google News fallback restricted to those French publisher domains.

Preserve French title, summary, outlet, publication date, and source URL. Label evidence `Source text · French`.

### Visual language: Impression Lens

Generate original Monet-inspired Impressionist paintings:

- short, broken brushstrokes and layered dabs of colour instead of hard outlines;
- wet-in-wet transitions, complementary colour vibration, and optical mixing;
- plein-air light, changing time of day, water reflections, garden air, mist, and weather;
- flickering surfaces of rivers, harbours, rail stations, city boulevards, gardens, fields, and crowds;
- coloured shadows and highlights built from adjacent strokes rather than black outlines;
- a porous, breathing edge between forms and atmosphere.

The work adopts an Impressionist method. It does not reproduce a specific Monet painting, signature, or identifiable composition.

### News-to-painting mapping

The selected report controls:

- time-of-day light and dominant colour key;
- palette temperature and complementary accents;
- stroke length, width, direction, spacing, and density;
- atmospheric veil, humidity, reflection, and horizon softness;
- motif balance among city, water, industry, garden, port, and human activity;
- spatial clustering and the momentary focal area.

### Dissolve / Reinterpret: atmospheric blur and mist

The image dissolves through optical softening:

1. sharp dabs begin to drift and widen;
2. edges lose focus while complementary colours bloom into one another;
3. water and sky colours merge into horizontal airy bands;
4. a soft mist veil rises over the canvas and lowers contrast;
5. the picture is reduced to luminous atmosphere;
6. a new impression condenses from the same report.

There must be no abrupt solid overlay. Reduced motion shortens this into a gentle defocus and fade.

## Combined Interface

Edition 04 uses a single 16:9 shell:

- fixed top-centre perspective switch;
- `CHINA → FRANCE` and `FRANCE → CHINA`;
- active layer fades in over 700 ms;
- switching preserves each generated image;
- query values: `perspective=cn-fr` and `perspective=fr-cn`;
- unknown values resolve to `cn-fr`;
- iframe state messages stop background animation without losing artwork.

## Application Architecture

Create:

`mirror-city/editions/edition-04-stitch-impression/`

Routes:

- `/` — Edition 04 shell;
- `/stitch/` — Chinese Su embroidery renderer;
- `/stitch/api/world`, `/stitch/api/refresh`, `/stitch/api/health`;
- `/impression/` — French Impressionist renderer;
- `/impression/api/world`, `/impression/api/refresh`, `/impression/api/health`;
- `/shared/` — deterministic utilities;
- `/api/health` — aggregate status.

The service follows the proven combined-service pattern used by Editions 02 and 03, with separate caches for both perspectives.

## Snapshot Contracts

### Stitch Lens

- edition: `edition-04`
- perspective: `cn-fr`
- lens: `Chinese mainstream media`
- subject: `France`
- sourceLanguage: `zh-CN`
- visualStyle: `su-embroidery`
- dissolveStyle: `pulled-thread-unravel`

### Impression Lens

- edition: `edition-04`
- perspective: `fr-cn`
- lens: `French mainstream media`
- subject: `China`
- sourceLanguage: `fr-FR`
- visualStyle: `monet-inspired-impressionism`
- dissolveStyle: `atmospheric-blur-mist`

Both snapshots include source, original-language article, deterministic seed, mapped theme, reasoning terms, source errors, and live/cached/demo status.

## Edition Registry and Suite

Edition 04 becomes active:

- title: `Stitch / Impression`;
- lens: `Sino-French mutual media lens`;
- subject: `France / China`;
- port: `4322`;
- visual style: `Su embroidery and Monet-inspired Impressionist painting`;
- dissolve style: `pulled thread and atmospheric blur`.

The suite becomes **4 ACTIVE · 6 COMING SOON**, with a split thumbnail showing a silk-stitched flower/scene on one half and soft Impressionist colour dabs and water light on the other.

## Deployment

- Add Render Web Service `mirror-city-edition-04` from `mirror-city/editions/edition-04-stitch-impression`.
- Public URL: `https://mirror-city-edition-04.onrender.com/`.
- Add `EDITION_04_URL` to the suite service.
- Keep Editions 01–03 unchanged.
- Extend the keep-awake workflow to warm Edition 04 as well.

## Error Handling

- One perspective failing must not prevent the shell or other perspective from loading.
- A failed refresh retains the previous successful snapshot as `cached`.
- First-run failure displays a labelled `demo`.
- French RSS must preserve accents and punctuation: `é`, `è`, `ê`, `à`, `ç`, `œ`, guillemets, apostrophes, and HTML entities.
- Oversized or malformed responses are rejected safely.

## Accessibility and Reduced Motion

- Perspective controls have visible focus and selected state.
- Canvas has a descriptive accessible label.
- Pause stops motion without losing state.
- Reduced motion replaces rapid pull/blur with calm sequential removal or gentle fade.
- Meaning is not carried by colour alone; source evidence remains DOM text.

## Testing

Automated tests must cover:

1. Chinese and French relevance scoring;
2. hybrid Chinese source collection and French accent-safe RSS parsing;
3. snapshot validation for both perspectives;
4. deterministic Su embroidery planning and keyword mapping;
5. stitch geometry, pulled-thread order, complete unravel, and reduced-motion fallback;
6. deterministic Impressionist palette, stroke, and light planning;
7. blur/mist progression, full dissipation, and reduced-motion fallback;
8. combined routes and failure isolation;
9. shell toggle, query normalization, and iframe messages;
10. registry state: four active and six reserved editions;
11. suite URLs and thumbnail selection;
12. full existing Lens City, Fog, and Voice Trace tests.

## Non-goals

- Do not copy a specific Su embroidery artifact or Monet painting.
- Do not use fabricated embroidery seals, Monet signature, or estate branding.
- Do not present either view as an objective national portrait.
- Do not add audio.
- Do not alter Edition 01–03.
- Do not blend embroidery and Impressionism into one image.

## Success Criteria

- Edition 04 appears as the fourth active lens and opens from the suite.
- China's view of France is visibly Su embroidery and unravels through a single pulled silk thread.
- France's view of China is visibly Impressionist and dissolves through progressive blur and luminous mist.
- Both views show live/cached original-language reports.
- The suite reports `4 ACTIVE · 6 COMING SOON`.
- All older artworks remain operational.
