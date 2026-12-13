# Lantern / Symphony Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Edition 02 as a two-perspective Sino-German work combining Lingnan folk painting with Shunde fish lanterns and an original Web Audio symphonic visual composition.

**Architecture:** A new `edition-02-lantern-symphony` application mounts two independent renderers and APIs under `/lantern/` and `/score/`, coordinated by a shared 16:9 perspective shell. Each renderer has its own live news pipeline, deterministic art generator, source evidence, and dissolve system; the suite exposes both Edition 01 and Edition 02 as active lenses.

**Tech Stack:** Node.js 20+, native `node:http`, native `node:test`, HTML/CSS/ES modules, Canvas 2D, Web Audio API, RSS and HTML news sources.

**Spec:** `docs/superpowers/specs/2026-12-13-mirror-city-edition-02-lantern-symphony-design.md`

## Global Constraints

- Edition title: `Lantern / Symphony`.
- Toggle labels: `CHINA → GERMANY` and `GERMANY → CHINA`.
- Chinese view title: `Lantern Mirror`.
- German view title: `Score Mirror`.
- Chinese view art: Lingnan folk painting with Shunde fish lanterns.
- German view art: original German classical symphonic language and synchronized sound.
- Chinese UI source label: `Source text · Chinese`.
- German UI source label: `Source text · German`.
- Interface language is English; source titles and summaries remain in their original language.
- Audio is muted by default and no `AudioContext` may be created before a user gesture.
- Edition 02 local port: `4319`.
- Edition 01 remains active and unchanged.
- Suite state becomes `2 ACTIVE · 8 COMING SOON`.
- Do not use copyrighted recordings or identifiable existing compositions.
- Do not reproduce a specific historical painting or artist signature.
- Preserve all existing Fog, Voice Trace, Edition 01, and legacy drip code.

## Review Focus

- German RSS must decode `ä`, `ö`, `ü`, `ß`, punctuation entities, and CDATA without corrupting source titles.
- Audio must not instantiate `AudioContext` until the viewer presses `SOUND ON` or another explicit sound gesture.
- Switching from `GERMANY → CHINA` to `CHINA → GERMANY` must fade the German audio, not leave it playing invisibly.
- If one side has no fresh report, the other perspective and the shell must remain operational.
- Ripple dissolution and orchestral dissolution must have bounded reduced-motion behaviour that does not freeze the page.

---

### Task 1: Build Both Live News Pipelines and Snapshot Contracts

**Files:**
- Create: `mirror-city/editions/edition-02-lantern-symphony/package.json`
- Create: `mirror-city/editions/edition-02-lantern-symphony/server/profiles.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/server/relevance.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/server/sources.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/server/theme-engine.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/server/snapshot.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/server/world-service.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/data/demo-cn-de.json`
- Create: `mirror-city/editions/edition-02-lantern-symphony/data/demo-de-cn.json`
- Create: `mirror-city/editions/edition-02-lantern-symphony/test/news-pipeline.test.js`

**Interfaces:**
- Consumes: `extractArticlesFromHtml`, `fetchNewsSource`, and `collectNews` from `miniature-world/server/news-sources.js`; `collectUsNews` as the generic RSS collector from `mirror-city/editions/edition-02/server/sources.js`.
- Produces: `isGermanyRelatedArticle(article)`, `isChinaRelatedArticleDe(article)`, `collectChinaGermanyNews(options)`, `collectGermanyChinaNews(options)`, `buildCnDeSnapshot(input)`, `buildDeCnSnapshot(input)`, and `createPerspectiveService(options)`.

- [ ] **Step 1: Write failing relevance and snapshot tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { isGermanyRelatedArticle, isChinaRelatedArticleDe } from '../server/relevance.js';
import { buildCnDeSnapshot, buildDeCnSnapshot } from '../server/theme-engine.js';
import { validateCnDeSnapshot, validateDeCnSnapshot } from '../server/snapshot.js';
import { parseUsNewsFeed } from '../../edition-02/server/sources.js';

const cnArticle = {
  title: '德国联邦议院通过新的工业政策法案',
  summary: '报道关注柏林、德国制造业和欧盟产业竞争。',
  url: 'https://www.news.cn/world/20261213/example/c.html',
  sourceName: '新华网',
  sourceUrl: 'https://www.news.cn/world/',
  publishedAt: '2026-12-13T02:00:00.000Z'
};

const deArticle = {
  title: 'China und die neue Weltordnung',
  summary: 'Peking und Berlin ringen um Handel, Technologie und Sicherheit.',
  url: 'https://www.faz.net/aktuell/politik/china-weltordnung-example.html',
  sourceName: 'Frankfurter Allgemeine Zeitung',
  sourceUrl: 'https://www.faz.net/rss/aktuell/',
  publishedAt: '2026-12-12T20:00:00.000Z'
};

test('relevance filters select the intended country on each side', () => {
  assert.equal(isGermanyRelatedArticle(cnArticle), true);
  assert.equal(isGermanyRelatedArticle({ ...cnArticle, title: '法国农业市场报告', summary: '' }), false);
  assert.equal(isChinaRelatedArticleDe(deArticle), true);
  assert.equal(isChinaRelatedArticleDe({ ...deArticle, title: 'Deutsche Innenpolitik', summary: '' }), false);
});

test('both snapshot builders produce valid live contracts', () => {
  const now = new Date('2026-12-13T04:00:00.000Z');
  const cnDe = buildCnDeSnapshot({ articles: [cnArticle], day: '2026-12-13', now, errors: [] });
  const deCn = buildDeCnSnapshot({ articles: [deArticle], day: '2026-12-13', now, errors: [] });
  assert.equal(validateCnDeSnapshot(cnDe).ok, true);
  assert.equal(validateDeCnSnapshot(deCn).ok, true);
  assert.equal(cnDe.sourceLanguage, 'zh-CN');
  assert.equal(deCn.sourceLanguage, 'de-DE');
});

test('German RSS keeps umlauts and decodes headline entities', () => {
  const xml = `<rss><channel><item><title>China&#x27;s Technologiepolitik und die Bev&#246;lkerung</title><link>https://example.de/china</link><description>Peking &amp; Berlin</description><pubDate>Sat, 12 Dec 2026 20:00:00 GMT</pubDate><source url="https://example.de">Beispiel Zeitung</source></item></channel></rss>`;
  const [article] = parseUsNewsFeed(xml, 'https://example.de/', 'German source');
  assert.equal(article.title, "China's Technologiepolitik und die Bevölkerung");
  assert.equal(article.summary, 'Peking & Berlin');
  assert.equal(article.sourceName, 'Beispiel Zeitung');
});
```

- [ ] **Step 2: Run the tests and verify they fail**

Run: `node --test mirror-city/editions/edition-02-lantern-symphony/test/news-pipeline.test.js`

Expected: FAIL because the new server modules do not exist.

- [ ] **Step 3: Add the perspective profiles**

Create `server/profiles.js`:

```js
export const CN_DE_PROFILE = Object.freeze({
  id: 'mirror-city-lantern-cn-de-v1',
  version: 1,
  edition: 'edition-02',
  perspective: 'cn-de',
  lens: 'Chinese mainstream media',
  subject: 'Germany',
  sourceLanguage: 'zh-CN',
  uiLanguage: 'en',
  visualStyle: 'lingnan-fish-lantern',
  dissolveStyle: 'water-ripple',
  renderMode: 'flat-2d'
});

