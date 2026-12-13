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
