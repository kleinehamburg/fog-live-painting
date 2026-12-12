# 《镜城》Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Tang Chang'an diorama at `127.0.0.1:4318` with Mirror City: a deterministic composite American city generated from Chinese-media reports about the United States, rendered as an ink-and-watercolor architectural view, with an English interface and a Chinese-fireworks dissolve-and-reinterpret interaction.

**Architecture:** Keep the existing dependency-free Node server, cache, Canvas renderer, and interaction shell, but introduce a region-observation profile that separates the reporting lens from the depicted subject. Filter the existing Chinese-language feeds for U.S.-related stories, map them to U.S. civic themes, plan one fixed fictional composite city, and render it with architectural ink-and-watercolor grammar. A second deterministic seed drives same-story reinterpretation after a celebratory firework dissolve.

**Tech Stack:** Node.js 22+, native `fetch`, `node:test`, native ES modules, HTML, CSS, Canvas 2D; no third-party dependencies.

**Spec:** `docs/superpowers/specs/2026-12-12-mirror-city-design.md`

## Global Constraints

- New work lives under `miniature-world/` and replaces the active `4318` artwork; Git history preserves the Tang version.
- The service defaults to `127.0.0.1:4318` and never exposes a public interface by default.
- Snapshot `version` is exactly `2`.
- `status` is exactly one of `live`, `cached`, `demo`.
- `contentLanguage` is `zh-CN`; `uiLanguage` is `en`.
- Every visible interface label, button, tooltip, error, district, building, person, vehicle, activity, and explanation in the artwork is English.
- Chinese news titles and summaries remain unchanged and are marked `Source text · Chinese`.
- `dissolveStyle` is exactly `chinese-fireworks`.
- The fictional city is fixed across days for comparison; the same story plus the same reinterpretation index must generate the same scene deterministically.
- Firework dissolve must never use a fireball, blast wave, rubble, injury, or attack imagery.
- No third-party runtime or test dependencies.
- Existing `node server/index.js` and `node voice-trace/server/index.js` behavior and ports remain unchanged.
- Existing root tests must continue to pass.

## Review Focus

- A headline mentioning “美元” but not the United States: the filter must reject it rather than treating currency language alone as U.S. relevance.
- A Chinese headline with no English translation: the UI must preserve the original Chinese and clearly label it `Source text · Chinese`, while surrounding controls remain English.
- A cached Tang-era snapshot: version/profile mismatch must invalidate it and never leak Tang buildings, horse carriages, or Chinese interface labels.
- A rapid double-click on `DISSOLVE & REINTERPRET`: the second click must be ignored while the dissolve/replay lifecycle is active.
- A reduced-motion or low-power viewer: the dissolve must fall back to a brief fade and the city must still receive a new deterministic layout.
- A failed refresh while Mirror City is visible: the current canvas and same-story replay state must remain usable while status becomes `cached` or the existing world remains in place.

---

### Task 1: Mirror City profile, U.S. filter, and snapshot v2

**Files:**
- Create: `miniature-world/shared/profile.js`
- Create: `miniature-world/server/us-filter.js`
- Modify: `miniature-world/server/snapshot.js`
- Modify: `miniature-world/data/demo-world.json`
- Create: `miniature-world/test/us-filter.test.js`
- Modify: `miniature-world/test/snapshot.test.js`

**Interfaces:**
- Consumes: existing `hashString` only.
- Produces: `MIRROR_CITY_PROFILE`, `US_POLICY_TERMS`, `isUsRelatedArticle(article): boolean`, `filterUsArticles(articles): NewsArticle[]`, `validateSnapshot(value)`.

- [ ] **Step 1: Write failing U.S.-filter tests**

```js
// miniature-world/test/us-filter.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { filterUsArticles, isUsRelatedArticle } from '../server/us-filter.js';

const base = { summary: '', url: 'https://example.com/a', sourceName: 'CCTV', sourceUrl: 'https://news.cctv.com/world/', publishedAt: null, position: 0 };

test('accepts U.S. institutions, places, and policy subjects', () => {
  assert.equal(isUsRelatedArticle({ ...base, title: '美国国会就新一轮关税政策举行听证' }), true);
  assert.equal(isUsRelatedArticle({ ...base, title: '华盛顿与硅谷如何应对人工智能监管' }), true);
});

test('rejects a currency-only headline without a U.S. subject', () => {
  assert.equal(isUsRelatedArticle({ ...base, title: '美元汇率短线波动，市场等待新的经济数据' }), false);
});

test('filters unrelated world news while preserving order', () => {
  const articles = [
    { ...base, title: '欧洲多国讨论新的气候合作框架' },
    { ...base, title: '美国白宫公布新的科技投资计划' },
    { ...base, title: '美国加州港口货运量回升' }
  ];
  assert.deepEqual(filterUsArticles(articles).map((article) => article.title), [
    '美国白宫公布新的科技投资计划',
    '美国加州港口货运量回升'
  ]);
});
```

