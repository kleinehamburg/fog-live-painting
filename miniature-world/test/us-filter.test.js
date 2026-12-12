import test from 'node:test';
import assert from 'node:assert/strict';
import { filterUsArticles, isUsRelatedArticle } from '../server/us-filter.js';

const base = {
  summary: '',
  url: 'https://example.com/a',
  sourceName: 'CCTV',
  sourceUrl: 'https://news.cctv.com/world/',
  publishedAt: null,
  position: 0
};

test('accepts U.S. institutions, places, and policy subjects', () => {
  assert.equal(isUsRelatedArticle({ ...base, title: '美国国会就新一轮关税政策举行听证' }), true);
  assert.equal(isUsRelatedArticle({ ...base, title: '华盛顿与硅谷如何应对人工智能监管' }), true);
});

test('rejects a currency-only headline without a U.S. subject', () => {
  assert.equal(isUsRelatedArticle({ ...base, title: '美元汇率短线波动，市场等待新的经济数据' }), false);
});

test('filters unrelated world news while preserving order', () => {
  const articles = [
    { ...base, title: '欧洲多国讨论新的气候合作框架' },
    { ...base, title: '美国白宫公布新的科技投资计划' },
    { ...base, title: '美国加州港口货运量回升' }
  ];
  assert.deepEqual(filterUsArticles(articles).map((article) => article.title), [
    '美国白宫公布新的科技投资计划',
    '美国加州港口货运量回升'
  ]);
});