export const DE_CN_PROFILE = Object.freeze({
  id: 'mirror-city-score-de-cn-v1',
  version: 1,
  edition: 'edition-02',
  perspective: 'de-cn',
  lens: 'German mainstream media',
  subject: 'China',
  sourceLanguage: 'de-DE',
  uiLanguage: 'en',
  visualStyle: 'symphonic-score-city',
  dissolveStyle: 'orchestral-tutti',
  renderMode: 'audio-visual-2d'
});
```

- [ ] **Step 4: Add deterministic country relevance scoring**

Create `server/relevance.js`:

```js
const GERMANY_TERMS = ['德国', '德方', '柏林', '联邦政府', '总理', '默茨', '朔尔茨', '大众', '宝马', '西门子', '欧盟', '德国工业'];
const CHINA_TERMS_DE = ['china', 'chinesisch', 'chinesen', 'peking', 'beijing', 'taiwan', 'hongkong', 'xi jinping', 'volksrepublik'];

const normalize = (value) => String(value || '').toLowerCase();
const hitCount = (text, terms) => terms.filter((term) => text.includes(term.toLowerCase())).length;

export function germanyRelevance(article) {
  const title = normalize(article?.title);
  const summary = normalize(article?.summary);
  return hitCount(title, GERMANY_TERMS) * 8 + hitCount(summary, GERMANY_TERMS) * 2;
}

export function chinaRelevanceDe(article) {
  const title = normalize(article?.title);
  const summary = normalize(article?.summary);
  return hitCount(title, CHINA_TERMS_DE) * 8 + hitCount(summary, CHINA_TERMS_DE) * 2;
}

export const isGermanyRelatedArticle = (article) => germanyRelevance(article) > 0;
export const isChinaRelatedArticleDe = (article) => chinaRelevanceDe(article) > 0;
```

- [ ] **Step 5: Add both live source collectors with fallback search**

Create `server/sources.js`:

```js
import { collectNews } from '../../../../miniature-world/server/news-sources.js';
import { collectUsNews as collectRssNews } from '../../../edition-02/server/sources.js';
import { germanyRelevance, chinaRelevanceDe } from './relevance.js';

export const CN_DE_SOURCES = [
  { name: '新华网', url: 'https://www.news.cn/world/' },
  { name: '央视网', url: 'https://news.cctv.com/world/' },
  { name: '中国日报', url: 'https://world.chinadaily.com.cn/' }
];

const CN_FALLBACK_QUERY = '(德国 OR 德方 OR 柏林) (site:news.cn OR site:cctv.com OR site:chinadaily.com.cn) when:3d';
const DE_FALLBACK_QUERY = '(China OR Peking OR chinesisch) (site:faz.net OR site:dw.com OR site:deutschlandfunk.de OR site:tagesschau.de OR site:spiegel.de OR site:zeit.de OR site:sueddeutsche.de) when:3d';

export const DE_CN_SOURCES = [
  { name: 'Frankfurter Allgemeine Zeitung', url: 'https://www.faz.net/rss/aktuell/' },
  { name: 'Deutsche Welle', url: 'https://rss.dw.com/rdf/rss-de-all' },
  { name: 'Deutschlandfunk', url: 'https://www.deutschlandfunk.de/nachrichten-100.rss' },
  { name: 'Tagesschau', url: 'https://www.tagesschau.de/xml/rss2/' },
  { name: 'Spiegel', url: 'https://www.spiegel.de/schlagzeilen/index.rss' },
  {
    name: 'German headline search',
    url: `https://news.google.com/rss/search?q=${encodeURIComponent(DE_FALLBACK_QUERY)}&hl=de&gl=DE&ceid=DE:de`,
    discovery: true
  }
];

const byRelevance = (score) => (a, b) => score(b) - score(a) || b.position - a.position;

export async function collectChinaGermanyNews(options = {}) {
  const result = await collectNews({ ...options, sources: options.sources || CN_DE_SOURCES });
  const articles = result.articles.filter((article) => germanyRelevance(article) > 0).sort(byRelevance(germanyRelevance));
  if (articles.length) return { articles, errors: result.errors };
  const fallbackUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(CN_FALLBACK_QUERY)}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`;
  const fallback = await collectRssNews({ ...options, sources: [{ name: 'Chinese headline search', url: fallbackUrl }] });
  return { articles: fallback.articles.filter((article) => germanyRelevance(article) > 0), errors: [...result.errors, ...fallback.errors] };
}

export async function collectGermanyChinaNews(options = {}) {
  const result = await collectRssNews({ ...options, sources: options.sources || DE_CN_SOURCES });
  return { ...result, articles: result.articles.filter((article) => chinaRelevanceDe(article) > 0).sort(byRelevance(chinaRelevanceDe)) };
}
```

- [ ] **Step 6: Add theme mappers and snapshot builders**

Create `server/theme-engine.js` with deterministic structural mapping:

