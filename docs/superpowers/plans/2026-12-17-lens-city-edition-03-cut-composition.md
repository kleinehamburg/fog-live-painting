# Cut / Composition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Lens City Edition 03 as a Sino-Russian two-perspective artwork combining Chinese paper-cutting and segmented falling-cut dissolution with Kandinsky-inspired non-objective composition and escaping points, lines, and planes.

**Architecture:** A new `edition-03-cut-composition` application mounts two independent renderer/API stacks under `/paper/` and `/composition/`, coordinated by a shared 16:9 shell. Each side has separate live Chinese or Russian news collection, caches, deterministic art generation, original-language evidence, and a distinct dissolve system.

**Tech Stack:** Node.js 20+, native `node:http`, native `node:test`, HTML/CSS/ES modules, Canvas 2D, RSS and HTML news sources.

**Spec:** `docs/superpowers/specs/2026-12-17-lens-city-edition-03-cut-composition-design.md`

## Global Constraints

- Edition title: `Cut / Composition`.
- Chinese view title: `Paper Lens`.
- Russian view title: `Composition Lens`.
- Toggle labels: `CHINA → RUSSIA` and `RUSSIA → CHINA`.
- Chinese view visual: Chinese traditional paper-cutting.
- Russian view visual: Kandinsky-inspired non-objective points, lines, planes, and colour.
- Chinese dissolve: interlocking paper pieces are cut away and fall out of frame.
- Russian dissolve: points, lines, and planes scatter outward like a fleeing crowd.
- Interface language: English.
- Source labels: `Source text · Chinese` and `Source text · Russian`.
- Local Edition 03 port: `4321`.
- Suite state: `3 ACTIVE · 7 COMING SOON`.
- Keep Edition 01 and Edition 02 unchanged.
- Do not copy a specific historical paper-cut, Kandinsky painting, or signature.
- No audio is required for Edition 03.

## Review Focus

- Hybrid Chinese collection must merge HTML and RSS reports without losing article links or duplicating stories.
- Russian RSS Cyrillic, quotes, and HTML entities must survive parsing intact.
- Cut pieces must initially align exactly with the source image and only separate when cut, not look like random confetti.
- Escaping points, lines, and planes must leave the frame completely rather than recycling or piling up at the edge.
- A failed refresh on one side must never block the shell or the other perspective.

---

### Task 1: Build Chinese and Russian News Pipelines

**Files:**
- Create: `mirror-city/editions/edition-03-cut-composition/package.json`
- Create: `mirror-city/editions/edition-03-cut-composition/.gitignore`
- Create: `mirror-city/editions/edition-03-cut-composition/server/profiles.js`
- Create: `mirror-city/editions/edition-03-cut-composition/server/relevance.js`
- Create: `mirror-city/editions/edition-03-cut-composition/server/sources.js`
- Create: `mirror-city/editions/edition-03-cut-composition/server/theme-engine.js`
- Create: `mirror-city/editions/edition-03-cut-composition/server/snapshot.js`
- Create: `mirror-city/editions/edition-03-cut-composition/server/world-service.js`
- Create: `mirror-city/editions/edition-03-cut-composition/data/demo-cn-ru.json`
- Create: `mirror-city/editions/edition-03-cut-composition/data/demo-ru-cn.json`
- Create: `mirror-city/editions/edition-03-cut-composition/test/news-pipeline.test.js`

**Interfaces:**
- Consumes: `collectNews` from `miniature-world/server/news-sources.js` and `parseUsNewsFeed` / `collectUsNews` from legacy `mirror-city/editions/edition-02/server/sources.js`.
- Produces: `collectChinaRussiaNews(options)`, `collectRussiaChinaNews(options)`, `buildCnRuSnapshot(input)`, `buildRuCnSnapshot(input)`, `createPerspectiveService(options)`.

- [ ] **Step 1: Write failing source, relevance, and snapshot tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { isRussiaRelatedArticle, isChinaRelatedArticleRu } from '../server/relevance.js';
import { buildCnRuSnapshot, buildRuCnSnapshot } from '../server/theme-engine.js';
import { validateCnRuSnapshot, validateRuCnSnapshot } from '../server/snapshot.js';
import { parseUsNewsFeed } from '../../edition-02/server/sources.js';

const cnArticle = {
  title: '中俄能源合作项目在莫斯科举行签约仪式',
  summary: '报道关注俄罗斯能源产业与双边贸易。',
  url: 'https://www.news.cn/world/20261217/example/c.html',
  sourceName: '新华网', sourceUrl: 'https://www.news.cn/world/', publishedAt: '2026-12-17T02:00:00.000Z'
};
const ruArticle = {
  title: 'Китай и Россия обсудили технологическое сотрудничество',
  summary: 'Пекин и Москва расширяют промышленные проекты.',
  url: 'https://tass.ru/ekonomika/123456', sourceName: 'ТАСС', sourceUrl: 'https://tass.ru/rss/v2.xml', publishedAt: '2026-12-16T20:00:00.000Z'
};

test('relevance keeps the intended country for each lens', () => {
  assert.equal(isRussiaRelatedArticle(cnArticle), true);
  assert.equal(isRussiaRelatedArticle({ ...cnArticle, title: '法国农业市场报告', summary: '' }), false);
  assert.equal(isChinaRelatedArticleRu(ruArticle), true);
  assert.equal(isChinaRelatedArticleRu({ ...ruArticle, title: 'Новости культуры', summary: '' }), false);
});

