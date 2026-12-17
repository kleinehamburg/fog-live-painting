const FRANCE_CN = ['法国', '法方', '巴黎', '马克龙', '法国政府', '法国经济', '空客', '赛诺菲', '法国议会', '法兰西', '法中', '中法'];
const CHINA_FR = ['chine', 'pékin', 'pekin', 'beijing', 'taïwan', 'taiwan', 'hong kong', 'hongkong', 'xi jinping', 'chinois', 'chinoise', 'république populaire'];
const normalize = (value) => String(value || '').toLowerCase();
const hits = (text, terms) => terms.filter((term) => text.includes(term.toLowerCase())).length;
export const franceRelevance = (article) => hits(normalize(article?.title), FRANCE_CN) * 8 + hits(normalize(article?.summary), FRANCE_CN) * 2;
export const chinaRelevanceFr = (article) => hits(normalize(article?.title), CHINA_FR) * 8 + hits(normalize(article?.summary), CHINA_FR) * 2;
export const isFranceRelatedArticle = (article) => franceRelevance(article) > 0;
export const isChinaRelatedArticleFr = (article) => chinaRelevanceFr(article) > 0;

export function rankRelevant(articles, score) {
  const now = Date.now();
  const freshness = (article) => {
    if (!article.publishedAt) return 0;
    const ageDays = (now - Date.parse(article.publishedAt)) / 86400000;
    if (ageDays <= 2) return 32;
    if (ageDays <= 7) return 18;
    if (ageDays <= 30) return 2;
    return -45;
  };
  return [...articles].filter((article) => score(article) > 0).sort((left, right) => (score(right) * 2 + freshness(right)) - (score(left) * 2 + freshness(left)) || Date.parse(right.publishedAt || 0) - Date.parse(left.publishedAt || 0));
}
