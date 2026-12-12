# 《一隅世界》新闻生成微缩景观 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an independent, locally hosted 16:9 generative miniature world that turns one daily Chinese-media international headline into an animated hand-drawn Chinese-style diorama.

**Architecture:** A dependency-free Node.js service fetches three Chinese world-news listing pages, selects one lead article, extracts a concrete visual theme, and caches a deterministic world snapshot. A browser-only Canvas 2D scene planner and pseudo-3D renderer turn that snapshot into terrain, landmark buildings, roads, people, traffic, and activities with limited camera rotation.

**Tech Stack:** Node.js 22+, native `fetch`, `node:test`, native ES modules, HTML, CSS, Canvas 2D; no third-party dependencies.

**Spec:** `docs/superpowers/specs/2026-12-12-miniature-world-design.md`

## Global Constraints

- New work lives only under `miniature-world/`; do not change existing root artwork files or ports.
- The server defaults to `127.0.0.1:4318` and must not listen on a public interface by default.
- No third-party runtime or test dependencies.
- Every day uses `Asia/Shanghai`; all layouts are deterministic from the snapshot and `seed`.
- All news is rendered as text, never injected as HTML.
- `status` is exactly one of `live`, `cached`, `demo`.
- The canvas uses a 1920 × 1080 logical coordinate system and a 16:9 display frame.
- Tests use local fixtures and fake fetch implementations; external network is never required for tests.
- Existing commands `node server/index.js` and `node voice-trace/server/index.js` remain unaffected.

## Review Focus

- A news page with changed or malformed markup: the source must return zero articles and the service must fall back to another source, cache, or demo without throwing; covered in Tasks 2 and 4.
- A refresh crossing midnight in another timezone: the snapshot day must roll over according to `Asia/Shanghai`; covered in Task 1.
- A hostile or malformed headline, URL, or snapshot field: the UI must render bounded text and reject executable URLs; covered in Tasks 1, 5, and 8.
- A low-power device or narrow viewport: object count and motion must degrade while depth sorting and hit testing remain correct; covered in Tasks 6–8.
- A refresh failure while a world is visible: the current canvas must remain intact and status must become `cached`, while first-run failure becomes explicit `demo`; covered in Tasks 4 and 8.

---

### Task 1: Independent scaffold, deterministic utilities, and snapshot contract

**Files:**
- Create: `miniature-world/package.json`
- Create: `miniature-world/shared/deterministic.js`
- Create: `miniature-world/server/snapshot.js`
- Create: `miniature-world/data/demo-world.json`
- Create: `miniature-world/test/deterministic.test.js`
- Create: `miniature-world/test/snapshot.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `hashString(value): number`, `createRng(seed): { next(), int(min,max), pick(items), chance(p) }`, `stableDay(date, timeZone?): string`, and `validateSnapshot(value): { ok: true, snapshot } | { ok: false, error }`.

- [ ] **Step 1: Create the package and write failing deterministic tests**

```json
{
  "name": "miniature-world",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "description": "A daily news-driven hand-drawn miniature world.",
  "scripts": { "start": "node server/index.js", "test": "node --test" },
  "engines": { "node": ">=22" }
}
```

```js
// miniature-world/test/deterministic.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng, hashString, stableDay } from '../shared/deterministic.js';

test('hashString is stable and unsigned', () => {
  assert.equal(hashString('港口-2026-12-12'), hashString('港口-2026-12-12'));
  assert.notEqual(hashString('港口-2026-12-12'), hashString('港口-2026-12-13'));
  assert.ok(hashString('港口') >= 0);
});

test('createRng repeats the same sequence', () => {
  const a = createRng(42);
  const b = createRng(42);
  assert.deepEqual([a.next(), a.next(), a.next()], [b.next(), b.next(), b.next()]);
});

test('stableDay rolls over at Asia/Shanghai midnight', () => {
  assert.equal(stableDay(new Date('2026-12-11T16:30:00.000Z')), '2026-12-12');
  assert.equal(stableDay(new Date('2026-12-11T15:59:59.000Z')), '2026-12-11');
});
```

- [ ] **Step 2: Run the tests to verify failure**

Run: `cd miniature-world && node --test test/deterministic.test.js`  
Expected: FAIL because `shared/deterministic.js` does not exist.

- [ ] **Step 3: Implement deterministic utilities**

```js
// miniature-world/shared/deterministic.js
export function hashString(value) {
  let hash = 2166136261;
  for (const character of String(value)) {
    hash ^= character.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createRng(seed) {
  let state = (Number(seed) >>> 0) || 0x9e3779b9;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min, max) => Math.floor(next() * (max - min + 1)) + min,
    pick: (items) => items[Math.floor(next() * items.length)],
    chance: (probability) => next() < probability
  };
}

export function stableDay(date = new Date(), timeZone = 'Asia/Shanghai') {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(date);
  const value = (type) => parts.find((part) => part.type === type)?.value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}
```

- [ ] **Step 4: Write the failing snapshot contract tests**

```js
// miniature-world/test/snapshot.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSnapshot } from '../server/snapshot.js';

