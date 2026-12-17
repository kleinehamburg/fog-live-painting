# Stitch / Impression Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Lens City Edition 04 as a Sino-French two-perspective artwork combining procedural Su embroidery and pulled-thread dissolution with Monet-inspired Impressionist painting and atmospheric blur.

**Architecture:** A new `edition-04-stitch-impression` application mounts two independent renderer/API stacks under `/stitch/` and `/impression/`, coordinated by a shared 16:9 shell. Each perspective has separate Chinese or French live news collection, cache, deterministic art generation, original-language evidence, and a distinct dissolve system.

**Tech Stack:** Node.js 20+, native `node:http`, native `node:test`, HTML/CSS/ES modules, Canvas 2D, RSS and HTML news sources.

**Spec:** `docs/superpowers/specs/2026-12-17-lens-city-edition-04-stitch-impression-design.md`

## Global Constraints

- Edition title: `Stitch / Impression`.
- Chinese view title: `Stitch Lens`; French view title: `Impression Lens`.
- Toggle labels: `CHINA → FRANCE` and `FRANCE → CHINA`.
- Chinese view art: Su embroidery with silk threads and real stitch grammars.
- Chinese dissolve: one continuous thread is pulled away, undoing stitches in sequence.
- French view art: original Monet-inspired Impressionist painting.
- French dissolve: progressive defocus, colour bleeding, and luminous mist.
- Interface language: English.
- Source labels: `Source text · Chinese` and `Source text · French`.
- Local Edition 04 port: `4322`.
- Suite state: `4 ACTIVE · 6 COMING SOON`.
- Keep Editions 01–03 unchanged.
- Do not copy a specific textile, Monet painting, embroidery seal, or artist signature.
- No audio is required.

## Review Focus

- Pulled-thread removal must follow one continuous thread path and visibly undo stitches; it must not look like a generic fade.
- The satin ground must remain visible beneath removed stitches and never be replaced by an opaque final block.
- Impressionist blur must soften edges before fading, with no sudden dark veil or hard final shape.
- French RSS must preserve accented characters, ligatures, guillemets, and apostrophes.
- A failed perspective refresh must not block the shell or the other view.

---

### Task 1: Build Chinese and French News Pipelines

**Files:**
- Create: `mirror-city/editions/edition-04-stitch-impression/package.json`
- Create: `mirror-city/editions/edition-04-stitch-impression/.gitignore`
- Create: `mirror-city/editions/edition-04-stitch-impression/server/profiles.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/server/relevance.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/server/sources.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/server/theme-engine.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/server/snapshot.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/server/world-service.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/data/demo-cn-fr.json`
- Create: `mirror-city/editions/edition-04-stitch-impression/data/demo-fr-cn.json`
- Create: `mirror-city/editions/edition-04-stitch-impression/test/news-pipeline.test.js`

**Interfaces:**
- Consumes: `collectNews` from `miniature-world/server/news-sources.js`, plus `collectUsNews` and `parseUsNewsFeed` from legacy `mirror-city/editions/edition-02/server/sources.js`.
- Produces: `collectChinaFranceNews(options)`, `collectFranceChinaNews(options)`, `buildCnFrSnapshot(input)`, `buildFrCnSnapshot(input)`, `createPerspectiveService(options)`.

- [ ] **Step 1: Write failing relevance, snapshot, and French encoding tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { isFranceRelatedArticle, isChinaRelatedArticleFr } from '../server/relevance.js';
import { buildCnFrSnapshot, buildFrCnSnapshot } from '../server/theme-engine.js';
import { validateCnFrSnapshot, validateFrCnSnapshot } from '../server/snapshot.js';
import { parseUsNewsFeed } from '../../edition-02/server/sources.js';

const cnArticle = {
  title: '法国通过法案加强网络防御能力', summary: '巴黎与法国政府公布新的数字安全计划。',
  url: 'https://www.news.cn/world/20261217/example/c.html', sourceName: '新华网', sourceUrl: 'https://www.news.cn/world/', publishedAt: '2026-12-17T02:00:00.000Z'
};
const frArticle = {
  title: 'La Chine accélère sa transition énergétique', summary: 'Pékin annonce de nouveaux objectifs industriels.',
  url: 'https://www.lefigaro.fr/international/chine-transition-exemple.php', sourceName: 'Le Figaro', sourceUrl: 'https://www.lefigaro.fr/rss/figaro_international.xml', publishedAt: '2026-12-16T20:00:00.000Z'
};

test('relevance selects the intended country for each view', () => {
  assert.equal(isFranceRelatedArticle(cnArticle), true);
  assert.equal(isFranceRelatedArticle({ ...cnArticle, title: '德国能源政策报告', summary: '' }), false);
  assert.equal(isChinaRelatedArticleFr(frArticle), true);
  assert.equal(isChinaRelatedArticleFr({ ...frArticle, title: 'La politique intérieure française', summary: '' }), false);
});

test('both snapshot builders produce valid live contracts', () => {
  const now = new Date('2026-12-17T04:00:00.000Z');
  const stitch = buildCnFrSnapshot({ articles: [cnArticle], day: '2026-12-17', now, errors: [] });
  const impression = buildFrCnSnapshot({ articles: [frArticle], day: '2026-12-17', now, errors: [] });
  assert.equal(validateCnFrSnapshot(stitch).ok, true);
  assert.equal(validateFrCnSnapshot(impression).ok, true);
  assert.equal(stitch.sourceLanguage, 'zh-CN');
  assert.equal(impression.sourceLanguage, 'fr-FR');
});

