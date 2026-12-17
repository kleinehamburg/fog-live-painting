import test from 'node:test';
import assert from 'node:assert/strict';
import { isUkRelatedArticle, isChinaRelatedArticleUk } from '../server/relevance.js';
import { buildCnUkSnapshot, buildUkCnSnapshot } from '../server/theme-engine.js';
import { validateCnUkSnapshot, validateUkCnSnapshot } from '../server/snapshot.js';
const cn = { title: '英国拟全民分摊BBC收视许可费', summary: '伦敦与英国政府讨论公共媒体资金。', url: 'https://www.news.cn/world/20261217/x/c.html', sourceName: '新华网', sourceUrl: 'https://www.news.cn/world/', publishedAt: '2026-12-17T02:00:00.000Z' };
const uk = { title: 'China unveils new plan for electric vehicles', summary: 'Beijing sets out targets for industry and exports.', url: 'https://www.bbc.com/news/world-asia-china-123', sourceName: 'BBC', sourceUrl: 'https://feeds.bbci.co.uk/news/world/rss.xml', publishedAt: '2026-12-16T20:00:00.000Z' };
test('relevance selects correct country', () => { assert.equal(isUkRelatedArticle(cn), true); assert.equal(isUkRelatedArticle({ ...cn, title: '法国农业报告', summary: '' }), false); assert.equal(isChinaRelatedArticleUk(uk), true); assert.equal(isChinaRelatedArticleUk({ ...uk, title: 'UK budget update', summary: '' }), false); });
test('snapshots satisfy contracts', () => { const now = new Date('2026-12-17T04:00:00Z'); const shadow = buildCnUkSnapshot({ articles: [cn], day: '2026-12-17', now, errors: [] }), pop = buildUkCnSnapshot({ articles: [uk], day: '2026-12-17', now, errors: [] }); assert.equal(validateCnUkSnapshot(shadow).ok, true); assert.equal(validateUkCnSnapshot(pop).ok, true); });