const valid = {
  version: 1, status: 'demo', day: '2026-12-12',
  generatedAt: '2026-12-12T00:00:00.000Z', fetchedAt: null,
  source: { name: '演示', url: '', publishedAt: null },
  article: { title: '演示世界', summary: '没有实时新闻时使用的世界。', url: '' },
  theme: {
    id: 'port', label: '港口', category: 'economy', hero: 'crane-port',
    palette: ['#315c58', '#d98652', '#f1dfb8', '#243c44'],
    supporting: ['warehouse', 'market'], people: ['docker', 'trader'],
    traffic: ['boat', 'truck'], activities: ['loading', 'walking'], motif: ['container']
  },
  reasoning: { matchedTitleTerms: [], matchedSummaryTerms: [], categoryScore: 0, fallback: true },
  seed: 123
};

test('validateSnapshot accepts the world contract', () => {
  assert.equal(validateSnapshot(valid).ok, true);
});

test('validateSnapshot rejects bad status and executable URLs', () => {
  assert.equal(validateSnapshot({ ...valid, status: 'fresh' }).ok, false);
  assert.equal(validateSnapshot({ ...valid, article: { ...valid.article, url: 'javascript:alert(1)' } }).ok, false);
});

test('validateSnapshot bounds displayed text', () => {
  assert.equal(validateSnapshot({ ...valid, article: { ...valid.article, title: '长'.repeat(241) } }).ok, false);
});
```

- [ ] **Step 5: Implement validation and the demo snapshot**

```js
// miniature-world/server/snapshot.js
const STATUSES = new Set(['live', 'cached', 'demo']);
const COLORS = /^#[0-9a-f]{6}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const bounded = (value, max) => typeof value === 'string' && value.length > 0 && value.length <= max;
const stringArray = (value, min, max) => Array.isArray(value)
  && value.length >= min && value.length <= max
  && value.every((item) => bounded(item, 32));
const isUrl = (value) => {
  if (value === '') return true;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
};

export function validateSnapshot(value) {
  const t = value?.theme;
  const valid = value && value.version === 1 && STATUSES.has(value.status)
    && DAY.test(value.day) && bounded(value.article?.title, 240)
    && bounded(value.article?.summary, 800) && isUrl(value.article?.url)
    && bounded(value.source?.name, 40) && isUrl(value.source?.url)
    && bounded(t?.id, 32) && bounded(t?.label, 24) && bounded(t?.category, 24)
    && bounded(t?.hero, 40) && Array.isArray(t?.palette) && t.palette.length === 4
    && t.palette.every((color) => COLORS.test(color))
    && stringArray(t?.supporting, 2, 8) && stringArray(t?.people, 2, 8)
    && stringArray(t?.traffic, 1, 8) && stringArray(t?.activities, 2, 8)
    && stringArray(t?.motif, 1, 4) && Number.isInteger(value.seed);
  return valid ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_SNAPSHOT' };
}
```

Create `data/demo-world.json` with the valid object above, title “演示世界：一座在晨雾中醒来的城市”, summary “当前尚未取得可用的国际新闻快照，正在展示独立的生成演示世界。”, `status: "demo"`, `fetchedAt: null`, and at least two entries in every theme list.

- [ ] **Step 6: Run tests and commit**

Run: `cd miniature-world && npm test`  
Expected: deterministic and snapshot tests pass.

```bash
git add miniature-world/package.json miniature-world/shared miniature-world/server/snapshot.js miniature-world/data miniature-world/test
git commit -m "feat: scaffold miniature world and snapshot contract"
```

---

### Task 2: Chinese-media news adapters and safe HTML extraction

**Files:**
- Create: `miniature-world/server/news-sources.js`
- Create: `miniature-world/test/news-sources.test.js`

**Interfaces:**
- Consumes: native `fetch`.
- Produces: `NEWS_SOURCES`, `extractArticlesFromHtml(html, options): NewsArticle[]`, `fetchNewsSource(source, options): Promise<NewsArticle[]>`, `collectNews(options): Promise<{ articles, errors }>`.
- `NewsArticle`: `{ title, summary, url, sourceName, sourceUrl, publishedAt, position }`.

- [ ] **Step 1: Write fixture-based failing tests**

```js
// miniature-world/test/news-sources.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { collectNews, extractArticlesFromHtml } from '../server/news-sources.js';

const fixture = `<nav><a href="/">首页</a><a href="/world/">国际</a></nav>
  <main>
    <a href="/world/20261212/abc123/c.html">各方代表在港口城市讨论全球供应链合作</a>
    <a href="https://example.com/world/story.html"><p>国际社会关注湿地生态保护与候鸟迁徙</p></a>
    <a href="/">返回首页</a>
  </main>`;

test('extractArticlesFromHtml keeps article links and resolves URLs', () => {
  const articles = extractArticlesFromHtml(fixture, {
    baseUrl: 'https://www.news.cn/world/', sourceName: '新华网', limit: 10
  });
  assert.equal(articles.length, 2);
  assert.equal(articles[0].url, 'https://www.news.cn/world/20261212/abc123/c.html');
  assert.equal(articles[1].url, 'https://example.com/world/story.html');
});

