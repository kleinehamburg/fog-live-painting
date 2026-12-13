import test from 'node:test';
import assert from 'node:assert/strict';
import { US_SOURCES, collectUsNews, parseUsNewsFeed } from '../server/sources.js';
import { buildEdition02Snapshot, selectChinaLead } from '../server/theme-engine.js';
import { validateSnapshot } from '../server/snapshot.js';

const reportedAt = '2026-12-12T18:30:00.000Z';
const article = {
  title: 'Washington weighs new trade measures after talks with Beijing',
  summary: 'The report examines a policy debate in Washington and its consequences for China.',
  url: 'https://www.washingtonpost.com/world/2026/12/12/china-trade-measures/',
  sourceName: 'The Washington Post',
  sourceUrl: 'https://feeds.washingtonpost.com/rss/world',
  publishedAt: reportedAt
};

test('U.S. source set replaces blocked AP and CNN pages with working publishers', () => {
  const names = US_SOURCES.map((source) => source.name);
  assert.ok(!names.includes('AP'));
  assert.ok(!names.includes('CNN'));
  assert.ok(names.includes('The Washington Post'));
  assert.ok(names.includes('NBC News'));
  assert.ok(names.includes('ABC News'));
});

test('RSS parsing preserves publisher attribution and decodes headline entities', () => {
  const xml = `<rss><channel><item>
    <title>China&#x27;s robot boom &amp; the U.S. supply chain</title>
    <link>https://news.google.com/rss/articles/example</link>
    <description><![CDATA[Washington examines <b>China&#8217;s</b> role.]]></description>
    <pubDate>Sat, 12 Dec 2026 18:30:00 GMT</pubDate>
    <source url="https://www.washingtonpost.com">The Washington Post</source>
  </item></channel></rss>`;
  const [parsed] = parseUsNewsFeed(xml, 'https://news.google.com/', 'U.S. headline search');
  assert.equal(parsed.title, "China's robot boom & the U.S. supply chain");
  assert.equal(parsed.summary, 'Washington examines China’s role.');
  assert.equal(parsed.sourceName, 'The Washington Post');
  assert.equal(parsed.sourceUrl, 'https://www.washingtonpost.com');
});

test('direct publisher feed failures do not prevent other live reports', async () => {
  const sources = [
    { name: 'Blocked source', url: 'https://blocked.example/feed' },
    { name: 'The Washington Post', url: 'https://working.example/feed' }
  ];
  const fetchImpl = async (url) => url.includes('blocked')
    ? new Response('no', { status: 403 })
    : new Response(`<rss><channel><item><title>${article.title}</title><link>${article.url}</link><description>${article.summary}</description><pubDate>Sat, 12 Dec 2026 18:30:00 GMT</pubDate></item></channel></rss>`, { status: 200 });
  const result = await collectUsNews({ sources, fetchImpl });
  assert.equal(result.articles.length, 1);
  assert.equal(result.articles[0].sourceName, 'The Washington Post');
  assert.equal(result.errors[0].code, 'SOURCE_FAILED');
});

test('live news snapshot passes validation and includes a color field', () => {
  const snapshot = buildEdition02Snapshot({ articles: [article], day: '2026-12-13', now: new Date('2026-12-13T01:00:00.000Z') });
  const validation = validateSnapshot(snapshot);
  assert.equal(validation.ok, true);
  assert.equal(snapshot.status, 'live');
  assert.equal(snapshot.source.name, 'The Washington Post');
  assert.ok(Array.isArray(snapshot.theme.colorField));
  assert.ok(snapshot.theme.colorField.length >= 3);
});

test('China-focused headline outranks an incidental country mention', () => {
  const incidental = { ...article, title: 'A global punk history and its many afterlives', summary: 'A music essay with one China mention.' };
  const selected = selectChinaLead([incidental, article], '2026-12-13');
  assert.equal(selected.title, article.title);
});
