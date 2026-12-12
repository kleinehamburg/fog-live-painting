# Mirror City Edition 02 and Ten-Lens Suite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Edition 02 — a Pollock-inspired drip-paint Chinese city generated from U.S. mainstream media coverage of China — and a ten-lens circular suite that keeps Edition 01 available while reserving eight future editions.

**Architecture:** Add a new `mirror-city/` area with a shared edition registry and reusable server/news/cache utilities. Edition 02 runs independently on port 4319 and uses a fixed fictional Chinese composite city, deterministic drip-paint planner/renderer, English evidence UI, and a paint-splash cover dissolve. A suite on port 4320 renders ten circular lens thumbnails around a central 16:9 iframe and selects the active edition.

**Tech Stack:** Node.js 22+, native `fetch`, `node:test`, native ES modules, HTML, CSS, Canvas 2D; no third-party dependencies.

**Spec:** `docs/superpowers/specs/2026-12-12-mirror-city-edition-02-drip-design.md`

## Global Constraints

- Edition 01 remains at `127.0.0.1:4318` and keeps its existing behavior.
- Edition 02 runs at `127.0.0.1:4319`.
- The ten-lens suite runs at `127.0.0.1:4320`.
- Edition 02 `lens` is `U.S. mainstream media`; `subject` is `China`.
- Edition 02 `cityProfile` is `yunhe-composite-cn`.
- Edition 02 `visualStyle` is `abstract-expressionist-drip-map`.
- Edition 02 `renderMode` is `flat-2d`.
- Edition 02 `dissolveStyle` is `paint-splash-cover`.
- Edition 02 `contentLanguage` and `uiLanguage` are both `en`.
- Every visible Edition 02 interface label, map annotation, button, error and explanation is English.
- `Source text · English` identifies source evidence.
- The default canvas is 1920 × 1080 and displayed at exactly 16:9.
- Drip layouts are deterministic for the same report and seed.
- No direct Pollock artwork image, imitation signature, copied composition or artist-brand asset is used.
- Paint-cover dissolve is a painting action, not an explosion or destructive event.
- No third-party runtime or test dependencies.
- Fog and Voice Trace behavior and ports remain unchanged.

## Review Focus

- A headline containing “China” only as a market suffix: it must not enter the China-report pool without a Chinese institution, place, person or issue term.
- A session with only “generic” city data: the drip planner must still create readable roads, waterways, building clusters, annotations and daily-life marks.
- A high-density drip painting: line generation must remain deterministic and must not change randomly between frames.
- A ring swipe near the first or last lens: the lens ring must wrap predictably and never select a `coming-soon` edition.
- An iframe on an unregistered port: the suite must refuse to embed it and must only load local registered edition hosts/ports.
- A reduced-motion viewer: paint-cover dissolve must use color-field fades and still generate a new deterministic composition.

---

### Task 1: Shared edition registry and ten-lens suite scaffold

**Files:**
- Create: `mirror-city/core/edition-registry.js`
- Create: `mirror-city/core/lens-geometry.js`
- Create: `mirror-city/test/edition-registry.test.js`
- Create: `mirror-city/test/lens-geometry.test.js`

**Interfaces:**
- Consumes: no app modules.
- Produces: `EDITIONS`, `getEdition(id)`, `getActiveEditions()`, `positionLenses({ count, rotation, radiusX, radiusY, centerX, centerY })`.

- [ ] **Step 1: Write failing registry tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { EDITIONS, getActiveEditions, getEdition } from '../core/edition-registry.js';

test('registry contains ten editions with two active', () => {
  assert.equal(EDITIONS.length, 10);
  assert.deepEqual(getActiveEditions().map((edition) => edition.id), ['edition-01', 'edition-02']);
  assert.equal(getEdition('edition-02').port, 4319);
  assert.equal(getEdition('edition-03').status, 'coming-soon');
});