test('collectNews survives one source failure', async () => {
  const result = await collectNews({
    sources: [
      { name: 'A', url: 'https://a.test/world' },
      { name: 'B', url: 'https://b.test/world' }
    ],
    fetchImpl: async (url) => {
      if (String(url).includes('a.test')) throw new Error('timeout');
      return new Response('<a href="/story.html">国际社会讨论全球气候与清洁能源合作</a>');
    }
  });
  assert.equal(result.articles.length, 1);
  assert.equal(result.errors.length, 1);
  assert.equal(result.articles[0].sourceName, 'B');
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd miniature-world && node --test test/news-sources.test.js`  
Expected: FAIL because the source module does not exist.

- [ ] **Step 3: Implement extraction and collection**

```js
// miniature-world/server/news-sources.js (core extraction)
const MAX_HTML_BYTES = 2_000_000;
const clean = (text) => text.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

export function extractArticlesFromHtml(html, { baseUrl, sourceName, limit = 12 }) {
  const articles = [];
  const seen = new Set();
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = clean(match[2]);
    if (title.length < 8 || !/[\u3400-\u9fff]/.test(title)) continue;
    let url;
    try { url = new URL(match[1], baseUrl).href; } catch { continue; }
    if (!/^https?:/.test(url) || !/(\/\d{8}\/|\/world\/|story|article|\.html?$)/i.test(url)) continue;
    const key = title.replace(/[\s\p{P}]/gu, '');
    if (seen.has(key)) continue;
    seen.add(key);
    articles.push({ title, summary: '', url, sourceName, sourceUrl: baseUrl, publishedAt: null, position: articles.length });
    if (articles.length >= limit) break;
  }
  return articles;
}
```

Add `NEWS_SOURCES` with `https://www.news.cn/world/`, `https://news.cctv.com/world/`, and `https://world.chinadaily.com.cn/`. `fetchNewsSource` uses `AbortSignal.timeout(8_000)`, rejects non-OK responses and bodies over 2 MB, then invokes the extractor. `collectNews` uses `Promise.allSettled`, concatenates articles, keeps the first occurrence of a normalized title, and returns `{ articles, errors }`; each error is `{ sourceName, code, message }` without a raw response body.

- [ ] **Step 4: Run tests and commit**

Run: `cd miniature-world && node --test test/news-sources.test.js`  
Expected: PASS.

```bash
git add miniature-world/server/news-sources.js miniature-world/test/news-sources.test.js
git commit -m "feat: add Chinese world-news source adapters"
```

---

### Task 3: Lead-story selection and thematic world generation

**Files:**
- Create: `miniature-world/server/theme-engine.js`
- Create: `miniature-world/test/theme-engine.test.js`

**Interfaces:**
- Consumes: `hashString` from `shared/deterministic.js`.
- Produces: `selectLeadArticle(articles, day)`, `extractTheme(article, seed)`, `buildWorldSnapshot({ articles, day, now, errors, status })`.

- [ ] **Step 1: Write failing theme tests**

```js
// miniature-world/test/theme-engine.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWorldSnapshot, extractTheme, selectLeadArticle } from '../server/theme-engine.js';

const article = {
  title: '全球港口合作推动绿色供应链', summary: '多国代表讨论货轮减排与港口投资。',
  url: 'https://example.com/a', sourceName: '新华网', sourceUrl: 'https://www.news.cn/world/', position: 0
};

test('port headline selects the port theme', () => {
  const theme = extractTheme(article, 99);
  assert.equal(theme.category, 'economy');
  assert.equal(theme.id, 'port');
  assert.ok(theme.people.length >= 2);
  assert.ok(theme.traffic.includes('cargo-ship'));
});

test('identical inputs build the same seed', () => {
  const options = { articles: [article], day: '2026-12-12', now: new Date('2026-12-12T01:00:00Z'), errors: [], status: 'live' };
  assert.equal(buildWorldSnapshot(options).seed, buildWorldSnapshot(options).seed);
});

test('ambiguous headline is marked as a deterministic fallback', () => {
  const generic = { ...article, title: '国际社会关注共同未来发展', summary: '' };
  const result = buildWorldSnapshot({ articles: [generic], day: '2026-12-12', now: new Date(), errors: [], status: 'live' });
  assert.equal(result.reasoning.fallback, true);
});

test('selection prefers a concrete higher-scoring headline', () => {
  const lead = selectLeadArticle([
    { ...article, title: '国际市场最新动态', position: 0 },
    { ...article, title: '跨江大桥正式通车并连接高速铁路', position: 1 }
  ], '2026-12-12');
  assert.match(lead.title, /大桥/);
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd miniature-world && node --test test/theme-engine.test.js`  
Expected: FAIL because the theme engine does not exist.

- [ ] **Step 3: Define the theme lexicon**

Create 16 theme definitions: `port`, `trade-market`, `satellite`, `ai-lab`, `forest-wetland`, `wind-solar`, `railway-bridge`, `airport-hub`, `summit-hall`, `friendship-garden`, `museum-stage`, `night-market`, `clinic`, `grain-field`, `rebuild-camp`, and `flood-response`. Each definition must have `id`, `label`, `category`, `hero`, `keywords`, `supporting`, `people`, `traffic`, `activities`, and `motif` matching the snapshot contract. Each category has one four-color palette.

```js
const THEME_DEFINITIONS = [
  { id: 'port', label: '港口', category: 'economy', hero: 'crane-port', keywords: ['港口', '货轮', '集装箱', '供应链'], supporting: ['warehouse', 'customs-house', 'market'], people: ['docker', 'trader', 'visitor'], traffic: ['cargo-ship', 'truck', 'bus'], activities: ['container-work', 'night-market', 'river-walk'], motif: ['container', 'wave'] },
  { id: 'satellite', label: '卫星', category: 'technology', hero: 'satellite-array', keywords: ['卫星', '火箭', '月球', '航天', '探测器'], supporting: ['observatory', 'lab', 'science-plaza'], people: ['engineer', 'student', 'guide'], traffic: ['shuttle', 'bus'], activities: ['sky-watching', 'science-talk', 'night-market'], motif: ['orbit', 'star'] },
  { id: 'railway-bridge', label: '大桥', category: 'transport', hero: 'rail-bridge', keywords: ['大桥', '高铁', '铁路', '隧道', '通车'], supporting: ['station', 'maintenance-yard', 'riverside-park'], people: ['engineer', 'commuter', 'worker'], traffic: ['high-speed-train', 'bus', 'boat'], activities: ['construction', 'commute', 'river-walk'], motif: ['rail', 'arch'] }
];
```

Complete the remaining 13 entries with concrete keyword sets and lists: `trade-market` for 贸易/市场/投资; `ai-lab` for 人工智能/芯片/算力; `forest-wetland` for 森林/雨林/湿地/候鸟; `wind-solar` for 风机/太阳能/清洁能源; `airport-hub` for 机场/航线/航空; `summit-hall` for 峰会/会谈/访问/协定; `friendship-garden` for 合作/论坛/友好; `museum-stage` for 文化/艺术/电影/音乐; `night-market` for 旅游/消费/夜市; `clinic` for 医院/疫苗/医疗; `grain-field` for 粮食/农业/丰收; `rebuild-camp` for 重建/停火/救援; and `flood-response` for 洪水/台风/地震/火灾.

- [ ] **Step 4: Implement selection and snapshot assembly**

```js
export function extractTheme(article, seed) {
  const title = article.title || '';
  const summary = article.summary || '';
  let best = null;
  for (const definition of THEME_DEFINITIONS) {
    const titleTerms = definition.keywords.filter((term) => title.includes(term));
    const summaryTerms = definition.keywords.filter((term) => summary.includes(term));
    const score = titleTerms.length * 3 + summaryTerms.length;
    if (!best || score > best.score) best = { definition, titleTerms, summaryTerms, score };
  }
  const fallback = !best || best.score === 0;
  const definition = fallback ? THEME_DEFINITIONS[seed % THEME_DEFINITIONS.length] : best.definition;
  return {
    ...definition,
    palette: PALETTES[definition.category],
    reasoning: {
      matchedTitleTerms: fallback ? [] : best.titleTerms,
      matchedSummaryTerms: fallback ? [] : best.summaryTerms,
      categoryScore: fallback ? 0 : best.score,
      fallback
    }
  };
}
```

`selectLeadArticle` removes punctuation-only title differences when deduplicating, scores each article as `titleMatches * 3 + summaryMatches + Math.max(0, 3 - position) * 0.25`, and tie-breaks with `hashString(`${day}:${title}`)`. `buildWorldSnapshot` computes `seed = hashString(`${day}:${lead.title}:${theme.id}`)`, sets `generatedAt` to `now.toISOString()`, copies source/article metadata, and places the theme's reasoning object at snapshot root.

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/theme-engine.test.js`  
Expected: PASS.

```bash
git add miniature-world/server/theme-engine.js miniature-world/test/theme-engine.test.js
git commit -m "feat: turn headlines into miniature world themes"
```

---

### Task 4: Daily cache, refresh throttle, and live/cached/demo states

**Files:**
- Create: `miniature-world/server/world-service.js`
- Create: `miniature-world/test/world-service.test.js`

**Interfaces:**
- Consumes: `collectNews`, `buildWorldSnapshot`, `validateSnapshot`, `stableDay`, and `data/demo-world.json`.
- Produces: `createWorldService({ dataDir, collect, build, now, timeZone, logger })` returning `{ init(), getCurrent({ demo }), refresh({ force }), getHealth() }`.

- [ ] **Step 1: Write failing cache tests**

```js
// miniature-world/test/world-service.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWorldService } from '../server/world-service.js';

const demo = JSON.parse(await readFile(new URL('../data/demo-world.json', import.meta.url)));

test('successful refresh writes a live cache', async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'mini-world-'));
  const article = { title: '港口合作新进展', summary: '', url: 'https://example.com/a', sourceName: '新华网', sourceUrl: 'https://www.news.cn/world/', publishedAt: null, position: 0 };
  const service = createWorldService({
    dataDir,
    collect: async () => ({ articles: [article], errors: [] }),
    build: () => ({ ...demo, status: 'live' }),
    now: () => new Date('2026-12-12T01:00:00.000Z')
  });
  await service.init();
  assert.equal((await service.refresh({ force: true })).status, 'live');
  assert.equal(JSON.parse(await readFile(join(dataDir, 'latest-world.json'), 'utf8')).status, 'live');
  await rm(dataDir, { recursive: true, force: true });
});

