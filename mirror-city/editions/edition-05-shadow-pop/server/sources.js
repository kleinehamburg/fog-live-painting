import { collectNews } from '../../../../miniature-world/server/news-sources.js';
import { collectUsNews as collectRssNews } from '../../edition-02/server/sources.js';
import { chinaRelevanceUk, rankRelevant, ukRelevance } from './relevance.js';
export const CN_HTML_SOURCES = [{ name: '新华网', url: 'https://www.news.cn/world/' }, { name: '央视网', url: 'https://news.cctv.com/world/' }, { name: '中国日报', url: 'https://world.chinadaily.com.cn/' }];
export const CN_RSS_SOURCES = [{ name: '人民网', url: 'http://www.people.com.cn/rss/world.xml' }, { name: '中国新闻网', url: 'https://www.chinanews.com.cn/rss/world.xml' }];
export const UK_SOURCES = [
  { name: 'BBC', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { name: 'The Guardian', url: 'https://www.theguardian.com/world/rss' },
  { name: 'Sky News', url: 'https://feeds.skynews.com/feeds/rss/world.xml' },
  { name: 'The Independent', url: 'https://www.independent.co.uk/news/world/rss' }
];
export const CN_QUERY = '(英国 OR 英方 OR 伦敦 OR 首相 OR 斯塔默 OR 中英) (site:news.cn OR site:people.com.cn OR site:chinanews.com.cn OR site:cctv.com OR site:chinadaily.com.cn) when:7d';
export const UK_QUERY = '(China OR Chinese OR Beijing OR Taiwan) (site:bbc.com OR site:bbc.co.uk OR site:theguardian.com OR site:skynews.com OR site:independent.co.uk OR site:ft.com OR site:thetimes.com) when:3d';
function merge(groups) { const out = [], titles = new Set(), urls = new Set(); groups.flat().forEach((a) => { const t = String(a.title || '').toLowerCase().replace(/\s+/g, ' ').trim(); if (!t || titles.has(t) || urls.has(a.url)) return; titles.add(t); urls.add(a.url); out.push(a); }); return out; }
export async function collectChinaUkNews(options = {}) { const htmlSources = options.htmlSources || CN_HTML_SOURCES, rssSources = options.rssSources || CN_RSS_SOURCES, fallbackSources = options.skipFallback ? [] : [{ name: 'Chinese headline search', url: `https://news.google.com/rss/search?q=${encodeURIComponent(CN_QUERY)}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans` }]; const [html, rss, fb] = await Promise.all([htmlSources.length ? collectNews({ ...options, sources: htmlSources, limit: options.limit || 30 }) : { articles: [], errors: [] }, rssSources.length ? collectRssNews({ ...options, sources: rssSources }) : { articles: [], errors: [] }, fallbackSources.length ? collectRssNews({ ...options, sources: fallbackSources }) : { articles: [], errors: [] }]); return { articles: rankRelevant(merge([html.articles || [], rss.articles || [], fb.articles || []]), ukRelevance), errors: [...(html.errors || []), ...(rss.errors || []), ...(fb.errors || [])] }; }
export async function collectUkChinaNews(options = {}) { const sources = options.sources || [...UK_SOURCES, { name: 'UK headline search', url: `https://news.google.com/rss/search?q=${encodeURIComponent(UK_QUERY)}&hl=en-GB&gl=GB&ceid=GB:en`, discovery: true }]; const result = await collectRssNews({ ...options, sources }); return { ...result, articles: rankRelevant(result.articles || [], chinaRelevanceUk) }; }
