import { collectNews } from '../../../../miniature-world/server/news-sources.js';
import { collectUsNews as collectRssNews } from '../../edition-02/server/sources.js';
import { chinaRelevanceJapan, japanRelevanceChina, rankRelevant } from './relevance.js';

export const CN_HTML_SOURCES = [
  { name: '新华网', url: 'https://www.news.cn/world/' },
  { name: '央视网', url: 'https://news.cctv.com/world/' },
  { name: '中国日报', url: 'https://world.chinadaily.com.cn/' }
];
export const CN_RSS_SOURCES = [
  { name: '人民网', url: 'http://www.people.com.cn/rss/world.xml' },
  { name: '中国新闻网', url: 'https://www.chinanews.com.cn/rss/world.xml' }
];
export const JP_SOURCES = [
  { name: 'NHK', url: 'https://www3.nhk.or.jp/rss/news/cat6.xml' },
  { name: '朝日新聞', url: 'https://www.asahi.com/rss/asahi/newsheadlines.rdf' },
  { name: '毎日新聞', url: 'https://mainichi.jp/rss/etc/mainichi-flash.rss' }
];

export const CN_QUERY = '(日本 OR 日方 OR 东京 OR 中日 OR 日本首相) (site:news.cn OR site:people.com.cn OR site:chinanews.com.cn OR site:cctv.com OR site:chinadaily.com.cn) when:7d';
export const JP_QUERY = '(中国 OR 北京 OR 習近平 OR 台湾 OR 日中 OR 南シナ海) (site:nhk.or.jp OR site:asahi.com OR site:yomiuri.co.jp OR site:mainichi.jp OR site:nikkei.com) when:7d';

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

export async function collectChinaJapanNews(options = {}) {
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
    articles: rankRelevant(mergeArticles([html.articles || [], rss.articles || [], fallback.articles || []]), japanRelevanceChina),
    errors: [...(html.errors || []), ...(rss.errors || []), ...(fallback.errors || [])]
  };
}

export async function collectJapanChinaNews(options = {}) {
  const sources = options.sources || [...JP_SOURCES, {
    name: 'Japanese headline search',
    url: `https://news.google.com/rss/search?q=${encodeURIComponent(JP_QUERY)}&hl=ja&gl=JP&ceid=JP:ja`,
    discovery: true
  }];
  const result = await collectRssNews({ ...options, sources });
  return { ...result, articles: rankRelevant(result.articles || [], chinaRelevanceJapan) };
}
