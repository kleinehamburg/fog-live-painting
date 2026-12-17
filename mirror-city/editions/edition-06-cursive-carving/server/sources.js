import { collectNews } from '../../../../miniature-world/server/news-sources.js';
import { collectUsNews as collectRssNews } from '../../edition-02/server/sources.js';
import { africaRelevanceChina, chinaRelevanceAfrica, rankRelevant } from './relevance.js';

export const CN_HTML_SOURCES = [
  { name: '新华网', url: 'https://www.news.cn/world/' },
  { name: '央视网', url: 'https://news.cctv.com/world/' },
  { name: '中国日报', url: 'https://world.chinadaily.com.cn/' }
];
export const CN_RSS_SOURCES = [
  { name: '人民网', url: 'http://www.people.com.cn/rss/world.xml' },
  { name: '中国新闻网', url: 'https://www.chinanews.com.cn/rss/world.xml' }
];
export const AFRICA_SOURCES = [
  { name: 'AllAfrica', url: 'https://allafrica.com/tools/headlines/rdf/africa/headlines.rdf' },
  { name: 'Premium Times', url: 'https://www.premiumtimesng.com/feed' },
  { name: 'Punch', url: 'https://punchng.com/feed/' },
  { name: 'BusinessDay', url: 'https://businessday.ng/feed/' }
];

export const CN_QUERY = '(非洲 OR 非盟 OR 中非 OR 南非 OR 肯尼亚 OR 尼日利亚 OR 埃及 OR 埃塞俄比亚) (site:news.cn OR site:people.com.cn OR site:chinanews.com.cn OR site:cctv.com OR site:chinadaily.com.cn) when:7d';
export const AFRICA_QUERY = '(China OR Chinese OR Beijing OR "Xi Jinping") (site:allafrica.com OR site:mg.co.za OR site:dailymaverick.co.za OR site:premiumtimesng.com OR site:punchng.com OR site:theeastafrican.co.ke OR site:africanarguments.org OR site:businessday.ng OR site:nation.africa OR site:ghanaweb.com) when:7d';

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

export async function collectChinaAfricaNews(options = {}) {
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
    articles: rankRelevant(mergeArticles([html.articles || [], rss.articles || [], fallback.articles || []]), africaRelevanceChina),
    errors: [...(html.errors || []), ...(rss.errors || []), ...(fallback.errors || [])]
  };
}

export async function collectAfricaChinaNews(options = {}) {
  const sources = options.sources || [...AFRICA_SOURCES, {
    name: 'African headline search',
    url: `https://news.google.com/rss/search?q=${encodeURIComponent(AFRICA_QUERY)}&hl=en-ZA&gl=ZA&ceid=ZA:en`,
    discovery: true
  }];
  const result = await collectRssNews({ ...options, sources });
  return { ...result, articles: rankRelevant(result.articles || [], chinaRelevanceAfrica) };
}
