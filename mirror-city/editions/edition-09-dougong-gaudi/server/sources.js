import { collectNews } from '../../../../miniature-world/server/news-sources.js';
import { collectUsNews as collectRssNews } from '../../edition-02/server/sources.js';
import { chinaRelevanceSpain, spainRelevanceChina, rankRelevant } from './relevance.js';

export const CN_HTML_SOURCES = [
  { name: '新华网', url: 'https://www.news.cn/world/' },
  { name: '央视网', url: 'https://news.cctv.com/world/' },
  { name: '中国日报', url: 'https://world.chinadaily.com.cn/' }
];
export const CN_RSS_SOURCES = [
  { name: '人民网', url: 'http://www.people.com.cn/rss/world.xml' },
  { name: '中国新闻网', url: 'https://www.chinanews.com.cn/rss/world.xml' }
];
export const ES_SOURCES = [
  { name: 'El País Internacional', url: 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/internacional/portada' },
  { name: 'ABC', url: 'https://www.abc.es/rss/feeds/abc_ultima.xml' },
  { name: 'La Vanguardia', url: 'https://www.lavanguardia.com/rss/home.xml' },
  { name: 'elDiario.es', url: 'https://www.eldiario.es/rss/' }
];

export const CN_QUERY = '(西班牙 OR 西媒 OR 马德里 OR 巴塞罗那 OR 中西 OR 桑切斯 OR 西甲) (site:news.cn OR site:people.com.cn OR site:chinanews.com.cn OR site:cctv.com OR site:chinadaily.com.cn) when:7d';
export const ES_QUERY = '(China OR Pekín OR Xi Jinping OR Taiwán OR Hong Kong) (site:elpais.com OR site:abc.es OR site:lavanguardia.com OR site:eldiario.es OR site:elmundo.es OR site:rtve.es OR site:publico.es OR site:20minutos.es) when:7d';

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

export async function collectChinaSpainNews(options = {}) {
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
    articles: rankRelevant(mergeArticles([html.articles || [], rss.articles || [], fallback.articles || []]), spainRelevanceChina),
    errors: [...(html.errors || []), ...(rss.errors || []), ...(fallback.errors || [])]
  };
}

export async function collectSpainChinaNews(options = {}) {
  const sources = options.sources || [...ES_SOURCES, {
    name: 'Spanish headline search',
    url: `https://news.google.com/rss/search?q=${encodeURIComponent(ES_QUERY)}&hl=es&gl=ES&ceid=ES:es`,
    discovery: true
  }];
  const result = await collectRssNews({ ...options, sources });
  return { ...result, articles: rankRelevant(result.articles || [], chinaRelevanceSpain) };
}
