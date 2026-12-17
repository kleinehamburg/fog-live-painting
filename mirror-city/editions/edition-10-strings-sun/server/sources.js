import { collectNews } from '../../../../miniature-world/server/news-sources.js';
import { collectUsNews as collectRssNews } from '../../edition-02/server/sources.js';
import { chinaRelevanceEgypt, egyptRelevanceChina, rankRelevant } from './relevance.js';

export const CN_HTML_SOURCES = [
  { name: '新华网', url: 'https://www.news.cn/world/' },
  { name: '央视网', url: 'https://news.cctv.com/world/' },
  { name: '中国日报', url: 'https://world.chinadaily.com.cn/' }
];
export const CN_RSS_SOURCES = [
  { name: '人民网', url: 'http://www.people.com.cn/rss/world.xml' },
  { name: '中国新闻网', url: 'https://www.chinanews.com.cn/rss/world.xml' }
];
export const EG_SOURCES = [
  { name: 'Egypt Independent', url: 'https://www.egyptindependent.com/feed/' },
  { name: 'Daily News Egypt', url: 'https://dailynewsegypt.com/feed/' },
  { name: 'Al-Masry Al-Youm', url: 'https://www.almasryalyoum.com/rss/rssfeed' },
  { name: 'Sada Elbalad', url: 'https://www.elbalad.news/rss.aspx' }
];

export const CN_QUERY = '(埃及 OR 埃方 OR 中埃 OR 开罗 OR 苏伊士 OR 塞西 OR 尼罗河 OR 金字塔) (site:news.cn OR site:people.com.cn OR site:chinanews.com.cn OR site:cctv.com OR site:chinadaily.com.cn) when:7d';
export const EG_QUERY = '(China OR Chinese OR Beijing OR "Xi Jinping" OR Taiwan) (site:ahram.org.eg OR site:egyptindependent.com OR site:dailynewsegypt.com OR site:elbalad.news OR site:almasryalyoum.com OR site:youm7.com) when:7d';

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

export async function collectChinaEgyptNews(options = {}) {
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
    articles: rankRelevant(mergeArticles([html.articles || [], rss.articles || [], fallback.articles || []]), egyptRelevanceChina),
    errors: [...(html.errors || []), ...(rss.errors || []), ...(fallback.errors || [])]
  };
}

export async function collectEgyptChinaNews(options = {}) {
  const sources = options.sources || [...EG_SOURCES, {
    name: 'Egyptian headline search',
    url: `https://news.google.com/rss/search?q=${encodeURIComponent(EG_QUERY)}&hl=en-US&gl=EG&ceid=EG:en`,
    discovery: true
  }];
  const result = await collectRssNews({ ...options, sources });
  const articles = (result.articles || []).filter((article) => !/^tag:\s*/i.test(String(article.title || '').trim()));
  return { ...result, articles: rankRelevant(articles, chinaRelevanceEgypt) };
}
