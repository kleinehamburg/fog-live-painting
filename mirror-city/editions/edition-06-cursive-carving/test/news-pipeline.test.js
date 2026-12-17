import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { africaRelevanceChina, chinaRelevanceAfrica, rankRelevant } from '../server/relevance.js';
import { buildCnAfSnapshot, buildAfCnSnapshot } from '../server/theme-engine.js';
import { validateCnAfSnapshot, validateAfCnSnapshot } from '../server/snapshot.js';

const cn = {
  title: '中非合作论坛宣布新的铁路与农业项目',
  summary: '双方将推进基础设施、贸易与绿色发展合作。',
  url: 'https://www.news.cn/world/20261217/africa.html',
  sourceName: '新华网', sourceUrl: 'https://www.news.cn/world/', publishedAt: '2026-12-17T02:00:00.000Z'
};
const af = {
  title: 'China outlines new investment plan for Nigeria',
  summary: 'Beijing says the package will fund ports, rail and solar projects across West Africa.',
  url: 'https://www.premiumtimesng.com/news/123',
  sourceName: 'Premium Times', sourceUrl: 'https://www.premiumtimesng.com/feed', publishedAt: '2026-12-16T20:00:00.000Z'
};

test('relevance selects the right continent and country', () => {
  assert.ok(africaRelevanceChina(cn) > 0);
  assert.equal(africaRelevanceChina({ ...cn, title: '欧洲多地迎来降雪', summary: '交通部门提醒出行安全。' }), 0);
  assert.ok(chinaRelevanceAfrica(af) > 0);
  assert.equal(chinaRelevanceAfrica({ ...af, title: 'Local council approves road repairs', summary: 'A municipal project in Lagos.' }), 0);
});

test('rankRelevant keeps the strongest fresh report first', () => {
  const older = { ...af, title: 'China trade update', publishedAt: '2026-10-01T00:00:00.000Z' };
  const weaker = { ...af, title: 'China brief', summary: 'A short note.' };
  const ranked = rankRelevant([older, weaker, af], chinaRelevanceAfrica);
  assert.equal(ranked[0].title, af.title);
});

test('snapshots satisfy contracts and preserve both languages', () => {
  const now = new Date('2026-12-17T04:00:00Z');
  const cursive = buildCnAfSnapshot({ articles: [cn], day: '2026-12-17', now, errors: [] });
  const carving = buildAfCnSnapshot({ articles: [af], day: '2026-12-17', now, errors: [] });
  assert.equal(validateCnAfSnapshot(cursive).ok, true);
  assert.equal(validateAfCnSnapshot(carving).ok, true);
  assert.equal(cursive.sourceLanguage, 'zh-CN');
  assert.ok(cursive.theme.glyphs.length >= 2);
  assert.equal(carving.sourceLanguage, 'en');
  assert.ok(carving.theme.herdSize >= 12);
});

test('demo snapshots are valid and missing reports are rejected', async () => {
  const cnDemo = JSON.parse(await readFile(new URL('../data/demo-cn-af.json', import.meta.url), 'utf8'));
  const afDemo = JSON.parse(await readFile(new URL('../data/demo-af-cn.json', import.meta.url), 'utf8'));
  assert.equal(validateCnAfSnapshot(cnDemo).ok, true);
  assert.equal(validateAfCnSnapshot(afDemo).ok, true);
  const now = new Date('2026-12-17T04:00:00Z');
  assert.throws(() => buildCnAfSnapshot({ articles: [], day: '2026-12-17', now }), /NO_AFRICA_ARTICLES/);
  assert.throws(() => buildAfCnSnapshot({ articles: [], day: '2026-12-17', now }), /NO_CHINA_ARTICLES/);
});
