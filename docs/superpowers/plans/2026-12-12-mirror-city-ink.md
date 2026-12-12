# Mirror City Flat Ink-Wash Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Mirror City’s 3D architectural scene with a deterministic 16:9 flat Chinese ink-wash urban map, preserving the Chinese-media lens, U.S. subject, English interface, source evidence, and same-story firework reinterpretation.

**Architecture:** Keep the existing news filter, theme extraction, cache service, local server, and English overlay. Replace the scene, projection, camera, renderer, and dissolve subsystems with 2D ink-specific modules that plan directly in 1920 × 1080 coordinates and draw with procedural wet ink, dry brush, flying-white, texture dots, paper fibers, and red seal accents.

**Tech Stack:** Node.js 22+, native `fetch`, `node:test`, native ES modules, HTML, CSS, Canvas 2D; no third-party dependencies.

**Spec:** `docs/superpowers/specs/2026-12-12-mirror-city-ink-design.md`

## Global Constraints

- Snapshot `version` is exactly `3`.
- `status` is exactly one of `live`, `cached`, `demo`.
- `lens` remains `Chinese media`; `subject` remains `United States`.
- `cityProfile` remains `meridian-composite-us`.
- `visualStyle` is `chinese-ink-urban-map`; `renderMode` is `flat-2d`.
- `dissolveStyle` is `ink-fireworks`.
- `contentLanguage` is `zh-CN`; `uiLanguage` is `en`.
- The default renderer uses no 3D projection, yaw, pitch, volume side walls, depth sorting, or orbit camera.
- The logical canvas is 1920 × 1080 and the displayed frame is exactly 16:9.
- Every visible interface label, map annotation, object label, and error message is English.
- Chinese source titles and summaries are preserved and marked `Source text · Chinese`.
- Ink textures and layouts are deterministic for the same snapshot and seed.
- Reduce-motion mode replaces particles with fade/wash transitions.
- No third-party runtime or test dependencies.
- Existing Fog and Voice Trace behavior and ports remain unchanged.

## Review Focus

- A legacy v2 3D snapshot in cache: it must be ignored and never leak yaw, depth, corners, or 3D building data into the ink scene.
- A city scene with many buildings: brush strokes must remain deterministic and must not regenerate random jitter every frame.
- A 2D zoom near the canvas edge: the view must clamp so the frame never exposes blank space outside the intended paper.
- A news category with few physical objects: the planner must still produce recognizable roads, waterways, blocks, annotations, people, and daily activity marks.
- A repeated dissolve click: the second activation must be ignored while ink bleed/fireworks/reinterpretation is active.
- Reduced-motion viewers: they must receive a new deterministic layout without particle bursts, and the source text must remain intact.

---

### Task 1: Ink snapshot v3, profile metadata, and cache migration

**Files:**
- Modify: `miniature-world/shared/profile.js`
- Modify: `miniature-world/server/snapshot.js`
- Modify: `miniature-world/server/world-service.js`
- Modify: `miniature-world/data/demo-world.json`
- Modify: `miniature-world/test/snapshot.test.js`
- Modify: `miniature-world/test/world-service.test.js`

**Interfaces:**
- Consumes: existing `MIRROR_CITY_PROFILE`, `validateSnapshot`, `createWorldService`.
- Produces: profile fields `visualStyle: "chinese-ink-urban-map"`, `renderMode: "flat-2d"`, `dissolveStyle: "ink-fireworks"`, `version: 3`; v3 cache validation.

- [ ] **Step 1: Update failing v3 snapshot tests**