test('both live snapshot builders satisfy their contracts', () => {
  const now = new Date('2026-12-17T04:00:00.000Z');
  const paper = buildCnRuSnapshot({ articles: [cnArticle], day: '2026-12-17', now, errors: [] });
  const composition = buildRuCnSnapshot({ articles: [ruArticle], day: '2026-12-17', now, errors: [] });
  assert.equal(validateCnRuSnapshot(paper).ok, true);
  assert.equal(validateRuCnSnapshot(composition).ok, true);
  assert.equal(paper.sourceLanguage, 'zh-CN');
  assert.equal(composition.sourceLanguage, 'ru-RU');
});

test('Russian RSS retains Cyrillic and HTML entities', () => {
  const xml = `<rss><channel><item><title>Китай &amp; Россия: новая повестка</title><link>https://example.ru/china</link><description><![CDATA[Пекин и Москва &mdash; диалог.]]></description><pubDate>Wed, 16 Dec 2026 20:00:00 GMT</pubDate><source url="https://example.ru">Пример</source></item></channel></rss>`;
  const [article] = parseUsNewsFeed(xml, 'https://example.ru/', 'Russian source');
  assert.equal(article.title, 'Китай & Россия: новая повестка');
  assert.equal(article.summary, 'Пекин и Москва — диалог.');
});
```

- [ ] **Step 2: Run tests and verify they fail**

Run: `node --test mirror-city/editions/edition-03-cut-composition/test/news-pipeline.test.js`

Expected: FAIL because the new modules do not exist.

- [ ] **Step 3: Add snapshot profiles**

Create `server/profiles.js`:

```js
export const CN_RU_PROFILE = Object.freeze({ id: 'lens-city-paper-cn-ru-v1', version: 1, edition: 'edition-03', perspective: 'cn-ru', lens: 'Chinese mainstream media', subject: 'Russia', sourceLanguage: 'zh-CN', uiLanguage: 'en', visualStyle: 'chinese-paper-cut', dissolveStyle: 'segmented-cut-fall', renderMode: 'flat-2d' });
export const RU_CN_PROFILE = Object.freeze({ id: 'lens-city-composition-ru-cn-v1', version: 1, edition: 'edition-03', perspective: 'ru-cn', lens: 'Russian mainstream media', subject: 'China', sourceLanguage: 'ru-RU', uiLanguage: 'en', visualStyle: 'kandinsky-inspired-nonobjective', dissolveStyle: 'point-line-plane-escape', renderMode: 'flat-2d' });
```

- [ ] **Step 4: Add relevance scoring**

Create `server/relevance.js` with China-side Russian terms and Russia-side Chinese terms:

```js
const RUSSIA_CN = ['俄罗斯', '俄方', '莫斯科', '普京', '克里姆林宫', '中俄', '俄乌', '远东'];
const CHINA_RU = ['кита', 'пекин', 'си цзиньпин', 'тайван', 'гонконг', 'кнр', 'шанхай', 'китайск'];

const normalize = (value) => String(value || '').toLowerCase();
const hits = (text, terms) => terms.filter((term) => text.includes(term.toLowerCase())).length;

export const russiaRelevance = (article) => hits(normalize(article?.title), RUSSIA_CN) * 8 + hits(normalize(article?.summary), RUSSIA_CN) * 2;
export const chinaRelevanceRu = (article) => hits(normalize(article?.title), CHINA_RU) * 8 + hits(normalize(article?.summary), CHINA_RU) * 2;
export const isRussiaRelatedArticle = (article) => russiaRelevance(article) > 0;
export const isChinaRelatedArticleRu = (article) => chinaRelevanceRu(article) > 0;
export const rankRelevant = (articles, score) => [...articles].filter((article) => score(article) > 0).sort((left, right) => score(right) - score(left) || Date.parse(right.publishedAt || 0) - Date.parse(left.publishedAt || 0));
```

- [ ] **Step 5: Implement hybrid Chinese collection and Russian RSS collection**

Create `server/sources.js`:

- Chinese HTML sources: Xinhua (`https://www.news.cn/world/`), CCTV (`https://news.cctv.com/world/`), China Daily (`https://world.chinadaily.com.cn/`).
- Chinese RSS sources: People's Daily (`http://www.people.com.cn/rss/world.xml`), China News Service (`https://www.chinanews.com.cn/rss/world.xml`).
- Chinese fallback query:

```js
const CN_QUERY = '(俄罗斯 OR 俄方 OR 莫斯科 OR 普京 OR 中俄) (site:news.cn OR site:people.com.cn OR site:chinanews.com.cn OR site:cctv.com OR site:chinadaily.com.cn) when:7d';
```

- Russian RSS sources:

```js
export const RU_RU_SOURCES = [
  { name: 'ТАСС', url: 'https://tass.ru/rss/v2.xml' },
  { name: 'РИА Новости', url: 'https://ria.ru/export/rss2/archive/index.xml' },
  { name: 'Коммерсантъ', url: 'https://www.kommersant.ru/RSS/news.xml' },
  { name: 'РБК', url: 'https://rssexport.rbc.ru/rbcnews/news/30/full.rss' },
  { name: 'Lenta.ru', url: 'https://lenta.ru/rss/news' }
];
```

- Russian fallback query:

```js
const RU_QUERY = '(Китай OR Пекин OR Си Цзиньпин) (site:tass.ru OR site:ria.ru OR site:kommersant.ru OR site:rbc.ru OR site:lenta.ru) when:3d';
```

`collectChinaRussiaNews` runs HTML and RSS collectors in parallel, merges by normalized URL/title, filters by `russiaRelevance > 0`, and uses the restricted Google News feed only if the merged result is empty. `collectRussiaChinaNews` uses the Russian RSS sources plus a Google News discovery feed and filters by `chinaRelevanceRu > 0`.

- [ ] **Step 6: Add theme mapping and snapshot builders**

Create `server/theme-engine.js` with deterministic CN→RU paper themes:

