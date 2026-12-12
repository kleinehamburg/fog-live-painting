import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWorldSnapshot, extractTheme, selectLeadArticle } from '../server/theme-engine.js';
import { MIRROR_CITY_PROFILE } from '../shared/profile.js';

const article = {
  title: '美国硅谷人工智能平台监管举行听证',
  summary: '议员与科技公司代表讨论新的平台规则。',
  url: 'https://example.com/a',
  sourceName: '央视网',
  sourceUrl: 'https://news.cctv.com/world/',
  publishedAt: '2026-12-11T16:00:00.000Z',
  position: 0
};

test('technology headline maps to Innovation Campus', () => {
  const theme = extractTheme(article, 99);
  assert.equal(theme.category, 'technology');
  assert.equal(theme.label, 'Platform Regulation Hearing');
  assert.match(theme.district, /Innovation Campus|Federal District/);
  assert.ok(theme.people.every((person) => /^[a-z-]+$/.test(person)));
  assert.equal(theme.compositionBias, 'grid');
  assert.ok(theme.strokePattern.length >= 3);
});

test('snapshot carries profile metadata and English UI policy', () => {
  const snapshot = buildWorldSnapshot({
    articles: [article],
    day: '2026-12-12',
    now: new Date('2026-12-12T01:00:00Z'),
    errors: [],
    status: 'live'
  });
  assert.equal(snapshot.version, 3);
  assert.equal(snapshot.lens, MIRROR_CITY_PROFILE.lens);
  assert.equal(snapshot.subject, 'United States');
  assert.equal(snapshot.cityProfile, 'meridian-composite-us');
  assert.equal(snapshot.dissolveStyle, 'ink-fireworks');
  assert.equal(snapshot.renderMode, 'flat-2d');
  assert.equal(snapshot.contentLanguage, 'zh-CN');
  assert.equal(snapshot.uiLanguage, 'en');
  assert.equal(snapshot.article.title, article.title);
});

test('identical inputs build the same seed', () => {
  const options = { articles: [article], day: '2026-12-12', now: new Date('2026-12-12T01:00:00Z'), errors: [], status: 'live' };
  assert.equal(buildWorldSnapshot(options).seed, buildWorldSnapshot(options).seed);
});

test('no U.S. article produces NO_US_ARTICLES', () => {
  assert.throws(() => buildWorldSnapshot({
    articles: [{ ...article, title: '欧洲多国讨论新的气候合作框架', summary: '' }],
    day: '2026-12-12',
    now: new Date(),
    errors: [],
    status: 'live'
  }), /NO_US_ARTICLES/);
});

test('selection prefers recent U.S. policy reporting over unrelated and stale items', () => {
  const lead = selectLeadArticle([
    { ...article, title: '欧洲市场讨论新的气候合作框架', publishedAt: null, position: 0 },
    { ...article, title: '美国白宫公布新的关税政策', publishedAt: '2026-12-10T16:00:00.000Z', position: 1 },
    { ...article, title: '美国硅谷科技公司发布新计划', publishedAt: '2026-07-19T16:00:00.000Z', position: 2 }
  ], '2026-12-12');
  assert.match(lead.title, /白宫/);
});

test('theme output contains no Tang vocabulary', () => {
  const serialized = JSON.stringify(extractTheme(article, 99));
  for (const forbidden of ['tang-', '含元殿', '长安', '里坊', 'sedan-chair', '马车']) {
    assert.equal(serialized.includes(forbidden), false);
  }
});
