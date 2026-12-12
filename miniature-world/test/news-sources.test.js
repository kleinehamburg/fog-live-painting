import test from 'node:test';
import assert from 'node:assert/strict';
import { collectNews, extractArticlesFromHtml } from '../server/news-sources.js';

const fixture = `
  <nav><a href="/">首页</a><a href="/world/">国际</a></nav>
  <main>
    <a href="/world/20261212/abc123/c.html">各方代表在港口城市讨论全球供应链合作</a>
    <a href="/world/20261212/abc123/c.html">各方代表在港口城市讨论全球供应链合作的具体报道</a>
    <a href="https://example.com/world/story.html"><p>国际社会关注湿地生态保护与候鸟迁徙</p></a>
    <a href="/">返回首页</a>
  </main>`;

test('extractArticlesFromHtml keeps article links and resolves URLs', () => {
  const articles = extractArticlesFromHtml(fixture, {
    baseUrl: 'https://www.news.cn/world/',
    sourceName: '新华网',
    limit: 10
  });
  assert.equal(articles.length, 2);
  assert.equal(articles[0].url, 'https://www.news.cn/world/20261212/abc123/c.html');
  assert.equal(articles[0].publishedAt, '2026-12-11T16:00:00.000Z');
  assert.match(articles[0].title, /港口城市/);
  assert.equal(articles[1].url, 'https://example.com/world/story.html');
  assert.equal(articles[1].publishedAt, null);
});

test('extractArticlesFromHtml ignores oversized or malformed navigation text', () => {
  const broken = '<a href="/world/">国际</a><a href="javascript:alert(1)">国际社会关注全球气候合作的新进展</a>';
  assert.deepEqual(extractArticlesFromHtml(broken, {
    baseUrl: 'https://example.com/world/',
    sourceName: '测试',
    limit: 10
  }), []);
});

test('collectNews survives one source failure', async () => {
  const result = await collectNews({
    sources: [
      { name: 'A', url: 'https://a.test/world' },
      { name: 'B', url: 'https://b.test/world' }
    ],
    fetchImpl: async (url) => {
      if (String(url).includes('a.test')) throw new Error('timeout');
      return new Response('<a href="/story.html">国际社会讨论全球气候与清洁能源合作</a>');
    }
  });
  assert.equal(result.articles.length, 1);
  assert.equal(result.errors.length, 1);
  assert.equal(result.articles[0].sourceName, 'B');
});