- [ ] **Step 2: Run the filter tests to verify failure**

Run: `cd miniature-world && node --test test/us-filter.test.js`  
Expected: FAIL because `server/us-filter.js` does not exist.

- [ ] **Step 3: Implement profile and U.S. relevance filter**

```js
// miniature-world/shared/profile.js
export const MIRROR_CITY_PROFILE = Object.freeze({
  id: 'mirror-city-us-v1',
  version: 2,
  lens: 'Chinese media',
  subject: 'United States',
  cityProfile: 'meridian-composite-us',
  visualStyle: 'ink-watercolor-architectural',
  dissolveStyle: 'chinese-fireworks',
  contentLanguage: 'zh-CN',
  uiLanguage: 'en'
});
```

```js
// miniature-world/server/us-filter.js (core logic)
const PLACE_TERMS = ['美国', '美方', '全美', '华盛顿', '白宫', '国会', '五角大楼', '纽约', '加州', '得州', '硅谷', '底特律', '休斯敦', '洛杉矶', '芝加哥', '波士顿', '西雅图', '佛罗里达'];
const INSTITUTION_TERMS = ['美国政府', '美联储', '最高法院', '国务院', '国防部', '共和党', '民主党', '特朗普', '拜登'];
const POLICY_TERMS = ['美国科技', '美国芯片', '美国大选', '美国枪击', '美国移民', '美国关税', '美国港口', '美国铁路', '美股', '华尔街'];

export const US_POLICY_TERMS = [...new Set([...PLACE_TERMS, ...INSTITUTION_TERMS, ...POLICY_TERMS])];
export function isUsRelatedArticle(article) {
  const text = `${article.title || ''} ${article.summary || ''}`;
  const hasSubject = [...PLACE_TERMS, ...INSTITUTION_TERMS].some((term) => text.includes(term));
  const hasPolicy = POLICY_TERMS.some((term) => text.includes(term));
  return hasSubject || (hasPolicy && /美国|美方|华尔街|美股/.test(text));
}
export const filterUsArticles = (articles) => articles.filter(isUsRelatedArticle);
```

- [ ] **Step 4: Update snapshot tests and validation to version 2**

Add a valid fixture with `version: 2`, all six profile fields, and a `theme` containing English `label`, `district`, `hero`, arrays, and palette. Add assertions:

```js
assert.equal(validateSnapshot(validV2).ok, true);
assert.equal(validateSnapshot({ ...validV2, version: 1 }).ok, false);
assert.equal(validateSnapshot({ ...validV2, lens: '' }).ok, false);
assert.equal(validateSnapshot({ ...validV2, uiLanguage: 'zh-CN' }).ok, false);
assert.equal(validateSnapshot({ ...validV2, dissolveStyle: 'generic-explosion' }).ok, false);
```

- [ ] **Step 5: Replace the demo snapshot with an English Mirror City demo**

Write `data/demo-world.json` with:

```json
{
  "version": 2,
  "status": "demo",
  "day": "2026-12-12",
  "lens": "Chinese media",
  "subject": "United States",
  "cityProfile": "meridian-composite-us",
  "visualStyle": "ink-watercolor-architectural",
  "dissolveStyle": "chinese-fireworks",
  "contentLanguage": "zh-CN",
  "uiLanguage": "en",
  "source": { "name": "Mirror City demo", "url": "", "publishedAt": null },
  "article": { "title": "演示：中国媒体中的美国一日", "summary": "当前没有可用的美国相关报道，正在展示明确标注的生成演示城市。", "url": "" },
  "theme": {
    "id": "federal-hearing",
    "label": "Federal Hearing",
    "category": "politics",
    "district": "Meridian Federal District",
    "hero": "hearing-hall",
    "palette": ["#5c6a6c", "#9b6b4f", "#ddd3bd", "#2d3537"],
    "supporting": ["courthouse", "media-plaza", "security-perimeter", "transit-station"],
    "people": ["official", "journalist", "lawyer", "resident"],
    "traffic": ["black-sedan", "bus", "news-van"],
    "activities": ["hearing", "press-standup", "commuting", "community-meeting"],
    "motif": ["column", "microphone"]
  },
  "reasoning": { "matchedTitleTerms": [], "matchedSummaryTerms": [], "categoryScore": 0, "fallback": true },
  "seed": 28173542
}
```

- [ ] **Step 6: Run tests and commit**

Run: `cd miniature-world && node --test test/us-filter.test.js test/snapshot.test.js`  
Expected: PASS.

```bash
git add miniature-world/shared/profile.js miniature-world/server/us-filter.js miniature-world/server/snapshot.js miniature-world/data/demo-world.json miniature-world/test/us-filter.test.js miniature-world/test/snapshot.test.js
git commit -m "feat: define Mirror City profile and US story filter"
```

---

### Task 2: U.S. civic theme engine with English labels

**Files:**
- Modify: `miniature-world/server/theme-engine.js`
- Modify: `miniature-world/test/theme-engine.test.js`