```js
import { hashString } from '../../../shared/deterministic.js';
import { CN_DE_PROFILE, DE_CN_PROFILE } from './profiles.js';
import { germanyRelevance, chinaRelevanceDe } from './relevance.js';

const CN_DE_THEMES = [
  { id: 'politics', label: 'Federal Politics', keywords: ['德国政府', '联邦议院', '总理', '选举', '政党', '柏林'], palette: ['#9f2f24', '#d79a34', '#176a5b', '#203f58', '#f1d9a5'], motif: 'civic-fish' },
  { id: 'industry', label: 'Industry & Trade', keywords: ['德国工业', '大众', '宝马', '西门子', '贸易', '关税', '汽车'], palette: ['#b53a27', '#d28a2f', '#2c6d61', '#163e5b', '#f2d08d'], motif: 'procession-fish' },
  { id: 'society', label: 'Society & Cities', keywords: ['住房', '教育', '移民', '就业', '社会', '城市'], palette: ['#a52d34', '#c47c32', '#39756b', '#3d506b', '#f3dfb8'], motif: 'market-fish' },
  { id: 'climate', label: 'Climate & Environment', keywords: ['气候', '能源', '环保', '洪水', '可再生'], palette: ['#25685f', '#6d8d5a', '#cf7e2d', '#b23d2d', '#eadcb9'], motif: 'river-fish' },
  { id: 'culture', label: 'Culture & Education', keywords: ['文化', '音乐', '大学', '教育', '博物馆'], palette: ['#a32b3b', '#dd9b31', '#286e67', '#344d72', '#f0d8ad'], motif: 'festival-fish' }
];

const DE_CN_THEMES = [
  { id: 'politics', label: 'Politics & Security', keywords: ['Peking', 'China', 'Taiwan', 'Hongkong', 'Xi Jinping', 'Sicherheit'], key: 'D', mode: 'minor', tempo: 72, instrumentFocus: ['strings', 'brass'] },
  { id: 'economy', label: 'Economy & Trade', keywords: ['Handel', 'Wirtschaft', 'Export', 'Zoll', 'Technologie', 'China'], key: 'G', mode: 'major', tempo: 96, instrumentFocus: ['strings', 'woodwinds'] },
  { id: 'technology', label: 'Technology & Industry', keywords: ['Technologie', 'Chip', 'KI', 'Industrie', 'Elektroauto'], key: 'A', mode: 'dorian', tempo: 108, instrumentFocus: ['woodwinds', 'brass', 'percussion'] },
  { id: 'society', label: 'Society & Daily Life', keywords: ['Bevölkerung', 'Gesellschaft', 'Bildung', 'Arbeit', 'China'], key: 'F', mode: 'major', tempo: 84, instrumentFocus: ['strings', 'woodwinds'] },
  { id: 'climate', label: 'Climate & Environment', keywords: ['Klima', 'Umwelt', 'Energie', 'Wasser', 'Emission'], key: 'E', mode: 'minor', tempo: 66, instrumentFocus: ['strings', 'timpani'] },
  { id: 'culture', label: 'Culture & Media', keywords: ['Kultur', 'Musik', 'Medien', 'Film', 'Sport'], key: 'C', mode: 'major', tempo: 88, instrumentFocus: ['woodwinds', 'strings'] }
];

function pickTheme(article, themes, seed) {
  const text = `${article.title} ${article.summary}`.toLowerCase();
  let best = { theme: themes[seed % themes.length], matches: [], score: 0 };
  for (const theme of themes) {
    const matches = theme.keywords.filter((keyword) => text.includes(keyword.toLowerCase()));
    if (matches.length > best.score) best = { theme, matches, score: matches.length };
  }
  return best;
}

export function buildCnDeSnapshot({ articles, day, now, errors = [] }) {
  const lead = articles.find((article) => germanyRelevance(article) > 0);
  if (!lead) throw new Error('NO_GERMANY_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const theme = pickTheme(lead, CN_DE_THEMES, seed);
  return {
    version: 1,
    ...CN_DE_PROFILE,
    status: 'live',
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || '该报道暂无摘要。', url: lead.url },
    theme: {
      ...theme.theme,
      fishCount: 5 + (seed % 5),
      processionDirection: seed % 2 ? 'upstream' : 'downstream',
      lanternScale: 0.72 + ((seed >>> 4) % 36) / 100
    },
    reasoning: { matchedTerms: theme.matches, score: theme.score },
    seed,
    sourceErrors: errors
  };
}

export function buildDeCnSnapshot({ articles, day, now, errors = [] }) {
  const lead = articles.find((article) => chinaRelevanceDe(article) > 0);
  if (!lead) throw new Error('NO_CHINA_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const theme = pickTheme(lead, DE_CN_THEMES, seed);
  return {
    version: 1,
    ...DE_CN_PROFILE,
    status: 'live',
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || 'Für diesen Beitrag wurde keine Zusammenfassung bereitgestellt.', url: lead.url },
    theme: {
      ...theme.theme,
      meter: seed % 3 === 0 ? '3/4' : '4/4',
      counterpoint: 2 + ((seed >>> 3) % 3),
      dynamic: 0.45 + ((seed >>> 7) % 45) / 100,
      scoreSeed: seed
    },
    reasoning: { matchedTerms: theme.matches, score: theme.score },
    seed,
    sourceErrors: errors
  };
}
```

- [ ] **Step 7: Add strict snapshot validation**

Create `server/snapshot.js`:

```js
const URL_OK = (value) => !value || /^https?:\/\//.test(value);

export function validateCnDeSnapshot(value) {
  const ok = Boolean(value && value.version === 1 && value.edition === 'edition-02' && value.perspective === 'cn-de' && ['live', 'cached', 'demo'].includes(value.status) && value.sourceLanguage === 'zh-CN' && value.visualStyle === 'lingnan-fish-lantern' && value.dissolveStyle === 'water-ripple' && value.article?.title && URL_OK(value.article.url) && value.theme?.palette?.length >= 4 && Number.isInteger(value.seed));
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_CN_DE_SNAPSHOT' };
}

export function validateDeCnSnapshot(value) {
  const ok = Boolean(value && value.version === 1 && value.edition === 'edition-02' && value.perspective === 'de-cn' && ['live', 'cached', 'demo'].includes(value.status) && value.sourceLanguage === 'de-DE' && value.visualStyle === 'symphonic-score-city' && value.dissolveStyle === 'orchestral-tutti' && value.article?.title && URL_OK(value.article.url) && value.theme?.instrumentFocus?.length && Number.isInteger(value.seed));
  return ok ? { ok: true, snapshot: value } : { ok: false, error: 'INVALID_DE_CN_SNAPSHOT' };
}
```

- [ ] **Step 8: Add a generic cached perspective service**

Create `server/world-service.js`:

```js
import { readFileSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const clone = (value) => structuredClone(value);

export function createPerspectiveService({ dataDir, demoUrl, profile, collect, build, validate, now = () => new Date() }) {
  const directory = typeof dataDir === 'string' ? resolve(dataDir) : fileURLToPath(dataDir);
  const cachePath = join(directory, 'latest-world.json');
  const demo = JSON.parse(readFileSync(demoUrl, 'utf8'));
  let current = demo;
  let hasCache = false;
  let lastError = null;

  async function init() {
    await mkdir(directory, { recursive: true });
    try {
      const parsed = JSON.parse(await readFile(cachePath, 'utf8'));
      if (validate(parsed).ok && parsed.profileVersion === profile.id) {
        current = parsed;
        hasCache = true;
      }
    } catch {}
  }

  async function refresh() {
    try {
      const { articles, errors } = await collect();
      const snapshot = build({ articles, errors, day: now().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }), now: now() });
      if (!validate(snapshot).ok) throw new Error('INVALID_SNAPSHOT');
      current = snapshot;
      await writeFile(`${cachePath}.tmp`, JSON.stringify({ ...snapshot, profileVersion: profile.id }, null, 2));
      await rename(`${cachePath}.tmp`, cachePath);
      hasCache = true;
      lastError = null;
    } catch (error) {
      lastError = error.message;
      if (current.status !== 'demo') current = { ...current, status: 'cached' };
    }
    return clone(current);
  }

  return {
    init,
    refresh,
    getCurrent: ({ demo: showDemo = false } = {}) => clone(showDemo ? { ...demo, status: 'demo' } : current),
    getHealth: () => ({ ok: true, hasCache, status: current.status, profileVersion: profile.id, lastError })
  };
}
```

