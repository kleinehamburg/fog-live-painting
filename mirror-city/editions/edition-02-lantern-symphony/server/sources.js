import { collectNews } from '../../../../miniature-world/server/news-sources.js';
import { collectUsNews as collectRssNews } from '../../edition-02/server/sources.js';
import { chinaRelevanceDe, germanyRelevance, rankRelevantArticles } from './relevance.js';

export const CN_DE_SOURCES = [
  { name: '新华网', url: 'https://www.news.cn/world/' },
  { name: '央视网', url: 'https://news.cctv.com/world/' },
  { name: '中国日报', url: 'https://world.chinadaily.com.cn/' }
];

export const DE_CN_SOURCES = [
  { name: 'Frankfurter Allgemeine Zeitung', url: 'https://www.faz.net/rss/aktuell/' },
  { name: 'Deutsche Welle', url: 'https://rss.dw.com/rdf/rss-de-all' },
  { name: 'Deutschlandfunk', url: 'https://www.deutschlandfunk.de/nachrichten-100.rss' },
  { name: 'Tagesschau', url: 'https://www.tagesschau.de/xml/rss2/' },
  { name: 'Spiegel', url: 'https://www.spiegel.de/schlagzeilen/index.rss' },
  {
    name: 'German headline search',
    url: `https://news.google.com/rss/search?q=${encodeURIComponent('(China OR Peking OR chinesisch) (site:faz.net OR site:dw.com OR site:deutschlandfunk.de OR site:tagesschau.de OR site:spiegel.de OR site:zeit.de OR site:sueddeutsche.de) when:3d')}&hl=de&gl=DE&ceid=DE:de`,
    discovery: true
  }
];

const CN_FALLBACK_QUERY = '(德国 OR 德方 OR 柏林) (site:news.cn OR site:cctv.com OR site:chinadaily.com.cn) when:3d';

export async function collectChinaGermanyNews(options = {}) {
  const result = await collectNews({ ...options, sources: options.sources || CN_DE_SOURCES });
  const articles = rankRelevantArticles(result.articles || [], germanyRelevance);
  if (articles.length) return { articles, errors: result.errors || [] };

  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(CN_FALLBACK_QUERY)}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`;
  const fallback = await collectRssNews({
    ...options,
    sources: [{ name: 'Chinese headline search', url }]
  });
  return {
    articles: rankRelevantArticles(fallback.articles, germanyRelevance),
    errors: [...(result.errors || []), ...(fallback.errors || [])]
  };
}

export async function collectGermanyChinaNews(options = {}) {
  const result = await collectRssNews({ ...options, sources: options.sources || DE_CN_SOURCES });
  return {
    ...result,
    articles: rankRelevantArticles(result.articles || [], chinaRelevanceDe)
  };
}