- `politics`: red + ochre, `twin-bird-window` motif;
- `energy`: vermilion + gold, `derrick-paper-cut` motif;
- `trade`: red + indigo, `caravan-lattice` motif;
- `security`: deep red + black, `fortress-window` motif;
- `science`: red + teal, `orbit-flower` motif;
- `culture`: red + warm gold, `festival-medallion` motif.

Each snapshot adds:

```js
{
  motif,
  symmetry: seed % 2 ? 'radial' : 'vertical',
  pieceCount: 28 + (seed % 25),
  cutDensity: 0.58 + ((seed >>> 4) % 38) / 100,
  dominantScale: 0.78 + ((seed >>> 9) % 32) / 100
}
```

Create deterministic RU→CN themes:

- `politics`: `#171b27`, `#d6322f`, `#f2c84b`, `#2f61a7`;
- `economy`: ochre, blue, vermilion, cream;
- `technology`: cobalt, violet, yellow, black;
- `society`: coral, teal, cream, black;
- `climate`: green, blue, ochre, white;
- `culture`: magenta, yellow, blue, black.

Each snapshot adds:

```js
{
  geometryKey,
  diagonal: seed % 2 ? 'rising' : 'falling',
  density: 0.48 + ((seed >>> 5) % 42) / 100,
  tension: 0.42 + ((seed >>> 11) % 48) / 100,
  pointCount: 16 + (seed % 18),
  lineCount: 8 + ((seed >>> 4) % 10),
  planeCount: 5 + ((seed >>> 8) % 7)
}
```

Both builders set profile fields, live status, source metadata, original-language article, reasoning terms, seed, and errors.

- [ ] **Step 7: Add validators, cached service, and labelled demos**

Create `snapshot.js` with `validateCnRuSnapshot` and `validateRuCnSnapshot`, enforcing the exact profiles and source language.

Create `world-service.js` using the same cached-perspective contract as Edition 02: init cache, refresh, retain `cached` after failure, expose `getCurrent({ demo })` and `getHealth()`.

Create `data/demo-cn-ru.json` and `data/demo-ru-cn.json` with `status: "demo"`, the correct profile fields, labelled demo sources, and valid themes. Add `data/cn-ru/` and `data/ru-cn/` to `.gitignore`.

- [ ] **Step 8: Run unit and real network tests**

Run: `node --test mirror-city/editions/edition-03-cut-composition/test/news-pipeline.test.js`

Expected: PASS.

Run a real collector script with escalated network access. Expected:

- China-to-Russia returns current Chinese-language Russia reports from at least one of People's Daily, Xinhua, China News, CCTV, or China Daily.
- Russia-to-China returns current Russian-language China reports from at least one of TASS, RIA, Kommersant, RBK, or Lenta.

- [ ] **Step 9: Commit**

```bash
git add mirror-city/editions/edition-03-cut-composition
git commit -m "feat: add Sino-Russian news pipelines"
```

---

### Task 2: Build the Chinese Paper-Cut Planner and Renderer

**Files:**
- Create: `mirror-city/editions/edition-03-cut-composition/public/paper/planner.js`
- Create: `mirror-city/editions/edition-03-cut-composition/public/paper/renderer.js`
- Create: `mirror-city/editions/edition-03-cut-composition/public/paper/main.js`
- Create: `mirror-city/editions/edition-03-cut-composition/public/paper/index.html`
- Create: `mirror-city/editions/edition-03-cut-composition/public/paper/styles.css`
- Create: `mirror-city/editions/edition-03-cut-composition/test/paper-cut.test.js`

**Interfaces:**
- Consumes: valid `cn-ru` snapshot.
- Produces: `planPaperCutScene(snapshot)` and `drawPaperCutScene(context, scene, frame)`.

- [ ] **Step 1: Write failing determinism and contract tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planPaperCutScene } from '../public/paper/planner.js';

const snapshot = {
  seed: 31017,
  theme: { id: 'energy', palette: ['#9f251d', '#c63a24', '#e0a24a', '#f3dfbd', '#512621'], motif: 'derrick-paper-cut', symmetry: 'radial', pieceCount: 36, cutDensity: 0.72, dominantScale: 0.94 },
  article: { title: '中俄能源合作项目在莫斯科举行签约仪式', summary: '俄罗斯能源产业与双边贸易' },
  reasoning: { matchedTerms: ['俄罗斯', '能源'] }
};

test('paper-cut scene is deterministic and report-shaped', () => {
  const a = planPaperCutScene(snapshot);
  const b = planPaperCutScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.motif, 'derrick-paper-cut');
  assert.ok(a.primaryForms.length >= 3);
  assert.ok(a.perforations.length >= 12);
  assert.ok(a.pieces.length >= 20);
});