**Interfaces:**
- Consumes: `MIRROR_CITY_PROFILE`, `filterUsArticles`, `hashString`.
- Produces: `selectLeadArticle(articles, day): NewsArticle | null`, `extractTheme(article, seed): Theme`, `buildWorldSnapshot({ articles, day, now, errors, status }): WorldSnapshotV2`.

- [ ] **Step 1: Replace Tang-oriented tests with U.S. civic tests**

```js
import { MIRROR_CITY_PROFILE } from '../shared/profile.js';

const article = {
  title: '美国硅谷人工智能平台监管举行听证',
  summary: '议员与科技公司代表讨论新的平台规则。',
  url: 'https://example.com/a',
  sourceName: '央视网',
  sourceUrl: 'https://news.cctv.com/world/',
  publishedAt: '2026-12-11T16:00:00.000Z',
  position: 0
};

test('technology headline maps to Innovation Campus', () => {
  const theme = extractTheme(article, 99);
  assert.equal(theme.category, 'technology');
  assert.equal(theme.label, 'Platform Regulation Hearing');
  assert.match(theme.district, /Innovation Campus|Federal District/);
  assert.ok(theme.people.every((person) => /^[a-z-]+$/.test(person)));
});

test('snapshot carries profile metadata and English UI policy', () => {
  const snapshot = buildWorldSnapshot({ articles: [article], day: '2026-12-12', now: new Date('2026-12-12T01:00:00Z'), errors: [], status: 'live' });
  assert.equal(snapshot.lens, MIRROR_CITY_PROFILE.lens);
  assert.equal(snapshot.subject, 'United States');
  assert.equal(snapshot.cityProfile, 'meridian-composite-us');
  assert.equal(snapshot.dissolveStyle, 'chinese-fireworks');
  assert.equal(snapshot.contentLanguage, 'zh-CN');
  assert.equal(snapshot.uiLanguage, 'en');
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd miniature-world && node --test test/theme-engine.test.js`  
Expected: FAIL because the existing engine still emits Tang labels and lacks profile metadata.

- [ ] **Step 3: Implement eight U.S. theme families**

Create `THEME_DEFINITIONS` for: `federal-politics`, `economy-finance`, `technology-platforms`, `industry-infrastructure`, `society-rights`, `diplomacy-security`, `climate-disaster`, and `culture-media`.

Each entry must have:

- `id`, `label`, `category`, `district`, `hero`.
- Four valid palette colors.
- `supporting` with 3–8 English tokens.
- `people`, `traffic`, `activities`, `motif` with English tokens.
- Chinese filter keywords for matching, separate from visible English labels.

Representative exact mapping:

```js
{ id: 'technology-platforms', label: 'Platform Regulation Hearing', category: 'technology', district: 'Meridian Innovation Campus', hero: 'data-center-hearing', keywords: ['人工智能', '芯片', '平台', '数据中心', '硅谷', '算法'], supporting: ['data-center', 'glass-lab', 'transit-station', 'media-plaza'], people: ['engineer', 'journalist', 'lawmaker', 'student'], traffic: ['shuttle', 'rideshare', 'news-van'], activities: ['hearing', 'product-demo', 'press-standup', 'commuting'], motif: ['circuit', 'camera'] }
```

- [ ] **Step 4: Implement selection and snapshot assembly**

`scoreArticle(article, day)` must require U.S. relevance before scoring, add recency based on `publishedAt`, reward concrete U.S. place/institution/policy terms, and tie-break with `hashString(`${day}:${title}`)`.

`buildWorldSnapshot` must:

1. Select from `filterUsArticles(articles)`.
2. Throw `NO_US_ARTICLES` when none remain.
3. Derive `seed = hashString(`${day}:${title}:${sourceName}:${theme.id}`)`.
4. Emit `version: 2` and every `MIRROR_CITY_PROFILE` field.
5. Keep the Chinese title and summary unchanged.
6. Put reasoning at snapshot root.

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/theme-engine.test.js`  
Expected: PASS, including Chinese keyword evidence and English spatial labels.

```bash
git add miniature-world/server/theme-engine.js miniature-world/test/theme-engine.test.js
git commit -m "feat: map US reporting to Mirror City themes"
```

---

### Task 3: Snapshot-v2 cache and failure states

**Files:**
- Modify: `miniature-world/server/world-service.js`
- Modify: `miniature-world/test/world-service.test.js`

**Interfaces:**
- Consumes: `collectNews`, `buildWorldSnapshot`, `filterUsArticles`, `validateSnapshot`, `stableDay`, `MIRROR_CITY_PROFILE`.
- Produces: same service API with `getCurrent({ demo })`, `refresh({ force })`, `getHealth()` operating on v2 snapshots.

- [ ] **Step 1: Update cache tests for v2 and old-cache invalidation**

```js
test('writes a v2 Mirror City cache', async () => {
  const demoV2 = JSON.parse(await readFile(new URL('../data/demo-world.json', import.meta.url)));
  const dataDir = await mkdtemp(join(tmpdir(), 'mirror-city-'));
  const service = createWorldService({
    dataDir,
    collect: async () => ({ articles: [{ title: '美国白宫公布科技政策', summary: '', url: 'https://example.com/a', sourceName: 'CCTV', sourceUrl: 'https://news.cctv.com/world/', publishedAt: null, position: 0 }], errors: [] }),
    build: () => ({ ...demoV2, status: 'live' }),
    now: () => new Date('2026-12-12T01:00:00.000Z')
  });
  await service.init();
  assert.equal((await service.refresh({ force: true })).version, 2);
  assert.equal(service.getHealth().profileVersion, 'mirror-city-us-v1');
  await rm(dataDir, { recursive: true, force: true });
});

