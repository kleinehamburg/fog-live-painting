import { collectNews } from '../../../../miniature-world/server/news-sources.js';
import { collectUsNews as collectRssNews } from '../../edition-02/server/sources.js';
import { chinaRelevanceItaly, italyRelevanceChina, rankRelevant } from './relevance.js';

export const CN_HTML_SOURCES = [
  { name: '新华网', url: 'https://www.news.cn/world/' },
  { name: '央视网', url: 'https://news.cctv.com/world/' },
  { name: '中国日报', url: 'https://world.chinadaily.com.cn/' }
];
export const CN_RSS_SOURCES = [
  { name: '人民网', url: 'http://www.people.com.cn/rss/world.xml' },
  { name: '中国新闻网', url: 'https://www.chinanews.com.cn/rss/world.xml' }
];
export const IT_SOURCES = [
  { name: 'ANSA', url: 'https://www.ansa.it/sito/notizie/mondo/mondo_rss.xml' },
  { name: 'Corriere della Sera', url: 'https://www.corriere.it/rss/homepage.xml' },
  { name: 'la Repubblica', url: 'https://www.repubblica.it/rss/homepage/rss2.0.xml' },
  { name: 'Il Sole 24 Ore', url: 'https://www.ilsole24ore.com/rss/mondo.xml' },
  { name: 'Decode39', url: 'https://decode39.com/feed/' }
];

export const CN_QUERY = '(意大利 OR 意方 OR 罗马 OR 米兰 OR 中意 OR 梅洛尼) (site:news.cn OR site:people.com.cn OR site:chinanews.com.cn OR site:cctv.com OR site:chinadaily.com.cn) when:7d';
export const IT_QUERY = '(Cina OR Pechino OR Xi Jinping OR Taiwan) (site:ansa.it OR site:corriere.it OR site:repubblica.it OR site:ilsole24ore.com OR site:lastampa.it OR site:rainews.it OR site:adnkronos.com OR site:sky.it OR site:decode39.com) when:7d';

function mergeArticles(groups) {
  const articles = [], titles = new Set(), urls = new Set();
  groups.flat().forEach((article) => {
    const title = String(article.title || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!title || titles.has(title) || urls.has(article.url)) return;
    titles.add(title);
    urls.add(article.url);
    articles.push(article);
  });
  return articles;
}

export async function collectChinaItalyNews(options = {}) {
  const htmlSources = options.htmlSources || CN_HTML_SOURCES;
  const rssSources = options.rssSources || CN_RSS_SOURCES;
  const fallbackSources = options.skipFallback ? [] : [{
    name: 'Chinese headline search',
    url: `https://news.google.com/rss/search?q=${encodeURIComponent(CN_QUERY)}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`
  }];
  const [html, rss, fallback] = await Promise.all([
    htmlSources.length ? collectNews({ ...options, sources: htmlSources, limit: options.limit || 30 }) : { articles: [], errors: [] },
    rssSources.length ? collectRssNews({ ...options, sources: rssSources }) : { articles: [], errors: [] },
    fallbackSources.length ? collectRssNews({ ...options, sources: fallbackSources }) : { articles: [], errors: [] }
  ]);
  return {
    articles: rankRelevant(mergeArticles([html.articles || [], rss.articles || [], fallback.articles || []]), italyRelevanceChina),
    errors: [...(html.errors || []), ...(rss.errors || []), ...(fallback.errors || [])]
  };
}

export async function collectItalyChinaNews(options = {}) {
  const sources = options.sources || [...IT_SOURCES, {
    name: 'Italian headline search',
    url: `https://news.google.com/rss/search?q=${encodeURIComponent(IT_QUERY)}&hl=it&gl=IT&ceid=IT:it`,
    discovery: true
  }];
  const result = await collectRssNews({ ...options, sources });
  return { ...result, articles: rankRelevant(result.articles || [], chinaRelevanceItaly) };
}