```js
const validV3 = {
  version: 3,
  status: 'demo',
  day: '2026-12-12',
  lens: 'Chinese media',
  subject: 'United States',
  cityProfile: 'meridian-composite-us',
  visualStyle: 'chinese-ink-urban-map',
  renderMode: 'flat-2d',
  dissolveStyle: 'ink-fireworks',
  contentLanguage: 'zh-CN',
  uiLanguage: 'en',
  generatedAt: '2026-12-12T00:00:00.000Z',
  fetchedAt: null,
  source: { name: 'Mirror City demo', url: '', publishedAt: null },
  article: { title: '演示：中国媒体中的美国一日', summary: '当前没有可用的美国相关报道。', url: '' },
  theme: {
    id: 'federal-hearing', label: 'Federal Hearing', category: 'politics',
    district: 'Meridian Federal District', hero: 'civic-hearing-hall',
    palette: ['#4b4a45', '#7f877f', '#d8d3c7', '#9d3e33'],
    supporting: ['courthouse', 'media-plaza'],
    people: ['official', 'journalist'],
    traffic: ['black-sedan', 'bus'],
    activities: ['hearing', 'commuting'],
    motif: ['column', 'microphone']
  },
  reasoning: { matchedTitleTerms: [], matchedSummaryTerms: [], categoryScore: 0, fallback: true },
  seed: 123
};

assert.equal(validateSnapshot(validV3).ok, true);
assert.equal(validateSnapshot({ ...validV3, version: 2 }).ok, false);
assert.equal(validateSnapshot({ ...validV3, renderMode: 'pseudo-3d' }).ok, false);
assert.equal(validateSnapshot({ ...validV3, dissolveStyle: 'chinese-fireworks' }).ok, false);
```

- [ ] **Step 2: Update cache migration tests**

```js
test('ignores a v2 architectural-watercolor cache', async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'mirror-ink-'));
  await writeFile(join(dataDir, 'latest-world.json'), JSON.stringify({ ...demoV3, version: 2 }));
  const service = createWorldService({ dataDir, collect: async () => ({ articles: [], errors: [] }), build: () => demoV3, now: () => new Date('2026-12-12T01:00:00.000Z') });
  await service.init();
  assert.equal(service.getCurrent().version, 3);
  await rm(dataDir, { recursive: true, force: true });
});
```

- [ ] **Step 3: Run tests to verify failure**

Run: `cd miniature-world && node --test test/snapshot.test.js test/world-service.test.js`  
Expected: FAIL because profile and validator still expect version 2 architectural fields.

- [ ] **Step 4: Implement profile and validator changes**

```js
export const MIRROR_CITY_PROFILE = Object.freeze({
  id: 'mirror-city-ink-v1',
  version: 3,
  lens: 'Chinese media',
  subject: 'United States',
  cityProfile: 'meridian-composite-us',
  visualStyle: 'chinese-ink-urban-map',
  renderMode: 'flat-2d',
  dissolveStyle: 'ink-fireworks',
  contentLanguage: 'zh-CN',
  uiLanguage: 'en'
});
```

`validateSnapshot` must require every exact profile value, version 3, and keep all existing text/URL/theme bounds. `world-service` must write/require `profileVersion: "mirror-city-ink-v1"` and reject any older cache.

- [ ] **Step 5: Replace demo snapshot with a v3 ink example**

The demo title remains Chinese, while theme and interface labels use English. The seed stays deterministic.

- [ ] **Step 6: Run tests and commit**

Run: `cd miniature-world && node --test test/snapshot.test.js test/world-service.test.js`  
Expected: PASS.

```bash
git add miniature-world/shared/profile.js miniature-world/server/snapshot.js miniature-world/server/world-service.js miniature-world/data/demo-world.json miniature-world/test/snapshot.test.js miniature-world/test/world-service.test.js
git commit -m "feat: migrate Mirror City to ink snapshot v3"
```

---

### Task 2: Add ink grammar to U.S. themes

**Files:**
- Modify: `miniature-world/server/theme-engine.js`
- Modify: `miniature-world/test/theme-engine.test.js`

**Interfaces:**
- Consumes: existing U.S. `THEME_DEFINITIONS` and snapshot builder.
- Produces: each theme includes `inkMood`, `compositionBias`, `strokePattern`; snapshot v3 metadata.