test('active editions use the confirmed lens and subject pairs', () => {
  assert.deepEqual(
    getActiveEditions().map(({ lens, subject }) => ({ lens, subject })),
    [
      { lens: 'Chinese media', subject: 'United States' },
      { lens: 'U.S. mainstream media', subject: 'China' }
    ]
  );
});
```

- [ ] **Step 2: Write failing lens geometry tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { positionLenses } from '../core/lens-geometry.js';

test('ten lenses form a closed ellipse', () => {
  const lenses = positionLenses({ count: 10, rotation: 0, radiusX: 400, radiusY: 240, centerX: 500, centerY: 300 });
  assert.equal(lenses.length, 10);
  assert.ok(Math.abs(lenses[0].x - 900) < 0.001);
  assert.ok(Math.abs(lenses[5].x - 100) < 0.001);
  assert.deepEqual(lenses[0], lenses.find((lens) => lens.index === 0));
});

test('rotation shifts and wraps lens angles', () => {
  const a = positionLenses({ count: 10, rotation: 0, radiusX: 100, radiusY: 100, centerX: 0, centerY: 0 });
  const b = positionLenses({ count: 10, rotation: 36, radiusX: 100, radiusY: 100, centerX: 0, centerY: 0 });
  assert.ok(Math.abs(b[0].x - a[9].x) < 0.001);
  assert.ok(Math.abs(b[0].y - a[9].y) < 0.001);
});
```

- [ ] **Step 3: Run tests to verify failure**

Run: `node --test mirror-city/test/edition-registry.test.js mirror-city/test/lens-geometry.test.js`  
Expected: FAIL because the modules do not exist.

- [ ] **Step 4: Implement registry and geometry**

```js
export const EDITIONS = [
  { id: 'edition-01', number: 1, title: 'Ink Mirror', lens: 'Chinese media', subject: 'United States', port: 4318, status: 'active', visualStyle: 'chinese-ink-urban-map', dissolveStyle: 'ink-fireworks' },
  { id: 'edition-02', number: 2, title: 'Drip Mirror', lens: 'U.S. mainstream media', subject: 'China', port: 4319, status: 'active', visualStyle: 'abstract-expressionist-drip-map', dissolveStyle: 'paint-splash-cover' },
  ...Array.from({ length: 8 }, (_, index) => ({ id: `edition-${String(index + 3).padStart(2, '0')}`, number: index + 3, title: `Reserved Lens ${index + 3}`, lens: 'Reserved lens', subject: 'Reserved subject', port: 4320 + index + 1, status: 'coming-soon', visualStyle: 'reserved', dissolveStyle: 'reserved' }))
];
export const getEdition = (id) => EDITIONS.find((edition) => edition.id === id) || null;
export const getActiveEditions = () => EDITIONS.filter((edition) => edition.status === 'active');
```

`positionLenses` computes `angle = (index / count) * 360 + rotation` and returns `{ index, angle, x: centerX + cos(angle) * radiusX, y: centerY + sin(angle) * radiusY }`. Normalize rotation with modulo 360.

- [ ] **Step 5: Run tests and commit**

Run: `node --test mirror-city/test/edition-registry.test.js mirror-city/test/lens-geometry.test.js`  
Expected: PASS.

```bash
git add mirror-city/core mirror-city/test
git commit -m "feat: define Mirror City edition registry and lens geometry"
```

---

### Task 2: Edition 02 U.S. media adapters and China-report filter

**Files:**
- Create: `mirror-city/editions/edition-02/package.json`
- Create: `mirror-city/editions/edition-02/server/sources.js`
- Create: `mirror-city/editions/edition-02/server/china-filter.js`
- Create: `mirror-city/editions/edition-02/test/china-filter.test.js`
- Create: `mirror-city/editions/edition-02/test/sources.test.js`

**Interfaces:**
- Consumes: native `fetch`.
- Produces: `US_SOURCES`, `collectUsNews(options)`, `isChinaRelatedArticle(article)`, `filterChinaArticles(articles)`.
- `NewsArticle`: `{ title, summary, url, sourceName, sourceUrl, publishedAt, position }`.

- [ ] **Step 1: Write failing China-filter tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { filterChinaArticles, isChinaRelatedArticle } from '../server/china-filter.js';

const base = { summary: '', url: 'https://example.com/a', sourceName: 'AP', sourceUrl: 'https://apnews.com/hub/china', publishedAt: null, position: 0 };

test('accepts Chinese institutions, places and policy topics', () => {
  assert.equal(isChinaRelatedArticle({ ...base, title: 'China announces new electric vehicle export rules' }), true);
  assert.equal(isChinaRelatedArticle({ ...base, title: 'Beijing and Shanghai ease property restrictions' }), true);
  assert.equal(isChinaRelatedArticle({ ...base, title: 'The People’s Bank of China adjusts rates' }), true);
});