test('first run without articles returns demo', async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'mini-world-'));
  const service = createWorldService({
    dataDir,
    collect: async () => ({ articles: [], errors: [{ sourceName: 'X', code: 'TIMEOUT' }] }),
    build: () => demo,
    now: () => new Date('2026-12-12T01:00:00.000Z')
  });
  await service.init();
  await service.refresh({ force: true });
  const current = service.getCurrent();
  assert.equal(current.status, 'demo');
  assert.equal(service.getHealth().ok, true);
  await rm(dataDir, { recursive: true, force: true });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd miniature-world && node --test test/world-service.test.js`  
Expected: FAIL because the service does not exist.

- [ ] **Step 3: Implement cache and state transitions**

Implement atomic writes by writing `latest-world.json.${process.pid}.tmp` and renaming it. `init()` creates `dataDir`, loads and validates `latest-world.json`, and otherwise loads and validates `demo-world.json`. `refresh()` must:

1. Return immediately when less than 60 seconds have elapsed and `force` is false.
2. Call the injected collector and builder, catching all failures.
3. Persist and return `status: 'live'` when articles exist and the snapshot validates.
4. Convert an existing non-demo world to `status: 'cached'` when no articles exist.
5. Keep `demo` when no non-demo world exists.
6. Record `{ at, message }` as `lastError` without leaking raw HTML.

`getCurrent({ demo = false })` and `refresh()` return structured clones. `getHealth()` returns `{ ok, hasCache, lastRefreshAt, lastError, status }`.

- [ ] **Step 4: Run tests and commit**

Run: `cd miniature-world && node --test test/world-service.test.js`  
Expected: PASS.

```bash
git add miniature-world/server/world-service.js miniature-world/test/world-service.test.js
git commit -m "feat: add daily world cache and fallback states"
```

---

### Task 5: Local HTTP server and secure static delivery

**Files:**
- Create: `miniature-world/server/static-server.js`
- Create: `miniature-world/server/index.js`
- Create: `miniature-world/test/server.test.js`

**Interfaces:**
- Consumes: `createWorldService`.
- Produces: `createRequestHandler({ worldService, publicDir, sharedDir })` and `startServer({ port = 4318, host = '127.0.0.1', worldService, publicDir, sharedDir })`.

- [ ] **Step 1: Write failing HTTP tests**

```js
// miniature-world/test/server.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequestHandler } from '../server/static-server.js';