test('paper-cut page keeps Chinese evidence and relative assets', async () => {
  const html = await readFile(new URL('../public/paper/index.html', import.meta.url), 'utf8');
  assert.match(html, /PAPER LENS/);
  assert.match(html, /Source text · Chinese/);
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/main\.js"/);
});
```

- [ ] **Step 2: Run test and verify it fails**

Run: `node --test mirror-city/editions/edition-03-cut-composition/test/paper-cut.test.js`

Expected: FAIL because `planner.js` does not exist.

- [ ] **Step 3: Implement the paper-cut planner**

Create `planner.js` with deterministic geometry using `createRng` and `hashString` from `mirror-city/shared/deterministic.js`. Return:

```js
{
  width: 1920,
  height: 1080,
  palette,
  motif,
  symmetry,
  primaryForms: [{ id, type, x, y, scale, rotation, path, cutouts }],
  secondaryForms: [{ type, x, y, scale }],
  figures: [{ x, y, scale, role, mirror }],
  perforations: [{ x, y, type, size, rotation }],
  latticeBands: [{ x, y, width, height, pattern }],
  frame: { margin, cornerMotif, borderPattern },
  pieces: [{ id, polygon, seam, detachOrder, weight }]
}
```

Primary forms include onion domes, towers, trains, bridges, industrial derricks, and river boats mapped from the theme and keywords. Figures represent ordinary people, workers, musicians, or officials according to the report. Pieces partition the entire 1920×1080 canvas into interlocking polygons and carry metadata used by the cut-fall dissolve.

- [ ] **Step 4: Implement the paper-cut renderer**

Create `renderer.js` with `drawPaperCutScene(ctx, scene, frame)`. Use a warm xuan-paper background and layered red cut-paper shapes. Render:

- a symmetrical or radial window-flower frame;
- sawtooth, crescent, cloud, water, floral, and lattice perforations;
- onion domes, towers, trains, bridges, derricks, boats, birds, trees, and people as flat silhouettes;
- negative-space cut lines inside large forms;
- subtle paper fibre and registration-layer shadow;
- layered light/dark reds to suggest stacked cut paper.

All shapes use crisp vector-like Canvas paths. Avoid photographs, gradients that imply 3D volume, or glossy lighting.

- [ ] **Step 5: Add the Paper Lens page and source panel**

Create `index.html` titled `Paper Lens · China / Russia` with:

- `PAPER LENS` heading and `CHINESE PAPER-CUTTING · REPORTED RUSSIA` kicker;
- canvas label `Chinese paper-cut vision of reported Russia`;
- source strip with `Source text · Chinese`;
- `DISSOLVE & REINTERPRET` with subtitle `Segmented cut · same report, new pattern`;
- source evidence panel with Chinese text, outlet, date, matched terms, and report link;
- pause, hide, refresh, and demo controls.

Create `main.js` to fetch `./api/world`, plan/render, manage pause, and keep the current scene in memory. For this task, regeneration may use a simple fade placeholder; Task 3 replaces it with the real cut-fall sequence.

- [ ] **Step 6: Run paper-cut tests**

Run: `node --test mirror-city/editions/edition-03-cut-composition/test/paper-cut.test.js`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/editions/edition-03-cut-composition/public/paper \
  mirror-city/editions/edition-03-cut-composition/test/paper-cut.test.js
git commit -m "feat: add Chinese paper-cut lens"
```

---

### Task 3: Implement Segmented Falling-Cut Dissolve

**Files:**
- Create: `mirror-city/editions/edition-03-cut-composition/public/paper/cut-dissolve.js`
- Create: `mirror-city/editions/edition-03-cut-composition/test/cut-dissolve.test.js`
- Modify: `mirror-city/editions/edition-03-cut-composition/public/paper/main.js`

**Interfaces:**
- Consumes: `scene.pieces`, a captured source canvas, seed, and progress.
- Produces: `planCutDissolve(scene)`, `sampleCutDissolve(plan, progress, { reducedMotion })`, and `drawCutDissolve(ctx, sourceCanvas, plan, sample)`.

- [ ] **Step 1: Write failing cut geometry and fall tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { planCutDissolve, sampleCutDissolve } from '../public/paper/cut-dissolve.js';

const scene = {
  seed: 42,
  pieces: Array.from({ length: 8 }, (_, index) => ({
    id: `piece-${index}`,
    polygon: [[index * 240, 0], [(index + 1) * 240, 0], [(index + 1) * 240, 1080], [index * 240, 1080]],
    seam: { x: (index + 1) * 240, y: 0, length: 1080 },
    detachOrder: index,
    weight: 1 + index * 0.05
  }))
};

test('pieces detach in order and fall completely out of frame', () => {
  const plan = planCutDissolve(scene);
  const early = sampleCutDissolve(plan, 0.12);
  const late = sampleCutDissolve(plan, 0.98);
  assert.equal(plan.pieces.length, 8);
  assert.ok(early.pieces.some((piece) => piece.detached));
  assert.ok(early.pieces.some((piece) => !piece.detached));
  assert.ok(late.pieces.every((piece) => piece.y > 1180));
  assert.ok(late.remainingOpacity <= 0.02);
});

test('reduced motion replaces falling rotation with a short downward fade', () => {
  const plan = planCutDissolve(scene);
  const sample = sampleCutDissolve(plan, 0.5, { reducedMotion: true });
  assert.ok(sample.pieces.every((piece) => piece.rotation === 0));
  assert.ok(sample.pieces.some((piece) => piece.alpha < 1));
});
```

- [ ] **Step 2: Run test and verify it fails**

Run: `node --test mirror-city/editions/edition-03-cut-composition/test/cut-dissolve.test.js`

Expected: FAIL because `cut-dissolve.js` does not exist.

- [ ] **Step 3: Implement cut plan and piece sampling**

`planCutDissolve(scene)` must:

- sort pieces by `detachOrder`;
- compute each piece centroid, moment arm, seam path, delay, gravity, initial sway, and angular velocity;
- schedule the cut front from the upper-left or upper-right according to seed;
- keep every piece at identity transform before its delay.

`sampleCutDissolve` returns:

```js
{
  phase: 'align' | 'cutting' | 'falling' | 'empty',
  cutProgress,
  activeSeam: { x1, y1, x2, y2, alpha } | null,
  pieces: [{ id, polygon, x, y, rotation, sway, alpha, detached }],
  remainingOpacity,
  backingShade
}
```

Falling uses gravity `y = 0.5 * g * t²`, small horizontal drift, damped rotation, and no upward bounce. All pieces must exit by progress 0.95.

- [ ] **Step 4: Implement Canvas rendering of cut pieces**

`drawCutDissolve` draws:

- empty xuan-paper backing;
- uncut pieces clipped from the captured source canvas in their original positions;
- a bright/dark double cut seam that advances along the active edge;
- detached pieces as clipped paper polygons from the same source canvas, with a subtle paper thickness edge;
- each piece translated by its sampled `x`, `y`, rotation, and sway;
- pieces disappearing only after leaving the frame.

Before first separation, the reassembled pieces must visually reproduce the original canvas with no seams.

- [ ] **Step 5: Integrate into Paper Lens regeneration**

On `DISSOLVE & REINTERPRET`:

1. capture current Canvas into an offscreen canvas;
2. call `planCutDissolve(scene)`;
3. animate for 4400 ms, or 1000 ms in reduced motion;
4. when complete, derive a new seed from snapshot and replay count;
5. replan and reveal the new paper-cut composition from the same report.

- [ ] **Step 6: Run cut-dissolve and paper tests**

Run: `node --test mirror-city/editions/edition-03-cut-composition/test/cut-dissolve.test.js mirror-city/editions/edition-03-cut-composition/test/paper-cut.test.js`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/editions/edition-03-cut-composition/public/paper \
  mirror-city/editions/edition-03-cut-composition/test/cut-dissolve.test.js
git commit -m "feat: add segmented paper-cut dissolve"
```

