const GERMANY_TERMS = ['德国', '德方', '柏林', '联邦政府', '总理', '默茨', '朔尔茨', '大众', '宝马', '西门子', '欧盟', '德国工业', '德国制造业'];
const CHINA_TERMS_DE = ['china', 'chinesisch', 'chinesen', 'peking', 'beijing', 'taiwan', 'hongkong', 'xi jinping', 'volksrepublik', 'kommunistische partei'];

const normalize = (value) => String(value || '').toLowerCase();
const hitCount = (text, terms) => terms.filter((term) => text.includes(term.toLowerCase())).length;

export function germanyRelevance(article) {
  const title = normalize(article?.title);
  const summary = normalize(article?.summary);
  return hitCount(title, GERMANY_TERMS) * 8 + hitCount(summary, GERMANY_TERMS) * 2;
}

export function chinaRelevanceDe(article) {
  const title = normalize(article?.title);
  const summary = normalize(article?.summary);
  return hitCount(title, CHINA_TERMS_DE) * 8 + hitCount(summary, CHINA_TERMS_DE) * 2;
}

export const isGermanyRelatedArticle = (article) => germanyRelevance(article) > 0;
export const isChinaRelatedArticleDe = (article) => chinaRelevanceDe(article) > 0;

export function rankRelevantArticles(articles, score) {
  return [...articles]
    .filter((article) => score(article) > 0)
    .sort((left, right) => {
      const scoreDelta = score(right) - score(left);
      if (scoreDelta) return scoreDelta;
      return Date.parse(right.publishedAt || 0) - Date.parse(left.publishedAt || 0);
    });
}
