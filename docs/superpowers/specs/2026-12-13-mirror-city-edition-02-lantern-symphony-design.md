# Lantern / Symphony: Edition 02 Design

Date: 2026-12-13
Status: Awaiting written-spec review

## Objective

Add **Edition 02 — Lantern / Symphony**, a two-perspective Sino-German mutual-media work.

- **CHINA → GERMANY** uses Chinese mainstream-media reporting on Germany as its source. The resulting image is rendered as **Lingnan folk painting with Shunde fish lanterns**.
- **GERMANY → CHINA** uses German mainstream-media reporting on China as its source. The result is an original audiovisual composition built from **German classical symphonic language**, with synchronized instruments, colour, movement, and form.

The two perspectives live in one Edition 02 interface, preserve their original-language source evidence, and have independent news pipelines and dissolve behaviours. The ten-lens suite becomes **2 ACTIVE · 8 COMING SOON**.

## User Experience

Edition 02 occupies a single 16:9 stage with a fixed segmented perspective control:

- `CHINA → GERMANY`
- `GERMANY → CHINA`

The selected view fades in over 700 ms. The inactive view remains loaded so switching back preserves its generated scene and evidence state. The active perspective is stored in the query string:

- `/` or `/?perspective=cn-de` opens China's view of Germany.
- `/?perspective=de-cn` opens Germany's view of China.
- Unknown values resolve to `cn-de`.

The interface remains English. Source quotations remain in their original Chinese or German.

## Perspective 1: China → Germany

### Source lens

Chinese mainstream-media reporting on Germany is collected from:

- Xinhua;
- CCTV;
- China Daily;
- a German-focused headline search restricted to Chinese mainstream domains as a fallback.

The selected report keeps its Chinese title, Chinese summary, publication date, outlet, and original article link.

### Visual language

The scene uses **Lingnan folk painting** as its artistic grammar, with **Shunde fish lanterns** as the recurring central motif.

The visual system draws from:

- mineral reds, jade greens, ochre, gold, indigo, and warm lantern light;
- flattened spatial layers and decorative perspective;
- bold folk-painting outlines, repeated ornamental patterns, and auspicious motifs;
- water-town bridges, arcades, ancestral-hall facades, riverside steps, boats, and festival crowds;
- bamboo fish-lantern frames, translucent paper skins, painted scales, glowing fins, lantern poles, and procession routes.

The result is not a literal reconstruction of a historical painting or an ethnographic illustration. It is a contemporary generated scene in which Lingnan folk painting becomes the lens through which German political, industrial, social, or cultural subjects are imagined.

### News-to-image mapping

The lead article's keywords and theme control:

- fish-lantern count, scale, colour, and direction;
- scale patterns and fin motifs;
- river and procession-route geometry;
- bridge, pavilion, hall, and market density;
- crowd roles, boats, flags, instruments, and festival activities;
- the visual prominence of the lead subject;
- palette temperature and decorative rhythm.

### Dissolve / Reinterpret

The Chinese view uses a **water-ripple dissolve**:

1. several impact points appear across the river and wet ground;
2. elliptical ripples expand and overlap;
3. the painted image refracts, wets, blurs, and fragments along the ripple fronts;
4. lantern reflections stretch and break into floating colour;
5. the scene is carried outward by the ripples and replaced by a new interpretation of the same report.

Reduced-motion mode replaces wave propagation with a short wet fade while retaining the ripple still image.

## Perspective 2: Germany → China

### Source lens

German mainstream-media reporting on China is collected from:

- Frankfurter Allgemeine Zeitung;
- Deutsche Welle;
- Deutschlandfunk;
- additional German-language publisher feeds where available;
- a China-focused headline search restricted to German mainstream domains as a fallback.

The selected report keeps its German title, German summary, publication date, outlet, and original article link.

### Visual language

The Chinese subject is interpreted through the structure of a **German classical symphony**:

- staves, bar lines, score marks, rests, dynamics, and rehearsal annotations;
- orchestral seating and spatialized instrument groups;
- string families as long flowing lines;
- woodwinds as bright points and breathing curves;
- brass as architectural blocks and strong colour fields;
- timpani and percussion as event nodes and expanding rings;
- counterpoint as layered roads and crowd motion;
- tutti passages as concentrated city-wide visual structures.

The scene is not an illustration of a concert hall. It is a city whose architecture, movement, and evidence hierarchy are generated as if the report were being scored for an orchestra.

### News-to-music mapping

The lead article produces a deterministic original motif. Its theme and keywords control:

- key centre and modal colour;
- tempo, metre, and rhythmic density;
- instrumentation and entrance order;
- register, interval tension, and harmonic density;
- dynamics and articulation;
- the relationship among strings, woodwinds, brass, and percussion.

No existing recording or copyrighted performance is used. The audio is synthesized in the browser with the Web Audio API from an original generated motif. The work refers to the symphonic tradition rather than quoting a specific composition.

### Audio behaviour