test('French RSS preserves accents, ligatures, quotes and entities', () => {
  const xml = `<rss><channel><item><title>La Chine &amp; l’Europe&nbsp;: « coopération » à Pékin</title><link>https://example.fr/chine</link><description><![CDATA[L’économie chinoise &mdash; œil sur l’énergie.]]></description><pubDate>Wed, 16 Dec 2026 20:00:00 GMT</pubDate><source url="https://example.fr">Exemple</source></item></channel></rss>`;
  const [article] = parseUsNewsFeed(xml, 'https://example.fr/', 'French source');
  assert.equal(article.title, 'La Chine & l’Europe : « coopération » à Pékin');
  assert.equal(article.summary, 'L’économie chinoise — œil sur l’énergie.');
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `node --test mirror-city/editions/edition-04-stitch-impression/test/news-pipeline.test.js`

Expected: FAIL because modules do not exist.

- [ ] **Step 3: Add profiles**

Create `server/profiles.js`:

```js
export const CN_FR_PROFILE = Object.freeze({ id: 'lens-city-stitch-cn-fr-v1', version: 1, edition: 'edition-04', perspective: 'cn-fr', lens: 'Chinese mainstream media', subject: 'France', sourceLanguage: 'zh-CN', uiLanguage: 'en', visualStyle: 'su-embroidery', dissolveStyle: 'pulled-thread-unravel', renderMode: 'flat-2d' });
export const FR_CN_PROFILE = Object.freeze({ id: 'lens-city-impression-fr-cn-v1', version: 1, edition: 'edition-04', perspective: 'fr-cn', lens: 'French mainstream media', subject: 'China', sourceLanguage: 'fr-FR', uiLanguage: 'en', visualStyle: 'monet-inspired-impressionism', dissolveStyle: 'atmospheric-blur-mist', renderMode: 'flat-2d' });
```

- [ ] **Step 4: Add country relevance scoring**

Create `server/relevance.js`:

```js
const FRANCE_CN = ['法国', '法方', '巴黎', '马克龙', '法国政府', '法国经济', '空客', '赛诺菲', '法国议会', '法兰西'];
const CHINA_FR = ['chine', 'pékin', 'pekin', 'beijing', 'taïwan', 'taiwan', 'hong kong', 'hongkong', 'xi jinping', 'chinois', 'chinoise', 'république populaire'];

const normalize = (value) => String(value || '').toLowerCase();
const hits = (text, terms) => terms.filter((term) => text.includes(term.toLowerCase())).length;
export const franceRelevance = (article) => hits(normalize(article?.title), FRANCE_CN) * 8 + hits(normalize(article?.summary), FRANCE_CN) * 2;
export const chinaRelevanceFr = (article) => hits(normalize(article?.title), CHINA_FR) * 8 + hits(normalize(article?.summary), CHINA_FR) * 2;
export const isFranceRelatedArticle = (article) => franceRelevance(article) > 0;
export const isChinaRelatedArticleFr = (article) => chinaRelevanceFr(article) > 0;
```

`rankRelevant` must weight fresh reporting over stale reports using publication age.

- [ ] **Step 5: Implement hybrid Chinese collection and French RSS collection**

Create `server/sources.js`.

Chinese HTML sources:

- Xinhua: `https://www.news.cn/world/`;
- CCTV: `https://news.cctv.com/world/`;
- China Daily: `https://world.chinadaily.com.cn/`.

Chinese RSS sources:

- People's Daily: `http://www.people.com.cn/rss/world.xml`;
- China News Service: `https://www.chinanews.com.cn/rss/world.xml`.

Chinese fallback query:

```js
const CN_QUERY = '(法国 OR 法方 OR 巴黎 OR 马克龙 OR 中法) (site:news.cn OR site:people.com.cn OR site:chinanews.com.cn OR site:cctv.com OR site:chinadaily.com.cn) when:7d';
```

French RSS sources:

```js
export const FR_FR_SOURCES = [
  { name: 'Le Figaro', url: 'https://www.lefigaro.fr/rss/figaro_international.xml' },
  { name: 'Le Monde', url: 'https://www.lemonde.fr/international/rss_full.xml' },
  { name: 'France 24', url: 'https://www.france24.com/fr/rss' },
  { name: 'RFI', url: 'https://www.rfi.fr/fr/rss' },
  { name: 'Libération', url: 'https://www.liberation.fr/arc/outboundfeeds/rss/?outputType=xml' }
];
```

French fallback query:

```js
const FR_QUERY = '(Chine OR Pékin OR Taïwan OR Xi Jinping) (site:lefigaro.fr OR site:lemonde.fr OR site:france24.com OR site:rfi.fr OR site:liberation.fr) when:3d';
```

`collectChinaFranceNews` runs HTML, RSS, and restricted fallback in parallel, merges by title/URL, and ranks by France relevance and freshness. `collectFranceChinaNews` uses the French feeds plus a Google News discovery feed and filters by China relevance.

- [ ] **Step 6: Add theme mapping and snapshot builders**

Create `server/theme-engine.js`.

- CN→FR themes map France reports to embroidery motifs, silk palettes, stitch density, and dominant stitch style.
- FR→CN themes map China reports to Impressionist scene type, time of light, colour key, atmospheric veil, reflection strength, and brushwork density.

CN→FR theme examples:

- politics: celadon/indigo/pearl/tea gold, `republic-palace-medallion`;
- economy: blue/ivory/gold/rose, `river-trade-bridge`;
- technology: steel blue/silver/ivory/verdigris, `signal-vine`;
- culture: rose/ivory/indigo/gold, `garden-bird-silk`;
- climate: jade/blue/ivory/ochre, `river-reeds`;
- society: peony/indigo/pearl/tea gold, `boulevard-figures`.

Each snapshot adds:

```js
{
  motif,
  stitchStyle: seed % 2 ? 'satin-and-seed' : 'long-and-short',
  stitchDensity: 0.56 + ((seed >>> 4) % 40) / 100,
  threadCount: 24 + (seed % 20),
  sheen: 0.42 + ((seed >>> 9) % 32) / 100
}
```

FR→CN theme examples:

- politics/economy/technology/society/climate/culture each receive a palette, scene key (`harbour-morning`, `railway-light`, `river-noon`, `garden-dusk`, `boulevard-rain`, `industrial-haze`), and light key.

Each snapshot adds:

```js
{
  sceneKey,
  light: seed % 2 ? 'morning' : 'dusk',
  strokeCount: 380 + (seed % 260),
  strokeLength: 16 + ((seed >>> 4) % 34),
  blurSoftness: 0.38 + ((seed >>> 8) % 44) / 100,
  reflection: 0.35 + ((seed >>> 12) % 55) / 100
}
```

Builders populate profile metadata, live status, source, article in original language, reasoning terms, seed, and errors.

- [ ] **Step 7: Add validators, cached service, and demos**

Create `snapshot.js` with `validateCnFrSnapshot` and `validateFrCnSnapshot`.

Create `world-service.js` using the cached perspective-service contract: init, refresh, cached fallback, `getCurrent({ demo })`, `getHealth()`.

Create `data/demo-cn-fr.json` and `data/demo-fr-cn.json` with `status: "demo"`, accurate profile metadata, labelled demo sources, and valid themes. Ignore `data/cn-fr/` and `data/fr-cn/`.

- [ ] **Step 8: Run unit and real network tests**

Run: `node --test mirror-city/editions/edition-04-stitch-impression/test/news-pipeline.test.js`

Expected: PASS.

Run real collectors with escalated network access. Expected:

- China→France yields a fresh Chinese-language report involving France from at least one Chinese source or restricted fallback.
- France→China yields a fresh French-language China report from at least Le Figaro or the restricted fallback.

- [ ] **Step 9: Commit**

```bash
git add mirror-city/editions/edition-04-stitch-impression
git commit -m "feat: add Sino-French news pipelines"
```

---

### Task 2: Build the Su Embroidery Planner and Renderer

**Files:**
- Create: `mirror-city/editions/edition-04-stitch-impression/public/stitch/planner.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/public/stitch/renderer.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/public/stitch/main.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/public/stitch/index.html`
- Create: `mirror-city/editions/edition-04-stitch-impression/public/stitch/styles.css`
- Create: `mirror-city/editions/edition-04-stitch-impression/test/stitch.test.js`

**Interfaces:**
- Consumes: valid `cn-fr` snapshot.
- Produces: `planEmbroideryScene(snapshot)` and `drawEmbroideryScene(ctx, scene, frame)`.

- [ ] **Step 1: Write failing planner and page tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planEmbroideryScene } from '../public/stitch/planner.js';

const snapshot = {
  seed: 48017,
  theme: { id: 'culture', palette: ['#f4ead8', '#7ca9a0', '#294d76', '#cc7d8e', '#b94c4a', '#c8a364'], motif: 'garden-bird-silk', stitchStyle: 'satin-and-seed', stitchDensity: 0.74, threadCount: 34, sheen: 0.58 },
  article: { title: '法国通过法案加强网络防御能力', summary: '巴黎与法国政府公布新的数字安全计划。' },
  reasoning: { matchedTerms: ['法国', '巴黎'] }
};

test('embroidery scene is deterministic and mapped from the report', () => {
  const a = planEmbroideryScene(snapshot);
  const b = planEmbroideryScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.motif, 'garden-bird-silk');
  assert.ok(a.stitches.length >= 200);
  assert.ok(a.stitches.some((stitch) => stitch.type === 'seed'));
  assert.ok(a.threadPath.points.length >= 20);
});