test('ignores a version-1 Tang cache', async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'mirror-city-'));
  await writeFile(join(dataDir, 'latest-world.json'), JSON.stringify({ ...demoV2, version: 1 }));
  const service = createWorldService({ dataDir, collect: async () => ({ articles: [], errors: [] }), build: () => demoV2, now: () => new Date('2026-12-12T01:00:00.000Z') });
  await service.init();
  assert.equal(service.getCurrent().version, 2);
  await rm(dataDir, { recursive: true, force: true });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd miniature-world && node --test test/world-service.test.js`  
Expected: FAIL until cache validation, profile version and v2 demo handling are implemented.

- [ ] **Step 3: Implement v2 cache rules**

- Use the injected `build` function in tests; default to `buildWorldSnapshot`.
- On initialization, accept `latest-world.json` only when `validateSnapshot` passes and `version === 2` and `profileVersion === MIRROR_CITY_PROFILE.id`.
- On successful refresh, write `profileVersion: MIRROR_CITY_PROFILE.id` into the cached JSON.
- On zero U.S. articles, retain the current v2 world as `cached`; if no v2 cache exists, return `demo`.
- Record `NO_US_ARTICLES` in health when filtering removes every article.
- Preserve the existing 60-second forced-refresh bypass and atomic write behavior.

- [ ] **Step 4: Run tests and commit**

Run: `cd miniature-world && node --test test/world-service.test.js`  
Expected: PASS.

```bash
git add miniature-world/server/world-service.js miniature-world/test/world-service.test.js
git commit -m "feat: migrate Mirror City cache to snapshot v2"
```

---

### Task 4: Fixed composite American city planner

**Files:**
- Replace: `miniature-world/public/scene-planner.js`
- Create: `miniature-world/test/scene-planner.test.js`

**Interfaces:**
- Consumes: `createRng`, `hashString`, `MIRROR_CITY_PROFILE`, `WorldSnapshotV2`.
- Produces: `MERIDIAN_CITY`, `planWorld(snapshot): CityScenePlan`.
- `CityScenePlan`: `{ seed, profile, theme, article, palette, terrain, city, roads, buildings, props, actors, activities }`.

- [ ] **Step 1: Write failing fixed-city tests**

```js
test('plans all seven fixed districts and a hero building', () => {
  const world = planWorld(demoV2);
  assert.deepEqual(world.city.zones.map((zone) => zone.id), [
    'federal-district', 'financial-core', 'main-street', 'innovation-campus',
    'harbor-industry', 'suburban-edge', 'river-park'
  ]);
  assert.ok(world.buildings.length >= 12);
  assert.equal(world.buildings.filter((building) => building.role === 'hero').length, 1);
  assert.ok(world.roads.length >= 5);
  assert.ok(world.actors.some((actor) => actor.kind === 'bus'));
  assert.ok(world.actors.some((actor) => actor.kind === 'taxi'));
  assert.ok(world.activities.includes('commuting'));
});

