import { collectNews } from '../../../../miniature-world/server/news-sources.js';
import { collectUsNews as collectRssNews } from '../../edition-02/server/sources.js';
import { chinaRelevanceFr, franceRelevance, rankRelevant } from './relevance.js';

export const CN_HTML_SOURCES = [
  { name: '新华网', url: 'https://www.news.cn/world/' },
  { name: '央视网', url: 'https://news.cctv.com/world/' },
  { name: '中国日报', url: 'https://world.chinadaily.com.cn/' }
];
export const CN_RSS_SOURCES = [
  { name: '人民网', url: 'http://www.people.com.cn/rss/world.xml' },
  { name: '中国新闻网', url: 'https://www.chinanews.com.cn/rss/world.xml' }
];
export const FR_FR_SOURCES = [
  { name: 'Le Figaro', url: 'https://www.lefigaro.fr/rss/figaro_international.xml' },
  { name: 'Le Monde', url: 'https://www.lemonde.fr/international/rss_full.xml' },
  { name: 'France 24', url: 'https://www.france24.com/fr/rss' },
  { name: 'RFI', url: 'https://www.rfi.fr/fr/rss' },
  { name: 'Libération', url: 'https://www.liberation.fr/arc/outboundfeeds/rss/?outputType=xml' }
];
export const CN_QUERY = '(法国 OR 法方 OR 巴黎 OR 马克龙 OR 中法) (site:news.cn OR site:people.com.cn OR site:chinanews.com.cn OR site:cctv.com OR site:chinadaily.com.cn) when:7d';
export const FR_QUERY = '(Chine OR Pékin OR Taïwan OR Xi Jinping) (site:lefigaro.fr OR site:lemonde.fr OR site:france24.com OR site:rfi.fr OR site:liberation.fr) when:3d';

function mergeArticles(groups) {
  const articles = [], seenTitle = new Set(), seenUrl = new Set();
  groups.flat().forEach((article) => {
    const title = String(article.title || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!title || seenTitle.has(title) || seenUrl.has(article.url)) return;
    seenTitle.add(title); seenUrl.add(article.url); articles.push(article);
  });
  return articles;
}

export async function collectChinaFranceNews(options = {}) {
  const htmlSources = options.htmlSources || CN_HTML_SOURCES;
  const rssSources = options.rssSources || CN_RSS_SOURCES;
  const fallbackUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(CN_QUERY)}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`;
  const fallbackSources = options.skipFallback ? [] : [{ name: 'Chinese headline search', url: fallbackUrl }];
  const [html, rss, fallback] = await Promise.all([
    htmlSources.length ? collectNews({ ...options, sources: htmlSources, limit: options.limit || 30 }) : { articles: [], errors: [] },
    rssSources.length ? collectRssNews({ ...options, sources: rssSources }) : { articles: [], errors: [] },
    fallbackSources.length ? collectRssNews({ ...options, sources: fallbackSources }) : { articles: [], errors: [] }
  ]);
  return { articles: rankRelevant(mergeArticles([html.articles || [], rss.articles || [], fallback.articles || []]), franceRelevance), errors: [...(html.errors || []), ...(rss.errors || []), ...(fallback.errors || [])] };
}

export async function collectFranceChinaNews(options = {}) {
  const sources = options.sources || [...FR_FR_SOURCES, { name: 'French headline search', url: `https://news.google.com/rss/search?q=${encodeURIComponent(FR_QUERY)}&hl=fr&gl=FR&ceid=FR:fr`, discovery: true }];
  const result = await collectRssNews({ ...options, sources });
  return { ...result, articles: rankRelevant(result.articles || [], chinaRelevanceFr) };
}