test('stitch page preserves Chinese evidence and relative assets', async () => {
  const html = await readFile(new URL('../public/stitch/index.html', import.meta.url), 'utf8');
  assert.match(html, /STITCH LENS/);
  assert.match(html, /Source text · Chinese/);
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/main\.js"/);
});
```

- [ ] **Step 2: Run test and verify it fails**

Run: `node --test mirror-city/editions/edition-04-stitch-impression/test/stitch.test.js`

Expected: FAIL because `planner.js` does not exist.

- [ ] **Step 3: Implement deterministic embroidery planning**

Create `planner.js` using `createRng` and `hashString`. Return:

```js
{
  width: 1920,
  height: 1080,
  seed,
  palette,
  motif,
  ground: { color, weave, sheen },
  mainForms: [{ id, type, x, y, scale, silhouette, stitchStyle }],
  secondaryForms: [{ type, x, y, scale, color }],
  stitches: [{ id, type, x1, y1, x2, y2, curve, color, width, gloss, order, section }],
  knots: [{ x, y, radius, color }],
  outlines: [{ points, color, width }],
  border: { motif, threadColor, inset },
  threadPath: { points: [{ x, y, stitchId }], totalLength },
  sections: [{ id, x, y, width, height }]
}
```

Main forms represent French subjects appropriate to the report: palace/republic facade, Eiffel-like iron lattice, bridge, riverboat, train, vineyard rows, coast, café tables, birds, flowers, and people. Each form is decomposed into satin-stitch fields, seed-stitch clusters, and couched outlines. `threadPath` links stitches in a single deterministic removal order.

- [ ] **Step 4: Implement the silk/stitch renderer**

Create `renderer.js` with `drawEmbroideryScene(ctx, scene, frame)`.

- Draw warm silk satin ground with subtle weave and diagonal sheen.
- Draw long-and-short satin stitch fields as dense parallel fine strokes with softly varied thread colours.
- Draw seed stitches as tiny luminous knots.
- Draw couched outlines with a thicker silk cord and small anchoring stitches.
- Add gentle specular highlights along thread direction.
- Build volume from stitch direction and tonal layering, not from photographic shading.
- Keep the embroidered border/corner motif restrained and without any invented seal.

The canvas must look tactile and stitched at both full view and suite-thumbnail scale.

- [ ] **Step 5: Add Stitch Lens page and evidence panel**

Create `index.html` with:

- `STITCH LENS`;
- kicker `SU EMBROIDERY · REPORTED FRANCE`;
- canvas label `Su embroidery interpretation of reported France`;
- `Source text · Chinese`;
- `DISSOLVE & REINTERPRET` subtitle `Pulled silk · same report, new stitches`;
- Chinese source evidence, outlet, date, reasoning, report link;
- pause, hide, refresh, demo controls.

Create `main.js` for fetching `/api/world`, planning/rendering, pause, source evidence, and perspective messages. Regeneration can use a placeholder until Task 3.

- [ ] **Step 6: Run stitch tests**

Run: `node --test mirror-city/editions/edition-04-stitch-impression/test/stitch.test.js`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/editions/edition-04-stitch-impression/public/stitch \
  mirror-city/editions/edition-04-stitch-impression/test/stitch.test.js
git commit -m "feat: add Su embroidery lens"
```