- [ ] **Step 9: Add labelled demo snapshots**

Create `data/demo-cn-de.json`:

```json
{"version":1,"edition":"edition-02","perspective":"cn-de","status":"demo","day":"2026-12-13","lens":"Chinese mainstream media","subject":"Germany","sourceLanguage":"zh-CN","uiLanguage":"en","visualStyle":"lingnan-fish-lantern","dissolveStyle":"water-ripple","renderMode":"flat-2d","source":{"name":"Lantern Mirror demonstration","url":"","publishedAt":null},"article":{"title":"演示：中国报道中的德国印象","summary":"当前没有可用的德国相关中国报道，显示明确标记的演示画面。","url":""},"theme":{"id":"industry","label":"Industry & Trade","keywords":["德国","工业"],"palette":["#9f2f24","#d79a34","#176a5b","#203f58","#f1d9a5"],"motif":"procession-fish","fishCount":7,"processionDirection":"downstream","lanternScale":0.9},"reasoning":{"matchedTerms":[],"score":0},"seed":8844222}
```

Create `data/demo-de-cn.json`:

```json
{"version":1,"edition":"edition-02","perspective":"de-cn","status":"demo","day":"2026-12-13","lens":"German mainstream media","subject":"China","sourceLanguage":"de-DE","uiLanguage":"en","visualStyle":"symphonic-score-city","dissolveStyle":"orchestral-tutti","renderMode":"audio-visual-2d","source":{"name":"Score Mirror demonstration","url":"","publishedAt":null},"article":{"title":"Demonstration: China im deutschen Blick","summary":"Für diesen Tag liegt kein nutzbarer China-Bericht vor. Die Szene ist als Demonstration markiert.","url":""},"theme":{"id":"technology","label":"Technology & Industry","keywords":["China","Technologie"],"key":"A","mode":"dorian","tempo":108,"meter":"4/4","instrumentFocus":["woodwinds","brass","percussion"],"counterpoint":3,"dynamic":0.72,"scoreSeed":8844223},"reasoning":{"matchedTerms":[],"score":0},"seed":8844223}
```

- [ ] **Step 10: Run pipeline tests and real source checks**

Run: `node --test mirror-city/editions/edition-02-lantern-symphony/test/news-pipeline.test.js`

Expected: PASS.

Then run a real collector script with `require_escalated` network access, verifying at least one Germany-related Chinese article and one China-related German article are returned without parsing exceptions.

- [ ] **Step 11: Commit**

```bash
git add mirror-city/editions/edition-02-lantern-symphony
git commit -m "feat: add Sino-German live news pipelines"
```

---

### Task 2: Build the Lingnan Fish-Lantern Scene and Canvas

**Files:**
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/lantern/planner.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/lantern/renderer.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/lantern/main.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/lantern/index.html`
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/lantern/styles.css`
- Create: `mirror-city/editions/edition-02-lantern-symphony/test/fish-lantern.test.js`

**Interfaces:**
- Consumes: a valid `cn-de` snapshot with `seed`, `theme.fishCount`, `theme.palette`, `theme.motif`, and article keywords.
- Produces: `planFishLanternScene(snapshot)` and `drawFishLanternScene(context, scene, frame)`.

- [ ] **Step 1: Write failing planner tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { planFishLanternScene } from '../public/lantern/planner.js';

const snapshot = {
  seed: 12345,
  theme: { id: 'industry', fishCount: 7, palette: ['#9f2f24', '#d79a34', '#176a5b', '#203f58', '#f1d9a5'], motif: 'procession-fish' },
  article: { title: '德国工业与贸易政策', summary: '柏林和德国制造业' },
  reasoning: { matchedTerms: ['德国', '工业'] }
};

test('fish-lantern scene is deterministic and keyword-shaped', () => {
  const a = planFishLanternScene(snapshot);
  const b = planFishLanternScene(snapshot);
  assert.deepEqual(a, b);
  assert.equal(a.fish.length, 7);
  assert.ok(a.fish.every((fish) => fish.scales > 0 && fish.fins > 0));
  assert.ok(a.procession.path.length >= 5);
  assert.ok(a.bridges.length >= 2);
});