---

### Task 4: Build the Kandinsky-Inspired Composition Engine and Renderer

**Files:**
- Create: `mirror-city/editions/edition-03-cut-composition/public/composition/engine.js`
- Create: `mirror-city/editions/edition-03-cut-composition/public/composition/renderer.js`
- Create: `mirror-city/editions/edition-03-cut-composition/public/composition/main.js`
- Create: `mirror-city/editions/edition-03-cut-composition/public/composition/index.html`
- Create: `mirror-city/editions/edition-03-cut-composition/public/composition/styles.css`
- Create: `mirror-city/editions/edition-03-cut-composition/test/composition.test.js`

**Interfaces:**
- Consumes: valid `ru-cn` snapshot.
- Produces: `buildComposition(snapshot)` and `drawComposition(ctx, composition, frame)`.

- [ ] **Step 1: Write failing determinism and form tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildComposition } from '../public/composition/engine.js';

const snapshot = {
  seed: 77031,
  theme: { id: 'technology', palette: ['#173b8f', '#6e3f9a', '#f2c84b', '#e24a35', '#f4ead4', '#171b27'], geometryKey: 'orbital-collision', diagonal: 'rising', density: 0.7, tension: 0.82, pointCount: 24, lineCount: 12, planeCount: 8 },
  article: { title: 'Китай и Россия обсудили технологическое сотрудничество', summary: 'Пекин и Москва расширяют промышленные проекты.' },
  reasoning: { matchedTerms: ['Китай', 'технологии'] }
};

test('composition is deterministic and contains points, lines and planes', () => {
  const a = buildComposition(snapshot);
  const b = buildComposition(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.points.length, 24);
  assert.equal(a.lines.length, 12);
  assert.equal(a.planes.length, 8);
  assert.ok(a.planes.some((plane) => plane.type === 'triangle'));
});

test('composition page keeps Russian evidence and relative assets', async () => {
  const html = await readFile(new URL('../public/composition/index.html', import.meta.url), 'utf8');
  assert.match(html, /COMPOSITION LENS/);
  assert.match(html, /Source text · Russian/);
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/main\.js"/);
});
```

- [ ] **Step 2: Run test and verify it fails**

Run: `node --test mirror-city/editions/edition-03-cut-composition/test/composition.test.js`

Expected: FAIL because `engine.js` does not exist.

- [ ] **Step 3: Implement deterministic non-objective composition**

Create `engine.js`. It must generate original forms rather than embedding reference images. Return:

```js
{
  width: 1920,
  height: 1080,
  seed,
  palette,
  geometryKey,
  background: [{ type, points, color, alpha }],
  planes: [{ id, type, x, y, size, rotation, color, alpha, stroke, center, velocitySeed }],
  lines: [{ id, points, width, color, curve, cap, velocitySeed }],
  points: [{ id, x, y, radius, color, ring, velocitySeed }],
  circles: [{ id, x, y, radius, stroke, color, fill, velocitySeed }],
  checkerFields: [{ id, x, y, width, height, columns, rows, colors, rotation, velocitySeed }],
  tensionAxis: { x1, y1, x2, y2, weight }
}
```

Points derive from keyword peaks, lines connect or cut through thematic clusters, planes establish fields of weight, and checker fields create rhythmic structure. Use the full palette collected from the theme. All randomness is seeded.

- [ ] **Step 4: Implement the Canvas renderer**

Create `renderer.js` with `drawComposition(ctx, composition, frame)`. Draw in a deliberate order: warm paper ground, large colour fields and planes, checker fields, circles/arcs, crossing lines, small points, then fine black accents. Preserve crisp edges and flat colour. A limited sinuous animation moves points and lines slightly around their planned positions while keeping the composition stable.

Do not draw city outlines, buildings, or paper-cut lattices; this lens must remain non-objective.

- [ ] **Step 5: Add the Composition Lens page and source panel**

Create `index.html` titled `Composition Lens · Russia / China` with:

- `COMPOSITION LENS` heading and `KANDINSKY-INSPIRED NON-OBJECTIVE · REPORTED CHINA` kicker;
- canvas label `Kandinsky-inspired abstract composition representing reported China`;
- source strip with `Source text · Russian`;
- `DISSOLVE & REINTERPRET` with subtitle `Points, lines and planes flee · same report, new tension`;
- source evidence panel with Russian text, outlet, date, matched terms, and report link;
- pause, hide, refresh, and demo controls.

Create `main.js` to fetch `./api/world`, build/render, manage pause, and keep the current composition in memory. Use a simple fade placeholder for this task; Task 5 replaces it with the escape dissolve.

- [ ] **Step 6: Run composition tests**

Run: `node --test mirror-city/editions/edition-03-cut-composition/test/composition.test.js`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/editions/edition-03-cut-composition/public/composition \
  mirror-city/editions/edition-03-cut-composition/test/composition.test.js
git commit -m "feat: add non-objective composition lens"
```

