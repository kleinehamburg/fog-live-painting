const RUSSIA_CN = ['俄罗斯', '俄方', '莫斯科', '普京', '克里姆林宫', '中俄', '俄乌', '远东', '俄军', '俄罗斯联邦'];
const CHINA_RU = ['кита', 'пекин', 'си цзиньпин', 'тайван', 'гонконг', 'кнр', 'шанхай', 'китайск', 'китайцы', 'китайский'];

const normalize = (value) => String(value || '').toLowerCase();
const hits = (text, terms) => terms.filter((term) => text.includes(term.toLowerCase())).length;

export const russiaRelevance = (article) => hits(normalize(article?.title), RUSSIA_CN) * 8 + hits(normalize(article?.summary), RUSSIA_CN) * 2;
export const chinaRelevanceRu = (article) => hits(normalize(article?.title), CHINA_RU) * 8 + hits(normalize(article?.summary), CHINA_RU) * 2;
export const isRussiaRelatedArticle = (article) => russiaRelevance(article) > 0;
export const isChinaRelatedArticleRu = (article) => chinaRelevanceRu(article) > 0;

export function rankRelevant(articles, score) {
  return [...articles]
    .filter((article) => score(article) > 0)
    .sort((left, right) => score(right) - score(left) || Date.parse(right.publishedAt || 0) - Date.parse(left.publishedAt || 0));
}