---

### Task 3: Implement the Pulled-Thread Unravel

**Files:**
- Create: `mirror-city/editions/edition-04-stitch-impression/public/stitch/thread-pull.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/test/thread-pull.test.js`
- Modify: `mirror-city/editions/edition-04-stitch-impression/public/stitch/main.js`

**Interfaces:**
- Consumes: embroidery scene stitches and `threadPath`.
- Produces: `planThreadPull(scene)`, `sampleThreadPull(plan, progress, { reducedMotion })`, and `drawThreadPull(ctx, sourceCanvas, plan, sample)`.

- [ ] **Step 1: Write failing continuous unravel tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { planThreadPull, sampleThreadPull } from '../public/stitch/thread-pull.js';

const scene = {
  seed: 42,
  width: 1920,
  height: 1080,
  stitches: Array.from({ length: 12 }, (_, index) => ({
    id: `s-${index}`, type: 'satin', x1: 100 + index * 80, y1: 200, x2: 140 + index * 80, y2: 220,
    curve: 4, color: '#b94c4a', width: 3, gloss: 0.5, order: index, section: 'main'
  })),
  threadPath: { points: Array.from({ length: 12 }, (_, index) => ({ x: 120 + index * 80, y: 210, stitchId: `s-${index}` })) }
};

test('one thread removes every stitch in order and exits the frame', () => {
  const plan = planThreadPull(scene);
  const early = sampleThreadPull(plan, 0.2);
  const late = sampleThreadPull(plan, 0.99);
  assert.ok(early.removedStitchIds.length > 0);
  assert.ok(early.removedStitchIds.length < 12);
  assert.equal(late.removedStitchIds.length, 12);
  assert.ok(late.looseThread.finished);
  assert.ok(late.remainingOpacity <= 0.02);
});