---

### Task 5: Implement Point-Line-Plane Escape Dissolve

**Files:**
- Create: `mirror-city/editions/edition-03-cut-composition/public/composition/escape-dissolve.js`
- Create: `mirror-city/editions/edition-03-cut-composition/test/escape-dissolve.test.js`
- Modify: `mirror-city/editions/edition-03-cut-composition/public/composition/main.js`

**Interfaces:**
- Consumes: composition scene and progress.
- Produces: `planEscapeDissolve(composition)`, `sampleEscapeDissolve(plan, progress, { reducedMotion })`, and `drawEscapeDissolve(ctx, plan, sample)`.

- [ ] **Step 1: Write failing trajectory tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { planEscapeDissolve, sampleEscapeDissolve } from '../public/composition/escape-dissolve.js';

const composition = {
  seed: 42,
  width: 1920,
  height: 1080,
  points: [{ id: 'p1', x: 900, y: 500, radius: 20, velocitySeed: 2 }],
  lines: [{ id: 'l1', points: [[200, 300], [700, 420]], width: 8, velocitySeed: 3 }],
  planes: [{ id: 'a1', type: 'triangle', x: 960, y: 540, size: 180, rotation: 0, velocitySeed: 5 }],
  circles: [{ id: 'c1', x: 1200, y: 420, radius: 90, velocitySeed: 7 }],
  checkerFields: []
};

test('all elements receive independent escape vectors and leave the canvas', () => {
  const plan = planEscapeDissolve(composition);
  assert.equal(plan.elements.length, 4);
  assert.notDeepEqual(plan.elements[0].direction, plan.elements[1].direction);
  const early = sampleEscapeDissolve(plan, 0.15);
  const late = sampleEscapeDissolve(plan, 0.98);
  assert.ok(early.elements.some((element) => element.distance > 0));
  assert.ok(late.elements.every((element) => element.outside));
  assert.equal(late.remaining, 0);
});

test('reduced motion uses outward fade without rapid spin or trails', () => {
  const plan = planEscapeDissolve(composition);
  const sample = sampleEscapeDissolve(plan, 0.5, { reducedMotion: true });
  assert.ok(sample.elements.every((element) => element.rotation === 0));
  assert.ok(sample.elements.every((element) => element.trailLength === 0));
});
```

- [ ] **Step 2: Run test and verify it fails**

Run: `node --test mirror-city/editions/edition-03-cut-composition/test/escape-dissolve.test.js`

Expected: FAIL because `escape-dissolve.js` does not exist.

- [ ] **Step 3: Implement independent escape planning and sampling**

`planEscapeDissolve` creates 3–5 temporary crowd centres from the composition seed and assigns every point, line, plane, circle, and checker field:

- nearest or seed-selected centre;
- outward vector from that centre with seeded angular jitter;
- mass-dependent acceleration (small points faster, large planes slower);
- launch delay, rotation speed, trail potential, and exit threshold.

`sampleEscapeDissolve` returns:

```js
{
  phase: 'compress' | 'scatter' | 'gone',
  elements: [{ id, kind, x, y, dx, dy, rotation, scale, alpha, trailLength, outside }],
  remaining,
  backgroundAlpha
}
```

Before launch, elements briefly contract toward their centre by up to 4% of canvas width. Then distance grows with `t + 0.55 * t²` until the element's bounding extent is beyond the frame.

- [ ] **Step 4: Render escaping elements without copying the source image**

`drawEscapeDissolve` renders each form from the composition data, not as clipped blocks of a bitmap:

- points become circles with optional short trails;
- lines become Bezier curves or segments transformed by their escape displacement and rotation;
- planes become polygons transformed around their centroids;
- circles and checker fields transform as geometric objects;
- a faint heading vector/trail shows velocity only in full-motion mode;
- background paper remains while forms flee outward.

By the end, no form remains inside the frame. There is no explosion flash and no giant final block.

- [ ] **Step 5: Integrate into Composition Lens regeneration**

On `DISSOLVE & REINTERPRET`:

1. plan the escape from the current composition;
2. animate for 4400 ms, or 900 ms in reduced motion;
3. stop drawing the stable composition and render only sampled escaping forms;
4. when complete, derive a new seed from snapshot and replay count;
5. build and reveal a new composition from the same Russian report.

- [ ] **Step 6: Run escape and composition tests**

Run: `node --test mirror-city/editions/edition-03-cut-composition/test/escape-dissolve.test.js mirror-city/editions/edition-03-cut-composition/test/composition.test.js`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/editions/edition-03-cut-composition/public/composition \
  mirror-city/editions/edition-03-cut-composition/test/escape-dissolve.test.js
git commit -m "feat: add escaping forms dissolve"
```

---

### Task 6: Compose the Edition 03 Application and Shell

**Files:**
- Create: `mirror-city/editions/edition-03-cut-composition/server/static-server.js`
- Create: `mirror-city/editions/edition-03-cut-composition/server/app.js`
- Create: `mirror-city/editions/edition-03-cut-composition/server/index.js`
- Create: `mirror-city/editions/edition-03-cut-composition/public/shell/index.html`
- Create: `mirror-city/editions/edition-03-cut-composition/public/shell/styles.css`
- Create: `mirror-city/editions/edition-03-cut-composition/public/shell/perspectives.js`
- Create: `mirror-city/editions/edition-03-cut-composition/public/shell/app.js`
- Create: `mirror-city/editions/edition-03-cut-composition/test/app.test.js`
- Create: `mirror-city/editions/edition-03-cut-composition/test/shell.test.js`