test('keeps the city deterministic and removes Tang vocabulary', () => {
  const a = planWorld(demoV2);
  const b = planWorld(demoV2);
  assert.deepEqual(a, b);
  const serialized = JSON.stringify(a);
  for (const forbidden of ['tang-', '马车', '牛车', '肩舆', '含元殿', '里坊']) {
    assert.equal(serialized.includes(forbidden), false);
  }
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd miniature-world && node --test test/scene-planner.test.js`  
Expected: FAIL because the current planner still emits Tang architecture.

- [ ] **Step 3: Define fixed city zones and road network**

```js
export const MERIDIAN_CITY = {
  id: 'meridian-composite-us',
  name: 'Meridian',
  zones: [
    { id: 'federal-district', label: 'Federal District', x: 0, z: -245, w: 620, d: 210, palette: 'stone' },
    { id: 'financial-core', label: 'Financial Core', x: -250, z: -40, w: 410, d: 230, palette: 'glass' },
    { id: 'main-street', label: 'Main Street', x: 335, z: -20, w: 380, d: 260, palette: 'brick' },
    { id: 'innovation-campus', label: 'Innovation Campus', x: -410, z: 260, w: 420, d: 220, palette: 'glass' },
    { id: 'harbor-industry', label: 'Harbor & Industry', x: 455, z: 270, w: 430, d: 230, palette: 'steel' },
    { id: 'suburban-edge', label: 'Suburban Edge', x: -680, z: 100, w: 180, d: 380, palette: 'residential' },
    { id: 'river-park', label: 'River Park', x: 0, z: 150, w: 290, d: 120, palette: 'park' }
  ]
};
```

Roads must include `Civic Avenue`, `Market Street`, `Harbor Expressway`, `Campus Loop`, and a light-rail or elevated transit corridor. Use projected `{ x, z }` point arrays and widths, not screen coordinates.

- [ ] **Step 4: Plan buildings, props, actors, and activities**

- At least 12 buildings: one theme hero, three Federal District civic buildings, two financial towers, three Main Street mixed-use buildings, two innovation buildings, two industrial/port buildings, two suburban homes and one park pavilion.
- Every building has `{ id, role, type, x, z, w, d, h, color, roof, label }`; labels are English.
- Props include streetlights, traffic signals, fire escapes, bus stop, guard rail, billboard, camera, trash can and trees.
- Actors include at least 20 pedestrians and eight vehicles/transit objects: `bus`, `taxi`, `rideshare`, `news-van`, `delivery-van`, `sedan`, `bicycle`, `train` or `subway`.
- Ensure `commuting`, `talking`, `shopping` and `park-walk` appear even when the news category is crisis-oriented.
- Use the seed only for jitter, window count, actor offsets and small prop placement; district positions are fixed.

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/scene-planner.test.js`  
Expected: PASS.

```bash
git add miniature-world/public/scene-planner.js miniature-world/test/scene-planner.test.js
git commit -m "feat: plan the fixed Meridian composite US city"
```

---

### Task 5: Ink-and-watercolor architectural renderer

**Files:**
- Modify: `miniature-world/public/render-model.js`
- Replace: `miniature-world/public/renderer.js`
- Modify: `miniature-world/test/render-model.test.js`

**Interfaces:**
- Consumes: `CityScenePlan`, `projectPoint`, `projectPolygon`, `averageDepth`.
- Produces: `buildDrawList(scene, time, camera, introProgress): DrawItem[]`, `findHit(drawList, x, y): DrawItem | null`, `createRenderer(canvas)`.

- [ ] **Step 1: Update draw-list tests**

```js
test('draw list includes watercolor city zones and the hero', () => {
  const sceneV2 = planWorld(JSON.parse(await readFile(new URL('../data/demo-world.json', import.meta.url))));
  const list = buildDrawList(sceneV2, 8, camera, 1);
  assert.ok(list.some((item) => item.kind === 'city-zone'));
  assert.ok(list.some((item) => item.kind === 'building' && item.role === 'hero'));
  assert.ok(list.some((item) => item.kind === 'road'));
  assert.ok(list.some((item) => item.kind === 'actor' && item.actor.kind === 'bus'));
  for (let i = 1; i < list.length; i += 1) assert.ok(list[i - 1].depth <= list[i].depth + 0.001);
});

test('renderer source uses architectural ink-watercolor phases', async () => {
  const source = await readFile(new URL('../public/renderer.js', import.meta.url), 'utf8');
  assert.match(source, /wash/);
  assert.match(source, /ink/);
  assert.match(source, /paper/);
  assert.doesNotMatch(source, /arc\([^\n]+size \* 0\.38/);
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd miniature-world && node --test test/render-model.test.js`  
Expected: FAIL because the renderer still has Tang blocks and lacks `city-zone` items.

- [ ] **Step 3: Implement the architectural drawing model**

- Add city zones as `kind: 'city-zone'` ground items.
- Project vertical building corners and depth-sort walls, windows and rooftops.
- Buildings use sharp architectural silhouettes: neoclassical steps and columns, glass curtain walls, brick lintels and fire escapes, warehouses, suburban gables and transit canopies.
- Draw actors as in-scale architectural entourage, not rounded children’s characters.
- Use `INK = '#343a3b'`, paper `#eee7d8`, wash blue-grey `#71868a`, brick `#9a604d`, stone `#c9c1af`, park green `#74836b`, warning ochre `#bd7d3f`.
- Draw layers in this order: paper grain, distant city haze, terrain, water, zone washes, roads, buildings/props/actors by depth, architectural line pass, soft watercolor blooms, final paper fibers.
- `introProgress` scales building height from 0.15 to 1 and fades entourage in after 0.4.
- Pointer hit testing continues to work through the projected building bounds.

- [ ] **Step 4: Run tests and commit**

Run: `cd miniature-world && node --test test/render-model.test.js`  
Expected: PASS.

```bash
git add miniature-world/public/render-model.js miniature-world/public/renderer.js miniature-world/test/render-model.test.js
git commit -m "feat: render Mirror City as an architectural watercolor"
```

---

### Task 6: Deterministic firework dissolve engine

**Files:**
- Create: `miniature-world/public/dissolve.js`
- Create: `miniature-world/public/fireworks-renderer.js`
- Create: `miniature-world/test/dissolve.test.js`

**Interfaces:**
- Consumes: `createRng`, `hashString`, `CityScenePlan`.
- Produces: `deriveReinterpretSeed(baseSeed, reinterpretationIndex, themeId): number`, `createDissolveState(scene): DissolveState`, `sampleDissolve(state, progress): DissolveSample`, `drawFireworks(ctx, state, progress, options): void`.
- `DissolveSample` has `{ phase, cityOpacity, inkOpacity, paperShards, bursts, smoke }`.

- [ ] **Step 1: Write failing deterministic dissolve tests**

```js
test('same story and replay index derive the same seed', () => {
  assert.equal(deriveReinterpretSeed(100, 0, 'technology'), deriveReinterpretSeed(100, 0, 'technology'));
  assert.notEqual(deriveReinterpretSeed(100, 0, 'technology'), deriveReinterpretSeed(100, 1, 'technology'));
});

test('dissolve state is deterministic and bounded', () => {
  const sceneV2 = planWorld(JSON.parse(await readFile(new URL('../data/demo-world.json', import.meta.url))));
  const a = createDissolveState(sceneV2);
  const b = createDissolveState(sceneV2);
  assert.deepEqual(a, b);
  assert.ok(a.paperShards.length <= 420);
  assert.ok(a.bursts.length <= 12);
  const sample = sampleDissolve(a, 0.55);
  assert.ok(sample.paperShards.length > 0);
  assert.ok(sample.bursts.some((burst) => burst.particles.length > 16));
  assert.equal(sample.phase, 'bloom');
});

test('reduced motion uses fade phases without particle bursts', () => {
  const sample = sampleDissolve(createDissolveState(sceneV2), 0.5, { reducedMotion: true });
  assert.equal(sample.bursts.length, 0);
  assert.equal(sample.phase, 'fade');
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd miniature-world && node --test test/dissolve.test.js`  
Expected: FAIL because the dissolve modules do not exist.

- [ ] **Step 3: Implement deterministic seed and lifecycle**

```js
export function deriveReinterpretSeed(baseSeed, reinterpretationIndex, themeId) {
  return hashString(`${baseSeed}:${themeId}:${reinterpretationIndex}`) >>> 0;
}

export function sampleDissolve(state, rawProgress, { reducedMotion = false } = {}) {
  const progress = Math.min(1, Math.max(0, rawProgress));
  if (reducedMotion) {
    return { phase: 'fade', cityOpacity: progress < 0.5 ? 1 - progress * 2 : (progress - 0.5) * 2, inkOpacity: 0, paperShards: [], bursts: [], smoke: [] };
  }
  if (progress < 0.28) return { phase: 'ink-release', cityOpacity: 1 - progress * 1.8, inkOpacity: 1 - progress * 3, paperShards: [], bursts: [], smoke: [] };
  if (progress < 0.78) return { phase: 'bloom', cityOpacity: Math.max(0, 1 - progress * 1.45), inkOpacity: 0, paperShards: state.paperShards, bursts: state.bursts, smoke: state.smoke };
  return { phase: 'reform', cityOpacity: 0, inkOpacity: (progress - 0.78) / 0.22, paperShards: state.paperShards, bursts: [], smoke: state.smoke };
}
```

`createDissolveState` makes no more than 420 paper shards, 12 bursts and 96 smoke wisps. All positions and colors come from `createRng(hashString(`${scene.seed}:dissolve`))`. Bursts use gold-red chrysanthemum, blue-green willow, and ochre ring patterns; no fireball or blast wave.

- [ ] **Step 4: Implement the firework rendering**

`fireworks-renderer.js` draws:

- Paper shards as translucent polygons with ink edges.
- Burst particles as short radial strokes and glowing dots.
- Smoke as low-alpha circular watercolor washes.
- A final clean paper wipe during `reform`.

No radial orange fireball, no thick black smoke, no debris that implies injury. During reduced motion, draw only a paper-colored full-canvas fade.

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/dissolve.test.js`  
Expected: PASS.

```bash
git add miniature-world/public/dissolve.js miniature-world/public/fireworks-renderer.js miniature-world/test/dissolve.test.js
git commit -m "feat: add deterministic Chinese firework dissolve"
```

---

### Task 7: English Mirror City interface

**Files:**
- Replace: `miniature-world/public/index.html`
- Modify: `miniature-world/public/ui.js`
- Modify: `miniature-world/public/client.js`
- Modify: `miniature-world/public/styles.css`
- Modify: `miniature-world/test/public-contract.test.js`

**Interfaces:**
- Consumes: `WorldSnapshotV2`, `CityScenePlan`.
- Produces: English overlay DOM and `createOverlay(root)` with `setWorld`, `setStatus`, `openDetails`, `closeDetails`, `setBusy`, `setTooltip`, `showToast`.
- Required IDs: `world-canvas`, `status-pill`, `story-strip`, `details-panel`, `refresh-button`, `demo-button`, `dissolve-button`, `article-link`, `tooltip`, `status-message`.

- [ ] **Step 1: Write failing English UI contract test**

```js
test('page is English-first and preserves Chinese source labeling', () => {
  assert.match(html, /Mirror City/);
  assert.match(html, /Lens: Chinese media/);
  assert.match(html, /Subject: The United States/);
  assert.match(html, /Source text · Chinese/);
  assert.match(html, /id="dissolve-button"/);
  assert.match(html, /DISSOLVE &amp; REINTERPRET|DISSOLVE & REINTERPRET/);
  assert.match(html, /Regenerate from today's reports/);
  assert.doesNotMatch(html, /一隅世界|长安|唐城/);
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `cd miniature-world && node --test test/public-contract.test.js`  
Expected: FAIL because the page still uses Tang and Chinese UI labels.

- [ ] **Step 3: Replace the page shell and controls**

Build a 16:9 frame with:

- Header: `MIRROR CITY`, `A reported American day`, `Lens: Chinese media`, `Subject: The United States`.
- Status pill: `LIVE / CACHED / DEMO` with English explanations.
- Main news strip: original Chinese headline, `Source text · Chinese`, English theme label.
- Buttons: `Pause`, `Hide interface`, `Fullscreen`, `Refresh reports`, `Demo city`, `DISSOLVE & REINTERPRET`.
- Details panel: Chinese source title/summary at top, English translation reasoning below, ASCII source marker and link.
- English disclaimer: `This is an artistic translation of a reported perspective, not an objective representation of the United States.`

- [ ] **Step 4: Update overlay rendering and language policy**

`ui.js` must use `textContent` only, preserve `article.title` and `article.summary` verbatim, tag the source block with `Source text · Chinese`, and translate the theme/supporting/people/traffic/activity tokens through an English label table. It must not translate the source article.

`styles.css` becomes an architectural presentation sheet: off-white drawing paper, thin rules, mono/technical labels, restrained watercolor swatches, dark ink, no children’s picture-book typography. Keep responsive bottom sheet and reduced motion rules.

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/public-contract.test.js`  
Expected: PASS.

```bash
git add miniature-world/public/index.html miniature-world/public/ui.js miniature-world/public/client.js miniature-world/public/styles.css miniature-world/test/public-contract.test.js
git commit -m "feat: add English Mirror City interface"
```

---

### Task 8: Integrate dissolve, replay, and English controls

**Files:**
- Modify: `miniature-world/public/main.js`
- Modify: `miniature-world/public/interaction.js`
- Modify: `miniature-world/public/camera.js`
- Create: `miniature-world/public/runtime.js`
- Modify: `miniature-world/test/dissolve.test.js`
- Create: `miniature-world/test/runtime-contract.test.js`

**Interfaces:**
- Consumes: `planWorld`, `createRenderer`, `createDissolveState`, `sampleDissolve`, `drawFireworks`, `deriveReinterpretSeed`, `createOverlay`.
- Produces: a single runtime lifecycle: `ready → dissolving → reinterpreting → ready`.

- [ ] **Step 1: Write failing runtime contract tests**

```js
test('dissolve ignores repeated activation while active', () => {
  const runtime = createMirrorRuntimeContract();
  assert.equal(runtime.activateDissolve(), true);
  assert.equal(runtime.activateDissolve(), false);
  runtime.finishDissolve();
  assert.equal(runtime.activateDissolve(), true);
});

test('reinterpretation keeps article identity and changes seed', () => {
  const first = planWorld({ ...demoV2, seed: 100 });
  const second = planWorld({ ...demoV2, seed: deriveReinterpretSeed(100, 1, demoV2.theme.id) });
  assert.equal(first.article.title, second.article.title);
  assert.notEqual(first.seed, second.seed);
  assert.notDeepEqual(first.buildings, second.buildings);
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd miniature-world && node --test test/runtime-contract.test.js test/dissolve.test.js`  
Expected: FAIL because no runtime contract or dissolve wiring exists.

- [ ] **Step 3: Implement runtime state**

Create a small pure runtime helper in `main.js` or `public/runtime.js`:

```js
export function createMirrorRuntimeContract() {
  let phase = 'ready';
  return {
    phase: () => phase,
    activateDissolve() {
      if (phase !== 'ready') return false;
      phase = 'dissolving';
      return true;
    },
    finishDissolve() { phase = 'ready'; },
    beginReinterpretation() { phase = 'reinterpreting'; },
    finishReinterpretation() { phase = 'ready'; }
  };
}
```

`main.js` must:

1. Render the current scene normally.
2. On dissolve activation, freeze normal actors/camera, lock buttons, snapshot current draw list, create dissolve state, and animate `sampleDissolve` over 3.2 seconds.
3. On completion, derive a new seed with `deriveReinterpretSeed(currentSeed, reinterpretationIndex, theme.id)`.
4. Build a new scene with the same snapshot and new seed.
5. Run the existing intro build animation, update status to `LIVE` if current snapshot is live, and re-enable controls.
6. Reset reinterpretation index on page load and on a new news snapshot.
7. Use fade-only behavior when `prefers-reduced-motion` matches.

- [ ] **Step 4: Implement controls and feedback**

- `DISSOLVE & REINTERPRET` becomes disabled during `dissolving` and `reinterpreting`.
- Button label changes to `DISSOLVING…` during animation.
- `Refresh reports` and `Demo city` are disabled during dissolve.
- Display `Reinterpreting the same report` only after fireworks.
- Details panel remains readable while dissolve runs.
- Keyboard `D` triggers dissolve when ready.

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/runtime-contract.test.js test/dissolve.test.js`  
Expected: PASS.

```bash
git add miniature-world/public/main.js miniature-world/public/interaction.js miniature-world/public/camera.js miniature-world/public/runtime.js miniature-world/test/runtime-contract.test.js miniature-world/test/dissolve.test.js
git commit -m "feat: wire dissolve and same-story reinterpretation"
```

---

### Task 9: Documentation, full verification, and local smoke test

**Files:**
- Replace: `miniature-world/README.md`
- Modify: `miniature-world/test/server.test.js` if a final route contract mismatch appears.

**Interfaces:**
- Consumes: all earlier modules.
- Produces: runnable Mirror City, documentation, test report and browser verification.

- [ ] **Step 1: Rewrite README for Mirror City**

Document:

```bash
cd /Users/fengrunze/Documents/ChatGPT/art\ project
node miniature-world/server/index.js
```

Open `http://127.0.0.1:4318`. Explain:

- Chinese-media lens and U.S. subject.
- Chinese source text is preserved; all controls and generated labels are English.
- Fixed fictional Meridian composite city.
- Ink-and-watercolor architectural rendering.
- `DISSOLVE & REINTERPRET` keeps the same story and changes the visual seed.
- `chinese-fireworks` is a poetic dissolve, not a real attack depiction.
- Cache path and status semantics.
- Commands: `cd miniature-world && node --test`.
- Tang version remains in Git history and is replaced at the active entry.

- [ ] **Step 2: Run the complete repo test suite**

Run: `node --test`  
Expected: all root, Mirror City, fog and voice-trace tests pass.

- [ ] **Step 3: Run local smoke tests**

Start the server in a separate terminal:

```bash
node miniature-world/server/index.js
```

Then verify:

```bash
curl -fsS http://127.0.0.1:4318/api/health
curl -fsS http://127.0.0.1:4318/api/world | head -c 700
curl -fsS http://127.0.0.1:4318/ | grep -o 'dissolve-button'
```

Expected: health is valid, `/api/world` is snapshot v2 with `subject: "United States"`, and the page contains the dissolve control.

- [ ] **Step 4: Browser verification**

Check at 1920 × 1080, 1440 × 900 and a narrow mobile viewport:

- The page shows Mirror City and an ink-watercolor American city.
- The central Chinese headline remains visible and is marked `Source text · Chinese`.
- All controls, labels and explanations are English.
- Dragging, zoom, hover, details, pause and fullscreen work.
- Clicking `DISSOLVE & REINTERPRET` shows fireworks, locks the control, then creates a visibly different same-story city.
- Reduced-motion mode uses a fade instead of particles.
- Console has no errors.
- Existing `4173` and Voice Trace entry points remain untouched.

- [ ] **Step 5: Commit docs and verification changes**

```bash
git add miniature-world/README.md
git commit -m "docs: document Mirror City operation and dissolve interaction"
```

---

## Plan Self-Review

**Spec coverage:** Tasks 1–3 cover the observation profile, U.S. filter, English metadata and v2 cache. Tasks 4–5 cover the fixed Meridian city and architectural rendering. Task 6 covers deterministic fireworks. Tasks 7–8 cover the English interface, source-language preservation, dissolve state and same-story replay. Task 9 covers documentation, full tests and live verification.

**Placeholder scan:** Every task names exact files, public signatures, test commands and commit messages. No `TBD`, `TODO`, deferred implementation or vague “handle errors” step remains.

**Type consistency:** `MIRROR_CITY_PROFILE` fields match snapshot v2 and runtime profile reads. `WorldSnapshotV2.theme` fields match city planner and UI token tables. `deriveReinterpretSeed(baseSeed, index, themeId)` is used consistently in the dissolve and runtime tasks. `DissolveSample` fields match the fireworks renderer and runtime lifecycle.

**Review focus coverage:** Currency-only false positives are tested in Task 1; Chinese-source preservation in Task 7; stale Tang cache in Task 3; repeated dissolve activation in Task 8; reduced-motion fallback in Tasks 6 and 8; refresh failure in Task 3 and existing world-service tests.