test('reduced motion removes stitches without curl or fast thread travel', () => {
  const plan = planThreadPull(scene);
  const sample = sampleThreadPull(plan, 0.5, { reducedMotion: true });
  assert.equal(sample.looseThread.curl, 0);
  assert.ok(sample.removedStitchIds.length > 0);
});
```

- [ ] **Step 2: Run test and verify it fails**

Run: `node --test mirror-city/editions/edition-04-stitch-impression/test/thread-pull.test.js`

Expected: FAIL because `thread-pull.js` does not exist.

- [ ] **Step 3: Plan the single-thread path**

`planThreadPull(scene)` returns:

```js
{
  seed,
  width,
  height,
  stitchesByOrder,
  path: [{ x, y, stitchId, distance }],
  totalDistance,
  exitPoint: { x: width + 180, y: -80 },
  duration: 4600
}
```

The path follows `scene.threadPath.points`, smoothly interpolates between them, and extends to `exitPoint` after the last stitch. Stitch `order` defines exact removal sequence; every stitch is visited once.

- [ ] **Step 4: Sample the pull and loose thread**

`sampleThreadPull` returns:

```js
{
  phase: 'loose' | 'pulling' | 'exiting' | 'empty',
  pullDistance,
  progress,
  removedStitchIds,
  remainingOpacity,
  looseThread: {
    points: [{ x, y }],
    head: { x, y },
    curl,
    finished
  }
}
```

As the head advances, stitches behind it are removed from their original positions. The loose segment follows the still-taut path from the pulling hook at the upper-right edge to the current stitch. A sinusoidal curl grows near the hook. At progress >= 0.98 the thread has exited and no stitches remain.

- [ ] **Step 5: Render the pulled-thread dissolve**

`drawThreadPull` uses the captured canvas or scene to render:

- the silk-satin ground;
- all stitches not yet removed;
- removed sections replaced by untouched silk ground, never black/white blocks;
- a bright silk thread with dark under-stroke, travelling along the plan;
- tiny lifted stitch fragments at the current pull head;
- the extended loose thread leaving the top-right edge.

If a captured canvas is used, removed stitch regions must be repainted with sampled satin-ground colour/texture, or the full scene redrawn without those stitches. The preferred implementation redraws the embroidery scene with a removed-ID filter for visual continuity.

- [ ] **Step 6: Integrate into Stitch Lens regeneration**

On `DISSOLVE & REINTERPRET`:

1. plan thread pull from current `scene`;
2. animate for 4600 ms, or 1100 ms reduced motion;
3. redraw ground + remaining stitches + moving loose thread;
4. after completion derive a new seed and plan a new embroidery;
5. reveal the new embroidery from the same report.

- [ ] **Step 7: Run thread and stitch tests**

Run: `node --test mirror-city/editions/edition-04-stitch-impression/test/thread-pull.test.js mirror-city/editions/edition-04-stitch-impression/test/stitch.test.js`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add mirror-city/editions/edition-04-stitch-impression/public/stitch \
  mirror-city/editions/edition-04-stitch-impression/test/thread-pull.test.js
git commit -m "feat: add pulled-thread unravel"
```

---

### Task 4: Build the Impressionist Engine and Renderer

**Files:**
- Create: `mirror-city/editions/edition-04-stitch-impression/public/impression/engine.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/public/impression/renderer.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/public/impression/main.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/public/impression/index.html`
- Create: `mirror-city/editions/edition-04-stitch-impression/public/impression/styles.css`
- Create: `mirror-city/editions/edition-04-stitch-impression/test/impression.test.js`

**Interfaces:**
- Consumes: valid `fr-cn` snapshot.
- Produces: `buildImpression(snapshot)` and `drawImpression(ctx, impression, frame)`.

- [ ] **Step 1: Write failing determinism and page tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildImpression } from '../public/impression/engine.js';

const snapshot = {
  seed: 75019,
  theme: { id: 'culture', palette: ['#f3d7a3', '#e8a56a', '#7395a8', '#67836e', '#bd6a7b', '#f4ebd7', '#334a57'], sceneKey: 'garden-dusk', light: 'dusk', strokeCount: 520, strokeLength: 28, blurSoftness: 0.62, reflection: 0.74 },
  article: { title: 'La Chine accélère sa transition énergétique', summary: 'Pékin annonce de nouveaux objectifs industriels.' },
  reasoning: { matchedTerms: ['Chine', 'énergie'] }
};

test('Impressionist plan is deterministic and brush-led', () => {
  const a = buildImpression(snapshot);
  const b = buildImpression(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.sceneKey, 'garden-dusk');
  assert.equal(a.strokes.length, 520);
  assert.ok(a.strokes.every((stroke) => stroke.length > 0 && stroke.width > 0));
  assert.ok(a.skyBands.length >= 4);
  assert.ok(a.reflections.length > 0);
});

test('Impression page keeps French evidence and relative assets', async () => {
  const html = await readFile(new URL('../public/impression/index.html', import.meta.url), 'utf8');
  assert.match(html, /IMPRESSION LENS/);
  assert.match(html, /Source text · French/);
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/main\.js"/);
});
```

- [ ] **Step 2: Run test and verify it fails**

Run: `node --test mirror-city/editions/edition-04-stitch-impression/test/impression.test.js`

Expected: FAIL because `engine.js` does not exist.

- [ ] **Step 3: Implement light, scene, and brushwork planning**

Create `engine.js`. Return:

```js
{
  width: 1920,
  height: 1080,
  seed,
  palette,
  sceneKey,
  light,
  atmosphere: [{ x, y, radius, color, alpha }],
  skyBands: [{ y, height, color, alpha }],
  waterBands: [{ y, height, color, alpha }],
  horizons: [{ x, y, width, height, color, softness }],
  reflections: [{ x, y, width, height, colors, brokenness }],
  forms: [{ type, x, y, width, height, color, softness }],
  strokes: [{ id, x, y, length, width, angle, color, alpha, kind, layer }]
}
```

Scene keys include harbour morning, railway light, river noon, garden dusk, boulevard rain, and industrial haze. Strokes are generated in passes: broad atmospheric under-strokes, medium light fields, then short broken finishing dabs. Reflections use broken horizontal strokes. No object uses a hard vector outline.

- [ ] **Step 4: Implement the Impressionist canvas renderer**

Create `renderer.js` with `drawImpression(ctx, impression, frame)`.

- Prime the canvas with warm light ground.
- Lay translucent horizontal sky and water bands.
- Paint soft forms with layered dabs rather than outlines.
- Draw water reflections as broken colour streaks opposite warm highlights.
- Apply short, directional strokes across forms and edges; adjacent complementary colours create optical vibration.
- Add flecks of light with thicker impasto-like marks.
- Keep dabs softly rounded or rectangular with slight rotation, never crisp icons.

No labels, buildings, or figures should look like vector silhouettes. Reading the image should depend on colour and light before object recognition.

- [ ] **Step 5: Add Impression Lens page and evidence panel**

Create `index.html` with:

- `IMPRESSION LENS`;
- kicker `MONET-INSPIRED IMPRESSIONISM · REPORTED CHINA`;
- canvas label `Monet-inspired Impressionist vision of reported China`;
- `Source text · French`;
- `DISSOLVE & REINTERPRET` subtitle `Air and mist · same report, new light`;
- French source title, summary, outlet, date, reasoning, report link;
- pause, hide, refresh, demo controls.

Create `main.js` for fetching, planning/rendering, pause, evidence, and perspective messages. Regeneration can use a placeholder until Task 5.

- [ ] **Step 6: Run impression tests**

Run: `node --test mirror-city/editions/edition-04-stitch-impression/test/impression.test.js`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/editions/edition-04-stitch-impression/public/impression \
  mirror-city/editions/edition-04-stitch-impression/test/impression.test.js
git commit -m "feat: add Monet-inspired impression lens"
```

