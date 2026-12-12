const MAX_HTML_BYTES = 2_000_000;
const DEFAULT_TIMEOUT_MS = 8_000;

export const NEWS_SOURCES = [
  { name: '新华网', url: 'https://www.news.cn/world/' },
  { name: '央视网', url: 'https://news.cctv.com/world/' },
  { name: '中国日报', url: 'https://world.chinadaily.com.cn/' }
];

const namedEntities = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' '
};

function decodeEntities(text) {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    }
    if (entity.startsWith('#')) {
      return String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    }
    return namedEntities[entity.toLowerCase()] ?? match;
  });
}

function cleanText(text) {
  return decodeEntities(text.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeTitle(title) {
  return title.replace(/[\s\p{P}\p{S}]/gu, '');
}

function isArticleUrl(url) {
  return /^(https?:)/i.test(url)
    && /(\/\d{8}\/|\/world\/|story|article|\.s?html?$)/i.test(url);
}

function publishedAtFromUrl(url) {
  const match = url.match(/\/(?:a\/)?(20\d{2})\/?(\d{2})\/?(\d{2})\//);
  if (!match) return null;
  const date = new Date(`${match[1]}-${match[2]}-${match[3]}T00:00:00+08:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function extractArticlesFromHtml(html, {
  baseUrl,
  sourceName,
  limit = 12
}) {
  if (typeof html !== 'string' || !html || limit <= 0) return [];

  const articles = [];
  const seen = new Set();
  const seenUrls = new Set();
  const anchorPattern = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;

  for (const match of html.matchAll(anchorPattern)) {
    const title = cleanText(match[2]);
    if (title.length < 8 || title.length > 240 || !/[\u3400-\u9fff]/.test(title)) continue;

    let url;
    try {
      url = new URL(decodeEntities(match[1]), baseUrl).href;
    } catch {
      continue;
    }
    if (!isArticleUrl(url)) continue;
    if (seenUrls.has(url)) continue;

    const key = normalizeTitle(title);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    seenUrls.add(url);

    articles.push({
      title,
      summary: '',
      url,
      sourceName,
      sourceUrl: baseUrl,
      publishedAt: publishedAtFromUrl(url),
      position: articles.length
    });

    if (articles.length >= limit) break;
  }

  return articles;
}

function readLength(response) {
  const raw = response.headers?.get?.('content-length');
  const parsed = raw ? Number(raw) : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function fetchNewsSource(source, {
  fetchImpl = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  limit = 12
} = {}) {
  const response = await fetchImpl(source.url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      'user-agent': 'Mozilla/5.0 (compatible; MiniatureWorld/1.0)',
      accept: 'text/html,application/xhtml+xml'
    }
  });

  if (!response.ok) throw new Error(`HTTP_${response.status}`);
  if (readLength(response) > MAX_HTML_BYTES) throw new Error('HTML_TOO_LARGE');

  const html = await response.text();
  if (Buffer.byteLength(html, 'utf8') > MAX_HTML_BYTES) throw new Error('HTML_TOO_LARGE');

  return extractArticlesFromHtml(html, {
    baseUrl: source.url,
    sourceName: source.name,
    limit
  });
}

export async function collectNews({
  sources = NEWS_SOURCES,
  fetchImpl = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  limit = 12
} = {}) {
  const settled = await Promise.allSettled(
    sources.map((source) => fetchNewsSource(source, { fetchImpl, timeoutMs, limit }))
  );

  const articles = [];
  const errors = [];
  const seen = new Set();
  const seenUrls = new Set();

  settled.forEach((result, index) => {
    const source = sources[index];
    if (result.status === 'rejected') {
      errors.push({
        sourceName: source.name,
        code: result.reason?.name === 'TimeoutError' ? 'TIMEOUT' : 'SOURCE_FAILED',
        message: String(result.reason?.message || 'source failed').slice(0, 160)
      });
      return;
    }

    if (result.value.length === 0) {
      errors.push({ sourceName: source.name, code: 'EMPTY', message: 'No articles parsed' });
    }

    for (const article of result.value) {
      const key = normalizeTitle(article.title);
      if (!key || seen.has(key) || seenUrls.has(article.url)) continue;
      seen.add(key);
      seenUrls.add(article.url);
      articles.push({ ...article, position: articles.length });
    }
  });

  return { articles, errors };
}
