import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chinaRelevanceJapan, japanRelevanceChina, rankRelevant } from '../server/relevance.js';
import { buildCnJpSnapshot, buildJpCnSnapshot } from '../server/theme-engine.js';
import { validateCnJpSnapshot, validateJpCnSnapshot } from '../server/snapshot.js';

const cn = {
  title: '日本政府拟于18日通过新版“安保三文件”',
  summary: '东京方面将强化防卫合作，中日关系受到关注。',
  url: 'https://www.news.cn/world/20261217/japan.html',
  sourceName: '新华网', sourceUrl: 'https://www.news.cn/world/', publishedAt: '2026-12-17T02:00:00.000Z'
};
const jp = {
  title: '中国、ＥＶ輸出で新記録 日本企業にも影響',
  summary: '北京や上海の企業が半導体と電気自動車の生産を拡大。',
  url: 'https://www3.nhk.or.jp/news/html/20261217/k100123.html',
  sourceName: 'NHK', sourceUrl: 'https://www3.nhk.or.jp/rss/news/cat6.xml', publishedAt: '2026-12-16T20:00:00.000Z'
};

test('relevance selects the intended country and ignores unrelated regional news', () => {
  assert.ok(japanRelevanceChina(cn) > 0);
  assert.equal(japanRelevanceChina({ ...cn, title: '欧洲多地迎来降雪', summary: '交通部门提醒出行安全。' }), 0);
  assert.ok(chinaRelevanceJapan(jp) > 0);
  assert.equal(chinaRelevanceJapan({ ...jp, title: '中国地方で大雨', summary: '広島と岡山で注意報。' }), 0);
});

test('rankRelevant keeps the strongest fresh report first', () => {
  const weaker = { ...jp, title: '中国の話題', summary: '短いメモ。' };
  const older = { ...jp, title: '中国経済の長期分析', publishedAt: '2026-10-01T00:00:00.000Z' };
  const ranked = rankRelevant([older, weaker, jp], chinaRelevanceJapan);
  assert.equal(ranked[0].title, jp.title);
});

test('snapshots satisfy contracts and preserve both source languages', () => {
  const now = new Date('2026-12-17T04:00:00Z');
  const porcelain = buildCnJpSnapshot({ articles: [cn], day: '2026-12-17', now, errors: [] });
  const polka = buildJpCnSnapshot({ articles: [jp], day: '2026-12-17', now, errors: [] });
  assert.equal(validateCnJpSnapshot(porcelain).ok, true);
  assert.equal(validateJpCnSnapshot(polka).ok, true);
  assert.equal(porcelain.sourceLanguage, 'zh-CN');
  assert.ok(porcelain.theme.motif);
  assert.equal(polka.sourceLanguage, 'ja');
  assert.ok(Number.isInteger(polka.theme.fieldCount));
});

test('demo snapshots are valid and missing reports are rejected', async () => {
  const cnDemo = JSON.parse(await readFile(new URL('../data/demo-cn-jp.json', import.meta.url), 'utf8'));
  const jpDemo = JSON.parse(await readFile(new URL('../data/demo-jp-cn.json', import.meta.url), 'utf8'));
  assert.equal(validateCnJpSnapshot(cnDemo).ok, true);
  assert.equal(validateJpCnSnapshot(jpDemo).ok, true);
  const now = new Date('2026-12-17T04:00:00Z');
  assert.throws(() => buildCnJpSnapshot({ articles: [], day: '2026-12-17', now }), /NO_JAPAN_ARTICLES/);
  assert.throws(() => buildJpCnSnapshot({ articles: [], day: '2026-12-17', now }), /NO_CHINA_ARTICLES/);
});