- [ ] **Step 1: Write failing ink-grammar tests**

```js
test('themes carry deterministic ink composition rules', () => {
  const theme = extractTheme(article, 99);
  assert.match(theme.inkMood, /dense|open|wet|dry|heavy|sparse/);
  assert.ok(['central-axis', 'diagonal-flow', 'radial', 'grid', 'river-led'].includes(theme.compositionBias));
  assert.ok(Array.isArray(theme.strokePattern));
  assert.ok(theme.strokePattern.length >= 3);
});

test('snapshot v3 exposes flat ink render metadata', () => {
  const snapshot = buildWorldSnapshot({ articles: [article], day: '2026-12-12', now: new Date('2026-12-12T01:00:00Z'), errors: [], status: 'live' });
  assert.equal(snapshot.version, 3);
  assert.equal(snapshot.visualStyle, 'chinese-ink-urban-map');
  assert.equal(snapshot.renderMode, 'flat-2d');
  assert.equal(snapshot.dissolveStyle, 'ink-fireworks');
});
```

- [ ] **Step 2: Run to verify failure**

Run: `cd miniature-world && node --test test/theme-engine.test.js`  
Expected: FAIL because definitions lack ink grammar and builder emits v2 profile metadata.

- [ ] **Step 3: Add exact ink grammar fields**

Representative mappings:

```js
politics: { inkMood: 'heavy-upright', compositionBias: 'central-axis', strokePattern: ['long-vertical', 'ink-block', 'red-seal', 'dry-edge'] }
finance: { inkMood: 'dense-fast', compositionBias: 'diagonal-flow', strokePattern: ['diagonal-line', 'dense-tower-wash', 'short-dash', 'exchange-node'] }
technology: { inkMood: 'open-precise', compositionBias: 'grid', strokePattern: ['thin-grid', 'geometric-dot', 'reserved-paper', 'cool-wash'] }
industry: { inkMood: 'heavy-dry', compositionBias: 'river-led', strokePattern: ['dry-brush', 'rail-line', 'crane-outline', 'cargo-dot'] }
society: { inkMood: 'scattered-soft', compositionBias: 'radial', strokePattern: ['people-dot', 'broken-edge', 'open-square', 'wet-shadow'] }
climate: { inkMood: 'wet-diffuse', compositionBias: 'river-led', strokePattern: ['bleed', 'water-stain', 'broken-stroke', 'splatter'] }
```

The remaining diplomacy and culture themes use `central-axis` and `diagonal-flow` respectively with equally explicit stroke arrays.

- [ ] **Step 4: Build v3 snapshot metadata**

Spread `MIRROR_CITY_PROFILE` into every snapshot and preserve Chinese title/summary byte-for-byte. Remove any architectural-watercolor labels.

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/theme-engine.test.js`  
Expected: PASS.

```bash
git add miniature-world/server/theme-engine.js miniature-world/test/theme-engine.test.js
git commit -m "feat: add ink grammar to Mirror City themes"
```

---

### Task 3: Flat 2D ink city planner

**Files:**
- Create: `miniature-world/public/ink-city-planner.js`
- Create: `miniature-world/test/ink-city-planner.test.js`
- Retire from default path: `miniature-world/public/scene-planner.js`

**Interfaces:**
- Consumes: `createRng`, `hashString`, `WorldSnapshotV3`.
- Produces: `planInkCity(snapshot): InkScenePlan`.
- `InkScenePlan`: `{ canvas, seed, profile, theme, article, paper, waterways, roads, blocks, buildings, brushMarks, annotations, actors, activities }`.

- [ ] **Step 1: Write failing flat-coordinate tests**

```js
test('plans a deterministic 16:9 ink city without 3D fields', () => {
  const a = planInkCity(demoV3);
  const b = planInkCity(demoV3);
  assert.deepEqual(a, b);
  assert.deepEqual(a.canvas, { width: 1920, height: 1080 });
  assert.ok(a.waterways.length >= 2);
  assert.ok(a.roads.length >= 6);
  assert.ok(a.blocks.length >= 8);
  assert.ok(a.buildings.length >= 16);
  assert.ok(a.brushMarks.length >= 20);
  assert.ok(a.annotations.length >= 5);
  assert.ok(a.actors.length >= 24);
  const serialized = JSON.stringify(a);
  for (const forbidden of ['yaw', 'pitch', 'depth', '"y":', 'corners']) assert.equal(serialized.includes(forbidden), false);
});

