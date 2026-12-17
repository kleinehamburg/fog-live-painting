import test from 'node:test';
import assert from 'node:assert/strict';
import { isFranceRelatedArticle, isChinaRelatedArticleFr } from '../server/relevance.js';
import { buildCnFrSnapshot, buildFrCnSnapshot } from '../server/theme-engine.js';
import { validateCnFrSnapshot, validateFrCnSnapshot } from '../server/snapshot.js';
import { parseUsNewsFeed } from '../../edition-02/server/sources.js';

const cnArticle = { title: '法国通过法案加强网络防御能力', summary: '巴黎与法国政府公布新的数字安全计划。', url: 'https://www.news.cn/world/20261217/example/c.html', sourceName: '新华网', sourceUrl: 'https://www.news.cn/world/', publishedAt: '2026-12-17T02:00:00.000Z' };
const frArticle = { title: 'La Chine accélère sa transition énergétique', summary: 'Pékin annonce de nouveaux objectifs industriels.', url: 'https://www.lefigaro.fr/international/chine-transition-exemple.php', sourceName: 'Le Figaro', sourceUrl: 'https://www.lefigaro.fr/rss/figaro_international.xml', publishedAt: '2026-12-16T20:00:00.000Z' };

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