test('rejects a market suffix that merely mentions China', () => {
  assert.equal(isChinaRelatedArticle({ ...base, title: 'Global markets rally; China stocks tick higher' }), false);
});

test('preserves source order after filtering', () => {
  const result = filterChinaArticles([
    { ...base, title: 'European leaders meet on climate policy' },
    { ...base, title: 'Shenzhen tech firms face new export review' },
    { ...base, title: 'China’s Ministry of Foreign Affairs holds briefing' }
  ]);
  assert.deepEqual(result.map((article) => article.sourceName), ['AP', 'AP']);
  assert.match(result[0].title, /Shenzhen/);
});
```

- [ ] **Step 2: Write failing source tests**

```js
test('collectUsNews survives one failed publisher', async () => {
  const result = await collectUsNews({
    sources: [
      { name: 'A', url: 'https://a.test/china' },
      { name: 'B', url: 'https://b.test/china' }
    ],
    fetchImpl: async (url) => {
      if (String(url).includes('a.test')) throw new Error('timeout');
      return new Response('<rss><channel><item><title>China unveils new electric vehicle policy</title><link>https://b.test/story</link><description>Beijing announced the rules.</description></item></channel></rss>');
    }
  });
  assert.equal(result.articles.length, 1);
  assert.equal(result.errors.length, 1);
  assert.equal(result.articles[0].sourceName, 'B');
});
```

- [ ] **Step 3: Run tests to verify failure**

Run: `cd mirror-city/editions/edition-02 && node --test test/china-filter.test.js test/sources.test.js`  
Expected: FAIL because modules do not exist.

- [ ] **Step 4: Implement U.S. sources and parsing**

`US_SOURCES` contains:

- AP China hub or AP public listing URL.
- NYT China RSS.
- CNN China public listing/RSS.
- NPR China RSS/search feed.
- PBS NewsHour China RSS/search feed.

The adapter must support RSS/Atom item parsing and HTML anchor extraction. Normalize entities, resolve relative links, extract title/summary/published date and deduplicate by URL and normalized title.

- [ ] **Step 5: Implement China relevance filter**

Use China subject terms:

```js
const CORE_TERMS = ['China', 'Chinese', 'Beijing', 'Shanghai', 'Shenzhen', 'Guangzhou', 'Chengdu', 'Hong Kong', 'Taiwan', 'Xinjiang', 'Tibet'];
const INSTITUTION_TERMS = ['Chinese government', 'Communist Party', 'Xi Jinping', 'State Council', 'Politburo', 'People’s Bank of China', 'Ministry of Foreign Affairs'];
const TOPIC_TERMS = ['China trade', 'China economy', 'China tech', 'China tariff', 'China military', 'China climate', 'China property', 'China EV', 'China supply chain'];
```

A bare `China stocks` or `China markets` suffix does not qualify. It must include a place, institution, person, or concrete China-policy term.

- [ ] **Step 6: Run tests and commit**

Run: `cd mirror-city/editions/edition-02 && node --test test/china-filter.test.js test/sources.test.js`  
Expected: PASS.

```bash
git add mirror-city/editions/edition-02/package.json mirror-city/editions/edition-02/server/sources.js mirror-city/editions/edition-02/server/china-filter.js mirror-city/editions/edition-02/test
git commit -m "feat: add US media China-news pipeline"
```

---

### Task 3: Edition 02 themes, snapshot, cache and HTTP service

**Files:**
- Create: `mirror-city/editions/edition-02/shared/profile.js`
- Create: `mirror-city/editions/edition-02/server/snapshot.js`
- Create: `mirror-city/editions/edition-02/server/theme-engine.js`
- Create: `mirror-city/editions/edition-02/server/world-service.js`
- Create: `mirror-city/editions/edition-02/server/static-server.js`
- Create: `mirror-city/editions/edition-02/server/index.js`
- Create: `mirror-city/editions/edition-02/data/demo-world.json`
- Create: `mirror-city/editions/edition-02/test/theme-engine.test.js`
- Create: `mirror-city/editions/edition-02/test/world-service.test.js`
- Create: `mirror-city/editions/edition-02/test/server.test.js`

**Interfaces:**
- Consumes: `collectUsNews`, `filterChinaArticles`, `createRng`/`hashString`.
- Produces: `EDITION_02_PROFILE`, `buildEdition02Snapshot`, `createEdition02Service`, local server on 4319.

- [ ] **Step 1: Define exact Edition 02 profile**

```js
export const EDITION_02_PROFILE = Object.freeze({
  id: 'mirror-city-edition-02-drip-v1',
  version: 1,
  edition: 'edition-02',
  lens: 'U.S. mainstream media',
  subject: 'China',
  cityProfile: 'yunhe-composite-cn',
  visualStyle: 'abstract-expressionist-drip-map',
  renderMode: 'flat-2d',
  dissolveStyle: 'paint-splash-cover',
  contentLanguage: 'en',
  uiLanguage: 'en'
});
```

- [ ] **Step 2: Write failing theme and snapshot tests**

```js
test('China tech report creates drip composition grammar', () => {
  const theme = extractChinaTheme({ title: 'Shenzhen chipmakers expand AI production', summary: 'U.S. firms monitor China’s semiconductor push.' }, 77);
  assert.equal(theme.district, 'Yunhe Innovation Corridor');
  assert.ok(['grid', 'radial-cluster', 'diagonal-loop'].includes(theme.paintMotion));
  assert.ok(theme.colorField.length >= 3);
});

