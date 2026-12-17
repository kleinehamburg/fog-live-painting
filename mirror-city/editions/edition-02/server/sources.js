const HEADLINE_QUERY = '(China OR Chinese OR Beijing) (site:nytimes.com OR site:washingtonpost.com OR site:nbcnews.com OR site:abcnews.go.com OR site:cbsnews.com OR site:npr.org OR site:pbs.org/newshour) when:3d';

export const US_SOURCES = [
  { name: 'The Washington Post', url: 'https://feeds.washingtonpost.com/rss/world' },
  { name: 'NBC News', url: 'https://feeds.nbcnews.com/nbcnews/public/world' },
  { name: 'ABC News', url: 'https://abcnews.go.com/abcnews/internationalheadlines' },
  { name: 'The New York Times', url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml' },
  { name: 'NPR', url: 'https://feeds.npr.org/1004/rss.xml' },
  { name: 'PBS NewsHour', url: 'https://www.pbs.org/newshour/feeds/rss/world' },
  {
    name: 'U.S. headline search',
    url: `https://news.google.com/rss/search?q=${encodeURIComponent(HEADLINE_QUERY)}&hl=en-US&gl=US&ceid=US:en`,
    discovery: true
  }
];

const ENTITIES = {
  amp: '&', apos: "'", gt: '>', hellip: '…', ldquo: '“', lsquo: '‘',
  lt: '<', mdash: '—', ndash: '–', nbsp: ' ', quot: '"', rdquo: '”', rsquo: '’'
};

const decodeEntities = (value = '') => value
  .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
  .replace(/&#(\d+);/g, (_, decimal) => String.fromCodePoint(Number(decimal)))
  .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match);

const clean = (value = '') => decodeEntities(decodeEntities(value
  .replace(/<!\[CDATA\[|\]\]>/g, '')
  .replace(/<[^>]+>/g, ' ')))
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const publishedAt = (date) => Number.isNaN(Date.parse(date)) ? null : new Date(date).toISOString();

export function parseUsNewsFeed(xml, baseUrl, fallbackSourceName) {
  const out = [];
  const seen = new Set();
  for (const match of xml.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)) {
    const block = match[0];
    const rawTitle = clean(block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
    const link = clean(block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1]
      || block.match(/<link[^>]*href=["']([^"']+)/i)?.[1]);
    const summary = clean(block.match(/<(description|summary|content:encoded|content)[^>]*>([\s\S]*?)<\/\1>/i)?.[2] || '');
    const date = clean(block.match(/<(pubDate|published|updated)[^>]*>([\s\S]*?)<\/\1>/i)?.[2] || '');
    const sourceBlock = block.match(/<source\b([^>]*)>([\s\S]*?)<\/source>/i);
    const sourceName = clean(sourceBlock?.[2]) || fallbackSourceName;
    const sourceUrl = sourceBlock?.[1]?.match(/url=["']([^"']+)["']/i)?.[1] || baseUrl;
    const publisherSuffix = ` - ${sourceName}`;
    const title = baseUrl.includes('news.google.com') && sourceName && rawTitle.endsWith(publisherSuffix)
      ? rawTitle.slice(0, -publisherSuffix.length).trim()
      : rawTitle;
    if (title.length < 8 || !link) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    let url;
    try { url = new URL(link, baseUrl).href; } catch { continue; }
    if (!/^https?:/.test(url)) continue;
    out.push({ title, summary, url, sourceName, sourceUrl, publishedAt: publishedAt(date), position: out.length });
  }
  if (!out.length) {
    for (const match of xml.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      const title = clean(match[2]);
      if (title.length < 8 || !/(china|chinese|beijing|shanghai|shenzhen)/i.test(title)) continue;
      let url;
      try { url = new URL(match[1], baseUrl).href; } catch { continue; }
      if (!/^https?:/.test(url)) continue;
      const key = title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ title, summary: '', url, sourceName: fallbackSourceName, sourceUrl: baseUrl, publishedAt: null, position: out.length });
      if (out.length >= 16) break;
    }
  }
  return out;
}

export async function collectUsNews({ sources = US_SOURCES, fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  const settled = await Promise.allSettled(sources.map(async (source) => {
    const response = await fetchImpl(source.url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'user-agent': 'Mozilla/5.0 MirrorCity/2.0' }
    });
    if (!response.ok) throw new Error(`HTTP_${response.status}`);
    const text = await response.text();
    if (text.length > 2500000) throw new Error('TOO_LARGE');
    return parseUsNewsFeed(text, source.url, source.name);
  }));
  const articles = [];
  const errors = [];
  const seen = new Set();
  settled.forEach((result, index) => {
    if (result.status === 'rejected') {
      errors.push({ sourceName: sources[index].name, code: 'SOURCE_FAILED', message: String(result.reason?.message || 'failed').slice(0, 120) });
      return;
    }
    for (const article of result.value) {
      const key = article.title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      articles.push({ ...article, position: articles.length });
    }
  });
  return { articles, errors };
}