- Audio is muted by default.
- No `AudioContext` is created before an explicit user gesture.
- A visible `SOUND ON` control enables audio.
- When enabled, the current motif plays in a restrained loop and responds to scene motion.
- Switching away from the German view fades audio to silence without losing the enabled preference.
- Returning to the German view resumes only after a user interaction if the browser requires it.
- Pause stops visual motion and audio together.
- If Web Audio is unavailable, the visual composition remains fully functional and an `AUDIO UNAVAILABLE` status is shown.

### Dissolve / Reinterpret

The German view uses an **orchestral exit**:

1. instrument groups enter one by one and illuminate their corresponding marks;
2. strings thin into a single sustained line;
3. woodwinds and brass accumulate short answering gestures;
4. percussion places the final structural accents;
5. all groups converge in a single original tutti chord;
6. the score grid collapses inward and the image falls silent before the next interpretation begins.

Reduced-motion mode compresses the sequence to a short choral fade with no rapid spatial movement.

## Combined Architecture

Create a new combined application at:

`mirror-city/editions/edition-02-lantern-symphony/`

It follows the composition pattern established by Dual Mirror:

- `/lantern/` serves the China-to-Germany renderer;
- `/score/` serves the Germany-to-China renderer;
- `/shared/` serves shared deterministic utilities;
- `/api/health` reports both perspectives;
- `/` serves the 16:9 perspective shell.

Each perspective owns:

- a source collector;
- a filter and relevance scorer;
- a theme mapper;
- a snapshot builder;
- a cache file;
- a deterministic scene planner;
- a dissolve controller;
- a source-evidence panel.

The China view also owns a procedural fish-lantern renderer and ripple simulation. The Germany view also owns a deterministic score engine, visual orchestration system, and Web Audio synthesizer.

## Data and News Reliability

Each perspective uses a live/cached/demo state.

- A successful refresh writes a perspective-specific cache.
- A failed refresh retains the previous successful snapshot as `cached`.
- First-run failure shows a clearly labelled `demo` scene.
- One perspective failing must not prevent the other perspective or the shell from loading.
- Source collection failures are recorded without exposing stack traces.
- Reports older than seven days are deprioritized.
- Headlines with primary subject terms in the title outrank incidental mentions.

## Edition Registry and Suite

Edition 02 becomes active:

- title: `Lantern / Symphony`;
- lens: `Sino-German mutual media lens`;
- subject: `Germany / China`;
- port: `4319`;
- visual style: `Lingnan fish-lantern and symphonic score dual work`;
- dissolve style: `water ripples and orchestral exit`;
- status: `active`.

Edition 01 remains active. Editions 03–10 remain coming soon. The suite loads both active edition URLs and shows **2 ACTIVE · 8 COMING SOON**.

## Deployment

The existing local port `4319` and public Edition 02 URL become the entry point for Lantern / Symphony.

The existing `mirror-city-edition-02` Render service is repurposed to run the new application. The previous drip renderer remains in the repository because Dual Mirror reuses it, but it is no longer the Edition 02 product entry point.

No new public local port is introduced.

## Accessibility and Safety

- All controls expose keyboard focus and accessible names.
- Sound is never required to understand the work or its source evidence.
- Perspective buttons expose selected state.
- The current perspective and sound state are announced visually and through ARIA live regions.
- Reduced-motion preferences affect scene motion, dissolves, and transition timing.
- Source evidence clearly states that the result is an artistic interpretation, not an objective national portrait.
- No direct copying of a named folk painting, existing recording, orchestra logo, artist signature, or political symbol is permitted.

## Testing

Automated tests must cover:

1. Chinese-source parsing and German relevance selection;
2. German-source RSS parsing and China relevance selection;
3. live snapshot validation for both perspectives;
4. source-language preservation;
5. fish-lantern planning determinism and keyword-driven variation;
6. ripple dissolve phases and reduced-motion fallback;
7. score generation determinism and instrument-family mapping;
8. audio disabled by default and no AudioContext before opt-in;
9. orchestral dissolve sequencing and reduced-motion fallback;
10. combined route mounting and failure isolation;
11. perspective query normalization and shell switching;
12. registry showing two active and eight coming-soon lenses;
13. suite loading both active edition URLs;
14. all existing Edition 01, Fog, and Voice Trace tests.

## Non-goals

- Do not make a documentary about Germany or China.
- Do not use generated photorealistic national stereotypes.
- Do not quote existing symphonic recordings or identifiable compositions.
- Do not reproduce a specific historical Lingnan painting.
- Do not make sound autoplay before user consent.
- Do not merge the two perspectives into one hybrid aesthetic.
- Do not remove the existing Dual Mirror drip renderer that Edition 01 depends on.

## Success Criteria

- Edition 02 provides a clear Chinese-to-German and German-to-Chinese toggle.
- Each view displays a live report, original-language source evidence, and a distinct national art form.
- Shunde fish lanterns are visible and structurally central in the Chinese view.
- The German view is meaningfully organized by orchestral sound and visual language, not merely decorated with music notes.
- Both dissolve actions feel materially connected to their art forms.
- The suite exposes two active lenses and eight reserved lenses.
- All prior artwork remains operational.
