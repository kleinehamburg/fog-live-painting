import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chinaRelevanceItaly, italyRelevanceChina, rankRelevant } from '../server/relevance.js';
import { buildCnItSnapshot, buildItCnSnapshot } from '../server/theme-engine.js';
import { validateCnItSnapshot, validateItCnSnapshot } from '../server/snapshot.js';

const cn = {
  title: '中意经贸合作会议在罗马举行，意大利企业关注中国市场',
  summary: '意大利总理表示将继续推动双边贸易与投资。',
  url: 'https://www.news.cn/world/20261217/italy.html',
  sourceName: '新华网', sourceUrl: 'https://www.news.cn/world/', publishedAt: '2026-12-17T02:00:00.000Z'
};
const it = {
  title: 'Cina, nuovo record per le esportazioni di auto elettriche',
  summary: 'Pechino accelera su tecnologia e investimenti, con effetti per le aziende italiane.',
  url: 'https://www.ansa.it/sito/notizie/mondo/20261217/cina.html',
  sourceName: 'ANSA', sourceUrl: 'https://www.ansa.it/sito/notizie/mondo/mondo_rss.xml', publishedAt: '2026-12-16T20:00:00.000Z'
};

test('relevance selects the intended country and ignores unrelated news', () => {
  assert.ok(italyRelevanceChina(cn) > 0);
  assert.equal(italyRelevanceChina({ ...cn, title: '欧洲多地迎来降雪', summary: '交通部门提醒出行安全。' }), 0);
  assert.ok(chinaRelevanceItaly(it) > 0);
  assert.equal(chinaRelevanceItaly({ ...it, title: 'Milano, nuove mostre in centro', summary: 'Arte e cultura in città.' }), 0);
});

test('Italian relevance prefers Italian-language framing over English wire copy', () => {
  const english = { title: 'Chinese stock markets: mixed results; Hong Kong down 0.77 per cent, Shenzhen up 0.32 per cent', summary: '' };
  const italian = { title: 'Borse Cina: chiusure contrastate, Hong Kong -0,77%, Shenzhen +0,32%', summary: 'Mercati cinesi in giornata contrastata.' };
  assert.ok(chinaRelevanceItaly(italian) > chinaRelevanceItaly(english));
});

test('rankRelevant keeps the strongest fresh report first', () => {
  const weaker = { ...it, title: 'Cina: breve nota', summary: 'Pochi dettagli.' };
  const older = { ...it, title: 'Cina economia, analisi lunga', publishedAt: '2026-10-01T00:00:00.000Z' };
  const ranked = rankRelevant([older, weaker, it], chinaRelevanceItaly);
  assert.equal(ranked[0].title, it.title);
});

test('snapshots satisfy contracts and preserve both source languages', () => {
  const now = new Date('2026-12-17T04:00:00Z');
  const mask = buildCnItSnapshot({ articles: [cn], day: '2026-12-17', now, errors: [] });
  const aria = buildItCnSnapshot({ articles: [it], day: '2026-12-17', now, errors: [] });
  assert.equal(validateCnItSnapshot(mask).ok, true);
  assert.equal(validateItCnSnapshot(aria).ok, true);
  assert.equal(mask.sourceLanguage, 'zh-CN');
  assert.equal(mask.visualStyle, 'sichuan-opera-face-changing');
  assert.ok(mask.theme.motif && mask.theme.maskCount >= 5 && mask.theme.ribbonCount >= 3);
  assert.equal(aria.sourceLanguage, 'it');
  assert.equal(aria.visualStyle, 'italian-opera-stage');
  assert.ok(aria.theme.scene && Number.isInteger(aria.theme.ariaSeed) && aria.theme.tempo >= 80);
});

test('demo snapshots are valid and missing reports are rejected', async () => {
  const cnDemo = JSON.parse(await readFile(new URL('../data/demo-cn-it.json', import.meta.url), 'utf8'));
  const itDemo = JSON.parse(await readFile(new URL('../data/demo-it-cn.json', import.meta.url), 'utf8'));
  assert.equal(validateCnItSnapshot(cnDemo).ok, true);
  assert.equal(validateItCnSnapshot(itDemo).ok, true);
  const now = new Date('2026-12-17T04:00:00Z');
  assert.throws(() => buildCnItSnapshot({ articles: [], day: '2026-12-17', now }), /NO_ITALY_ARTICLES/);
  assert.throws(() => buildItCnSnapshot({ articles: [], day: '2026-12-17', now }), /NO_CHINA_ARTICLES/);
});
