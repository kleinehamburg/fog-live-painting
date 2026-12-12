import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSnapshot } from '../server/snapshot.js';

const validV2 = {
  version: 3,
  status: 'demo',
  day: '2026-12-12',
  lens: 'Chinese media',
  subject: 'United States',
  cityProfile: 'meridian-composite-us',
  visualStyle: 'chinese-ink-urban-map',
  renderMode: 'flat-2d',
  dissolveStyle: 'ink-fireworks',
  contentLanguage: 'zh-CN',
  uiLanguage: 'en',
  generatedAt: '2026-12-12T00:00:00.000Z',
  fetchedAt: null,
  source: { name: 'Mirror City demo', url: '', publishedAt: null },
  article: { title: '演示：中国媒体中的美国一日', summary: '当前没有可用的美国相关报道。', url: '' },
  theme: {
    id: 'federal-hearing',
    label: 'Federal Hearing',
    category: 'politics',
    district: 'Meridian Federal District',
    hero: 'hearing-hall',
    palette: ['#5c6a6c', '#9b6b4f', '#ddd3bd', '#2d3537'],
    supporting: ['courthouse', 'media-plaza'],
    people: ['official', 'journalist'],
    traffic: ['black-sedan', 'bus'],
    activities: ['hearing', 'commuting'],
    motif: ['column', 'microphone']
  },
  reasoning: { matchedTitleTerms: [], matchedSummaryTerms: [], categoryScore: 0, fallback: true },
  seed: 123
};

test('validateSnapshot accepts the Mirror City v2 contract', () => {
  assert.equal(validateSnapshot(validV2).ok, true);
});

test('validateSnapshot rejects old versions and wrong language profiles', () => {
  assert.equal(validateSnapshot({ ...validV2, version: 2 }).ok, false);
  assert.equal(validateSnapshot({ ...validV2, lens: '' }).ok, false);
  assert.equal(validateSnapshot({ ...validV2, uiLanguage: 'zh-CN' }).ok, false);
  assert.equal(validateSnapshot({ ...validV2, renderMode: 'pseudo-3d' }).ok, false);
});

test('validateSnapshot rejects executable URLs and unbounded source text', () => {
  assert.equal(validateSnapshot({ ...validV2, article: { ...validV2.article, url: 'javascript:alert(1)' } }).ok, false);
  assert.equal(validateSnapshot({ ...validV2, article: { ...validV2.article, title: '长'.repeat(241) } }).ok, false);
});