test('same report with a new seed changes composition', () => {
  const a = planInkCity(demoV3);
  const b = planInkCity({ ...demoV3, seed: demoV3.seed + 1 });
  assert.equal(a.article.title, b.article.title);
  assert.notDeepEqual(a.buildings, b.buildings);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `cd miniature-world && node --test test/ink-city-planner.test.js`  
Expected: FAIL because the module does not exist.

- [ ] **Step 3: Define flat city zones**

All coordinates are screen coordinates. Representative layout:

```js
const ZONES = [
  { id: 'federal-district', label: 'Federal District', x: 620, y: 170, width: 680, height: 260 },
  { id: 'financial-core', label: 'Financial Core', x: 480, y: 430, width: 470, height: 290 },
  { id: 'main-street', label: 'Main Street', x: 980, y: 430, width: 500, height: 260 },
  { id: 'innovation-campus', label: 'Innovation Campus', x: 320, y: 690, width: 520, height: 210 },
  { id: 'harbor-industry', label: 'Harbor & Industry', x: 1220, y: 650, width: 470, height: 240 },
  { id: 'suburban-edge', label: 'Suburban Edge', x: 1080, y: 80, width: 500, height: 220 },
  { id: 'river-park', label: 'River Park', x: 720, y: 700, width: 430, height: 190 }
];
```

- [ ] **Step 4: Plan roads, waterways, blocks, building ink footprints, annotations, actors**

- Waterways: 2 broad curved strips crossing the canvas with narrow branches.
- Roads: main horizontal artery, diagonal cross street, river bridge, rail line, campus loop.
- Building footprints: rectangles/polygons with `x,y,width,height`, `tone`, `ink`, `roofMark`, `districtId`, `label`. No height.
- Hero building: theme-specific location and shape in the dominant district.
- Brush marks: tree dots, roof strokes, hatching, water ripples, smoke, crowd ticks.
- Actors: 2D positions and 2D paths; buses/taxis/rideshare/news vans and pedestrians.
- Annotations: English district/building labels with bounded font sizes.

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/ink-city-planner.test.js`  
Expected: PASS.

```bash
git add miniature-world/public/ink-city-planner.js miniature-world/test/ink-city-planner.test.js
git commit -m "feat: plan flat ink-wash US city"
```

---

### Task 4: Deterministic ink brush library and flat renderer

**Files:**
- Create: `miniature-world/public/ink-brush.js`
- Create: `miniature-world/public/ink-renderer.js`
- Create: `miniature-world/test/ink-brush.test.js`
- Modify: `miniature-world/test/public-contract.test.js`

**Interfaces:**
- Consumes: `InkScenePlan`, `createRng`, `hashString`.
- Produces: `createInkStroke(rng, options)`, `createWash(rng, options)`, `createSplatter(rng, options)`, `createInkRenderer(canvas)` with `{ draw(scene, frame), hitTest(x,y), resize(), getViewBounds() }`.

- [ ] **Step 1: Write failing brush determinism tests**

```js
test('same seed creates identical brush strokes', () => {
  const a = createInkStroke(createRng(42), { x1: 10, y1: 20, x2: 340, y2: 180, width: 18, tone: 'heavy', dryness: 0.4 });
  const b = createInkStroke(createRng(42), { x1: 10, y1: 20, x2: 340, y2: 180, width: 18, tone: 'heavy', dryness: 0.4 });
  assert.deepEqual(a, b);
  assert.ok(a.bristles.length >= 4);
});

test('renderer contains flat ink layers and no 3D projection calls', async () => {
  const source = await readFile(new URL('../public/ink-renderer.js', import.meta.url), 'utf8');
  assert.match(source, /wetWash/i);
  assert.match(source, /dryBrush/i);
  assert.match(source, /flyingWhite/i);
  assert.match(source, /paper/i);
  assert.doesNotMatch(source, /projectPoint|yaw|pitch|averageDepth/);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `cd miniature-world && node --test test/ink-brush.test.js`  
Expected: FAIL because brush and renderer modules do not exist.

- [ ] **Step 3: Implement procedural brush primitives**

`createInkStroke` returns:

```js
{
  points: [{ x, y, width, opacity }],
  bristles: [{ offset, opacity, width }],
  dots: [{ x, y, radius, opacity }]
}
```

Rules:

- `tone` maps to `heavy`, `medium`, `light`, `wash`.
- `dryness` creates gaps and split bristle lines.
- `flyingWhite` creates thin unpainted streaks inside broad strokes.
- `wetWash` returns layered translucent polygons/blobs with irregular edges.
- `splatter` returns bounded deterministic dots.
- No `Math.random()` and no frame-dependent jitter.

- [ ] **Step 4: Implement flat renderer layers**

Draw order:

1. Warm paper, fibers, fold shadows and tiny fibers.
2. Distant pale washes around city edges.
3. Waterways with pale wash, wet-edge lines and ripples.
4. Roads, rail and bridges as long brush strokes.
5. Blocks as light ink fields.
6. Building footprints: dark masses, roof ticks, hatching and flying-white.
7. Hero structure with stronger ink and a red seal accent.
8. Trees, parks, crowds and traffic as short strokes and dots.
9. English annotations.
10. Final paper grain.

`createInkRenderer` renders directly to 1920 × 1080 Canvas. It must not import projection modules. Hit testing reads 2D building/actor bounding boxes.

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/ink-brush.test.js test/public-contract.test.js`  
Expected: PASS.

```bash
git add miniature-world/public/ink-brush.js miniature-world/public/ink-renderer.js miniature-world/test/ink-brush.test.js miniature-world/test/public-contract.test.js
git commit -m "feat: render flat ink-wash Mirror City"
```

---

### Task 5: 2D pan/zoom, interaction, and English ink interface

**Files:**
- Create: `miniature-world/public/ink-camera.js`
- Modify: `miniature-world/public/interaction.js`
- Modify: `miniature-world/public/main.js`
- Modify: `miniature-world/public/ui.js`
- Modify: `miniature-world/public/index.html`
- Modify: `miniature-world/public/styles.css`
- Modify: `miniature-world/test/camera.test.js`
- Modify: `miniature-world/test/public-contract.test.js`

**Interfaces:**
- Consumes: `InkScenePlan`, `createInkRenderer`, `createOverlay`.
- Produces: `createInkCamera(scene): { get(), tick(time), pan(dx,dy), zoom(delta), reset(), togglePause() }`.
- Camera state: `{ x, y, zoom, paused }`, no yaw or pitch.

- [ ] **Step 1: Write failing 2D camera tests**

```js
test('ink camera clamps pan and zoom to the paper', () => {
  const camera = createInkCamera({ canvas: { width: 1920, height: 1080 } });
  camera.zoom(10);
  assert.equal(camera.get().zoom, 2.2);
  camera.zoom(-10);
  assert.equal(camera.get().zoom, 0.9);
  camera.pan(9999, 9999);
  const state = camera.get();
  assert.ok(state.x <= state.maxX);
  assert.ok(state.y <= state.maxY);
  assert.equal('yaw' in state, false);
  assert.equal('pitch' in state, false);
});

test('default ink camera reveals the full 16:9 composition', () => {
  const camera = createInkCamera({ canvas: { width: 1920, height: 1080 } });
  assert.deepEqual(camera.get(), { x: 0, y: 0, zoom: 0.9, paused: false, maxX: 106.7, maxY: 60 });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `cd miniature-world && node --test test/camera.test.js`  
Expected: FAIL because `ink-camera.js` does not exist.

- [ ] **Step 3: Implement 2D camera**

- Zoom range 0.9–2.2.
- Clamp pan within scaled canvas bounds.
- Optional automatic drift of ±8 px on x and ±4 px on y.
- Drag updates x/y directly.
- Wheel/pinch zoom around viewport center.
- No rotation.

- [ ] **Step 4: Update interaction and main loop**

- Drag pans; no yaw/pitch callbacks.
- Hover uses renderer 2D bounding boxes and a soft ink-halo highlight.
- `D` triggers dissolve.
- Main loop uses `planInkCity`, `createInkRenderer`, and `createInkCamera`.
- UI labels become:
  - `Flat ink-wash urban map`
  - `Drag to pan · Scroll to zoom · D to dissolve`
  - `Pause / Resume / Hide interface / Fullscreen`
- Keep `Lens: Chinese media`, `Subject: The United States`, `Source text · Chinese`.

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/camera.test.js test/public-contract.test.js`  
Expected: PASS.

```bash
git add miniature-world/public/ink-camera.js miniature-world/public/interaction.js miniature-world/public/main.js miniature-world/public/ui.js miniature-world/public/index.html miniature-world/public/styles.css miniature-world/test/camera.test.js miniature-world/test/public-contract.test.js
git commit -m "feat: add flat ink map navigation and interface"
```

---

### Task 6: Ink-bleed dissolve and same-report ink replay

**Files:**
- Modify: `miniature-world/public/dissolve.js`
- Modify: `miniature-world/public/fireworks-renderer.js`
- Modify: `miniature-world/public/runtime.js`
- Modify: `miniature-world/public/main.js`
- Modify: `miniature-world/test/dissolve.test.js`
- Modify: `miniature-world/test/runtime-contract.test.js`

**Interfaces:**
- Consumes: `InkScenePlan` and current seed.
- Produces: ink-specific `createDissolveState(scene)`, `sampleDissolve`, `drawFireworks`.
- `DissolveState` adds `inkBleeds`, `inkDrops`, `fiberStrands` while retaining `bursts` and `smoke`.

- [ ] **Step 1: Extend failing dissolve tests**

```js
test('ink dissolve contains wet-edge bleed, paper fiber and fireworks', () => {
  const state = createDissolveState(inkScene);
  assert.ok(state.inkBleeds.length >= 12);
  assert.ok(state.inkDrops.length >= 80);
  assert.ok(state.fiberStrands.length >= 20);
  assert.ok(state.bursts.length >= 6);
  const bloom = sampleDissolve(state, 0.55);
  assert.equal(bloom.phase, 'ink-bloom');
});

test('same report creates a new ink composition with a new seed', () => {
  const seed = deriveReinterpretSeed(inkScene.seed, 1, inkScene.theme.id);
  const next = planInkCity({ ...demoV3, seed });
  assert.equal(next.article.title, inkScene.article.title);
  assert.notDeepEqual(next.buildings, inkScene.buildings);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `cd miniature-world && node --test test/dissolve.test.js test/runtime-contract.test.js`  
Expected: FAIL because current dissolve state is architectural-perspective oriented.

- [ ] **Step 3: Implement ink dissolve phases**

Phases: `wet-edge` → `ink-bloom` → `paper-dissolve` → `reform`.

- Wet edge: building ink expands with blurred boundary.
- Ink bloom: black/grey stains grow, lines break into fiber strands.
- Paper dissolve: shards, fibers and gold-red/orange/blue ink fireworks rise.
- Reform: paper clears and the new ink plan is introduced.
- Reduced motion: fade paper and crossfade into the new plan; no particles.

- [ ] **Step 4: Preserve runtime locking**

`DISSOLVE & REINTERPRET` must remain disabled during animation and cannot create two simultaneous replays. Reinterpretation increments a local index and keeps the same source article.

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/dissolve.test.js test/runtime-contract.test.js`  
Expected: PASS.

```bash
git add miniature-world/public/dissolve.js miniature-world/public/fireworks-renderer.js miniature-world/public/runtime.js miniature-world/public/main.js miniature-world/test/dissolve.test.js miniature-world/test/runtime-contract.test.js
git commit -m "feat: add ink-bleed dissolve and reinterpretation"
```

---

### Task 7: Documentation, full tests, and ink-browser verification

**Files:**
- Modify: `miniature-world/README.md`
- Modify: `docs/superpowers/specs/2026-12-12-mirror-city-ink-design.md` only if a verified mismatch exists.

**Interfaces:**
- Consumes: all earlier modules.
- Produces: runnable flat ink Mirror City and verification evidence.

- [ ] **Step 1: Update README**

Document:

- Flat 16:9 Chinese ink-wash city map.
- No 3D orbit or model.
- 2D pan/zoom controls.
- News-to-brush grammar.
- Ink-bleed firework dissolve.
- v3 cache/profile migration.
- English interface and preserved Chinese source.
- Test command.

- [ ] **Step 2: Run full test suite**

Run: `node --test`  
Expected: all root, Mirror City, Fog and Voice Trace tests pass.

- [ ] **Step 3: Runtime smoke test**

Start:

```bash
node miniature-world/server/index.js
```

Verify:

```bash
curl -fsS http://127.0.0.1:4318/api/health
curl -fsS http://127.0.0.1:4318/api/world | head -c 700
curl -fsS http://127.0.0.1:4318/ | grep -o 'DISSOLVE &amp; REINTERPRET'
```

Expected: v3 health, flat-2d snapshot and English dissolve button.

- [ ] **Step 4: Browser visual verification**

Check at desktop and narrow viewport:

- The default image is one flat 16:9 ink-wash city, not a 3D scene.
- Roads, water, blocks, dark building masses, flying-white, ink splatter and annotations are visible.
- 2D pan and zoom work without rotation.
- Chinese source text remains unchanged and labeled.
- Same-story dissolve creates ink bleeding, paper fibers, fireworks and a new composition.
- Reduced-motion uses fade/crossfade without particles.
- Console has no errors and existing artwork ports remain unaffected.

- [ ] **Step 5: Commit**

```bash
git add miniature-world/README.md
git commit -m "docs: document flat ink Mirror City"
```

---

## Plan Self-Review

**Spec coverage:** Task 1 covers v3 snapshot/cache. Task 2 adds news-specific ink grammar. Task 3 removes 3D fields and creates flat map data. Task 4 creates deterministic ink brushes and rendering. Task 5 removes orbit and implements 2D pan/zoom and English UI. Task 6 adapts dissolve to ink beading, bleeding and fireworks. Task 7 verifies the complete artwork and existing regressions.

**Placeholder scan:** Each task names exact files, public interfaces, test commands, expected failures and commits. No `TBD`, `TODO`, deferred implementation or vague error-handling step remains.

**Type consistency:** Snapshot v3 profile fields match the planner, renderer, UI and dissolve modules. Ink scene objects use flat `x/y/width/height`; no later task references yaw, pitch, depth or projected corners. Reinterpretation continues to use `deriveReinterpretSeed(baseSeed, index, themeId)`.

**Review focus coverage:** Legacy v2 cache is tested in Task 1; many-building determinism in Tasks 3–4; pan/zoom boundary clamping in Task 5; sparse news fallback marks in Task 3; repeated dissolve clicks in Task 6; reduced-motion and preserved source text in Tasks 5–6.
