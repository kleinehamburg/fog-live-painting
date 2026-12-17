import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chinaRelevanceSpain, spainRelevanceChina, rankRelevant } from '../server/relevance.js';
import { buildCnEsSnapshot, buildEsCnSnapshot } from '../server/theme-engine.js';
import { validateCnEsSnapshot, validateEsCnSnapshot } from '../server/snapshot.js';

const cn = {
  title: '西班牙人民党领导人表示已邀请呼声党参与权力交接工作',
  summary: '马德里方面表示将推动政策协商，西班牙政局受到关注。',
  url: 'https://www.cctv.com/2026/12/17/spain.html',
  sourceName: '央视网', sourceUrl: 'https://news.cctv.com/world/', publishedAt: '2026-12-16T02:00:00.000Z'
};
const es = {
  title: 'China plantea una ofensiva para crecer en Europa ante un mercado al ralentí',
  summary: 'Pekín impulsa exportaciones e inversiones mientras las empresas chinas amplían su presencia.',
  url: 'https://www.abc.es/internacional/20261217/china-europa.html',
  sourceName: 'ABC', sourceUrl: 'https://www.abc.es/rss/feeds/abc_ultima.xml', publishedAt: '2026-12-16T20:00:00.000Z'
};

test('relevance selects the intended country and ignores unrelated news', () => {
  assert.ok(spainRelevanceChina(cn) > 0);
  assert.equal(spainRelevanceChina({ ...cn, title: '欧洲多地迎来降雪', summary: '交通部门提醒出行安全。' }), 0);
  assert.ok(chinaRelevanceSpain(es) > 0);
  assert.equal(chinaRelevanceSpain({ ...es, title: 'Madrid acoge una nueva exposición de arte', summary: 'Cultura y turismo en la ciudad.' }), 0);
});

test('Chinese relevance favours national politics over city-only sports briefs', () => {
  const sports = { title: '西甲综合：马德里竞技战平巴伦西亚', summary: '' };
  const politics = { title: '西班牙人民党领导人表示已邀请呼声党参与权力交接工作', summary: '' };
  assert.ok(spainRelevanceChina(politics) > spainRelevanceChina(sports));
});

test('Spanish relevance prefers Spanish-language framing over English wire copy', () => {
  const english = { title: 'Chinese stock markets: mixed results; Hong Kong down 0.77 per cent, Shenzhen up 0.32 per cent', summary: '' };
  const spanish = { title: 'Bolsas chinas: resultados mixtos; Hong Kong cae un 0,77% y Shenzhen sube un 0,32%', summary: 'Los mercados chinos cierran con signo mixto.' };
  assert.ok(chinaRelevanceSpain(spanish) > chinaRelevanceSpain(english));
});

test('rankRelevant keeps the strongest fresh report first', () => {
  const weaker = { ...es, title: 'China: breve nota', summary: 'Pocos detalles.' };
  const older = { ...es, title: 'China economía, análisis largo', publishedAt: '2026-10-01T00:00:00.000Z' };
  const ranked = rankRelevant([older, weaker, es], chinaRelevanceSpain);
  assert.equal(ranked[0].title, es.title);
});

test('snapshots satisfy contracts and preserve both source languages', () => {
  const now = new Date('2026-12-17T04:00:00Z');
  const dougong = buildCnEsSnapshot({ articles: [cn], day: '2026-12-17', now, errors: [] });
  const gaudi = buildEsCnSnapshot({ articles: [es], day: '2026-12-17', now, errors: [] });
  assert.equal(validateCnEsSnapshot(dougong).ok, true);
  assert.equal(validateEsCnSnapshot(gaudi).ok, true);
  assert.equal(dougong.sourceLanguage, 'zh-CN');
  assert.equal(dougong.visualStyle, 'chinese-dougong-bracketry');
  assert.ok(dougong.theme.scene && Number.isInteger(dougong.theme.bracketCount) && Number.isInteger(dougong.theme.tierCount));
  assert.equal(gaudi.sourceLanguage, 'es');
  assert.equal(gaudi.visualStyle, 'gaudi-organic-architecture');
  assert.ok(gaudi.theme.scene && Number.isInteger(gaudi.theme.towerCount) && gaudi.theme.mosaicDensity > 0.5);
});

test('demo snapshots are valid and missing reports are rejected', async () => {
  const cnDemo = JSON.parse(await readFile(new URL('../data/demo-cn-es.json', import.meta.url), 'utf8'));
  const esDemo = JSON.parse(await readFile(new URL('../data/demo-es-cn.json', import.meta.url), 'utf8'));
  assert.equal(validateCnEsSnapshot(cnDemo).ok, true);
  assert.equal(validateEsCnSnapshot(esDemo).ok, true);
  const now = new Date('2026-12-17T04:00:00Z');
  assert.throws(() => buildCnEsSnapshot({ articles: [], day: '2026-12-17', now }), /NO_SPAIN_ARTICLES/);
  assert.throws(() => buildEsCnSnapshot({ articles: [], day: '2026-12-17', now }), /NO_CHINA_ARTICLES/);
});