---

### Task 5: Implement Atmospheric Blur and Mist Dissolve

**Files:**
- Create: `mirror-city/editions/edition-04-stitch-impression/public/impression/mist-dissolve.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/test/mist-dissolve.test.js`
- Modify: `mirror-city/editions/edition-04-stitch-impression/public/impression/main.js`

**Interfaces:**
- Consumes: captured Impressionist frame and seed.
- Produces: `sampleMistDissolve(seed, progress, { reducedMotion })` and `drawMistDissolve(ctx, sourceCanvas, sample, colors)`.

- [ ] **Step 1: Write failing blur progression tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleMistDissolve } from '../public/impression/mist-dissolve.js';

test('mist dissolve progresses from defocus to full atmospheric fade', () => {
  const early = sampleMistDissolve(42, 0.15);
  const middle = sampleMistDissolve(42, 0.52);
  const late = sampleMistDissolve(42, 0.98);
  assert.ok(early.blur > 0);
  assert.ok(middle.blur > early.blur);
  assert.ok(middle.mistAlpha > early.mistAlpha);
  assert.ok(middle.colorBleed > early.colorBleed);
  assert.ok(late.imageAlpha <= 0.05);
  assert.ok(late.coverAlpha <= 0.08);
});

test('reduced motion uses gentle blur without drifting particles', () => {
  const sample = sampleMistDissolve(42, 0.5, { reducedMotion: true });
  assert.equal(sample.drift, 0);
  assert.ok(sample.blur > 0);
});
```

- [ ] **Step 2: Run test and verify it fails**

Run: `node --test mirror-city/editions/edition-04-stitch-impression/test/mist-dissolve.test.js`

Expected: FAIL because `mist-dissolve.js` does not exist.

- [ ] **Step 3: Implement mist sampling**

`sampleMistDissolve` returns:

```js
{
  phase: 'clear' | 'soften' | 'bleed' | 'mist' | 'empty',
  blur,
  imageAlpha,
  coverAlpha,
  mistAlpha,
  colorBleed,
  drift,
  horizonGlow,
  mistBands: [{ y, height, alpha, drift, colorIndex }]
}
```

Use eased curves so blur growth precedes opacity loss. `coverAlpha` must approach zero, never one, at completion; the canvas ends in luminous atmosphere rather than an opaque white rectangle.

- [ ] **Step 4: Implement blur and wet-colour rendering**

`drawMistDissolve`:

1. fills canvas with atmospheric cream/blue/rose derived from the image palette;
2. draws the captured image with `ctx.filter = blur(px)` when supported, otherwise overlays softened colour bands;
3. applies `imageAlpha` so defocus happens before fade;
4. draws horizontal translucent mist bands drifting slowly across the frame;
5. adds a few wide translucent colour blooms from the source palette for wet-in-wet bleeding;
6. at completion draws only a soft atmospheric colour field with `coverAlpha` near zero.

No giant solid final block is allowed.

- [ ] **Step 5: Integrate into Impression Lens regeneration**

On `DISSOLVE & REINTERPRET`:

1. capture current canvas;
2. sample mist dissolve for 4600 ms, or 1100 ms reduced motion;
3. blur increases first, then fade and mist;
4. after completion derive a new seed and build a new Impressionist painting;
5. reveal it from the same report.

- [ ] **Step 6: Run mist and impression tests**

Run: `node --test mirror-city/editions/edition-04-stitch-impression/test/mist-dissolve.test.js mirror-city/editions/edition-04-stitch-impression/test/impression.test.js`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/editions/edition-04-stitch-impression/public/impression \
  mirror-city/editions/edition-04-stitch-impression/test/mist-dissolve.test.js
git commit -m "feat: add atmospheric mist dissolve"
```

---

### Task 6: Compose the Edition 04 Application and Shell