**Interfaces:**
- Consumes: paper and composition services, their static directories, and shared deterministic utilities.
- Produces: combined routes `/`, `/paper/`, `/composition/`, `/shared/`, `/api/health`.

- [ ] **Step 1: Write failing route, failure-isolation, and normalization tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createEdition03Handler } from '../server/app.js';
import { normalizePerspective } from '../public/shell/perspectives.js';

const shellDir = await mkdtemp(join(tmpdir(), 'cut-shell-'));
await writeFile(join(shellDir, 'index.html'), '<h1>CUT / COMPOSITION</h1>');
const sharedDir = await mkdtemp(join(tmpdir(), 'cut-shared-'));
await writeFile(join(sharedDir, 'deterministic.js'), 'export const shared = true;');
const json = (value) => async (req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };

test('mounts paper and composition independently', async () => {
  const server = createServer(createEdition03Handler({ mounts: [{ prefix: '/paper', handler: json({ side: 'cn-ru' }) }, { prefix: '/composition', handler: json({ side: 'ru-cn' }) }], shellDir, sharedDir, health: () => ({ paper: { status: 'live' }, composition: { status: 'cached' } }) }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.deepEqual(await (await fetch(`${base}/paper/api/world`)).json(), { side: 'cn-ru' });
    assert.deepEqual(await (await fetch(`${base}/composition/api/world`)).json(), { side: 'ru-cn' });
    assert.equal((await fetch(`${base}/shared/deterministic.js`)).status, 200);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

test('perspective normalization falls back to cn-ru', () => {
  assert.equal(normalizePerspective('ru-cn'), 'ru-cn');
  assert.equal(normalizePerspective('cn-ru'), 'cn-ru');
  assert.equal(normalizePerspective('unknown'), 'cn-ru');
});
```

- [ ] **Step 2: Run test and verify it fails**

Run: `node --test mirror-city/editions/edition-03-cut-composition/test/app.test.js mirror-city/editions/edition-03-cut-composition/test/shell.test.js`

Expected: FAIL because the combined server and shell do not exist.

- [ ] **Step 3: Implement perspective static/API server**

Create `static-server.js` with the same hardened pattern as Edition 02:

- `/api/world`, `/api/refresh`, `/api/health`;
- safe static resolution;
- correct MIME types;
- no-store APIs and no-cache static files;
- CSP allowing Lens City suite framing.

- [ ] **Step 4: Implement combined handler and service entry**

Create `app.js` with generic `mounts`, root `/shared/` static serving, `/api/health`, shell files, prefix stripping, 502 isolation, and `startEdition03Server`.

Create `index.js`:

- instantiate `paper` service with `CN_RU_PROFILE`, demo `demo-cn-ru.json`, `collectChinaRussiaNews`, `buildCnRuSnapshot`, `validateCnRuSnapshot`, `data/cn-ru/`;
- instantiate `composition` service with `RU_CN_PROFILE`, demo `demo-ru-cn.json`, `collectRussiaChinaNews`, `buildRuCnSnapshot`, `validateRuCnSnapshot`, `data/ru-cn/`;
- create handlers for `public/paper/` and `public/composition/`;
- start on `PORT || 4321`;
- refresh both services in parallel after start.

- [ ] **Step 5: Build the shell**

Create a 16:9 shell with:

- identity `CUT / COMPOSITION · SINO-RUSSIAN LENS`;
- buttons `CHINA → RUSSIA` and `RUSSIA → CHINA`;
- iframes `/paper/` and `/composition/`;
- 700 ms crossfade and reduced-motion override;
- query persistence (`perspective=cn-ru|ru-cn`);
- keyboard shortcuts `1` and `2`;
- `postMessage` state to both iframes on switch and load.

- [ ] **Step 6: Run combined tests**

Run: `node --test mirror-city/editions/edition-03-cut-composition/test/app.test.js mirror-city/editions/edition-03-cut-composition/test/shell.test.js`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/editions/edition-03-cut-composition/server \
  mirror-city/editions/edition-03-cut-composition/public/shell \
  mirror-city/editions/edition-03-cut-composition/test/app.test.js \
  mirror-city/editions/edition-03-cut-composition/test/shell.test.js
git commit -m "feat: compose Cut Composition edition"
```

---

### Task 7: Activate Edition 03 in Lens City and Render

**Files:**
- Modify: `mirror-city/core/edition-registry.js`
- Modify: `mirror-city/test/edition-registry.test.js`
- Modify: `mirror-city/suite/server.js`
- Modify: `mirror-city/suite/public/index.html`
- Modify: `mirror-city/suite/public/suite.js`
- Modify: `render.yaml`
- Modify: `.github/workflows/keep-lens-city-awake.yml`

**Interfaces:**
- Consumes: combined Edition 03 at `http://127.0.0.1:4321/` and its public URL.
- Produces: `3 ACTIVE · 7 COMING SOON` suite state.

- [ ] **Step 1: Update registry tests first**

```js
test('registry contains three active editions and seven reserved lenses', () => {
  assert.equal(EDITIONS.length, 10);
  assert.deepEqual(getActiveEditions().map((edition) => edition.id), ['edition-01', 'edition-02', 'edition-03']);
  assert.equal(getEdition('edition-03').title, 'Cut / Composition');
  assert.equal(getEdition('edition-03').port, 4321);
  assert.equal(getEdition('edition-04').status, 'coming-soon');
});

test('all three combined editions can be embedded', () => {
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4321/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4322/'), false);
});
```

- [ ] **Step 2: Run registry test and verify it fails**

Run: `node --test mirror-city/test/edition-registry.test.js`

Expected: FAIL because Edition 03 is still reserved.

- [ ] **Step 3: Activate Edition 03**

Replace the reserved Edition 03 entry with:

```js
{ id: 'edition-03', number: 3, title: 'Cut / Composition', lens: 'Sino-Russian mutual media lens', subject: 'Russia / China', port: 4321, status: 'active', visualStyle: 'Chinese paper-cutting and Kandinsky-inspired non-objective composition', dissolveStyle: 'segmented paper cut fall and point-line-plane escape' }
```

Reduce reserved entries to Editions 04–10.

- [ ] **Step 4: Add the Edition 03 URL to the suite**

Update `suite/server.js` with an `EDITION_03_URL` branch. Add to `render.yaml`:

```yaml
  - type: web
    name: mirror-city-edition-03
    runtime: node
    plan: free
    region: singapore
    rootDir: mirror-city/editions/edition-03-cut-composition
    buildCommand: npm install --omit=dev --no-audit --no-fund
    startCommand: node server/index.js
    healthCheckPath: /api/health
    autoDeploy: true
    envVars:
      - key: HOST
        value: 0.0.0.0
      - key: NODE_ENV
        value: production
```

Add suite variable:

```yaml
      - key: EDITION_03_URL
        value: https://mirror-city-edition-03.onrender.com/
```

- [ ] **Step 5: Update suite UI and thumbnail**

Change footer to `3 ACTIVE · 7 COMING SOON`.

In `suite.js`, add `drawCutCompositionThumbnail(context)`:

- left half: warm paper and red symmetrical floral lattice;
- right half: cream field with blue circle, yellow triangle, red diagonal, and black point;
- thin vertical separator.

Apply it when `edition.number === 3`.

- [ ] **Step 6: Extend the keep-awake workflow**

Keep the suite request and add bounded requests to:

- `https://mirror-city-edition-01.onrender.com/api/health`
- `https://mirror-city-edition-02.onrender.com/api/health`
- `https://mirror-city-edition-03.onrender.com/api/health`

Each request uses `--retry 3 --retry-all-errors --max-time 90`. A sidecar failure must not fail the whole workflow after the suite is awake; mark edition pings `continue-on-error: true` or run them independently.

- [ ] **Step 7: Run registry and suite tests**

Run: `node --test mirror-city/test/edition-registry.test.js mirror-city/test/lens-geometry.test.js`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add mirror-city/core/edition-registry.js mirror-city/test/edition-registry.test.js \
  mirror-city/suite render.yaml .github/workflows/keep-lens-city-awake.yml
git commit -m "feat: activate Cut Composition edition"
```

---

### Task 8: End-to-End Verification and Public Release

**Files:**
- Verify: `mirror-city/editions/edition-03-cut-composition/**`
- Verify: `mirror-city/suite/**`
- Verify: `render.yaml`

**Interfaces:**
- Consumes: all preceding tasks.
- Produces: verified local and public Edition 03 behavior.

- [ ] **Step 1: Run the complete test suite outside the sandbox**

Run: `node --test`

Expected: all tests pass, including Editions 01 and 02, Fog, and Voice Trace.

- [ ] **Step 2: Start Edition 03 on an isolated port**

Run: `PORT=4400 HOST=127.0.0.1 node mirror-city/editions/edition-03-cut-composition/server/index.js`

Expected: service starts on `http://127.0.0.1:4400`.

- [ ] **Step 3: Verify live APIs and shell**

Run:

```bash
curl -sS http://127.0.0.1:4400/api/health
curl -sS http://127.0.0.1:4400/paper/api/world
curl -sS http://127.0.0.1:4400/composition/api/world
curl -sS http://127.0.0.1:4400/ | rg 'CHINA → RUSSIA|RUSSIA → CHINA'
```

Expected: both perspectives return live or cached snapshots and shell contains both labels.

- [ ] **Step 4: Browser-verify Paper Lens**

Open `/?perspective=cn-ru` and confirm:

- red paper-cut scene fills the 16:9 canvas;
- Chinese report title and outlet are preserved;
- clicking `DISSOLVE & REINTERPRET` shows progressing cut seams, successive detachment, natural downward fall, and full exit;
- a new paper-cut composition then appears.

- [ ] **Step 5: Browser-verify Composition Lens**

Open `/?perspective=ru-cn` and confirm:

- the image is non-objective and clearly contains points, lines, planes, circles, colour fields, and tension;
- Russian report title and outlet are preserved;
- clicking `DISSOLVE & REINTERPRET` causes elements to compress briefly and then scatter independently outside the frame;
- the canvas empties before a new composition appears.

- [ ] **Step 6: Commit verification adjustments if any**

```bash
git add mirror-city/editions/edition-03-cut-composition mirror-city/suite mirror-city/core render.yaml .github/workflows/keep-lens-city-awake.yml
git commit -m "test: verify Cut Composition integration"
```

If no files changed, skip this commit.

- [ ] **Step 7: Deploy to Render**

Fetch and rebase on latest `main`, push, then create the Render service `mirror-city-edition-03` using:

- Root Directory: `mirror-city/editions/edition-03-cut-composition`
- Build Command: `npm install --omit=dev --no-audit --no-fund`
- Start Command: `HOST=0.0.0.0 node server/index.js`
- Health Check Path: `/api/health`

Set `EDITION_03_URL=https://mirror-city-edition-03.onrender.com/` on the suite service and redeploy/restart the suite if needed.

- [ ] **Step 8: Verify public release**

Open:

- `https://mirror-city-suite.onrender.com/`
- `https://mirror-city-edition-03.onrender.com/`

Confirm:

- suite says `3 ACTIVE · 7 COMING SOON`;
- Edition 03 reads `Cut / Composition`;
- Paper Lens and Composition Lens both load;
- Chinese and Russian evidence remain in original languages;
- both dissolve sequences finish and regenerate from the same report;
- Editions 01 and 02 remain operational.