test('different reports create different lantern choreography', () => {
  const a = planFishLanternScene(snapshot);
  const b = planFishLanternScene({ ...snapshot, seed: 98765 });
  assert.notDeepEqual(a.fish, b.fish);
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `node --test mirror-city/editions/edition-02-lantern-symphony/test/fish-lantern.test.js`

Expected: FAIL because `planner.js` does not exist.

- [ ] **Step 3: Implement the deterministic planner**

Create `planner.js` exporting `planFishLanternScene`. It must use `hashString` and `createRng` from `mirror-city/shared/deterministic.js`, and return:

```js
{
  seed,
  palette: snapshot.theme.palette,
  fish: [{ id, x, y, size, angle, speed, scales, fins, color, glow, lane }],
  procession: { path: [{ x, y }], direction, crowdDensity },
  bridges: [{ x, y, width, height }],
  pavilions: [{ x, y, width, height, roof }],
  boats: [{ x, y, width, direction }],
  lanternPosts: [{ x, y, height }],
  decorativeMarks: [{ x, y, type, rotation }]
}
```

Fish bodies must be arranged in a river-driven procession rather than a random grid. The main fish uses the theme accent colour; the remaining fish use palette variations. `theme.fishCount` controls exact count.

- [ ] **Step 4: Implement the Lingnan folk-painting renderer**

Create `renderer.js` with `drawFishLanternScene(context, scene, frame)`. The renderer uses flat mineral colour fields, bold dark outlines, ornamental borders, water reflections, bridge silhouettes, procession crowds, and bamboo-framed translucent fish lanterns. Each fish is drawn with:

- a curved body path;
- bamboo rib arcs;
- translucent paper fill;
- scale rows;
- coloured fins;
- an illuminated eye and lantern tassel;
- a glow halo rendered before the outline.

No photographic assets or external images are used. The function must be deterministic for the same scene and animation time.

- [ ] **Step 5: Add the Chinese view page and source evidence**

Create `index.html` with:

- 16:9 Canvas;
- title `LANTERN MIRROR`;
- chips `Lens: Chinese mainstream media` and `Subject: Germany`;
- `Source text · Chinese` label;
- source title/summary panel;
- `DISSOLVE & REINTERPRET` button;
- `PAUSE`, `HIDE INTERFACE`, and source-link controls;
- relative `./main.js` and `./styles.css` URLs.

`main.js` fetches `./api/world`, `./api/refresh?demo=1`, and `./api/refresh`, maps the snapshot to the planner, and animates with `requestAnimationFrame`.

- [ ] **Step 6: Run fish-lantern and public-contract tests**

Run: `node --test mirror-city/editions/edition-02-lantern-symphony/test/fish-lantern.test.js`

Expected: PASS.

Also assert in the same test file that the HTML contains the Chinese source label, `LANTERN MIRROR`, the dissolve control, and relative asset URLs.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/editions/edition-02-lantern-symphony/public/lantern \
  mirror-city/editions/edition-02-lantern-symphony/test/fish-lantern.test.js
git commit -m "feat: add Lingnan fish-lantern city"
```

---

### Task 3: Add the Water-Ripple Dissolve

**Files:**
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/lantern/ripple.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/test/ripple.test.js`
- Modify: `mirror-city/editions/edition-02-lantern-symphony/public/lantern/main.js`

**Interfaces:**
- Consumes: `seed`, Canvas snapshot, and dissolve progress.
- Produces: `createRippleState(seed, width, height)`, `sampleRippleState(state, progress, { reducedMotion })`, and `drawRippleDissolve(context, state, sample, sourceCanvas)`.

- [ ] **Step 1: Write failing ripple tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRippleState, sampleRippleState } from '../public/lantern/ripple.js';

test('ripples expand and fully release the image', () => {
  const state = createRippleState(42, 1920, 1080);
  assert.ok(state.impacts.length >= 3);
  const early = sampleRippleState(state, 0.18);
  const late = sampleRippleState(state, 0.94);
  assert.ok(early.rings.length > 0);
  assert.ok(early.refraction > 0);
  assert.ok(late.coverOpacity >= 0.95);
});

test('reduced motion uses a wet fade without large wave displacement', () => {
  const state = createRippleState(42, 1920, 1080);
  const sample = sampleRippleState(state, 0.5, { reducedMotion: true });
  assert.equal(sample.displacement, 0);
  assert.ok(sample.wetFade > 0);
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `node --test mirror-city/editions/edition-02-lantern-symphony/test/ripple.test.js`

Expected: FAIL because `ripple.js` does not exist.

- [ ] **Step 3: Implement ripple state and sampling**

`createRippleState` returns deterministic impacts with `x`, `y`, `delay`, `speed`, `strength`, and `wavelength`. `sampleRippleState` returns:

```js
{
  phase: 'impact' | 'spread' | 'wash' | 'cover',
  rings: [{ x, y, radius, width, alpha }],
  wetSpots: [{ x, y, radius, alpha }],
  displacement,
  refraction,
  wetFade,
  coverOpacity
}
```

The ripple field must use at least three impact centers and form overlapping ellipses. Reduced motion sets `displacement: 0`.

- [ ] **Step 4: Render the dissolve from a captured frame**

Before dissolution, copy the current Canvas into an offscreen canvas. `drawRippleDissolve` redraws horizontal slices with ripple-driven offsets, overlays translucent wet bands, draws expanding ring highlights, and gradually replaces the source image with pale water colour. Avoid a final full-screen solid block; the final cover must be a network of overlapping wet pools.

- [ ] **Step 5: Integrate the dissolve button**

On `DISSOLVE & REINTERPRET`, start a 4200 ms ripple sequence, disable the button, animate the sampled ripple, then derive a new seed and regenerate the fish-lantern scene from the same report. In reduced motion, use a 900 ms wet fade.

- [ ] **Step 6: Run ripple and lantern tests**

Run: `node --test mirror-city/editions/edition-02-lantern-symphony/test/ripple.test.js mirror-city/editions/edition-02-lantern-symphony/test/fish-lantern.test.js`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/editions/edition-02-lantern-symphony/public/lantern/ripple.js \
  mirror-city/editions/edition-02-lantern-symphony/public/lantern/main.js \
  mirror-city/editions/edition-02-lantern-symphony/test/ripple.test.js
git commit -m "feat: add water-ripple dissolve"
```

---

### Task 4: Build the Symphonic Score Engine and Visual Renderer

**Files:**
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/score/score-engine.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/score/renderer.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/score/main.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/score/index.html`
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/score/styles.css`
- Create: `mirror-city/editions/edition-02-lantern-symphony/test/score-engine.test.js`

**Interfaces:**
- Consumes: a valid `de-cn` snapshot.
- Produces: `buildSymphonicScore(snapshot)` and `drawScoreCity(context, score, frame)`.

- [ ] **Step 1: Write failing score-engine tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSymphonicScore } from '../public/score/score-engine.js';

const snapshot = {
  seed: 24680,
  theme: { id: 'technology', instrumentFocus: ['woodwinds', 'brass', 'percussion'], tempo: 108, key: 'A', mode: 'dorian', meter: '4/4', counterpoint: 3, dynamic: 0.72 },
  article: { title: 'China und die neue Technologiepolitik', summary: 'Peking, Chiphersteller und Handel' },
  reasoning: { matchedTerms: ['China', 'Technologie'] }
};

test('score generation is deterministic and includes all four families', () => {
  const a = buildSymphonicScore(snapshot);
  const b = buildSymphonicScore(snapshot);
  assert.deepEqual(a, b);
  assert.deepEqual(Object.keys(a.families).sort(), ['brass', 'percussion', 'strings', 'woodwinds']);
  assert.ok(a.notes.length >= 24);
  assert.equal(a.tempo, 108);
});

test('the lead theme changes instrument prominence', () => {
  const score = buildSymphonicScore(snapshot);
  assert.ok(score.families.woodwinds.gain > score.families.strings.gain);
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `node --test mirror-city/editions/edition-02-lantern-symphony/test/score-engine.test.js`

Expected: FAIL because `score-engine.js` does not exist.

- [ ] **Step 3: Implement a deterministic original motif composer**

Create `score-engine.js`. It must generate notes procedurally, not copy a melody. Return:

```js
{
  seed,
  key,
  mode,
  tempo,
  meter,
  bars: 8,
  families: {
    strings: { color, gain, register, articulation },
    woodwinds: { color, gain, register, articulation },
    brass: { color, gain, register, articulation },
    percussion: { color, gain, register, articulation }
  },
  notes: [{ bar, beat, duration, midi, family, velocity, articulation }],
  events: [{ bar, beat, type, family, intensity }]
}
```

Modal intervals, note selection, and rhythm come from a seeded random sequence plus article-theme values. Instrument-focus entries receive a gain multiplier. Percussion notes use a separate `drum` field instead of audible pitch.

- [ ] **Step 4: Implement the score-city renderer**

Create `renderer.js` with `drawScoreCity(context, score, frame)`. It renders:

- a staff-paper field with faint bar lines;
- city blocks whose heights follow harmonic density;
- strings as long flowing arterial lines;
- woodwinds as small bright note-points;
- brass as large golden building masses;
- percussion as dark rings and structural intersections;
- orchestra labels or abbreviations at the map margins;
- animated playhead highlights synchronized to beat time.

The image must remain legible with sound disabled.

- [ ] **Step 5: Add the German view page and source evidence**

Create `index.html` with:

- 16:9 Canvas;
- title `SCORE MIRROR`;
- chips `Lens: German mainstream media` and `Subject: China`;
- `Source text · German`;
- `SOUND ON` button with `aria-pressed`;
- source title/summary in German;
- `DISSOLVE & REINTERPRET` button;
- `PAUSE`, `HIDE INTERFACE`, fullscreen, and source link.

`main.js` fetches `./api/world`, maps it to `buildSymphonicScore`, and draws the scene. It must capture the Canvas before the orchestral dissolve.

- [ ] **Step 6: Run score-engine and HTML contract tests**

Run: `node --test mirror-city/editions/edition-02-lantern-symphony/test/score-engine.test.js`

Expected: PASS, including assertions that the HTML says `SCORE MIRROR`, `Source text · German`, `SOUND ON`, and `DISSOLVE & REINTERPRET`.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/editions/edition-02-lantern-symphony/public/score \
  mirror-city/editions/edition-02-lantern-symphony/test/score-engine.test.js
git commit -m "feat: add symphonic score city"
```

---

### Task 5: Add Original Web Audio Orchestra and Orchestral Exit

**Files:**
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/score/audio-engine.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/score/orchestral-dissolve.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/test/audio-engine.test.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/test/orchestral-dissolve.test.js`
- Modify: `mirror-city/editions/edition-02-lantern-symphony/public/score/main.js`

**Interfaces:**
- Consumes: a score from `buildSymphonicScore` and an optional injected `AudioContextClass`.
- Produces: `createSymphonyAudio({ AudioContextClass })` with `enable`, `disable`, `playScore`, `stop`, `startExit`, and `isEnabled`; `planOrchestralExit(score)`; `drawOrchestralExit(context, sourceCanvas, plan, progress, reducedMotion)`.

- [ ] **Step 1: Write failing audio lifecycle tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSymphonyAudio } from '../public/score/audio-engine.js';

function fakeAudioContext() {
  const calls = [];
  function FakeAudioContext() {
    calls.push('construct');
    this.currentTime = 0;
    this.destination = {};
    this.state = 'running';
  }
  FakeAudioContext.prototype.resume = async function () { calls.push('resume'); };
  FakeAudioContext.prototype.close = async function () { calls.push('close'); };
  return { FakeAudioContext, calls };
}

test('audio context is not constructed before explicit enable', async () => {
  const { FakeAudioContext, calls } = fakeAudioContext();
  const audio = createSymphonyAudio({ AudioContextClass: FakeAudioContext, createVoice: () => ({ start() {}, stop() {} }) });
  assert.equal(audio.isEnabled(), false);
  assert.deepEqual(calls, []);
  await audio.enable();
  assert.deepEqual(calls, ['construct', 'resume']);
});

test('disable fades and marks audio disabled', async () => {
  const { FakeAudioContext } = fakeAudioContext();
  const audio = createSymphonyAudio({ AudioContextClass: FakeAudioContext, createVoice: () => ({ start() {}, stop() {} }) });
  await audio.enable();
  await audio.disable();
  assert.equal(audio.isEnabled(), false);
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `node --test mirror-city/editions/edition-02-lantern-symphony/test/audio-engine.test.js`

Expected: FAIL because `audio-engine.js` does not exist.

- [ ] **Step 3: Implement the synthesizer without autoplay**

Create `audio-engine.js`:

- Store `AudioContextClass` but do not instantiate it in the factory.
- `enable()` constructs the context, calls `resume()`, and sets enabled state.
- `playScore(score)` schedules grouped instrument voices with `OscillatorNode`, `BiquadFilterNode`, and `GainNode` envelopes; percussion uses filtered noise buffers.
- Strings use slow attack and sustained gain.
- Woodwinds use brighter filters and short legato envelopes.
- Brass use sawtooth timbres, low-pass filters, and firmer attack.
- Percussion uses short noise bursts and low sine impacts.
- `stop()` fades all active gains.
- `disable()` fades, stops voices, and marks audio off.
- If context construction fails, return `{ ok: false, reason: 'AUDIO_UNAVAILABLE' }` and let the visual system continue.

Do not use external audio files.

- [ ] **Step 4: Write failing orchestral-exit tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { planOrchestralExit } from '../public/score/orchestral-dissolve.js';

const score = {
  families: {
    strings: { gain: 0.7 }, woodwinds: { gain: 0.6 },
    brass: { gain: 0.8 }, percussion: { gain: 0.5 }
  },
  events: [{ bar: 1, beat: 1, type: 'entry', family: 'strings', intensity: 0.6 }]
};

test('all orchestral families receive ordered exit cues', () => {
  const plan = planOrchestralExit(score);
  assert.deepEqual(plan.cues.map((cue) => cue.family), ['strings', 'woodwinds', 'brass', 'percussion']);
  assert.ok(plan.cues.every((cue, index) => index === 0 || cue.start > plan.cues[index - 1].start));
  assert.equal(plan.tutti.family, 'tutti');
});
```

- [ ] **Step 5: Implement orchestral exit planning and rendering**

Create `orchestral-dissolve.js`:

- `planOrchestralExit(score)` returns family cues at 0, 850, 1700, and 2550 ms, a tutti chord at 3400 ms, and `duration: 4800`.
- `drawOrchestralExit` dims the captured scene, draws instrument-specific trajectories toward the centre, illuminates the five-line staff, and collapses the score grid inward.
- After the tutti moment, the image fades to staff-paper colour and silence.
- Reduced motion shortens the visual sequence to a 900 ms fade and suppresses rapid travel.

- [ ] **Step 6: Integrate sound control, the German dissolve, and parent messages**

In `score/main.js`:

- `SOUND ON` calls `audio.enable()` and plays the current score.
- `SOUND OFF` calls `audio.disable()`.
- Pause stops both visual time and audio.
- `DISSOLVE & REINTERPRET` calls `audio.startExit(score)`, runs the orchestral exit, then regenerates from the same report.
- Listen for `message` events where `event.data.type === 'perspective'`.
- On `{ value: 'de-cn', active: false }`, call `audio.disable()` or fade to silence without changing the sound preference.
- On `{ value: 'de-cn', active: true }`, update UI state; do not create or resume audio without a user gesture.

- [ ] **Step 7: Run audio, exit, and score tests**

Run: `node --test mirror-city/editions/edition-02-lantern-symphony/test/audio-engine.test.js mirror-city/editions/edition-02-lantern-symphony/test/orchestral-dissolve.test.js mirror-city/editions/edition-02-lantern-symphony/test/score-engine.test.js`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add mirror-city/editions/edition-02-lantern-symphony/public/score/audio-engine.js \
  mirror-city/editions/edition-02-lantern-symphony/public/score/orchestral-dissolve.js \
  mirror-city/editions/edition-02-lantern-symphony/public/score/main.js \
  mirror-city/editions/edition-02-lantern-symphony/test/audio-engine.test.js \
  mirror-city/editions/edition-02-lantern-symphony/test/orchestral-dissolve.test.js
git commit -m "feat: add generative symphonic audio and exit"
```

---

### Task 6: Compose the Combined Edition 02 Application and Shell

**Files:**
- Create: `mirror-city/editions/edition-02-lantern-symphony/server/static-server.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/server/app.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/server/index.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/shell/index.html`
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/shell/styles.css`
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/shell/perspectives.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/public/shell/app.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/test/app.test.js`
- Create: `mirror-city/editions/edition-02-lantern-symphony/test/shell.test.js`

**Interfaces:**
- Consumes: both perspective services, their static directories, and shared modules.
- Produces: `createLanternSymphonyHandler({ mounts, shellDir, sharedDir, health })`, `startLanternSymphonyServer(options)`, and a two-perspective shell.

- [ ] **Step 1: Write failing route and shell tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createLanternSymphonyHandler } from '../server/app.js';
import { normalizePerspective } from '../public/shell/perspectives.js';

const shellDir = await mkdtemp(join(tmpdir(), 'lantern-shell-'));
await writeFile(join(shellDir, 'index.html'), '<h1>LANTERN / SYMPHONY</h1>');

test('mounted perspectives answer independently', async () => {
  const json = (value) => async (req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };
  const server = createServer(createLanternSymphonyHandler({
    mounts: [{ prefix: '/lantern', handler: json({ perspective: 'cn-de' }) }, { prefix: '/score', handler: json({ perspective: 'de-cn' }) }],
    shellDir,
    health: () => ({ cnDe: { status: 'live' }, deCn: { status: 'cached' } })
  }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.deepEqual(await (await fetch(`${base}/lantern/api/world`)).json(), { perspective: 'cn-de' });
    assert.deepEqual(await (await fetch(`${base}/score/api/world`)).json(), { perspective: 'de-cn' });
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

test('a failing score mount does not prevent the lantern mount from answering', async () => {
  const json = (value) => async (req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };
  const server = createServer(createLanternSymphonyHandler({
    mounts: [
      { prefix: '/lantern', handler: json({ perspective: 'cn-de' }) },
      { prefix: '/score', handler: async () => { throw new Error('SCORE_DOWN'); } }
    ],
    shellDir,
    health: () => ({ cnDe: { status: 'live' }, deCn: { status: 'demo' } })
  }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(`${base}/lantern/api/world`)).status, 200);
    assert.equal((await fetch(`${base}/score/api/world`)).status, 502);
    assert.equal((await fetch(`${base}/lantern/api/world`)).status, 200);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

test('perspective normalization is deterministic', () => {
  assert.equal(normalizePerspective('de-cn'), 'de-cn');
  assert.equal(normalizePerspective('cn-de'), 'cn-de');
  assert.equal(normalizePerspective('unknown'), 'cn-de');
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `node --test mirror-city/editions/edition-02-lantern-symphony/test/app.test.js mirror-city/editions/edition-02-lantern-symphony/test/shell.test.js`

Expected: FAIL because the combined server and shell helpers do not exist.

- [ ] **Step 3: Implement a generic static/API handler for each perspective**

Create `server/static-server.js`:

- `handler({ service, publicDir })` serves `/api/world`, `/api/refresh`, `/api/health`, and static files relative to the mounted prefix.
- The CSP includes `frame-ancestors 'self' http://127.0.0.1:4320 https://*.onrender.com`.
- `HEAD` is supported.
- Path traversal is rejected.

- [ ] **Step 4: Implement the combined route handler**

Create `server/app.js` based on the proven Dual Mirror mounting pattern:

- accept `mounts: [{ prefix, handler }]`;
- strip the prefix and preserve the query string while dispatching;
- serve `/shared/*` from the shared deterministic folder;
- serve `/api/health` from the injected health function;
- serve the shell’s own static files;
- return 502 for a failing perspective without affecting later requests.

- [ ] **Step 5: Add the service entry point**

Create `server/index.js`:

- initialize `cnDe` with `CN_DE_PROFILE`, `collectChinaGermanyNews`, `buildCnDeSnapshot`, `validateCnDeSnapshot`, and `data/cn-de/`;
- initialize `deCn` with `DE_CN_PROFILE`, `collectGermanyChinaNews`, `buildDeCnSnapshot`, `validateDeCnSnapshot`, and `data/de-cn/`;
- create handlers for `public/lantern/` and `public/score/`;
- start on `PORT || 4319`;
- refresh both perspectives in parallel after server start.

- [ ] **Step 6: Build the shell**

Create a shell nearly identical in interaction to Dual Mirror, but with:

- identity text `LANTERN / SYMPHONY · SINO-GERMAN MIRROR`;
- buttons `CHINA → GERMANY` and `GERMANY → CHINA`;
- iframes `/lantern/` and `/score/`;
- keyboard shortcuts `1` and `2`;
- query parameter `perspective=cn-de|de-cn`;
- a 700 ms crossfade and reduced-motion override.

When switching, post to both iframes:

```js
frame.contentWindow?.postMessage({ type: 'perspective', value: 'de-cn', active: next === 'de-cn' }, location.origin);
```

- [ ] **Step 7: Run combined route and shell tests**

Run: `node --test mirror-city/editions/edition-02-lantern-symphony/test/app.test.js mirror-city/editions/edition-02-lantern-symphony/test/shell.test.js`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add mirror-city/editions/edition-02-lantern-symphony/server \
  mirror-city/editions/edition-02-lantern-symphony/public/shell \
  mirror-city/editions/edition-02-lantern-symphony/test/app.test.js \
  mirror-city/editions/edition-02-lantern-symphony/test/shell.test.js
git commit -m "feat: compose Lantern Symphony edition"
```

---

### Task 7: Activate Edition 02 in the Suite and Deploy

**Files:**
- Modify: `mirror-city/core/edition-registry.js:1-20`
- Modify: `mirror-city/test/edition-registry.test.js:3-16`
- Modify: `mirror-city/suite/server.js:6-10`
- Modify: `mirror-city/suite/public/index.html:1`
- Modify: `mirror-city/suite/public/suite.js:1-220`
- Modify: `render.yaml:60-92`

**Interfaces:**
- Consumes: combined Edition 02 at port `4319` and its public URL.
- Produces: two active suite lenses and eight coming-soon lenses.

- [ ] **Step 1: Update registry tests first**

```js
test('registry contains two active editions and eight reserved lenses', () => {
  assert.equal(EDITIONS.length, 10);
  assert.deepEqual(getActiveEditions().map((edition) => edition.id), ['edition-01', 'edition-02']);
  assert.equal(getEdition('edition-02').title, 'Lantern / Symphony');
  assert.equal(getEdition('edition-02').port, 4319);
  assert.equal(getEdition('edition-03').status, 'coming-soon');
});

test('both combined local editions can be embedded', () => {
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4318/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4319/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4321/'), false);
});
```

- [ ] **Step 2: Run the registry test and verify it fails**

Run: `node --test mirror-city/test/edition-registry.test.js`

Expected: FAIL because Edition 02 is still coming soon.

- [ ] **Step 3: Activate Edition 02**

Replace the reserved Edition 02 entry with:

```js
{ id: 'edition-02', number: 2, title: 'Lantern / Symphony', lens: 'Sino-German mutual media lens', subject: 'Germany / China', port: 4319, status: 'active', visualStyle: 'Lingnan fish-lantern and symphonic score dual work', dissolveStyle: 'water ripples and orchestral exit' }
```

Keep Editions 03–10 as reserved.

- [ ] **Step 4: Add the Edition 02 public URL to the suite**

In `suite/server.js`:

```js
url: edition.number === 1
  ? process.env.EDITION_01_URL || 'http://127.0.0.1:4318/'
  : edition.number === 2
    ? process.env.EDITION_02_URL || 'http://127.0.0.1:4319/'
    : null
```

In `render.yaml`, add the suite variable:

```yaml
      - key: EDITION_02_URL
        value: https://mirror-city-edition-02.onrender.com/
```

Change the Edition 02 service root:

```yaml
    rootDir: mirror-city/editions/edition-02-lantern-symphony
    startCommand: node server/index.js
```

- [ ] **Step 5: Update suite labels and thumbnail**

Change the footer to:

```html
<span>2 ACTIVE · 8 COMING SOON</span>
```

In `suite.js`, add a `drawLanternSymphonyThumbnail(context)` that combines a red-gold fish-lantern silhouette on the left with five score lines and a brass-coloured note mark on the right. Select the thumbnail for Edition 02.

- [ ] **Step 6: Run registry and suite checks**

Run: `node --test mirror-city/test/edition-registry.test.js mirror-city/test/lens-geometry.test.js`

Expected: PASS.

Start the suite locally on a temporary port and verify `/api/editions` reports exactly two active URLs.

- [ ] **Step 7: Commit**

```bash
git add mirror-city/core/edition-registry.js mirror-city/test/edition-registry.test.js \
  mirror-city/suite render.yaml
git commit -m "feat: activate Lantern Symphony edition"
```

---

### Task 8: End-to-End Verification and Public Release

**Files:**
- Verify: `mirror-city/editions/edition-02-lantern-symphony/**`
- Verify: `mirror-city/suite/**`
- Verify: `render.yaml`

**Interfaces:**
- Consumes: all preceding tasks.
- Produces: tested local and public Edition 02 behavior.

- [ ] **Step 1: Run the complete test suite outside the sandbox**

Run: `node --test`

Expected: all tests pass, including existing Fog, Voice Trace, Dual Mirror, and legacy drip tests.

- [ ] **Step 2: Start the combined Edition 02 service on an isolated port**

Run: `PORT=4399 HOST=127.0.0.1 node mirror-city/editions/edition-02-lantern-symphony/server/index.js`

Expected: service starts on `http://127.0.0.1:4399`.

- [ ] **Step 3: Verify both live news APIs and shell routes**

Run:

```bash
curl -sS http://127.0.0.1:4399/api/health
curl -sS http://127.0.0.1:4399/lantern/api/world
curl -sS http://127.0.0.1:4399/score/api/world
curl -sS http://127.0.0.1:4399/ | rg 'CHINA → GERMANY|GERMANY → CHINA'
```

Expected: both perspectives return live or cached snapshots, and the shell contains both labels.

- [ ] **Step 4: Verify audio consent in a browser**

Open `http://127.0.0.1:4399/?perspective=de-cn` and confirm:

- no sound plays on load;
- `SOUND ON` exists and has visible state;
- the page remains functional before sound consent;
- pressing `SOUND ON` creates an audible orchestral motif;
- switching to `cn-de` fades the audio;
- `DISSOLVE & REINTERPRET` produces the orchestral exit and then a new interpretation.

- [ ] **Step 5: Verify the Chinese visual and ripple dissolve**

Open `/?perspective=cn-de` and confirm:

- Shunde fish lanterns are the central repeated form;
- the palette and composition read as Lingnan folk painting rather than prior ink-wash or drip styles;
- Chinese source text and article link are visible;
- ripple dissolve expands from multiple wet impact points and removes the image without an abrupt full-screen block.

- [ ] **Step 6: Commit any verification adjustments**

```bash
git add mirror-city/editions/edition-02-lantern-symphony mirror-city/suite mirror-city/core render.yaml
git commit -m "test: verify Lantern Symphony integration"
```

If no files changed, skip this commit.

- [ ] **Step 7: Deploy to Render**

Fetch and rebase on the latest `main`, push the branch to `main`, then update the existing `mirror-city-edition-02` Render service:

- Root Directory: `mirror-city/editions/edition-02-lantern-symphony`
- Build Command: `npm install --omit=dev --no-audit --no-fund`
- Start Command: `HOST=0.0.0.0 node server/index.js`

Deploy the latest commit and wait for the health check.

- [ ] **Step 8: Verify public release**

Open:

- `https://mirror-city-suite.onrender.com/`
- `https://mirror-city-edition-02.onrender.com/`

Confirm:

- the suite says `2 ACTIVE · 8 COMING SOON`;
- Edition 02 reads `Lantern / Symphony`;
- both perspectives load;
- Chinese source evidence remains Chinese;
- German source evidence remains German;
- sound is off by default;
- both dissolve modes complete and regenerate the same report;
- Edition 01 remains unaffected.

