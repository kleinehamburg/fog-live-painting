const UK_CN = ['英国', '英方', '伦敦', '首相', '斯塔默', '英国政府', '英国议会', '中英', '英格兰', '苏格兰', '威尔士', '英格兰银行', '英国经济'];
const CHINA_UK = ['china', 'chinese', 'beijing', 'taiwan', 'hong kong', 'xi jinping', 'shanghai', 'shenzhen', 'people’s republic'];
const normalize = (value) => String(value || '').toLowerCase();
const hits = (text, terms) => terms.filter((term) => text.includes(term.toLowerCase())).length;
export const ukRelevance = (article) => hits(normalize(article?.title), UK_CN) * 8 + hits(normalize(article?.summary), UK_CN) * 2;
export const chinaRelevanceUk = (article) => hits(normalize(article?.title), CHINA_UK) * 8 + hits(normalize(article?.summary), CHINA_UK) * 2;
export const isUkRelatedArticle = (article) => ukRelevance(article) > 0;
export const isChinaRelatedArticleUk = (article) => chinaRelevanceUk(article) > 0;
export function rankRelevant(articles, score) { const now = Date.now(); const fresh = (a) => { if (!a.publishedAt) return 0; const d = (now - Date.parse(a.publishedAt)) / 86400000; return d <= 2 ? 32 : d <= 7 ? 18 : d <= 30 ? 2 : -45; }; return [...articles].filter((a) => score(a) > 0).sort((a, b) => (score(b) * 2 + fresh(b)) - (score(a) * 2 + fresh(a)) || Date.parse(b.publishedAt || 0) - Date.parse(a.publishedAt || 0)); }