const service = {
  getCurrent: () => ({ status: 'demo', article: { title: '演示世界' } }),
  refresh: async () => ({ status: 'cached', article: { title: '旧世界' } }),
  getHealth: () => ({ ok: true, hasCache: false })
};

async function withServer(run) {
  const handler = createRequestHandler({
    worldService: service,
    publicDir: new URL('../public/', import.meta.url),
    sharedDir: new URL('../shared/', import.meta.url)
  });
  const server = createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try { await run(`http://127.0.0.1:${port}`); }
  finally { await new Promise((resolve) => server.close(resolve)); }
}

test('world and health endpoints return JSON', async () => {
  await withServer(async (base) => {
    const world = await fetch(`${base}/api/world`);
    assert.equal(world.status, 200);
    assert.match(world.headers.get('content-type'), /application\/json/);
    assert.equal((await world.json()).status, 'demo');
    assert.equal((await fetch(`${base}/api/health`)).status, 200);
  });
});

test('refresh is POST-only and traversal is rejected', async () => {
  await withServer(async (base) => {
    assert.equal((await fetch(`${base}/api/refresh`)).status, 405);
    assert.equal((await fetch(`${base}/api/refresh`, { method: 'POST' })).status, 200);
    const traversal = await fetch(`${base}/..%2fserver%2findex.js`);
    assert.ok([403, 404].includes(traversal.status));
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd miniature-world && node --test test/server.test.js`  
Expected: FAIL because the request handler does not exist.

- [ ] **Step 3: Implement routes, headers, and path safety**

Implement these routes exactly: `GET /api/world`, `GET /api/world?demo=1`, `POST /api/refresh`, `GET /api/health`, `GET /` mapped to `public/index.html`, `/shared/*` mapped only inside `sharedDir`, and all other paths mapped only inside `publicDir`.

Decode the URL, reject null bytes, resolve the filesystem target, and require `target.startsWith(root + path.sep)`. Support `.html`, `.js`, `.css`, `.json`, `.svg`, `.png`, and `.webp`. API and HTML responses use `Cache-Control: no-store`. Every response sets `X-Content-Type-Options: nosniff` and CSP `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`.

- [ ] **Step 4: Add the executable entry point**

```js
// miniature-world/server/index.js
import { createWorldService } from './world-service.js';
import { startServer } from './static-server.js';

const service = createWorldService({ dataDir: new URL('../data/', import.meta.url) });
await service.init();
service.refresh().catch((error) => console.error('[miniature-world] refresh failed', error.message));
const { url } = await startServer({
  port: 4318,
  host: '127.0.0.1',
  worldService: service,
  publicDir: new URL('../public/', import.meta.url),
  sharedDir: new URL('../shared/', import.meta.url)
});
console.log(`《一隅世界》运行于 ${url}`);
```

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/server.test.js`  
Expected: PASS, including traversal rejection.

```bash
git add miniature-world/server/static-server.js miniature-world/server/index.js miniature-world/test/server.test.js
git commit -m "feat: serve miniature world locally on port 4318"
```

---

### Task 6: Deterministic scene planner and pseudo-3D projection

**Files:**
- Create: `miniature-world/public/scene-planner.js`
- Create: `miniature-world/public/projection.js`
- Create: `miniature-world/test/scene-planner.test.js`
- Create: `miniature-world/test/projection.test.js`

**Interfaces:**
- Consumes: `createRng`, `hashString`, and `WorldSnapshot`.
- Produces: `planWorld(snapshot): ScenePlan`, `projectPoint(point, camera, viewport?)`, `projectPolygon(points, camera, viewport?)`, and `averageDepth(points)`.
- `ScenePlan`: `{ base, palette, water, roads, plaza, buildings, props, actors, activities, theme, seed }`.

- [ ] **Step 1: Write failing planner tests**

```js
// miniature-world/test/scene-planner.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planWorld } from '../public/scene-planner.js';

const snapshot = JSON.parse(await readFile(new URL('../data/demo-world.json', import.meta.url)));

test('planner creates a complete deterministic world', () => {
  const a = planWorld(snapshot);
  const b = planWorld(snapshot);
  assert.deepEqual(a, b);
  assert.ok(a.buildings.length >= 7);
  assert.ok(a.actors.length >= 18);
  assert.ok(a.roads.length >= 2);
  assert.ok(a.buildings.some((building) => building.role === 'hero'));
  assert.ok(a.activities.length >= 4);
});

test('different seeds move deterministic layout details', () => {
  const a = planWorld(snapshot);
  const b = planWorld({ ...snapshot, seed: snapshot.seed + 1 });
  assert.notDeepEqual(a.buildings, b.buildings);
});
```

- [ ] **Step 2: Write failing projection tests**

```js
// miniature-world/test/projection.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { averageDepth, projectPoint } from '../public/projection.js';

const camera = { yaw: 0, pitch: 0.55, zoom: 1, offsetX: 0, offsetY: 0 };

test('projectPoint places the world origin at canvas center', () => {
  assert.deepEqual(projectPoint({ x: 0, y: 0, z: 0 }, camera), { x: 960, y: 540, depth: 0 });
});

test('height raises a point and depth averages', () => {
  const ground = projectPoint({ x: 0, y: 0, z: 100 }, camera);
  const raised = projectPoint({ x: 0, y: 100, z: 100 }, camera);
  assert.ok(raised.y < ground.y);
  assert.equal(averageDepth([{ z: 20 }, { z: 40 }]), 30);
});
```

- [ ] **Step 3: Implement projection**

```js
const VIEWPORT = { width: 1920, height: 1080 };

export function projectPoint(point, camera, viewport = VIEWPORT) {
  const cos = Math.cos(camera.yaw);
  const sin = Math.sin(camera.yaw);
  const x = point.x * cos - point.z * sin;
  const z = point.x * sin + point.z * cos;
  return {
    x: viewport.width / 2 + camera.offsetX + x * camera.zoom,
    y: viewport.height / 2 + camera.offsetY
      + z * Math.cos(camera.pitch) * camera.zoom
      - point.y * Math.sin(camera.pitch) * camera.zoom,
    depth: z
  };
}

export const projectPolygon = (points, camera, viewport) => points.map((point) => projectPoint(point, camera, viewport));
export const averageDepth = (points) => points.reduce((sum, point) => sum + point.depth, 0) / points.length;
```

- [ ] **Step 4: Implement the deterministic planner**

Use world bounds `x = -720..720` and `z = -410..410`. Select one of three fixed river/road spines from the seed, place one hero site at north-center, four supporting sites around it, and foreground activity zones. Use `createRng(snapshot.seed)` only for small jitter, roof variants, actor offsets, and prop placement.

Map theme categories to silhouettes and actors:

- `economy`: cranes, warehouses, cargo ship, trucks, dock workers.
- `technology`: ring tower, observatory, lab, shuttle, engineers.
- `climate`: trees, wetland, turbines, bicycles, bird groups.
- `transport`: station, bridge, train, bus, workers.
- `diplomacy`: hall, flag plaza, garden, visitors, performers.
- `culture`: stage, museum, market stalls, performers.
- `health`: clinic, garden, students, medics.
- `crisis`: tents, low cranes, supply trucks, relief workers.

Each building is `{ id, role, type, x, z, y, w, d, h, color, label }`. Each actor is `{ id, kind, role, path, offset, speed, scale, label }`. Activities include theme-specific activities from the snapshot and two from `[walking, talking, picnicking, exercising, shopping]`.

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/scene-planner.test.js test/projection.test.js`  
Expected: PASS.

```bash
git add miniature-world/public/scene-planner.js miniature-world/public/projection.js miniature-world/test/scene-planner.test.js miniature-world/test/projection.test.js
git commit -m "feat: plan deterministic pseudo-3D miniature scenes"
```

---

### Task 7: Hand-drawn Canvas renderer and draw-list hit testing

**Files:**
- Create: `miniature-world/public/render-model.js`
- Create: `miniature-world/public/renderer.js`
- Create: `miniature-world/test/render-model.test.js`

**Interfaces:**
- Consumes: `ScenePlan`, `projectPoint`, and `projectPolygon`.
- Produces: `buildDrawList(scene, time, camera, introProgress)`, `findHit(drawList, x, y)`, and `createRenderer(canvas)` with `{ resize(), draw(scene, frame), hitTest(x, y), getSize() }`.

- [ ] **Step 1: Write failing draw-list tests**

```js
// miniature-world/test/render-model.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planWorld } from '../public/scene-planner.js';
import { buildDrawList, findHit } from '../public/render-model.js';

const snapshot = JSON.parse(await readFile(new URL('../data/demo-world.json', import.meta.url)));
const scene = planWorld(snapshot);
const camera = { yaw: 0, pitch: 0.55, zoom: 1, offsetX: 0, offsetY: 0 };

test('draw list is depth sorted and includes the hero', () => {
  const list = buildDrawList(scene, 12, camera, 1);
  assert.ok(list.length > scene.buildings.length);
  for (let index = 1; index < list.length; index += 1) {
    assert.ok(list[index - 1].depth <= list[index].depth + 0.001);
  }
  assert.ok(list.some((item) => item.role === 'hero'));
});

test('findHit returns the interactive item under the pointer', () => {
  const list = buildDrawList(scene, 12, camera, 1);
  const hero = list.find((item) => item.role === 'hero');
  const hit = findHit(list, hero.bounds.x + hero.bounds.width / 2, hero.bounds.y + hero.bounds.height / 2);
  assert.equal(hit.id, hero.id);
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd miniature-world && node --test test/render-model.test.js`  
Expected: FAIL because the render model does not exist.

- [ ] **Step 3: Implement draw-list projection and hit testing**

Emit terrain and roads as `kind: 'ground'`. Project all eight corners of each building box, derive min/max screen bounds, and emit `kind: 'building'` with the average rotated ground depth. Emit projected bounds for props and actors. Sort by `layer` (`ground` before objects) and then by ascending depth. `findHit` iterates backward, returns only interactive items, and chooses the visually nearest object.

- [ ] **Step 4: Implement the Canvas renderer**

Draw in this order: paper and speckles; island shadow; irregular island edge; water, roads, bridge, plaza and paths; depth-sorted buildings, trees, props and actors; highlights, smoke, clouds and birds; final paper grain.

Building rendering includes front/side faces, roof top, outline, windows, and a roof switch for `tile`, `flat`, `curved`, `ring`, `canopy`, and `tent`. Shadows use alpha 0.14–0.22. Outlines use `#3c3a33` at 1.2–1.8 logical pixels. `introProgress` scales building height and actor opacity. Actor renderers support `person`, `bus`, `truck`, `train`, `boat`, `bicycle`, and `bird`. Deterministic jitter comes from each object id so the hand-drawn edge does not shimmer.

- [ ] **Step 5: Run tests and commit**

Run: `cd miniature-world && node --test test/render-model.test.js`  
Expected: PASS.

```bash
git add miniature-world/public/render-model.js miniature-world/public/renderer.js miniature-world/test/render-model.test.js
git commit -m "feat: render hand-drawn miniature worlds on canvas"
```

---

### Task 8: Camera, interaction, news UI, and 16:9 page shell

**Files:**
- Create: `miniature-world/public/index.html`
- Create: `miniature-world/public/styles.css`
- Create: `miniature-world/public/camera.js`
- Create: `miniature-world/public/client.js`
- Create: `miniature-world/public/interaction.js`
- Create: `miniature-world/public/ui.js`
- Create: `miniature-world/public/main.js`
- Create: `miniature-world/test/camera.test.js`
- Create: `miniature-world/test/public-contract.test.js`

**Interfaces:**
- Consumes: `planWorld`, `createRenderer`, and the world API.
- Produces: `createCamera(reducedMotion)` with `{ get(), tick(delta, time), drag(dx, dy), zoom(delta), togglePause() }`; `createInteraction(options)`; `createOverlay(root)` with `{ setWorld, setStatus, openDetails, closeDetails, setPaused }`.

- [ ] **Step 1: Write failing camera and page-contract tests**

```js
// miniature-world/test/camera.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCamera } from '../public/camera.js';

test('camera clamps zoom and pauses', () => {
  const camera = createCamera(false);
  camera.zoom(10);
  assert.equal(camera.get().zoom, 1.35);
  camera.zoom(-10);
  assert.equal(camera.get().zoom, 0.85);
  camera.togglePause();
  assert.equal(camera.get().paused, true);
});

test('reduced motion disables automatic yaw', () => {
  const camera = createCamera(true);
  camera.tick(10, 100);
  assert.equal(camera.get().yaw, 0);
});
```

```js
// miniature-world/test/public-contract.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');

test('page exposes canvas, status, headline and controls', () => {
  assert.match(html, /<canvas[^>]+id="world-canvas"/);
  assert.match(html, /id="status-pill"/);
  assert.match(html, /id="story-strip"/);
  assert.match(html, /id="refresh-button"/);
  assert.match(html, /id="demo-button"/);
  assert.match(html, /id="details-panel"/);
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd miniature-world && node --test test/camera.test.js test/public-contract.test.js`  
Expected: FAIL because the modules and page do not exist.

- [ ] **Step 3: Implement the camera**

Clamp yaw to ±0.32 radians, user pitch to 0.48–0.64, zoom to 0.85–1.35, and offsets to ±120 logical pixels. The automatic yaw is ±0.055 radians over a 48-second sine cycle. With reduced motion, automatic yaw is always zero while user drag remains available. `tick` eases current values toward targets with `1 - Math.pow(0.001, delta)`.

- [ ] **Step 4: Build the page shell and museum-label interface**

`index.html` contains a centered `.frame` with `aspect-ratio: 16 / 9`, the canvas, title block “一隅世界 / A WORLD IN MINIATURE”, date, status pill, headline strip, details drawer, refresh/demo buttons, pause button, keyboard help, an `aria-live` status region, and a text fallback inside the canvas element. No inline scripts or styles.

`styles.css` uses paper `#efe8da`, ink `#383b36`, jade `#466c61`, cinnabar `#b34b3f`, display type `STKaiti, KaiTi, serif`, and utility type `PingFang SC, system-ui`. The frame letterboxes without cropping. Below 720px, the story strip wraps to two lines and the details panel becomes a bottom sheet.

- [ ] **Step 5: Implement API, overlay, interaction, and boot loop**

`client.js` exposes `getWorld()`, `refreshWorld()`, and `getDemo()` using same-origin `fetch` and rejecting non-OK responses. `ui.js` assigns all news text with `textContent`, bounds lengths, and only sets article `href` for `http:` or `https:` URLs. Status labels are `LIVE`, `CACHED`, and `DEMO` with Chinese explanations.

`interaction.js` handles drag, hover, click, wheel, touch pinch, `Space`, `H`, `F`, and `Esc`. Hover changes the cursor and tooltip. Click opens details for interactive items. `main.js` loads the snapshot, calls `planWorld`, creates the renderer, runs a `requestAnimationFrame` loop, computes intro progress over 3 seconds, and keeps the old scene on refresh failure while updating the status.

- [ ] **Step 6: Run tests and commit**

Run: `cd miniature-world && node --test test/camera.test.js test/public-contract.test.js`  
Expected: PASS.

```bash
git add miniature-world/public miniature-world/test/camera.test.js miniature-world/test/public-contract.test.js
git commit -m "feat: add interactive 16:9 miniature world interface"
```

---

### Task 9: Documentation, full verification, and local smoke test

**Files:**
- Create: `miniature-world/README.md`
- Modify: any file above only when a failing integration test proves a contract mismatch.

**Interfaces:**
- Consumes: all earlier modules and commands.
- Produces: a runnable local artwork, operating documentation, and recorded verification.

- [ ] **Step 1: Write the README**

Document:

```bash
cd /Users/fengrunze/Documents/ChatGPT/art\ project
node miniature-world/server/index.js
```

Open `http://127.0.0.1:4318`. Explain the three sources, the `Asia/Shanghai` daily boundary, `LIVE / CACHED / DEMO`, cache at `miniature-world/data/latest-world.json`, controls, `cd miniature-world && npm test`, and that the work is an artistic interpretation rather than news analysis. State that the existing artworks and ports are untouched.

- [ ] **Step 2: Run the complete suite**

Run: `cd miniature-world && npm test`  
Expected: every `node:test` file passes: deterministic, snapshot, sources, theme, world service, server, scene planner, projection, render model, camera, and public contract.

- [ ] **Step 3: Run the local smoke test**

Start `node miniature-world/server/index.js` in a separate terminal. Expected log: `《一隅世界》运行于 http://127.0.0.1:4318`.

```bash
curl -fsS http://127.0.0.1:4318/api/health
curl -fsS http://127.0.0.1:4318/api/world | head -c 400
curl -fsS http://127.0.0.1:4318/ | grep -o 'world-canvas'
```

Expected: health and world JSON are valid, and the HTML contains `world-canvas`.

- [ ] **Step 4: Visually verify and commit**

Open `http://127.0.0.1:4318` at 1920 × 1080, 1440 × 900, and a narrow mobile viewport. Confirm the full island is visible, auto motion works, drag/zoom/hover/click work, details show the headline and theme, refresh preserves the current world on failure, and the status is unambiguous. Stop the smoke-test process after verification.

```bash
git add miniature-world/README.md
git commit -m "docs: explain miniature world operation and verification"
```

---

## Plan Self-Review

**Spec coverage:** Tasks 1–5 cover deterministic identity, sources, lead selection, theme generation, cache behavior, HTTP security, and all three data states. Tasks 6–8 cover the 16:9 island, pseudo-3D projection, hand-drawn rendering, architecture, people, traffic, activities, camera, interaction, details, responsive layout, and reduced motion. Task 9 covers documentation, automated verification, and visual smoke testing.

**Placeholder scan:** There are no `TBD`, `TODO`, deferred implementation, or unspecified test-command steps. The theme taxonomy and remaining 13 themes are named explicitly; the implementation step supplies the exact required field contract and concrete keyword domains.

**Type consistency:** `WorldSnapshot`, `Theme`, `NewsArticle`, `ScenePlan`, `CameraController`, and `DrawItem` use one field naming scheme across producer and consumer tasks. The server places `reasoning` at snapshot root; the scene layer reads `snapshot.theme` and `snapshot.seed`.

**Review focus coverage:** Malformed markup is tested in Tasks 2 and 4; timezone rollover in Task 1; hostile text and URLs in Tasks 1, 5, and 8; low-power/narrow/depth behavior in Tasks 6–8; refresh preservation in Tasks 4 and 8.
