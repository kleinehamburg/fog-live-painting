import { collectNews } from '../../../../miniature-world/server/news-sources.js';
import { collectUsNews as collectRssNews } from '../../edition-02/server/sources.js';
import { chinaRelevanceRu, rankRelevant, russiaRelevance } from './relevance.js';

export const CN_HTML_SOURCES = [
  { name: '新华网', url: 'https://www.news.cn/world/' },
  { name: '央视网', url: 'https://news.cctv.com/world/' },
  { name: '中国日报', url: 'https://world.chinadaily.com.cn/' }
];

export const CN_RSS_SOURCES = [
  { name: '人民网', url: 'http://www.people.com.cn/rss/world.xml' },
  { name: '中国新闻网', url: 'https://www.chinanews.com.cn/rss/world.xml' }
];

export const RU_RU_SOURCES = [
  { name: 'ТАСС', url: 'https://tass.ru/rss/v2.xml' },
  { name: 'РИА Новости', url: 'https://ria.ru/export/rss2/archive/index.xml' },
  { name: 'Коммерсантъ', url: 'https://www.kommersant.ru/RSS/news.xml' },
  { name: 'РБК', url: 'https://rssexport.rbc.ru/rbcnews/news/30/full.rss' },
  { name: 'Lenta.ru', url: 'https://lenta.ru/rss/news' }
];

export const CN_QUERY = '(俄罗斯 OR 俄方 OR 莫斯科 OR 普京 OR 中俄) (site:news.cn OR site:people.com.cn OR site:chinanews.com.cn OR site:cctv.com OR site:chinadaily.com.cn) when:7d';
export const RU_QUERY = '(Китай OR Пекин OR Си Цзиньпин) (site:tass.ru OR site:ria.ru OR site:kommersant.ru OR site:rbc.ru OR site:lenta.ru) when:3d';

function mergeArticles(groups) {
  const articles = [];
  const seenTitle = new Set();
  const seenUrl = new Set();
  groups.flat().forEach((article) => {
    const title = String(article.title || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!title || seenTitle.has(title) || seenUrl.has(article.url)) return;
    seenTitle.add(title);
    seenUrl.add(article.url);
    articles.push(article);
  });
  return articles;
}

export async function collectChinaRussiaNews(options = {}) {
  const htmlSources = options.htmlSources || CN_HTML_SOURCES;
  const rssSources = options.rssSources || CN_RSS_SOURCES;
  const fallbackUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(CN_QUERY)}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`;
  const fallbackSources = options.skipFallback ? [] : [{ name: 'Chinese headline search', url: fallbackUrl }];
  const [htmlResult, rssResult, fallbackResult] = await Promise.all([
    htmlSources.length ? collectNews({ ...options, sources: htmlSources, limit: options.limit || 30 }) : { articles: [], errors: [] },
    rssSources.length ? collectRssNews({ ...options, sources: rssSources }) : { articles: [], errors: [] },
    fallbackSources.length ? collectRssNews({ ...options, sources: fallbackSources }) : { articles: [], errors: [] }
  ]);
  const articles = rankRelevant(mergeArticles([htmlResult.articles || [], rssResult.articles || [], fallbackResult.articles || []]), russiaRelevance);
  const errors = [...(htmlResult.errors || []), ...(rssResult.errors || []), ...(fallbackResult.errors || [])];
  return { articles, errors };
}

export async function collectRussiaChinaNews(options = {}) {
  const sources = options.sources || [
    ...RU_RU_SOURCES,
    {
      name: 'Russian headline search',
      url: `https://news.google.com/rss/search?q=${encodeURIComponent(RU_QUERY)}&hl=ru&gl=RU&ceid=RU:ru`,
      discovery: true
    }
  ];
  const result = await collectRssNews({ ...options, sources });
  return { ...result, articles: rankRelevant(result.articles || [], chinaRelevanceRu) };
}