**Files:**
- Create: `mirror-city/editions/edition-04-stitch-impression/server/static-server.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/server/app.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/server/index.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/public/shell/index.html`
- Create: `mirror-city/editions/edition-04-stitch-impression/public/shell/styles.css`
- Create: `mirror-city/editions/edition-04-stitch-impression/public/shell/perspectives.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/public/shell/app.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/test/app.test.js`
- Create: `mirror-city/editions/edition-04-stitch-impression/test/shell.test.js`

**Interfaces:**
- Consumes: stitch and impression services, static dirs, and shared deterministic utilities.
- Produces: routes `/`, `/stitch/`, `/impression/`, `/shared/`, `/api/health`.

- [ ] **Step 1: Write failing route, isolation, and normalization tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createEdition04Handler } from '../server/app.js';
import { normalizePerspective } from '../public/shell/perspectives.js';

const shellDir = await mkdtemp(join(tmpdir(), 'stitch-shell-'));
await writeFile(join(shellDir, 'index.html'), '<h1>STITCH / IMPRESSION</h1>');
const sharedDir = await mkdtemp(join(tmpdir(), 'stitch-shared-'));
await writeFile(join(sharedDir, 'deterministic.js'), 'export const shared = true;');
const json = (value) => async (req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };

test('mounts stitch and impression independently', async () => {
  const server = createServer(createEdition04Handler({ mounts: [{ prefix: '/stitch', handler: json({ side: 'cn-fr' }) }, { prefix: '/impression', handler: json({ side: 'fr-cn' }) }], shellDir, sharedDir, health: () => ({ stitch: { status: 'live' }, impression: { status: 'cached' } }) }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.deepEqual(await (await fetch(`${base}/stitch/api/world`)).json(), { side: 'cn-fr' });
    assert.deepEqual(await (await fetch(`${base}/impression/api/world`)).json(), { side: 'fr-cn' });
    assert.equal((await fetch(`${base}/shared/deterministic.js`)).status, 200);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

test('perspective normalization falls back to cn-fr', () => {
  assert.equal(normalizePerspective('fr-cn'), 'fr-cn');
  assert.equal(normalizePerspective('cn-fr'), 'cn-fr');
  assert.equal(normalizePerspective('unknown'), 'cn-fr');
});
```

- [ ] **Step 2: Run test and verify it fails**

Run: `node --test mirror-city/editions/edition-04-stitch-impression/test/app.test.js mirror-city/editions/edition-04-stitch-impression/test/shell.test.js`

Expected: FAIL because the combined server and shell do not exist.

- [ ] **Step 3: Implement view static/API server**

Create `static-server.js` with `/api/world`, `/api/refresh` POST, `/api/health`, safe static files, MIME handling, no-store APIs, no-cache assets, and CSP allowing Lens City framing.

- [ ] **Step 4: Implement combined handler and service**

Create `app.js` with generic `mounts`, `/shared/`, aggregate `/api/health`, prefix dispatch, 502 isolation, and `startEdition04Server`.

Create `index.js`:

- stitch service: `CN_FR_PROFILE`, demo, `collectChinaFranceNews`, `buildCnFrSnapshot`, `validateCnFrSnapshot`, `data/cn-fr/`;
- impression service: `FR_CN_PROFILE`, demo, `collectFranceChinaNews`, `buildFrCnSnapshot`, `validateFrCnSnapshot`, `data/fr-cn/`;
- handlers for `public/stitch/` and `public/impression/`;
- port `ENV.PORT || 4322`;
- parallel background refresh.

- [ ] **Step 5: Build shell**

Create 16:9 shell with:

- identity `STITCH / IMPRESSION · SINO-FRENCH LENS`;
- buttons `CHINA → FRANCE` and `FRANCE → CHINA`;
- iframes `/stitch/` and `/impression/`;
- 700 ms crossfade and reduced-motion override;
- query persistence;
- keys `1` and `2`;
- `postMessage` perspective state to iframes.

- [ ] **Step 6: Run combined tests**

Run: `node --test mirror-city/editions/edition-04-stitch-impression/test/app.test.js mirror-city/editions/edition-04-stitch-impression/test/shell.test.js`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/editions/edition-04-stitch-impression/server \
  mirror-city/editions/edition-04-stitch-impression/public/shell \
  mirror-city/editions/edition-04-stitch-impression/test/app.test.js \
  mirror-city/editions/edition-04-stitch-impression/test/shell.test.js
git commit -m "feat: compose Stitch Impression edition"
```

---

### Task 7: Activate Edition 04 in Lens City and Render

**Files:**
- Modify: `mirror-city/core/edition-registry.js`
- Modify: `mirror-city/test/edition-registry.test.js`
- Modify: `mirror-city/suite/server.js`
- Modify: `mirror-city/suite/public/index.html`
- Modify: `mirror-city/suite/public/suite.js`
- Modify: `render.yaml`
- Modify: `.github/workflows/keep-lens-city-awake.yml`

**Interfaces:**
- Consumes: combined Edition 04 at `http://127.0.0.1:4322/` and its public URL.
- Produces: `4 ACTIVE · 6 COMING SOON` suite state.

- [ ] **Step 1: Update registry tests first**

```js
test('registry contains four active editions and six reserved lenses', () => {
  assert.equal(EDITIONS.length, 10);
  assert.deepEqual(getActiveEditions().map((edition) => edition.id), ['edition-01', 'edition-02', 'edition-03', 'edition-04']);
  assert.equal(getEdition('edition-04').title, 'Stitch / Impression');
  assert.equal(getEdition('edition-04').port, 4322);
  assert.equal(getEdition('edition-05').status, 'coming-soon');
});

test('all four combined local editions can be embedded', () => {
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4322/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4323/'), false);
});
```

- [ ] **Step 2: Run registry test and verify it fails**

Run: `node --test mirror-city/test/edition-registry.test.js`

Expected: FAIL because Edition 04 is reserved.

- [ ] **Step 3: Activate Edition 04**

Replace reserved Edition 04 with:

```js
{ id: 'edition-04', number: 4, title: 'Stitch / Impression', lens: 'Sino-French mutual media lens', subject: 'France / China', port: 4322, status: 'active', visualStyle: 'Su embroidery and Monet-inspired Impressionist painting', dissolveStyle: 'pulled silk thread and atmospheric blur' }
```

Keep Editions 05–10 reserved.

- [ ] **Step 4: Add Edition 04 to suite and Render**

Add `EDITION_04_URL` branch in `suite/server.js`.

Add `mirror-city-edition-04` Render service to `render.yaml` with root `mirror-city/editions/edition-04-stitch-impression`, start `node server/index.js`, health `/api/health`, free Singapore.

Add to suite environment:

```yaml
      - key: EDITION_04_URL
        value: https://mirror-city-edition-04.onrender.com/
```

- [ ] **Step 5: Update suite UI and thumbnail**

Change footer to `4 ACTIVE · 6 COMING SOON`.

Add `drawStitchImpressionThumbnail(context)`:

- left half: pearl satin ground with green/pink leaves and fine stitch lines;
- right half: blue-green water light with short orange, rose, and cream brush dabs;
- subtle vertical divider.

Use when `edition.number === 4`.

- [ ] **Step 6: Extend keep-awake workflow**

Add `https://mirror-city-edition-04.onrender.com/api/health` to the edition warm loop.

- [ ] **Step 7: Run registry tests**

Run: `node --test mirror-city/test/edition-registry.test.js mirror-city/test/lens-geometry.test.js`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add mirror-city/core/edition-registry.js mirror-city/test/edition-registry.test.js \
  mirror-city/suite render.yaml .github/workflows/keep-lens-city-awake.yml
git commit -m "feat: activate Stitch Impression edition"
```

---

### Task 8: End-to-End Verification and Public Release

**Files:**
- Verify: `mirror-city/editions/edition-04-stitch-impression/**`
- Verify: `mirror-city/suite/**`
- Verify: `render.yaml`

**Interfaces:**
- Consumes: all preceding tasks.
- Produces: verified local and public Edition 04.

- [ ] **Step 1: Run full tests**

Run: `node --test`

Expected: all tests pass, including Editions 01–03, Fog, and Voice Trace.

- [ ] **Step 2: Run local service**

Run: `PORT=4401 HOST=127.0.0.1 node mirror-city/editions/edition-04-stitch-impression/server/index.js`

Expected: starts at `http://127.0.0.1:4401`.

- [ ] **Step 3: Verify APIs and shell**

Run:

```bash
curl -sS http://127.0.0.1:4401/api/health
curl -sS http://127.0.0.1:4401/stitch/api/world
curl -sS http://127.0.0.1:4401/impression/api/world
curl -sS http://127.0.0.1:4401/ | rg 'CHINA → FRANCE|FRANCE → CHINA'
```

Expected: both perspectives return live/cached snapshots and shell labels are present.

- [ ] **Step 4: Browser-verify Stitch Lens**

Open `/?perspective=cn-fr` and confirm:

- the scene reads as silk embroidery, with visible stitch direction and sheen;
- Chinese source text is intact;
- `DISSOLVE & REINTERPRET` visibly pulls one loose silk thread and removes stitches in sequence;
- removed stitches reveal satin ground, the thread exits the frame, then a new embroidery appears.

- [ ] **Step 5: Browser-verify Impression Lens**

Open `/?perspective=fr-cn` and confirm:

- scene is built from broken colour dabs and light, without hard outlines;
- French source text preserves accents;
- `DISSOLVE & REINTERPRET` first softens focus and bleeds colour into atmospheric bands;
- there is no abrupt full-screen block at the end, and a new painting condenses.

- [ ] **Step 6: Commit verification fixes if any**

```bash
git add mirror-city/editions/edition-04-stitch-impression mirror-city/suite mirror-city/core render.yaml .github/workflows/keep-lens-city-awake.yml
git commit -m "test: verify Stitch Impression integration"
```

If no files changed, skip this commit.

- [ ] **Step 7: Deploy to Render**

Merge or rebase latest `main`, push, create service `mirror-city-edition-04`, set the suite's `EDITION_04_URL`, and rebuild/restart the suite.

- [ ] **Step 8: Verify public release**

Open:

- `https://mirror-city-suite.onrender.com/`
- `https://mirror-city-edition-04.onrender.com/`

Confirm:

- suite shows `4 ACTIVE · 6 COMING SOON`;
- Edition 04 reads `Stitch / Impression`;
- both perspectives are live and open from the suite;
- each dissolve finishes and regenerates from the same report;
- Editions 01–03 remain operational.

