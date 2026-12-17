import test from 'node:test';
import assert from 'node:assert/strict';
import { isRussiaRelatedArticle, isChinaRelatedArticleRu, rankRelevant, russiaRelevance } from '../server/relevance.js';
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

test('fresh reporting outranks stale feed entries', () => {
  const fresh = { ...cnArticle, publishedAt: new Date().toISOString(), title: '俄罗斯最新动态' };
  const stale = { ...cnArticle, publishedAt: '2024-01-01T00:00:00.000Z', title: '俄罗斯旧闻' };
  assert.equal(rankRelevant([stale, fresh], russiaRelevance)[0].title, fresh.title);
});

test('escaped Google News markup is removed from summaries', () => {
  const xml = `<rss><channel><item><title>Китай и торговля - Lenta.RU</title><link>https://news.google.com/rss/articles/x</link><description>&lt;a href="https://lenta.ru/x"&gt;Китай и торговля&lt;/a&gt;&amp;nbsp;&amp;nbsp;&lt;font&gt;Lenta.RU&lt;/font&gt;</description><pubDate>Wed, 16 Dec 2026 20:00:00 GMT</pubDate><source url="https://lenta.ru">Lenta.RU</source></item></channel></rss>`;
  const [article] = parseUsNewsFeed(xml, 'https://news.google.com/', 'Russian headline search');
  assert.equal(article.title, 'Китай и торговля');
  assert.equal(article.summary, 'Китай и торговля Lenta.RU');
});
