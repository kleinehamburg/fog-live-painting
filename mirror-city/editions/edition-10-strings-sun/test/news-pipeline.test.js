import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chinaRelevanceEgypt, egyptRelevanceChina, rankRelevant } from '../server/relevance.js';
import { buildCnEgSnapshot, buildEgCnSnapshot } from '../server/theme-engine.js';
import { validateCnEgSnapshot, validateEgCnSnapshot } from '../server/snapshot.js';

const cn = {
  title: '“中埃早期文明比较”国际学术研讨会在埃及开罗举行',
  summary: '来自中埃两国的学者围绕尼罗河文明与古代文化交流展开讨论。',
  url: 'https://world.people.com.cn/n1/2026/1216/egypt.html',
  sourceName: '人民网', sourceUrl: 'http://www.people.com.cn/rss/world.xml', publishedAt: '2026-12-16T07:00:00.000Z'
};
const eg = {
  title: 'SCZONE seeks to attract more Chinese investment in value-added industries',
  summary: 'The Suez Canal economic zone is expanding cooperation with Chinese companies and banks.',
  url: 'https://dailynewsegypt.com/2026/12/16/sczone-chinese-investment/',
  sourceName: 'Daily News Egypt', sourceUrl: 'https://dailynewsegypt.com/feed/', publishedAt: '2026-12-16T19:00:00.000Z'
};
const ar = {
  title: 'الصين تبحث تعزيز الاستثمار المشترك مع مصر في قطاع الطاقة',
  summary: 'بكين تبحث مع القاهرة توسيع التعاون في الطاقة والبنية التحتية.',
  url: 'https://www.almasryalyoum.com/news/details/2026/12/16/china-energy',
  sourceName: 'Al-Masry Al-Youm', sourceUrl: 'https://www.almasryalyoum.com/rss/rssfeed', publishedAt: '2026-12-16T18:00:00.000Z'
};

test('relevance selects the intended country and ignores unrelated news', () => {
  assert.ok(egyptRelevanceChina(cn) > 0);
  assert.equal(egyptRelevanceChina({ ...cn, title: '欧洲多地迎来降雪', summary: '交通部门提醒出行安全。' }), 0);
  assert.ok(chinaRelevanceEgypt(eg) > 0);
  assert.equal(chinaRelevanceEgypt({ ...eg, title: 'Egypt discovers intact 3,500-year-old tomb in Luxor', summary: 'Archaeologists announced the find in Luxor.' }), 0);
});

test('Chinese relevance favours national Egypt coverage over a city-only mention', () => {
  const national = { title: '埃及总统会见中国企业家代表团', summary: '' };
  const cityOnly = { title: '开罗举办春季书展', summary: '' };
  assert.ok(egyptRelevanceChina(national) > egyptRelevanceChina(cityOnly));
});

test('Arabic-language framing receives a relevance lift when the story is already China-related', () => {
  const english = { title: 'China and Egypt discuss joint energy investment', summary: 'Beijing and Cairo expand cooperation.' };
  const arabic = { title: 'الصين تبحث تعزيز الاستثمار المشترك مع مصر في قطاع الطاقة', summary: 'بكين تبحث مع القاهرة توسيع التعاون.' };
  assert.ok(chinaRelevanceEgypt(arabic) > chinaRelevanceEgypt(english));
});

test('rankRelevant keeps the strongest fresh report first', () => {
  const weaker = { ...eg, title: 'China: brief note', summary: 'Few details.' };
  const older = { ...eg, title: 'China economy long analysis', publishedAt: '2026-10-01T00:00:00.000Z' };
  const ranked = rankRelevant([older, weaker, eg], chinaRelevanceEgypt);
  assert.equal(ranked[0].title, eg.title);
});

test('snapshots satisfy contracts and preserve both source languages', () => {
  const now = new Date('2026-12-18T04:00:00Z');
  const guzheng = buildCnEgSnapshot({ articles: [cn], day: '2026-12-18', now, errors: [] });
  const egypt = buildEgCnSnapshot({ articles: [eg, ar], day: '2026-12-18', now, errors: [] });
  assert.equal(validateCnEgSnapshot(guzheng).ok, true);
  assert.equal(validateEgCnSnapshot(egypt).ok, true);
  assert.equal(guzheng.sourceLanguage, 'zh-CN');
  assert.equal(guzheng.visualStyle, 'chinese-guzheng-shanshui');
  assert.ok(guzheng.theme.scene && Number.isInteger(guzheng.theme.guzhengSeed) && guzheng.theme.mountainCount >= 5);
  assert.equal(egypt.sourceLanguage, 'ar/en');
  assert.equal(egypt.visualStyle, 'ancient-egyptian-mural');
  assert.ok(egypt.theme.scene && Number.isInteger(egypt.theme.columnCount) && egypt.theme.goldLevel > 0.5);
});

test('demo snapshots are valid and missing reports are rejected', async () => {
  const cnDemo = JSON.parse(await readFile(new URL('../data/demo-cn-eg.json', import.meta.url), 'utf8'));
  const egDemo = JSON.parse(await readFile(new URL('../data/demo-eg-cn.json', import.meta.url), 'utf8'));
  assert.equal(validateCnEgSnapshot(cnDemo).ok, true);
  assert.equal(validateEgCnSnapshot(egDemo).ok, true);
  const now = new Date('2026-12-18T04:00:00Z');
  assert.throws(() => buildCnEgSnapshot({ articles: [], day: '2026-12-18', now }), /NO_EGYPT_ARTICLES/);
  assert.throws(() => buildEgCnSnapshot({ articles: [], day: '2026-12-18', now }), /NO_CHINA_ARTICLES/);
});