test('snapshot marks English source and Edition 02 identity', () => {
  const snapshot = buildEdition02Snapshot({ articles: [chinaArticle], day: '2026-12-12', now: new Date(), errors: [], status: 'live' });
  assert.equal(snapshot.edition, 'edition-02');
  assert.equal(snapshot.lens, 'U.S. mainstream media');
  assert.equal(snapshot.subject, 'China');
  assert.equal(snapshot.contentLanguage, 'en');
  assert.equal(snapshot.dissolveStyle, 'paint-splash-cover');
});
```

- [ ] **Step 3: Implement China themes**

Create eight theme families: National Politics, Economy & Trade, Technology & Industry, Society & Daily Life, Diplomacy & Security, Climate & Environment, Culture & Media, Regional Affairs.

Each has `district`, `hero`, `keywords`, `supporting`, `people`, `traffic`, `activities`, `motif`, `paintMotion`, `colorField`, `densityBias`, and English labels.

- [ ] **Step 4: Implement service and HTTP contracts**

Routes:

```text
GET  /api/world
GET  /api/world?demo=1
POST /api/refresh
GET  /api/health
GET  /
GET  /assets/*
```

Cache lives under `edition-02/data/latest-world.json`, requires profile id `mirror-city-edition-02-drip-v1`, and never reads Edition 01 cache. Server listens only on `127.0.0.1:4319`.

CSP must allow local suite embedding:

```text
frame-ancestors 'self' http://127.0.0.1:4320
```

- [ ] **Step 5: Run tests and commit**

Run: `cd mirror-city/editions/edition-02 && node --test test/theme-engine.test.js test/world-service.test.js test/server.test.js`  
Expected: PASS.

```bash
git add mirror-city/editions/edition-02
git commit -m "feat: add Edition 02 service and China themes"
```

---

### Task 4: Deterministic Pollock-inspired China city planner

**Files:**
- Create: `mirror-city/editions/edition-02/public/drip-city-planner.js`
- Create: `mirror-city/editions/edition-02/test/drip-city-planner.test.js`

**Interfaces:**
- Consumes: `createRng`, `hashString`, Edition 02 snapshot.
- Produces: `planDripCity(snapshot): DripScenePlan`.
- `DripScenePlan`: `{ canvas, seed, profile, theme, article, paper, roads, waterways, districts, buildingMasses, paintTrails, splashes, annotations, actors, activities }`.

- [ ] **Step 1: Write failing planner tests**

```js
test('plans deterministic flat Chinese city from drip grammar', () => {
  const a = planDripCity(demo);
  const b = planDripCity(demo);
  assert.deepEqual(a, b);
  assert.deepEqual(a.canvas, { width: 1920, height: 1080 });
  assert.ok(a.districts.length >= 7);
  assert.ok(a.roads.length >= 6);
  assert.ok(a.buildingMasses.length >= 18);
  assert.ok(a.paintTrails.length >= 40);
  assert.ok(a.splashes.length >= 24);
  assert.ok(a.annotations.length >= 6);
  assert.ok(a.actors.length >= 28);
});

test('news motion changes trail structure without losing the city', () => {
  const a = planDripCity(demo);
  const b = planDripCity({ ...demo, theme: { ...demo.theme, paintMotion: 'grid' } });
  assert.notDeepEqual(a.paintTrails, b.paintTrails);
  assert.deepEqual(a.districts.map((district) => district.id), b.districts.map((district) => district.id));
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd mirror-city/editions/edition-02 && node --test test/drip-city-planner.test.js`  
Expected: FAIL because the planner does not exist.

- [ ] **Step 3: Define fixed Yunhe districts**

```js
export const YUNHE_DISTRICTS = [
  { id: 'central-civic-axis', label: 'Central Civic Axis', x: 640, y: 140, width: 650, height: 260 },
  { id: 'riverside-finance', label: 'Riverside Financial District', x: 1130, y: 380, width: 480, height: 280 },
  { id: 'old-market', label: 'Old Market', x: 440, y: 410, width: 570, height: 270 },
  { id: 'innovation-corridor', label: 'Innovation Corridor', x: 300, y: 690, width: 520, height: 220 },
  { id: 'port-industry', label: 'Port & Industry', x: 1220, y: 660, width: 480, height: 240 },
  { id: 'residential-neighborhoods', label: 'Residential Neighborhoods', x: 800, y: 720, width: 390, height: 210 },
  { id: 'canal-park', label: 'Canal Park', x: 450, y: 80, width: 260, height: 230 }
];
```

- [ ] **Step 4: Plan flat city and paint gestures**

- Roads/waterways are 2D polylines.
- Building masses are irregular polygons with `x,y,width,height,rotation,density,color`; no perspective or 3D fields.
- Paint trails include `kind` (`loop`, `sling`, `drip`, `spatter`, `pool`), points and color.
- Hero landmark creates a dense directional paint knot.
- Actors use 2D paths.
- Annotations are English and bounded.

- [ ] **Step 5: Run tests and commit**

Run: `cd mirror-city/editions/edition-02 && node --test test/drip-city-planner.test.js`  
Expected: PASS.

```bash
git add mirror-city/editions/edition-02/public/drip-city-planner.js mirror-city/editions/edition-02/test/drip-city-planner.test.js
git commit -m "feat: plan drip-paint Chinese city"
```

---

### Task 5: Drip-paint renderer and procedural paint brush

**Files:**
- Create: `mirror-city/editions/edition-02/public/paint-brush.js`
- Create: `mirror-city/editions/edition-02/public/drip-renderer.js`
- Create: `mirror-city/editions/edition-02/test/paint-brush.test.js`
- Create: `mirror-city/editions/edition-02/test/drip-renderer-contract.test.js`

**Interfaces:**
- Consumes: `DripScenePlan`, `createRng`, `hashString`.
- Produces: `createDripTrail(rng, options)`, `createPaintPool(rng, options)`, `createPaintSpatter(rng, options)`, `createDripRenderer(canvas)` with `{ draw(scene, frame), hitTest(x,y,camera), resize() }`.

- [ ] **Step 1: Write failing brush and renderer tests**

```js
test('same seed makes the same paint trail', () => {
  const options = { x1: 10, y1: 20, x2: 420, y2: 240, color: '#9a3e34', width: 8, loops: 4 };
  const a = createDripTrail(createRng(42), options);
  const b = createDripTrail(createRng(42), options);
  assert.deepEqual(a, b);
  assert.ok(a.segments.length >= 8);
  assert.ok(a.droplets.length >= 4);
});

test('renderer is flat and uses drip layers', async () => {
  const source = await readFile(new URL('../public/drip-renderer.js', import.meta.url), 'utf8');
  assert.match(source, /paintPool/);
  assert.match(source, /dripTrail/i);
  assert.match(source, /spatter/i);
  assert.doesNotMatch(source, /projectPoint|yaw|pitch|three|3d/i);
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd mirror-city/editions/edition-02 && node --test test/paint-brush.test.js`  
Expected: FAIL because the modules do not exist.

- [ ] **Step 3: Implement paint primitives**

`createDripTrail` returns:

```js
{ segments: [], droplets: [], color, opacity, width }
```

Rules:

- `loop`: elliptical repeated path.
- `sling`: long tapered curve with split end.
- `drip`: vertical gravity line ending in a pool/drop.
- `spatter`: radial scattered dots.
- `pool`: irregular filled color field.
- No `Math.random()`; all geometry comes from seeded RNG.

- [ ] **Step 4: Implement flat renderer**

Draw in this order:

1. Ivory paper and paper fibers.
2. Very faint city underdrawing and district washes.
3. Waterways and long road trails.
4. Building masses with translucent color fields.
5. Dense hero paint knot.
6. Paint drips, pools, splashes and short crowd/vehicle marks.
7. English annotations.
8. Final paper grain.

Hover highlight is a soft colored halo. Hit testing uses 2D bounds. Use English interface fonts and no texture that implies physical canvas thickness.

- [ ] **Step 5: Run tests and commit**

Run: `cd mirror-city/editions/edition-02 && node --test test/paint-brush.test.js test/drip-renderer-contract.test.js`  
Expected: PASS.

```bash
git add mirror-city/editions/edition-02/public/paint-brush.js mirror-city/editions/edition-02/public/drip-renderer.js mirror-city/editions/edition-02/test/paint-brush.test.js mirror-city/editions/edition-02/test/drip-renderer-contract.test.js
git commit -m "feat: render Pollock-inspired Chinese city"
```

---

### Task 6: Edition 02 English UI, 2D camera and controls

**Files:**
- Create: `mirror-city/editions/edition-02/public/index.html`
- Create: `mirror-city/editions/edition-02/public/styles.css`
- Create: `mirror-city/editions/edition-02/public/ink-camera.js` or `pan-camera.js`
- Create: `mirror-city/editions/edition-02/public/client.js`
- Create: `mirror-city/editions/edition-02/public/ui.js`
- Create: `mirror-city/editions/edition-02/public/interaction.js`
- Create: `mirror-city/editions/edition-02/public/main.js`
- Create: `mirror-city/editions/edition-02/test/public-contract.test.js`
- Create: `mirror-city/editions/edition-02/test/camera.test.js`

**Interfaces:**
- Consumes: `planDripCity`, `createDripRenderer`, `createOverlay`.
- Produces: `createPanCamera({ canvas })`, `createEdition02Overlay(root)`, Edition 02 page runtime.

- [ ] **Step 1: Write failing page and camera tests**

```js
test('Edition 02 page is English with source-language evidence', () => {
  assert.match(html, /Drip Mirror/);
  assert.match(html, /U\.S\. mainstream media/);
  assert.match(html, /China/);
  assert.match(html, /Source text · English/);
  assert.match(html, /DISSOLVE &amp; REINTERPRET|DISSOLVE & REINTERPRET/);
  assert.doesNotMatch(html, /一隅世界|水墨|长安/);
});

test('pan camera has no yaw or pitch', () => {
  const camera = createPanCamera({ canvas: { width: 1920, height: 1080 } });
  camera.zoom(4);
  assert.equal(camera.get().zoom, 2.2);
  assert.equal('yaw' in camera.get(), false);
  assert.equal('pitch' in camera.get(), false);
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd mirror-city/editions/edition-02 && node --test test/public-contract.test.js test/camera.test.js`  
Expected: FAIL because the Edition 02 page and camera do not exist.

- [ ] **Step 3: Build page shell**

Required English labels:

- `DRIP MIRROR`
- `American Lens / Chinese City`
- `Lens: U.S. mainstream media`
- `Subject: China`
- `Source text · English`
- `DISSOLVE & REINTERPRET`
- `Regenerate from today's reports`
- `Show demonstration city`
- `Drag to pan · Scroll to zoom · D to dissolve`

Visual shell should feel like a contemporary art gallery label: white/ivory, black rules, restrained typography.

- [ ] **Step 4: Implement camera, overlay, interaction and main loop**

- 2D pan/zoom only.
- Drip renderer draws selected snapshot.
- Hover/click shows English object and evidence details.
- Chinese city labels are English.
- `Space/H/F/D/Esc` same conventions as Edition 01.
- `prefers-reduced-motion` disables auto drift.

- [ ] **Step 5: Run tests and commit**

Run: `cd mirror-city/editions/edition-02 && node --test test/public-contract.test.js test/camera.test.js`  
Expected: PASS.

```bash
git add mirror-city/editions/edition-02/public mirror-city/editions/edition-02/test/public-contract.test.js mirror-city/editions/edition-02/test/camera.test.js
git commit -m "feat: add Edition 02 gallery interface"
```

---

### Task 7: Paint-splash cover dissolve and same-report replay

**Files:**
- Create: `mirror-city/editions/edition-02/public/paint-dissolve.js`
- Create: `mirror-city/editions/edition-02/public/paint-splash-renderer.js`
- Create: `mirror-city/editions/edition-02/test/paint-dissolve.test.js`
- Modify: `mirror-city/editions/edition-02/public/main.js`
- Modify: `mirror-city/editions/edition-02/public/ui.js`

**Interfaces:**
- Consumes: `DripScenePlan`, `deriveReinterpretSeed` behavior.
- Produces: `createPaintCoverState(scene)`, `samplePaintCover(state, progress, { reducedMotion })`, `drawPaintSplash(ctx, state, progress, options)`.

- [ ] **Step 1: Write failing paint-cover tests**

```js
test('paint cover fills the canvas with opaque color before city reform', () => {
  const state = createPaintCoverState(dripScene);
  const cover = samplePaintCover(state, 0.62);
  assert.equal(cover.phase, 'cover');
  assert.ok(cover.coverOpacity >= 0.95);
  assert.ok(state.colorFields.length >= 6);
  assert.ok(state.splashDrops.length >= 100);
});

test('reduced motion uses only color-field fade', () => {
  const sample = samplePaintCover(createPaintCoverState(dripScene), 0.5, { reducedMotion: true });
  assert.equal(sample.phase, 'fade');
  assert.equal(sample.splashDrops.length, 0);
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd mirror-city/editions/edition-02 && node --test test/paint-dissolve.test.js`  
Expected: FAIL because modules do not exist.

- [ ] **Step 3: Implement paint cover phases**

Phases:

- `splash-in`: large color fields grow from edges and six focal nodes.
- `cover`: a fully opaque composition of black, rust, ochre, slate and green covers the city.
- `hold`: the abstract field remains for a short beat.
- `reform`: new city emerges through wiped windows and paint gaps.

No fireball or destructive semantics. All paint shapes come from stable seed.

- [ ] **Step 4: Integrate replay locking**

- `DISSOLVE & REINTERPRET` keeps the same article and increments reinterpretation index.
- Button disabled during cover/reform.
- New seed via same hashing rule.
- Reduced motion uses fade.
- Failure message: `The city was reinterpreted without the splash animation.`

- [ ] **Step 5: Run tests and commit**

Run: `cd mirror-city/editions/edition-02 && node --test test/paint-dissolve.test.js`  
Expected: PASS.

```bash
git add mirror-city/editions/edition-02/public/paint-dissolve.js mirror-city/editions/edition-02/public/paint-splash-renderer.js mirror-city/editions/edition-02/public/main.js mirror-city/editions/edition-02/public/ui.js mirror-city/editions/edition-02/test/paint-dissolve.test.js
git commit -m "feat: add paint-cover dissolve"
```

---

### Task 8: Ten-lens circular suite and iframe switching

**Files:**
- Create: `mirror-city/suite/server.js`
- Create: `mirror-city/suite/public/index.html`
- Create: `mirror-city/suite/public/styles.css`
- Create: `mirror-city/suite/public/suite.js`
- Create: `mirror-city/test/suite.test.js`
- Modify: `miniature-world/server/static-server.js`

**Interfaces:**
- Consumes: `EDITIONS`, `positionLenses`, `getActiveEditions`.
- Produces: suite on `127.0.0.1:4320`, ring UI, safe local iframe loading.

- [ ] **Step 1: Write failing suite tests**

```js
test('suite page exposes ten lens buttons and two active frames', () => {
  assert.match(html, /id="lens-ring"/);
  assert.match(html, /id="edition-frame"/);
  assert.match(html, /data-edition-count="10"/);
  assert.match(html, /COMING SOON/);
});

test('only registered local origins are embeddable', () => {
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4318/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4319/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:9999/'), false);
  assert.equal(isAllowedEditionUrl('https://example.com/'), false);
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `node --test mirror-city/test/suite.test.js`  
Expected: FAIL because suite files do not exist.

- [ ] **Step 3: Build suite layout**

- Full-screen dark gallery background.
- Central 16:9 iframe with selected edition.
- 10 circular lens nodes positioned on an ellipse around it.
- Selected: scale 1.22, full saturation, bright border.
- Others: scale 0.82, 35% opacity, reduced saturation.
- Left/right drag, touch swipe, wheel, ArrowLeft/ArrowRight rotate ring.
- Enter opens selected active edition.
- `COMING SOON` nodes are not activatable.
- Title panel shows lens, subject, style and edition number.

- [ ] **Step 4: Programmatic circular thumbnails**

Each lens contains a canvas or CSS-generated circular preview using edition palettes and motifs:

- Edition 01: ink washes, grey strokes, red seal.
- Edition 02: ivory ground, black/rust/ochre/slate/teal drip webs.
- Placeholder: subdued numbered lens with concentric rings.

- [ ] **Step 5: Implement safe iframe loading and CSP**

- Suite only accepts `http://127.0.0.1:<registered-port>/`.
- Set iframe `title` per edition and `referrerpolicy="no-referrer"`.
- Edition 02 CSP allows `frame-ancestors 'self' http://127.0.0.1:4320`.
- Modify Edition 01 CSP in `miniature-world/server/static-server.js` to allow the same local suite origin.
- Do not permit arbitrary external URL embedding.

- [ ] **Step 6: Run tests and commit**

Run: `node --test mirror-city/test/suite.test.js`  
Expected: PASS.

```bash
git add mirror-city/suite mirror-city/test/suite.test.js miniature-world/server/static-server.js
git commit -m "feat: add ten-lens Mirror City suite"
```

---

### Task 9: Documentation, full tests and local live verification

**Files:**
- Create: `mirror-city/README.md`
- Modify: `mirror-city/editions/edition-02/README.md` if separated.

**Interfaces:**
- Consumes: all Edition 02 and suite modules.
- Produces: runnable 4319/4320 services and verification evidence.

- [ ] **Step 1: Write series README**

Document:

```bash
node miniature-world/server/index.js       # Edition 01, 4318
node mirror-city/editions/edition-02/server/index.js  # Edition 02, 4319
node mirror-city/suite/server.js           # Ten-lens suite, 4320
```

Explain:

- Edition 01 and 02 lens/subject pairs.
- U.S. media sources and China filter.
- Fixed Yunhe city.
- Pollock-inspired drip grammar and no copied artwork.
- English evidence UI.
- Paint-splash dissolve.
- 10-lens ring with two active/eight coming-soon.
- Cache separation.

- [ ] **Step 2: Run all test suites**

Run:

```bash
node --test
cd mirror-city/editions/edition-02 && node --test
```

Expected: all existing repo tests and new Edition 02/suite tests pass.

- [ ] **Step 3: Run services and API smoke tests**

Start all three services in separate terminals. Verify:

```bash
curl -fsS http://127.0.0.1:4318/api/health
curl -fsS http://127.0.0.1:4319/api/health
curl -fsS http://127.0.0.1:4320/ | grep -o 'lens-ring'
```

Expected: both editions healthy and suite page contains the lens ring.

- [ ] **Step 4: Browser verification**

- `4318` still shows Edition 01.
- `4319` shows a Pollock-inspired flat China city with English evidence.
- `4320` shows 10 lens nodes in a ring.
- Edition 01 and 02 highlight/dim correctly and load into central 16:9 iframe.
- `COMING SOON` nodes cannot open.
- Left/right drag and Arrow keys rotate the ring.
- Edition 02 paint splash fully covers the old image and regenerates same-report composition.
- Reduced motion still switches editions and regenerates without particle effects.
- Console has no errors.

- [ ] **Step 5: Commit**

```bash
git add mirror-city/README.md
git commit -m "docs: document Mirror City edition two and lens suite"
```

---

## Plan Self-Review

**Spec coverage:** Tasks 1–3 cover registry, U.S. sources, China filtering, Edition 02 snapshots/cache and 4319 service. Task 4 covers fixed Yunhe city and drip structure. Task 5 covers deterministic drip rendering. Task 6 covers English evidence UI and 2D navigation. Task 7 covers paint-splash dissolve. Task 8 covers the ten-lens suite and safe iframe switching. Task 9 covers docs and full verification.

**Placeholder scan:** Every task includes exact files, interfaces, test snippets, run commands and commits. Reserved future editions use explicit `COMING SOON` metadata, not implementation placeholders.

**Type consistency:** Edition 02 profile fields stay consistent across snapshot, cache, planner, UI and suite. Lens geometry returns `{ index, angle, x, y }`. Drip scene uses flat `x/y/width/height`; no yaw, pitch, depth or projected corners appear in later tasks. Paint dissolve phases match runtime tests.

**Review focus coverage:** China false-positive filtering in Task 2; sparse-city marks in Task 4; deterministic dense trails in Tasks 4–5; ring boundary wrap in Tasks 1 and 8; iframe origin safety in Task 8; reduced-motion cover in Task 7.
